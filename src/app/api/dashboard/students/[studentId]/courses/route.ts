import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db';
import { AuthError, assertCanAccessStudent, requireAdult } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { enrollStudentInCourse, listStudentCourses } from '@/lib/courseware-service';

type Context = { params: Promise<{ studentId: string }> };
function failure(error: unknown): NextResponse {
  if (error instanceof AuthError) return NextResponse.json({ error: error.message }, { status: error.status });
  console.error('Dashboard courses failed:', error);
  return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
}
export async function GET(_request: Request, context: Context): Promise<NextResponse> {
  try {
    const { studentId } = await context.params;
    const db = getDb();
    const adult = requireAdult(await getCurrentActor(db));
    await assertCanAccessStudent(db, adult, studentId);
    return NextResponse.json({ courses: await listStudentCourses(db, studentId) }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error: unknown) { return failure(error); }
}
export async function POST(request: Request, context: Context): Promise<NextResponse> {
  try {
    const { studentId } = await context.params;
    const db = getDb();
    const adult = requireAdult(await getCurrentActor(db));
    const body = await request.json().catch(() => null);
    const result = z.object({ courseId: z.string().trim().min(1) }).safeParse(body);
    if (!result.success) throw new AuthError(400, 'Valid course ID is required');
    return NextResponse.json({ enrollment: await enrollStudentInCourse(db, adult, studentId, result.data.courseId) }, { status: 201 });
  } catch (error: unknown) { return failure(error); }
}
