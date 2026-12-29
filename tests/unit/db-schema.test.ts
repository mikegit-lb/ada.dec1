import { describe, it, expect } from 'vitest';
import { getTableName } from 'drizzle-orm';
import { getTableConfig } from 'drizzle-orm/pg-core';
import { decodeBytea } from '@/db/custom-types';
import { createDb } from '@/db/index';
import { seedInitialAccounts } from '@/db/seed';
import {
  users,
  sessions,
  students,
  studentGuardians,
  studentCourseEnrollments,
  inviteCodes,
  devicePairingTokens,
  topicProgress,
  attemptEvents,
  vocabSrs,
  speakingRecordings,
  speakingAudioBlobs,
  readingReflections,
  studentUnlocks,
  assignments,
  rewardMilestones,
} from '@/db/schema';

describe('decodeBytea custom Drizzle driver decoding', () => {
  const expected = Buffer.from('OggS');

  it('decodes Buffer input into identical bytes', () => {
    const result = decodeBytea(Buffer.from('OggS'));
    expect(Buffer.isBuffer(result)).toBe(true);
    expect(result.equals(expected)).toBe(true);
  });

  it('decodes Uint8Array and sliced subarray views into identical bytes', () => {
    const direct = new Uint8Array([0x4f, 0x67, 0x67, 0x53]);
    expect(decodeBytea(direct).equals(expected)).toBe(true);

    const backing = new Uint8Array([0x00, 0x4f, 0x67, 0x67, 0x53, 0xff]);
    const view = backing.subarray(1, 5);
    expect(decodeBytea(view).equals(expected)).toBe(true);
  });

  it('decodes Postgres \\x hex strings into identical bytes', () => {
    const result = decodeBytea('\\x4f676753');
    expect(Buffer.isBuffer(result)).toBe(true);
    expect(result.equals(expected)).toBe(true);
    expect(decodeBytea('\\x').length).toBe(0);
  });

  it('rejects invalid types and malformed hex strings', () => {
    expect(() => decodeBytea(null)).toThrow(TypeError);
    expect(() => decodeBytea(undefined)).toThrow(TypeError);
    expect(() => decodeBytea(12345)).toThrow(TypeError);
    expect(() => decodeBytea({})).toThrow(TypeError);
    expect(() => decodeBytea('4f676753')).toThrow(TypeError);
    expect(() => decodeBytea('\\x123')).toThrow(TypeError);
    expect(() => decodeBytea('\\xzzzz')).toThrow(TypeError);
  });
});

describe('Drizzle Postgres schema', () => {
  it('exports all tables with their SQL names', () => {
    const expectedTables = [
      ['users', users],
      ['sessions', sessions],
      ['students', students],
      ['student_guardians', studentGuardians],
      ['student_course_enrollments', studentCourseEnrollments],
      ['invite_codes', inviteCodes],
      ['device_pairing_tokens', devicePairingTokens],
      ['topic_progress', topicProgress],
      ['attempt_events', attemptEvents],
      ['vocab_srs', vocabSrs],
      ['speaking_recordings', speakingRecordings],
      ['speaking_audio_blobs', speakingAudioBlobs],
      ['reading_reflections', readingReflections],
      ['student_unlocks', studentUnlocks],
      ['assignments', assignments],
      ['reward_milestones', rewardMilestones],
    ] as const;

    expect(expectedTables).toHaveLength(16);
    for (const [sqlName, table] of expectedTables) {
      expect(getTableName(table)).toBe(sqlName);
    }
  });

  it('defines expected composite primary keys on junction and progress tables', () => {
    const guardianPk = getTableConfig(studentGuardians).primaryKeys[0]?.columns.map((c) => c.name);
    expect(guardianPk).toEqual(['user_id', 'student_id']);

    const enrollmentPk = getTableConfig(studentCourseEnrollments).primaryKeys[0]?.columns.map((c) => c.name);
    expect(enrollmentPk).toEqual(['student_id', 'course_id']);

    const progressPk = getTableConfig(topicProgress).primaryKeys[0]?.columns.map((c) => c.name);
    expect(progressPk).toEqual(['student_id', 'course_id', 'topic_type', 'topic_id']);

    const vocabPk = getTableConfig(vocabSrs).primaryKeys[0]?.columns.map((c) => c.name);
    expect(vocabPk).toEqual(['student_id', 'course_id', 'word_id']);

    const unlockPk = getTableConfig(studentUnlocks).primaryKeys[0]?.columns.map((c) => c.name);
    expect(unlockPk).toEqual(['student_id', 'item_type', 'item_id']);
  });

  it('defines unique index on attempt_events(student_id, course_id, client_event_id)', () => {
    const config = getTableConfig(attemptEvents);
    const uniqueIdx = config.indexes.find((idx) => {
      if (!idx.config.unique) return false;
      const colNames = idx.config.columns.map((c) => ('name' in c ? c.name : ''));
      return colNames[0] === 'student_id' && colNames[1] === 'course_id' && colNames[2] === 'client_event_id';
    });
    expect(uniqueIdx).toBeDefined();
  });

  it('defines speaking_audio_blobs with bytea audio_data and ON DELETE CASCADE FK to speaking_recordings.id', () => {
    const config = getTableConfig(speakingAudioBlobs);
    const audioCol = config.columns.find((c) => c.name === 'audio_data');
    expect(audioCol?.getSQLType()).toBe('bytea');

    const recordingFk = config.foreignKeys.find((fk) => {
      const ref = fk.reference();
      return (
        getTableName(ref.foreignTable) === 'speaking_recordings' &&
        ref.columns[0]?.name === 'recording_id' &&
        ref.foreignColumns[0]?.name === 'id'
      );
    });
    expect(recordingFk).toBeDefined();
    expect(recordingFk?.onDelete).toBe('cascade');
  });

  it('matches all required columns on students and speaking_recordings', () => {
    const studentCols = getTableConfig(students).columns.map((c) => c.name);
    expect(studentCols).toEqual([
      'id',
      'display_name',
      'student_code',
      'pin_hash',
      'avatar_config_json',
      'room_config_json',
      'stars_balance',
      'total_stars_earned',
      'xp',
      'streak_days',
      'streak_freeze_available',
      'streak_freeze_refreshed_at',
      'last_active_date',
      'turkish_help_default',
      'preferred_voice',
      'preferred_rate',
      'created_at',
    ]);

    const recordingCols = getTableConfig(speakingRecordings).columns.map((c) => c.name);
    expect(recordingCols).toEqual([
      'id',
      'student_id',
      'course_id',
      'client_recording_id',
      'ladder_id',
      'rung_index',
      'prompt_text',
      'mime_type',
      'duration_ms',
      'size_bytes',
      'transcript_preview',
      'expires_at',
      'audio_deleted_at',
      'adult_feedback_note',
      'adult_sticker',
      'bonus_stars_awarded',
      'feedback_seen_by_student',
      'reviewed_by_user_id',
      'created_at',
      'reviewed_at',
    ]);
  });

  it('validates DATABASE_URL in createDb and validates PIN/password in seedInitialAccounts', async () => {
    const prevUrl = process.env.DATABASE_URL;
    try {
      delete process.env.DATABASE_URL;
      expect(() => createDb()).toThrow(/DATABASE_URL/);
    } finally {
      if (prevUrl !== undefined) {
        process.env.DATABASE_URL = prevUrl;
      }
    }

    const fakeDb = {} as Parameters<typeof seedInitialAccounts>[0];
    await expect(
      seedInitialAccounts(fakeDb, {
        adultEmail: 'teacher@example.com',
        adultPassword: 'ChangeMe123!',
        adultRole: 'teacher',
        adultName: 'Teacher',
        studentName: 'Ada',
        studentCode: 'ADA-2026',
        studentPin: '12',
      }),
    ).rejects.toThrow(/4-digit/);
  });
});
