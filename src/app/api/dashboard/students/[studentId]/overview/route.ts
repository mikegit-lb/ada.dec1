import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
  requireAdult,
} from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { DashboardError, getStudentDashboardOverview } from '@/lib/dashboard-service';
import { assertStudentEnrolled } from '@/lib/courseware-service';
import { DEFAULT_COURSE_ID } from '@/content/courses/registry';

export async function GET(
  request: Request,
  context: { params: Promise<{ studentId: string }> },
): Promise<NextResponse> {
  try {
    const { studentId } = await context.params;
    const db = getDb();
    const actor = await getCurrentActor(db);
    const adult = requireAdult(actor);

    if (!canPerformAction(adult.role, 'view_overview')) {
      throw new AuthError(403, 'Not allowed to view student overview');
    }

    await assertCanAccessStudent(db, adult, studentId);
    const courseId = new URL(request.url).searchParams.get('courseId') ?? DEFAULT_COURSE_ID;
    await assertStudentEnrolled(db, studentId, courseId);
    const overview = await getStudentDashboardOverview(db, studentId, undefined, undefined, courseId);

    return NextResponse.json(overview, {
      status: 200,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('GET /api/dashboard/students/[studentId]/overview failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
