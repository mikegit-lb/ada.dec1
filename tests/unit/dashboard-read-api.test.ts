import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { DbClient } from '@/db';
import {
  assignments,
  attemptEvents,
  readingReflections,
  rewardMilestones,
  speakingRecordings,
  studentCourseEnrollments,
  studentGuardians,
  students,
  topicProgress,
  vocabSrs,
} from '@/db/schema';
import type { AudioStorage } from '@/lib/audio-storage';
import type { AuthActor } from '@/lib/auth/session';
import { getStudentDashboardOverview } from '@/lib/dashboard-service';
import { WORLD_1_UNITS } from '@/content/grammar/world-1';
import { READING_PASSAGES } from '@/content/reading';
import { VOCAB_WORDS } from '@/content/vocabulary';

const mockGetDb = vi.fn();
const mockGetCurrentActor = vi.fn();

vi.mock('@/db', () => ({
  getDb: () => mockGetDb(),
}));

vi.mock('@/lib/auth/session', () => ({
  getCurrentActor: (...args: unknown[]) => mockGetCurrentActor(...args),
}));

import { GET as getStudentsRoute } from '@/app/api/dashboard/students/route';
import { GET as getOverviewRoute } from '@/app/api/dashboard/students/[studentId]/overview/route';
import { GET as getExportCsvRoute } from '@/app/api/dashboard/students/[studentId]/export.csv/route';

const STUDENT_ACTOR: AuthActor = {
  kind: 'student',
  studentId: 'student-ada-1',
  displayName: 'Ada',
  studentCode: 'ADA-2026',
};

const PARENT_ACTOR: AuthActor = {
  kind: 'adult',
  userId: 'adult-parent-1',
  role: 'parent',
  displayName: 'Parent',
  email: 'parent@example.com',
};

interface MockTables {
  studentsRows: Array<Record<string, unknown>>;
  guardianRows: Array<{ userId: string; studentId: string }>;
  progressRows: Array<Record<string, unknown>>;
  srsRows: Array<Record<string, unknown>>;
  recordingRows: Array<Record<string, unknown>>;
  reflectionRows: Array<Record<string, unknown>>;
  assignmentRows: Array<Record<string, unknown>>;
  milestoneRows: Array<Record<string, unknown>>;
  attemptRows: Array<Record<string, unknown>>;
}

function createOverviewMockDb(tables: MockTables): {
  db: DbClient;
  updatedRecordings: Array<{ audioDeletedAt: Date }>;
} {
  const updatedRecordings: Array<{ audioDeletedAt: Date }> = [];
  let recordingSelectCount = 0;

  const makeChain = (rows: Array<Record<string, unknown>>) => {
    const promise = Promise.resolve(rows);
    const chain = {
      where: () => chain,
      orderBy: () => chain,
      limit: async (n: number) => rows.slice(0, n),
      innerJoin: () => chain,
      then: promise.then.bind(promise),
      catch: promise.catch.bind(promise),
    };
    return chain;
  };

  const db = {
    select: () => ({
      from: (table: unknown) => {
        if (table === students) return makeChain(tables.studentsRows);
        if (table === studentGuardians) return makeChain(tables.guardianRows);
        if (table === studentCourseEnrollments) return makeChain(tables.guardianRows.map(row => ({ studentId: row.studentId, courseId: 'luna-a1-a2' })));
        if (table === topicProgress) return makeChain(tables.progressRows);
        if (table === vocabSrs) return makeChain(tables.srsRows);
        if (table === speakingRecordings) {
          recordingSelectCount += 1;
          // 1st select on speakingRecordings is from purgeExpiredRecordings
          if (recordingSelectCount === 1) {
            const nowMs = new Date('2026-12-08T12:00:00Z').getTime();
            const expired = tables.recordingRows.filter(
              (r) =>
                r.audioDeletedAt === null &&
                (r.expiresAt as Date).getTime() <= nowMs,
            );
            return makeChain(expired);
          }
          return makeChain(tables.recordingRows);
        }
        if (table === readingReflections) return makeChain(tables.reflectionRows);
        if (table === assignments) return makeChain(tables.assignmentRows);
        if (table === rewardMilestones) return makeChain(tables.milestoneRows);
        if (table === attemptEvents) return makeChain(tables.attemptRows);
        return makeChain([]);
      },
    }),
    update: (table: unknown) => ({
      set: (values: Record<string, unknown>) => ({
        where: async () => {
          if (table === speakingRecordings && values.audioDeletedAt instanceof Date) {
            updatedRecordings.push({ audioDeletedAt: values.audioDeletedAt });
            // Mark expired rows as deleted in-memory so the subsequent overview query sees audioDeletedAt
            const nowMs = values.audioDeletedAt.getTime();
            for (const row of tables.recordingRows) {
              if (
                row.audioDeletedAt === null &&
                (row.expiresAt as Date).getTime() <= nowMs
              ) {
                row.audioDeletedAt = values.audioDeletedAt;
              }
            }
          }
          return [];
        },
      }),
    }),
  } as unknown as DbClient;

  return { db, updatedRecordings };
}

describe('Phase 4 Task 1: Dashboard Read APIs & Guardian Scoping', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects a student session calling GET /api/dashboard/students with 403 (Review Focus #5)', async () => {
    mockGetDb.mockReturnValue({} as DbClient);
    mockGetCurrentActor.mockResolvedValue(STUDENT_ACTOR);

    const res = await getStudentsRoute();
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: string };
    expect(body.error).toMatch(/Adult/i);
  });

  it('rejects an adult accessing an unlinked family student overview with 403', async () => {
    const { db } = createOverviewMockDb({
      studentsRows: [],
      guardianRows: [], // Not linked!
      progressRows: [],
      srsRows: [],
      recordingRows: [],
      reflectionRows: [],
      assignmentRows: [],
      milestoneRows: [],
      attemptRows: [],
    });
    mockGetDb.mockReturnValue(db);
    mockGetCurrentActor.mockResolvedValue(PARENT_ACTOR);

    const res = await getOverviewRoute(
      new Request('http://localhost/api/dashboard/students/other-student/overview'),
      { params: Promise.resolve({ studentId: 'other-student' }) },
    );
    expect(res.status).toBe(403);
  });

  it('computes A1/A2 KPIs, triggers opportunistic 10-day purge, and ranks trickyWords by wrongCount DESC', async () => {
    const now = new Date('2026-12-08T12:00:00Z');
    const removedIds: string[] = [];
    const fakeStorage: AudioStorage = {
      put: async () => {},
      get: async () => null,
      remove: async (id: string) => {
        removedIds.push(id);
      },
    };

    const { db, updatedRecordings } = createOverviewMockDb({
      studentsRows: [
        {
          id: 'student-ada-1',
          displayName: 'Ada',
          studentCode: 'ADA-2026',
          starsBalance: 120,
          totalStarsEarned: 350,
          xp: 900,
          streakDays: 6,
          lastActiveDate: '2026-12-08',
        },
      ],
      guardianRows: [{ userId: PARENT_ACTOR.userId, studentId: 'student-ada-1' }],
      progressRows: [
        // 6 A1 grammar units completed with 3 crowns (real World 1 unit IDs)
        ...WORLD_1_UNITS.map((unit) => ({
          studentId: 'student-ada-1',
          topicType: 'grammar',
          topicId: unit.id,
          status: 'completed',
          crowns: 3,
          bestScore: 100,
          attempts: 1,
          completedAt: now,
          updatedAt: now,
        })),
        // 2 A2 grammar units completed
        {
          studentId: 'student-ada-1',
          topicType: 'grammar',
          topicId: 'u25',
          status: 'completed',
          crowns: 2,
          bestScore: 85,
          attempts: 2,
          completedAt: now,
          updatedAt: now,
        },
        {
          studentId: 'student-ada-1',
          topicType: 'grammar',
          topicId: 'u26',
          status: 'completed',
          crowns: 3,
          bestScore: 100,
          attempts: 1,
          completedAt: now,
          updatedAt: now,
        },
      ],
      srsRows: [
        {
          studentId: 'student-ada-1',
          wordId: VOCAB_WORDS[0]!.id,
          box: 1,
          correctCount: 1,
          wrongCount: 5,
          nextReviewAt: now,
          lastReviewedAt: now,
        },
        {
          studentId: 'student-ada-1',
          wordId: VOCAB_WORDS[1]!.id,
          box: 2,
          correctCount: 2,
          wrongCount: 9,
          nextReviewAt: now,
          lastReviewedAt: now,
        },
        {
          studentId: 'student-ada-1',
          wordId: VOCAB_WORDS[2]!.id,
          box: 5,
          correctCount: 8,
          wrongCount: 0,
          nextReviewAt: now,
          lastReviewedAt: now,
        },
      ],
      recordingRows: [
        {
          id: 'rec-active',
          studentId: 'student-ada-1',
          ladderId: 'l01',
          rungIndex: 1,
          promptText: 'Do you like drawing?',
          mimeType: 'audio/webm',
          durationMs: 12000,
          sizeBytes: 24000,
          transcriptPreview: 'Yes I love drawing!',
          createdAt: new Date('2026-12-06T12:00:00Z'),
          expiresAt: new Date('2026-12-16T12:00:00Z'),
          audioDeletedAt: null,
          adultFeedbackNote: null,
          adultSticker: null,
          bonusStarsAwarded: 0,
          feedbackSeenByStudent: false,
          reviewedAt: null,
        },
        {
          id: 'rec-expired',
          studentId: 'student-ada-1',
          ladderId: 'l02',
          rungIndex: 2,
          promptText: 'What is your favorite food?',
          mimeType: 'audio/webm',
          durationMs: 15000,
          sizeBytes: 30000,
          transcriptPreview: null,
          createdAt: new Date('2026-11-20T12:00:00Z'),
          expiresAt: new Date('2026-11-30T12:00:00Z'),
          audioDeletedAt: null,
          adultFeedbackNote: 'Awesome job Ada!',
          adultSticker: '🌟',
          bonusStarsAwarded: 10,
          feedbackSeenByStudent: true,
          reviewedAt: new Date('2026-11-21T12:00:00Z'),
        },
      ],
      reflectionRows: [],
      assignmentRows: [],
      milestoneRows: [],
      attemptRows: [
        { id: 'ev-1', answeredAt: now },
        { id: 'ev-2', answeredAt: now },
      ],
    });

    const overview = await getStudentDashboardOverview(db, 'student-ada-1', now, fakeStorage);

    // Opportunistic purge hard-deleted the expired recording blob & stamped audioDeletedAt
    expect(removedIds).toEqual(['rec-expired']);
    expect(updatedRecordings).toHaveLength(1);

    // Catalog completeness
    expect(overview.grammarGrid).toHaveLength(40);
    expect(overview.vocabSets).toHaveLength(25);
    expect(overview.readings).toHaveLength(24);

    // Unreviewed recordings & audioExpired / daysRemaining
    expect(overview.unreviewedRecordingsCount).toBe(1);
    const activeRec = overview.recordings.find((r) => r.id === 'rec-active');
    const expiredRec = overview.recordings.find((r) => r.id === 'rec-expired');
    expect(activeRec?.audioExpired).toBe(false);
    expect(activeRec?.daysRemaining).toBe(8);
    expect(expiredRec?.audioExpired).toBe(true);
    expect(expiredRec?.daysRemaining).toBe(0);
    expect(expiredRec?.adultFeedbackNote).toBe('Awesome job Ada!');
    expect(expiredRec?.adultSticker).toBe('🌟');

    // Tricky words ranked by wrongCount DESC
    expect(overview.trickyWords).toHaveLength(2);
    expect(overview.trickyWords[0]?.wordId).toBe(VOCAB_WORDS[1]!.id);
    expect(overview.trickyWords[0]?.wrongCount).toBe(9);
    expect(overview.trickyWords[1]?.wordId).toBe(VOCAB_WORDS[0]!.id);
    expect(overview.trickyWords[1]?.wrongCount).toBe(5);

    // Vocabulary stats & A1/A2 percentages
    expect(overview.wordsMastered).toBe(1);
    expect(overview.wordsInProgress).toBe(2);
    expect(overview.a1Percent).toBeGreaterThan(0);
    expect(overview.a2Percent).toBeGreaterThan(0);
  });

  it('neutralizes CSV formula injection in displayName & reflections on GET /export.csv (Review Focus #2)', async () => {
    const now = new Date('2026-12-08T12:00:00Z');
    const { db } = createOverviewMockDb({
      studentsRows: [
        {
          id: 'student-ada-1',
          displayName: "=cmd|'/C calc'!A0",
          studentCode: 'ADA-2026',
          starsBalance: 10,
          totalStarsEarned: 10,
          xp: 50,
          streakDays: 1,
          lastActiveDate: '2026-12-08',
        },
      ],
      guardianRows: [{ userId: PARENT_ACTOR.userId, studentId: 'student-ada-1' }],
      progressRows: [],
      srsRows: [],
      recordingRows: [],
      reflectionRows: [
        {
          id: 'ref-1',
          studentId: 'student-ada-1',
          passageId: READING_PASSAGES[0]!.id,
          responseText: '+SUM(A1:A9)',
          createdAt: now,
        },
      ],
      assignmentRows: [],
      milestoneRows: [],
      attemptRows: [],
    });

    mockGetDb.mockReturnValue(db);
    mockGetCurrentActor.mockResolvedValue(PARENT_ACTOR);

    const res = await getExportCsvRoute(
      new Request('http://localhost/api/dashboard/students/student-ada-1/export.csv'),
      { params: Promise.resolve({ studentId: 'student-ada-1' }) },
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/csv');
    expect(res.headers.get('Cache-Control')).toBe('private, no-store');

    const csvText = await res.text();
    expect(csvText).toContain("'=cmd|'/C calc'!A0");
    expect(csvText).toContain("'+SUM(A1:A9)");
  });
});
