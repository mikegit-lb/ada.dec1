import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { destroySession } from '@/lib/auth/session';

export async function POST(): Promise<NextResponse> {
  try {
    await destroySession(getDb());
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err: unknown) {
    console.error('POST /api/auth/logout failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
