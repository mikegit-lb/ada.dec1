import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AuthError, assertOutboxOwner, requireStudent } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { getStudentProgressSummary } from '@/lib/progress-service';
import { assertStudentEnrolled } from '@/lib/courseware-service';
import { DEFAULT_COURSE_ID } from '@/content/courses/registry';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    const student = requireStudent(actor);
    assertOutboxOwner(request, student.studentId);

    const courseId = new URL(request.url).searchParams.get('courseId') ?? DEFAULT_COURSE_ID;
    await assertStudentEnrolled(db, student.studentId, courseId);
    const summary = await getStudentProgressSummary(db, student.studentId, courseId);
    return NextResponse.json({ ok: true, ...summary }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('GET /api/student/progress failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
