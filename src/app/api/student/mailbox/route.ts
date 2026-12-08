import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { AuthError, requireStudent } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';
import { getStudentMailbox, markMailboxSeen } from '@/lib/shop-service';

export async function GET(): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    const student = requireStudent(actor);

    const mailbox = await getStudentMailbox(db, student.studentId);
    return NextResponse.json({ ok: true, ...mailbox }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('GET /api/student/mailbox failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const db = getDb();
    const actor = await getCurrentActor(db);
    const student = requireStudent(actor);

    let body: unknown = undefined;
    const text = await request.text();
    if (text.trim().length > 0) {
      try {
        body = JSON.parse(text);
      } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
      }
    }

    const result = await markMailboxSeen(db, student.studentId, body);
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/student/mailbox failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
