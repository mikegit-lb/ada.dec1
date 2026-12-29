'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Crown,
  Gamepad2,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { GrammarUnit } from '@/content/types';
import { enqueueOutboxItem } from '@/lib/offline-queue';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';
import { courseStorageKey, useCourse } from '@/components/courses/CourseContext';
import { LunaMascot } from '@/components/luna/LunaMascot';
import {
  ExerciseRunner,
  type ExerciseRunSummary,
} from '@/components/exercises/ExerciseRunner';
import {
  TopicMiniGame,
  type TopicMiniGameItem,
  type TopicMiniGameMode,
} from '@/components/games/TopicMiniGame';
import { GRAMMAR_CROWNS_STORAGE_KEY } from './GrammarMapBrowser';

type GrammarStage = 'learn' | 'guided' | 'mix' | 'boss' | 'minigame';

const STAGES: readonly { id: GrammarStage; labelEn: string; labelTr: string }[] = [
  { id: 'learn', labelEn: '1. Learn', labelTr: 'Öğren' },
  { id: 'guided', labelEn: '2. Guided Practice', labelTr: 'Rehberli Alıştırma' },
  { id: 'mix', labelEn: '3. Mix & Play', labelTr: 'Karışık Oyun' },
  { id: 'boss', labelEn: '4. Boss Challenge', labelTr: 'Bölüm Sonu' },
  { id: 'minigame', labelEn: '5. Mini-Game', labelTr: 'Mini Oyun' },
];

export interface GrammarUnitPlayerProps {
  unit: GrammarUnit;
}

function makeClientEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function saveGrammarCrownLocally(unitId: string, crowns: number, courseId: string, studentId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const key = courseStorageKey(GRAMMAR_CROWNS_STORAGE_KEY, courseId, studentId);
    const raw = window.localStorage.getItem(key);
    const parsed: Record<string, number> =
      raw && typeof JSON.parse(raw) === 'object'
        ? (JSON.parse(raw) as Record<string, number>)
        : {};
    parsed[unitId] = Math.max(parsed[unitId] ?? 0, crowns);
    window.localStorage.setItem(key, JSON.stringify(parsed));
  } catch {
    // Ignore localStorage unavailability.
  }
}

async function syncGrammarStageAttempts(
  unit: GrammarUnit,
  stage: 'guided' | 'mix' | 'boss',
  summary: ExerciseRunSummary,
  courseId: string,
  isDemo: boolean,
  studentId?: string,
): Promise<'synced' | 'demo' | 'queued'> {
  if (isDemo) return 'demo';
  const payload = {
    courseId,
    events: summary.answers.map((ans) => ({
      clientEventId: makeClientEventId(),
      topicType: 'grammar' as const,
      topicId: unit.id,
      questionId: ans.item.id,
      promptText: ans.item.promptEn,
      expectedAnswer: ans.result.expectedDisplay,
      chosenAnswer: ans.result.chosenDisplay,
      wasCorrect: ans.result.correct,
      answeredAt: new Date().toISOString(),
    })),
    topicCompletion:
      stage === 'boss'
        ? {
            topicType: 'grammar' as const,
            topicId: unit.id,
            score: summary.correctCount,
            total: summary.totalCount,
          }
        : undefined,
  };

  if (typeof fetch !== 'function') {
    return 'demo';
  }

  try {
    const response = await fetch('/api/student/attempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(studentId ? { 'X-Luna-Student-Id': studentId } : {}) },
      body: JSON.stringify(payload),
    });

    if (response.status === 401 || response.status === 403) {
      return 'demo';
    }

    if (response.ok) {
      return 'synced';
    }

    if (response.status >= 500) {
      await enqueueOutboxItem({
        id: makeClientEventId(),
        studentId,
        kind: 'attempts',
        payload,
        createdAt: Date.now(),
        attempts: 0,
      });
      return 'queued';
    }

    return 'demo';
  } catch {
    await enqueueOutboxItem({
      id: makeClientEventId(),
      studentId,
      kind: 'attempts',
      payload,
      createdAt: Date.now(),
      attempts: 0,
    }).catch(() => undefined);
    return 'queued';
  }
}

function buildMiniGameItems(unit: GrammarUnit): TopicMiniGameItem[] {
  const examples = unit.ruleCards.flatMap((card) => card.examples);
  const mode: TopicMiniGameMode = unit.miniGameMode ?? 'sprint';

  if (mode === 'truefalse') {
    const items: TopicMiniGameItem[] = [
      {
        id: `${unit.id}-tf-trap`,
        prompt: unit.trTrap.mistakeEn,
        answer: 'false',
        turkish: unit.trTrap.explanationTr,
      },
      {
        id: `${unit.id}-tf-fix`,
        prompt: unit.trTrap.correctEn,
        answer: 'true',
        turkish: unit.trTrap.explanationTr,
      },
    ];
    for (const [idx, ex] of examples.slice(0, 3).entries()) {
      items.push({
        id: `${unit.id}-tf-${idx}`,
        prompt: ex.en,
        answer: 'true',
        turkish: ex.tr,
      });
    }
    return items;
  }

  return examples.slice(0, 5).map((ex, idx) => ({
    id: `${unit.id}-mg-${idx}`,
    prompt: ex.tr,
    answer: ex.highlight ?? ex.en,
    turkish: ex.tr,
  }));
}

export function GrammarUnitPlayer({ unit }: GrammarUnitPlayerProps) {
  const { courseId, isDemo, studentId } = useCourse();
  const { turkishHelp, speak } = useStudentPreferences();
  const [stage, setStage] = useState<GrammarStage>('learn');
  const [bossSummary, setBossSummary] = useState<ExerciseRunSummary | null>(null);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [miniGameDone, setMiniGameDone] = useState(false);

  const miniGameItems = useMemo(() => buildMiniGameItems(unit), [unit]);
  const miniGameMode: TopicMiniGameMode = unit.miniGameMode ?? 'sprint';

  const handleStageComplete = async (
    completedStage: 'guided' | 'mix' | 'boss',
    summary: ExerciseRunSummary,
  ) => {
    const syncState = await syncGrammarStageAttempts(unit, completedStage, summary, courseId, isDemo, studentId);
    if (syncState === 'queued') {
      setSyncNotice('Saved on your device — will sync when Wi-Fi returns!');
    } else if (syncState === 'synced') {
      setSyncNotice('Progress saved to your adventure!');
    } else {
      setSyncNotice(null);
    }

    if (completedStage === 'guided') {
      setStage('mix');
    } else if (completedStage === 'mix') {
      setStage('boss');
    } else {
      setBossSummary(summary);
      saveGrammarCrownLocally(unit.id, summary.crowns, courseId, studentId);
    }
  };

  return (
    <div className="space-y-6">
      {/* Unit Banner & 4-Stage Tabs */}
      <section className="rounded-3xl border-2 border-purple-200 bg-gradient-to-br from-purple-100 via-pink-50 to-amber-50 p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-purple-700 px-3 py-0.5 text-xs font-black text-white">
                {unit.level} · Unit {unit.order}
              </span>
              <span className="rounded-full bg-white/85 px-3 py-0.5 text-xs font-extrabold text-purple-900">
                World {unit.world}
              </span>
            </div>

            <h1 className="mt-2 flex items-center gap-2 text-2xl font-black text-purple-950 sm:text-3xl">
              <span aria-hidden="true">{unit.emoji}</span>
              <span>{unit.titleEn}</span>
            </h1>

            {turkishHelp ? (
              <p className="mt-1 text-sm font-bold text-rose-800">{unit.titleTr}</p>
            ) : null}
          </div>

          <LunaMascot mood={bossSummary ? 'celebrating' : 'happy'} size={76} />
        </div>

        {/* Stage Switcher */}
        <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Unit stages">
          {STAGES.map((st) => {
            const active = stage === st.id;
            return (
              <button
                key={st.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStage(st.id);
                  if (st.id !== 'boss') {
                    setBossSummary(null);
                  }
                }}
                className={`min-h-11 cursor-pointer rounded-2xl border-2 px-4 text-xs font-black transition sm:text-sm ${
                  active
                    ? 'border-purple-700 bg-purple-700 text-white shadow-xs'
                    : 'border-purple-200 bg-white text-purple-950 hover:bg-purple-50'
                }`}
              >
                {st.labelEn}
                {turkishHelp ? ` · ${st.labelTr}` : ''}
              </button>
            );
          })}
        </div>

        {syncNotice ? (
          <p className="mt-3 text-xs font-extrabold text-emerald-900">{syncNotice}</p>
        ) : null}
      </section>

      {/* Stage 1: Visual Rule Cards + Toggleable Turkish Trap Card */}
      {stage === 'learn' ? (
        <div className="space-y-5">
          {/* Bilingual Intro Tip */}
          {turkishHelp ? (
            <section className="rounded-3xl border-2 border-purple-200 bg-white p-5 shadow-sm">
              <p className="flex items-center gap-2 text-sm font-black text-purple-900">
                <BookOpen className="h-4 w-4 text-purple-700" aria-hidden="true" />
                <span>🇹🇷 Türkçe Özet</span>
              </p>
              <p className="mt-2 text-sm font-bold leading-relaxed text-purple-950">
                {unit.trExplanation}
              </p>
            </section>
          ) : null}

          {/* Visual Rule Cards */}
          {unit.ruleCards.map((card, cardIdx) => (
            <section
              key={`${unit.id}-rule-${cardIdx}`}
              className="rounded-3xl border-2 border-violet-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <h2 className="text-xl font-black text-purple-950">{card.titleEn}</h2>
              {turkishHelp ? (
                <p className="mt-0.5 text-sm font-bold text-rose-800">
                  {card.titleTr}
                </p>
              ) : null}

              <div className="mt-3 rounded-2xl border-2 border-violet-200 bg-violet-50 px-4 py-3 text-base font-black text-violet-950">
                {card.formula}
              </div>

              <p className="mt-3 text-sm font-semibold text-purple-900">
                {card.explanationEn}
              </p>
              {turkishHelp ? (
                <p className="mt-1 text-sm font-bold text-rose-800">
                  {card.explanationTr}
                </p>
              ) : null}

              {/* Optional Grammar Table */}
              {card.table && card.table.length > 0 ? (
                <div className="mt-4 overflow-x-auto rounded-2xl border-2 border-purple-100">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-purple-50 text-xs font-black text-purple-900 uppercase">
                      <tr>
                        <th className="px-3.5 py-2.5">Form</th>
                        <th className="px-3.5 py-2.5">Positive (+)</th>
                        <th className="px-3.5 py-2.5">Negative (-)</th>
                        <th className="px-3.5 py-2.5">Question (?)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-purple-100 font-bold text-purple-950">
                      {card.table.map((row, rowIdx) => (
                        <tr key={rowIdx}>
                          <td className="px-3.5 py-2.5 text-purple-700">{row.label}</td>
                          <td className="px-3.5 py-2.5">{row.positive}</td>
                          <td className="px-3.5 py-2.5">{row.negative ?? '—'}</td>
                          <td className="px-3.5 py-2.5">{row.question ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {/* Audio Example Sentences */}
              <div className="mt-4 space-y-2.5">
                {card.examples.map((ex, exIdx) => (
                  <div
                    key={exIdx}
                    className="flex items-center justify-between gap-3 rounded-2xl border-2 border-sky-100 bg-sky-50/60 px-4 py-3"
                  >
                    <div>
                      <p className="text-base font-extrabold text-purple-950">
                        {ex.en}
                      </p>
                      {turkishHelp ? (
                        <p className="text-xs font-bold text-rose-800">{ex.tr}</p>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={() => void speak(ex.en)}
                      aria-label={`Hear example: ${ex.en}`}
                      className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-sky-600 text-white shadow-xs transition hover:bg-sky-700"
                    >
                      <Volume2 className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ))}

          {/* Toggleable Turkish Trap Card ("🇹🇷 Dikkat! Türkçe Tuzak") */}
          {turkishHelp ? (
            <section
              aria-label="Turkish Trap Card"
              className="rounded-3xl border-2 border-rose-300 bg-gradient-to-br from-rose-50 via-amber-50 to-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-rose-600" aria-hidden="true" />
                <h2 className="text-lg font-black text-rose-950">
                  🇹🇷 Dikkat! Türkçe Tuzak
                </h2>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border-2 border-rose-200 bg-white p-3.5">
                  <p className="text-xs font-black text-rose-700 uppercase">
                    ❌ Watch Out
                  </p>
                  <p className="mt-1 text-base font-extrabold text-rose-950 line-through">
                    {unit.trTrap.mistakeEn}
                  </p>
                </div>

                <div className="rounded-2xl border-2 border-emerald-200 bg-white p-3.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-black text-emerald-700 uppercase">
                      ✅ Say This Instead
                    </p>
                    <button
                      type="button"
                      onClick={() => void speak(unit.trTrap.correctEn)}
                      aria-label={`Hear correct sentence: ${unit.trTrap.correctEn}`}
                      className="inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-xl bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mt-1 text-base font-black text-emerald-950">
                    {unit.trTrap.correctEn}
                  </p>
                </div>
              </div>

              <p className="mt-3 text-sm font-bold text-rose-950">
                {unit.trTrap.explanationTr}
              </p>
            </section>
          ) : null}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStage('guided')}
              className="inline-flex min-h-13 cursor-pointer items-center gap-2 rounded-2xl bg-purple-700 px-6 text-base font-black text-white shadow-sm transition hover:bg-purple-800"
            >
              <span>Start Guided Practice</span>
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      {/* Stage 2: Guided Practice */}
      {stage === 'guided' ? (
        <ExerciseRunner
          key={`${unit.id}-guided`}
          items={unit.guidedPractice}
          title="Stage 2 · Guided Practice"
          onComplete={(summary) => void handleStageComplete('guided', summary)}
        />
      ) : null}

      {/* Stage 3: Mix & Play */}
      {stage === 'mix' ? (
        <ExerciseRunner
          key={`${unit.id}-mix`}
          items={unit.mixAndPlay}
          title="Stage 3 · Mix & Play"
          onComplete={(summary) => void handleStageComplete('mix', summary)}
        />
      ) : null}

      {/* Stage 4: Boss Challenge */}
      {stage === 'boss' ? (
        bossSummary ? (
          <section className="rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-amber-50 via-pink-50 to-purple-50 p-6 text-center shadow-sm">
            <div className="flex flex-col items-center gap-3">
              <LunaMascot mood="celebrating" size={104} />
              <h2 className="flex items-center gap-2 text-2xl font-black text-purple-950">
                <Crown className="h-6 w-6 fill-amber-400 text-amber-600" aria-hidden="true" />
                <span>Boss Challenge Complete!</span>
              </h2>
              <p className="text-base font-extrabold text-purple-900">
                Score: {bossSummary.correctCount} / {bossSummary.totalCount} ·{' '}
                {bossSummary.crowns} {bossSummary.crowns === 1 ? 'Crown' : 'Crowns'} 👑 · +
                {bossSummary.stars} ⭐ · +{bossSummary.xp} XP
              </p>

              <div className="mt-2 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setStage('minigame')}
                  className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-purple-700 px-6 text-sm font-black text-white shadow-sm hover:bg-purple-800"
                >
                  <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                  <span>Play Unlocked Mini-Game!</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBossSummary(null)}
                  className="min-h-12 cursor-pointer rounded-2xl border-2 border-purple-300 bg-white px-5 text-sm font-black text-purple-950 hover:bg-purple-50"
                >
                  Try Boss Again
                </button>
              </div>
            </div>
          </section>
        ) : (
          <ExerciseRunner
            key={`${unit.id}-boss`}
            items={unit.bossChallenge}
            title="Stage 4 · Boss Challenge"
            onComplete={(summary) => void handleStageComplete('boss', summary)}
          />
        )
      ) : null}

      {/* Stage 5: Unlocked Topic Mini-Game */}
      {stage === 'minigame' ? (
        miniGameDone ? (
          <section className="rounded-3xl border-2 border-emerald-300 bg-emerald-50 p-6 text-center">
            <p className="inline-flex items-center gap-2 text-lg font-black text-emerald-950">
              <Sparkles className="h-5 w-5 text-amber-500" aria-hidden="true" />
              <span>Bonus Stars Collected! Great work on Unit {unit.order}!</span>
            </p>
          </section>
        ) : (
          <TopicMiniGame
            mode={miniGameMode}
            title={`${unit.titleEn} Mini-Game`}
            items={miniGameItems}
            onFinish={() => setMiniGameDone(true)}
          />
        )
      ) : null}
    </div>
  );
}
