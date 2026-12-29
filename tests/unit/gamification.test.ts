import { describe, expect, it } from 'vitest';
import {
  BRAIN_BREAKS,
  EXPLORER_RANKS,
  GAMIFICATION_CATALOG,
  SHOP_CATALOG,
  STICKER_CATALOG,
  getShopItemById,
  getStickerById,
} from '@/content/gamification/catalog';
import { SHOP_SLOTS, validateGamificationCatalog } from '@/content/types';
import {
  A1_CERTIFICATE_THRESHOLDS,
  A2_CERTIFICATE_THRESHOLDS,
  buildTodaysAdventure,
  computeNextStreak,
  evaluateCertificates,
  evaluateUnlockedStickers,
  getExplorerRank,
  getExplorerRankProgress,
  type ActiveAssignment,
  type StudentProgressSnapshot,
} from '@/lib/gamification';

function createEmptySnapshot(
  overrides: Partial<StudentProgressSnapshot> = {},
): StudentProgressSnapshot {
  return {
    grammarA1Completed: 0,
    grammarA2Completed: 0,
    grammarCompletedWorlds: [],
    grammarTotalCrowns: 0,
    vocabA1Mastered: 0,
    vocabTotalMastered: 0,
    vocabSetsStarted: 0,
    readingA1Completed: 0,
    readingA2Completed: 0,
    readingCompletedThemes: [],
    speakingRungsSaved: 0,
    speakingLaddersWithRecordings: 0,
    streakDays: 0,
    totalStarsEarned: 0,
    ...overrides,
  };
}

describe('Gamification Catalog', () => {
  it('passes validateGamificationCatalog with >=48 stickers, all 6 shop slots, 24 breaks, and 6 ranks', () => {
    const report = validateGamificationCatalog(GAMIFICATION_CATALOG);
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(STICKER_CATALOG.length).toBeGreaterThanOrEqual(48);
    expect(BRAIN_BREAKS).toHaveLength(24);
    expect(EXPLORER_RANKS).toHaveLength(6);

    const coveredSlots = new Set(SHOP_CATALOG.map((item) => item.slot));
    for (const slot of SHOP_SLOTS) {
      expect(coveredSlots.has(slot)).toBe(true);
    }

    for (const activity of BRAIN_BREAKS) {
      expect(activity.seconds).toBeGreaterThanOrEqual(15);
      expect(activity.seconds).toBeLessThanOrEqual(30);
    }

    expect(getShopItemById(SHOP_CATALOG[0]!.id)).toEqual(SHOP_CATALOG[0]);
    expect(getStickerById(STICKER_CATALOG[0]!.id)).toEqual(STICKER_CATALOG[0]);
  });
});

describe('Explorer Ranks', () => {
  it('evaluates certificates against the selected course requirements', () => {
    const snapshot = createEmptySnapshot({ grammarA1Completed: 1, vocabA1Mastered: 1, readingA1Completed: 1, speakingLaddersWithRecordings: 1 });
    const thresholds = { a1: { grammarA1: 1, vocabA1: 1, readingA1: 1, speakingLadders: 1 }, a2: { grammarA2: 2, vocabTotal: 2, readingA2: 2, speakingLadders: 2 } };
    expect(evaluateCertificates(snapshot, thresholds).a1.unlocked).toBe(true);
  });
  it('maps XP deterministically across all 6 Explorer Ranks', () => {
    expect(getExplorerRank(-10).level).toBe(1);
    expect(getExplorerRank(0).level).toBe(1);
    expect(getExplorerRank(0).titleEn).toBe('Seedling');

    const lastRank = EXPLORER_RANKS[EXPLORER_RANKS.length - 1]!;
    expect(getExplorerRank(lastRank.minXp).level).toBe(6);
    expect(getExplorerRank(lastRank.minXp + 5000).titleEn).toBe('A2 Master');

    const mid = getExplorerRankProgress(EXPLORER_RANKS[1]!.minXp);
    expect(mid.current.level).toBe(2);
    expect(mid.next?.level).toBe(3);
    expect(mid.progressPercent).toBe(0);

    const maxed = getExplorerRankProgress(lastRank.minXp + 500);
    expect(maxed.next).toBeNull();
    expect(maxed.progressPercent).toBe(100);
  });
});

describe('Weekly Streak Freeze Engine (Review Focus #4)', () => {
  it('starts a new streak at 1 on first activity', () => {
    const now = new Date('2026-12-08T10:00:00Z');
    const result = computeNextStreak(
      {
        streakDays: 0,
        lastActiveDate: null,
        streakFreezeAvailable: true,
        streakFreezeRefreshedAt: null,
      },
      '2026-12-08',
      now,
    );

    expect(result.streakDays).toBe(1);
    expect(result.lastActiveDate).toBe('2026-12-08');
    expect(result.streakFreezeAvailable).toBe(true);
    expect(result.freezeConsumed).toBe(false);
    expect(result.streakReset).toBe(false);
  });

  it('keeps streak unchanged on same-day activity and increments on consecutive day', () => {
    const now = new Date('2026-12-08T15:00:00Z');
    const sameDay = computeNextStreak(
      {
        streakDays: 5,
        lastActiveDate: '2026-12-08',
        streakFreezeAvailable: true,
        streakFreezeRefreshedAt: new Date('2026-12-05T10:00:00Z'),
      },
      '2026-12-08',
      now,
    );
    expect(sameDay.streakDays).toBe(5);
    expect(sameDay.freezeConsumed).toBe(false);

    const nextDay = computeNextStreak(
      {
        streakDays: 5,
        lastActiveDate: '2026-12-07',
        streakFreezeAvailable: true,
        streakFreezeRefreshedAt: new Date('2026-12-05T10:00:00Z'),
      },
      '2026-12-08',
      now,
    );
    expect(nextDay.streakDays).toBe(6);
    expect(nextDay.freezeConsumed).toBe(false);
    expect(nextDay.streakFreezeAvailable).toBe(true);
  });

  it('preserves streakDays and consumes Streak Freeze Shield when missing exactly 1 calendar day', () => {
    const now = new Date('2026-12-08T10:00:00Z');
    const result = computeNextStreak(
      {
        streakDays: 9,
        lastActiveDate: '2026-12-06',
        streakFreezeAvailable: true,
        streakFreezeRefreshedAt: new Date('2026-12-01T10:00:00Z'),
      },
      '2026-12-08',
      now,
    );

    expect(result.streakDays).toBe(9);
    expect(result.freezeConsumed).toBe(true);
    expect(result.streakFreezeAvailable).toBe(false);
    expect(result.streakFreezeRefreshedAt.toISOString()).toBe(now.toISOString());
    expect(result.streakReset).toBe(false);
  });

  it('gently resets streakDays to 1 when missing 1 day with no shield available', () => {
    const now = new Date('2026-12-08T10:00:00Z');
    const result = computeNextStreak(
      {
        streakDays: 9,
        lastActiveDate: '2026-12-06',
        streakFreezeAvailable: false,
        streakFreezeRefreshedAt: new Date('2026-12-05T10:00:00Z'),
      },
      '2026-12-08',
      now,
    );

    expect(result.streakDays).toBe(1);
    expect(result.freezeConsumed).toBe(false);
    expect(result.streakFreezeAvailable).toBe(false);
    expect(result.streakReset).toBe(true);
  });

  it('gently resets streakDays to 1 without wasting shield when missing 2+ consecutive days', () => {
    const now = new Date('2026-12-08T10:00:00Z');
    const result = computeNextStreak(
      {
        streakDays: 12,
        lastActiveDate: '2026-12-05',
        streakFreezeAvailable: true,
        streakFreezeRefreshedAt: new Date('2026-12-01T10:00:00Z'),
      },
      '2026-12-08',
      now,
    );

    expect(result.streakDays).toBe(1);
    expect(result.freezeConsumed).toBe(false);
    expect(result.streakFreezeAvailable).toBe(true);
    expect(result.streakReset).toBe(true);
  });

  it('replenishes the Streak Freeze Shield every 7 days after consumption', () => {
    const consumedAt = new Date('2026-12-01T10:00:00Z');

    // Day 6: not yet refreshed
    const day6 = computeNextStreak(
      {
        streakDays: 6,
        lastActiveDate: '2026-12-06',
        streakFreezeAvailable: false,
        streakFreezeRefreshedAt: consumedAt,
      },
      '2026-12-07',
      new Date('2026-12-07T09:59:59Z'),
    );
    expect(day6.streakDays).toBe(7);
    expect(day6.streakFreezeAvailable).toBe(false);
    expect(day6.shieldRefreshed).toBe(false);

    // Day 7: replenishes automatically
    const day7Now = new Date('2026-12-08T10:00:00Z');
    const day7 = computeNextStreak(
      {
        streakDays: 7,
        lastActiveDate: '2026-12-07',
        streakFreezeAvailable: false,
        streakFreezeRefreshedAt: consumedAt,
      },
      '2026-12-08',
      day7Now,
    );
    expect(day7.streakDays).toBe(8);
    expect(day7.streakFreezeAvailable).toBe(true);
    expect(day7.shieldRefreshed).toBe(true);
    expect(day7.streakFreezeRefreshedAt.toISOString()).toBe(day7Now.toISOString());
  });
});

describe("Today's Adventure Daily Quest Builder", () => {
  it('prioritizes active Focus assignment in Slot 1, due SRS vocab in Slot 2, and next lesson in Slot 3', () => {
    const snapshot = createEmptySnapshot({
      nextGrammarUnit: {
        id: 'unit-05',
        slug: 'possessives',
        titleEn: "Possessive Adjectives & 's",
        titleTr: "İyelik Sıfatları ve 's",
        emoji: '🎒',
      },
      nextReadingPassage: {
        id: 'reading-01',
        slug: 'mochi-the-rescue-kitten',
        titleEn: 'Mochi the Rescue Kitten',
        titleTr: 'Kurtarılan Yavru Kedi Mochi',
        emoji: '🐱',
      },
    });

    const assignments: ActiveAssignment[] = [
      {
        id: 'assign-done',
        topicType: 'grammar',
        topicId: 'unit-01',
        titleEn: 'Already Finished',
        completedAt: new Date('2026-12-07T12:00:00Z'),
      },
      {
        id: 'assign-later',
        topicType: 'reading',
        topicId: 'reading-02',
        titleEn: 'Breakfast on the Space Station',
        dueDate: new Date('2026-12-12T12:00:00Z'),
        completedAt: null,
      },
      {
        id: 'assign-urgent',
        topicType: 'grammar',
        topicId: 'unit-13',
        titleEn: 'Present Simple — Affirmative',
        titleTr: 'Geniş Zaman — Olumlu',
        note: 'Practice he/she/it -s!',
        dueDate: new Date('2026-12-09T12:00:00Z'),
        completedAt: null,
      },
    ];

    const tasks = buildTodaysAdventure(snapshot, assignments, 12);

    expect(tasks).toHaveLength(3);
    expect(tasks[0]!.source).toBe('focus_assignment');
    expect(tasks[0]!.topicId).toBe('unit-13');
    expect(tasks[1]!.source).toBe('due_vocab');
    expect(tasks[1]!.topicType).toBe('vocab_srs');
    expect(tasks[2]!.source).toBe('next_lesson');
    expect(tasks[2]!.topicId).toBe('unit-05');
  });

  it('always produces 3 distinct tasks even with no assignments and zero due vocab', () => {
    const tasks = buildTodaysAdventure(createEmptySnapshot(), [], 0);
    expect(tasks).toHaveLength(3);
    const ids = new Set(tasks.map((task) => `${task.topicType}:${task.topicId}`));
    expect(ids.size).toBe(3);
  });
});

describe('Certificate Thresholds (Review Focus #5)', () => {
  it('locks A1 when meeting 3 of 4 thresholds and reports exact remaining counts', () => {
    const snapshot = createEmptySnapshot({
      grammarA1Completed: A1_CERTIFICATE_THRESHOLDS.grammarA1 - 1, // 19/24
      vocabA1Mastered: A1_CERTIFICATE_THRESHOLDS.vocabA1, // 200
      readingA1Completed: A1_CERTIFICATE_THRESHOLDS.readingA1, // 8
      speakingLaddersWithRecordings: A1_CERTIFICATE_THRESHOLDS.speakingLadders, // 6
    });

    const result = evaluateCertificates(snapshot);
    expect(result.a1.unlocked).toBe(false);
    expect(result.a1.grammarRemaining).toBe(1);
    expect(result.a1.vocabRemaining).toBe(0);
    expect(result.a1.readingRemaining).toBe(0);
    expect(result.a1.speakingRemaining).toBe(0);
    expect(result.a2.unlocked).toBe(false);
  });

  it('locks A1 on every single one-below boundary', () => {
    expect(
      evaluateCertificates(
        createEmptySnapshot({
          grammarA1Completed: 20,
          vocabA1Mastered: 199,
          readingA1Completed: 8,
          speakingLaddersWithRecordings: 6,
        }),
      ).a1,
    ).toMatchObject({ unlocked: false, vocabRemaining: 1 });

    expect(
      evaluateCertificates(
        createEmptySnapshot({
          grammarA1Completed: 20,
          vocabA1Mastered: 200,
          readingA1Completed: 7,
          speakingLaddersWithRecordings: 6,
        }),
      ).a1,
    ).toMatchObject({ unlocked: false, readingRemaining: 1 });

    expect(
      evaluateCertificates(
        createEmptySnapshot({
          grammarA1Completed: 20,
          vocabA1Mastered: 200,
          readingA1Completed: 8,
          speakingLaddersWithRecordings: 5,
        }),
      ).a1,
    ).toMatchObject({ unlocked: false, speakingRemaining: 1 });
  });

  it('unlocks A1 at exact thresholds (20, 200, 8, 6) while keeping A2 locked', () => {
    const result = evaluateCertificates(
      createEmptySnapshot({
        grammarA1Completed: 20,
        vocabA1Mastered: 200,
        vocabTotalMastered: 200,
        readingA1Completed: 8,
        speakingLaddersWithRecordings: 6,
      }),
    );

    expect(result.a1.unlocked).toBe(true);
    expect(result.a1.grammarRemaining).toBe(0);
    expect(result.a1.vocabRemaining).toBe(0);
    expect(result.a1.readingRemaining).toBe(0);
    expect(result.a1.speakingRemaining).toBe(0);

    expect(result.a2.unlocked).toBe(false);
    expect(result.a2.grammarRemaining).toBe(A2_CERTIFICATE_THRESHOLDS.grammarA2);
    expect(result.a2.vocabRemaining).toBe(200);
    expect(result.a2.readingRemaining).toBe(A2_CERTIFICATE_THRESHOLDS.readingA2);
    expect(result.a2.speakingRemaining).toBe(6);
  });

  it('requires A1 completion in addition to A2 thresholds before unlocking A2', () => {
    // Meets all 4 A2 numbers, but A1 grammar is 19/24
    const missingA1 = evaluateCertificates(
      createEmptySnapshot({
        grammarA1Completed: 19,
        grammarA2Completed: 13,
        vocabA1Mastered: 200,
        vocabTotalMastered: 400,
        readingA1Completed: 8,
        readingA2Completed: 8,
        speakingLaddersWithRecordings: 12,
      }),
    );
    expect(missingA1.a1.unlocked).toBe(false);
    expect(missingA1.a2.unlocked).toBe(false);
    expect(missingA1.a2.requiresA1Unlock).toBe(true);

    // Meets A1, misses A2 grammar by 1 (12/16)
    const missingA2Grammar = evaluateCertificates(
      createEmptySnapshot({
        grammarA1Completed: 20,
        grammarA2Completed: 12,
        vocabA1Mastered: 200,
        vocabTotalMastered: 400,
        readingA1Completed: 8,
        readingA2Completed: 8,
        speakingLaddersWithRecordings: 12,
      }),
    );
    expect(missingA2Grammar.a1.unlocked).toBe(true);
    expect(missingA2Grammar.a2.unlocked).toBe(false);
    expect(missingA2Grammar.a2.grammarRemaining).toBe(1);

    // Meets both A1 (20, 200, 8, 6) and A2 (13, 400, 8, 12)
    const fullMastery = evaluateCertificates(
      createEmptySnapshot({
        grammarA1Completed: 20,
        grammarA2Completed: 13,
        vocabA1Mastered: 200,
        vocabTotalMastered: 400,
        readingA1Completed: 8,
        readingA2Completed: 8,
        speakingLaddersWithRecordings: 12,
      }),
    );
    expect(fullMastery.a1.unlocked).toBe(true);
    expect(fullMastery.a2.unlocked).toBe(true);
    expect(fullMastery.a2.requiresA1Unlock).toBe(false);
    expect(fullMastery.a2.grammarRemaining).toBe(0);
    expect(fullMastery.a2.vocabRemaining).toBe(0);
    expect(fullMastery.a2.readingRemaining).toBe(0);
    expect(fullMastery.a2.speakingRemaining).toBe(0);
  });
});

describe('Sticker Auto-Unlock Evaluator', () => {
  it('returns newly unlocked sticker IDs and skips already-owned stickers', () => {
    const snapshot = createEmptySnapshot({
      grammarA1Completed: 20,
      grammarCompletedWorlds: [1, 2],
      grammarTotalCrowns: 35,
      vocabA1Mastered: 200,
      vocabTotalMastered: 200,
      vocabSetsStarted: 5,
      readingA1Completed: 8,
      readingCompletedThemes: ['animals_nature'],
      speakingRungsSaved: 15,
      speakingLaddersWithRecordings: 6,
      streakDays: 7,
      totalStarsEarned: 260,
    });

    const firstPass = evaluateUnlockedStickers(snapshot, new Set());
    expect(firstPass.length).toBeGreaterThan(10);
    expect(firstPass).toContain('sticker-world-1');
    expect(firstPass).toContain('sticker-vocab-50');
    expect(firstPass).toContain('sticker-streak-7');
    expect(firstPass).toContain('sticker-cert-a1');
    expect(firstPass).not.toContain('sticker-cert-a2');

    // Second pass with all firstPass stickers owned should return empty array
    const secondPass = evaluateUnlockedStickers(snapshot, new Set(firstPass));
    expect(secondPass).toEqual([]);
  });
});
