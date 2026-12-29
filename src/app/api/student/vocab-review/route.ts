import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AuthError, assertOutboxOwner, requireStudent } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { recordVocabReviews, recordVocabReviewsPayloadSchema } from '@/lib/progress-service';
import { assertStudentEnrolled } from '@/lib/courseware-service';
import { isCourseVocabularyWord } from '@/content/courses/registry';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    const student = requireStudent(actor);
    assertOutboxOwner(request, student.studentId);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const parsed = recordVocabReviewsPayloadSchema.safeParse(body);
    if (!parsed.success) throw new AuthError(400, parsed.error.issues[0]?.message ?? 'Invalid vocab review payload');
    await assertStudentEnrolled(db, student.studentId, parsed.data.courseId);
    if (parsed.data.reviews.some(review => !isCourseVocabularyWord(parsed.data.courseId, review.wordId))) throw new AuthError(400, 'Unknown course vocabulary word');
    const result = await recordVocabReviews(db, student.studentId, parsed.data);
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/student/vocab-review failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
