import { describe, expect, it } from 'vitest';
import {
  LEITNER_INTERVAL_DAYS,
  advanceSrsBox,
  buildVocabSessionQueue,
  computeGardenStats,
  requeueMissedWord,
  type SrsRecord,
} from '@/lib/srs';
import type { VocabWord } from '@/content/types';

const DAY_MS = 24 * 60 * 60 * 1000;

function makeWord(index: number, setId = 'set-01'): VocabWord {
  return {
    id: `w-${index}`,
    setId,
    word: `word${index}`,
    turkish: `kelime${index}`,
    emoji: '🌸',
    cefr: index % 2 === 0 ? 'A1' : 'A2',
    partOfSpeech: 'noun',
    exampleEn: `I see word${index} every day.`,
    exampleTr: `Her gün kelime${index} görürüm.`,
  };
}

describe('Leitner 5-box SRS engine (Review Focus #3)', () => {
  it('exposes the exact 1/3/7/14/30 day Leitner schedule', () => {
    expect(LEITNER_INTERVAL_DAYS).toEqual({
      1: 1,
      2: 3,
      3: 7,
      4: 14,
      5: 30,
    });
  });

  it('advances new word to Box 1 (+1d), Box 1 to Box 2 (+3d), Box 4 to Box 5 (+30d), and caps at Box 5', () => {
    const now = new Date('2026-12-08T10:00:00.000Z');

    const b1 = advanceSrsBox(null, true, now, 'w-1');
    expect(b1.box).toBe(1);
    expect(b1.correctCount).toBe(1);
    expect(b1.wrongCount).toBe(0);
    expect(b1.nextReviewAt.getTime() - now.getTime()).toBe(1 * DAY_MS);

    const b2 = advanceSrsBox(b1, true, now);
    expect(b2.box).toBe(2);
    expect(b2.correctCount).toBe(2);
    expect(b2.nextReviewAt.getTime() - now.getTime()).toBe(3 * DAY_MS);

    const b4: SrsRecord = {
      wordId: 'w-1',
      box: 4,
      correctCount: 4,
      wrongCount: 0,
      lastReviewedAt: now,
      nextReviewAt: now,
    };

    const b5 = advanceSrsBox(b4, true, now);
    expect(b5.box).toBe(5);
    expect(b5.nextReviewAt.getTime() - now.getTime()).toBe(30 * DAY_MS);

    // Box 5 ceiling: never overflows to Box 6
    const stillB5 = advanceSrsBox(b5, true, now);
    expect(stillB5.box).toBe(5);
    expect(stillB5.correctCount).toBe(6);
    expect(stillB5.nextReviewAt.getTime() - now.getTime()).toBe(30 * DAY_MS);
  });

  it('drops Box 5 wrong answer back to Box 1 (+1d) and increments wrongCount', () => {
    const now = new Date('2026-12-08T10:00:00.000Z');
    const b5: SrsRecord = {
      wordId: 'w-99',
      box: 5,
      correctCount: 8,
      wrongCount: 1,
      lastReviewedAt: new Date(now.getTime() - 30 * DAY_MS),
      nextReviewAt: now,
    };

    const dropped = advanceSrsBox(b5, false, now);
    expect(dropped.box).toBe(1);
    expect(dropped.wrongCount).toBe(2);
    expect(dropped.correctCount).toBe(8);
    expect(dropped.nextReviewAt.getTime() - now.getTime()).toBe(1 * DAY_MS);
  });

  it('prioritizes overdue Box-1/Box-2 words ahead of unseen words and caps at maxWords', () => {
    const now = new Date('2026-12-08T10:00:00.000Z');
    const words = Array.from({ length: 10 }, (_, idx) => makeWord(idx + 1));

    const srsMap = new Map<string, SrsRecord>([
      [
        'w-5',
        {
          wordId: 'w-5',
          box: 2,
          correctCount: 2,
          wrongCount: 0,
          lastReviewedAt: new Date(now.getTime() - 4 * DAY_MS),
          nextReviewAt: new Date(now.getTime() - 1 * DAY_MS), // overdue box 2
        },
      ],
      [
        'w-8',
        {
          wordId: 'w-8',
          box: 1,
          correctCount: 0,
          wrongCount: 1,
          lastReviewedAt: new Date(now.getTime() - 2 * DAY_MS),
          nextReviewAt: new Date(now.getTime() - 1 * DAY_MS), // overdue box 1
        },
      ],
      [
        'w-2',
        {
          wordId: 'w-2',
          box: 5,
          correctCount: 5,
          wrongCount: 0,
          lastReviewedAt: now,
          nextReviewAt: new Date(now.getTime() + 30 * DAY_MS), // future, not due
        },
      ],
    ]);

    const queue = buildVocabSessionQueue(words, srsMap, { maxWords: 5, now });
    expect(queue).toHaveLength(5);
    // Overdue box 1 comes first, then overdue box 2, then unseen words w-1, w-3, w-4
    expect(queue.map((w) => w.id)).toEqual(['w-8', 'w-5', 'w-1', 'w-3', 'w-4']);
  });

  it('requeues a missed word later in the active session queue', () => {
    const words = [makeWord(1), makeWord(2), makeWord(3)];
    const updated = requeueMissedWord(words, words[0], 0);
    expect(updated.length).toBe(4);
    expect(updated[updated.length - 1]?.id).toBe('w-1');
  });

  it('computes 500-Word Garden counts accurately so buckets sum to total (500)', () => {
    const now = new Date('2026-12-08T10:00:00.000Z');
    const all500 = Array.from({ length: 500 }, (_, idx) => makeWord(idx + 1));
    const srsMap = new Map<string, SrsRecord>();

    // 10 sprouting (boxes 1-2), 20 blooming (boxes 3-4), 30 mastered (box 5)
    for (let i = 0; i < 10; i += 1) {
      srsMap.set(all500[i].id, {
        wordId: all500[i].id,
        box: i % 2 === 0 ? 1 : 2,
        correctCount: 1,
        wrongCount: 0,
        lastReviewedAt: now,
        nextReviewAt: now,
      });
    }
    for (let i = 10; i < 30; i += 1) {
      srsMap.set(all500[i].id, {
        wordId: all500[i].id,
        box: i % 2 === 0 ? 3 : 4,
        correctCount: 3,
        wrongCount: 0,
        lastReviewedAt: now,
        nextReviewAt: now,
      });
    }
    for (let i = 30; i < 60; i += 1) {
      srsMap.set(all500[i].id, {
        wordId: all500[i].id,
        box: 5,
        correctCount: 5,
        wrongCount: 0,
        lastReviewedAt: now,
        nextReviewAt: now,
      });
    }

    const stats = computeGardenStats(all500, srsMap);
    expect(stats).toEqual({
      total: 500,
      unseen: 440,
      sprouting: 10,
      blooming: 20,
      mastered: 30,
    });
    expect(stats.unseen + stats.sprouting + stats.blooming + stats.mastered).toBe(500);
  });
});
