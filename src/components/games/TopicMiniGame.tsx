'use client';

import { useMemo, useState } from 'react';
import { Sparkles, Star } from 'lucide-react';
import { LunaMascot } from '@/components/luna/LunaMascot';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';
import { normalizeAnswer } from '@/lib/grading';

export type TopicMiniGameMode =
  | 'scramble'
  | 'sprint'
  | 'memory'
  | 'truefalse'
  | 'balloon'
  | 'spelling';

export interface TopicMiniGameItem {
  id: string;
  prompt: string;
  answer: string;
  distractors?: readonly string[];
  emoji?: string;
  turkish?: string;
}

export interface TopicMiniGameResult {
  score: number;
  total: number;
  starsEarned: number;
}

export interface TopicMiniGameProps {
  mode: TopicMiniGameMode;
  title?: string;
  items: readonly TopicMiniGameItem[];
  onFinish?: (result: TopicMiniGameResult) => void;
}

function deterministicShuffle<T>(list: readonly T[], seedText: string): T[] {
  const arr = [...list];
  let seed = 0;
  for (let i = 0; i < seedText.length; i += 1) {
    seed = (seed * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j] as T;
    arr[j] = tmp as T;
  }
  return arr;
}

function buildOptionsForItem(
  item: TopicMiniGameItem,
  allItems: readonly TopicMiniGameItem[],
): string[] {
  const pool = new Set<string>([item.answer]);
  for (const d of item.distractors ?? []) {
    if (pool.size < 4) pool.add(d);
  }
  for (const other of allItems) {
    if (pool.size >= 4) break;
    if (other.id !== item.id) {
      pool.add(other.answer);
    }
  }
  return deterministicShuffle(Array.from(pool), `${item.id}-${item.answer}`);
}

const BALLOON_COLORS = [
  'border-pink-300 bg-pink-100 text-pink-950 hover:bg-pink-200',
  'border-sky-300 bg-sky-100 text-sky-950 hover:bg-sky-200',
  'border-amber-300 bg-amber-100 text-amber-950 hover:bg-amber-200',
  'border-emerald-300 bg-emerald-100 text-emerald-950 hover:bg-emerald-200',
] as const;

export function TopicMiniGame({
  mode,
  title = 'Topic Mini-Game',
  items,
  onFinish,
}: TopicMiniGameProps) {
  const { turkishHelp } = useStudentPreferences();
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState<boolean | null>(null);
  const [done, setDone] = useState(false);

  // Scramble / spelling state
  const [scrambleInput, setScrambleInput] = useState('');

  // Memory state
  const memoryCards = useMemo(() => {
    const slice = items.slice(0, 6);
    const pairs = slice.flatMap((it) => [
      { cardKey: `${it.id}-p`, pairId: it.id, label: it.prompt, side: 'prompt' as const },
      { cardKey: `${it.id}-a`, pairId: it.id, label: it.answer, side: 'answer' as const },
    ]);
    return deterministicShuffle(pairs, `mem-${slice.map((s) => s.id).join(',')}`);
  }, [items]);

  const [flippedKeys, setFlippedKeys] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);

  if (items.length === 0) {
    return null;
  }

  const finishGame = (finalScore: number, total: number) => {
    setScore(finalScore);
    setDone(true);
    void total;
  };

  if (done) {
    const total = mode === 'memory' ? Math.min(items.length, 6) : items.length;
    const starsEarned = Math.max(5, score * 4);
    return (
      <section className="rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-pink-50 to-purple-50 p-6 text-center shadow-sm">
        <div className="flex flex-col items-center gap-3">
          <LunaMascot mood="celebrating" size={96} />
          <h3 className="text-2xl font-black text-purple-950">Mini-Game Complete!</h3>
          <p className="text-base font-bold text-purple-800">
            You scored {score} / {total} and earned +{starsEarned} ⭐!
          </p>
          <button
            type="button"
            onClick={() => onFinish?.({ score, total, starsEarned })}
            className="mt-2 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-purple-700 px-6 text-sm font-black text-white shadow-sm transition hover:bg-purple-800"
          >
            <Star className="h-4 w-4 fill-amber-300 text-amber-300" aria-hidden="true" />
            <span>Collect Stars</span>
          </button>
        </div>
      </section>
    );
  }

  // ── Memory Match Mode ──
  if (mode === 'memory') {
    const totalPairs = Math.min(items.length, 6);

    const handleFlip = (cardKey: string, pairId: string) => {
      if (matchedPairIds.includes(pairId) || flippedKeys.includes(cardKey)) {
        return;
      }
      if (flippedKeys.length === 2) {
        setFlippedKeys([cardKey]);
        return;
      }
      const nextFlipped = [...flippedKeys, cardKey];
      setFlippedKeys(nextFlipped);

      if (nextFlipped.length === 2) {
        const firstCard = memoryCards.find((c) => c.cardKey === nextFlipped[0]);
        if (firstCard && firstCard.pairId === pairId) {
          const nextMatched = [...matchedPairIds, pairId];
          setMatchedPairIds(nextMatched);
          setFlippedKeys([]);
          setScore(nextMatched.length);
          if (nextMatched.length === totalPairs) {
            finishGame(nextMatched.length, totalPairs);
          }
        }
      }
    };

    return (
      <section className="rounded-3xl border-2 border-purple-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-xl font-black text-purple-950">
            <span aria-hidden="true">🃏</span>
            <span>{title}</span>
          </h3>
          <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-black text-purple-900">
            {matchedPairIds.length} / {totalPairs} pairs
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {memoryCards.map((card) => {
            const isMatched = matchedPairIds.includes(card.pairId);
            const isRevealed = isMatched || flippedKeys.includes(card.cardKey);
            return (
              <button
                key={card.cardKey}
                type="button"
                onClick={() => handleFlip(card.cardKey, card.pairId)}
                className={`flex min-h-20 cursor-pointer items-center justify-center rounded-2xl border-2 p-3 text-center text-sm font-extrabold transition ${
                  isMatched
                    ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                    : isRevealed
                      ? 'border-purple-500 bg-purple-50 text-purple-950'
                      : 'border-violet-200 bg-gradient-to-br from-purple-100 to-pink-100 text-purple-800 hover:border-purple-400'
                }`}
              >
                {isRevealed ? card.label : '🌙'}
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  const currentItem = items[index] as TopicMiniGameItem;
  const isLast = index === items.length - 1;

  const advanceOrFinish = (wasCorrect: boolean) => {
    const nextScore = wasCorrect ? score + 1 : score;
    setScore(nextScore);
    if (isLast) {
      finishGame(nextScore, items.length);
    } else {
      setIndex((prev) => prev + 1);
      setAnswered(null);
      setScrambleInput('');
    }
  };

  // ── True / False Blitz ──
  if (mode === 'truefalse') {
    const handlePick = (choice: 'true' | 'false') => {
      const isRight = normalizeAnswer(currentItem.answer) === choice;
      setAnswered(isRight);
      if (isLast) {
        finishGame(isRight ? score + 1 : score, items.length);
      }
    };

    return (
      <section className="rounded-3xl border-2 border-purple-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-xl font-black text-purple-950">
            <span aria-hidden="true">⚡</span>
            <span>{title}</span>
          </h3>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-950">
            {index + 1} / {items.length}
          </span>
        </div>

        <div className="rounded-2xl border-2 border-purple-100 bg-purple-50/70 p-5 text-center">
          <p className="text-xl font-black text-purple-950">{currentItem.prompt}</p>
          {turkishHelp && currentItem.turkish ? (
            <p className="mt-1 text-sm font-bold text-rose-800">{currentItem.turkish}</p>
          ) : null}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={answered !== null}
            onClick={() => handlePick('true')}
            className="min-h-14 cursor-pointer rounded-2xl border-2 border-emerald-300 bg-emerald-50 text-lg font-black text-emerald-950 transition hover:bg-emerald-100 disabled:opacity-60"
          >
            True
          </button>
          <button
            type="button"
            disabled={answered !== null}
            onClick={() => handlePick('false')}
            className="min-h-14 cursor-pointer rounded-2xl border-2 border-rose-300 bg-rose-50 text-lg font-black text-rose-950 transition hover:bg-rose-100 disabled:opacity-60"
          >
            False
          </button>
        </div>

        {answered !== null && !isLast ? (
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-purple-50 p-3">
            <span className="text-sm font-extrabold text-purple-950">
              {answered ? '✨ Spot on!' : `Answer: ${currentItem.answer}`}
            </span>
            <button
              type="button"
              onClick={() => advanceOrFinish(answered)}
              className="min-h-11 cursor-pointer rounded-xl bg-purple-700 px-4 text-sm font-black text-white"
            >
              Next
            </button>
          </div>
        ) : null}
      </section>
    );
  }

  // ── Scramble / Spelling Mode ──
  if (mode === 'scramble' || mode === 'spelling') {
    const scrambledLetters = deterministicShuffle(
      currentItem.answer.split(''),
      `${currentItem.id}-${currentItem.answer}`,
    );

    const handleCheckScramble = () => {
      const isRight =
        normalizeAnswer(scrambleInput) === normalizeAnswer(currentItem.answer);
      setAnswered(isRight);
      if (isLast) {
        finishGame(isRight ? score + 1 : score, items.length);
      }
    };

    return (
      <section className="rounded-3xl border-2 border-purple-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-xl font-black text-purple-950">
            <span aria-hidden="true">🔤</span>
            <span>{title}</span>
          </h3>
          <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-black text-purple-900">
            {index + 1} / {items.length}
          </span>
        </div>

        <p className="text-base font-extrabold text-purple-950">{currentItem.prompt}</p>
        {turkishHelp && currentItem.turkish ? (
          <p className="mt-1 text-xs font-bold text-rose-800">{currentItem.turkish}</p>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-2">
          {scrambledLetters.map((char, idx) => (
            <button
              key={`${currentItem.id}-ch-${idx}`}
              type="button"
              disabled={answered !== null}
              onClick={() => setScrambleInput((prev) => `${prev}${char}`)}
              className="flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-violet-200 bg-violet-50 px-2 text-base font-black text-violet-950 hover:bg-violet-100"
            >
              {char}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <input
            type="text"
            value={scrambleInput}
            disabled={answered !== null}
            onChange={(e) => setScrambleInput(e.target.value)}
            placeholder="Unscramble the word..."
            aria-label="Unscrambled answer"
            className="min-h-12 flex-1 rounded-2xl border-2 border-purple-200 px-4 text-base font-bold text-purple-950 focus:border-purple-600 focus:outline-none"
          />
          <button
            type="button"
            disabled={answered !== null || scrambleInput.trim().length === 0}
            onClick={handleCheckScramble}
            className="min-h-12 cursor-pointer rounded-2xl bg-purple-700 px-5 text-sm font-black text-white hover:bg-purple-800 disabled:opacity-50"
          >
            Check
          </button>
        </div>

        {answered !== null && !isLast ? (
          <div className="mt-4 flex items-center justify-between rounded-2xl bg-purple-50 p-3">
            <span className="text-sm font-extrabold text-purple-950">
              {answered ? '🌟 Brilliant!' : `It was: ${currentItem.answer}`}
            </span>
            <button
              type="button"
              onClick={() => advanceOrFinish(answered)}
              className="min-h-11 cursor-pointer rounded-xl bg-purple-700 px-4 text-sm font-black text-white"
            >
              Next
            </button>
          </div>
        ) : null}
      </section>
    );
  }

  // ── Sprint & Balloon Pop Modes ──
  const options = buildOptionsForItem(currentItem, items);
  const isBalloon = mode === 'balloon';

  const handleOptionPick = (option: string) => {
    const isRight = normalizeAnswer(option) === normalizeAnswer(currentItem.answer);
    setAnswered(isRight);
    if (isLast) {
      finishGame(isRight ? score + 1 : score, items.length);
    }
  };

  return (
    <section className="rounded-3xl border-2 border-purple-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-xl font-black text-purple-950">
          <Sparkles className="h-5 w-5 text-amber-500" aria-hidden="true" />
          <span>{title}</span>
        </h3>
        <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-black text-sky-950">
          {index + 1} / {items.length}
        </span>
      </div>

      <div className="rounded-2xl border-2 border-purple-100 bg-purple-50/70 p-4 text-center">
        <p className="text-lg font-black text-purple-950">{currentItem.prompt}</p>
        {turkishHelp && currentItem.turkish ? (
          <p className="mt-1 text-xs font-bold text-rose-800">{currentItem.turkish}</p>
        ) : null}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((opt, idx) => (
          <button
            key={`${currentItem.id}-opt-${idx}`}
            type="button"
            disabled={answered !== null}
            onClick={() => handleOptionPick(opt)}
            className={`min-h-14 cursor-pointer border-2 px-4 py-3 text-base font-black transition disabled:opacity-60 ${
              isBalloon
                ? `rounded-full shadow-sm ${BALLOON_COLORS[idx % BALLOON_COLORS.length]}`
                : 'rounded-2xl border-purple-200 bg-white text-purple-950 hover:border-purple-400 hover:bg-purple-50'
            }`}
          >
            {isBalloon ? `🎈 ${opt}` : opt}
          </button>
        ))}
      </div>

      {answered !== null && !isLast ? (
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-purple-50 p-3">
          <span className="text-sm font-extrabold text-purple-950">
            {answered ? '🎉 Great catch!' : `Answer: ${currentItem.answer}`}
          </span>
          <button
            type="button"
            onClick={() => advanceOrFinish(answered)}
            className="min-h-11 cursor-pointer rounded-xl bg-purple-700 px-4 text-sm font-black text-white"
          >
            Next
          </button>
        </div>
      ) : null}
    </section>
  );
}
