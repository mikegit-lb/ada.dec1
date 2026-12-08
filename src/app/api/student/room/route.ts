import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AuthError, requireStudent } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { updateStudentRoomAndAvatar } from '@/lib/shop-service';

export async function PATCH(request: Request): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    const student = requireStudent(actor);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const updated = await updateStudentRoomAndAvatar(db, student.studentId, body);
    return NextResponse.json({ ok: true, ...updated }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('PATCH /api/student/room failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
