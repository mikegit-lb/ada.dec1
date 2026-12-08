'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Gift,
  Mail,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { LunaMascot, type LunaMood } from '@/components/luna/LunaMascot';
import type { DailyQuestTask } from '@/lib/gamification';
import { MailboxModal, type MailboxCheerNote } from './MailboxModal';
import { useStudentPreferences } from './StudentPreferencesContext';
import { StudentTopBar } from './StudentTopBar';

export interface RewardMilestonePreview {
  id: string;
  title: string;
  targetStars: number;
  claimedAt?: string | null;
}

export interface HomeHubProps {
  studentName?: string;
  isDemo?: boolean;
  stars?: number;
  totalStarsEarned?: number;
  streakDays?: number;
  unreadCheerCount?: number;
  todayTasks?: readonly DailyQuestTask[];
  rewardMilestones?: readonly RewardMilestonePreview[];
  mailboxNotes?: readonly MailboxCheerNote[];
  onMailboxRead?: (readIds: string[]) => void;
}

interface DestinationTile {
  href: string;
  emoji: string;
  titleEn: string;
  titleTr: string;
  subtitleEn: string;
  badge: string;
  cardClass: string;
  badgeClass: string;
}

const STUDENT_DESTINATIONS: readonly DestinationTile[] = [
  {
    href: '/learn/grammar',
    emoji: '🗺️',
    titleEn: 'Grammar Map',
    titleTr: 'Dilbilgisi Haritası',
    subtitleEn: '40 A1–A2 quests across 7 magical worlds',
    badge: '40 Units',
    cardClass: 'border-violet-200 bg-violet-50/90 hover:border-violet-400',
    badgeClass: 'bg-violet-200 text-violet-950',
  },
  {
    href: '/learn/vocab',
    emoji: '🌸',
    titleEn: '500 Words',
    titleTr: '500 Kelime Bahçesi',
    subtitleEn: 'Grow your word garden with fun memory games',
    badge: '25 Sets',
    cardClass: 'border-emerald-200 bg-emerald-50/90 hover:border-emerald-400',
    badgeClass: 'bg-emerald-200 text-emerald-950',
  },
  {
    href: '/learn/reading',
    emoji: '📖',
    titleEn: 'Story Library',
    titleTr: 'Hikaye Kütüphanesi',
    subtitleEn: '24 read-aloud stories with tap-to-help words',
    badge: '24 Stories',
    cardClass: 'border-sky-200 bg-sky-50/90 hover:border-sky-400',
    badgeClass: 'bg-sky-200 text-sky-950',
  },
  {
    href: '/learn/speaking',
    emoji: '🎤',
    titleEn: 'Speaking Studio',
    titleTr: 'Konuşma Stüdyosu',
    subtitleEn: 'Climb 20 speaking ladders and record your voice',
    badge: '20 Ladders',
    cardClass: 'border-pink-200 bg-pink-50/90 hover:border-pink-400',
    badgeClass: 'bg-pink-200 text-pink-950',
  },
  {
    href: '/learn/games',
    emoji: '🎮',
    titleEn: 'Game Arcade',
    titleTr: 'Oyun Salonu',
    subtitleEn: 'Play word scrambles, sprints & memory matches',
    badge: 'Mini-Games',
    cardClass: 'border-amber-200 bg-amber-50/90 hover:border-amber-400',
    badgeClass: 'bg-amber-200 text-amber-950',
  },
  {
    href: '/learn/shop',
    emoji: '🛋️',
    titleEn: "Prize Shop & Luna's Room",
    titleTr: 'Ödül Dükkanı ve Luna’nın Odası',
    subtitleEn: 'Spend your stars on cozy furniture & outfits',
    badge: 'Cozy Shop',
    cardClass: 'border-fuchsia-200 bg-fuchsia-50/90 hover:border-fuchsia-400',
    badgeClass: 'bg-fuchsia-200 text-fuchsia-950',
  },
  {
    href: '/learn/stickers',
    emoji: '🌟',
    titleEn: 'Sticker Album',
    titleTr: 'Çıkartma Albümü',
    subtitleEn: 'Collect 60 sparkly charms and badges',
    badge: '60 Charms',
    cardClass: 'border-yellow-200 bg-yellow-50/90 hover:border-yellow-400',
    badgeClass: 'bg-yellow-200 text-yellow-950',
  },
  {
    href: '/learn/break',
    emoji: '🧘',
    titleEn: 'Brain Break',
    titleTr: 'Beyin Molası',
    subtitleEn: 'Spin for a quick 20-second stretch or giggle',
    badge: '24 Breaks',
    cardClass: 'border-teal-200 bg-teal-50/90 hover:border-teal-400',
    badgeClass: 'bg-teal-200 text-teal-950',
  },
];

const DEFAULT_DAILY_QUESTS: readonly DailyQuestTask[] = [
  {
    slot: 1,
    source: 'next_lesson',
    topicType: 'grammar',
    topicId: 'explore-grammar',
    titleEn: 'Explore 1 Grammar Quest in World 1',
    titleTr: '1. Dünyada 1 Dilbilgisi görevi tamamla',
    subtitleEn: 'Learn a fun rule and earn shiny crowns',
    subtitleTr: 'Eğlenceli bir kural öğren ve taç kazan',
    emoji: '📘',
    href: '/learn/grammar',
    rewardStars: 15,
  },
  {
    slot: 2,
    source: 'next_lesson',
    topicType: 'vocab',
    topicId: 'explore-vocab',
    titleEn: 'Water 5 words in your 500-Word Garden',
    titleTr: '500 Kelime Bahçesinde 5 kelime sula',
    subtitleEn: 'Play the 5-step memory challenge',
    subtitleTr: '5 adımlı hafıza oyununu oyna',
    emoji: '🌱',
    href: '/learn/vocab',
    rewardStars: 10,
  },
  {
    slot: 3,
    source: 'next_lesson',
    topicType: 'speaking',
    topicId: 'explore-speaking',
    titleEn: 'Say 1 cheerful sentence in Speaking Studio',
    titleTr: 'Konuşma Stüdyosunda 1 cümle kaydet',
    subtitleEn: 'Listen to Luna and record your voice',
    subtitleTr: 'Luna’yı dinle ve sesini kaydet',
    emoji: '🎤',
    href: '/learn/speaking',
    rewardStars: 15,
  },
];

export function HomeHub({
  studentName,
  isDemo = true,
  stars = 0,
  totalStarsEarned,
  unreadCheerCount = 0,
  todayTasks,
  rewardMilestones = [],
  mailboxNotes,
  onMailboxRead,
}: HomeHubProps) {
  const { turkishHelp, speak } = useStudentPreferences();
  const [lunaMood, setLunaMood] = useState<LunaMood>('happy');
  const [mailboxOpen, setMailboxOpen] = useState(false);
  const [localUnreadCount, setLocalUnreadCount] = useState(unreadCheerCount);

  useEffect(() => {
    setLocalUnreadCount(unreadCheerCount);
  }, [unreadCheerCount]);

  const displayName = studentName?.trim() || 'Explorer';
  const activeTasks =
    todayTasks && todayTasks.length > 0 ? todayTasks : DEFAULT_DAILY_QUESTS;
  const activeMilestone = rewardMilestones.find((m) => !m.claimedAt) ?? null;
  const milestoneStars = totalStarsEarned ?? stars;

  const handleHearLuna = async () => {
    setLunaMood('cheering');
    await speak("Hello! I'm Luna. Let's learn English together!");
    setTimeout(() => {
      setLunaMood('happy');
    }, 1800);
  };

  const handleNotesMarkedSeen = (ids: string[]) => {
    setLocalUnreadCount((prev) => Math.max(0, prev - ids.length));
    onMailboxRead?.(ids);
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Luna Hero Greeting */}
      <section className="relative overflow-hidden rounded-3xl border-2 border-purple-200 bg-gradient-to-br from-purple-100 via-pink-50 to-amber-50 p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
            <button
              type="button"
              onClick={handleHearLuna}
              aria-label="Tap Luna to hear a friendly greeting"
              className="group cursor-pointer rounded-full p-1 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600"
            >
              <LunaMascot mood={lunaMood} size={112} />
            </button>

            <div className="max-w-xl">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-extrabold tracking-wide text-purple-800 uppercase">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                <span>A1 → A2 English World</span>
              </p>

              <h1 className="mt-2 text-3xl font-black tracking-tight text-purple-950 sm:text-4xl">
                Hi, {displayName}! Ready to explore?
              </h1>

              <p className="mt-2 text-base font-semibold text-purple-900">
                Pick any quest below and collect shiny stars with Luna!
              </p>

              {turkishHelp ? (
                <p className="mt-1 text-sm font-bold text-rose-800">
                  Merhaba {displayName}! Luna ile İngilizce macerasına hazır mısın?
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                <button
                  type="button"
                  onClick={handleHearLuna}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl bg-purple-700 px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-purple-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700"
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                  <span>Hear Luna</span>
                </button>

                {isDemo ? (
                  <Link
                    href="/play-login"
                    className="inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-purple-300 bg-white px-4 py-2.5 text-sm font-extrabold text-purple-950 transition hover:bg-purple-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600"
                  >
                    <span>🔑 Enter Student Code</span>
                  </Link>
                ) : null}
              </div>
            </div>
          </div>

          {localUnreadCount > 0 ? (
            <button
              type="button"
              onClick={() => setMailboxOpen(true)}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border-2 border-pink-400 bg-gradient-to-r from-pink-100 to-amber-100 px-4 py-3 text-sm font-extrabold text-pink-950 shadow-md ring-2 ring-pink-300/60 transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pink-600"
            >
              <Mail className="h-5 w-5 text-pink-600" aria-hidden="true" />
              <span>
                💌 {localUnreadCount} New {localUnreadCount === 1 ? 'Note' : 'Notes'}!
              </span>
            </button>
          ) : null}
        </div>
      </section>

      {/* Active Real-Life Reward Milestone Progress Bar */}
      {activeMilestone ? (
        <section
          aria-label="Reward milestone progress"
          className="rounded-3xl border-2 border-fuchsia-200 bg-gradient-to-r from-fuchsia-50 via-pink-50 to-amber-50 p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-xl shadow-xs">
                <Gift className="h-5 w-5 text-fuchsia-600" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-extrabold tracking-wide text-fuchsia-700 uppercase">
                  {turkishHelp ? 'Özel Ödül Hedefin' : 'Your Special Goal'}
                </p>
                <p className="text-base font-black text-purple-950">
                  {activeMilestone.title}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-white px-3.5 py-1.5 text-sm font-black text-amber-900 shadow-xs">
              ⭐ {Math.min(milestoneStars, activeMilestone.targetStars)} /{' '}
              {activeMilestone.targetStars}
            </span>
          </div>
          <div className="mt-3 h-3.5 w-full overflow-hidden rounded-full bg-white/90">
            <div
              className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-amber-400 transition-all"
              style={{
                width: `${Math.min(
                  100,
                  Math.round(
                    (milestoneStars / Math.max(1, activeMilestone.targetStars)) * 100,
                  ),
                )}%`,
              }}
            />
          </div>
        </section>
      ) : null}

      {/* Today's Adventure Daily Quest Card */}
      <section
        aria-labelledby="todays-adventure-heading"
        className="rounded-3xl border-2 border-amber-200 bg-white p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="todays-adventure-heading"
              className="flex items-center gap-2 text-2xl font-black text-purple-950"
            >
              <span aria-hidden="true">🧭</span>
              <span>Today&apos;s Adventure</span>
            </h2>
            {turkishHelp ? (
              <p className="mt-0.5 text-sm font-bold text-rose-800">
                Günün Macerası: 3 mini görevi bitir, Gizemli Sandığı aç!
              </p>
            ) : (
              <p className="mt-0.5 text-sm font-semibold text-purple-800">
                Finish 3 quick quests to open your Mystery Bonus Chest!
              </p>
            )}
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-amber-100 px-4 py-1.5 text-sm font-extrabold text-amber-950">
            <span aria-hidden="true">🎁</span>
            <span>Mystery Chest +25 ⭐</span>
          </span>
        </div>

        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {activeTasks.map((task) => (
            <li key={`${task.slot}-${task.topicType}-${task.topicId}`}>
              <Link
                href={task.href}
                className="group flex min-h-20 items-start justify-between gap-3 rounded-2xl border-2 border-purple-100 bg-purple-50/50 p-4 transition hover:border-purple-300 hover:bg-purple-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-700 text-xs font-black text-white">
                    {task.slot}
                  </span>
                  <div>
                    <p className="text-sm font-extrabold text-purple-950">
                      {task.titleEn}
                    </p>
                    {turkishHelp ? (
                      <p className="mt-0.5 text-xs font-bold text-rose-800">
                        {task.titleTr}
                      </p>
                    ) : null}
                    <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-extrabold text-amber-800">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>+{task.rewardStars} Stars</span>
                    </p>
                  </div>
                </div>
                <ArrowRight
                  className="mt-1 h-4 w-4 shrink-0 text-purple-600 transition group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* All 8 Student Destination Tiles + Certificates Link */}
      <section aria-labelledby="adventure-worlds-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="adventure-worlds-heading"
              className="text-2xl font-black text-purple-950"
            >
              Choose Your Adventure
            </h2>
            {turkishHelp ? (
              <p className="text-sm font-bold text-rose-800">
                İstediğin durağı seç ve hemen oynamaya başla!
              </p>
            ) : null}
          </div>

          <Link
            href="/learn/certificates"
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 to-yellow-100 px-4 py-2 text-sm font-extrabold text-amber-950 shadow-xs transition hover:border-amber-400 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
          >
            <Award className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <span>
              🏆 A1 &amp; A2 Certificates
              {turkishHelp ? ' · Sertifikalarım' : ''}
            </span>
          </Link>
        </div>

        <nav aria-label="Student learning destinations">
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STUDENT_DESTINATIONS.map((dest) => (
              <li key={dest.href}>
                <Link
                  href={dest.href}
                  className={`group flex h-full min-h-40 flex-col justify-between rounded-3xl border-2 p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 ${dest.cardClass}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl shadow-xs"
                        aria-hidden="true"
                      >
                        {dest.emoji}
                      </span>
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-extrabold ${dest.badgeClass}`}
                      >
                        {dest.badge}
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-black text-purple-950">
                      {dest.titleEn}
                    </h3>

                    {turkishHelp ? (
                      <p className="mt-0.5 text-xs font-extrabold text-rose-800">
                        {dest.titleTr}
                      </p>
                    ) : null}

                    <p className="mt-2 text-sm font-semibold text-purple-900/90">
                      {dest.subtitleEn}
                    </p>
                  </div>

                  <div className="mt-4 inline-flex items-center gap-1.5 text-sm font-extrabold text-purple-900">
                    <span>Let&apos;s go</span>
                    <ArrowRight
                      className="h-4 w-4 transition group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </section>

      <MailboxModal
        isOpen={mailboxOpen}
        onClose={() => setMailboxOpen(false)}
        notes={mailboxNotes}
        onNotesMarkedSeen={handleNotesMarkedSeen}
      />
    </main>
  );
}

interface TodayApiPayload {
  ok?: boolean;
  tasks?: DailyQuestTask[];
  streak?: {
    streakDays: number;
    streakFreezeAvailable: boolean;
  };
  unreadMailboxCount?: number;
  rewardMilestones?: RewardMilestonePreview[];
  starsBalance?: number;
  totalStarsEarned?: number;
}

export function StudentHomeShell() {
  const [isDemo, setIsDemo] = useState(true);
  const [stars, setStars] = useState(0);
  const [totalStarsEarned, setTotalStarsEarned] = useState(0);
  const [streakDays, setStreakDays] = useState(0);
  const [streakFreezeAvailable, setStreakFreezeAvailable] = useState(true);
  const [unreadCheerCount, setUnreadCheerCount] = useState(0);
  const [todayTasks, setTodayTasks] = useState<DailyQuestTask[] | undefined>(
    undefined,
  );
  const [rewardMilestones, setRewardMilestones] = useState<
    RewardMilestonePreview[]
  >([]);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/student/today')
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as TodayApiPayload;
      })
      .then((data) => {
        if (cancelled || !data) return;
        setIsDemo(false);
        if (typeof data.starsBalance === 'number') setStars(data.starsBalance);
        if (typeof data.totalStarsEarned === 'number') {
          setTotalStarsEarned(data.totalStarsEarned);
        }
        if (data.streak) {
          setStreakDays(data.streak.streakDays);
          setStreakFreezeAvailable(data.streak.streakFreezeAvailable);
        }
        if (typeof data.unreadMailboxCount === 'number') {
          setUnreadCheerCount(data.unreadMailboxCount);
        }
        if (Array.isArray(data.tasks) && data.tasks.length > 0) {
          setTodayTasks(data.tasks);
        }
        if (Array.isArray(data.rewardMilestones)) {
          setRewardMilestones(data.rewardMilestones);
        }
      })
      .catch(() => {
        // Stay gracefully in Demo Mode when offline or unauthenticated
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffaf5] via-[#fdf4ff] to-[#fffbeb]">
      <StudentTopBar
        stars={stars}
        streakDays={streakDays}
        streakFreezeAvailable={streakFreezeAvailable}
        isDemo={isDemo}
      />
      <HomeHub
        isDemo={isDemo}
        stars={stars}
        totalStarsEarned={totalStarsEarned}
        streakDays={streakDays}
        unreadCheerCount={unreadCheerCount}
        todayTasks={todayTasks}
        rewardMilestones={rewardMilestones}
      />
    </div>
  );
}
