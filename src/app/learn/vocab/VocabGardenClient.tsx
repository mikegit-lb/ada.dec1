'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { VOCAB_SETS, VOCAB_WORDS } from '@/content/vocabulary';
import type { VocabSet, VocabWord } from '@/content/types';
import { courseHref, useCourse } from '@/components/courses/CourseContext';
import { computeGardenStats, type SrsRecord } from '@/lib/srs';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';
import { VocabGarden } from '@/components/vocab/VocabGarden';
import {
  countDueWords,
  fetchStudentVocabProgress,
  type StudentVocabHeaderState,
} from './vocab-progress-client';

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export default function VocabGardenPage({ sets = VOCAB_SETS, words = VOCAB_WORDS }: { sets?: readonly VocabSet[]; words?: readonly VocabWord[] }) {
  const { courseId, isDemo, studentId } = useCourse();
  const router = useRouter();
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

  useEffect(() => {
    let active = true;
    void fetchStudentVocabProgress(courseId, isDemo, studentId).then((loaded) => {
      if (!active) return;
      setHeader(loaded.header);
      setSrsMap(loaded.srsMap);
    });
    return () => {
      active = false;
    };
  }, [courseId, isDemo, studentId]);

  const stats = useMemo(
    () => computeGardenStats(words, srsMap),
    [words, srsMap],
  );
  const dueCount = useMemo(() => countDueWords(srsMap), [srsMap]);
  const grownCount = stats.sprouting + stats.blooming + stats.mastered;
  const masteryPct =
    stats.total > 0 ? Math.round((stats.mastered / stats.total) * 100) : 0;
  const grownPct =
    stats.total > 0 ? Math.round((grownCount / stats.total) * 100) : 0;
  const dashOffset =
    RING_CIRCUMFERENCE - (RING_CIRCUMFERENCE * grownPct) / 100;

  return (
    <div className="min-h-screen">
      <StudentTopBar
        studentName={header.studentName}
        stars={header.stars}
        streakDays={header.streakDays}
        streakFreezeAvailable={header.streakFreezeAvailable}
        isDemo={header.isDemo}
      />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Top Navigation + Prominent Review Due Words CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-4 font-label text-label-sm text-light-on-surface transition hover:border-light-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Home Hub</span>
          </Link>

          <Link
            href={courseHref('/learn/vocab/due', courseId)}
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-light-primary px-5 font-label text-label-lg text-light-on-primary shadow-sm transition hover:bg-light-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>
              🌱 Review Due Words{dueCount > 0 ? ` (${dueCount})` : ''}
            </span>
          </Link>
        </div>

        {/* 500-Word Mastery Ring Summary */}
        <section
          data-testid="vocab-mastery-ring"
          aria-label={`${words.length}-Word Mastery Ring`}
          className="flex flex-col items-center justify-between gap-6 rounded-3xl border-2 border-emerald-200 bg-white/95 p-6 shadow-sm sm:flex-row"
        >
          <div className="flex items-center gap-5">
            <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
              <svg
                className="h-32 w-32 -rotate-90"
                viewBox="0 0 128 128"
                role="img"
                aria-label={`${grownCount} of ${stats.total} words growing, ${stats.mastered} mastered`}
              >
                <circle
                  cx="64"
                  cy="64"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="#d1fae5"
                  strokeWidth="12"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="#059669"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-black text-emerald-950">
                  {stats.mastered}
                </span>
                <span className="text-[11px] font-extrabold text-emerald-800">
                  / {stats.total}
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs font-black tracking-wide text-emerald-800 uppercase">
                {words.length}-Word Mastery Ring
              </p>
              <p className="mt-1 text-xl font-black text-purple-950">
                {stats.mastered} Mastered · {grownCount} Growing
              </p>
              {turkishHelp ? (
                <p className="mt-1 text-sm font-bold text-rose-800">
                  Ustalaşılan: %{masteryPct} · Büyüyen: %{grownPct} · {sets.length} temalı set açık!
                </p>
              ) : (
                <p className="mt-1 text-sm font-semibold text-purple-800">
                  {masteryPct}% mastered · {grownPct}% growing across all {sets.length} everyday sets.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2 text-xs font-extrabold">
            <span className="rounded-full border border-purple-200 bg-purple-50 px-3 py-1.5 text-purple-900">
              🌱 Unseen: {stats.unseen}
            </span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-900">
              🌿 Sprouting: {stats.sprouting}
            </span>
            <span className="rounded-full border border-pink-200 bg-pink-50 px-3 py-1.5 text-pink-900">
              🌷 Blooming: {stats.blooming}
            </span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-amber-950">
              🌻 Mastered: {stats.mastered}
            </span>
          </div>
        </section>

        {/* Full 500-Word Garden + 25 Themed Set Cards */}
        <VocabGarden
          sets={sets}
          words={words}
          srsMap={srsMap}
          dueCount={dueCount}
          onReviewDue={() => router.push(courseHref('/learn/vocab/due', courseId))}
        />
      </main>
    </div>
  );
}
