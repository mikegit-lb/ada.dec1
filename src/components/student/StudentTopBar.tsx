'use client';

import Link from 'next/link';
import { BookMarked, Flame, Shield, Sparkles, Sprout, Star, Volume2 } from 'lucide-react';
import { useStudentPreferences } from './StudentPreferencesContext';
import { SyncStatusPill } from './SyncStatusPill';
import { courseHref, useCourse } from '@/components/courses/CourseContext';
import type { SpeechRate } from '@/lib/voice-assist';

export interface StudentTopBarProps {
  studentName?: string;
  stars?: number;
  streakDays?: number;
  streakFreezeAvailable?: boolean;
  isDemo?: boolean;
}

function formatRateLabel(rate: SpeechRate): string {
  if (rate === 1) {
    return '1×';
  }
  return `${rate}×`;
}

const PRIMARY_NAV = [
  { href: '/learn/grammar', label: 'Grammar' },
  { href: '/learn/vocab', label: 'Vocabulary' },
  { href: '/learn/reading', label: 'Stories' },
  { href: '/learn/speaking', label: 'Speaking' },
  { href: '/learn/shop', label: 'Shop' },
] as const;

export function StudentTopBar({
  studentName,
  stars = 0,
  streakDays = 0,
  streakFreezeAvailable = true,
  isDemo: isDemoProp,
}: StudentTopBarProps) {
  const { courseId, isDemo: courseIsDemo, studentId } = useCourse();
  const isDemo = isDemoProp ?? (studentId ? courseIsDemo : true);
  const { turkishHelp, toggleTurkishHelp, voice, toggleVoice, rate, cycleRate } =
    useStudentPreferences();

  return (
    <header className="sticky top-0 z-30 border-b border-light-outline-variant bg-light-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-page-margin-mobile py-gutter-sm md:px-page-margin md:py-gutter-md">
        {/* Brand + Primary Skill Nav Links */}
        <div className="flex shrink-0 items-center gap-gutter-md">
          <Link
            href={courseId === 'luna-a1-a2' ? '/' : `/courses/${encodeURIComponent(courseId)}`}
            className="flex shrink-0 items-center gap-gutter-sm rounded-md focus-visible:outline-2 focus-visible:outline-light-primary"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-light-primary text-light-on-primary md:h-10 md:w-10">
              <Sprout className="h-5 w-5 md:h-6 md:w-6" aria-hidden="true" />
            </span>
            <span className="font-headline text-title-md text-light-on-surface whitespace-nowrap md:text-title-lg">
              Luna&apos;s Adventure
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden shrink-0 items-center gap-gutter-md xl:flex"
          >
            {PRIMARY_NAV.map((item) => (
              <Link
                key={item.href}
                href={courseHref(item.href, courseId)}
                className="font-label text-label-lg text-light-on-surface-variant shrink-0 whitespace-nowrap transition-colors duration-120 hover:text-light-primary"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Gamification Counters, Resource Bank, Voice/Turkish Controls & Student Status */}
        <div className="flex flex-wrap items-center gap-gutter-xs sm:gap-gutter-sm">
          <Link href="/courses" className="rounded-full border border-indigo-200 px-3 py-2 text-sm font-semibold text-indigo-800">My courses</Link>
          {/* Resource Bank (15 Storybooks) — always visible in header */}
          <Link
            href={courseHref('/learn/books', courseId)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-light-primary/35 bg-tint-reading px-3 py-1.5 font-label text-label-sm text-on-tint whitespace-nowrap transition-colors duration-120 hover:border-light-primary hover:bg-light-secondary-container focus-visible:outline-2 focus-visible:outline-light-primary"
          >
            <BookMarked className="h-4 w-4 text-light-primary" aria-hidden="true" />
            <span>Resource Bank</span>
          </Link>

          {!isDemo && <SyncStatusPill studentName={studentName} />}

          {/* Stars Pill */}
          <div
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-light-secondary-container px-3 py-1.5 font-mono text-mono-sm text-light-on-secondary-container tabular-nums"
            aria-label={`${stars} stars`}
          >
            <Star
              className="h-4 w-4 fill-amber-400 text-amber-600"
              aria-hidden="true"
            />
            <span>{stars}</span>
          </div>

          {/* Streak Pill */}
          <div
            className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5 font-mono text-mono-sm text-light-on-surface tabular-nums"
            aria-label={`${streakDays} day streak`}
          >
            <Flame
              className="h-4 w-4 fill-orange-400 text-light-tertiary"
              aria-hidden="true"
            />
            <span>{streakDays}</span>
            {streakFreezeAvailable ? (
              <Shield
                className="h-3.5 w-3.5 text-light-primary"
                aria-label="Streak freeze shield ready"
              />
            ) : null}
          </div>

          {/* Turkish Helper Toggle */}
          <button
            type="button"
            onClick={toggleTurkishHelp}
            aria-pressed={turkishHelp}
            aria-label="Toggle Turkish Helper Yardım"
            className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 font-label text-label-sm whitespace-nowrap transition-colors duration-120 focus-visible:outline-2 focus-visible:outline-light-primary ${
              turkishHelp
                ? 'border-light-primary bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary'
            }`}
          >
            <span aria-hidden="true">🇹🇷</span>
            <span>Yardım</span>
          </button>

          {/* Voice Gender Toggle */}
          <button
            type="button"
            onClick={toggleVoice}
            aria-label={`Switch voice, currently ${voice === 'female' ? 'Girl' : 'Boy'}`}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface px-3 py-1.5 font-label text-label-sm text-light-on-surface whitespace-nowrap transition-colors duration-120 hover:border-light-primary focus-visible:outline-2 focus-visible:outline-light-primary"
          >
            <span aria-hidden="true">{voice === 'female' ? '👧' : '👦'}</span>
            <span>{voice === 'female' ? 'Girl' : 'Boy'}</span>
          </button>

          {/* Playback Speed Toggle */}
          <button
            type="button"
            onClick={cycleRate}
            aria-label={`Change playback speed, currently ${formatRateLabel(rate)}`}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1 rounded-full border border-light-outline-variant bg-light-surface px-3 py-1.5 font-mono text-mono-sm text-light-on-surface whitespace-nowrap transition-colors duration-120 hover:border-light-primary focus-visible:outline-2 focus-visible:outline-light-primary"
          >
            <Volume2 className="h-3.5 w-3.5 text-light-primary" aria-hidden="true" />
            <span>{formatRateLabel(rate)}</span>
          </button>

          {studentName && !isDemo ? (
            <span className="inline-flex min-h-10 items-center rounded-full bg-light-secondary-container px-3.5 py-1.5 font-label text-label-sm text-light-on-secondary-container whitespace-nowrap">
              {studentName}
            </span>
          ) : null}

          {isDemo ? (
            <Link
              href="/play-login"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-light-tertiary px-3.5 py-1.5 font-label text-label-sm text-light-on-tertiary whitespace-nowrap transition-colors duration-120 hover:bg-light-tertiary-container focus-visible:outline-2 focus-visible:outline-light-tertiary"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Demo Mode</span>
            </Link>
          ) : null}
        </div>
      </div>
    </header>
  );
}
