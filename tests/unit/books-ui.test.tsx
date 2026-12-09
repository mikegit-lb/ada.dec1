import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { StudentPreferencesProvider } from '@/components/student/StudentPreferencesContext';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import {
  ResourceBankBrowser,
  STORYBOOKS_READ_STORAGE_KEY,
} from '@/components/books/ResourceBankBrowser';
import { StorybookReader } from '@/components/books/StorybookReader';
import { STORYBOOKS } from '@/content/storybooks';

const memoryStorage = new Map<string, string>();

beforeEach(() => {
  memoryStorage.clear();
  if (typeof window.localStorage?.getItem !== 'function') {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (key: string) => memoryStorage.get(key) ?? null,
        setItem: (key: string, value: string) => {
          memoryStorage.set(key, String(value));
        },
        removeItem: (key: string) => {
          memoryStorage.delete(key);
        },
        clear: () => {
          memoryStorage.clear();
        },
      },
    });
  }
});

afterEach(() => {
  cleanup();
  if (typeof window.localStorage?.clear === 'function') {
    window.localStorage.clear();
  }
});

describe('Resource Bank & Storybook Reader UI', () => {
  it('renders all 15 storybooks and filters cleanly by level and search query', () => {
    render(
      <StudentPreferencesProvider>
        <ResourceBankBrowser books={STORYBOOKS} />
      </StudentPreferencesProvider>,
    );

    expect(screen.getByText('15 STORYBOOKS')).toBeInTheDocument();
    expect(screen.getByText("Köpük's Big Park Adventure")).toBeInTheDocument();
    expect(
      screen.getByText('Köpük and the Midnight Starlight Parade'),
    ).toBeInTheDocument();

    // Filter to A2 only (7 books)
    fireEvent.click(screen.getByRole('button', { name: /A2 Explorer/i }));
    expect(
      screen.queryByText("Köpük's Big Park Adventure"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText('The Mystery of the Missing Library Key'),
    ).toBeInTheDocument();

    // Reset to All and search for Cappadocia
    fireEvent.click(screen.getByRole('button', { name: /All Levels/i }));
    fireEvent.change(screen.getByLabelText(/Search storybooks/i), {
      target: { value: 'Cappadocia' },
    });
    expect(
      screen.getByText('The Little Balloon Over Cappadocia'),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('The Mystery of the Missing Library Key'),
    ).not.toBeInTheDocument();
  });

  it('flips pages, opens tap-to-translate Word Helper, respects Yardım toggle, and marks book read', () => {
    const book = STORYBOOKS[0]!;
    const nextBook = STORYBOOKS[1]!;

    render(
      <StudentPreferencesProvider>
        <StudentTopBar />
        <StorybookReader book={book} nextBook={nextBook} />
      </StudentPreferencesProvider>,
    );

    expect(screen.getByText(/PAGE 1 OF 5/i)).toBeInTheDocument();
    expect(screen.getByText('Sunny Morning')).toBeInTheDocument();
    expect(screen.getByText(/TÜRKÇE DESTEK/i)).toBeInTheDocument();

    // Tap animated Köpük scene to trigger interactive jump & speech bubble
    const sceneBtn = screen.getByRole('button', {
      name: /Animated storybook scene for Sunny Morning/i,
    });
    fireEvent.click(sceneBtn);
    expect(screen.getByText(/Let’s read!/i)).toBeInTheDocument();

    // Tap highlighted keyWord to open Word Helper dialog
    const curlyBtn = screen.getByRole('button', { name: /^curly$/i });
    fireEvent.click(curlyBtn);
    expect(screen.getByRole('dialog')).toHaveTextContent(/kıvırcık/i);

    // Toggle Turkish helper off
    fireEvent.click(screen.getByRole('button', { name: /yardım/i }));
    expect(screen.queryByText(/TÜRKÇE DESTEK/i)).not.toBeInTheDocument();

    // Advance through pages 2 -> 5 and finish book
    fireEvent.click(screen.getByRole('button', { name: /Next Page/i }));
    expect(screen.getByText(/PAGE 2 OF 5/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: '5' }));
    expect(screen.getByText(/PAGE 5 OF 5/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Finish Book/i }));
    expect(screen.getByText(/STORYBOOK FINISHED/i)).toBeInTheDocument();
    expect(screen.getByText(book.moralEn)).toBeInTheDocument();

    const stored = JSON.parse(
      window.localStorage.getItem(STORYBOOKS_READ_STORAGE_KEY) ?? '[]',
    ) as string[];
    expect(stored).toContain(book.id);
  });
});
