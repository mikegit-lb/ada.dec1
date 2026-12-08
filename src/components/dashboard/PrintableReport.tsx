'use client';

import type { DashboardOverview, MistakeEntry } from '@/lib/dashboard-service';

interface PrintableReportProps {
  overview: DashboardOverview;
  mistakes: readonly MistakeEntry[];
}

export function PrintableReport({ overview, mistakes }: PrintableReportProps) {
  const completedGrammarCount = overview.grammarGrid.filter((u) => u.crowns >= 1).length;
  const completedReadingsCount = overview.readings.filter(
    (r) => r.status === 'completed' || r.crowns >= 1,
  ).length;
  const reflections = overview.readings.flatMap((reading) =>
    reading.reflections.map((ref) => ({
      id: ref.id,
      passageTitle: reading.titleEn,
      responseText: ref.responseText,
      createdAt: ref.createdAt,
    })),
  );

  return (
    <section
      aria-label="Printable Progress Report"
      className="hidden print:block print:bg-white print:text-slate-900"
    >
      <header className="border-b-2 border-slate-300 pb-4 mb-6">
        <h1 className="text-2xl font-bold text-slate-900">
          Luna&apos;s English Adventure — CEFR A1–A2 Progress Report
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Student: <strong>{overview.student.displayName}</strong> (
          {overview.student.studentCode}) · Generated:{' '}
          {new Date(overview.generatedAt).toLocaleDateString()}
        </p>
      </header>

      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-xs uppercase text-slate-500">CEFR A1</div>
          <div className="text-xl font-bold">{overview.a1Percent}%</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-xs uppercase text-slate-500">CEFR A2</div>
          <div className="text-xl font-bold">{overview.a2Percent}%</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-xs uppercase text-slate-500">Words Mastered</div>
          <div className="text-xl font-bold">{overview.wordsMastered} / 500</div>
        </div>
        <div className="border border-slate-300 rounded-lg p-3">
          <div className="text-xs uppercase text-slate-500">Streak / Stars</div>
          <div className="text-xl font-bold">
            {overview.streakDays}d · {overview.student.totalStarsEarned}★
          </div>
        </div>
      </div>

      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-2">
          Grammar Mastery ({completedGrammarCount} / 40 Units)
        </h2>
        <div className="grid grid-cols-4 gap-1.5 text-xs">
          {overview.grammarGrid.map((unit) => (
            <div
              key={unit.unitId}
              className="border border-slate-200 rounded px-2 py-1 flex justify-between gap-1"
            >
              <span className="truncate">
                {unit.order}. {unit.titleEn}
              </span>
              <span className="font-semibold shrink-0">{unit.crowns}★</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-2">500-Word Garden (25 Sets)</h2>
        <div className="grid grid-cols-5 gap-1.5 text-xs">
          {overview.vocabSets.map((set) => (
            <div key={set.setId} className="border border-slate-200 rounded px-2 py-1">
              <div className="font-medium truncate">
                {set.order}. {set.titleEn}
              </div>
              <div className="text-slate-600">
                {set.masteredCount}/{set.totalWords} mastered
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-2">
          Reading &amp; Reflections ({completedReadingsCount} / 24 Completed)
        </h2>
        {reflections.length === 0 ? (
          <p className="text-xs text-slate-500">No reading reflections saved yet.</p>
        ) : (
          <ul className="space-y-1 text-xs">
            {reflections.slice(0, 10).map((ref) => (
              <li key={ref.id} className="border-l-2 border-slate-300 pl-2">
                <strong>{ref.passageTitle}:</strong> {ref.responseText}
              </li>
            ))}
          </ul>
        )}
      </div>

      {mistakes.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-2">Recent Mistakes (Latest 15)</h2>
          <table className="w-full text-xs border-collapse border border-slate-300">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2 py-1 text-left">Topic</th>
                <th className="border border-slate-300 px-2 py-1 text-left">Prompt</th>
                <th className="border border-slate-300 px-2 py-1 text-left">Chosen</th>
                <th className="border border-slate-300 px-2 py-1 text-left">Expected</th>
              </tr>
            </thead>
            <tbody>
              {mistakes.slice(0, 15).map((m) => (
                <tr key={m.id}>
                  <td className="border border-slate-300 px-2 py-1">{m.topicId}</td>
                  <td className="border border-slate-300 px-2 py-1">{m.promptText}</td>
                  <td className="border border-slate-300 px-2 py-1">{m.chosenAnswer}</td>
                  <td className="border border-slate-300 px-2 py-1">{m.expectedAnswer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
