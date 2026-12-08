import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
  requireAdult,
} from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { DashboardError, deleteFocusAssignment } from '@/lib/dashboard-service';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ studentId: string; assignmentId: string }> },
): Promise<NextResponse> {
  try {
    const { studentId, assignmentId } = await context.params;
    const db = getDb();
    const actor = await getCurrentActor(db);
    const adult = requireAdult(actor);

    if (!canPerformAction(adult.role, 'manage_assignments')) {
      throw new AuthError(403, 'Not allowed to delete focus topics');
    }

    await assertCanAccessStudent(db, adult, studentId);
    const result = await deleteFocusAssignment(db, adult, studentId, assignmentId);

    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(
      'DELETE /api/dashboard/students/[studentId]/assignments/[assignmentId] failed:',
      err,
    );
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
