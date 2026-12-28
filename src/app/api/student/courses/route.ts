import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AuthError, requireStudent } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { listStudentCourses } from '@/lib/courseware-service';

export async function GET(): Promise<NextResponse> {
  try {
    const db = getDb();
    const student = requireStudent(await getCurrentActor(db));
    return NextResponse.json({ courses: await listStudentCourses(db, student.studentId) }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error: unknown) {
    if (error instanceof AuthError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('GET student courses failed:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
