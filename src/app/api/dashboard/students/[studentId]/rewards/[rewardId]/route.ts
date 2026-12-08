import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
  requireAdult,
} from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import {
  DashboardError,
  claimRewardMilestone,
  deleteRewardMilestone,
} from '@/lib/dashboard-service';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ studentId: string; rewardId: string }> },
): Promise<NextResponse> {
  try {
    const { studentId, rewardId } = await context.params;
    let force = false;
    try {
      const text = await request.text();
      if (text.trim().length > 0) {
        const parsed: unknown = JSON.parse(text);
        if (parsed && typeof parsed === 'object' && 'force' in parsed) {
          force = Boolean((parsed as { force?: unknown }).force);
        }
      }
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const db = getDb();
    const actor = await getCurrentActor(db);
    const adult = requireAdult(actor);

    if (!canPerformAction(adult.role, 'manage_reward_milestones')) {
      throw new AuthError(403, 'Not allowed to update reward milestones');
    }

    await assertCanAccessStudent(db, adult, studentId);
    const milestone = await claimRewardMilestone(db, adult, studentId, rewardId, { force });

    return NextResponse.json({ milestone }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(
      'PATCH /api/dashboard/students/[studentId]/rewards/[rewardId] failed:',
      err,
    );
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ studentId: string; rewardId: string }> },
): Promise<NextResponse> {
  try {
    const { studentId, rewardId } = await context.params;
    const db = getDb();
    const actor = await getCurrentActor(db);
    const adult = requireAdult(actor);

    if (!canPerformAction(adult.role, 'manage_reward_milestones')) {
      throw new AuthError(403, 'Not allowed to delete reward milestones');
    }

    await assertCanAccessStudent(db, adult, studentId);
    const result = await deleteRewardMilestone(db, adult, studentId, rewardId);

    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(
      'DELETE /api/dashboard/students/[studentId]/rewards/[rewardId] failed:',
      err,
    );
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
