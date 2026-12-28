import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AuthError, requireStudent } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { getStudentToday } from '@/lib/shop-service';
import { assertStudentEnrolled } from '@/lib/courseware-service';
import { DEFAULT_COURSE_ID } from '@/content/courses/registry';

export async function GET(request: Request): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    const student = requireStudent(actor);

    const courseId = new URL(request.url).searchParams.get('courseId') ?? DEFAULT_COURSE_ID;
    await assertStudentEnrolled(db, student.studentId, courseId);
    const today = await getStudentToday(db, student.studentId, undefined, courseId);
    return NextResponse.json({ ok: true, ...today }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('GET /api/student/today failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
