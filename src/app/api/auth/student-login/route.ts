import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  loginStudentByPin,
  type StudentLoginInput,
} from '@/lib/auth/pairing-service';
import { AuthError } from '@/lib/auth/rbac';
import { setSessionCookie } from '@/lib/auth/session';

export async function POST(request: Request): Promise<NextResponse> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const payload =
      body && typeof body === 'object'
        ? (body as Partial<StudentLoginInput>)
        : {};

    const result = await loginStudentByPin(getDb(), {
      studentCode: typeof payload.studentCode === 'string' ? payload.studentCode : '',
      pin: typeof payload.pin === 'string' ? payload.pin : '',
    });

    await setSessionCookie(result.rawToken, result.expiresAt);

    return NextResponse.json(
      { ok: true, student: result.student },
      { status: 200 },
    );
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/auth/student-login failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
