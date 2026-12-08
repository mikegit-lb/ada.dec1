import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
  requireAdult,
} from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { DashboardError, createRewardMilestone } from '@/lib/dashboard-service';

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

    if (!canPerformAction(adult.role, 'manage_reward_milestones')) {
      throw new AuthError(403, 'Not allowed to create reward milestones');
    }

    await assertCanAccessStudent(db, adult, studentId);
    const milestone = await createRewardMilestone(db, adult, studentId, body);

    return NextResponse.json({ milestone }, { status: 201 });
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/dashboard/students/[studentId]/rewards failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
