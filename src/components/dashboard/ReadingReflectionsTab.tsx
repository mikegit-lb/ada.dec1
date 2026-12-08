'use client';

import type { DashboardOverview } from '@/lib/dashboard-service';

interface ReadingReflectionsTabProps {
  overview: DashboardOverview;
}

export function ReadingReflectionsTab({ overview }: ReadingReflectionsTabProps) {
  const completedCount = overview.readings.filter(
    (r) => r.status === 'completed' || r.crowns >= 1,
  ).length;
  const allReflections = overview.readings.flatMap((reading) =>
    reading.reflections.map((ref) => ({
      ...ref,
      passageTitle: reading.titleEn,
      passageLevel: reading.level,
      emoji: reading.emoji,
    })),
  );

  return (
    <div className="space-y-6">
      {/* Saved Reflections */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            Saved Personal Reflections ({allReflections.length})
          </h3>
          <span className="text-xs text-slate-500">
            {completedCount} / 24 passages completed
          </span>
        </div>

        {allReflections.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">
            No written reading reflections yet. Short 1-sentence reflections written after stories
            will appear here.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {allReflections.map((ref) => (
              <div
                key={ref.id}
                className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-slate-800">
                    {ref.emoji} {ref.passageTitle} ({ref.passageLevel})
                  </span>
                  <span>{new Date(ref.createdAt).toLocaleDateString()}</span>
                </div>
                <p className="mt-1.5 text-sm text-slate-900">{ref.responseText}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All 24 Passages */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900">24 A1–A2 Reading Library</h3>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {overview.readings.map((reading) => {
            const done = reading.status === 'completed' || reading.crowns >= 1;
            return (
              <div
                key={reading.passageId}
                className={`rounded-lg border p-3 ${
                  done
                    ? 'border-emerald-200 bg-emerald-50/50'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="rounded bg-white px-1.5 py-0.5 font-semibold text-slate-700 border border-slate-200">
                    {reading.level}
                  </span>
                  <span>{'👑'.repeat(reading.crowns) || 'Not started'}</span>
                </div>
                <div className="mt-1.5 text-sm font-semibold text-slate-900">
                  {reading.emoji} {reading.titleEn}
                </div>
                <div className="mt-0.5 flex items-center justify-between text-xs text-slate-600">
                  <span>Best score: {reading.bestScore}%</span>
                  <span>{reading.reflections.length} note(s)</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
