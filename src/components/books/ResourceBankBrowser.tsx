'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FilterX,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  STORYBOOK_CATEGORIES,
  type CefrLevel,
  type Storybook,
  type StorybookCategory,
} from '@/content/types';
import { STORYBOOK_CATEGORY_META } from '@/content/storybooks';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';
import { courseHref, courseStorageKey, useCourse } from '@/components/courses/CourseContext';

export const STORYBOOKS_READ_STORAGE_KEY = 'luna_storybooks_read_v3';

export interface ResourceBankBrowserProps {
  books: readonly Storybook[];
}

function readCompletedBookIds(courseId: string, studentId?: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(courseStorageKey(STORYBOOKS_READ_STORAGE_KEY, courseId, studentId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [];
  }
}

export function ResourceBankBrowser({ books }: ResourceBankBrowserProps) {
  const { courseId, studentId } = useCourse();
  const { turkishHelp } = useStudentPreferences();
  const [selectedLevel, setSelectedLevel] = useState<'ALL' | CefrLevel>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<
    'ALL' | StorybookCategory
  >('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  useEffect(() => {
    setCompletedIds(readCompletedBookIds(courseId, studentId));
  }, [courseId, studentId]);

  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);

  const a1Count = useMemo(
    () => books.filter((b) => b.level === 'A1').length,
    [books],
  );
  const a2Count = useMemo(
    () => books.filter((b) => b.level === 'A2').length,
    [books],
  );

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((book) => {
      const matchLevel =
        selectedLevel === 'ALL' || book.level === selectedLevel;
      const matchCategory =
        selectedCategory === 'ALL' || book.category === selectedCategory;
      const matchQuery =
        !q ||
        book.titleEn.toLowerCase().includes(q) ||
        book.titleTr.toLowerCase().includes(q) ||
        book.subtitleEn.toLowerCase().includes(q) ||
        book.subtitleTr.toLowerCase().includes(q);
      return matchLevel && matchCategory && matchQuery;
    });
  }, [books, selectedLevel, selectedCategory, searchQuery]);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Summary + Filter Controls */}
      <section className="flex flex-col gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface p-gutter-md md:p-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-light-secondary-container px-3 py-1 font-mono text-mono-sm text-light-on-secondary-container">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{books.length} STORYBOOKS</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-tint-vocabulary px-3 py-1 font-mono text-mono-sm text-on-tint tabular-nums">
              <CheckCircle2 className="h-3.5 w-3.5 text-light-primary" aria-hidden="true" />
              <span>
                {completedSet.size} / {books.length} Read
              </span>
            </span>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                turkishHelp ? 'Kitap ara...' : 'Search storybooks...'
              }
              aria-label="Search storybooks"
              className="w-full rounded-full border border-light-outline-variant bg-light-surface-container-low py-2 pr-4 pl-10 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:bg-light-surface focus:outline-none"
            />
          </div>
        </div>

        {/* Level Filter Pills */}
        <div className="flex flex-wrap items-center gap-gutter-xs">
          <button
            type="button"
            onClick={() => setSelectedLevel('ALL')}
            aria-pressed={selectedLevel === 'ALL'}
            className={`min-h-10 cursor-pointer rounded-full px-4 py-1.5 font-label text-label-sm transition-colors ${
              selectedLevel === 'ALL'
                ? 'bg-light-primary text-light-on-primary'
                : 'border border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary'
            }`}
          >
            All Levels ({books.length})
          </button>
          <button
            type="button"
            onClick={() => setSelectedLevel('A1')}
            aria-pressed={selectedLevel === 'A1'}
            className={`min-h-10 cursor-pointer rounded-full px-4 py-1.5 font-label text-label-sm transition-colors ${
              selectedLevel === 'A1'
                ? 'bg-light-primary text-light-on-primary'
                : 'border border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary'
            }`}
          >
            A1 Starter ({a1Count})
          </button>
          <button
            type="button"
            onClick={() => setSelectedLevel('A2')}
            aria-pressed={selectedLevel === 'A2'}
            className={`min-h-10 cursor-pointer rounded-full px-4 py-1.5 font-label text-label-sm transition-colors ${
              selectedLevel === 'A2'
                ? 'bg-light-primary text-light-on-primary'
                : 'border border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary'
            }`}
          >
            A2 Explorer ({a2Count})
          </button>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-gutter-xs">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            aria-pressed={selectedCategory === 'ALL'}
            className={`min-h-9 cursor-pointer rounded-full px-3.5 py-1 font-label text-label-sm transition-colors ${
              selectedCategory === 'ALL'
                ? 'bg-light-secondary-container text-light-on-secondary-container ring-1 ring-light-primary'
                : 'border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary'
            }`}
          >
            All Themes
          </button>
          {STORYBOOK_CATEGORIES.map((category) => {
            const meta = STORYBOOK_CATEGORY_META[category];
            const isSelected = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={isSelected}
                className={`min-h-9 cursor-pointer rounded-full px-3.5 py-1 font-label text-label-sm transition-colors ${
                  isSelected
                    ? 'bg-light-secondary-container text-light-on-secondary-container ring-1 ring-light-primary'
                    : 'border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary'
                }`}
              >
                <span aria-hidden="true" className="mr-1">
                  {meta.emoji}
                </span>
                <span>{turkishHelp ? meta.labelTr : meta.labelEn}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bookshelf Grid */}
      {filteredBooks.length > 0 ? (
        <ul
          aria-label="Storybook Resource Bank shelf"
          className="grid grid-cols-1 items-stretch gap-gutter-md sm:grid-cols-2 xl:grid-cols-3"
        >
          {filteredBooks.map((book) => {
            const meta = STORYBOOK_CATEGORY_META[book.category];
            const isCompleted = completedSet.has(book.id);
            const bookNumber = String(book.order).padStart(2, '0');

            return (
              <li key={book.id}>
                <article className="group flex h-full flex-col justify-between overflow-hidden rounded-lg border border-light-outline-variant bg-light-surface transition-colors duration-120 hover:border-light-primary">
                  <div>
                    {/* Storybook Cover Header with Book Spine Strip */}
                    <div
                      className={`relative flex h-40 w-full overflow-hidden border-b border-light-outline-variant ${book.coverTintClass}`}
                    >
                      {/* Decorative Book Spine */}
                      <div
                        aria-hidden="true"
                        className="w-3 shrink-0 bg-light-primary/20"
                      />

                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.titleEn}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4">
                          <span
                            aria-hidden="true"
                            className="flex h-20 w-20 items-center justify-center rounded-2xl border border-light-outline-variant bg-light-surface/90 text-5xl shadow-xs transition-transform duration-200 group-hover:scale-105"
                          >
                            {book.coverEmoji}
                          </span>
                        </div>
                      )}

                      {/* Top Badges */}
                      <div className="absolute top-2.5 left-5 flex items-center gap-1.5">
                        <span className="rounded-full bg-light-surface/95 px-2.5 py-0.5 font-mono text-mono-sm text-light-on-surface shadow-2xs">
                          BOOK {bookNumber}
                        </span>
                        <span className="rounded-full bg-light-primary px-2.5 py-0.5 font-mono text-mono-sm text-light-on-primary shadow-2xs">
                          {book.level}
                        </span>
                      </div>

                      {isCompleted ? (
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-light-primary px-2.5 py-0.5 font-label text-label-sm text-light-on-primary shadow-2xs">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Read</span>
                        </span>
                      ) : null}
                    </div>

                    {/* Book Body Info */}
                    <div className="flex flex-col gap-gutter-xs p-gutter-md">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-label text-label-sm text-light-primary">
                          {meta.emoji} {meta.labelEn}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-mono-sm text-light-on-surface-variant">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {book.readingMinutes} min · {book.pages.length} pp
                          </span>
                        </span>
                      </div>

                      <h2 className="font-headline text-title-lg text-light-on-surface">
                        {book.titleEn}
                      </h2>

                      {turkishHelp ? (
                        <p className="font-label text-label-sm text-light-primary">
                          {book.titleTr}
                        </p>
                      ) : null}

                      <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
                        {book.subtitleEn}
                      </p>
                    </div>
                  </div>

                  {/* Book Footer CTA */}
                  <footer className="flex items-center justify-between border-t border-light-outline-variant px-gutter-md py-gutter-sm">
                    <Link
                      href={courseHref(`/learn/books/${book.slug}`, courseId)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-light-primary px-4 py-1.5 font-label text-label-sm text-light-on-primary transition-colors hover:bg-light-primary-container"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isCompleted ? 'Read Again' : 'Open Book'}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>

                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      🔊 Audio
                    </span>
                  </footer>
                </article>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-gutter-md rounded-lg border border-light-outline-variant bg-light-surface p-gutter-xl text-center">
          <FilterX
            className="h-8 w-8 text-light-on-surface-variant"
            aria-hidden="true"
          />
          <p className="font-body text-body-lg text-light-on-surface">
            No storybooks match those filters yet.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedLevel('ALL');
              setSelectedCategory('ALL');
              setSearchQuery('');
            }}
            className="cursor-pointer rounded-full bg-light-primary px-gutter-lg py-gutter-sm font-label text-label-lg text-light-on-primary"
          >
            Show all {books.length} storybooks
          </button>
        </div>
      )}
    </div>
  );
}
