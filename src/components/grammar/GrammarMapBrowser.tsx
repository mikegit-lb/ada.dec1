'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock, Crown, Sparkles, Star } from 'lucide-react';
import type { CefrLevel, GrammarUnit, GrammarWorld } from '@/content/types';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';
import { courseHref, courseStorageKey, useCourse } from '@/components/courses/CourseContext';

export const GRAMMAR_CROWNS_STORAGE_KEY = 'luna_grammar_crowns_v3';

export interface GrammarMapBrowserProps {
  worlds: readonly GrammarWorld[];
  units: readonly GrammarUnit[];
}

export function GrammarMapBrowser({ worlds, units }: GrammarMapBrowserProps) {
  const { turkishHelp } = useStudentPreferences();
  const { courseId, studentId, isDemo } = useCourse();
  const [levelFilter, setLevelFilter] = useState<'ALL' | CefrLevel>('ALL');
  const [crownsByUnit, setCrownsByUnit] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(courseStorageKey(GRAMMAR_CROWNS_STORAGE_KEY, courseId, studentId));
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        setCrownsByUnit(parsed as Record<string, number>);
      }
    } catch {
      // Ignore localStorage unavailability.
    }
  }, [courseId, studentId]);

  useEffect(() => {
    if (isDemo || !studentId) return;
    let active = true;
    fetch(courseHref('/api/student/progress', courseId), { headers: { 'X-Luna-Student-Id': studentId } }).then(response => response.ok ? response.json() : null).then((data: { topicProgress?: Array<{ topicType: string; topicId: string; crowns: number }> } | null) => {
      if (!active || !Array.isArray(data?.topicProgress)) return;
      setCrownsByUnit(previous => {
        const next = { ...previous };
        for (const row of data.topicProgress ?? []) {
          const unit = row.topicType === 'grammar' ? units.find(item => item.id === row.topicId || item.slug === row.topicId) : undefined;
          if (unit && typeof row.crowns === 'number') next[unit.id] = Math.max(next[unit.id] ?? 0, row.crowns);
        }
        return next;
      });
    }).catch(() => undefined);
    return () => { active = false; };
  }, [courseId, studentId, isDemo, units]);

  const unitsByWorld = useMemo(() => {
    const map = new Map<number, GrammarUnit[]>();
    for (const unit of units) {
      const list = map.get(unit.world) ?? [];
      list.push(unit);
      map.set(unit.world, list);
    }
    return map;
  }, [units]);

  const visibleWorlds = useMemo(() => {
    if (levelFilter === 'ALL') return worlds;
    return worlds.filter((w) => w.level === levelFilter);
  }, [worlds, levelFilter]);

  const recommendedNext = useMemo(() => {
    return units.find((u) => (crownsByUnit[u.id] ?? 0) === 0) ?? units[0];
  }, [units, crownsByUnit]);

  const completedUnits = units.filter((u) => (crownsByUnit[u.id] ?? 0) > 0).length;

  return (
    <div className="flex w-full flex-col gap-gutter-lg">
      {/* Header & A1/A2 Filter */}
      <section className="rounded-lg border border-light-outline-variant bg-tint-grammar p-gutter-md md:p-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-light-surface px-3 py-1 font-mono text-mono-sm text-light-primary uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open {worlds.length}-World Map · {units.length} Units</span>
            </p>
            {turkishHelp ? (
              <p className="mt-2 font-label text-label-lg text-on-tint">
                Tüm {units.length} ünite açık! İstersen sırayla git, istersen merak ettiğin konuyu hemen aç.
              </p>
            ) : (
              <p className="mt-2 font-body text-body-md text-on-tint">
                Every unit is open to explore! Follow the stars or jump straight into any topic.
              </p>
            )}
          </div>

          <div className="rounded-md border border-light-outline-variant bg-light-surface px-4 py-2.5 text-center">
            <p className="font-label text-label-sm text-light-on-surface-variant">Units Completed</p>
            <p className="font-mono text-title-lg text-light-primary tabular-nums">
              {completedUnits} / {units.length}
            </p>
          </div>
        </div>

        {/* Recommended Next Banner */}
        {recommendedNext ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-light-outline-variant bg-light-surface p-4">
            <div className="flex items-center gap-3">
              <span
                className="flex h-12 w-12 items-center justify-center rounded-md border border-light-outline-variant bg-tint-vocabulary text-2xl"
                aria-hidden="true"
              >
                {recommendedNext.emoji}
              </span>
              <div>
                <p className="inline-flex items-center gap-1 font-mono text-mono-sm text-light-primary uppercase">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-600" aria-hidden="true" />
                  <span>Recommended Next</span>
                </p>
                <p className="font-title text-title-md text-light-on-surface">
                  Unit {recommendedNext.order}: {recommendedNext.titleEn}
                </p>
                {turkishHelp ? (
                  <p className="font-label text-label-sm text-light-on-surface-variant">
                    {recommendedNext.titleTr}
                  </p>
                ) : null}
              </div>
            </div>

            <Link
              href={courseHref(`/learn/grammar/${recommendedNext.slug}`, courseId)}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-light-primary px-5 font-label text-label-lg text-light-on-primary transition hover:bg-light-primary-container"
            >
              <span>Start Quest</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : null}

        {/* A1 / A2 Filter */}
        <div
          className="mt-5 flex flex-wrap gap-2"
          role="tablist"
          aria-label="Filter grammar worlds by level"
        >
          {(['ALL', 'A1', 'A2'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              role="tab"
              aria-selected={levelFilter === lvl}
              onClick={() => setLevelFilter(lvl)}
              className={`min-h-11 cursor-pointer rounded-full border-2 px-4 text-sm font-black transition ${
                levelFilter === lvl
                  ? 'border-purple-700 bg-purple-700 text-white'
                  : 'border-purple-200 bg-white text-purple-950 hover:bg-purple-50'
              }`}
            >
              {lvl === 'ALL'
                ? `All Worlds (${units.length})`
                : lvl === 'A1'
                  ? `Level A1 (${units.filter(unit => unit.level === 'A1').length})`
                  : `Level A2 (${units.filter(unit => unit.level === 'A2').length})`}
            </button>
          ))}
        </div>
      </section>

      {/* 7 Worlds & All 40 Units */}
      <div className="space-y-6">
        {visibleWorlds.map((world) => {
          const worldUnits = unitsByWorld.get(world.world) ?? [];
          const worldCompleted = worldUnits.filter(
            (u) => (crownsByUnit[u.id] ?? 0) > 0,
          ).length;
          const worldPct =
            worldUnits.length > 0
              ? Math.round((worldCompleted / worldUnits.length) * 100)
              : 0;

          return (
            <section
              key={world.world}
              aria-labelledby={`world-heading-${world.world}`}
              className="rounded-3xl border-2 border-purple-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-purple-100 pb-4">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl shadow-xs"
                    style={{ backgroundColor: `${world.accentColor}22` }}
                    aria-hidden="true"
                  >
                    {world.emoji}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-black text-purple-950">
                        World {world.world} · {world.level}
                      </span>
                      <span className="text-xs font-extrabold text-purple-700">
                        {worldCompleted} / {worldUnits.length} done
                      </span>
                    </div>
                    <h2
                      id={`world-heading-${world.world}`}
                      className="mt-0.5 text-xl font-black text-purple-950"
                    >
                      {world.titleEn}
                    </h2>
                    {turkishHelp ? (
                      <p className="text-xs font-bold text-rose-800">
                        {world.titleTr}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="h-3 w-36 overflow-hidden rounded-full bg-purple-100">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${worldPct}%`,
                      backgroundColor: world.accentColor,
                    }}
                  />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {worldUnits.map((unit) => {
                  const earnedCrowns = crownsByUnit[unit.id] ?? 0;
                  const isRecommended = recommendedNext?.id === unit.id;

                  return (
                    <Link
                      key={unit.id}
                      href={courseHref(`/learn/grammar/${unit.slug}`, courseId)}
                      className={`group flex flex-col justify-between rounded-2xl border-2 p-4 transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 ${
                        isRecommended
                          ? 'border-amber-400 bg-amber-50/70'
                          : 'border-purple-100 bg-purple-50/35 hover:border-purple-300 hover:bg-purple-50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-2xl" aria-hidden="true">
                            {unit.emoji}
                          </span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-black text-purple-900">
                            Unit {unit.order}
                          </span>
                        </div>

                        <h3 className="mt-2.5 text-base font-black text-purple-950">
                          {unit.titleEn}
                        </h3>

                        {turkishHelp ? (
                          <p className="mt-0.5 text-xs font-bold text-rose-800">
                            {unit.titleTr}
                          </p>
                        ) : null}
                      </div>

                      <div className="mt-4 flex items-center justify-between pt-2">
                        <div
                          className="flex items-center gap-1"
                          aria-label={`${earnedCrowns} of 3 crowns`}
                        >
                          {[1, 2, 3].map((slot) => (
                            <Crown
                              key={slot}
                              className={`h-4 w-4 ${
                                slot <= earnedCrowns
                                  ? 'fill-amber-400 text-amber-600'
                                  : 'text-purple-200'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>

                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-purple-800">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{unit.estimatedMinutes}m</span>
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
