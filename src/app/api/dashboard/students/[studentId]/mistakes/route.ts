import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
  requireAdult,
} from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { DashboardError, getStudentMistakes } from '@/lib/dashboard-service';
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

    if (!canPerformAction(adult.role, 'view_mistakes')) {
      throw new AuthError(403, 'Not allowed to view student mistakes');
    }

    await assertCanAccessStudent(db, adult, studentId);

    const url = new URL(request.url);
    const courseId = url.searchParams.get('courseId') ?? DEFAULT_COURSE_ID;
    await assertStudentEnrolled(db, studentId, courseId);
    const topicType = url.searchParams.get('topicType') ?? undefined;
    const topicId = url.searchParams.get('topicId') ?? undefined;
    const limitParam = url.searchParams.get('limit');
    const parsedLimit = limitParam ? Number(limitParam) : undefined;
    const limit =
      parsedLimit !== undefined && Number.isFinite(parsedLimit) ? parsedLimit : undefined;

    const mistakes = await getStudentMistakes(db, studentId, {
      topicType,
      topicId,
      limit,
      courseId,
    });

    return NextResponse.json(
      { mistakes },
      {
        status: 200,
        headers: { 'Cache-Control': 'private, no-store' },
      },
    );
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('GET /api/dashboard/students/[studentId]/mistakes failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
