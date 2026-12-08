'use client';

import type { DashboardOverview } from '@/lib/dashboard-service';

interface VocabTrackerTabProps {
  overview: DashboardOverview;
}

export function VocabTrackerTab({ overview }: VocabTrackerTabProps) {
  const boxes = [
    { label: 'Unseen', count: overview.srsDistribution.unseen, color: 'bg-slate-300' },
    { label: 'Box 1 (1d)', count: overview.srsDistribution.box1, color: 'bg-rose-400' },
    { label: 'Box 2 (3d)', count: overview.srsDistribution.box2, color: 'bg-amber-400' },
    { label: 'Box 3 (7d)', count: overview.srsDistribution.box3, color: 'bg-sky-400' },
    { label: 'Box 4 (14d)', count: overview.srsDistribution.box4, color: 'bg-indigo-500' },
    { label: 'Box 5 (Mastered)', count: overview.srsDistribution.box5, color: 'bg-emerald-500' },
  ];

  return (
    <div className="space-y-6">
      {/* SRS Box Distribution */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-slate-900">
            Leitner 5-Box SRS Distribution (500 Everyday Words)
          </h3>
          <span className="text-xs font-medium text-slate-600">
            Mastered: <strong>{overview.wordsMastered}</strong> · Learning:{' '}
            <strong>{overview.wordsInProgress}</strong> · Unseen:{' '}
            <strong>{overview.srsDistribution.unseen}</strong>
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {boxes.map((box) => {
            const pct = Math.round((box.count / 500) * 100);
            return (
              <div key={box.label} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                <div className="text-xs font-medium text-slate-600">{box.label}</div>
                <div className="mt-1 text-2xl font-bold text-slate-900">{box.count}</div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className={`h-full ${box.color}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tricky Words */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900">
          Tricky Words (Most Missed First)
        </h3>
        {overview.trickyWords.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            No tricky words recorded yet. Missed vocabulary words will appear here automatically.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {overview.trickyWords.map((tw) => (
              <div
                key={tw.wordId}
                className="flex items-center justify-between rounded-lg border border-rose-100 bg-rose-50/50 px-3 py-2"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {tw.emoji} {tw.word}
                  </div>
                  <div className="text-xs text-slate-600">
                    {tw.turkish} · {tw.cefr} · Box {tw.box}
                  </div>
                </div>
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800">
                  {tw.wrongCount} miss{tw.wrongCount === 1 ? '' : 'es'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All 25 Sets */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900">25 Everyday Vocabulary Sets</h3>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {overview.vocabSets.map((set) => {
            const masteredPct =
              set.totalWords > 0 ? Math.round((set.masteredCount / set.totalWords) * 100) : 0;
            const learningPct =
              set.totalWords > 0 ? Math.round((set.learningCount / set.totalWords) * 100) : 0;
            return (
              <div
                key={set.setId}
                className="rounded-lg border border-slate-200 bg-slate-50/60 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {set.emoji} {set.order}. {set.titleEn}
                  </span>
                  <span className="text-xs font-mono text-slate-600 shrink-0">
                    {set.masteredCount}/{set.totalWords}
                  </span>
                </div>
                <div className="mt-2 flex h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className="bg-emerald-500" style={{ width: `${masteredPct}%` }} />
                  <div className="bg-sky-400" style={{ width: `${learningPct}%` }} />
                </div>
                <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
                  <span>{set.masteredCount} mastered</span>
                  <span>{set.learningCount} learning</span>
                  <span>{set.unseenCount} unseen</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
