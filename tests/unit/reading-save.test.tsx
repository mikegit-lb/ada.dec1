import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { StudentPreferencesProvider } from '@/components/student/StudentPreferencesContext';
import { ReadingPlayer } from '@/components/reading/ReadingPlayer';
import { READING_PASSAGES } from '@/content/reading';
import { syncLessonAttempts } from '@/lib/lesson-sync';

vi.mock('@/lib/lesson-sync', () => ({ newLessonEventId: () => 'event-1', syncLessonAttempts: vi.fn() }));
vi.mock('@/components/exercises/ExerciseRunner', () => ({ ExerciseRunner: ({ onComplete }: { onComplete: (value: unknown) => void }) => <button onClick={() => onComplete({ answers: [], crowns: 3, stars: 5, correctCount: 1, totalCount: 1 })}>Finish quiz</button> }));

describe('reading quiz save', () => {
  it('shows a failed save and retries the same attempt', async () => {
    vi.mocked(syncLessonAttempts).mockResolvedValueOnce('error').mockResolvedValueOnce('synced');
    render(<StudentPreferencesProvider><ReadingPlayer passage={READING_PASSAGES[0]!} /></StudentPreferencesProvider>);
    fireEvent.click(screen.getByText('Finish quiz'));
    fireEvent.click(await screen.findByRole('button', { name: /retry saving/i }));
    expect(await screen.findByText(/quiz progress saved/i)).toBeInTheDocument();
    expect(vi.mocked(syncLessonAttempts).mock.calls[0]?.[0]).toEqual(vi.mocked(syncLessonAttempts).mock.calls[1]?.[0]);
  });
});
