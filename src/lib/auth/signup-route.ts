import { NextResponse } from 'next/server';
import { getDb, type DbClient } from '@/db';
import { AuthError } from './rbac';
import { setSessionCookie } from './session';
import type { AdultRegistrationResult } from './pairing-service';
import { checkRateLimit, getClientIp, recordAuthFailure } from '@/lib/rate-limit';

type Registration = (db: DbClient, input: unknown) => Promise<AdultRegistrationResult>;

export async function handleSignup(request: Request, register: Registration): Promise<NextResponse> {
  const key = `signup:${getClientIp(request)}`;
  const limit = checkRateLimit(key);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many registration attempts. Please wait and try again.' }, {
      status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) },
    });
  }
  // Count every request, including successful or malformed attempts, for public signup.
  recordAuthFailure(key);
  try {
    let body: unknown;
    try { body = await request.json(); }
    catch { return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 }); }
    const result = await register(getDb(), body);
    await setSessionCookie(result.rawToken, result.expiresAt);
    return NextResponse.json({ ok: true, user: result.user }, { status: 201 });
  } catch (error: unknown) {
    if (error instanceof AuthError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error('Registration failed:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
