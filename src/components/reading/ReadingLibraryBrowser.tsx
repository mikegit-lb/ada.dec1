'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Crown, Sparkles } from 'lucide-react';
import {
  READING_THEMES,
  countPassageWords,
  type CefrLevel,
  type ReadingPassage,
  type ReadingTheme,
} from '@/content/types';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';
import { courseHref, courseStorageKey, useCourse } from '@/components/courses/CourseContext';
import {
  READING_CROWNS_STORAGE_KEY,
  READING_THEME_META,
} from './ReadingPlayer';

export interface ReadingLibraryBrowserProps {
  passages: readonly ReadingPassage[];
}

export function ReadingLibraryBrowser({ passages }: ReadingLibraryBrowserProps) {
  const { turkishHelp } = useStudentPreferences();
  const { courseId, studentId, isDemo } = useCourse();
  const [levelFilter, setLevelFilter] = useState<'ALL' | CefrLevel>('ALL');
  const [themeFilter, setThemeFilter] = useState<'ALL' | ReadingTheme>('ALL');
  const [crownsByPassage, setCrownsByPassage] = useState<Record<string, number>>(
    {},
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(courseStorageKey(READING_CROWNS_STORAGE_KEY, courseId, studentId));
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        setCrownsByPassage(parsed as Record<string, number>);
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
      setCrownsByPassage(previous => {
        const next = { ...previous };
        for (const row of data.topicProgress ?? []) {
          const passage = row.topicType === 'reading' ? passages.find(item => item.id === row.topicId || item.slug === row.topicId) : undefined;
          if (passage && typeof row.crowns === 'number') next[passage.id] = Math.max(next[passage.id] ?? 0, row.crowns);
        }
        return next;
      });
    }).catch(() => undefined);
    return () => { active = false; };
  }, [courseId, studentId, isDemo, passages]);

  const filtered = useMemo(() => {
    return passages.filter((p) => {
      if (levelFilter !== 'ALL' && p.level !== levelFilter) return false;
      if (themeFilter !== 'ALL' && p.theme !== themeFilter) return false;
      return true;
    });
  }, [passages, levelFilter, themeFilter]);

  const completedCount = Object.values(crownsByPassage).filter((c) => c > 0).length;

  return (
    <div className="flex w-full flex-col gap-gutter-lg">
      {/* Header Banner */}
      <section className="rounded-lg border border-light-outline-variant bg-tint-reading p-gutter-md md:p-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-light-surface px-3 py-1 font-mono text-mono-sm text-light-primary uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{passages.length} Open Stories · A1 &amp; A2</span>
            </p>
            {turkishHelp ? (
              <p className="mt-2 font-label text-label-lg text-on-tint">
                İstediğin hikayeyi seç, cümle cümle dinle ve sarı kelimelere dokun!
              </p>
            ) : (
              <p className="mt-2 font-body text-body-md text-on-tint">
                Pick any story to read aloud, tap yellow glossary words, and win crowns!
              </p>
            )}
          </div>

          <div className="rounded-md border border-light-outline-variant bg-light-surface px-4 py-2.5 text-center">
            <p className="font-label text-label-sm text-light-on-surface-variant">Stories Completed</p>
            <p className="font-mono text-title-lg text-light-primary tabular-nums">
              {completedCount} / {passages.length}
            </p>
          </div>
        </div>

        {/* Level Filter Tabs */}
        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Filter stories by level">
          {(['ALL', 'A1', 'A2'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              role="tab"
              aria-selected={levelFilter === lvl}
              onClick={() => setLevelFilter(lvl)}
              className={`min-h-10 cursor-pointer rounded-full border px-4 font-label text-label-sm transition ${
                levelFilter === lvl
                  ? 'border-light-primary bg-light-primary text-light-on-primary'
                  : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary'
              }`}
            >
              {lvl === 'ALL' ? `All Stories (${passages.length})` : `Level ${lvl}`}
            </button>
          ))}
        </div>

        {/* Theme Filter Tabs */}
        <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Filter stories by theme">
          <button
            type="button"
            role="tab"
            aria-selected={themeFilter === 'ALL'}
            onClick={() => setThemeFilter('ALL')}
            className={`min-h-10 cursor-pointer rounded-full border px-3.5 font-label text-label-sm transition ${
              themeFilter === 'ALL'
                ? 'border-light-primary bg-light-primary text-light-on-primary'
                : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary'
            }`}
          >
            All Themes
          </button>

          {READING_THEMES.map((theme) => {
            const meta = READING_THEME_META[theme];
            return (
              <button
                key={theme}
                type="button"
                role="tab"
                aria-selected={themeFilter === theme}
                onClick={() => setThemeFilter(theme)}
                className={`min-h-10 cursor-pointer rounded-full border-2 px-3.5 text-xs font-extrabold transition ${
                  themeFilter === theme
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-sky-200 bg-white text-sky-950 hover:bg-sky-50'
                }`}
              >
                {meta.emoji} {turkishHelp ? meta.labelTr : meta.labelEn}
              </button>
            );
          })}
        </div>
      </section>

      {/* Stories Grid */}
      <section aria-label="Reading stories">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((passage) => {
            const meta = READING_THEME_META[passage.theme];
            const earnedCrowns = crownsByPassage[passage.id] ?? 0;
            const words = countPassageWords(passage.sentences);

            return (
              <Link
                key={passage.id}
                href={courseHref(`/learn/reading/${passage.slug}`, courseId)}
                className="group flex flex-col justify-between rounded-3xl border-2 border-sky-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-2xl"
                      aria-hidden="true"
                    >
                      {passage.emoji}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-purple-100 px-2.5 py-1 text-xs font-black text-purple-950">
                        {passage.level}
                      </span>
                      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-950">
                        {words}w
                      </span>
                    </div>
                  </div>

                  <h2 className="mt-3 text-lg font-black text-purple-950">
                    {passage.titleEn}
                  </h2>

                  {turkishHelp ? (
                    <p className="mt-0.5 text-xs font-extrabold text-rose-800">
                      {passage.titleTr}
                    </p>
                  ) : null}

                  <p className="mt-2 text-xs font-bold text-sky-900">
                    {meta.emoji} {meta.labelEn}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-sky-100 pt-3">
                  <div
                    className="flex items-center gap-1"
                    aria-label={`${earnedCrowns} of 3 crowns earned`}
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

                  <span className="inline-flex items-center gap-1 text-sm font-extrabold text-sky-800">
                    <span>Read</span>
                    <ArrowRight
                      className="h-4 w-4 transition group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
