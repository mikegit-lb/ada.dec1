import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  loginStudentByPin,
  type StudentLoginInput,
} from '@/lib/auth/pairing-service';
import { AuthError } from '@/lib/auth/rbac';
import { setSessionCookie } from '@/lib/auth/session';
import {
  checkRateLimit,
  getClientIp,
  recordAuthFailure,
  resetAuthFailures,
} from '@/lib/rate-limit';

export async function POST(request: Request): Promise<NextResponse> {
  let rateLimitKey: string | null = null;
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

    const studentCode =
      typeof payload.studentCode === 'string' ? payload.studentCode : '';
    const normalizedCode = studentCode.trim().toUpperCase() || 'UNKNOWN';
    rateLimitKey = `student-login:${normalizedCode}:${getClientIp(request)}`;

    const limit = checkRateLimit(rateLimitKey);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many PIN attempts. Please wait a few minutes and try again.' },
        {
          status: 429,
          headers: { 'Retry-After': String(limit.retryAfterSec) },
        },
      );
    }

    const result = await loginStudentByPin(getDb(), {
      studentCode,
      pin: typeof payload.pin === 'string' ? payload.pin : '',
    });

    resetAuthFailures(rateLimitKey);
    await setSessionCookie(result.rawToken, result.expiresAt);

    return NextResponse.json(
      { ok: true, student: result.student },
      { status: 200 },
    );
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      if (rateLimitKey && (err.status === 401 || err.status === 403)) {
        recordAuthFailure(rateLimitKey);
      }
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/auth/student-login failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
