import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { issuePairingToken } from '@/lib/auth/pairing-service';
import { AuthError } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';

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
    const studentId =
      body && typeof body === 'object' && 'studentId' in body
        ? (body as { studentId: unknown }).studentId
        : undefined;

    const origin = new URL(request.url).origin;
    const { pairUrl, expiresAt } = await issuePairingToken(db, actor, studentId, {
      origin,
    });

    return NextResponse.json({ pairUrl, expiresAt }, { status: 200 });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('POST /api/auth/pair failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
