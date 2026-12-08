import type { VocabWord } from '@/content/types';

export type LeitnerBox = 1 | 2 | 3 | 4 | 5;

export const LEITNER_INTERVAL_DAYS: Readonly<Record<LeitnerBox, number>> = {
  1: 1,
  2: 3,
  3: 7,
  4: 14,
  5: 30,
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SrsRecord {
  wordId: string;
  box: LeitnerBox;
  correctCount: number;
  wrongCount: number;
  nextReviewAt: Date;
  lastReviewedAt: Date;
}

export interface GardenStats {
  total: number;
  unseen: number;
  sprouting: number;
  blooming: number;
  mastered: number;
}

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * DAY_MS);
}

/**
 * Advances or resets a Leitner 5-box SRS record.
 * - Unseen (`state === null`) → enters Box 1 (+1d)
 * - Existing + correct → moves up 1 box, capped at Box 5 (+30d, never Box 6)
 * - Existing + wrong → drops back to Box 1 (+1d) and increments wrongCount
 */
export function advanceSrsBox(
  state: SrsRecord | null,
  wasCorrect: boolean,
  now: Date,
  wordId = '',
): SrsRecord {
  const resolvedWordId = state?.wordId || wordId;

  if (!state) {
    const box: LeitnerBox = 1;
    return {
      wordId: resolvedWordId,
      box,
      correctCount: wasCorrect ? 1 : 0,
      wrongCount: wasCorrect ? 0 : 1,
      lastReviewedAt: new Date(now.getTime()),
      nextReviewAt: addDays(now, LEITNER_INTERVAL_DAYS[box]),
    };
  }

  if (wasCorrect) {
    const nextBox = Math.min(5, state.box + 1) as LeitnerBox;
    return {
      wordId: resolvedWordId,
      box: nextBox,
      correctCount: state.correctCount + 1,
      wrongCount: state.wrongCount,
      lastReviewedAt: new Date(now.getTime()),
      nextReviewAt: addDays(now, LEITNER_INTERVAL_DAYS[nextBox]),
    };
  }

  return {
    wordId: resolvedWordId,
    box: 1,
    correctCount: state.correctCount,
    wrongCount: state.wrongCount + 1,
    lastReviewedAt: new Date(now.getTime()),
    nextReviewAt: addDays(now, LEITNER_INTERVAL_DAYS[1]),
  };
}

export interface BuildQueueOptions {
  maxWords?: number;
  now: Date;
}

/**
 * Builds a bite-sized study queue prioritizing:
 * 1. Overdue / due review words (lowest Leitner box first, then earliest due date)
 * 2. Unseen words (in natural set order)
 * 3. Remaining scheduled words if the set still needs more to reach maxWords
 */
export function buildVocabSessionQueue(
  setWords: readonly VocabWord[],
  srsMap: ReadonlyMap<string, SrsRecord>,
  opts: BuildQueueOptions,
): VocabWord[] {
  const maxWords = Math.max(0, opts.maxWords ?? 6);
  if (maxWords === 0 || setWords.length === 0) {
    return [];
  }

  const nowMs = opts.now.getTime();
  const due: Array<{ word: VocabWord; record: SrsRecord }> = [];
  const unseen: VocabWord[] = [];
  const scheduled: Array<{ word: VocabWord; record: SrsRecord }> = [];

  for (const word of setWords) {
    const record = srsMap.get(word.id);
    if (!record) {
      unseen.push(word);
    } else if (record.nextReviewAt.getTime() <= nowMs) {
      due.push({ word, record });
    } else {
      scheduled.push({ word, record });
    }
  }

  due.sort((a, b) => {
    if (a.record.box !== b.record.box) {
      return a.record.box - b.record.box;
    }
    return a.record.nextReviewAt.getTime() - b.record.nextReviewAt.getTime();
  });

  scheduled.sort((a, b) => {
    if (a.record.box !== b.record.box) {
      return a.record.box - b.record.box;
    }
    return a.record.nextReviewAt.getTime() - b.record.nextReviewAt.getTime();
  });

  const ordered: VocabWord[] = [
    ...due.map((entry) => entry.word),
    ...unseen,
    ...scheduled.map((entry) => entry.word),
  ];

  return ordered.slice(0, maxWords);
}

/**
 * Gently re-queues a missed word later inside the active session queue
 * so the learner always gets a chance to finish on a win.
 */
export function requeueMissedWord<T extends { id: string }>(
  queue: readonly T[],
  missedWord: T,
  currentIndex: number,
): T[] {
  const remainingAfterCurrent = queue.slice(currentIndex + 1);
  if (remainingAfterCurrent.some((item) => item.id === missedWord.id)) {
    return [...queue];
  }
  return [...queue, missedWord];
}

export function computeGardenStats(
  words: readonly VocabWord[],
  srsMap: ReadonlyMap<string, SrsRecord>,
): GardenStats {
  let unseen = 0;
  let sprouting = 0;
  let blooming = 0;
  let mastered = 0;

  for (const word of words) {
    const record = srsMap.get(word.id);
    if (!record) {
      unseen += 1;
    } else if (record.box <= 2) {
      sprouting += 1;
    } else if (record.box <= 4) {
      blooming += 1;
    } else {
      mastered += 1;
    }
  }

  return {
    total: words.length,
    unseen,
    sprouting,
    blooming,
    mastered,
  };
}
