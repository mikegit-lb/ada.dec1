import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { redeemPairingToken } from '@/lib/auth/pairing-service';
import { AuthError } from '@/lib/auth/rbac';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> },
): Promise<NextResponse> {
  try {
    const { token } = await context.params;
    const result = await redeemPairingToken(getDb(), token);

    const response = NextResponse.redirect(new URL('/', request.url), { status: 302 });
    response.cookies.set(SESSION_COOKIE_NAME, result.rawToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      expires: result.expiresAt,
    });
    return response;
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('GET /pair/[token] failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
