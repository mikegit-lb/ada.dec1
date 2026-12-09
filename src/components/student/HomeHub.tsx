'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  FilterX,
  Gamepad2,
  Gift,
  Layers,
  Mail,
  Mic,
  Play,
  Search,
  Sparkles,
  Trophy,
  Volume2,
} from 'lucide-react';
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

type SkillCategory =
  | 'Grammar'
  | 'Vocabulary'
  | 'Reading'
  | 'Speaking'
  | 'Games'
  | 'Rewards';

interface SkillTile {
  skill: SkillCategory;
  titleTr: string;
  subtitle: string;
  tintClass: string;
  href: string;
  badge: string;
}

interface DestinationCard {
  id: string;
  href: string;
  skill: SkillCategory;
  level: 'A1' | 'A2' | 'A1–A2';
  durationLabel: string;
  emoji: string;
  titleEn: string;
  titleTr: string;
  subtitleEn: string;
  tintClass: string;
  imageSrc?: string;
  imageAlt?: string;
  ctaLabel: string;
}

const SKILL_TILES: readonly SkillTile[] = [
  {
    skill: 'Grammar',
    titleTr: 'Dilbilgisi',
    subtitle: '40 A1–A2 quests & Turkish trap tips',
    tintClass: 'bg-tint-grammar',
    href: '/learn/grammar',
    badge: '40 Units',
  },
  {
    skill: 'Vocabulary',
    titleTr: '500 Kelime',
    subtitle: '25 daily-life sets & smart SRS garden',
    tintClass: 'bg-tint-vocabulary',
    href: '/learn/vocab',
    badge: '500 Words',
  },
  {
    skill: 'Reading',
    titleTr: 'Okuma',
    subtitle: '24 read-aloud stories & tap glossary',
    tintClass: 'bg-tint-reading',
    href: '/learn/reading',
    badge: '24 Stories',
  },
  {
    skill: 'Speaking',
    titleTr: 'Konuşma',
    subtitle: '20 ladders with voice assist & recorder',
    tintClass: 'bg-tint-speaking',
    href: '/learn/speaking',
    badge: '100 Prompts',
  },
  {
    skill: 'Games',
    titleTr: 'Oyunlar',
    subtitle: 'Word scrambles, sprints & brain breaks',
    tintClass: 'bg-tint-listening',
    href: '/learn/games',
    badge: 'Arcade',
  },
  {
    skill: 'Rewards',
    titleTr: 'Ödüller',
    subtitle: "Luna's Cozy Room, 60 stickers & prizes",
    tintClass: 'bg-tint-writing',
    href: '/learn/shop',
    badge: 'Shop & Room',
  },
];

const FEATURED_DESTINATIONS: readonly DestinationCard[] = [
  {
    id: 'dest-grammar',
    href: '/learn/grammar',
    skill: 'Grammar',
    level: 'A1–A2',
    durationLabel: '40 UNITS · 7 WORLDS',
    emoji: '🗺️',
    titleEn: 'Grammar Map',
    titleTr: 'Dilbilgisi Haritası',
    subtitleEn: 'Master every A1 to A2 grammar topic with visual rules, Turkish trap guides, and boss challenges.',
    tintClass: 'bg-tint-grammar',
    imageSrc: '/images/lesson-classroom.jpg',
    imageAlt: 'Colorful classroom desk with alphabet blocks and notebooks',
    ctaLabel: 'Open Grammar Map',
  },
  {
    id: 'dest-vocab',
    href: '/learn/vocab',
    skill: 'Vocabulary',
    level: 'A1–A2',
    durationLabel: '25 SETS · 500 WORDS',
    emoji: '🌸',
    titleEn: '500 Words Garden',
    titleTr: '500 Kelime Bahçesi',
    subtitleEn: 'Grow 500 real-life words through a fun 5-stage repetitive game and smart spaced review.',
    tintClass: 'bg-tint-vocabulary',
    imageSrc: '/images/lesson-animals.jpg',
    imageAlt: 'Friendly illustrated animals and nature vocabulary scene',
    ctaLabel: 'Open 500 Words',
  },
  {
    id: 'dest-books',
    href: '/learn/books',
    skill: 'Reading',
    level: 'A1–A2',
    durationLabel: '15 STORYBOOKS · AUDIO',
    emoji: '📚',
    titleEn: 'Storybook Resource Bank',
    titleTr: '15 Hikaye Kitabı Bankası',
    subtitleEn: 'Flip through 15 illustrated multi-page A1–A2 storybooks starring Köpük, with read-aloud audio and Turkish word help.',
    tintClass: 'bg-tint-reading',
    imageSrc: '/images/kopuk-poodle.jpg',
    imageAlt: 'Köpük the curly brown poodle mascot from the Storybook Resource Bank',
    ctaLabel: 'Open Resource Bank',
  },
  {
    id: 'dest-reading',
    href: '/learn/reading',
    skill: 'Reading',
    level: 'A1–A2',
    durationLabel: '24 STORIES · AUDIO',
    emoji: '📖',
    titleEn: 'Story Library',
    titleTr: 'Hikaye Kütüphanesi',
    subtitleEn: 'Read and listen to 24 fun A1–A2 stories with tap-to-translate Turkish words and quizzes.',
    tintClass: 'bg-tint-reading',
    imageSrc: '/images/lesson-sports.jpg',
    imageAlt: 'Bright storybook adventure scene with sports gear and medals',
    ctaLabel: 'Read Stories',
  },
  {
    id: 'dest-speaking',
    href: '/learn/speaking',
    skill: 'Speaking',
    level: 'A1–A2',
    durationLabel: '20 LADDERS · 100 PROMPTS',
    emoji: '🎤',
    titleEn: 'Speaking Studio',
    titleTr: 'Konuşma Stüdyosu',
    subtitleEn: 'Climb step-by-step speaking ladders from Do you like…? to storytelling, and record your voice.',
    tintClass: 'bg-tint-speaking',
    ctaLabel: 'Start Speaking',
  },
  {
    id: 'dest-games',
    href: '/learn/games',
    skill: 'Games',
    level: 'A1–A2',
    durationLabel: '6 ARCADE MODES',
    emoji: '🎮',
    titleEn: 'Game Arcade',
    titleTr: 'Oyun Salonu',
    subtitleEn: 'Play word scrambles, sentence sprints, balloon sorting, spelling bee, and memory match.',
    tintClass: 'bg-tint-listening',
    ctaLabel: 'Play Games',
  },
  {
    id: 'dest-shop',
    href: '/learn/shop',
    skill: 'Rewards',
    level: 'A1–A2',
    durationLabel: '30 PRIZES · COZY ROOM',
    emoji: '🛋️',
    titleEn: "Prize Shop & Luna's Room",
    titleTr: 'Ödül Dükkanı ve Luna’nın Odası',
    subtitleEn: 'Spend earned stars on outfits, hats, cozy room furniture, pets, and sparkling themes.',
    tintClass: 'bg-tint-writing',
    ctaLabel: 'Visit Prize Shop',
  },
  {
    id: 'dest-stickers',
    href: '/learn/stickers',
    skill: 'Rewards',
    level: 'A1–A2',
    durationLabel: '60 COLLECTIBLES',
    emoji: '🌟',
    titleEn: 'Sticker Album',
    titleTr: 'Çıkartma Albümü',
    subtitleEn: 'Unlock 60 shiny stickers and badges as you finish worlds, streaks, and speaking ladders.',
    tintClass: 'bg-tint-vocabulary',
    ctaLabel: 'View Stickers',
  },
  {
    id: 'dest-break',
    href: '/learn/break',
    skill: 'Games',
    level: 'A1–A2',
    durationLabel: '24 QUICK BREAKS',
    emoji: '🧘',
    titleEn: 'Brain Break Spinner',
    titleTr: 'Beyin Molası',
    subtitleEn: 'Spin the wheel for a cheerful 20-second stretch, dance, or breath between lessons.',
    tintClass: 'bg-tint-listening',
    ctaLabel: 'Take a Break',
  },
  {
    id: 'dest-present-simple',
    href: '/learn/grammar/present-simple-affirmative',
    skill: 'Grammar',
    level: 'A1',
    durationLabel: 'QUICK QUEST · A1',
    emoji: '✨',
    titleEn: 'Present Simple Lab',
    titleTr: 'Geniş Zaman Laboratuvarı',
    subtitleEn: 'Jump straight into daily routines with interactive rule cards and self-checking games.',
    tintClass: 'bg-tint-grammar',
    ctaLabel: 'Try Quest',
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
    subtitleEn: 'Listen to Köpük and record your voice',
    subtitleTr: 'Köpük’ü dinle ve sesini kaydet',
    emoji: '🎤',
    href: '/learn/speaking',
    rewardStars: 15,
  },
];

function SkillCategoryIcon({
  skill,
  className,
}: {
  skill: SkillCategory;
  className?: string;
}) {
  switch (skill) {
    case 'Grammar':
      return <Layers className={className} aria-hidden="true" />;
    case 'Vocabulary':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'Reading':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'Speaking':
      return <Mic className={className} aria-hidden="true" />;
    case 'Games':
      return <Gamepad2 className={className} aria-hidden="true" />;
    case 'Rewards':
      return <Trophy className={className} aria-hidden="true" />;
  }
}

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
  const [kopukCheering, setKopukCheering] = useState(false);
  const [mailboxOpen, setMailboxOpen] = useState(false);
  const [localUnreadCount, setLocalUnreadCount] = useState(unreadCheerCount);
  const [activeSkill, setActiveSkill] = useState<'All' | SkillCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    setLocalUnreadCount(unreadCheerCount);
  }, [unreadCheerCount]);

  const displayName = studentName?.trim() || 'Explorer';
  const activeTasks =
    todayTasks && todayTasks.length > 0 ? todayTasks : DEFAULT_DAILY_QUESTS;
  const activeMilestone = rewardMilestones.find((m) => !m.claimedAt) ?? null;
  const milestoneStars = totalStarsEarned ?? stars;

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FEATURED_DESTINATIONS.filter((card) => {
      const matchSkill = activeSkill === 'All' || card.skill === activeSkill;
      const matchSearch =
        !q ||
        card.titleEn.toLowerCase().includes(q) ||
        card.titleTr.toLowerCase().includes(q) ||
        card.subtitleEn.toLowerCase().includes(q) ||
        card.skill.toLowerCase().includes(q);
      return matchSkill && matchSearch;
    });
  }, [activeSkill, searchQuery]);

  const handleHearKopuk = async () => {
    setKopukCheering(true);
    await speak("Hello! I'm Köpük! Let's learn English together!");
    setTimeout(() => {
      setKopukCheering(false);
    }, 1800);
  };

  const handleHeroSkillPick = (skill: SkillCategory) => {
    setActiveSkill((prev) => (prev === skill ? 'All' : skill));
    const el = document.getElementById('adventures');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleNotesMarkedSeen = (ids: string[]) => {
    setLocalUnreadCount((prev) => Math.max(0, prev - ids.length));
    onMailboxRead?.(ids);
  };

  return (
    <main className="flex-1">
      {/* Compact Hero Banner (Stitch + Google AI Studio 12-Col Layout) */}
      <section className="mx-auto max-w-7xl px-page-margin-mobile pt-gutter-md pb-gutter-lg md:px-page-margin md:pt-gutter-xl">
        <div className="grid grid-cols-1 items-center gap-gutter-md rounded-xl border border-light-outline-variant bg-light-surface p-gutter-md md:gap-gutter-xl md:p-gutter-xl lg:grid-cols-12">
          <div className="flex flex-col gap-gutter-md lg:col-span-7">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <div className="inline-flex items-center gap-gutter-sm self-start rounded-full bg-light-secondary-container px-gutter-md py-gutter-xs text-light-on-secondary-container">
                <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-mono text-mono-sm">
                  AGES 9–10 · A1 → A2 SKILL ADVENTURES
                </span>
              </div>

              {localUnreadCount > 0 ? (
                <button
                  type="button"
                  onClick={() => setMailboxOpen(true)}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-light-tertiary px-gutter-md py-gutter-xs font-label text-label-sm text-light-on-tertiary shadow-sm transition-colors duration-120 hover:bg-light-tertiary-container"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>
                    💌 {localUnreadCount} New{' '}
                    {localUnreadCount === 1 ? 'Note' : 'Notes'}!
                  </span>
                </button>
              ) : null}
            </div>

            <h1 className="font-headline text-display-lg-mobile text-balance text-light-on-surface md:text-display-lg">
              Hi, {displayName}! Build Your English Skills, One Adventure at a
              Time
            </h1>

            <p className="font-body text-body-md text-pretty text-light-on-surface-variant max-w-prose md:text-body-lg">
              Practice 40 A1–A2 Grammar quests, 500 everyday words, 15
              illustrated storybooks, 24 read-aloud stories, and 20 speaking
              ladders with friendly voice assist and rewards.
            </p>

            {turkishHelp ? (
              <p className="font-label text-label-lg text-light-primary">
                Merhaba {displayName}! Köpük ile A1–A2 İngilizce macerasına
                hazır mısın?
              </p>
            ) : null}

            {/* Quick Skill Pills */}
            <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
              <span className="mr-gutter-xs font-label text-label-sm text-light-on-surface-variant">
                Pick a skill:
              </span>
              {SKILL_TILES.map((item) => {
                const isActive = activeSkill === item.skill;
                return (
                  <button
                    key={item.skill}
                    type="button"
                    onClick={() => handleHeroSkillPick(item.skill)}
                    className={`shrink-0 cursor-pointer rounded-full px-gutter-md py-gutter-xs font-label text-label-sm whitespace-nowrap transition-colors duration-120 ${
                      isActive
                        ? 'bg-light-primary text-light-on-primary'
                        : 'border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary'
                    }`}
                  >
                    {item.skill}
                  </button>
                );
              })}
            </div>

            {/* Hero Action Row */}
            <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm md:gap-gutter-md">
              <Link
                href="/learn/grammar"
                className="inline-flex min-h-11 items-center justify-center gap-gutter-sm rounded-full bg-light-primary px-gutter-lg py-gutter-sm font-label text-label-lg text-light-on-primary whitespace-nowrap transition-colors duration-120 hover:bg-light-primary-container"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Explore Grammar Map</span>
              </Link>

              <Link
                href="/learn/vocab"
                className="inline-flex min-h-11 items-center justify-center gap-gutter-sm rounded-full border border-light-outline-variant bg-light-surface px-gutter-lg py-gutter-sm font-label text-label-lg text-light-on-surface whitespace-nowrap transition-colors duration-120 hover:bg-light-surface-container-low"
              >
                <span>500-Word Garden</span>
              </Link>

              <button
                type="button"
                onClick={handleHearKopuk}
                className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-gutter-sm rounded-full border border-light-outline-variant bg-tint-grammar px-gutter-lg py-gutter-sm font-label text-label-lg text-on-tint whitespace-nowrap transition-colors duration-120 hover:border-light-primary"
              >
                <Volume2 className="h-4 w-4 text-light-primary" aria-hidden="true" />
                <span>Hear Köpük</span>
              </button>

              {isDemo ? (
                <Link
                  href="/play-login"
                  className="inline-flex min-h-11 items-center justify-center gap-gutter-xs rounded-full border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-sm font-label text-label-sm text-light-on-surface whitespace-nowrap transition-colors duration-120 hover:border-light-primary"
                >
                  <span>🔑 Student Code</span>
                </Link>
              ) : null}
            </div>
          </div>

          {/* Right Hero Frame: Storybook Illustration + Köpük Poodle Mascot + Active Milestone */}
          <div className="flex flex-col gap-gutter-md lg:col-span-5">
            <div className="relative overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-low">
              <img
                src="/images/lesson-classroom.jpg"
                alt="Young English learners exploring books and alphabet blocks together"
                className="h-52 w-full object-cover md:h-64"
              />
              <button
                type="button"
                onClick={handleHearKopuk}
                aria-label="Tap Köpük to hear a friendly greeting"
                className={`absolute right-3 bottom-3 flex cursor-pointer items-center gap-2.5 rounded-2xl border bg-light-surface/95 px-3 py-2 shadow-sm backdrop-blur-xs transition hover:scale-105 ${
                  kopukCheering
                    ? 'scale-105 border-light-primary ring-2 ring-light-primary/40'
                    : 'border-light-outline-variant'
                }`}
              >
                <img
                  src="/images/kopuk-poodle.jpg"
                  alt="Köpük the brown poodle"
                  className="h-14 w-14 rounded-full border-2 border-light-primary/30 bg-light-surface-container-low object-cover shadow-2xs"
                />
                <div className="text-left">
                  <p className="font-title text-title-md text-light-on-surface">
                    Köpük
                  </p>
                  <p className="font-mono text-mono-sm text-light-primary">
                    TAP TO HEAR 🔊
                  </p>
                </div>
              </button>
            </div>

            {activeMilestone ? (
              <div
                aria-label="Reward milestone progress"
                className="rounded-lg border border-light-outline-variant bg-tint-vocabulary p-gutter-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gift className="h-4 w-4 text-light-primary" aria-hidden="true" />
                    <span className="font-title text-title-md text-on-tint">
                      {activeMilestone.title}
                    </span>
                  </div>
                  <span className="rounded-full bg-light-surface px-2.5 py-0.5 font-mono text-mono-sm text-light-primary tabular-nums">
                    ⭐ {Math.min(milestoneStars, activeMilestone.targetStars)} /{' '}
                    {activeMilestone.targetStars}
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-light-surface">
                  <div
                    className="h-full rounded-full bg-light-primary transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (milestoneStars /
                            Math.max(1, activeMilestone.targetStars)) *
                            100,
                        ),
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* 6-Skill Pastel Grid */}
      <section
        id="skills"
        className="mx-auto max-w-7xl px-page-margin-mobile py-gutter-lg md:px-page-margin"
      >
        <div className="mb-gutter-lg flex flex-wrap items-baseline justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface md:text-headline-lg">
              Explore English Skills by Topic
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {turkishHelp
                ? 'Bir beceri seçerek aşağıdaki etkinlikleri filtrele veya hemen başla.'
                : 'Tap any skill to filter interactive quests, stories, and games below.'}
            </p>
          </div>
          {activeSkill !== 'All' ? (
            <button
              type="button"
              onClick={() => setActiveSkill('All')}
              className="cursor-pointer font-label text-label-lg text-light-primary whitespace-nowrap hover:underline"
            >
              Show all skills
            </button>
          ) : null}
        </div>

        <div className="grid grid-cols-2 items-stretch gap-gutter-sm md:grid-cols-3 md:gap-gutter-md lg:grid-cols-6">
          {SKILL_TILES.map((tile) => {
            const isSelected = activeSkill === tile.skill;
            return (
              <button
                key={tile.skill}
                type="button"
                onClick={() =>
                  setActiveSkill(isSelected ? 'All' : tile.skill)
                }
                aria-pressed={isSelected}
                className={`flex h-full cursor-pointer flex-col gap-gutter-sm rounded-lg border p-gutter-md text-left transition-colors duration-120 hover:border-light-primary ${tile.tintClass} ${
                  isSelected
                    ? 'border-light-primary ring-2 ring-light-primary'
                    : 'border-light-outline-variant'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-on-tint">
                    <SkillCategoryIcon skill={tile.skill} className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-mono-sm text-light-primary">
                    {tile.badge}
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <h3 className="font-title text-title-md text-on-tint">
                    {tile.skill}
                  </h3>
                  {turkishHelp ? (
                    <span className="font-label text-label-sm text-light-primary">
                      {tile.titleTr}
                    </span>
                  ) : null}
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {tile.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Split Discovery Layout: Sticky Filter & Daily Quest Rail + Main Learning Cards */}
      <section
        id="adventures"
        className="mx-auto max-w-7xl px-page-margin-mobile py-gutter-lg md:px-page-margin"
      >
        <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
          {/* Left Sticky Rail (Today's Adventure + Skill Filter + Search) */}
          <aside className="flex flex-col gap-gutter-md lg:sticky lg:top-24 lg:col-span-3">
            {/* Today's Adventure Card */}
            <div className="flex flex-col gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface p-gutter-lg">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-title-lg text-light-on-surface">
                  🧭 Today&apos;s Adventure
                </h2>
                <span className="rounded-full bg-tint-vocabulary px-2.5 py-0.5 font-mono text-mono-sm text-on-tint">
                  +25 ⭐
                </span>
              </div>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {turkishHelp
                  ? '3 mini görevi bitir, Gizemli Sandığı aç!'
                  : 'Finish 3 quick quests to open your Mystery Chest!'}
              </p>
              <ul className="flex flex-col gap-gutter-sm">
                {activeTasks.map((task) => (
                  <li key={`${task.slot}-${task.topicType}-${task.topicId}`}>
                    <Link
                      href={task.href}
                      className="group flex items-start justify-between gap-2 rounded-md border border-light-outline-variant bg-light-surface-container-low p-3 transition-colors duration-120 hover:border-light-primary hover:bg-light-surface"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-light-primary font-mono text-mono-sm text-light-on-primary">
                          {task.slot}
                        </span>
                        <div>
                          <p className="font-label text-label-sm text-light-on-surface">
                            {task.titleEn}
                          </p>
                          {turkishHelp ? (
                            <p className="mt-0.5 font-body text-label-sm text-light-primary">
                              {task.titleTr}
                            </p>
                          ) : null}
                          <p className="mt-1 inline-flex items-center gap-1 font-mono text-mono-sm text-light-primary">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>+{task.rewardStars} ⭐</span>
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className="mt-1 h-4 w-4 shrink-0 text-light-primary transition group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Filter Rail */}
            <div className="flex flex-col gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-lg">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search grammar, words..."
                  aria-label="Search adventures"
                  className="w-full rounded-full border border-light-outline-variant bg-light-surface py-gutter-sm pr-gutter-md pl-10 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
                />
              </div>

              <div>
                <h3 className="mb-gutter-sm font-title text-title-md text-light-on-surface">
                  Practice by Skill
                </h3>
                <div className="flex flex-col gap-gutter-xs">
                  <button
                    type="button"
                    onClick={() => setActiveSkill('All')}
                    aria-pressed={activeSkill === 'All'}
                    className={`cursor-pointer rounded-md px-gutter-md py-gutter-sm text-left font-label text-label-lg transition-colors duration-120 ${
                      activeSkill === 'All'
                        ? 'bg-light-primary text-light-on-primary'
                        : 'text-light-on-surface hover:bg-light-surface-container'
                    }`}
                  >
                    All Skills (6)
                  </button>
                  {SKILL_TILES.map((tile) => {
                    const isSelected = activeSkill === tile.skill;
                    return (
                      <button
                        key={tile.skill}
                        type="button"
                        onClick={() => setActiveSkill(tile.skill)}
                        aria-pressed={isSelected}
                        className={`cursor-pointer rounded-md px-gutter-md py-gutter-sm text-left font-label text-label-lg transition-colors duration-120 ${
                          isSelected
                            ? 'bg-light-primary text-light-on-primary'
                            : 'text-light-on-surface hover:bg-light-surface-container'
                        }`}
                      >
                        {tile.skill}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </aside>

          {/* Right Main Grid: All Learning Destinations */}
          <div className="flex flex-col gap-gutter-lg lg:col-span-9">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface md:text-headline-lg">
                  Choose Your Adventure
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant tabular-nums">
                  Showing {filteredCards.length}{' '}
                  {filteredCards.length === 1 ? 'adventure' : 'adventures'}
                  {activeSkill !== 'All'
                    ? ` in ${activeSkill}`
                    : ' across all A1–A2 skills'}
                </p>
              </div>

              <Link
                href="/learn/certificates"
                className="inline-flex min-h-11 items-center gap-gutter-xs rounded-full border border-light-outline-variant bg-tint-vocabulary px-gutter-md py-gutter-sm font-label text-label-sm text-on-tint whitespace-nowrap transition-colors duration-120 hover:border-light-primary"
              >
                <Award className="h-4 w-4 text-light-primary" aria-hidden="true" />
                <span>
                  🏆 A1 &amp; A2 Certificates
                  {turkishHelp ? ' · Sertifikalarım' : ''}
                </span>
              </Link>
            </div>

            {filteredCards.length > 0 ? (
              <nav aria-label="Student learning destinations">
                <ul className="grid grid-cols-1 items-stretch gap-gutter-md md:grid-cols-2 xl:grid-cols-3">
                  {filteredCards.map((card) => (
                    <li key={card.id}>
                      <article className="flex h-full flex-col justify-between gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg transition-colors duration-120 hover:border-light-primary">
                        <div className="flex flex-col gap-gutter-sm">
                          <div className="flex items-center justify-between gap-gutter-xs">
                            <span className="font-mono text-mono-sm text-light-primary">
                              {card.durationLabel}
                            </span>
                            <span
                              className={`rounded-full px-gutter-sm py-gutter-xs font-label text-label-sm text-on-tint ${card.tintClass}`}
                            >
                              {card.skill}
                            </span>
                          </div>

                          {card.imageSrc ? (
                            <div className="h-36 w-full overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-low">
                              <img
                                src={card.imageSrc}
                                alt={card.imageAlt || card.titleEn}
                                className="h-full w-full object-cover"
                              />
                            </div>
                          ) : (
                            <div
                              className={`flex h-28 w-full items-center justify-center rounded-md border border-light-outline-variant text-4xl ${card.tintClass}`}
                              aria-hidden="true"
                            >
                              {card.emoji}
                            </div>
                          )}

                          <div>
                            <h3 className="font-headline text-title-lg text-light-on-surface">
                              {card.titleEn}
                            </h3>
                            {turkishHelp ? (
                              <p className="mt-0.5 font-label text-label-sm text-light-primary">
                                {card.titleTr}
                              </p>
                            ) : null}
                          </div>

                          <p className="font-body text-body-md text-light-on-surface-variant">
                            {card.subtitleEn}
                          </p>
                        </div>

                        <footer className="flex items-center justify-between border-t border-light-outline-variant pt-gutter-sm">
                          <Link
                            href={card.href}
                            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-light-primary px-gutter-md py-gutter-xs font-label text-label-sm text-light-on-primary whitespace-nowrap transition-colors duration-120 hover:bg-light-primary-container"
                          >
                            <span>{card.ctaLabel}</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant">
                            {card.level}
                          </span>
                        </footer>
                      </article>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : (
              <div className="flex flex-col items-center gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-xl text-center">
                <FilterX
                  className="h-8 w-8 text-light-on-surface-variant"
                  aria-hidden="true"
                />
                <p className="font-body text-body-lg text-light-on-surface">
                  No adventures match that search yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveSkill('All');
                    setSearchQuery('');
                  }}
                  className="cursor-pointer rounded-full bg-light-primary px-gutter-lg py-gutter-sm font-label text-label-lg text-light-on-primary"
                >
                  Show all adventures
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Expandable A1–A2 Curriculum Path Accordions */}
      <section
        id="curriculum"
        className="mx-auto max-w-7xl px-page-margin-mobile py-gutter-xl md:px-page-margin"
      >
        <div className="mb-gutter-lg">
          <h2 className="font-headline text-headline-md text-light-on-surface md:text-headline-lg">
            Explore Your Full A1 → A2 Curriculum Paths
          </h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Every unit, word set, story, and speaking ladder is open to explore
            at your own pace.
          </p>
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <details
            className="group overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest"
            open
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md transition-colors duration-120 hover:bg-light-surface-container-low">
              <div className="flex flex-wrap items-center gap-gutter-md">
                <span className="rounded-full bg-tint-grammar px-gutter-sm py-gutter-xs font-mono text-mono-sm text-on-tint">
                  GRAMMAR · 40 UNITS
                </span>
                <span className="font-title text-title-md text-light-on-surface">
                  A1 Foundations (24 Units) + A2 Level Up (16 Units) with Turkish
                  Trap Guides
                </span>
              </div>
              <ChevronDown
                className="h-5 w-5 shrink-0 text-light-on-surface-variant transition-transform duration-120 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="flex flex-wrap items-center justify-between gap-gutter-md border-t border-light-outline-variant px-gutter-lg py-gutter-md">
              <div className="grid w-full grid-cols-1 gap-gutter-sm md:grid-cols-3">
                <Link
                  href="/learn/grammar/pronouns-to-be"
                  className="rounded-md bg-light-surface-container-low p-gutter-sm font-body text-body-md text-light-on-surface transition-colors hover:bg-light-secondary-container/40"
                >
                  Unit 1 (A1): Subject Pronouns &amp; Verb to be
                </Link>
                <Link
                  href="/learn/grammar/present-simple-affirmative"
                  className="rounded-md bg-light-surface-container-low p-gutter-sm font-body text-body-md text-light-on-surface transition-colors hover:bg-light-secondary-container/40"
                >
                  Unit 13 (A1): Present Simple Affirmative
                </Link>
                <Link
                  href="/learn/grammar/present-perfect-vs-past-simple"
                  className="rounded-md bg-light-surface-container-low p-gutter-sm font-body text-body-md text-light-on-surface transition-colors hover:bg-light-secondary-container/40"
                >
                  Unit 33 (A2): Present Perfect vs. Past Simple
                </Link>
              </div>
            </div>
          </details>

          <details className="group overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md transition-colors duration-120 hover:bg-light-surface-container-low">
              <div className="flex flex-wrap items-center gap-gutter-md">
                <span className="rounded-full bg-tint-vocabulary px-gutter-sm py-gutter-xs font-mono text-mono-sm text-on-tint">
                  VOCABULARY · 500 WORDS
                </span>
                <span className="font-title text-title-md text-light-on-surface">
                  25 Everyday Life Sets with 5-Stage Repetitive Mastery &amp; SRS
                </span>
              </div>
              <ChevronDown
                className="h-5 w-5 shrink-0 text-light-on-surface-variant transition-transform duration-120 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="flex flex-wrap items-center justify-between gap-gutter-md border-t border-light-outline-variant px-gutter-lg py-gutter-md">
              <p className="max-w-2xl font-body text-body-md text-light-on-surface-variant">
                Practice 500 everyday A1–A2 words across Morning Routine, Home,
                School, Food, Animals, Weather, Sports, Travel, Technology, and
                more.
              </p>
              <Link
                href="/learn/vocab"
                className="rounded-full bg-light-primary px-gutter-md py-gutter-xs font-label text-label-sm text-light-on-primary whitespace-nowrap"
              >
                Open 500-Word Garden
              </Link>
            </div>
          </details>

          <details className="group overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface-container-lowest">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-gutter-md px-gutter-lg py-gutter-md transition-colors duration-120 hover:bg-light-surface-container-low">
              <div className="flex flex-wrap items-center gap-gutter-md">
                <span className="rounded-full bg-tint-reading px-gutter-sm py-gutter-xs font-mono text-mono-sm text-on-tint">
                  READING &amp; SPEAKING
                </span>
                <span className="font-title text-title-md text-light-on-surface">
                  15 Storybooks + 24 Reading Stories + 20 Speaking Ladders
                </span>
              </div>
              <ChevronDown
                className="h-5 w-5 shrink-0 text-light-on-surface-variant transition-transform duration-120 group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <div className="flex flex-wrap items-center justify-between gap-gutter-md border-t border-light-outline-variant px-gutter-lg py-gutter-md">
              <p className="max-w-2xl font-body text-body-md text-light-on-surface-variant">
                Flip through 15 multi-page illustrated storybooks in the
                Resource Bank, listen sentence-by-sentence to 24 reading
                stories, and record your own voice across 100 speaking prompts!
              </p>
              <div className="flex flex-wrap gap-gutter-sm">
                <Link
                  href="/learn/books"
                  className="rounded-full bg-light-primary px-gutter-md py-gutter-xs font-label text-label-sm text-light-on-primary whitespace-nowrap"
                >
                  Open Resource Bank (15 Books)
                </Link>
                <Link
                  href="/learn/reading"
                  className="rounded-full border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-xs font-label text-label-sm text-light-on-surface whitespace-nowrap hover:border-light-primary"
                >
                  Open Story Library
                </Link>
                <Link
                  href="/learn/speaking"
                  className="rounded-full border border-light-outline-variant bg-light-surface px-gutter-md py-gutter-xs font-label text-label-sm text-light-on-surface whitespace-nowrap hover:border-light-primary"
                >
                  Open Speaking Studio
                </Link>
              </div>
            </div>
          </details>
        </div>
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
    <div className="flex min-h-screen flex-col">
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
