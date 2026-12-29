import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { StudentPreferencesProvider } from '@/components/student/StudentPreferencesContext';
import { CertificatesView } from '@/components/student/CertificatesView';
import { MailboxModal, type MailboxCheerNote } from '@/components/student/MailboxModal';
import { SyncStatusPill } from '@/components/student/SyncStatusPill';
import { MemoryOutboxStore } from '@/lib/offline-queue';
import type { StudentProgressSnapshot } from '@/lib/gamification';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeSnapshot(overrides: Partial<StudentProgressSnapshot> = {}): StudentProgressSnapshot {
  return {
    grammarA1Completed: 0,
    grammarA2Completed: 0,
    grammarCompletedWorlds: [],
    grammarTotalCrowns: 0,
    vocabA1Mastered: 0,
    vocabTotalMastered: 0,
    vocabSetsStarted: 0,
    readingA1Completed: 0,
    readingA2Completed: 0,
    readingCompletedThemes: [],
    speakingRungsSaved: 0,
    speakingLaddersWithRecordings: 0,
    streakDays: 3,
    totalStarsEarned: 100,
    xp: 350,
    ...overrides,
  };
}

function renderWithPrefs(ui: React.ReactElement) {
  return render(<StudentPreferencesProvider>{ui}</StudentPreferencesProvider>);
}

describe('CertificatesView (Phase 3 Review Focus #5)', () => {
  it('renders locked A1 certificate with exact remaining counts when 19/24 A1 grammar units are completed', () => {
    const snapshot = makeSnapshot({
      grammarA1Completed: 19,
      vocabA1Mastered: 200,
      vocabTotalMastered: 200,
      readingA1Completed: 8,
      speakingLaddersWithRecordings: 6,
    });

    renderWithPrefs(
      <CertificatesView
        studentName="Ada"
        snapshot={snapshot}
        completionDate="2026-12-08"
      />,
    );

    const a1Section = document.querySelector('[data-certificate-level="A1"]') as HTMLElement;
    expect(a1Section).toBeTruthy();
    expect(within(a1Section).getByText(/A1 Mastery Certificate/i)).toBeTruthy();
    expect(within(a1Section).getByText(/19 \/ 20/)).toBeTruthy();
    expect(within(a1Section).getByText(/1 more needed/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Print A1 Certificate/i })).toBeNull();
  });

  it('renders unlocked A1 certificate with student name and working Print button at exact thresholds', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    const snapshot = makeSnapshot({
      grammarA1Completed: 20,
      vocabA1Mastered: 200,
      vocabTotalMastered: 200,
      readingA1Completed: 8,
      speakingLaddersWithRecordings: 6,
    });

    renderWithPrefs(
      <CertificatesView
        studentName="Ada"
        snapshot={snapshot}
        completionDate="2026-12-08"
      />,
    );

    expect(screen.getByText('Ada')).toBeTruthy();
    expect(screen.getByText(/2026-12-08/)).toBeTruthy();
    const printBtn = screen.getByRole('button', { name: /Print A1 Certificate/i });
    expect(printBtn).toBeTruthy();

    fireEvent.click(printBtn);
    expect(printSpy).toHaveBeenCalledTimes(1);
  });

  it('unlocks A2 certificate only when both A1 and A2 thresholds are met', () => {
    const a2Only = makeSnapshot({
      grammarA1Completed: 19,
      grammarA2Completed: 13,
      vocabA1Mastered: 200,
      vocabTotalMastered: 400,
      readingA1Completed: 8,
      readingA2Completed: 8,
      speakingLaddersWithRecordings: 12,
    });

    const { rerender } = renderWithPrefs(
      <CertificatesView studentName="Ada" snapshot={a2Only} completionDate="2026-12-08" />,
    );

    expect(screen.queryByRole('button', { name: /Print A2 Certificate/i })).toBeNull();

    const bothUnlocked = makeSnapshot({
      grammarA1Completed: 20,
      grammarA2Completed: 13,
      vocabA1Mastered: 200,
      vocabTotalMastered: 400,
      readingA1Completed: 8,
      readingA2Completed: 8,
      speakingLaddersWithRecordings: 12,
    });

    rerender(
      <StudentPreferencesProvider>
        <CertificatesView studentName="Ada" snapshot={bothUnlocked} completionDate="2026-12-08" />
      </StudentPreferencesProvider>,
    );

    expect(screen.getByRole('button', { name: /Print A1 Certificate/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Print A2 Certificate/i })).toBeTruthy();
  });
});

describe('MailboxModal', () => {
  it('renders adult cheers with sticker, note, bonus stars and marks them seen', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const onMarkedSeen = vi.fn();
    const notes: MailboxCheerNote[] = [
      {
        id: 'rec-1',
        ladderId: 'hobbies',
        rungIndex: 2,
        promptText: 'What do you like drawing?',
        adultFeedbackNote: 'Harika telaffuz, bayıldım!',
        adultSticker: '🌟',
        bonusStarsAwarded: 10,
        feedbackSeenByStudent: false,
        reviewedAt: '2026-12-08T10:00:00.000Z',
        reviewerName: 'Anne',
      },
    ];

    renderWithPrefs(
      <MailboxModal
        isOpen={true}
        onClose={() => {}}
        notes={notes}
        onNotesMarkedSeen={onMarkedSeen}
      />,
    );

    expect(screen.getByText(/Harika telaffuz, bayıldım!/)).toBeTruthy();
    expect(screen.getByText(/\+10/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Thank You/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/student/mailbox',
        expect.objectContaining({ method: 'POST' }),
      );
      expect(onMarkedSeen).toHaveBeenCalledWith(['rec-1']);
    });
  });
});

describe('SyncStatusPill', () => {
  it('explains when older offline activity cannot be linked to a student', async () => {
    const store = new MemoryOutboxStore();
    await store.enqueue({ id: 'old', kind: 'attempts', payload: { events: [] }, createdAt: Date.now(), attempts: 0 });
    renderWithPrefs(<SyncStatusPill store={store} />);
    await waitFor(() => expect(screen.getByText(/older offline activity needs help/i)).toBeTruthy());
  });
  it('shows Saved when online with empty outbox and Saving when Wi-Fi returns when items are queued', async () => {
    const emptyStore = new MemoryOutboxStore();
    const { unmount } = renderWithPrefs(<SyncStatusPill store={emptyStore} />);

    await waitFor(() => {
      expect(screen.getByText(/Saved/i)).toBeTruthy();
    });
    unmount();

    const queuedStore = new MemoryOutboxStore();
    await queuedStore.enqueue({
      id: 'evt-1',
      studentId: 'student-one',
      kind: 'attempts',
      payload: { events: [] },
      createdAt: Date.now(),
      attempts: 0,
    });

    renderWithPrefs(<SyncStatusPill store={queuedStore} />);
    await waitFor(() => {
      expect(screen.getByText(/Saving when Wi-Fi returns/i)).toBeTruthy();
    });
  });
});
