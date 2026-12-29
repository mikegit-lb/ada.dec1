'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  ChevronRight,
  CircleDot,
  Gamepad2,
  Layers,
  Mic,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { StudentTopBar } from './StudentTopBar';
import { courseHref, useCourse } from '@/components/courses/CourseContext';

export type ActiveSkillSlug =
  | 'grammar'
  | 'vocab'
  | 'reading'
  | 'books'
  | 'speaking'
  | 'games'
  | 'shop'
  | 'stickers'
  | 'break'
  | 'certificates';

interface SkillWorkspaceShellProps {
  activeSkill: ActiveSkillSlug;
  badgeText: string;
  title: string;
  subtitle?: string;
  tintClass?: string;
  sidebarExtra?: ReactNode;
  children: ReactNode;
}

const RAIL_SKILLS: readonly {
  slug: ActiveSkillSlug;
  href: string;
  label: string;
  tintClass: string;
  icon: 'grammar' | 'vocab' | 'reading' | 'books' | 'speaking' | 'games' | 'rewards';
}[] = [
  {
    slug: 'grammar',
    href: '/learn/grammar',
    label: 'Grammar Map',
    tintClass: 'bg-tint-grammar',
    icon: 'grammar',
  },
  {
    slug: 'vocab',
    href: '/learn/vocab',
    label: 'Word Garden',
    tintClass: 'bg-tint-vocabulary',
    icon: 'vocab',
  },
  {
    slug: 'books',
    href: '/learn/books',
    label: 'Resource Bank',
    tintClass: 'bg-tint-reading',
    icon: 'books',
  },
  {
    slug: 'reading',
    href: '/learn/reading',
    label: 'Story Library',
    tintClass: 'bg-tint-reading',
    icon: 'reading',
  },
  {
    slug: 'speaking',
    href: '/learn/speaking',
    label: 'Speaking Studio',
    tintClass: 'bg-tint-speaking',
    icon: 'speaking',
  },
  {
    slug: 'games',
    href: '/learn/games',
    label: 'Game Arcade',
    tintClass: 'bg-tint-listening',
    icon: 'games',
  },
  {
    slug: 'shop',
    href: '/learn/shop',
    label: "Prize Shop & Room",
    tintClass: 'bg-tint-writing',
    icon: 'rewards',
  },
  {
    slug: 'stickers',
    href: '/learn/stickers',
    label: 'Sticker Album (60)',
    tintClass: 'bg-tint-vocabulary',
    icon: 'rewards',
  },
  {
    slug: 'break',
    href: '/learn/break',
    label: 'Brain Breaks (24)',
    tintClass: 'bg-tint-listening',
    icon: 'games',
  },
  {
    slug: 'certificates',
    href: '/learn/certificates',
    label: 'A1 & A2 Certificates',
    tintClass: 'bg-tint-vocabulary',
    icon: 'rewards',
  },
];

function RailIcon({ kind }: { kind: (typeof RAIL_SKILLS)[number]['icon'] }) {
  switch (kind) {
    case 'grammar':
      return <Layers className="h-4 w-4" aria-hidden="true" />;
    case 'vocab':
      return <Sparkles className="h-4 w-4" aria-hidden="true" />;
    case 'reading':
      return <BookOpen className="h-4 w-4" aria-hidden="true" />;
    case 'books':
      return <BookMarked className="h-4 w-4" aria-hidden="true" />;
    case 'speaking':
      return <Mic className="h-4 w-4" aria-hidden="true" />;
    case 'games':
      return <Gamepad2 className="h-4 w-4" aria-hidden="true" />;
    case 'rewards':
      return <Trophy className="h-4 w-4" aria-hidden="true" />;
  }
}

export function SkillWorkspaceShell({
  activeSkill,
  badgeText,
  title,
  subtitle,
  tintClass = 'bg-tint-grammar',
  sidebarExtra,
  children,
}: SkillWorkspaceShellProps) {
  const { courseId } = useCourse();
  return (
    <div className="flex min-h-screen flex-col">
      <StudentTopBar />

      <div className="mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-start gap-gutter-lg px-page-margin-mobile py-gutter-md md:gap-gutter-xl md:px-page-margin md:py-gutter-lg lg:grid-cols-12">
        {/* Left Skill Switcher Rail (Desktop) */}
        <aside
          aria-label="Skill navigation"
          className="hidden flex-col gap-gutter-md lg:sticky lg:top-24 lg:col-span-3 lg:flex"
        >
          <div className="flex flex-col gap-gutter-sm rounded-lg border border-light-outline-variant bg-light-surface p-gutter-md">
            <div className="flex items-center justify-between pb-gutter-xs">
              <Link
                href={courseId === 'luna-a1-a2' ? '/' : `/courses/${encodeURIComponent(courseId)}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-light-surface-container px-3 py-1 font-label text-label-sm text-light-on-surface transition-colors hover:bg-light-surface-container-high"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All Skills</span>
              </Link>
              <span className="font-mono text-mono-sm text-light-primary">
                A1–A2
              </span>
            </div>

            <nav className="flex flex-col gap-1">
              {RAIL_SKILLS.map((item) => {
                const isActive = item.slug === activeSkill;
                return (
                  <Link
                    key={item.slug}
                    href={courseHref(item.href, courseId)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex items-center justify-between gap-2 rounded-md px-2.5 py-2 transition-colors duration-120 ${
                      isActive
                        ? `${item.tintClass} border border-light-primary`
                        : 'hover:bg-light-surface-container-low'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-on-tint ${
                          isActive ? 'bg-light-surface' : item.tintClass
                        }`}
                      >
                        <RailIcon kind={item.icon} />
                      </span>
                      <span
                        className={`truncate ${
                          isActive
                            ? 'font-label text-label-lg text-on-tint'
                            : 'font-body text-body-md text-light-on-surface'
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                    {isActive ? (
                      <CircleDot
                        className="h-4 w-4 shrink-0 text-light-primary"
                        aria-hidden="true"
                      />
                    ) : (
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-light-on-surface-variant"
                        aria-hidden="true"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {sidebarExtra}
        </aside>

        {/* Main Content Workspace */}
        <div className="flex min-w-0 flex-col gap-gutter-lg lg:col-span-9">
          <div className="flex flex-col gap-gutter-sm rounded-lg border border-light-outline-variant bg-light-surface p-gutter-md md:p-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-full px-gutter-sm py-gutter-xs font-mono text-mono-sm text-on-tint ${tintClass}`}
              >
                {badgeText}
              </span>
              <Link
                href={courseId === 'luna-a1-a2' ? '/' : `/courses/${encodeURIComponent(courseId)}`}
                className="inline-flex items-center gap-1 rounded-full bg-light-surface-container px-3 py-1 font-label text-label-sm text-light-on-surface lg:hidden"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All Skills</span>
              </Link>
            </div>
            <h1 className="font-headline text-headline-md text-balance text-light-on-surface md:text-headline-lg">
              {title}
            </h1>
            {subtitle ? (
              <p className="font-body text-body-md text-pretty text-light-on-surface-variant">
                {subtitle}
              </p>
            ) : null}
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
