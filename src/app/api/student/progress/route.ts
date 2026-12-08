import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AuthError, requireStudent } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { getStudentProgressSummary } from '@/lib/progress-service';

export async function GET(): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    const student = requireStudent(actor);

    const summary = await getStudentProgressSummary(db, student.studentId);
    return NextResponse.json({ ok: true, ...summary }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('GET /api/student/progress failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
