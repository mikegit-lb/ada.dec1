import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { registerAdult } from '@/lib/auth/pairing-service';
import { AuthError } from '@/lib/auth/rbac';
import { setSessionCookie } from '@/lib/auth/session';
import {
  checkRateLimit,
  getClientIp,
  recordAuthFailure,
  resetAuthFailures,
} from '@/lib/rate-limit';

export async function POST(request: Request): Promise<NextResponse> {
  const rateLimitKey = `register:${getClientIp(request)}`;
  try {
    const limit = checkRateLimit(rateLimitKey);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many registration attempts. Please wait and try again.' },
        {
          status: 429,
          headers: { 'Retry-After': String(limit.retryAfterSec) },
        },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const result = await registerAdult(getDb(), body);
    resetAuthFailures(rateLimitKey);
    await setSessionCookie(result.rawToken, result.expiresAt);

    return NextResponse.json(
      { ok: true, user: result.user },
      { status: 201 },
    );
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      if (err.status === 401 || err.status === 403) {
        recordAuthFailure(rateLimitKey);
      }
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/auth/register failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
