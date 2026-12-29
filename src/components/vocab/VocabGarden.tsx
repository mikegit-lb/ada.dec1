'use client';

import Link from 'next/link';
import { courseHref, useCourse } from '@/components/courses/CourseContext';
import { ArrowRight, RefreshCw, Sparkles } from 'lucide-react';
import type { VocabSet, VocabWord } from '@/content/types';
import { computeGardenStats, type SrsRecord } from '@/lib/srs';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

export interface VocabGardenProps {
  sets: readonly VocabSet[];
  words: readonly VocabWord[];
  srsMap: ReadonlyMap<string, SrsRecord>;
  dueCount?: number;
  onReviewDue?: () => void;
}

export function VocabGarden({
  sets,
  words,
  srsMap,
  dueCount = 0,
  onReviewDue,
}: VocabGardenProps) {
  const { courseId } = useCourse();
  const { turkishHelp } = useStudentPreferences();
  const stats = computeGardenStats(words, srsMap);

  const wordsBySet = new Map<string, VocabWord[]>();
  for (const word of words) {
    const list = wordsBySet.get(word.setId) ?? [];
    list.push(word);
    wordsBySet.set(word.setId, list);
  }

  const grownCount = stats.sprouting + stats.blooming + stats.mastered;
  const percentGrown =
    stats.total > 0 ? Math.round((grownCount / stats.total) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* 500-Word Garden Overview */}
      <section className="rounded-3xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 via-teal-50 to-amber-50 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-black text-emerald-800 uppercase">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              <span>Leitner 5-Box Mastery</span>
            </p>
            <h1 className="mt-2 text-3xl font-black text-purple-950">
              🌸 {words.length}-Word Garden
            </h1>
            {turkishHelp ? (
              <p className="mt-1 text-sm font-bold text-rose-800">
                Her kelimeyi tekrar ederek tohumdan çiçeğe büyüt!
              </p>
            ) : (
              <p className="mt-1 text-sm font-semibold text-purple-800">
                Grow everyday English words from seeds to full bloom!
              </p>
            )}
          </div>

          {dueCount > 0 && onReviewDue ? (
            <button
              type="button"
              onClick={onReviewDue}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-emerald-700 px-5 text-sm font-black text-white shadow-sm transition hover:bg-emerald-800"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Review Due Words ({dueCount})</span>
            </button>
          ) : null}
        </div>

        {/* Garden Growth Bar */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-extrabold text-purple-900">
            <span>
              {grownCount} / {stats.total} words growing
            </span>
            <span>{percentGrown}%</span>
          </div>
          <div className="h-4 w-full overflow-hidden rounded-full bg-white/90 p-0.5 shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-500 to-amber-400 transition-all duration-300"
              style={{ width: `${percentGrown}%` }}
            />
          </div>
        </div>

        {/* 4 Buckets */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border-2 border-purple-100 bg-white/90 p-3 text-center">
            <p className="text-xs font-extrabold text-purple-700">🌱 New</p>
            <p className="mt-1 text-2xl font-black text-purple-950">{stats.unseen}</p>
          </div>
          <div className="rounded-2xl border-2 border-emerald-200 bg-white/90 p-3 text-center">
            <p className="text-xs font-extrabold text-emerald-800">🌿 Sprouting</p>
            <p className="mt-1 text-2xl font-black text-emerald-950">
              {stats.sprouting}
            </p>
          </div>
          <div className="rounded-2xl border-2 border-pink-200 bg-white/90 p-3 text-center">
            <p className="text-xs font-extrabold text-pink-800">🌷 Blooming</p>
            <p className="mt-1 text-2xl font-black text-pink-950">{stats.blooming}</p>
          </div>
          <div className="rounded-2xl border-2 border-amber-300 bg-white/90 p-3 text-center">
            <p className="text-xs font-extrabold text-amber-900">🌻 Mastered</p>
            <p className="mt-1 text-2xl font-black text-amber-950">{stats.mastered}</p>
          </div>
        </div>
      </section>

      {/* 25 Themed Set Cards */}
      <section aria-label="Vocabulary sets">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sets.map((set) => {
            const setWords = wordsBySet.get(set.id) ?? [];
            const setStats = computeGardenStats(setWords, srsMap);
            const setGrown =
              setStats.sprouting + setStats.blooming + setStats.mastered;
            const setPct =
              setStats.total > 0
                ? Math.round((setGrown / setStats.total) * 100)
                : 0;

            return (
              <Link
                key={set.id}
                href={courseHref(`/learn/vocab/${set.id}`, courseId)}
                className="group flex flex-col justify-between rounded-3xl border-2 border-emerald-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-2xl"
                      aria-hidden="true"
                    >
                      {set.emoji}
                    </span>
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-950">
                      Set {set.order}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-black text-purple-950">
                    {set.titleEn}
                  </h2>
                  {turkishHelp ? (
                    <p className="mt-0.5 text-xs font-extrabold text-rose-800">
                      {set.titleTr}
                    </p>
                  ) : null}

                  <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold text-purple-800">
                    <span>🌿 {setStats.sprouting}</span>
                    <span>🌷 {setStats.blooming}</span>
                    <span>🌻 {setStats.mastered}</span>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-emerald-100">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{ width: `${setPct}%` }}
                    />
                  </div>
                  <div className="inline-flex items-center gap-1 text-sm font-extrabold text-emerald-900">
                    <span>Study words</span>
                    <ArrowRight
                      className="h-4 w-4 transition group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
