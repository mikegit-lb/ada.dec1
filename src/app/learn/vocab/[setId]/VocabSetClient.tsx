'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Gamepad2, Sparkles, Star } from 'lucide-react';
import type { VocabWord } from '@/content/types';
import {
  advanceSrsBox,
  buildVocabSessionQueue,
  type SrsRecord,
} from '@/lib/srs';
import { LunaMascot } from '@/components/luna/LunaMascot';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';
import { courseHref, useCourse } from '@/components/courses/CourseContext';
import {
  VocabSessionPlayer,
  type VocabSessionSummary,
} from '@/components/vocab/VocabSessionPlayer';
import {
  TopicMiniGame,
  type TopicMiniGameItem,
  type TopicMiniGameMode,
  type TopicMiniGameResult,
} from '@/components/games/TopicMiniGame';
import {
  fetchStudentVocabProgress,
  generateClientEventId,
  saveDemoSrsMap,
  syncVocabReviewBatch,
  type StudentVocabHeaderState,
  type VocabReviewSubmissionItem,
  type VocabSyncOutcome,
} from '../vocab-progress-client';

export interface VocabSetClientProps {
  setId: string;
  setOrder: number;
  titleEn: string;
  titleTr: string;
  emoji: string;
  descriptionTr?: string;
  poolWords: readonly VocabWord[];
  isDueMode?: boolean;
}

const MINI_GAME_MODES: readonly TopicMiniGameMode[] = [
  'scramble',
  'memory',
  'balloon',
  'spelling',
];

function buildMiniGameItems(words: readonly VocabWord[]): TopicMiniGameItem[] {
  return words.map((word) => ({
    id: word.id,
    prompt: `${word.emoji} ${word.turkish}`,
    answer: word.word,
    emoji: word.emoji,
    turkish: word.turkish,
    distractors: words
      .filter((other) => other.id !== word.id)
      .slice(0, 3)
      .map((other) => other.word),
  }));
}

export function VocabSetClient({
  setId,
  setOrder,
  titleEn,
  titleTr,
  emoji,
  descriptionTr,
  poolWords,
  isDueMode = false,
}: VocabSetClientProps) {
  const { courseId, isDemo, studentId } = useCourse();
  const { turkishHelp } = useStudentPreferences();

  const [header, setHeader] = useState<StudentVocabHeaderState>({
    isDemo,
    stars: 0,
    streakDays: 0,
    streakFreezeAvailable: true,
  });
  const [srsMap, setSrsMap] = useState<Map<string, SrsRecord>>(
    () => new Map<string, SrsRecord>(),
  );
  const [sessionWords, setSessionWords] = useState<VocabWord[]>(() =>
    buildVocabSessionQueue(poolWords, new Map<string, SrsRecord>(), {
      maxWords: 6,
      now: new Date(),
    }),
  );
  const [sessionKey, setSessionKey] = useState(1);
  const [completedSummary, setCompletedSummary] =
    useState<VocabSessionSummary | null>(null);
  const [syncOutcome, setSyncOutcome] = useState<VocabSyncOutcome | null>(null);
  const [lastReviews, setLastReviews] = useState<VocabReviewSubmissionItem[]>([]);
  const [showMiniGame, setShowMiniGame] = useState(false);
  const [miniGameResult, setMiniGameResult] =
    useState<TopicMiniGameResult | null>(null);

  const hasInteractedRef = useRef(false);

  useEffect(() => {
    let active = true;
    void fetchStudentVocabProgress(courseId, isDemo, studentId).then((loaded) => {
      if (!active) return;
      setHeader(loaded.header);
      setSrsMap(loaded.srsMap);
      if (!hasInteractedRef.current) {
        setSessionWords(
          buildVocabSessionQueue(poolWords, loaded.srsMap, {
            maxWords: 6,
            now: new Date(),
          }),
        );
      }
    });
    return () => {
      active = false;
    };
  }, [poolWords, courseId, isDemo, studentId]);

  const miniGameItems = useMemo(
    () => buildMiniGameItems(sessionWords),
    [sessionWords],
  );
  const miniGameMode =
    MINI_GAME_MODES[(setOrder + sessionKey) % MINI_GAME_MODES.length] ??
    'scramble';

  const handleStageAttempt = () => {
    hasInteractedRef.current = true;
  };

  const handleSessionComplete = async (summary: VocabSessionSummary) => {
    hasInteractedRef.current = true;
    const now = new Date();
    const updatedMap = new Map<string, SrsRecord>(srsMap);
    const reviews: VocabReviewSubmissionItem[] = [];

    for (const word of sessionWords) {
      const wasCorrect = summary.wordResults[word.id] !== false;
      const nextRecord = advanceSrsBox(
        updatedMap.get(word.id) ?? null,
        wasCorrect,
        now,
        word.id,
      );
      updatedMap.set(word.id, nextRecord);
      reviews.push({
        clientEventId: generateClientEventId(),
        wordId: word.id,
        wasCorrect,
        reviewedAt: now.toISOString(),
      });
    }

    setSrsMap(updatedMap);
    setCompletedSummary(summary);
    setShowMiniGame(false);
    setMiniGameResult(null);

    if (header.isDemo) {
      saveDemoSrsMap(updatedMap, courseId, studentId);
    }

    setHeader((prev) => ({
      ...prev,
      stars: prev.stars + summary.starsEarned,
    }));

    setLastReviews(reviews);
    const outcome = await syncVocabReviewBatch({
      reviews,
      isDemo: header.isDemo,
      courseId,
      studentId,
      onDemoFallback: () => {
        saveDemoSrsMap(updatedMap, courseId, studentId);
        setHeader((prev) => ({ ...prev, isDemo: true }));
      },
    });
    setSyncOutcome(outcome);
  };

  const handleStartNextRound = () => {
    const nextQueue = buildVocabSessionQueue(poolWords, srsMap, {
      maxWords: 6,
      now: new Date(),
    });
    setSessionWords(nextQueue);
    setCompletedSummary(null);
    setSyncOutcome(null);
    setShowMiniGame(false);
    setMiniGameResult(null);
    setSessionKey((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen">
      <StudentTopBar
        studentName={header.studentName}
        stars={header.stars}
        streakDays={header.streakDays}
        streakFreezeAvailable={header.streakFreezeAvailable}
        isDemo={header.isDemo}
      />

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={courseHref('/learn/vocab', courseId)}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-4 font-label text-label-sm text-light-on-surface transition hover:border-light-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to 500-Word Garden</span>
          </Link>

          <span className="rounded-full bg-tint-vocabulary px-3.5 py-1.5 font-mono text-mono-sm text-on-tint">
            {isDueMode ? '🌱 Smart SRS Review' : `Set ${setOrder} · ${poolWords.length} Words`}
          </span>
        </div>

        {/* Set Header Banner */}
        <section className="rounded-lg border border-light-outline-variant bg-light-surface p-5">
          <div className="flex items-center gap-4">
            <span
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md border border-light-outline-variant bg-tint-vocabulary text-3xl"
              aria-hidden="true"
            >
              {emoji}
            </span>
            <div>
              <h1 className="text-2xl font-black text-purple-950">{titleEn}</h1>
              {turkishHelp ? (
                <p className="mt-0.5 text-sm font-bold text-rose-800">
                  {titleTr}
                  {descriptionTr ? ` — ${descriptionTr}` : ''}
                </p>
              ) : null}
            </div>
          </div>
        </section>

        {/* Active 5-Stage Session OR Celebration & Mini-Game */}
        {completedSummary ? (
          <section className="space-y-6">
            {showMiniGame ? (
              <div className="space-y-4">
                <TopicMiniGame
                  mode={miniGameMode}
                  title={`${titleEn} Bonus Mini-Game`}
                  items={miniGameItems}
                  onFinish={(result) => {
                    setMiniGameResult(result);
                    setHeader((prev) => ({
                      ...prev,
                      stars: prev.stars + result.starsEarned,
                    }));
                  }}
                />
                {miniGameResult ? (
                  <div className="flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleStartNextRound}
                      className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-emerald-700 px-6 text-sm font-black text-white shadow-sm transition hover:bg-emerald-800"
                    >
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span>Next 6 Words</span>
                    </button>
                    <Link
                      href={courseHref('/learn/vocab', courseId)}
                      className="inline-flex min-h-12 items-center gap-2 rounded-2xl border-2 border-purple-200 bg-white px-6 text-sm font-black text-purple-950 transition hover:bg-purple-50"
                    >
                      <span>🌸 Back to 500-Word Garden</span>
                    </Link>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-white to-emerald-50 p-6 text-center shadow-sm">
                <div className="flex justify-center">
                  <LunaMascot mood="celebrating" size={120} />
                </div>

                <h2 className="mt-4 text-3xl font-black text-purple-950">
                  Amazing Word Power! 🌟
                </h2>
                {turkishHelp ? (
                  <p className="mt-1 text-base font-bold text-rose-800">
                    Harika! {completedSummary.totalWords} kelimeyi 5 aşamada tamamladın!
                  </p>
                ) : (
                  <p className="mt-1 text-base font-semibold text-purple-800">
                    You completed all 5 stages for {completedSummary.totalWords} everyday words!
                  </p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-4 py-2 text-sm font-black text-amber-950">
                    <Star
                      className="h-4 w-4 fill-amber-400 text-amber-600"
                      aria-hidden="true"
                    />
                    <span>+{completedSummary.starsEarned} Stars</span>
                  </span>

                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-4 py-2 text-sm font-extrabold text-emerald-950">
                    {syncOutcome === 'synced'
                      ? '☁️ Saved to your Garden'
                      : syncOutcome === 'queued'
                        ? '📡 Queued — will sync when Wi-Fi returns'
                        : syncOutcome === 'error' ? '⚠️ Could not save. Please retry.'
                        : syncOutcome === 'demo' ? '✨ Saved in Demo Mode' : 'Saving…'}
                  </span>
                  {syncOutcome === 'error' ? <button type="button" onClick={() => {
                    setSyncOutcome(null);
                    void syncVocabReviewBatch({ reviews: lastReviews, isDemo: header.isDemo, courseId, studentId }).then(setSyncOutcome);
                  }}>Retry saving</button> : null}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowMiniGame(true)}
                    className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-purple-700 px-6 text-sm font-black text-white shadow-sm transition hover:bg-purple-800"
                  >
                    <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                    <span>Play Quick Mini-Game</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleStartNextRound}
                    className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-emerald-700 px-6 text-sm font-black text-white shadow-sm transition hover:bg-emerald-800"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Next 6 Words</span>
                  </button>

                  <Link
                    href={courseHref('/learn/vocab', courseId)}
                    className="inline-flex min-h-12 items-center gap-2 rounded-2xl border-2 border-purple-200 bg-white px-5 text-sm font-black text-purple-950 transition hover:bg-purple-50"
                  >
                    <span>🌸 Garden Hub</span>
                  </Link>
                </div>
              </div>
            )}
          </section>
        ) : (
          <VocabSessionPlayer
            key={`${setId}-${sessionKey}`}
            words={sessionWords}
            setTitleEn={titleEn}
            setTitleTr={titleTr}
            onStageAttempt={handleStageAttempt}
            onSessionComplete={(summary) => {
              void handleSessionComplete(summary);
            }}
          />
        )}
      </main>
    </div>
  );
}
