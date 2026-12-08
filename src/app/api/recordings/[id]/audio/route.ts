import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  getAudioStorage,
  getAuthorizedRecordingAudio,
} from '@/lib/audio-storage';
import { AuthError } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const db = getDb();
    const actor = await getCurrentActor(db);
    const storage = getAudioStorage(db);

    const audio = await getAuthorizedRecordingAudio(db, storage, actor, id);

    return new NextResponse(new Uint8Array(audio.bytes), {
      status: 200,
      headers: {
        'Content-Type': audio.mimeType,
        'Content-Length': String(audio.sizeBytes),
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('GET /api/recordings/[id]/audio failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
