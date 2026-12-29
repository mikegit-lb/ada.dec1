import { and, desc, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { speakingRecordings } from '@/db/schema';
import { DEFAULT_COURSE_ID, resolveCourseTopic } from '@/content/courses/registry';
import { assertStudentEnrolled } from '@/lib/courseware-service';
import {
  AudioUploadError,
  RECORDING_RETENTION_MS,
  getAudioStorage,
  normalizeAudioMime,
  purgeExpiredRecordings,
  validateAudioUpload,
} from '@/lib/audio-storage';
import {
  AuthError,
  assertOutboxOwner,
  assertCanAccessStudent,
  requireStudent,
} from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';

const uploadFieldsSchema = z.object({
  courseId: z.string().trim().min(1).max(128).default(DEFAULT_COURSE_ID),
  clientRecordingId: z.string().trim().min(1).max(240).optional(),
  ladderId: z.string().trim().min(1, 'ladderId is required').max(120),
  rungIndex: z.coerce.number().int().min(0).max(20),
  promptText: z.string().trim().min(1, 'promptText is required').max(500),
  durationMs: z.coerce.number().int().min(1),
  transcriptPreview: z.string().trim().max(1000).optional(),
});

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    if (!actor) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (actor.kind === 'student') assertOutboxOwner(request, actor.studentId);

    const url = new URL(request.url);
    const requestedStudentId =
      url.searchParams.get('studentId') ??
      (actor.kind === 'student' ? actor.studentId : null);

    if (!requestedStudentId) {
      return NextResponse.json({ error: 'studentId query parameter is required' }, { status: 400 });
    }

    await assertCanAccessStudent(db, actor, requestedStudentId);
    const courseId = url.searchParams.get('courseId') ?? DEFAULT_COURSE_ID;
    await assertStudentEnrolled(db, requestedStudentId, courseId);

    const storage = getAudioStorage(db);
    await purgeExpiredRecordings(db, storage).catch((err: unknown) => {
      console.error('Opportunistic recording cleanup failed:', err);
    });

    const rows = await db
      .select()
      .from(speakingRecordings)
      .where(and(eq(speakingRecordings.studentId, requestedStudentId), eq(speakingRecordings.courseId, courseId)))
      .orderBy(desc(speakingRecordings.createdAt))
      .limit(100);

    return NextResponse.json({ ok: true, recordings: rows }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('GET /api/recordings failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    const student = requireStudent(actor);
    assertOutboxOwner(request, student.studentId);

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json({ error: 'Expected multipart/form-data upload' }, { status: 400 });
    }

    const audioEntry = formData.get('audio');
    if (!(audioEntry instanceof File)) {
      return NextResponse.json({ error: 'audio file field is required' }, { status: 400 });
    }

    const parsedFields = uploadFieldsSchema.safeParse({
      courseId: formData.get('courseId') ?? undefined,
      clientRecordingId: formData.get('clientRecordingId') ?? undefined,
      ladderId: formData.get('ladderId'),
      rungIndex: formData.get('rungIndex'),
      promptText: formData.get('promptText'),
      durationMs: formData.get('durationMs'),
      transcriptPreview: formData.get('transcriptPreview') ?? undefined,
    });

    if (!parsedFields.success) {
      return NextResponse.json(
        { error: parsedFields.error.issues[0]?.message ?? 'Invalid recording metadata' },
        { status: 400 },
      );
    }
    await assertStudentEnrolled(db, student.studentId, parsedFields.data.courseId);
    if (!resolveCourseTopic(parsedFields.data.courseId, 'speaking', parsedFields.data.ladderId)) {
      throw new AuthError(400, 'Unknown course speaking topic');
    }

    const arrayBuffer = await audioEntry.arrayBuffer();
    const bytes = Buffer.from(arrayBuffer);
    const normalizedMime = normalizeAudioMime(audioEntry.type);

    validateAudioUpload({
      mimeType: normalizedMime,
      sizeBytes: bytes.length,
      durationMs: parsedFields.data.durationMs,
    });

    const now = new Date();
    const expiresAt = new Date(now.getTime() + RECORDING_RETENTION_MS);

    const insertedRows = await db
      .insert(speakingRecordings)
      .values({
        studentId: student.studentId,
        courseId: parsedFields.data.courseId,
        clientRecordingId: parsedFields.data.clientRecordingId ?? null,
        ladderId: parsedFields.data.ladderId,
        rungIndex: parsedFields.data.rungIndex,
        promptText: parsedFields.data.promptText,
        mimeType: normalizedMime,
        durationMs: parsedFields.data.durationMs,
        sizeBytes: bytes.length,
        transcriptPreview: parsedFields.data.transcriptPreview ?? null,
        expiresAt,
      })
      .onConflictDoNothing({ target: [speakingRecordings.studentId, speakingRecordings.courseId, speakingRecordings.clientRecordingId] })
      .returning();

    const recording = insertedRows[0] ?? (parsedFields.data.clientRecordingId ? (await db.select().from(speakingRecordings).where(and(
      eq(speakingRecordings.studentId, student.studentId),
      eq(speakingRecordings.courseId, parsedFields.data.courseId),
      eq(speakingRecordings.clientRecordingId, parsedFields.data.clientRecordingId),
    )).limit(1))[0] : undefined);
    if (!recording) {
      return NextResponse.json({ error: 'Failed to create recording record' }, { status: 500 });
    }

    if (!insertedRows[0] && (recording.ladderId !== parsedFields.data.ladderId || recording.rungIndex !== parsedFields.data.rungIndex || recording.promptText !== parsedFields.data.promptText || recording.durationMs !== parsedFields.data.durationMs || recording.mimeType !== normalizedMime || recording.sizeBytes !== bytes.length)) {
      return NextResponse.json({ error: 'Recording identifier already used for different content' }, { status: 400 });
    }

    const storage = getAudioStorage(db);
    if (!recording.audioDeletedAt && recording.expiresAt > now) await storage.put(recording.id, bytes);

    await purgeExpiredRecordings(db, storage, now).catch((err: unknown) => {
      console.error('Opportunistic recording cleanup failed:', err);
    });

    return NextResponse.json({ ok: true, recording }, { status: 201 });
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof AudioUploadError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/recordings failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
