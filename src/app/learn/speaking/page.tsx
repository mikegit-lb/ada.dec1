'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Mic, Sparkles } from 'lucide-react';
import { SPEAKING_LADDERS } from '@/content/speaking';
import { LunaMascot } from '@/components/luna/LunaMascot';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

interface RecordingProgressRow {
  ladderId: string;
  rungIndex: number;
}

export default function SpeakingStudioPage() {
  const { turkishHelp } = useStudentPreferences();
  const [savedByLadder, setSavedByLadder] = useState<ReadonlyMap<string, ReadonlySet<number>>>(
    () => new Map(),
  );

  useEffect(() => {
    let cancelled = false;
    async function loadProgress() {
      try {
        const res = await fetch('/api/recordings');
        if (!res.ok) return;
        const data: unknown = await res.json();
        if (
          cancelled ||
          !data ||
          typeof data !== 'object' ||
          !('recordings' in data) ||
          !Array.isArray((data as { recordings: unknown[] }).recordings)
        ) {
          return;
        }
        const map = new Map<string, Set<number>>();
        for (const row of (data as { recordings: unknown[] }).recordings) {
          if (!row || typeof row !== 'object') continue;
          const r = row as Partial<RecordingProgressRow>;
          if (typeof r.ladderId === 'string' && typeof r.rungIndex === 'number') {
            const set = map.get(r.ladderId) ?? new Set<number>();
            set.add(r.rungIndex);
            map.set(r.ladderId, set);
          }
        }
        if (!cancelled) {
          setSavedByLadder(map);
        }
      } catch {
        // Demo or offline mode — render clean empty progress dots
      }
    }
    void loadProgress();
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    let startedLadders = 0;
    let totalRungsSaved = 0;
    for (const ladder of SPEAKING_LADDERS) {
      const count = savedByLadder.get(ladder.id)?.size ?? 0;
      if (count > 0) startedLadders += 1;
      totalRungsSaved += Math.min(5, count);
    }
    return { startedLadders, totalRungsSaved };
  }, [savedByLadder]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffaf5] via-[#fdf4ff] to-[#fffbeb]">
      <StudentTopBar isDemo={true} />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
        <div className="mb-5">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-purple-200 bg-white px-4 py-2 text-sm font-extrabold text-purple-900 transition hover:bg-purple-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Hero Banner */}
        <section className="rounded-3xl border-2 border-pink-200 bg-gradient-to-r from-purple-100 via-pink-50 to-amber-50 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <LunaMascot mood="cheering" size={84} className="shrink-0" />
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-xs font-black text-pink-900">
                  <Mic className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                  <span>20 Progressive Ladders • 100 Prompts</span>
                </div>
                <h1 className="mt-2 text-3xl font-black text-purple-950 sm:text-4xl">
                  🎤 Speaking Studio
                </h1>
                {turkishHelp ? (
                  <p className="mt-1 text-base font-bold text-purple-800">
                    Konuşma Stüdyosu — Kolay Evet/Hayır sorularından tam hikâyelere adım adım çık!
                  </p>
                ) : (
                  <p className="mt-1 text-base font-bold text-purple-800">
                    Climb from easy Yes/No answers all the way to A2 storytelling!
                  </p>
                )}
              </div>
            </div>

            <div className="flex gap-3">
              <div className="rounded-2xl border-2 border-purple-200 bg-white px-4 py-3 text-center">
                <p className="text-2xl font-black text-purple-950">{stats.startedLadders}/20</p>
                <p className="text-xs font-extrabold text-purple-700">Ladders Active</p>
              </div>
              <div className="rounded-2xl border-2 border-amber-200 bg-white px-4 py-3 text-center">
                <p className="text-2xl font-black text-amber-950">{stats.totalRungsSaved}/100</p>
                <p className="text-xs font-extrabold text-amber-700">Rungs Saved</p>
              </div>
            </div>
          </div>
        </section>

        {/* 20 Speaking Ladder Cards */}
        <section
          aria-label="Speaking Ladders"
          className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {SPEAKING_LADDERS.map((ladder) => {
            const savedSet = savedByLadder.get(ladder.id);
            const savedCount = savedSet ? Math.min(5, savedSet.size) : 0;
            const isComplete = savedCount === 5;

            return (
              <Link
                key={ladder.id}
                href={`/learn/speaking/${ladder.slug}`}
                className={`group flex flex-col justify-between rounded-3xl border-2 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 ${
                  isComplete
                    ? 'border-emerald-300 bg-emerald-50/70'
                    : 'border-purple-200 bg-white hover:border-pink-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-100 text-2xl">
                      {ladder.emoji}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-purple-50 px-2.5 py-1 text-xs font-black text-purple-800">
                      {isComplete ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          <span>Done!</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                          <span>#{ladder.order}</span>
                        </>
                      )}
                    </span>
                  </div>

                  <h2 className="mt-3 text-lg font-black text-purple-950 group-hover:text-pink-700">
                    {ladder.titleEn}
                  </h2>
                  {turkishHelp ? (
                    <p className="mt-0.5 text-xs font-bold text-purple-700">{ladder.titleTr}</p>
                  ) : null}
                </div>

                {/* 5 Rung Progress Dots */}
                <div className="mt-4 flex items-center justify-between border-t border-purple-100 pt-3">
                  <div
                    className="flex items-center gap-1.5"
                    aria-label={`${savedCount} of 5 rungs completed`}
                  >
                    {[1, 2, 3, 4, 5].map((rungIdx) => {
                      const done = savedSet?.has(rungIdx) ?? false;
                      return (
                        <span
                          key={rungIdx}
                          className={`h-3 w-3 rounded-full border ${
                            done
                              ? 'border-emerald-600 bg-emerald-500'
                              : rungIdx === 1
                                ? 'border-purple-400 bg-purple-200'
                                : 'border-slate-300 bg-slate-100'
                          }`}
                          title={`Rung ${rungIdx}`}
                        />
                      );
                    })}
                  </div>
                  <span className="text-xs font-extrabold text-purple-800">
                    {savedCount}/5
                  </span>
                </div>
              </Link>
            );
          })}
        </section>
      </main>
    </div>
  );
}
