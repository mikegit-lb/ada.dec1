'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import type { VocabWord } from '@/content/types';
import { normalizeAnswer } from '@/lib/grading';
import { requeueMissedWord } from '@/lib/srs';
import { LunaMascot } from '@/components/luna/LunaMascot';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

export type VocabStageId =
  | 'see_hear'
  | 'quick_match'
  | 'listen_catch'
  | 'spell_builder'
  | 'sentence_fit';

export interface VocabStageAttempt {
  stage: VocabStageId;
  wordId: string;
  wasCorrect: boolean;
  chosenAnswer: string;
  expectedAnswer: string;
}

export interface VocabSessionSummary {
  totalWords: number;
  correctAttempts: number;
  totalAttempts: number;
  starsEarned: number;
  wordResults: Record<string, boolean>;
}

export interface VocabSessionPlayerProps {
  words: readonly VocabWord[];
  setTitleEn?: string;
  setTitleTr?: string;
  onStageAttempt?: (attempt: VocabStageAttempt) => void;
  onSessionComplete?: (summary: VocabSessionSummary) => void;
}

const STAGE_ORDER: readonly { id: VocabStageId; title: string; tr: string }[] = [
  { id: 'see_hear', title: 'See & Hear', tr: 'Gör ve Dinle' },
  { id: 'quick_match', title: 'Quick Match', tr: 'Hızlı Eşleştirme' },
  { id: 'listen_catch', title: 'Listen & Catch', tr: 'Dinle ve Yakala' },
  { id: 'spell_builder', title: 'Spell Builder', tr: 'Yazım Ustası' },
  { id: 'sentence_fit', title: 'Sentence Fit', tr: 'Cümleye Yerleştir' },
];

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

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function maskWordInSentence(sentence: string, word: string): string {
  const escaped = escapeRegExp(word.trim());
  if (!escaped) return sentence;
  const regex = new RegExp(`\\b${escaped}\\b`, 'i');
  if (regex.test(sentence)) {
    return sentence.replace(regex, '_____');
  }
  return `${sentence} (_____)`;
}

export function VocabSessionPlayer({
  words,
  setTitleEn = 'Word Practice',
  setTitleTr,
  onStageAttempt,
  onSessionComplete,
}: VocabSessionPlayerProps) {
  const { turkishHelp, speak } = useStudentPreferences();

  const [stageIndex, setStageIndex] = useState(0);
  const [correctAttempts, setCorrectAttempts] = useState(0);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [wordResults, setWordResults] = useState<Record<string, boolean>>({});

  // Stage 1: See & Hear
  const [flashIndex, setFlashIndex] = useState(0);

  // Stage 2: Quick Match
  const [selectedEnId, setSelectedEnId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchError, setMatchError] = useState<string | null>(null);

  // Stage 3: Listen & Catch
  const [listenQueue, setListenQueue] = useState<VocabWord[]>(() => [...words]);
  const [listenIndex, setListenIndex] = useState(0);
  const [listenFeedback, setListenFeedback] = useState<{
    correct: boolean;
    word: VocabWord;
  } | null>(null);

  // Stage 4: Spell Builder
  const [spellQueue, setSpellQueue] = useState<VocabWord[]>(() => [...words]);
  const [spellIndex, setSpellIndex] = useState(0);
  const [spellInput, setSpellInput] = useState('');
  const [spellFeedback, setSpellFeedback] = useState<{
    correct: boolean;
    word: VocabWord;
  } | null>(null);

  // Stage 5: Sentence Fit
  const [fitQueue, setFitQueue] = useState<VocabWord[]>(() => [...words]);
  const [fitIndex, setFitIndex] = useState(0);
  const [fitFeedback, setFitFeedback] = useState<{
    correct: boolean;
    word: VocabWord;
  } | null>(null);

  const shuffledTurkish = useMemo(
    () => deterministicShuffle(words, `tr-${words.map((w) => w.id).join(',')}`),
    [words],
  );

  if (words.length === 0) {
    return null;
  }

  const currentStage = STAGE_ORDER[stageIndex] ?? STAGE_ORDER[0]!;

  const recordAttempt = (attempt: VocabStageAttempt) => {
    setTotalAttempts((prev) => prev + 1);
    if (attempt.wasCorrect) {
      setCorrectAttempts((prev) => prev + 1);
    }
    setWordResults((prev) => {
      const prior = prev[attempt.wordId];
      // Once missed during active recall, mark false so SRS knows it needed extra practice.
      return {
        ...prev,
        [attempt.wordId]: prior === false ? false : attempt.wasCorrect,
      };
    });
    onStageAttempt?.(attempt);
  };

  // ── Render Stage 1: See & Hear ──
  const renderSeeHear = () => {
    const word = words[flashIndex] ?? words[0]!;
    const isLast = flashIndex === words.length - 1;

    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto max-w-lg rounded-3xl border-2 border-purple-200 bg-gradient-to-br from-purple-50 via-pink-50 to-amber-50 p-6">
          <div className="text-6xl" aria-hidden="true">
            {word.emoji}
          </div>
          <h2 className="mt-3 text-3xl font-black text-purple-950">{word.word}</h2>
          <p className="mt-1 text-base font-extrabold text-rose-800">{word.turkish}</p>
          {word.phoneticTipTr ? (
            <p className="mt-1 text-xs font-bold text-purple-700">
              🗣️ {word.phoneticTipTr}
            </p>
          ) : null}

          <button
            type="button"
            onClick={() => void speak(word.word)}
            className="mt-4 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl bg-sky-600 px-5 text-sm font-black text-white shadow-sm transition hover:bg-sky-700"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span>Listen</span>
          </button>

          <div className="mt-4 rounded-2xl bg-white/90 p-3.5 text-left">
            <p className="text-sm font-bold text-purple-950">{word.exampleEn}</p>
            {turkishHelp ? (
              <p className="mt-1 text-xs font-bold text-rose-800">{word.exampleTr}</p>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (isLast) {
              setStageIndex(1);
            } else {
              setFlashIndex((prev) => prev + 1);
            }
          }}
          className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-purple-700 px-6 text-sm font-black text-white shadow-sm transition hover:bg-purple-800"
        >
          <span>{isLast ? 'Start Quick Match' : 'Next Word'}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  };

  // ── Render Stage 2: Quick Match ──
  const renderQuickMatch = () => {
    const allMatched = matchedIds.length === words.length;

    const handlePickTurkish = (targetWord: VocabWord) => {
      if (!selectedEnId || matchedIds.includes(targetWord.id)) {
        return;
      }
      const isMatch = selectedEnId === targetWord.id;
      recordAttempt({
        stage: 'quick_match',
        wordId: selectedEnId,
        wasCorrect: isMatch,
        chosenAnswer: targetWord.turkish,
        expectedAnswer:
          words.find((w) => w.id === selectedEnId)?.turkish ?? targetWord.turkish,
      });

      if (isMatch) {
        setMatchedIds((prev) => [...prev, targetWord.id]);
        setSelectedEnId(null);
        setMatchError(null);
      } else {
        setMatchError('Almost! Try another pair.');
      }
    };

    return (
      <div className="space-y-4">
        <p className="text-sm font-extrabold text-purple-900">
          Tap an English word, then tap its matching Turkish meaning!
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2.5">
            {words.map((word) => {
              const matched = matchedIds.includes(word.id);
              const selected = selectedEnId === word.id;
              return (
                <button
                  key={word.id}
                  type="button"
                  disabled={matched}
                  onClick={() => {
                    setSelectedEnId(word.id);
                    setMatchError(null);
                  }}
                  className={`flex min-h-12 w-full cursor-pointer items-center justify-center rounded-2xl border-2 px-4 text-base font-black transition ${
                    matched
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : selected
                        ? 'border-purple-600 bg-purple-700 text-white'
                        : 'border-purple-200 bg-white text-purple-950 hover:border-purple-400'
                  }`}
                >
                  {word.word}
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {shuffledTurkish.map((word) => {
              const matched = matchedIds.includes(word.id);
              return (
                <button
                  key={`tr-${word.id}`}
                  type="button"
                  disabled={matched}
                  onClick={() => handlePickTurkish(word)}
                  className={`flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 px-4 text-base font-extrabold transition ${
                    matched
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50/70 text-purple-950 hover:border-amber-400'
                  }`}
                >
                  <span aria-hidden="true">{word.emoji}</span>
                  <span>{word.turkish}</span>
                </button>
              );
            })}
          </div>
        </div>

        {matchError ? (
          <p className="text-sm font-bold text-amber-800">{matchError}</p>
        ) : null}

        {allMatched ? (
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => setStageIndex(2)}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-purple-700 px-6 text-sm font-black text-white shadow-sm hover:bg-purple-800"
            >
              <span>Continue to Listen &amp; Catch</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    );
  };

  // ── Render Stage 3: Listen & Catch ──
  const renderListenCatch = () => {
    const target = listenQueue[listenIndex] ?? listenQueue[0]!;
    const isLast = listenIndex === listenQueue.length - 1;
    const choices = deterministicShuffle(
      [target, ...words.filter((w) => w.id !== target.id).slice(0, 3)],
      `lc-${target.id}-${listenIndex}`,
    );

    const handlePick = (chosen: VocabWord) => {
      if (listenFeedback) return;
      const isRight = chosen.id === target.id;
      recordAttempt({
        stage: 'listen_catch',
        wordId: target.id,
        wasCorrect: isRight,
        chosenAnswer: chosen.word,
        expectedAnswer: target.word,
      });

      if (!isRight) {
        setListenQueue((prev) => requeueMissedWord(prev, target, listenIndex));
      }
      setListenFeedback({ correct: isRight, word: target });
    };

    return (
      <div className="space-y-5 text-center">
        <p className="text-sm font-extrabold text-purple-900">
          Tap Listen and catch the matching word!
        </p>

        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => void speak(target.word)}
            className="inline-flex min-h-14 cursor-pointer items-center gap-2 rounded-3xl bg-sky-600 px-7 text-base font-black text-white shadow-sm transition hover:bg-sky-700"
          >
            <Volume2 className="h-5 w-5" aria-hidden="true" />
            <span>Play Word Audio</span>
          </button>
          <span className="text-xs font-bold text-purple-700">
            Hint: {target.emoji} {turkishHelp ? target.turkish : ''}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {choices.map((choice) => (
            <button
              key={`lc-opt-${choice.id}`}
              type="button"
              disabled={listenFeedback !== null}
              onClick={() => handlePick(choice)}
              className="min-h-13 cursor-pointer rounded-2xl border-2 border-purple-200 bg-white px-4 text-base font-black text-purple-950 transition hover:border-purple-400 hover:bg-purple-50 disabled:opacity-70"
            >
              {choice.word}
            </button>
          ))}
        </div>

        {listenFeedback ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-purple-200 bg-purple-50 p-4 text-left">
            <span className="text-sm font-extrabold text-purple-950">
              {listenFeedback.correct
                ? `✨ Yes! "${listenFeedback.word.word}"!`
                : `Good try! It was "${listenFeedback.word.word}". We will try it again soon!`}
            </span>
            <button
              type="button"
              onClick={() => {
                setListenFeedback(null);
                if (isLast && listenFeedback.correct) {
                  setStageIndex(3);
                } else {
                  setListenIndex((prev) => prev + 1);
                }
              }}
              className="min-h-11 cursor-pointer rounded-xl bg-purple-700 px-5 text-sm font-black text-white"
            >
              {isLast && listenFeedback.correct ? 'Continue to Spell Builder' : 'Next'}
            </button>
          </div>
        ) : null}
      </div>
    );
  };

  // ── Render Stage 4: Spell Builder (Turkish İ/i safe + tile clicks + re-queue) ──
  const renderSpellBuilder = () => {
    const target = spellQueue[spellIndex] ?? spellQueue[0]!;
    const isLast = spellIndex === spellQueue.length - 1;
    const letterTiles = deterministicShuffle(
      target.word.split(''),
      `spell-${target.id}-${spellIndex}`,
    );

    const handleCheckSpelling = (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (spellFeedback || spellInput.trim().length === 0) return;
      const isRight = normalizeAnswer(spellInput) === normalizeAnswer(target.word);
      recordAttempt({
        stage: 'spell_builder',
        wordId: target.id,
        wasCorrect: isRight,
        chosenAnswer: spellInput.trim(),
        expectedAnswer: target.word,
      });

      if (!isRight) {
        setSpellQueue((prev) => requeueMissedWord(prev, target, spellIndex));
      }
      setSpellFeedback({ correct: isRight, word: target });
    };

    return (
      <form onSubmit={handleCheckSpelling} className="space-y-4">
        <div className="rounded-2xl border-2 border-purple-100 bg-purple-50/70 p-4 text-center">
          <div className="text-4xl" aria-hidden="true">
            {target.emoji}
          </div>
          <p className="mt-1 text-lg font-black text-rose-800">{target.turkish}</p>
          <button
            type="button"
            onClick={() => void speak(target.word)}
            className="mt-2 inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-sky-100 px-3.5 text-xs font-black text-sky-900 hover:bg-sky-200"
          >
            <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hear word</span>
          </button>
        </div>

        {/* Letter Tiles */}
        <div className="flex flex-wrap justify-center gap-2" aria-label="Letter tiles">
          {letterTiles.map((letter, idx) => (
            <button
              key={`tile-${idx}`}
              type="button"
              disabled={spellFeedback !== null}
              onClick={() => setSpellInput((prev) => `${prev}${letter}`)}
              className="flex h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-violet-200 bg-violet-50 px-2 text-base font-black text-violet-950 transition hover:bg-violet-100 disabled:opacity-50"
            >
              {letter}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={spellInput}
            disabled={spellFeedback !== null}
            onChange={(e) => setSpellInput(e.target.value)}
            aria-label="Type or tap letters"
            placeholder="Type or tap letters..."
            className="min-h-12 flex-1 rounded-2xl border-2 border-purple-200 bg-white px-4 text-center text-lg font-black text-purple-950 focus:border-purple-600 focus:outline-none"
          />

          <button
            type="button"
            disabled={spellFeedback !== null || spellInput.length === 0}
            onClick={() => setSpellInput('')}
            aria-label="Clear spelling"
            className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-1 rounded-2xl border-2 border-purple-200 bg-white px-4 text-sm font-extrabold text-purple-900 hover:bg-purple-50 disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="submit"
            disabled={spellFeedback !== null || spellInput.trim().length === 0}
            className="min-h-12 cursor-pointer rounded-2xl bg-purple-700 px-6 text-sm font-black text-white hover:bg-purple-800 disabled:opacity-50"
          >
            Check Spelling
          </button>
        </div>

        {spellFeedback ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-purple-200 bg-purple-50 p-4">
            <span className="text-sm font-extrabold text-purple-950">
              {spellFeedback.correct
                ? `🌟 Awesome spelling! "${spellFeedback.word.word}"!`
                : `Nice try! Correct spelling: "${spellFeedback.word.word}". We will try it again soon!`}
            </span>
            <button
              type="button"
              onClick={() => {
                const moveStage = isLast && spellFeedback.correct;
                setSpellFeedback(null);
                setSpellInput('');
                if (moveStage) {
                  setStageIndex(4);
                } else {
                  setSpellIndex((prev) => prev + 1);
                }
              }}
              className="min-h-11 cursor-pointer rounded-xl bg-purple-700 px-5 text-sm font-black text-white"
            >
              {isLast && spellFeedback.correct ? 'Continue to Sentence Fit' : 'Next'}
            </button>
          </div>
        ) : null}
      </form>
    );
  };

  // ── Render Stage 5: Sentence Fit ──
  const renderSentenceFit = () => {
    const target = fitQueue[fitIndex] ?? fitQueue[0]!;
    const isLast = fitIndex === fitQueue.length - 1;
    const maskedSentence = maskWordInSentence(target.exampleEn, target.word);
    const choices = deterministicShuffle(
      [target, ...words.filter((w) => w.id !== target.id).slice(0, 3)],
      `fit-${target.id}-${fitIndex}`,
    );

    const handlePick = (chosen: VocabWord) => {
      if (fitFeedback) return;
      const isRight = chosen.id === target.id;
      recordAttempt({
        stage: 'sentence_fit',
        wordId: target.id,
        wasCorrect: isRight,
        chosenAnswer: chosen.word,
        expectedAnswer: target.word,
      });

      if (!isRight) {
        setFitQueue((prev) => requeueMissedWord(prev, target, fitIndex));
      }
      setFitFeedback({ correct: isRight, word: target });
    };

    return (
      <div className="space-y-4">
        <div className="rounded-2xl border-2 border-purple-100 bg-purple-50/70 p-5 text-center">
          <p className="text-lg font-black text-purple-950">{maskedSentence}</p>
          {turkishHelp ? (
            <p className="mt-1.5 text-sm font-bold text-rose-800">{target.exampleTr}</p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {choices.map((choice) => (
            <button
              key={`fit-opt-${choice.id}`}
              type="button"
              disabled={fitFeedback !== null}
              onClick={() => handlePick(choice)}
              className="min-h-13 cursor-pointer rounded-2xl border-2 border-purple-200 bg-white px-4 text-base font-black text-purple-950 transition hover:border-purple-400 hover:bg-purple-50 disabled:opacity-70"
            >
              {choice.word}
            </button>
          ))}
        </div>

        {fitFeedback ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-purple-200 bg-purple-50 p-4">
            <div className="flex items-center gap-2">
              <LunaMascot
                mood={fitFeedback.correct ? 'celebrating' : 'thinking'}
                size={48}
              />
              <span className="text-sm font-extrabold text-purple-950">
                {fitFeedback.correct
                  ? `🎉 Perfect fit! "${fitFeedback.word.exampleEn}"`
                  : `Good try! The word is "${fitFeedback.word.word}". We will try it again soon!`}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                const finishNow = isLast && fitFeedback.correct;
                setFitFeedback(null);
                if (finishNow) {
                  const finalResults: Record<string, boolean> = {};
                  for (const w of words) {
                    finalResults[w.id] = wordResults[w.id] ?? true;
                  }
                  onSessionComplete?.({
                    totalWords: words.length,
                    correctAttempts,
                    totalAttempts,
                    starsEarned: words.length * 5,
                    wordResults: finalResults,
                  });
                } else {
                  setFitIndex((prev) => prev + 1);
                }
              }}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-purple-700 px-5 text-sm font-black text-white"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>
                {isLast && fitFeedback.correct ? 'Finish Session' : 'Next'}
              </span>
            </button>
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <section className="rounded-3xl border-2 border-purple-200 bg-white p-5 shadow-sm sm:p-6">
      {/* Stage Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-black tracking-wide text-purple-700 uppercase">
            {setTitleEn}
            {turkishHelp && setTitleTr ? ` · ${setTitleTr}` : ''}
          </p>
          <h1 className="text-xl font-black text-purple-950">
            Stage {stageIndex + 1} of 5: {currentStage.title}
          </h1>
          {turkishHelp ? (
            <p className="text-xs font-bold text-rose-800">{currentStage.tr}</p>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5" aria-label="Session stage progress">
          {STAGE_ORDER.map((st, idx) => (
            <span
              key={st.id}
              className={`h-2.5 w-8 rounded-full transition ${
                idx <= stageIndex ? 'bg-purple-600' : 'bg-purple-100'
              }`}
            />
          ))}
        </div>
      </div>

      {currentStage.id === 'see_hear' ? renderSeeHear() : null}
      {currentStage.id === 'quick_match' ? renderQuickMatch() : null}
      {currentStage.id === 'listen_catch' ? renderListenCatch() : null}
      {currentStage.id === 'spell_builder' ? renderSpellBuilder() : null}
      {currentStage.id === 'sentence_fit' ? renderSentenceFit() : null}
    </section>
  );
}
