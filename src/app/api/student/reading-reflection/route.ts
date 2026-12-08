import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { readingReflections } from '@/db/schema';
import { getReadingPassageById } from '@/content/reading';
import { AuthError, requireStudent } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';

const reflectionSchema = z.object({
  passageId: z.string().trim().min(1, 'passageId is required').max(120),
  responseText: z
    .string()
    .trim()
    .min(1, 'Reflection cannot be empty')
    .max(500, 'Reflection must be at most 500 characters'),
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    const student = requireStudent(actor);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: 'Expected JSON request body' },
        { status: 400 },
      );
    }

    const parsed = reflectionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid reflection payload' },
        { status: 400 },
      );
    }

    const passage = getReadingPassageById(parsed.data.passageId);
    if (!passage) {
      return NextResponse.json(
        { error: 'Unknown reading passageId' },
        { status: 400 },
      );
    }

    const inserted = await db
      .insert(readingReflections)
      .values({
        studentId: student.studentId,
        passageId: passage.id,
        responseText: parsed.data.responseText,
      })
      .returning();

    return NextResponse.json(
      { ok: true, reflection: inserted[0] ?? null },
      { status: 201 },
    );
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/student/reading-reflection failed:', err);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
