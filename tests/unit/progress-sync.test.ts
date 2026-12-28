import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { DbClient } from '@/db';
import {
  attemptEvents,
  assignments,
  speakingRecordings,
  studentUnlocks,
  students,
  topicProgress,
  vocabSrs,
} from '@/db/schema';
import { VOCAB_WORDS } from '@/content/vocabulary';
import {
  buildStudentSnapshotFromRows,
  recordStudentAttempts,
  recordVocabReviews,
} from '@/lib/progress-service';
import { POST as postAttempts } from '@/app/api/student/attempts/route';
import { POST as postVocabReview } from '@/app/api/student/vocab-review/route';
import { GET as getProgress } from '@/app/api/student/progress/route';
import * as sessionMod from '@/lib/auth/session';
import * as dbMod from '@/db';
import * as courseRegistry from '@/content/courses/registry';

interface InMemoryState {
  student: {
    id: string;
    displayName: string;
    studentCode: string;
    starsBalance: number;
    totalStarsEarned: number;
    xp: number;
    streakDays: number;
    streakFreezeAvailable: boolean;
    streakFreezeRefreshedAt: Date | null;
    lastActiveDate: string | null;
    avatarConfigJson: Record<string, unknown>;
    roomConfigJson: Record<string, unknown>;
    turkishHelpDefault: boolean;
    preferredVoice: 'female' | 'male';
    preferredRate: number;
  };
  attemptEvents: Map<
    string,
    { id: string; studentId: string; clientEventId: string; wasCorrect: boolean }
  >;
  topicProgress: Map<
    string,
    {
      studentId: string;
      topicType: string;
      topicId: string;
      status: 'not_started' | 'in_progress' | 'completed';
      crowns: number;
      bestScore: number;
      attempts: number;
      completedAt: Date | null;
      updatedAt: Date;
    }
  >;
  vocabSrs: Map<
    string,
    {
      studentId: string;
      wordId: string;
      box: number;
      correctCount: number;
      wrongCount: number;
      nextReviewAt: Date;
      lastReviewedAt: Date | null;
    }
  >;
  unlocks: Set<string>;
}

function createInMemoryProgressDb(state: InMemoryState): DbClient {
  const tx = {
    select: () => ({
      from: (table: unknown) => {
        const makeWhere = () => ({
          limit: async () => {
            if (table === students) return [state.student];
            if (table === topicProgress) {
              return Array.from(state.topicProgress.values());
            }
            if (table === vocabSrs) {
              return Array.from(state.vocabSrs.values());
            }
            return [];
          },
          then: (resolve: (val: unknown) => void) => {
            if (table === topicProgress) {
              resolve(Array.from(state.topicProgress.values()));
              return;
            }
            if (table === vocabSrs) {
              resolve(Array.from(state.vocabSrs.values()));
              return;
            }
            if (table === speakingRecordings) {
              resolve([]);
              return;
            }
            if (table === studentUnlocks) {
              resolve(
                Array.from(state.unlocks).map((k) => {
                  const [itemType, itemId] = k.split(':');
                  return { itemType, itemId };
                }),
              );
              return;
            }
            resolve([]);
          },
        });
        return { where: makeWhere };
      },
    }),
    insert: (table: unknown) => ({
      values: (val: Record<string, unknown> | Array<Record<string, unknown>>) => {
        const rows = Array.isArray(val) ? val : [val];
        return {
          onConflictDoNothing: () => ({
            returning: async () => {
              if (table === attemptEvents) {
                const inserted: Array<{
                  id: string;
                  wasCorrect: boolean;
                  clientEventId: string;
                }> = [];
                for (const r of rows) {
                  const key = `${String(r.studentId)}:${String(r.courseId)}:${String(r.clientEventId)}`;
                  if (!state.attemptEvents.has(key)) {
                    const entry = {
                      id: `ev-${state.attemptEvents.size + 1}`,
                      studentId: String(r.studentId),
                      clientEventId: String(r.clientEventId),
                      wasCorrect: Boolean(r.wasCorrect),
                    };
                    state.attemptEvents.set(key, entry);
                    inserted.push({
                      id: entry.id,
                      wasCorrect: entry.wasCorrect,
                      clientEventId: entry.clientEventId,
                    });
                  }
                }
                return inserted;
              }
              if (table === studentUnlocks) {
                const inserted: Array<{ itemId: string }> = [];
                for (const r of rows) {
                  const k = `${String(r.itemType)}:${String(r.itemId)}`;
                  if (!state.unlocks.has(k)) {
                    state.unlocks.add(k);
                    inserted.push({ itemId: String(r.itemId) });
                  }
                }
                return inserted;
              }
              return [];
            },
            then: (resolve: (val: unknown) => void) => {
              if (table === studentUnlocks) {
                for (const r of rows) {
                  state.unlocks.add(`${String(r.itemType)}:${String(r.itemId)}`);
                }
              }
              resolve(undefined);
            },
          }),
          onConflictDoUpdate: () => {
            if (table === topicProgress) {
              for (const r of rows) {
                const key = `${String(r.studentId)}:${String(r.topicType)}:${String(r.topicId)}`;
                state.topicProgress.set(key, {
                  studentId: String(r.studentId),
                  topicType: String(r.topicType),
                  topicId: String(r.topicId),
                  status: r.status as 'not_started' | 'in_progress' | 'completed',
                  crowns: Number(r.crowns),
                  bestScore: Number(r.bestScore),
                  attempts: Number(r.attempts),
                  completedAt: (r.completedAt as Date | null) ?? null,
                  updatedAt: (r.updatedAt as Date) ?? new Date(),
                });
              }
            } else if (table === vocabSrs) {
              for (const r of rows) {
                const key = `${String(r.studentId)}:${String(r.wordId)}`;
                state.vocabSrs.set(key, {
                  studentId: String(r.studentId),
                  wordId: String(r.wordId),
                  box: Number(r.box),
                  correctCount: Number(r.correctCount),
                  wrongCount: Number(r.wrongCount),
                  nextReviewAt: r.nextReviewAt as Date,
                  lastReviewedAt: (r.lastReviewedAt as Date | null) ?? null,
                });
              }
            }
            return Promise.resolve();
          },
        };
      },
    }),
    update: (table: unknown) => ({
      set: (patch: Record<string, unknown>) => ({
        where: async () => {
          if (table === students) {
            if (typeof patch.starsBalance === 'number') {
              state.student.starsBalance = patch.starsBalance;
            }
            if (typeof patch.totalStarsEarned === 'number') {
              state.student.totalStarsEarned = patch.totalStarsEarned;
            }
            if (typeof patch.xp === 'number') {
              state.student.xp = patch.xp;
            }
            if (typeof patch.streakDays === 'number') {
              state.student.streakDays = patch.streakDays;
            }
            if (typeof patch.streakFreezeAvailable === 'boolean') {
              state.student.streakFreezeAvailable = patch.streakFreezeAvailable;
            }
            if (patch.streakFreezeRefreshedAt instanceof Date) {
              state.student.streakFreezeRefreshedAt = patch.streakFreezeRefreshedAt;
            }
            if (typeof patch.lastActiveDate === 'string') {
              state.student.lastActiveDate = patch.lastActiveDate;
            }
          } else if (table === assignments) {
            // no-op for in-memory test
          }
        },
      }),
    }),
  };

  return {
    ...tx,
    transaction: async <T>(fn: (trx: unknown) => Promise<T>): Promise<T> => fn(tx),
  } as unknown as DbClient;
}

function makeBaseState(): InMemoryState {
  return {
    student: {
      id: 'student-ada-1',
      displayName: 'Ada',
      studentCode: 'ADA-2026',
      starsBalance: 10,
      totalStarsEarned: 10,
      xp: 0,
      streakDays: 0,
      streakFreezeAvailable: true,
      streakFreezeRefreshedAt: null,
      lastActiveDate: null,
      avatarConfigJson: {},
      roomConfigJson: {},
      turkishHelpDefault: true,
      preferredVoice: 'female',
      preferredRate: 0.9,
    },
    attemptEvents: new Map(),
    topicProgress: new Map(),
    vocabSrs: new Map(),
    unlocks: new Set(),
  };
}

describe('idempotent progress sync & monotonic crowns (Phase 2 Review Focus #2)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('deduplicates a replay within a course while allowing the same event ID in a second course', async () => {
    const original = courseRegistry.getCoursePackage;
    vi.spyOn(courseRegistry, 'getCoursePackage').mockImplementation(id => original(id === 'course-two' ? 'luna-a1-a2' : id));
    const state = makeBaseState();
    const db = createInMemoryProgressDb(state);
    const event = { clientEventId: 'same-event', topicType: 'grammar', topicId: 'a1-u01-to-be', questionId: 'q1', promptText: 'Pick one', expectedAnswer: 'is', chosenAnswer: 'is', wasCorrect: true };
    const first = await recordStudentAttempts(db, state.student.id, { courseId: 'luna-a1-a2', events: [event] });
    const replay = await recordStudentAttempts(db, state.student.id, { courseId: 'luna-a1-a2', events: [event] });
    const second = await recordStudentAttempts(db, state.student.id, { courseId: 'course-two', events: [event] });
    expect(first.insertedCount).toBe(1);
    expect(replay.duplicateCount).toBe(1);
    expect(second.insertedCount).toBe(1);
    expect(state.attemptEvents.size).toBe(2);
  });

  it('inserts 5 attempt events once and awards zero duplicate stars on identical clientEventId replay', async () => {
    const state = makeBaseState();
    const db = createInMemoryProgressDb(state);
    const now = new Date('2026-12-08T10:00:00Z');

    const payload = {
      events: Array.from({ length: 5 }, (_, idx) => ({
        clientEventId: `evt-${idx + 1}`,
        topicType: 'grammar',
        topicId: 'a1-u01-to-be',
        questionId: `q-${idx + 1}`,
        promptText: `Question ${idx + 1}`,
        expectedAnswer: 'is',
        chosenAnswer: 'is',
        wasCorrect: true,
        answeredAt: now.toISOString(),
      })),
      topicCompletion: {
        topicType: 'grammar',
        topicId: 'a1-u01-to-be',
        score: 5,
        total: 5,
      },
    };

    const first = await recordStudentAttempts(db, 'student-ada-1', payload, now);
    expect(first.insertedCount).toBe(5);
    expect(first.duplicateCount).toBe(0);
    expect(first.starsAwarded).toBeGreaterThan(0);
    expect(state.attemptEvents.size).toBe(5);
    const starsAfterFirst = state.student.starsBalance;
    const xpAfterFirst = state.student.xp;

    // Replay the exact same batch (simulating Wi-Fi retry)
    const replay = await recordStudentAttempts(db, 'student-ada-1', payload, now);
    expect(replay.insertedCount).toBe(0);
    expect(replay.duplicateCount).toBe(5);
    expect(replay.starsAwarded).toBe(0);
    expect(replay.xpAwarded).toBe(0);
    expect(state.attemptEvents.size).toBe(5);
    expect(state.student.starsBalance).toBe(starsAfterFirst);
    expect(state.student.xp).toBe(xpAfterFirst);
  });

  it('never downgrades topicProgress.crowns or bestScore on a lower replay score', async () => {
    const state = makeBaseState();
    const db = createInMemoryProgressDb(state);
    const now = new Date('2026-12-08T10:00:00Z');

    // First play: 5/5 -> 3 crowns, 100%
    await recordStudentAttempts(
      db,
      'student-ada-1',
      {
        events: [
          {
            clientEventId: 'play1-q1',
            topicType: 'grammar',
            topicId: 'a1-u01-to-be',
            questionId: 'q-1',
            promptText: 'She ___ happy.',
            expectedAnswer: 'is',
            chosenAnswer: 'is',
            wasCorrect: true,
          },
        ],
        topicCompletion: {
          topicType: 'grammar',
          topicId: 'a1-u01-to-be',
          score: 5,
          total: 5,
        },
      },
      now,
    );

    const afterHigh = state.topicProgress.get('student-ada-1:grammar:a1-u01-to-be');
    expect(afterHigh?.crowns).toBe(3);
    expect(afterHigh?.bestScore).toBe(100);

    // Replay with lower score: 3/5 -> 1 crown, 60% -> must keep 3 crowns & 100%
    await recordStudentAttempts(
      db,
      'student-ada-1',
      {
        events: [
          {
            clientEventId: 'play2-q1',
            topicType: 'grammar',
            topicId: 'a1-u01-to-be',
            questionId: 'q-1',
            promptText: 'She ___ happy.',
            expectedAnswer: 'is',
            chosenAnswer: 'are',
            wasCorrect: false,
          },
        ],
        topicCompletion: {
          topicType: 'grammar',
          topicId: 'a1-u01-to-be',
          score: 3,
          total: 5,
        },
      },
      now,
    );

    const afterLow = state.topicProgress.get('student-ada-1:grammar:a1-u01-to-be');
    expect(afterLow?.crowns).toBe(3);
    expect(afterLow?.bestScore).toBe(100);
    expect(afterLow?.status).toBe('completed');
  });

  it('advances vocabSrs.box accurately and skips duplicate clientEventId replays', async () => {
    const state = makeBaseState();
    const db = createInMemoryProgressDb(state);
    const t1 = new Date('2026-12-08T10:00:00Z');
    const t2 = new Date('2026-12-09T10:00:00Z');

    const res1 = await recordVocabReviews(
      db,
      'student-ada-1',
      {
        reviews: [
          {
            clientEventId: 'vr-1',
            wordId: 'w-apple',
            wasCorrect: true,
            reviewedAt: t1.toISOString(),
          },
        ],
      },
      t1,
    );
    expect(res1.processedCount).toBe(1);
    expect(state.vocabSrs.get('student-ada-1:w-apple')?.box).toBe(1);

    // Replay same clientEventId -> skipped, box stays 1
    const replay = await recordVocabReviews(
      db,
      'student-ada-1',
      {
        reviews: [
          {
            clientEventId: 'vr-1',
            wordId: 'w-apple',
            wasCorrect: true,
            reviewedAt: t1.toISOString(),
          },
        ],
      },
      t1,
    );
    expect(replay.processedCount).toBe(0);
    expect(replay.duplicateCount).toBe(1);
    expect(replay.starsAwarded).toBe(0);
    expect(state.vocabSrs.get('student-ada-1:w-apple')?.box).toBe(1);

    // New review on next day -> advances to Box 2
    const res2 = await recordVocabReviews(
      db,
      'student-ada-1',
      {
        reviews: [
          {
            clientEventId: 'vr-2',
            wordId: 'w-apple',
            wasCorrect: true,
            reviewedAt: t2.toISOString(),
          },
        ],
      },
      t2,
    );
    expect(res2.processedCount).toBe(1);
    expect(state.vocabSrs.get('student-ada-1:w-apple')?.box).toBe(2);
  });

  it('rejects unauthenticated requests with 401 and adult cookies with 403', async () => {
    vi.spyOn(dbMod, 'getDb').mockReturnValue({} as DbClient);

    // Unauthenticated -> 401
    vi.spyOn(sessionMod, 'getCurrentActor').mockResolvedValueOnce(null);
    const unauthRes = await postAttempts(
      new Request('http://localhost/api/student/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events: [] }),
      }),
    );
    expect(unauthRes.status).toBe(401);

    // Adult actor -> 403 on student-write & student-progress routes
    const adultActor: sessionMod.AuthActor = {
      kind: 'adult',
      userId: 'adult-1',
      role: 'parent',
      displayName: 'Parent',
      email: 'parent@example.com',
    };

    vi.spyOn(sessionMod, 'getCurrentActor').mockResolvedValueOnce(adultActor);
    const adultAttemptsRes = await postAttempts(
      new Request('http://localhost/api/student/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ events: [] }),
      }),
    );
    expect(adultAttemptsRes.status).toBe(403);

    vi.spyOn(sessionMod, 'getCurrentActor').mockResolvedValueOnce(adultActor);
    const adultVocabRes = await postVocabReview(
      new Request('http://localhost/api/student/vocab-review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviews: [] }),
      }),
    );
    expect(adultVocabRes.status).toBe(403);

    vi.spyOn(sessionMod, 'getCurrentActor').mockResolvedValueOnce(adultActor);
    const adultProgressRes = await getProgress(new Request('http://localhost/api/student/progress'));
    expect(adultProgressRes.status).toBe(403);
  });

  it('resolves vocabA1Mastered and vocabSetsStarted from exact VOCAB_WORDS metadata (A1 vs A2)', () => {
    const a1Words = VOCAB_WORDS.filter((w) => w.cefr === 'A1').slice(0, 3);
    const a2Words = VOCAB_WORDS.filter((w) => w.cefr === 'A2').slice(0, 2);
    const unmasteredA1 = VOCAB_WORDS.filter((w) => w.cefr === 'A1')[3]!;

    const distinctExpectedSets = new Set([
      ...a1Words.map((w) => w.setId),
      ...a2Words.map((w) => w.setId),
      unmasteredA1.setId,
    ]);

    const snapshot = buildStudentSnapshotFromRows({
      streakDays: 3,
      totalStarsEarned: 50,
      xp: 120,
      topicProgressRows: [],
      vocabSrsRows: [
        ...a1Words.map((w) => ({ wordId: w.id, box: 3 })),
        ...a2Words.map((w) => ({ wordId: w.id, box: 5 })),
        { wordId: unmasteredA1.id, box: 2 },
      ],
      speakingRecordingRows: [],
    });

    expect(snapshot.vocabA1Mastered).toBe(3);
    expect(snapshot.vocabTotalMastered).toBe(5);
    expect(snapshot.vocabSetsStarted).toBe(distinctExpectedSets.size);
    expect(snapshot.nextVocabSet).not.toBeNull();
  });
});
