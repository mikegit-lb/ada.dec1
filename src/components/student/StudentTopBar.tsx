'use client';

import Link from 'next/link';
import { Flame, Shield, Sparkles, Star, Volume2 } from 'lucide-react';
import { useStudentPreferences } from './StudentPreferencesContext';
import { SyncStatusPill } from './SyncStatusPill';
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

export function StudentTopBar({
  studentName,
  stars = 0,
  streakDays = 0,
  streakFreezeAvailable = true,
  isDemo = true,
}: StudentTopBarProps) {
  const { turkishHelp, toggleTurkishHelp, voice, toggleVoice, rate, cycleRate } =
    useStudentPreferences();

  return (
    <header className="sticky top-0 z-30 border-b-2 border-purple-100 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        {/* Brand Home Link + Demo Badge */}
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-gradient-to-r from-purple-100 to-pink-100 px-3.5 py-2 text-base font-extrabold text-purple-950 transition hover:from-purple-200 hover:to-pink-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600"
          >
            <span aria-hidden="true" className="text-xl">
              🌙
            </span>
            <span>Luna&apos;s Adventure</span>
          </Link>

          {studentName && !isDemo ? (
            <span className="inline-flex min-h-10 items-center rounded-full bg-violet-100 px-3 text-sm font-bold text-violet-900">
              {studentName}
            </span>
          ) : null}

          {isDemo ? (
            <Link
              href="/play-login"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-amber-300 bg-amber-100 px-3.5 py-1.5 text-sm font-extrabold text-amber-950 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
            >
              <Sparkles className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <span>Demo Mode</span>
            </Link>
          ) : null}
        </div>

        {/* Gamification Counters & Voice/Turkish Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <SyncStatusPill />

          {/* Stars Pill */}
          <div
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-amber-200 bg-amber-50 px-3.5 py-1.5 text-sm font-extrabold text-amber-950"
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
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-rose-200 bg-rose-50 px-3.5 py-1.5 text-sm font-extrabold text-rose-950"
            aria-label={`${streakDays} day streak`}
          >
            <Flame
              className="h-4 w-4 fill-orange-400 text-rose-600"
              aria-hidden="true"
            />
            <span>{streakDays}</span>
            {streakFreezeAvailable ? (
              <Shield
                className="h-3.5 w-3.5 text-sky-700"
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
            className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 px-3.5 py-1.5 text-sm font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 ${
              turkishHelp
                ? 'border-rose-400 bg-rose-600 text-white shadow-sm hover:bg-rose-700'
                : 'border-purple-200 bg-purple-50 text-purple-900 hover:bg-purple-100'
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
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 border-violet-200 bg-violet-50 px-3.5 py-1.5 text-sm font-extrabold text-violet-950 transition hover:bg-violet-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600"
          >
            <span aria-hidden="true">{voice === 'female' ? '👧' : '👦'}</span>
            <span>{voice === 'female' ? 'Girl' : 'Boy'}</span>
          </button>

          {/* Playback Speed Toggle */}
          <button
            type="button"
            onClick={cycleRate}
            aria-label={`Change playback speed, currently ${formatRateLabel(rate)}`}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 border-sky-200 bg-sky-50 px-3.5 py-1.5 text-sm font-extrabold text-sky-950 transition hover:bg-sky-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            <Volume2 className="h-4 w-4 text-sky-700" aria-hidden="true" />
            <span>{formatRateLabel(rate)}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
