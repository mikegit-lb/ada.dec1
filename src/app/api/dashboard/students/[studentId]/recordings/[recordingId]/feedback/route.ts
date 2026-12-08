import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
  requireAdult,
} from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { DashboardError, submitSpeakingFeedback } from '@/lib/dashboard-service';

export async function POST(
  request: Request,
  context: { params: Promise<{ studentId: string; recordingId: string }> },
): Promise<NextResponse> {
  try {
    const { studentId, recordingId } = await context.params;
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const db = getDb();
    const actor = await getCurrentActor(db);
    const adult = requireAdult(actor);

    if (!canPerformAction(adult.role, 'send_feedback')) {
      throw new AuthError(403, 'Not allowed to send speaking feedback');
    }

    await assertCanAccessStudent(db, adult, studentId);
    const result = await submitSpeakingFeedback(db, adult, studentId, recordingId, body);

    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error(
      'POST /api/dashboard/students/[studentId]/recordings/[recordingId]/feedback failed:',
      err,
    );
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
