import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { registerAdult } from '@/lib/auth/pairing-service';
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

    const result = await registerAdult(getDb(), body);
    await setSessionCookie(result.rawToken, result.expiresAt);

    return NextResponse.json(
      { ok: true, user: result.user },
      { status: 201 },
    );
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/auth/register failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
