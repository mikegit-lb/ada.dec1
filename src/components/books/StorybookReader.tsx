'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { Storybook, StorybookGlossaryWord } from '@/content/types';
import { STORYBOOK_CATEGORY_META } from '@/content/storybooks';
import { stopSpeech } from '@/lib/voice-assist';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';
import { STORYBOOKS_READ_STORAGE_KEY } from './ResourceBankBrowser';

export interface StorybookReaderProps {
  book: Storybook;
  nextBook?: Storybook;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildKeyWordsRegex(
  keyWords: readonly StorybookGlossaryWord[],
): RegExp | null {
  if (keyWords.length === 0) return null;
  const sorted = [...keyWords]
    .map((k) => k.word.trim())
    .filter((w) => w.length > 0)
    .sort((a, b) => b.length - a.length);
  if (sorted.length === 0) return null;

  const pattern = sorted
    .map((word) => {
      const escaped = escapeRegExp(word);
      const start = /^[A-Za-z]/.test(word) ? '(?<![A-Za-z])' : '';
      const end = /[A-Za-z]$/.test(word) ? '(?![A-Za-z])' : '';
      return `${start}${escaped}${end}`;
    })
    .join('|');

  return new RegExp(`(${pattern})`, 'gi');
}

function markStorybookReadLocally(bookId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(STORYBOOKS_READ_STORAGE_KEY);
    const existing: string[] =
      raw && Array.isArray(JSON.parse(raw))
        ? (JSON.parse(raw) as unknown[]).filter(
            (v): v is string => typeof v === 'string',
          )
        : [];
    if (!existing.includes(bookId)) {
      existing.push(bookId);
      window.localStorage.setItem(
        STORYBOOKS_READ_STORAGE_KEY,
        JSON.stringify(existing),
      );
    }
  } catch {
    // Ignore localStorage unavailability.
  }
}

export function StorybookReader({ book, nextBook }: StorybookReaderProps) {
  const { turkishHelp, speak } = useStudentPreferences();
  const [pageIndex, setPageIndex] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [isReadingAloud, setIsReadingAloud] = useState(false);
  const [selectedWord, setSelectedWord] =
    useState<StorybookGlossaryWord | null>(null);

  const currentPage = book.pages[pageIndex] ?? book.pages[0]!;
  const totalPages = book.pages.length;
  const isFirstPage = pageIndex === 0;
  const isLastPage = pageIndex === totalPages - 1;
  const categoryMeta = STORYBOOK_CATEGORY_META[book.category];

  const keyWordMap = useMemo(() => {
    const map = new Map<string, StorybookGlossaryWord>();
    for (const kw of currentPage.keyWords) {
      map.set(kw.word.trim().toLowerCase(), kw);
    }
    return map;
  }, [currentPage.keyWords]);

  const keyWordRegex = useMemo(
    () => buildKeyWordsRegex(currentPage.keyWords),
    [currentPage.keyWords],
  );

  const stopReading = useCallback(() => {
    stopSpeech();
    setIsReadingAloud(false);
  }, []);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const goToPage = useCallback(
    (nextIndex: number) => {
      stopReading();
      setSelectedWord(null);
      setIsFinished(false);
      setPageIndex(Math.max(0, Math.min(totalPages - 1, nextIndex)));
    },
    [stopReading, totalPages],
  );

  const handleFinishBook = useCallback(() => {
    stopReading();
    setSelectedWord(null);
    setIsFinished(true);
    markStorybookReadLocally(book.id);
  }, [book.id, stopReading]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isFinished) return;
      if (event.key === 'ArrowRight' && !isLastPage) {
        goToPage(pageIndex + 1);
      } else if (event.key === 'ArrowLeft' && !isFirstPage) {
        goToPage(pageIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToPage, isFinished, isFirstPage, isLastPage, pageIndex]);

  const handleReadPageAloud = async () => {
    if (isReadingAloud) {
      stopReading();
      return;
    }
    setIsReadingAloud(true);
    try {
      await speak(currentPage.textEn);
    } finally {
      setIsReadingAloud(false);
    }
  };

  const renderHighlightedPageText = (text: string): ReactNode => {
    if (!keyWordRegex) return text;
    const parts = text.split(keyWordRegex);
    return parts.map((segment, idx) => {
      const match = keyWordMap.get(segment.trim().toLowerCase());
      if (!match) {
        return <span key={idx}>{segment}</span>;
      }
      const isSelected =
        selectedWord?.word.toLowerCase() === match.word.toLowerCase();
      return (
        <button
          key={`${idx}-${match.word}`}
          type="button"
          data-storybook-word={match.word}
          onClick={() => setSelectedWord(match)}
          className={`mx-0.5 inline cursor-pointer rounded-md border-b-2 px-1 font-bold transition-colors ${
            isSelected
              ? 'border-light-tertiary bg-tint-reading text-on-tint'
              : 'border-amber-400 bg-tint-vocabulary text-on-tint hover:bg-amber-200/80'
          }`}
        >
          {segment}
        </button>
      );
    });
  };

  const progressPercent = isFinished
    ? 100
    : Math.round(((pageIndex + 1) / totalPages) * 100);

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Book Progress Bar + Page Dots */}
      <div className="flex flex-col gap-gutter-sm rounded-lg border border-light-outline-variant bg-light-surface p-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-light-primary px-3 py-0.5 font-mono text-mono-sm text-light-on-primary">
              BOOK {String(book.order).padStart(2, '0')} · {book.level}
            </span>
            <span className="rounded-full bg-light-surface-container-low px-3 py-0.5 font-label text-label-sm text-light-on-surface">
              {categoryMeta.emoji} {categoryMeta.labelEn}
            </span>
          </div>

          <span className="font-mono text-mono-sm text-light-primary tabular-nums">
            {isFinished
              ? 'BOOK COMPLETE!'
              : `PAGE ${currentPage.pageNumber} OF ${totalPages}`}
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-light-surface-container">
          <div
            className="h-full rounded-full bg-light-primary transition-all duration-200"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div
          className="flex flex-wrap items-center justify-center gap-2 pt-1"
          role="tablist"
          aria-label="Storybook pages"
        >
          {book.pages.map((p, idx) => {
            const isCurrent = !isFinished && idx === pageIndex;
            return (
              <button
                key={p.pageNumber}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                onClick={() => goToPage(idx)}
                className={`min-h-9 min-w-9 cursor-pointer rounded-full px-3 font-mono text-mono-sm transition-colors ${
                  isCurrent
                    ? 'bg-light-primary text-light-on-primary'
                    : 'border border-light-outline-variant bg-light-surface-container-low text-light-on-surface hover:border-light-primary'
                }`}
              >
                {p.pageNumber}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Spread OR Completion Celebration */}
      {isFinished ? (
        <section
          aria-label="Storybook complete"
          className="flex flex-col items-center gap-gutter-md rounded-xl border border-light-primary/40 bg-light-surface p-gutter-xl text-center"
        >
          <img
            src="/images/kopuk-poodle.jpg"
            alt="Köpük cheering for finishing the storybook"
            className="h-24 w-24 rounded-full border-4 border-light-secondary-container object-cover shadow-sm"
          />

          <div className="inline-flex items-center gap-1.5 rounded-full bg-light-secondary-container px-4 py-1 font-mono text-mono-sm text-light-on-secondary-container">
            <CheckCircle2 className="h-4 w-4 text-light-primary" aria-hidden="true" />
            <span>STORYBOOK FINISHED · +15 ⭐</span>
          </div>

          <h2 className="font-headline text-headline-md text-light-on-surface">
            Wonderful Reading! You Finished &ldquo;{book.titleEn}&rdquo;
          </h2>

          {/* Moral Card */}
          <div className="w-full max-w-2xl rounded-lg border border-light-outline-variant bg-tint-vocabulary p-gutter-md text-left">
            <p className="font-mono text-mono-sm text-light-primary">
              ✨ STORY MESSAGE
            </p>
            <p className="mt-1 font-title text-title-md text-on-tint">
              {book.moralEn}
            </p>
            {turkishHelp ? (
              <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
                {book.moralTr}
              </p>
            ) : null}
          </div>

          {/* Talk About It Prompt */}
          <div className="w-full max-w-2xl rounded-lg border border-light-outline-variant bg-tint-grammar p-gutter-md text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-mono text-mono-sm text-light-primary">
                💬 TALK WITH KÖPÜK
              </p>
              <button
                type="button"
                onClick={() => void speak(book.discussionPromptEn)}
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-light-surface px-3 py-1 font-label text-label-sm text-light-primary border border-light-outline-variant hover:border-light-primary"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hear Question</span>
              </button>
            </div>
            <p className="mt-1 font-body text-body-lg text-on-tint">
              {book.discussionPromptEn}
            </p>
            {turkishHelp ? (
              <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
                {book.discussionPromptTr}
              </p>
            ) : null}
          </div>

          {/* Completion Actions */}
          <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-sm">
            <button
              type="button"
              onClick={() => goToPage(0)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-5 font-label text-label-lg text-light-on-surface hover:border-light-primary"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Read Again</span>
            </button>

            {nextBook ? (
              <Link
                href={`/learn/books/${nextBook.slug}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-light-primary px-5 font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-primary-container"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Next Book: {nextBook.titleEn}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : null}

            <Link
              href="/learn/books"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-low px-5 font-label text-label-lg text-light-on-surface hover:border-light-primary"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>All 15 Storybooks</span>
            </Link>
          </div>
        </section>
      ) : (
        <article className="overflow-hidden rounded-xl border border-light-outline-variant bg-light-surface">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Page: Illustration Panel */}
            <div
              className={`flex flex-col items-center justify-between gap-gutter-md border-b border-light-outline-variant p-gutter-lg lg:col-span-5 lg:border-r lg:border-b-0 ${book.coverTintClass}`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="rounded-full bg-light-surface/90 px-3 py-1 font-mono text-mono-sm text-light-primary">
                  CHAPTER {currentPage.pageNumber}
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {book.titleEn}
                </span>
              </div>

              <div className="flex flex-col items-center gap-gutter-md py-gutter-md text-center">
                {book.coverImage && currentPage.pageNumber === 1 ? (
                  <div className="h-48 w-48 overflow-hidden rounded-2xl border-4 border-light-surface bg-light-surface shadow-sm">
                    <img
                      src={book.coverImage}
                      alt={currentPage.headingEn}
                      className="h-full w-full object-cover"
                    />
                  </div>
                ) : (
                  <div
                    aria-hidden="true"
                    className="flex h-40 w-40 items-center justify-center rounded-3xl border-4 border-light-surface bg-light-surface/90 text-6xl shadow-sm"
                  >
                    {currentPage.illustrationEmoji}
                  </div>
                )}

                <div>
                  <h2 className="font-headline text-headline-md text-on-tint">
                    {currentPage.headingEn}
                  </h2>
                  {turkishHelp ? (
                    <p className="mt-1 font-label text-label-lg text-light-primary">
                      {currentPage.headingTr}
                    </p>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleReadPageAloud()}
                className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 font-label text-label-lg transition-colors ${
                  isReadingAloud
                    ? 'bg-light-tertiary text-light-on-tertiary hover:bg-light-tertiary-container'
                    : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                }`}
              >
                {isReadingAloud ? (
                  <>
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    <span>Stop Reading</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                    <span>Read Page Aloud</span>
                  </>
                )}
              </button>
            </div>

            {/* Right Page: Text + Tap-to-Translate Glossary + Turkish Helper */}
            <div className="flex flex-col justify-between gap-gutter-md p-gutter-lg lg:col-span-7">
              <div className="flex flex-col gap-gutter-md">
                <p className="flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant">
                  <BookOpen
                    className="h-4 w-4 text-light-primary"
                    aria-hidden="true"
                  />
                  <span>
                    Tap any highlighted word for instant Turkish help and pronunciation!
                  </span>
                </p>

                {/* Inline Word Helper Popover */}
                {selectedWord ? (
                  <div
                    role="dialog"
                    aria-label={`Word helper for ${selectedWord.word}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-light-primary/40 bg-tint-vocabulary p-gutter-md"
                  >
                    <div>
                      <p className="font-mono text-mono-sm text-light-primary">
                        🇹🇷 WORD HELPER
                      </p>
                      <p className="mt-0.5 font-headline text-title-lg text-on-tint">
                        {selectedWord.word}{' '}
                        <span className="font-body text-light-primary">
                          = {selectedWord.turkish}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void speak(selectedWord.word)}
                        className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-light-primary px-3.5 font-label text-label-sm text-light-on-primary hover:bg-light-primary-container"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                        <span>Hear word</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedWord(null)}
                        aria-label="Close word helper"
                        className="inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-full border border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : null}

                {/* Storybook Text */}
                <p className="font-body text-lg leading-relaxed text-light-on-surface sm:text-xl sm:leading-9">
                  {renderHighlightedPageText(currentPage.textEn)}
                </p>

                {/* Turkish Translation Box (respects Yardım toggle) */}
                {turkishHelp ? (
                  <div className="rounded-lg border border-light-outline-variant bg-light-surface-container-low p-gutter-md">
                    <p className="font-mono text-mono-sm text-light-primary">
                      🇹🇷 TÜRKÇE DESTEK
                    </p>
                    <p className="mt-1 font-body text-body-md leading-relaxed text-light-on-surface-variant">
                      {currentPage.textTr}
                    </p>
                  </div>
                ) : null}

                {/* Quick Word Chips for this Page */}
                <div className="border-t border-light-outline-variant pt-gutter-sm">
                  <p className="mb-2 font-mono text-mono-sm text-light-on-surface-variant">
                    PAGE WORDS ({currentPage.keyWords.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {currentPage.keyWords.map((kw) => (
                      <button
                        key={kw.word}
                        type="button"
                        onClick={() => {
                          setSelectedWord(kw);
                          void speak(kw.word);
                        }}
                        className="min-h-9 cursor-pointer rounded-full border border-light-outline-variant bg-tint-vocabulary px-3.5 font-label text-label-sm text-on-tint transition-colors hover:border-light-primary"
                      >
                        🔊 {kw.word}
                        {turkishHelp ? ` · ${kw.turkish}` : ''}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Page Flip Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant pt-gutter-md">
                <button
                  type="button"
                  disabled={isFirstPage}
                  onClick={() => goToPage(pageIndex - 1)}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-4 font-label text-label-lg text-light-on-surface transition-colors hover:border-light-primary disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Previous Page</span>
                </button>

                {isLastPage ? (
                  <button
                    type="button"
                    onClick={handleFinishBook}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-light-tertiary px-5 font-label text-label-lg text-light-on-tertiary transition-colors hover:bg-light-tertiary-container"
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Finish Book</span>
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => goToPage(pageIndex + 1)}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-light-primary px-5 font-label text-label-lg text-light-on-primary transition-colors hover:bg-light-primary-container"
                  >
                    <span>Next Page</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
