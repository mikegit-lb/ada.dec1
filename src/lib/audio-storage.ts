import fs from 'node:fs/promises';
import path from 'node:path';
import { and, eq, isNull, lte } from 'drizzle-orm';
import type { DbClient } from '@/db';
import { speakingAudioBlobs, speakingRecordings } from '@/db/schema';
import {
  AuthError,
  assertCanAccessStudent,
  canPerformAction,
} from '@/lib/auth/rbac';
import type { AuthActor } from '@/lib/auth/session';

export const MAX_RECORDING_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_RECORDING_DURATION_MS = 60_000; // 60 seconds
export const RECORDING_RETENTION_DAYS = 10;
export const RECORDING_RETENTION_MS = RECORDING_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export const ALLOWED_AUDIO_MIMES = [
  'audio/webm',
  'audio/webm;codecs=opus',
  'audio/mp4',
  'audio/ogg',
  'audio/ogg;codecs=opus',
] as const;

export type AllowedAudioMime = (typeof ALLOWED_AUDIO_MIMES)[number];

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class AudioUploadError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'AudioUploadError';
    this.status = status;
  }
}

export interface AudioStorage {
  put(recordingId: string, bytes: Buffer): Promise<void>;
  get(recordingId: string): Promise<Buffer | null>;
  remove(recordingId: string): Promise<void>;
}

export class NeonAudioStorage implements AudioStorage {
  private readonly db: DbClient;

  constructor(db: DbClient) {
    this.db = db;
  }

  async put(recordingId: string, bytes: Buffer): Promise<void> {
    await this.db
      .insert(speakingAudioBlobs)
      .values({
        recordingId,
        audioData: bytes,
      })
      .onConflictDoUpdate({
        target: speakingAudioBlobs.recordingId,
        set: {
          audioData: bytes,
        },
      });
  }

  async get(recordingId: string): Promise<Buffer | null> {
    const rows = await this.db
      .select({ audioData: speakingAudioBlobs.audioData })
      .from(speakingAudioBlobs)
      .where(eq(speakingAudioBlobs.recordingId, recordingId))
      .limit(1);

    return rows[0]?.audioData ?? null;
  }

  async remove(recordingId: string): Promise<void> {
    await this.db
      .delete(speakingAudioBlobs)
      .where(eq(speakingAudioBlobs.recordingId, recordingId));
  }
}

export class FsAudioStorage implements AudioStorage {
  private readonly baseDir: string;

  constructor(baseDir: string) {
    this.baseDir = path.resolve(baseDir);
  }

  private resolveSafePath(recordingId: string): string {
    if (!UUID_PATTERN.test(recordingId)) {
      throw new Error('Invalid recordingId: expected UUID');
    }
    return path.join(this.baseDir, `${recordingId}.bin`);
  }

  async put(recordingId: string, bytes: Buffer): Promise<void> {
    const filePath = this.resolveSafePath(recordingId);
    await fs.mkdir(this.baseDir, { recursive: true });
    await fs.writeFile(filePath, bytes);
  }

  async get(recordingId: string): Promise<Buffer | null> {
    const filePath = this.resolveSafePath(recordingId);
    try {
      return await fs.readFile(filePath);
    } catch (err: unknown) {
      if (
        err &&
        typeof err === 'object' &&
        'code' in err &&
        (err as { code?: unknown }).code === 'ENOENT'
      ) {
        return null;
      }
      throw err;
    }
  }

  async remove(recordingId: string): Promise<void> {
    const filePath = this.resolveSafePath(recordingId);
    await fs.rm(filePath, { force: true });
  }
}

export function getAudioStorage(db: DbClient): AudioStorage {
  if (process.env.AUDIO_STORAGE_DRIVER === 'fs') {
    const dir = process.env.AUDIO_STORAGE_DIR ?? path.join(process.cwd(), '.local-audio');
    return new FsAudioStorage(dir);
  }
  return new NeonAudioStorage(db);
}

export function normalizeAudioMime(rawMime: string): string {
  return rawMime.trim().toLowerCase().replace(/\s+/g, '');
}

export function validateAudioUpload(meta: {
  mimeType: string;
  sizeBytes: number;
  durationMs: number;
}): void {
  const normalizedMime = normalizeAudioMime(meta.mimeType);
  const isAllowed = (ALLOWED_AUDIO_MIMES as readonly string[]).includes(normalizedMime);
  if (!isAllowed) {
    throw new AudioUploadError(
      400,
      `Unsupported audio MIME type "${meta.mimeType}". Allowed: ${ALLOWED_AUDIO_MIMES.join(', ')}`,
    );
  }

  if (!Number.isFinite(meta.sizeBytes) || meta.sizeBytes <= 0) {
    throw new AudioUploadError(400, 'Audio recording cannot be empty');
  }

  if (meta.sizeBytes > MAX_RECORDING_BYTES) {
    throw new AudioUploadError(
      413,
      `Audio recording exceeds the ${MAX_RECORDING_BYTES} byte (2 MB) limit`,
    );
  }

  if (
    !Number.isFinite(meta.durationMs) ||
    meta.durationMs <= 0 ||
    meta.durationMs > MAX_RECORDING_DURATION_MS
  ) {
    throw new AudioUploadError(
      400,
      `Audio recording duration must be between 1 and ${MAX_RECORDING_DURATION_MS} ms`,
    );
  }
}

/**
 * Hard-deletes expired audio blobs (`expires_at <= now`) and stamps
 * `audio_deleted_at = now` while preserving recording metadata, rung completion,
 * adult feedback notes, stickers, and bonus stars.
 */
export async function purgeExpiredRecordings(
  db: DbClient,
  storage: AudioStorage,
  now: Date = new Date(),
): Promise<{ purgedCount: number }> {
  const expiredRows = await db
    .select({ id: speakingRecordings.id })
    .from(speakingRecordings)
    .where(
      and(
        isNull(speakingRecordings.audioDeletedAt),
        lte(speakingRecordings.expiresAt, now),
      ),
    );

  for (const row of expiredRows) {
    await storage.remove(row.id);
    await db
      .update(speakingRecordings)
      .set({ audioDeletedAt: now })
      .where(eq(speakingRecordings.id, row.id));
  }

  return { purgedCount: expiredRows.length };
}

export async function getAuthorizedRecordingAudio(
  db: DbClient,
  storage: AudioStorage,
  actor: AuthActor | null,
  recordingId: string,
  now: Date = new Date(),
): Promise<{ bytes: Buffer; mimeType: string; sizeBytes: number }> {
  if (!actor) {
    throw new AuthError(401, 'Authentication required');
  }

  if (actor.kind === 'adult' && !canPerformAction(actor.role, 'play_recording')) {
    throw new AuthError(403, 'Not allowed to play speaking recordings');
  }

  const rows = await db
    .select({
      id: speakingRecordings.id,
      studentId: speakingRecordings.studentId,
      mimeType: speakingRecordings.mimeType,
      sizeBytes: speakingRecordings.sizeBytes,
      expiresAt: speakingRecordings.expiresAt,
      audioDeletedAt: speakingRecordings.audioDeletedAt,
    })
    .from(speakingRecordings)
    .where(eq(speakingRecordings.id, recordingId))
    .limit(1);

  const recording = rows[0];
  if (!recording) {
    throw new AuthError(404, 'Recording not found');
  }

  await assertCanAccessStudent(db, actor, recording.studentId);

  if (
    recording.audioDeletedAt !== null ||
    recording.expiresAt.getTime() <= now.getTime()
  ) {
    throw new AuthError(410, 'Recording audio has expired or been deleted');
  }

  const bytes = await storage.get(recording.id);
  if (!bytes) {
    throw new AuthError(410, 'Recording audio blob is no longer available');
  }

  return {
    bytes,
    mimeType: recording.mimeType,
    sizeBytes: bytes.length,
  };
}

export async function deleteAuthorizedRecordingAudio(
  db: DbClient,
  storage: AudioStorage,
  actor: AuthActor | null,
  recordingId: string,
  now: Date = new Date(),
): Promise<{ id: string; audioDeletedAt: Date }> {
  if (!actor) {
    throw new AuthError(401, 'Authentication required');
  }

  if (actor.kind === 'adult' && !canPerformAction(actor.role, 'delete_recording')) {
    throw new AuthError(403, 'Not allowed to delete speaking recordings');
  }

  const rows = await db
    .select({
      id: speakingRecordings.id,
      studentId: speakingRecordings.studentId,
      audioDeletedAt: speakingRecordings.audioDeletedAt,
    })
    .from(speakingRecordings)
    .where(eq(speakingRecordings.id, recordingId))
    .limit(1);

  const recording = rows[0];
  if (!recording) {
    throw new AuthError(404, 'Recording not found');
  }

  await assertCanAccessStudent(db, actor, recording.studentId);

  await storage.remove(recording.id);
  const deletedAt = recording.audioDeletedAt ?? now;
  await db
    .update(speakingRecordings)
    .set({ audioDeletedAt: deletedAt })
    .where(eq(speakingRecordings.id, recording.id));

  return { id: recording.id, audioDeletedAt: deletedAt };
}
