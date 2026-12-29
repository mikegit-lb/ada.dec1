import { afterEach, describe, expect, it, vi } from 'vitest';
import { getTableConfig, PgDialect } from 'drizzle-orm/pg-core';
import { assignments, attemptEvents, readingReflections, speakingRecordings, topicProgress, vocabSrs } from '@/db/schema';
import { recordAttemptsPayloadSchema, recordStudentAttempts, recordVocabReviewsPayloadSchema } from '@/lib/progress-service';
import { POST as postAttempts } from '@/app/api/student/attempts/route';
import { POST as postReflection } from '@/app/api/student/reading-reflection/route';
import { POST as postRecording } from '@/app/api/recordings/route';
import * as dbModule from '@/db';
import * as sessionModule from '@/lib/auth/session';
import type { DbClient } from '@/db';
import { resolveCurriculumTopic } from '@/lib/dashboard-service';

afterEach(() => vi.restoreAllMocks());

describe('course-scoped activity', () => {
  it('keeps activity rows scoped by course and defaults legacy rows to luna-a1-a2', () => {
    for (const table of [topicProgress, attemptEvents, vocabSrs, readingReflections, speakingRecordings, assignments]) {
      const column = getTableConfig(table).columns.find(c => c.name === 'course_id');
      expect(column?.notNull).toBe(true);
      expect(column?.default).toBe('luna-a1-a2');
    }
    expect(getTableConfig(topicProgress).primaryKeys[0].columns.map(c => c.name)).toEqual(['student_id', 'course_id', 'topic_type', 'topic_id']);
    expect(getTableConfig(vocabSrs).primaryKeys[0].columns.map(c => c.name)).toEqual(['student_id', 'course_id', 'word_id']);
  });
  it('deduplicates attempt events per student and course', () => {
    const index = getTableConfig(attemptEvents).indexes.find(i => i.config.unique);
    expect(index?.config.columns.map(c => 'name' in c ? c.name : '')).toEqual(['student_id', 'course_id', 'client_event_id']);
  });
  it('separates identical topic IDs by course when saving progress', async () => {
    const rows = new Map<string, Record<string, unknown>>();
    const dialect = new PgDialect();
    const tx = {
      select: () => ({ from: (table: unknown) => ({ where: (condition: Parameters<PgDialect['sqlToQuery']>[0]) => ({ limit: async () => {
        if (table !== topicProgress) return [{ id: 's1', starsBalance: 0, totalStarsEarned: 0, xp: 0, streakDays: 0 }];
        const query = dialect.sqlToQuery(condition);
        const params = query.params.map(String);
        return [...rows.values()].filter(row => (!query.sql.includes('"course_id"') || params.includes(String(row.courseId))) && params.includes(String(row.topicId)));
      } }) }) }),
      insert: () => ({ values: (row: Record<string, unknown>) => ({ onConflictDoUpdate: async () => { rows.set(`${row.courseId}:${row.topicId}`, row); } }) }),
    };
    const db = { transaction: async <T>(fn: (value: unknown) => Promise<T>) => fn(tx) } as unknown as DbClient;
    const payload = { events: [], topicCompletion: { topicType: 'grammar', topicId: 'same-topic', score: 0, total: 1 } };
    await recordStudentAttempts(db, 's1', { ...payload, courseId: 'course-one' });
    rows.get('course-one:same-topic')!.attempts = 4;
    await recordStudentAttempts(db, 's1', { ...payload, courseId: 'course-two' });
    expect([...rows.keys()]).toEqual(['course-one:same-topic', 'course-two:same-topic']);
    expect(rows.get('course-two:same-topic')?.attempts).toBe(1);
  });
  it('preserves selected course in attempts and vocabulary payloads while defaulting old payloads', () => {
    expect(recordAttemptsPayloadSchema.parse({ courseId: 'course-two', events: [] }).courseId).toBe('course-two');
    expect(recordAttemptsPayloadSchema.parse({ events: [] }).courseId).toBe('luna-a1-a2');
    expect(recordVocabReviewsPayloadSchema.parse({ courseId: 'course-two', reviews: [{ clientEventId: 'e', wordId: 'w', wasCorrect: true }] }).courseId).toBe('course-two');
  });
  it('does not resolve an assignment topic from another or unknown course', () => {
    expect(resolveCurriculumTopic('grammar', 'pronouns-to-be', 'unknown-course')).toBeNull();
    expect(resolveCurriculumTopic('grammar', 'pronouns-to-be', 'luna-a1-a2')?.titleEn).toBeTruthy();
  });
  it('rejects writes to an unenrolled course before recording attempts', async () => {
    const db = { select: () => ({ from: () => ({ where: () => ({ limit: async () => [] }) }) }) } as unknown as DbClient;
    vi.spyOn(dbModule, 'getDb').mockReturnValue(db);
    vi.spyOn(sessionModule, 'getCurrentActor').mockResolvedValue({ kind: 'student', studentId: 's1', displayName: 'Ada', studentCode: 'ADA-1' });
    const response = await postAttempts(new Request('http://localhost/api/student/attempts', { method: 'POST', body: JSON.stringify({ courseId: 'luna-a1-a2', events: [] }) }));
    expect(response.status).toBe(403);
  });
  it('rejects queued writes owned by a different student session', async () => {
    vi.spyOn(dbModule, 'getDb').mockReturnValue({} as DbClient);
    vi.spyOn(sessionModule, 'getCurrentActor').mockResolvedValue({ kind: 'student', studentId: 'student-two', displayName: 'Ada', studentCode: 'ADA-1' });
    const response = await postAttempts(new Request('http://localhost/api/student/attempts', { method: 'POST', headers: { 'X-Luna-Student-Id': 'student-one' }, body: JSON.stringify({ events: [] }) }));
    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ error: expect.stringMatching(/different student/i) });
  });
  it('rejects unauthenticated course writes', async () => {
    vi.spyOn(dbModule, 'getDb').mockReturnValue({} as DbClient);
    vi.spyOn(sessionModule, 'getCurrentActor').mockResolvedValue(null);
    const response = await postAttempts(new Request('http://localhost/api/student/attempts', { method: 'POST', body: JSON.stringify({ courseId: 'luna-a1-a2', events: [] }) }));
    expect(response.status).toBe(401);
  });
  it('rejects reflections and recordings for an unenrolled course', async () => {
    const db = { select: () => ({ from: () => ({ where: () => ({ limit: async () => [] }) }) }) } as unknown as DbClient;
    vi.spyOn(dbModule, 'getDb').mockReturnValue(db);
    vi.spyOn(sessionModule, 'getCurrentActor').mockResolvedValue({ kind: 'student', studentId: 's1', displayName: 'Ada', studentCode: 'ADA-1' });
    const reflection = await postReflection(new Request('http://localhost/api/student/reading-reflection', { method: 'POST', body: JSON.stringify({ courseId: 'luna-a1-a2', passageId: 'r-a1-01', responseText: 'Hello' }) }));
    expect(reflection.status).toBe(403);
    const data = new FormData();
    data.set('courseId', 'luna-a1-a2'); data.set('ladderId', 'l01'); data.set('rungIndex', '1'); data.set('promptText', 'Hello'); data.set('durationMs', '1000');
    data.set('audio', new File([new Uint8Array([1])], 'voice.webm', { type: 'audio/webm' }));
    const recording = await postRecording(new Request('http://localhost/api/recordings', { method: 'POST', body: data }));
    expect(recording.status).toBe(403);
  });
});
