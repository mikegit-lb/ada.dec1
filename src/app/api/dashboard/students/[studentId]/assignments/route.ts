import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
  requireAdult,
} from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { DashboardError, createFocusAssignment } from '@/lib/dashboard-service';
import { assertStudentEnrolled } from '@/lib/courseware-service';
import { DEFAULT_COURSE_ID } from '@/content/courses/registry';

export async function POST(
  request: Request,
  context: { params: Promise<{ studentId: string }> },
): Promise<NextResponse> {
  try {
    const { studentId } = await context.params;
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const db = getDb();
    const actor = await getCurrentActor(db);
    const adult = requireAdult(actor);

    if (!canPerformAction(adult.role, 'manage_assignments')) {
      throw new AuthError(403, 'Not allowed to assign focus topics');
    }

    await assertCanAccessStudent(db, adult, studentId);
    const courseId = body && typeof body === 'object' && 'courseId' in body ? body.courseId : DEFAULT_COURSE_ID;
    if (typeof courseId !== 'string' || !courseId.trim()) throw new AuthError(400, 'Valid course ID is required');
    await assertStudentEnrolled(db, studentId, courseId);
    const assignment = await createFocusAssignment(db, adult, studentId, body);

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/dashboard/students/[studentId]/assignments failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
