import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { StudentPreferencesProvider } from '@/components/student/StudentPreferencesContext';
import { VOCAB_SETS, getWordsBySetId } from '@/content/vocabulary';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

vi.mock('@/lib/learner-course', async () => {
  const { getCoursePackage } = await import('@/content/courses/registry');
  return { getCourseForPage: async () => ({ course: getCoursePackage('luna-a1-a2')!, isDemo: false }) };
});

import VocabGardenPage from '@/app/learn/vocab/VocabGardenClient';
import VocabSetPage, { generateStaticParams } from '@/app/learn/vocab/[setId]/page';
import { syncVocabReviewBatch } from '@/app/learn/vocab/vocab-progress-client';

afterEach(() => {
  cleanup();
  pushMock.mockReset();
  vi.restoreAllMocks();
  if (typeof window.localStorage?.clear === 'function') {
    window.localStorage.clear();
  }
});

describe('500-Word Garden & Vocab Session Pages', () => {
  it('renders the 500-Word Garden hub with mastery ring, Review Due Words CTA, and all 25 themed sets', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'Authentication required' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(
      <StudentPreferencesProvider>
        <VocabGardenPage />
      </StudentPreferencesProvider>,
    );

    expect(screen.getByRole('heading', { name: /500-Word Garden/i })).toBeInTheDocument();
    expect(screen.getByTestId('vocab-mastery-ring')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Review Due Words/i })).toHaveAttribute(
      'href',
      '/learn/vocab/due',
    );

    // Every one of the 25 sets must render and link to /learn/vocab/[setId]
    for (const set of VOCAB_SETS) {
      expect(screen.getByRole('heading', { name: set.titleEn })).toBeInTheDocument();
    }

    const setLinks = screen
      .getAllByRole('link')
      .filter((link) => link.getAttribute('href')?.startsWith('/learn/vocab/set-'));
    expect(setLinks).toHaveLength(25);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/student/progress',
        expect.objectContaining({ method: 'GET' }),
      );
    });
  });

  it('loads signed-in SRS progress and computes due word counts on the Garden hub', async () => {
    const pastIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    const futureIso = new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString();

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          studentName: 'Ada',
          starsBalance: 42,
          streakDays: 5,
          vocabSrs: [
            {
              wordId: 'v01-01',
              box: 1,
              correctCount: 1,
              wrongCount: 0,
              nextReviewAt: pastIso,
              lastReviewedAt: pastIso,
            },
            {
              wordId: 'v01-02',
              box: 5,
              correctCount: 6,
              wrongCount: 0,
              nextReviewAt: futureIso,
              lastReviewedAt: pastIso,
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(
      <StudentPreferencesProvider>
        <VocabGardenPage />
      </StudentPreferencesProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Ada')).toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /Review Due Words \(1\)/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Review Due Words \(1\)/i }));
    expect(pushMock).toHaveBeenCalledWith('/learn/vocab/due');
  });

  it('generates static params for all 25 sets plus due review route', () => {
    const params = generateStaticParams();
    expect(params).toHaveLength(26);
    expect(params.some((p) => p.setId === 'due')).toBe(true);
    for (const set of VOCAB_SETS) {
      expect(params.some((p) => p.setId === set.id)).toBe(true);
    }
  });

  it('wires VOCAB_WORDS for a themed set into VocabSessionPlayer on /learn/vocab/[setId]', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'Authentication required' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const targetSet = VOCAB_SETS[0]!;
    const setWords = getWordsBySetId(targetSet.id);

    const pageElement = await VocabSetPage({
      params: Promise.resolve({ setId: targetSet.id }),
    });

    render(<StudentPreferencesProvider>{pageElement}</StudentPreferencesProvider>);

    expect(screen.getByRole('heading', { name: targetSet.titleEn })).toBeInTheDocument();
    expect(screen.getByText(/See & Hear/i)).toBeInTheDocument();
    // First word from Set 1 should be displayed in Stage 1 Flashcard
    expect(screen.getByRole('heading', { name: setWords[0]!.word })).toBeInTheDocument();
    expect(screen.getByText(setWords[0]!.turkish)).toBeInTheDocument();
    expect(screen.getByText(setWords[0]!.exampleEn)).toBeInTheDocument();

    // Advancing shows the second word from Set 1
    fireEvent.click(screen.getByRole('button', { name: /Next Word/i }));
    expect(screen.getByRole('heading', { name: setWords[1]!.word })).toBeInTheDocument();
  });

  it('renders /learn/vocab/due using due words across all 500 words', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'Authentication required' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const pageElement = await VocabSetPage({
      params: Promise.resolve({ setId: 'due' }),
    });

    render(<StudentPreferencesProvider>{pageElement}</StudentPreferencesProvider>);

    expect(screen.getByRole('heading', { name: /Due Words Review/i })).toBeInTheDocument();
    expect(screen.getByText(/See & Hear/i)).toBeInTheDocument();
  });

  it('syncs vocab reviews to POST /api/student/vocab-review and handles 401 Demo fallback cleanly', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const outcome = await syncVocabReviewBatch({
      isDemo: false,
      studentId: 'student-one',
      reviews: [
        {
          clientEventId: 'evt-1',
          wordId: 'v01-01',
          wasCorrect: true,
          reviewedAt: new Date().toISOString(),
        },
      ],
    });

    expect(outcome).toBe('synced');
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/student/vocab-review',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Luna-Student-Id': 'student-one' },
      }),
    );

    const onDemoFallback = vi.fn();
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const demoOutcome = await syncVocabReviewBatch({
      isDemo: false,
      studentId: 'student-one',
      onDemoFallback,
      reviews: [
        {
          clientEventId: 'evt-2',
          wordId: 'v01-02',
          wasCorrect: false,
          reviewedAt: new Date().toISOString(),
        },
      ],
    });

    expect(demoOutcome).toBe('queued');
    expect(onDemoFallback).not.toHaveBeenCalled();
  });
});
