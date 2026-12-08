import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AuthError, canPerformAction, requireAdult } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { DashboardError, createAdultInviteCode } from '@/lib/dashboard-service';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const db = getDb();
    const actor = await getCurrentActor(db);
    const adult = requireAdult(actor);

    if (!canPerformAction(adult.role, 'issue_invite_code')) {
      throw new AuthError(403, 'Not allowed to issue invite codes');
    }

    const invite = await createAdultInviteCode(db, adult, body);

    return NextResponse.json(
      {
        code: invite.code,
        role: invite.role,
        studentId: invite.studentId,
        expiresAt: invite.expiresAt.toISOString(),
      },
      { status: 201 },
    );
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/dashboard/invites failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
