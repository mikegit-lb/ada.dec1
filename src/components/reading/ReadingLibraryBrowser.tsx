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
import {
  READING_CROWNS_STORAGE_KEY,
  READING_THEME_META,
} from './ReadingPlayer';

export interface ReadingLibraryBrowserProps {
  passages: readonly ReadingPassage[];
}

export function ReadingLibraryBrowser({ passages }: ReadingLibraryBrowserProps) {
  const { turkishHelp } = useStudentPreferences();
  const [levelFilter, setLevelFilter] = useState<'ALL' | CefrLevel>('ALL');
  const [themeFilter, setThemeFilter] = useState<'ALL' | ReadingTheme>('ALL');
  const [crownsByPassage, setCrownsByPassage] = useState<Record<string, number>>(
    {},
  );

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(READING_CROWNS_STORAGE_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        setCrownsByPassage(parsed as Record<string, number>);
      }
    } catch {
      // Ignore localStorage unavailability.
    }
  }, []);

  const filtered = useMemo(() => {
    return passages.filter((p) => {
      if (levelFilter !== 'ALL' && p.level !== levelFilter) return false;
      if (themeFilter !== 'ALL' && p.theme !== themeFilter) return false;
      return true;
    });
  }, [passages, levelFilter, themeFilter]);

  const completedCount = Object.values(crownsByPassage).filter((c) => c > 0).length;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Header Banner */}
      <section className="rounded-3xl border-2 border-sky-200 bg-gradient-to-br from-sky-50 via-purple-50 to-pink-50 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-black text-sky-900 uppercase">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              <span>24 Open Stories · A1 &amp; A2</span>
            </p>
            <h1 className="mt-2 text-3xl font-black text-purple-950">
              📖 Story Library
            </h1>
            {turkishHelp ? (
              <p className="mt-1 text-sm font-bold text-rose-800">
                İstediğin hikayeyi seç, cümle cümle dinle ve sarı kelimelere dokun!
              </p>
            ) : (
              <p className="mt-1 text-sm font-semibold text-purple-800">
                Pick any story to read aloud, tap yellow glossary words, and win crowns!
              </p>
            )}
          </div>

          <div className="rounded-2xl border-2 border-amber-200 bg-white px-4 py-3 text-center">
            <p className="text-xs font-extrabold text-amber-800">Stories Completed</p>
            <p className="text-2xl font-black text-purple-950">
              {completedCount} / {passages.length}
            </p>
          </div>
        </div>

        {/* Level Filter Tabs */}
        <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Filter stories by level">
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
            className={`min-h-10 cursor-pointer rounded-full border-2 px-3.5 text-xs font-extrabold transition ${
              themeFilter === 'ALL'
                ? 'border-sky-600 bg-sky-600 text-white'
                : 'border-sky-200 bg-white text-sky-950 hover:bg-sky-50'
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
                href={`/learn/reading/${passage.slug}`}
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
    </main>
  );
}
