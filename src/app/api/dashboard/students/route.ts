import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AuthError, canPerformAction, requireAdult } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import {
  DashboardError,
  createStudentForGuardian,
  listGuardianStudents,
} from '@/lib/dashboard-service';

export async function GET(): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    const adult = requireAdult(actor);

    if (!canPerformAction(adult.role, 'view_overview')) {
      throw new AuthError(403, 'Not allowed to view students');
    }

    const studentsList = await listGuardianStudents(db, adult.userId);
    return NextResponse.json({ students: studentsList }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('GET /api/dashboard/students failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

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

    const created = await createStudentForGuardian(db, adult, body);
    return NextResponse.json(created, { status: 201 });
  } catch (err: unknown) {
    if (err instanceof AuthError || err instanceof DashboardError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/dashboard/students failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
