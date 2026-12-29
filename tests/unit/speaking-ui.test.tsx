import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { SPEAKING_LADDERS } from '@/content/speaking';
import { StudentPreferencesProvider } from '@/components/student/StudentPreferencesContext';
import { CourseProvider } from '@/components/courses/CourseContext';
import {
  SpeakingLadderPlayer,
  type SavedRecordingSummary,
} from '@/components/speaking/SpeakingLadderPlayer';
import type { UseVoiceRecorderResult } from '@/lib/recorder';

const speakMock = vi.fn().mockResolvedValue({ source: 'tts', voice: 'en-US-AvaNeural' });

vi.mock('@/lib/voice-assist', async () => {
  const actual = await vi.importActual<typeof import('@/lib/voice-assist')>('@/lib/voice-assist');
  return {
    ...actual,
    speakPhrase: (...args: unknown[]) => speakMock(...args),
  };
});

const mockRecorderState: UseVoiceRecorderResult = {
  state: 'idle',
  errorCode: undefined,
  durationMs: 0,
  level: 0,
  audioBlob: null,
  audioUrl: null,
  mimeType: null,
  start: vi.fn().mockResolvedValue(undefined),
  stop: vi.fn(),
  reset: vi.fn(),
};

const saveDraftMock = vi.fn().mockResolvedValue(undefined);
const deleteDraftMock = vi.fn().mockResolvedValue(undefined);
const enqueueOutboxMock = vi.fn().mockResolvedValue(undefined);

vi.mock('@/lib/recorder', async () => {
  const actual = await vi.importActual<typeof import('@/lib/recorder')>('@/lib/recorder');
  return {
    ...actual,
    useVoiceRecorder: () => mockRecorderState,
    saveLocalRecordingDraft: (...args: unknown[]) => saveDraftMock(...args),
    deleteLocalRecordingDraft: (...args: unknown[]) => deleteDraftMock(...args),
  };
});

vi.mock('@/lib/offline-queue', async () => {
  const actual = await vi.importActual<typeof import('@/lib/offline-queue')>(
    '@/lib/offline-queue',
  );
  return {
    ...actual,
    enqueueOutboxItem: (...args: unknown[]) => enqueueOutboxMock(...args),
  };
});

const hobbiesLadder = SPEAKING_LADDERS[0]!;

function renderPlayer(initialRecordings: SavedRecordingSummary[] = []) {
  return render(
    <StudentPreferencesProvider initialPreferences={{ turkishHelp: true }}>
      <SpeakingLadderPlayer
        ladder={hobbiesLadder}
        initialRecordings={initialRecordings}
      />
    </StudentPreferencesProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  speakMock.mockResolvedValue({ source: 'tts', voice: 'en-US-AvaNeural' });
  saveDraftMock.mockResolvedValue(undefined);
  deleteDraftMock.mockResolvedValue(undefined);
  enqueueOutboxMock.mockResolvedValue(undefined);
  mockRecorderState.state = 'idle';
  mockRecorderState.errorCode = undefined;
  mockRecorderState.durationMs = 0;
  mockRecorderState.level = 0;
  mockRecorderState.audioBlob = null;
  mockRecorderState.audioUrl = null;
  mockRecorderState.mimeType = null;
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('SpeakingLadderPlayer UI', () => {
  it('keeps demo recordings on the device without uploading', async () => {
    mockRecorderState.state = 'recorded';
    mockRecorderState.audioBlob = new Blob(['audio-bytes'], { type: 'audio/webm' });
    mockRecorderState.audioUrl = 'blob:demo-clip';
    mockRecorderState.durationMs = 4500;
    mockRecorderState.mimeType = 'audio/webm';
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<StudentPreferencesProvider><CourseProvider courseId="luna-a1-a2" isDemo={true}><SpeakingLadderPlayer ladder={hobbiesLadder} initialRecordings={[]} /></CourseProvider></StudentPreferencesProvider>);
    fireEvent.click(screen.getByRole('button', { name: /Save & Earn Stars/i }));
    expect(await screen.findByText(/unlocked in Demo Mode/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(enqueueOutboxMock).not.toHaveBeenCalled();
  });
  it('starts with Rung 1 unlocked and Rung 2 locked until saved or Free Practice enabled', () => {
    renderPlayer([]);

    const rung1Btn = screen.getByRole('button', { name: /Rung 1/i });
    const rung2Btn = screen.getByRole('button', { name: /Rung 2/i });

    expect(rung1Btn).not.toBeDisabled();
    expect(rung2Btn).toBeDisabled();
    expect(screen.getByText(hobbiesLadder.rungs[0].promptEn)).toBeInTheDocument();

    // Enabling Free Practice unlocks Rung 2 immediately
    const freePracticeToggle = screen.getByRole('button', { name: /Free Practice/i });
    fireEvent.click(freePracticeToggle);

    expect(rung2Btn).not.toBeDisabled();
    fireEvent.click(rung2Btn);
    expect(screen.getByText(hobbiesLadder.rungs[1].promptEn)).toBeInTheDocument();
  });

  it('reveals Turkish prompt, 2 sentence starters, and Hear Model Answer audio button in Need Help drawer', () => {
    renderPlayer([]);
    const rung1 = hobbiesLadder.rungs[0];

    // Listen to question calls speak with promptEn
    fireEvent.click(screen.getByRole('button', { name: /Listen to Question/i }));
    expect(speakMock).toHaveBeenCalledWith(rung1.promptEn, expect.any(Object));

    // Help drawer starts collapsed
    expect(screen.queryByText(rung1.starters[0])).not.toBeInTheDocument();

    // Open Need Help? / Yardım drawer
    fireEvent.click(screen.getByRole('button', { name: /Need Help\? \/ Yardım/i }));

    expect(screen.getByText(rung1.promptTr)).toBeInTheDocument();
    expect(screen.getByText(rung1.starters[0])).toBeInTheDocument();
    expect(screen.getByText(rung1.starters[1])).toBeInTheDocument();
    expect(screen.getByText(rung1.modelAnswerEn)).toBeInTheDocument();

    const hearModelBtn = screen.getByRole('button', { name: /Hear Model Answer/i });
    fireEvent.click(hearModelBtn);
    expect(speakMock).toHaveBeenCalledWith(rung1.modelAnswerEn, expect.any(Object));
  });

  it('saves draft, uploads to POST /api/recordings, deletes draft, and unlocks Rung 2 on 201', async () => {
    const fakeBlob = new Blob(['audio-bytes'], { type: 'audio/webm' });
    mockRecorderState.state = 'recorded';
    mockRecorderState.audioBlob = fakeBlob;
    mockRecorderState.audioUrl = 'blob:luna-test-clip';
    mockRecorderState.durationMs = 4500;
    mockRecorderState.mimeType = 'audio/webm';

    const futureExpiry = new Date(Date.now() + 9 * 24 * 60 * 60 * 1000).toISOString();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          recording: {
            id: 'rec-123',
            ladderId: hobbiesLadder.id,
            rungIndex: 1,
            promptText: hobbiesLadder.rungs[0].promptEn,
            durationMs: 4500,
            transcriptPreview: null,
            expiresAt: futureExpiry,
            audioDeletedAt: null,
            adultFeedbackNote: null,
            adultSticker: null,
            bonusStarsAwarded: 0,
            createdAt: new Date().toISOString(),
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderPlayer([]);

    const rung2Btn = screen.getByRole('button', { name: /Rung 2/i });
    expect(rung2Btn).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Save & Earn Stars/i }));

    await waitFor(() => {
      expect(saveDraftMock).toHaveBeenCalledTimes(1);
      expect(fetchSpy).toHaveBeenCalledWith(
        '/api/recordings',
        expect.objectContaining({ method: 'POST' }),
      );
      expect(deleteDraftMock).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Rung 2/i })).not.toBeDisabled();
      expect(screen.getByRole('button', { name: /Next: Rung 2/i })).toBeInTheDocument();
    });

    const audioEl = document.querySelector('audio[src="/api/recordings/rec-123/audio"]');
    expect(audioEl).not.toBeNull();
  });

  it('shows Audio expired after 10 days badge while preserving adult sticker, note, and bonus stars', () => {
    const expiredRecording: SavedRecordingSummary = {
      id: 'rec-expired-1',
      ladderId: hobbiesLadder.id,
      rungIndex: 1,
      promptText: hobbiesLadder.rungs[0].promptEn,
      durationMs: 6200,
      transcriptPreview: 'Yes, I like drawing cats.',
      expiresAt: '2026-11-20T12:00:00.000Z',
      audioDeletedAt: '2026-11-21T03:00:00.000Z',
      adultFeedbackNote: 'Wonderful clear pronunciation, Ada!',
      adultSticker: '🌟',
      bonusStarsAwarded: 10,
      createdAt: '2026-11-10T12:00:00.000Z',
    };

    renderPlayer([expiredRecording]);

    // Rung 2 is unlocked because Rung 1 was completed even after audio expiry
    expect(screen.getByRole('button', { name: /Rung 2/i })).not.toBeDisabled();

    // Expired badge is displayed, no broken audio tag for expired clip
    expect(screen.getByText(/Audio expired after 10 days/i)).toBeInTheDocument();
    expect(
      document.querySelector('audio[src="/api/recordings/rec-expired-1/audio"]'),
    ).toBeNull();

    // Adult sticker, note, and bonus stars remain preserved
    expect(screen.getByText('🌟')).toBeInTheDocument();
    expect(screen.getByText('Wonderful clear pronunciation, Ada!')).toBeInTheDocument();
    expect(screen.getByText(/\+10/)).toBeInTheDocument();
  });

  it('shows a friendly bilingual mic-permission guide when microphone access is denied', () => {
    mockRecorderState.state = 'error';
    mockRecorderState.errorCode = 'mic_denied';

    renderPlayer([]);

    expect(screen.getByText(/Microphone Permission Needed/i)).toBeInTheDocument();
    expect(screen.getByText(/Mikrofon İzni Gerekli/i)).toBeInTheDocument();
  });
});
