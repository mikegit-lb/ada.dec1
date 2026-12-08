import { describe, it, expect } from 'vitest';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { DbClient } from '@/db';
import { AuthError } from '@/lib/auth/rbac';
import type { AuthActor } from '@/lib/auth/session';
import {
  AudioUploadError,
  FsAudioStorage,
  MAX_RECORDING_BYTES,
  MAX_RECORDING_DURATION_MS,
  getAuthorizedRecordingAudio,
  purgeExpiredRecordings,
  validateAudioUpload,
  type AudioStorage,
} from '@/lib/audio-storage';

class MemoryAudioStorage implements AudioStorage {
  readonly blobs = new Map<string, Buffer>();

  async put(recordingId: string, bytes: Buffer): Promise<void> {
    this.blobs.set(recordingId, Buffer.from(bytes));
  }

  async get(recordingId: string): Promise<Buffer | null> {
    return this.blobs.get(recordingId) ?? null;
  }

  async remove(recordingId: string): Promise<void> {
    this.blobs.delete(recordingId);
  }
}

describe('validateAudioUpload limits and MIME checks', () => {
  it('accepts valid audio/webm;codecs=opus and audio/mp4 uploads within limits', () => {
    expect(() =>
      validateAudioUpload({
        mimeType: 'audio/webm;codecs=opus',
        sizeBytes: 256 * 1024,
        durationMs: 12_000,
      }),
    ).not.toThrow();

    expect(() =>
      validateAudioUpload({
        mimeType: 'audio/mp4',
        sizeBytes: MAX_RECORDING_BYTES,
        durationMs: MAX_RECORDING_DURATION_MS,
      }),
    ).not.toThrow();
  });

  it('rejects oversized (>2 MB) with 413, >60s duration with 400, and disallowed MIME with 400', () => {
    expect(() =>
      validateAudioUpload({
        mimeType: 'audio/webm',
        sizeBytes: MAX_RECORDING_BYTES + 1,
        durationMs: 5_000,
      }),
    ).toThrowError(AudioUploadError);
    try {
      validateAudioUpload({
        mimeType: 'audio/webm',
        sizeBytes: MAX_RECORDING_BYTES + 1,
        durationMs: 5_000,
      });
    } catch (err) {
      expect((err as AudioUploadError).status).toBe(413);
    }

    try {
      validateAudioUpload({
        mimeType: 'audio/webm',
        sizeBytes: 1024,
        durationMs: MAX_RECORDING_DURATION_MS + 1,
      });
      expect.unreachable('Should have rejected duration > 60_000');
    } catch (err) {
      expect(err).toBeInstanceOf(AudioUploadError);
      expect((err as AudioUploadError).status).toBe(400);
    }

    for (const badMime of ['video/mp4', 'application/javascript', 'text/plain']) {
      try {
        validateAudioUpload({
          mimeType: badMime,
          sizeBytes: 1024,
          durationMs: 3_000,
        });
        expect.unreachable(`Should have rejected MIME ${badMime}`);
      } catch (err) {
        expect(err).toBeInstanceOf(AudioUploadError);
        expect((err as AudioUploadError).status).toBe(400);
      }
    }
  });
});

describe('FsAudioStorage', () => {
  it('round-trips put, get, and remove cleanly in a temp directory and rejects non-UUID ids', async () => {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'luna-audio-test-'));
    try {
      const storage = new FsAudioStorage(tmpDir);
      const id = '11111111-2222-4333-8444-555555555555';
      const payload = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x4f, 0x67, 0x67, 0x53]);

      await storage.put(id, payload);
      const fetched = await storage.get(id);
      expect(fetched).not.toBeNull();
      expect(fetched?.equals(payload)).toBe(true);

      await storage.remove(id);
      await expect(storage.get(id)).resolves.toBeNull();

      await expect(storage.get('../escape')).rejects.toThrow(/UUID/i);
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('10-day retention purgeExpiredRecordings', () => {
  it('hard-deletes expired blobs, stamps audioDeletedAt, keeps non-expired blobs, and preserves feedback metadata', async () => {
    const now = new Date('2026-12-20T03:00:00Z');
    const storage = new MemoryAudioStorage();

    interface FakeRecordingRow {
      id: string;
      expiresAt: Date;
      audioDeletedAt: Date | null;
      adultFeedbackNote: string | null;
      adultSticker: string | null;
      bonusStarsAwarded: number;
    }

    const rows: FakeRecordingRow[] = [
      {
        id: 'rec-expired-1',
        expiresAt: new Date('2026-12-19T23:59:59Z'),
        audioDeletedAt: null,
        adultFeedbackNote: 'Harika telaffuz, Ada!',
        adultSticker: 'star-cat',
        bonusStarsAwarded: 5,
      },
      {
        id: 'rec-fresh-2',
        expiresAt: new Date('2026-12-25T10:00:00Z'),
        audioDeletedAt: null,
        adultFeedbackNote: null,
        adultSticker: null,
        bonusStarsAwarded: 0,
      },
    ];

    await storage.put('rec-expired-1', Buffer.from('expired-audio'));
    await storage.put('rec-fresh-2', Buffer.from('fresh-audio'));

    let updateCursor = 0;
    const expiredIds = rows
      .filter((r) => r.audioDeletedAt === null && r.expiresAt.getTime() <= now.getTime())
      .map((r) => r.id);

    const mockDb = {
      select: () => ({
        from: () => ({
          where: async () => expiredIds.map((id) => ({ id })),
        }),
      }),
      update: () => ({
        set: (patch: { audioDeletedAt: Date }) => ({
          where: async () => {
            const targetId = expiredIds[updateCursor];
            updateCursor += 1;
            const target = rows.find((r) => r.id === targetId);
            if (target) {
              target.audioDeletedAt = patch.audioDeletedAt;
            }
          },
        }),
      }),
    } as unknown as DbClient;

    const { purgedCount } = await purgeExpiredRecordings(mockDb, storage, now);
    expect(purgedCount).toBe(1);

    // Expired blob deleted; fresh blob preserved
    expect(await storage.get('rec-expired-1')).toBeNull();
    expect((await storage.get('rec-fresh-2'))?.toString()).toBe('fresh-audio');

    // Metadata row preserved with audioDeletedAt stamped and achievement/feedback intact
    expect(rows[0]?.audioDeletedAt).toEqual(now);
    expect(rows[0]?.adultFeedbackNote).toBe('Harika telaffuz, Ada!');
    expect(rows[0]?.adultSticker).toBe('star-cat');
    expect(rows[0]?.bonusStarsAwarded).toBe(5);
    expect(rows[1]?.audioDeletedAt).toBeNull();
  });
});

describe('private recording streaming authorization & expiry', () => {
  const unlinkedAdult: AuthActor = {
    kind: 'adult',
    userId: 'other-parent',
    role: 'parent',
    displayName: 'Other Parent',
    email: 'other@example.com',
  };

  const studentAda: AuthActor = {
    kind: 'student',
    studentId: 'student-ada',
    displayName: 'Ada',
    studentCode: 'ADA-2026',
  };

  it('returns 403 when an unlinked adult requests another student recording and 410 when audioDeletedAt is set', async () => {
    const storage = new MemoryAudioStorage();
    await storage.put('rec-1', Buffer.from('secret-voice'));
    const now = new Date('2026-12-10T12:00:00Z');

    // Unlinked adult -> 403 Forbidden
    let callIdx = 0;
    const unlinkedDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => {
              callIdx += 1;
              if (callIdx === 1) {
                return [
                  {
                    id: 'rec-1',
                    studentId: 'student-ada',
                    mimeType: 'audio/webm;codecs=opus',
                    sizeBytes: 12,
                    expiresAt: new Date('2026-12-20T12:00:00Z'),
                    audioDeletedAt: null,
                  },
                ];
              }
              return []; // not linked in student_guardians
            },
          }),
        }),
      }),
    } as unknown as DbClient;

    await expect(
      getAuthorizedRecordingAudio(unlinkedDb, storage, unlinkedAdult, 'rec-1', now),
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 403);

    // Deleted audio (audioDeletedAt set) -> 410 Gone even for the student owner
    const deletedDb = {
      select: () => ({
        from: () => ({
          where: () => ({
            limit: async () => [
              {
                id: 'rec-1',
                studentId: 'student-ada',
                mimeType: 'audio/webm;codecs=opus',
                sizeBytes: 12,
                expiresAt: new Date('2026-12-20T12:00:00Z'),
                audioDeletedAt: new Date('2026-12-09T12:00:00Z'),
              },
            ],
          }),
        }),
      }),
    } as unknown as DbClient;

    await expect(
      getAuthorizedRecordingAudio(deletedDb, storage, studentAda, 'rec-1', now),
    ).rejects.toSatisfy((err: unknown) => err instanceof AuthError && err.status === 410);
  });
});
