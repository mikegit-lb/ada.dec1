import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
  requireAdult,
} from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { DashboardError, resetStudentPin } from '@/lib/dashboard-service';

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

    if (!canPerformAction(adult.role, 'reset_student_pin')) {
      throw new AuthError(403, 'Not allowed to reset student PIN');
    }

    await assertCanAccessStudent(db, adult, studentId);

    const pin =
      body && typeof body === 'object' && 'pin' in body
        ? (body as { pin: unknown }).pin
        : undefined;

    const result = await resetStudentPin(db, adult, studentId, pin);
    return NextResponse.json(result, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/dashboard/students/[studentId]/pin failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
