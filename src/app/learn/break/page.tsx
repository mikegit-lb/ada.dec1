'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Pause, Play, RotateCcw, Shuffle, Volume2 } from 'lucide-react';
import { BRAIN_BREAKS } from '@/content/gamification/catalog';
import { LunaMascot } from '@/components/luna/LunaMascot';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

export default function BrainBreakPage() {
  const { turkishHelp, speak } = useStudentPreferences();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState<number>(BRAIN_BREAKS[0]?.seconds ?? 20);
  const [isRunning, setIsRunning] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const spinTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const activity = BRAIN_BREAKS[selectedIndex] ?? BRAIN_BREAKS[0]!;
  const timerDone = secondsLeft === 0;

  useEffect(() => {
    if (!isRunning || secondsLeft <= 0) {
      return;
    }
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          setCompletedCount((c) => c + 1);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [isRunning, secondsLeft]);

  useEffect(() => {
    return () => {
      if (spinTimerRef.current) {
        clearInterval(spinTimerRef.current);
      }
    };
  }, []);

  const pickActivity = (index: number) => {
    if (spinTimerRef.current) {
      clearInterval(spinTimerRef.current);
      spinTimerRef.current = null;
    }
    setIsSpinning(false);
    setIsRunning(false);
    setSelectedIndex(index);
    setSecondsLeft(BRAIN_BREAKS[index]?.seconds ?? 20);
  };

  const handleSpin = () => {
    if (isSpinning) return;
    setIsRunning(false);
    setIsSpinning(true);

    let targetIndex = Math.floor(Math.random() * BRAIN_BREAKS.length);
    if (targetIndex === selectedIndex && BRAIN_BREAKS.length > 1) {
      targetIndex = (targetIndex + 1) % BRAIN_BREAKS.length;
    }

    let ticks = 0;
    const totalTicks = 12;
    spinTimerRef.current = setInterval(() => {
      ticks += 1;
      if (ticks >= totalTicks) {
        if (spinTimerRef.current) {
          clearInterval(spinTimerRef.current);
          spinTimerRef.current = null;
        }
        setSelectedIndex(targetIndex);
        setSecondsLeft(BRAIN_BREAKS[targetIndex]?.seconds ?? 20);
        setIsSpinning(false);
      } else {
        setSelectedIndex((prev) => (prev + 1) % BRAIN_BREAKS.length);
      }
    }, 85);
  };

  const progressPercent = Math.round(
    ((activity.seconds - secondsLeft) / Math.max(1, activity.seconds)) * 100,
  );

  return (
    <div className="min-h-screen">
      <StudentTopBar isDemo={true} stars={completedCount * 5} streakDays={0} />

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-full border border-light-outline-variant bg-light-surface px-3.5 font-label text-label-sm text-light-on-surface hover:border-light-primary"
          >
            ← Back to Home
          </Link>
          <h1 className="mt-2 font-headline text-headline-md text-light-on-surface sm:text-headline-lg">
            🧘 Brain Break Spinner
          </h1>
          <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
            Stretch, wiggle, and refresh your brain with 24 quick 15–30 second breaks!
          </p>
          {turkishHelp ? (
            <p className="text-sm font-semibold text-rose-700">
              Çarkı çevir, 15-30 saniyelik minik bir mola ver ve enerji topla!
            </p>
          ) : null}
        </div>

        {/* Main Spinner & Countdown Card */}
        <section className="rounded-3xl border-2 border-teal-200 bg-white p-6 shadow-md sm:p-8">
          <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-teal-100 px-3.5 py-1 text-xs font-extrabold text-teal-900">
                <span>Break #{selectedIndex + 1} of {BRAIN_BREAKS.length}</span>
                <span>·</span>
                <span>{activity.seconds}s</span>
              </div>

              <div className="mt-4 flex items-center gap-4">
                <span
                  className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-teal-100 to-sky-100 text-5xl shadow-inner transition-transform ${
                    isSpinning ? 'scale-110 rotate-6' : ''
                  }`}
                  aria-hidden="true"
                >
                  {activity.emoji}
                </span>
                <div>
                  <h2 className="text-2xl font-black text-purple-950 sm:text-3xl">
                    {activity.textEn}
                  </h2>
                  <p className="mt-1.5 text-base font-bold text-rose-700">
                    🇹🇷 {activity.textTr}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleSpin}
                  disabled={isSpinning}
                  className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-3 text-base font-extrabold text-white shadow-md transition hover:from-purple-700 hover:to-pink-700 disabled:opacity-70"
                >
                  <Shuffle className="h-5 w-5" aria-hidden="true" />
                  <span>{isSpinning ? 'Spinning...' : 'Spin for a Brain Break!'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => void speak(activity.textEn)}
                  className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full border-2 border-sky-200 bg-sky-50 px-5 py-3 text-sm font-extrabold text-sky-950 transition hover:bg-sky-100"
                >
                  <Volume2 className="h-4 w-4 text-sky-700" aria-hidden="true" />
                  <span>Listen</span>
                </button>
              </div>
            </div>

            {/* Visual Countdown Ring & Controls */}
            <div className="flex flex-col items-center rounded-3xl border-2 border-purple-100 bg-purple-50/50 p-5">
              <LunaMascot
                mood={timerDone ? 'celebrating' : isRunning ? 'cheering' : 'happy'}
                size={84}
              />
              <div
                className="mt-2 text-4xl font-black text-purple-950 tabular-nums"
                aria-live="polite"
              >
                {secondsLeft}s
              </div>

              <div className="mt-2 h-2.5 w-40 overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-500 transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {timerDone ? (
                <p className="mt-2 text-xs font-extrabold text-emerald-700">
                  Great stretch! Ready to learn! ✨
                </p>
              ) : null}

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (secondsLeft === 0) {
                      setSecondsLeft(activity.seconds);
                    }
                    setIsRunning((prev) => !prev);
                  }}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-teal-600 px-4 py-2 text-sm font-extrabold text-white transition hover:bg-teal-700"
                >
                  {isRunning ? (
                    <>
                      <Pause className="h-4 w-4" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      <span>{timerDone ? 'Again' : 'Start Timer'}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  aria-label="Reset timer"
                  onClick={() => {
                    setIsRunning(false);
                    setSecondsLeft(activity.seconds);
                  }}
                  className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border-2 border-purple-200 bg-white text-purple-800 hover:bg-purple-50"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Browse All 24 Brain Breaks */}
        <section className="mt-8">
          <h2 className="mb-3 text-xl font-black text-purple-950">
            All 24 Quick Breaks
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {BRAIN_BREAKS.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => pickActivity(idx)}
                  className={`flex min-h-24 cursor-pointer items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition ${
                    isSelected
                      ? 'border-teal-500 bg-teal-50 shadow-sm'
                      : 'border-purple-100 bg-white hover:border-teal-300'
                  }`}
                >
                  <span className="text-2xl" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-purple-950">
                      {item.textEn}
                    </p>
                    {turkishHelp ? (
                      <p className="mt-0.5 text-xs font-semibold text-rose-700">
                        {item.textTr}
                      </p>
                    ) : null}
                    <span className="mt-1 inline-block rounded-full bg-purple-100 px-2 py-0.5 text-[11px] font-bold text-purple-800">
                      {item.seconds}s
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
