'use client';

import type { DashboardOverview } from '@/lib/dashboard-service';

interface OverviewTabProps {
  overview: DashboardOverview;
  onNavigateTab: (tab: 'speaking' | 'grammar' | 'vocab' | 'reading' | 'focus') => void;
}

export function OverviewTab({ overview, onNavigateTab }: OverviewTabProps) {
  const a1UnitsDone = overview.grammarGrid.filter(
    (u) => u.level === 'A1' && u.crowns >= 1,
  ).length;
  const a2UnitsDone = overview.grammarGrid.filter(
    (u) => u.level === 'A2' && u.crowns >= 1,
  ).length;
  const readingsDone = overview.readings.filter(
    (r) => r.status === 'completed' || r.crowns >= 1,
  ).length;

  return (
    <div className="space-y-6">
      {/* Unreviewed Speaking Banner */}
      {overview.unreviewedRecordingsCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <div className="flex items-center gap-2 text-amber-900">
            <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-amber-500 px-2 text-xs font-bold text-white">
              {overview.unreviewedRecordingsCount}
            </span>
            <span className="text-sm font-medium">
              Unreviewed speaking {overview.unreviewedRecordingsCount === 1 ? 'clip' : 'clips'}{' '}
              waiting for your listen &amp; encouragement sticker!
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('speaking')}
            className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
          >
            Review Speaking Clips
          </button>
        </div>
      )}

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            CEFR A1 Mastery
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-emerald-700">{overview.a1Percent}%</span>
            <span className="text-xs text-slate-500">{a1UnitsDone}/24 grammar</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${overview.a1Percent}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            CEFR A2 Mastery
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-indigo-700">{overview.a2Percent}%</span>
            <span className="text-xs text-slate-500">{a2UnitsDone}/16 grammar</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-500 transition-all"
              style={{ width: `${overview.a2Percent}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            500-Word Garden
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900">
              {overview.wordsMastered}
              <span className="text-base font-medium text-slate-400"> / 500</span>
            </span>
            <span className="text-xs text-slate-500">{overview.wordsInProgress} learning</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-500 transition-all"
              style={{ width: `${Math.min(100, Math.round((overview.wordsMastered / 500) * 100))}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Streak &amp; Weekly Activity
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-orange-600">{overview.streakDays}d</span>
            <span className="text-xs text-slate-500">
              ~{overview.weeklyActivityMinutes} min / 7d
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-600">
            <span>Balance: {overview.student.starsBalance} ⭐</span>
            <span>Total: {overview.student.totalStarsEarned} ⭐</span>
          </div>
        </div>
      </div>

      {/* Certificate Readiness & Active Focus */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-slate-900">Certificate Progress</h3>
          <div className="mt-4 space-y-4">
            {[overview.certificates.a1, overview.certificates.a2].map((cert) => (
              <div key={cert.level} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">
                    CEFR {cert.level} Certificate
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      cert.unlocked
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {cert.unlocked ? 'Unlocked' : `${cert.overallPercent}%`}
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs text-slate-600">
                  {cert.requirements.map((req) => (
                    <div key={req.key} className="flex items-center justify-between gap-1">
                      <span className="truncate">{req.labelEn}</span>
                      <span className="font-mono font-medium text-slate-800">
                        {req.current}/{req.target}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Quick Summary</h3>
            <span className="text-xs text-slate-500">
              Code: <strong className="font-mono">{overview.student.studentCode}</strong>
            </span>
          </div>
          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600">Completed Reading Passages</dt>
              <dd className="font-semibold text-slate-900">{readingsDone} / 24</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600">Saved Speaking Recordings</dt>
              <dd className="font-semibold text-slate-900">{overview.recordings.length}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600">Pinned Focus Topics</dt>
              <dd className="font-semibold text-slate-900">{overview.assignments.length}</dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600">Reward Milestones</dt>
              <dd className="font-semibold text-slate-900">
                {overview.rewardMilestones.filter((m) => m.claimedAt !== null).length} claimed /{' '}
                {overview.rewardMilestones.length} total
              </dd>
            </div>
            <div className="flex justify-between py-2.5">
              <dt className="text-slate-600">Explorer XP</dt>
              <dd className="font-semibold text-slate-900">{overview.student.xp} XP</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
