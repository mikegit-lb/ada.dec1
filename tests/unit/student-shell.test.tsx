import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { StudentPreferencesProvider } from '@/components/student/StudentPreferencesContext';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { HomeHub } from '@/components/student/HomeHub';
import { LunaMascot, type LunaMood } from '@/components/luna/LunaMascot';

afterEach(() => {
  cleanup();
  if (typeof window.localStorage?.clear === 'function') {
    window.localStorage.clear();
  }
});

const EXPECTED_DESTINATIONS = [
  '/learn/grammar',
  '/learn/vocab',
  '/learn/books',
  '/learn/reading',
  '/learn/speaking',
  '/learn/games',
  '/learn/shop',
  '/learn/stickers',
  '/learn/break',
] as const;

describe('Student Shell (StudentTopBar + HomeHub + LunaMascot)', () => {
  it('toggles Turkish Helper state in StudentTopBar and updates bilingual hints in HomeHub', () => {
    render(
      <StudentPreferencesProvider>
        <StudentTopBar stars={42} streakDays={5} isDemo={true} />
        <HomeHub studentName="Ada" isDemo={true} stars={42} streakDays={5} />
      </StudentPreferencesProvider>,
    );

    const yardimButton = screen.getByRole('button', { name: /yardım/i });
    expect(yardimButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Dilbilgisi Haritası/i)).toBeInTheDocument();

    fireEvent.click(yardimButton);
    expect(yardimButton).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByText(/Dilbilgisi Haritası/i)).not.toBeInTheDocument();

    fireEvent.click(yardimButton);
    expect(yardimButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/Dilbilgisi Haritası/i)).toBeInTheDocument();
  });

  it('switches voice gender and cycles playback speed cleanly', () => {
    render(
      <StudentPreferencesProvider>
        <StudentTopBar stars={10} streakDays={2} isDemo={false} />
      </StudentPreferencesProvider>,
    );

    const voiceBtn = screen.getByRole('button', { name: /voice/i });
    expect(voiceBtn).toHaveTextContent(/girl/i);
    fireEvent.click(voiceBtn);
    expect(voiceBtn).toHaveTextContent(/boy/i);

    const speedBtn = screen.getByRole('button', { name: /speed/i });
    expect(speedBtn).toHaveTextContent('1×');
    fireEvent.click(speedBtn);
    expect(speedBtn).toHaveTextContent('0.75×');
    fireEvent.click(speedBtn);
    expect(speedBtn).toHaveTextContent('0.9×');
    fireEvent.click(speedBtn);
    expect(speedBtn).toHaveTextContent('1×');
  });

  it('renders all 8 student destination links and Today’s Adventure card', () => {
    render(
      <StudentPreferencesProvider>
        <HomeHub studentName="Ada" isDemo={true} stars={120} streakDays={7} />
      </StudentPreferencesProvider>,
    );

    expect(screen.getByText(/Today's Adventure/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Tap Köpük to hear a friendly greeting/i }),
    ).toBeInTheDocument();
    expect(screen.getByAltText(/Köpük the brown poodle/i)).toHaveAttribute(
      'src',
      '/images/kopuk-poodle.jpg',
    );

    const links = screen.getAllByRole('link');
    const hrefs = links.map((link) => link.getAttribute('href'));

    for (const expectedHref of EXPECTED_DESTINATIONS) {
      expect(hrefs).toContain(expectedHref);
    }
  });

  it('shows Demo badge when unauthenticated and contains ZERO adult/dashboard/admin strings', () => {
    const { container } = render(
      <StudentPreferencesProvider>
        <StudentTopBar stars={0} streakDays={0} isDemo={true} />
        <HomeHub isDemo={true} />
      </StudentPreferencesProvider>,
    );

    expect(screen.getAllByText(/Demo Mode/i).length).toBeGreaterThan(0);

    const topBar = container.querySelector('header');
    expect(topBar).not.toBeNull();
    const topBarText = (topBar?.textContent ?? '').toLowerCase();
    const fullText = (container.textContent ?? '').toLowerCase();

    const forbiddenTerms = ['admin', 'dashboard', 'parent', 'teacher', 'settings', 'adult'];
    for (const term of forbiddenTerms) {
      expect(topBarText).not.toContain(term);
      expect(fullText).not.toContain(term);
    }
  });

  it('renders LunaMascot across all 5 moods cleanly', () => {
    const moods: LunaMood[] = ['happy', 'thinking', 'celebrating', 'sleepy', 'cheering'];
    for (const mood of moods) {
      const { container, unmount } = render(<LunaMascot mood={mood} size={88} />);
      const svg = container.querySelector('svg');
      expect(svg).not.toBeNull();
      expect(svg).toHaveAttribute('data-mood', mood);
      expect(svg).toHaveAttribute('width', '88');
      unmount();
    }
  });

  it('renders Certificates link, Reward Milestone progress, and opens MailboxModal on clicking New Note', () => {
    render(
      <StudentPreferencesProvider>
        <HomeHub
          studentName="Ada"
          isDemo={false}
          stars={60}
          totalStarsEarned={60}
          unreadCheerCount={1}
          rewardMilestones={[{ id: 'm1', title: 'Ice Cream Trip', targetStars: 100 }]}
          mailboxNotes={[
            {
              id: 'rec-1',
              ladderId: 'hobbies',
              rungIndex: 1,
              promptText: 'Do you like drawing?',
              adultFeedbackNote: 'So proud of you!',
              adultSticker: '🌟',
              bonusStarsAwarded: 5,
              feedbackSeenByStudent: false,
              reviewedAt: '2026-12-08T10:00:00Z',
            },
          ]}
        />
      </StudentPreferencesProvider>,
    );

    const links = screen.getAllByRole('link');
    expect(links.map((l) => l.getAttribute('href'))).toContain('/learn/certificates');
    expect(screen.getByText(/Ice Cream Trip/i)).toBeInTheDocument();

    const mailboxBtn = screen.getByRole('button', { name: /1 New Note/i });
    fireEvent.click(mailboxBtn);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/So proud of you!/i)).toBeInTheDocument();
  });
});
