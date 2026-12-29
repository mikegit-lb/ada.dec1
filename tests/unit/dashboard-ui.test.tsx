import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { DashboardOverview } from '@/lib/dashboard-service';
import { SpeakingReviewTab } from '@/components/dashboard/SpeakingReviewTab';
import { FocusRewardsTab } from '@/components/dashboard/FocusRewardsTab';
import { PrintableReport } from '@/components/dashboard/PrintableReport';
import { DashboardClient } from '@/components/dashboard/DashboardClient';

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});
const mockGetCurrentActor = vi.fn();

vi.mock('next/navigation', () => ({
  redirect: (url: string) => mockRedirect(url),
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock('@/lib/auth/session', () => ({
  getCurrentActor: () => mockGetCurrentActor(),
}));

import DashboardLayout from '@/app/dashboard/layout';

const SAMPLE_OVERVIEW: DashboardOverview = {
  courseId: 'luna-a1-a2',
  student: {
    id: 'student-ada-1',
    displayName: 'Ada',
    studentCode: 'ADA-2026',
    starsBalance: 140,
    totalStarsEarned: 260,
    xp: 640,
    streakDays: 5,
    lastActiveDate: '2026-12-08',
  },
  generatedAt: '2026-12-08T12:00:00.000Z',
  a1Percent: 45,
  a2Percent: 12,
  wordsMastered: 80,
  wordsInProgress: 50,
  srsDistribution: { unseen: 370, box1: 15, box2: 15, box3: 10, box4: 10, box5: 80 },
  streakDays: 5,
  weeklyActivityMinutes: 35,
  unreviewedRecordingsCount: 1,
  grammarWorlds: [],
  grammarGrid: [
    {
      unitId: 'u25',
      slug: 'past-simple-regular',
      order: 25,
      world: 5,
      level: 'A2',
      titleEn: 'Past Simple — Regular Verbs',
      titleTr: 'Geçmiş Zaman',
      emoji: '📝',
      status: 'completed',
      crowns: 3,
      bestScore: 100,
      attempts: 1,
      completedAt: '2026-12-08T10:00:00.000Z',
    },
  ],
  vocabSets: [
    {
      setId: 's01',
      order: 1,
      titleEn: 'Morning & Daily Routine',
      titleTr: 'Sabah ve Günlük Rutin',
      emoji: '🌅',
      totalWords: 20,
      unseenCount: 5,
      sproutingCount: 5,
      bloomingCount: 2,
      masteredCount: 8,
      learningCount: 7,
    },
  ],
  trickyWords: [],
  recordings: [
    {
      id: 'rec-1',
      ladderId: 'l01',
      ladderTitleEn: 'Hobbies',
      rungIndex: 1,
      promptText: 'Do you like drawing?',
      durationMs: 11000,
      sizeBytes: 22000,
      transcriptPreview: 'Yes I like drawing cats.',
      createdAt: '2026-12-06T12:00:00.000Z',
      expiresAt: '2026-12-16T12:00:00.000Z',
      audioDeletedAt: null,
      audioExpired: false,
      daysRemaining: 8,
      adultFeedbackNote: null,
      adultSticker: null,
      bonusStarsAwarded: 0,
      feedbackSeenByStudent: false,
      reviewedAt: null,
    },
    {
      id: 'rec-expired',
      ladderId: 'l02',
      ladderTitleEn: 'Food',
      rungIndex: 2,
      promptText: 'What is your favorite snack?',
      durationMs: 9000,
      sizeBytes: 18000,
      transcriptPreview: null,
      createdAt: '2026-11-20T12:00:00.000Z',
      expiresAt: '2026-11-30T12:00:00.000Z',
      audioDeletedAt: '2026-11-30T12:00:00.000Z',
      audioExpired: true,
      daysRemaining: 0,
      adultFeedbackNote: 'So proud of your clear voice!',
      adultSticker: '💖',
      bonusStarsAwarded: 10,
      feedbackSeenByStudent: true,
      reviewedAt: '2026-11-22T12:00:00.000Z',
    },
  ],
  readings: [],
  assignments: [
    {
      id: 'a-1',
      courseId: 'luna-a1-a2',
      topicType: 'grammar',
      topicId: 'present-perfect-vs-past-simple',
      titleEn: 'Present Perfect vs. Past Simple',
      titleTr: 'Present Perfect vs. Past Simple',
      note: 'Review -di/-miş guide',
      dueDate: null,
      completedAt: null,
      createdAt: '2026-12-07T12:00:00.000Z',
    },
  ],
  rewardMilestones: [
    {
      id: 'm-1',
      title: 'Weekend bookstore trip',
      targetStars: 200,
      claimedAt: null,
      createdAt: '2026-12-01T12:00:00.000Z',
      canClaim: true,
    },
  ],
  certificates: {
    a1: {
      level: 'A1',
      unlocked: false,
      grammarRemaining: 10,
      vocabRemaining: 120,
      readingRemaining: 8,
      speakingRemaining: 4,
      requiresA1Unlock: false,
      requirements: [],
      overallPercent: 45,
    },
    a2: {
      level: 'A2',
      unlocked: false,
      grammarRemaining: 12,
      vocabRemaining: 320,
      readingRemaining: 8,
      speakingRemaining: 10,
      requiresA1Unlock: true,
      requirements: [],
      overallPercent: 12,
    },
  },
  availableTopics: [
    {
      topicType: 'grammar',
      topicId: 'present-perfect-vs-past-simple',
      titleEn: '33. Present Perfect vs. Past Simple',
      titleTr: 'Present Perfect vs. Past Simple',
      level: 'A2',
    },
  ],
};

describe('Phase 4 Task 4: Parent & Teacher Portal UI & Guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('creates the first student from an empty parent dashboard and shows the student code', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === '/api/dashboard/students' && init?.method === 'POST') return { ok: true, json: async () => ({ studentId: 'student-ada-1' }) };
      if (url === '/api/dashboard/students') return { ok: true, json: async () => ({ students: [SAMPLE_OVERVIEW.student] }) };
      if (url.endsWith('/courses')) return { ok: true, json: async () => ({ courses: [{ courseId: 'luna-a1-a2' }] }) };
      if (url.endsWith('/overview')) return { ok: true, json: async () => SAMPLE_OVERVIEW };
      if (url.endsWith('/mistakes')) return { ok: true, json: async () => ({ mistakes: [] }) };
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<DashboardClient adult={{ userId: 'parent-1', role: 'parent', displayName: 'Elif', email: 'elif@example.com' }} initialStudents={[]} initialOverview={null} initialMistakes={[]} />);
    fireEvent.change(screen.getByPlaceholderText('e.g., Ada'), { target: { value: 'Ada' } });
    fireEvent.change(screen.getByPlaceholderText('e.g., 2468'), { target: { value: '2468' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Student Profile' }));
    await waitFor(() => expect(screen.getByRole('option', { name: /ADA-2026/ })).toBeTruthy());
    expect(fetchMock).toHaveBeenCalledWith('/api/dashboard/students', expect.objectContaining({ method: 'POST', body: JSON.stringify({ displayName: 'Ada', pin: '2468' }) }));
  });

  it('filters the adult overview and assignments to the selected course', async () => {
    const secondOverview = { ...SAMPLE_OVERVIEW, courseId: 'course-two', assignments: [] };
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/courses')) return { ok: true, json: async () => ({ courses: [{ courseId: 'luna-a1-a2' }, { courseId: 'course-two' }] }) };
      if (url.includes('/overview')) return { ok: true, json: async () => url.includes('course-two') ? secondOverview : SAMPLE_OVERVIEW };
      if (url.includes('/mistakes')) return { ok: true, json: async () => ({ mistakes: [] }) };
      if (url.endsWith('/assignments') && init?.method === 'POST') return { ok: true, json: async () => ({}) };
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<DashboardClient adult={{ userId: 'parent-1', role: 'parent', displayName: 'Elif', email: 'elif@example.com' }} initialStudents={[{ ...SAMPLE_OVERVIEW.student, relationship: 'parent' }]} initialOverview={SAMPLE_OVERVIEW} initialMistakes={[]} availableCourses={[{ id: 'luna-a1-a2', titleEn: 'Luna A1–A2' }, { id: 'course-two', titleEn: 'Course Two' }]} />);
    await screen.findByRole('option', { name: 'Course Two' });
    fireEvent.change(screen.getByLabelText('Select course'), { target: { value: 'course-two' } });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/overview?courseId=course-two')));
    fireEvent.click(await screen.findByRole('button', { name: 'Focus & Rewards' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pin Focus Topic' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/assignments'), expect.objectContaining({ body: expect.stringContaining('"courseId":"course-two"') })));
  });

  it('enrolls the selected student in a registered course', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/courses') && init?.method === 'POST') return { ok: true, json: async () => ({ enrollment: { courseId: 'course-two' } }) };
      if (url.endsWith('/courses')) return { ok: true, json: async () => ({ courses: [{ courseId: 'luna-a1-a2' }] }) };
      if (url.includes('/overview')) return { ok: true, json: async () => ({ ...SAMPLE_OVERVIEW, courseId: 'course-two' }) };
      if (url.includes('/mistakes')) return { ok: true, json: async () => ({ mistakes: [] }) };
      throw new Error(`Unexpected request: ${url}`);
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<DashboardClient adult={{ userId: 'parent-1', role: 'parent', displayName: 'Elif', email: 'elif@example.com' }} initialStudents={[{ ...SAMPLE_OVERVIEW.student, relationship: 'parent' }]} initialOverview={SAMPLE_OVERVIEW} initialMistakes={[]} availableCourses={[{ id: 'luna-a1-a2', titleEn: 'Luna A1–A2' }, { id: 'course-two', titleEn: 'Course Two' }]} />);
    fireEvent.change(screen.getByLabelText('Course to add'), { target: { value: 'course-two' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add course' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/dashboard/students/student-ada-1/courses', expect.objectContaining({ method: 'POST', body: JSON.stringify({ courseId: 'course-two' }) })));
    await waitFor(() => expect((screen.getByLabelText('Select course') as HTMLSelectElement).value).toBe('course-two'));
  });

  it('redirects unauthenticated users to /login and student sessions to / (Review Focus #5)', async () => {
    mockGetCurrentActor.mockResolvedValueOnce(null);
    await expect(
      DashboardLayout({ children: <div>Portal</div> }),
    ).rejects.toThrow('NEXT_REDIRECT:/login');

    mockGetCurrentActor.mockResolvedValueOnce({
      kind: 'student',
      studentId: 'student-ada-1',
      displayName: 'Ada',
      studentCode: 'ADA-2026',
    });
    await expect(
      DashboardLayout({ children: <div>Portal</div> }),
    ).rejects.toThrow('NEXT_REDIRECT:/');

    mockGetCurrentActor.mockResolvedValueOnce({
      kind: 'adult',
      userId: 'parent-1',
      role: 'parent',
      displayName: 'Elif',
      email: 'elif@example.com',
    });
    const allowed = await DashboardLayout({ children: <div>Portal</div> });
    expect(allowed).toBeTruthy();
  });

  it('renders active audio player + countdown, expired preservation state without broken <audio>, and submits feedback', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ recordingId: 'rec-1', starsAdded: 10, bonusStarsAwarded: 10 }),
    });
    vi.stubGlobal('fetch', fetchMock);
    const onRefresh = vi.fn().mockResolvedValue(undefined);

    const { container } = render(
      <SpeakingReviewTab
        studentId="student-ada-1"
        recordings={SAMPLE_OVERVIEW.recordings}
        onRefresh={onRefresh}
      />,
    );

    // Active clip renders authenticated <audio> and countdown
    const audioEls = container.querySelectorAll('audio');
    expect(audioEls).toHaveLength(1);
    expect(audioEls[0]?.getAttribute('src')).toBe('/api/recordings/rec-1/audio');
    expect(screen.getByText('Deletes in 8 days')).toBeTruthy();

    // Expired clip renders notice WITHOUT broken <audio> while preserving saved feedback & sticker
    expect(screen.getAllByText(/Audio expired after 10 days/i).length).toBeGreaterThan(0);
    expect(screen.getByText('So proud of your clear voice!')).toBeTruthy();

    // Submit feedback on active recording
    const noteInput = container.querySelector('#note-rec-1') as HTMLInputElement;
    const starsInput = container.querySelector('#stars-rec-1') as HTMLInputElement;
    fireEvent.change(noteInput, { target: { value: 'Wonderful full sentence!' } });
    fireEvent.change(starsInput, { target: { value: '10' } });

    const submitButtons = screen.getAllByRole('button', { name: /Send Sticker & Note/i });
    fireEvent.click(submitButtons[0]!);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/dashboard/students/student-ada-1/recordings/rec-1/feedback',
        expect.objectContaining({ method: 'POST' }),
      );
    });
    expect(onRefresh).toHaveBeenCalled();
  });

  it('renders Focus Topics, Reward Milestones, Pair Child Device action, and CSV download link', () => {
    render(
      <>
        <FocusRewardsTab
          overview={SAMPLE_OVERVIEW}
          onRefresh={vi.fn().mockResolvedValue(undefined)}
          onStudentCreated={vi.fn().mockResolvedValue(undefined)}
        />
        <PrintableReport overview={SAMPLE_OVERVIEW} mistakes={[]} />
      </>,
    );

    expect(screen.getByText('Present Perfect vs. Past Simple')).toBeTruthy();
    expect(screen.getByText('Weekend bookstore trip')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Pair Child's Device/i }),
    ).toBeTruthy();

    const csvLink = screen.getByRole('link', { name: /Download CSV Report/i });
    expect(csvLink.getAttribute('href')).toBe(
      '/api/dashboard/students/student-ada-1/export.csv',
    );

    expect(screen.getByLabelText('Printable Progress Report')).toBeTruthy();
  });
});
