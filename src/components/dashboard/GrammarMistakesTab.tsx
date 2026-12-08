'use client';

import { useMemo, useState } from 'react';
import type { DashboardOverview, MistakeEntry } from '@/lib/dashboard-service';

interface GrammarMistakesTabProps {
  overview: DashboardOverview;
  mistakes: readonly MistakeEntry[];
  onRefreshMistakes: (filters: { topicType?: string; topicId?: string }) => Promise<void>;
}

function crownBadgeClasses(crowns: number, status: string): string {
  if (crowns >= 3) return 'border-emerald-300 bg-emerald-50 text-emerald-900';
  if (crowns >= 1) return 'border-sky-300 bg-sky-50 text-sky-900';
  if (status === 'in_progress') return 'border-amber-300 bg-amber-50 text-amber-900';
  return 'border-slate-200 bg-slate-50 text-slate-600';
}

export function GrammarMistakesTab({
  overview,
  mistakes,
  onRefreshMistakes,
}: GrammarMistakesTabProps) {
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'A1' | 'A2'>('ALL');
  const [topicTypeFilter, setTopicTypeFilter] = useState<string>('');
  const [topicIdFilter, setTopicIdFilter] = useState<string>('');
  const [loadingMistakes, setLoadingMistakes] = useState(false);

  const filteredUnits = useMemo(() => {
    if (levelFilter === 'ALL') return overview.grammarGrid;
    return overview.grammarGrid.filter((u) => u.level === levelFilter);
  }, [overview.grammarGrid, levelFilter]);

  const handleFilterSubmit = async (nextType: string, nextTopicId: string) => {
    setTopicTypeFilter(nextType);
    setTopicIdFilter(nextTopicId);
    setLoadingMistakes(true);
    try {
      await onRefreshMistakes({
        topicType: nextType || undefined,
        topicId: nextTopicId || undefined,
      });
    } finally {
      setLoadingMistakes(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 40-Unit Grammar Mastery Grid */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              40-Unit CEFR A1–A2 Grammar Heatmap
            </h3>
            <p className="text-xs text-slate-500">
              Click any unit to filter the mistake log below by that topic.
            </p>
          </div>
          <div className="flex gap-1.5">
            {(['ALL', 'A1', 'A2'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold ${
                  levelFilter === lvl
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {lvl === 'ALL' ? 'All 40' : lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {filteredUnits.map((unit) => (
            <button
              key={unit.unitId}
              type="button"
              onClick={() => void handleFilterSubmit('grammar', unit.slug)}
              className={`rounded-lg border p-3 text-left transition hover:shadow-xs ${crownBadgeClasses(
                unit.crowns,
                unit.status,
              )}`}
            >
              <div className="flex items-center justify-between gap-1 text-xs">
                <span className="font-mono font-semibold">
                  #{unit.order} · {unit.level}
                </span>
                <span aria-label={`${unit.crowns} crowns`}>
                  {'👑'.repeat(unit.crowns) || '—'}
                </span>
              </div>
              <div className="mt-1 truncate text-sm font-semibold">{unit.titleEn}</div>
              <div className="mt-0.5 flex items-center justify-between text-xs opacity-80">
                <span>Best: {unit.bestScore}%</span>
                <span>{unit.attempts} tries</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Filterable Mistake Log */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Recent Mistake Log</h3>
            <p className="text-xs text-slate-500">
              Exact questions where {overview.student.displayName} missed an answer.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter mistakes by topic type"
              value={topicTypeFilter}
              onChange={(e) => void handleFilterSubmit(e.target.value, '')}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="">All topic types</option>
              <option value="grammar">Grammar</option>
              <option value="vocab">Vocabulary</option>
              <option value="reading">Reading</option>
            </select>
            {topicIdFilter && (
              <button
                type="button"
                onClick={() => void handleFilterSubmit(topicTypeFilter, '')}
                className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
              >
                Clear topic: {topicIdFilter} ×
              </button>
            )}
          </div>
        </div>

        {loadingMistakes ? (
          <p className="mt-4 text-sm text-slate-500">Loading mistake log...</p>
        ) : mistakes.length === 0 ? (
          <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
            No mistakes recorded for this filter yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2 pr-3">Topic</th>
                  <th className="py-2 pr-3">Question</th>
                  <th className="py-2 pr-3">Chosen</th>
                  <th className="py-2 pr-3">Expected</th>
                  <th className="py-2">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mistakes.map((m) => (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-3 text-xs font-medium text-slate-700">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5">{m.topicType}</span>{' '}
                      {m.topicId}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-900">{m.promptText}</td>
                    <td className="py-2.5 pr-3 font-medium text-rose-700">{m.chosenAnswer}</td>
                    <td className="py-2.5 pr-3 font-medium text-emerald-700">
                      {m.expectedAnswer}
                    </td>
                    <td className="py-2.5 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(m.answeredAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
