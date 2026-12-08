import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { getAudioStorage, purgeExpiredRecordings } from '@/lib/audio-storage';
import { hashToken } from '@/lib/auth/crypto';

function isAuthorizedCronRequest(request: Request): boolean {
  const expectedSecret = process.env.CRON_SECRET;
  if (!expectedSecret) {
    return false;
  }

  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return false;
  }

  const providedToken = authHeader.slice('Bearer '.length).trim();
  if (!providedToken) {
    return false;
  }

  const providedDigest = Buffer.from(hashToken(providedToken), 'hex');
  const expectedDigest = Buffer.from(hashToken(expectedSecret), 'hex');
  return timingSafeEqual(providedDigest, expectedDigest);
}

async function handleCleanup(request: Request): Promise<NextResponse> {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const db = getDb();
    const storage = getAudioStorage(db);
    const { purgedCount } = await purgeExpiredRecordings(db, storage);

    return NextResponse.json(
      {
        ok: true,
        purgedCount,
        ranAt: new Date().toISOString(),
      },
      { status: 200 },
    );
  } catch (err: unknown) {
    console.error('Cron cleanup-recordings failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  return handleCleanup(request);
}

export async function GET(request: Request): Promise<NextResponse> {
  return handleCleanup(request);
}
