import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import {
  deleteAuthorizedRecordingAudio,
  getAudioStorage,
} from '@/lib/audio-storage';
import { AuthError } from '@/lib/auth/rbac';
import { getCurrentActor } from '@/lib/auth/session';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const db = getDb();
    const actor = await getCurrentActor(db);
    const storage = getAudioStorage(db);

    const deleted = await deleteAuthorizedRecordingAudio(db, storage, actor, id);
    return NextResponse.json(
      {
        ok: true,
        id: deleted.id,
        audioDeletedAt: deleted.audioDeletedAt.toISOString(),
      },
      { status: 200 },
    );
  } catch (err: unknown) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('DELETE /api/recordings/[id] failed:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
