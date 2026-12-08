// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  MemoryDraftStore,
  deleteLocalRecordingDraft,
  loadLocalRecordingDrafts,
  pickSupportedAudioMime,
  saveLocalRecordingDraft,
  useVoiceRecorder,
} from '@/lib/recorder';

class FakeMediaRecorder {
  static supportedMimes = new Set<string>(['audio/webm;codecs=opus']);
  static instances: FakeMediaRecorder[] = [];

  static isTypeSupported(mime: string): boolean {
    return FakeMediaRecorder.supportedMimes.has(mime);
  }

  state: 'inactive' | 'recording' | 'paused' = 'inactive';
  readonly mimeType: string;
  ondataavailable: ((ev: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  stopCalls = 0;

  constructor(_stream: MediaStream, options?: { mimeType?: string }) {
    this.mimeType = options?.mimeType ?? 'audio/webm';
    FakeMediaRecorder.instances.push(this);
  }

  start(): void {
    this.state = 'recording';
  }

  stop(): void {
    if (this.state === 'inactive') return;
    this.stopCalls += 1;
    this.state = 'inactive';
    this.ondataavailable?.({ data: new Blob(['fake-audio'], { type: this.mimeType }) });
    this.onstop?.();
  }
}

describe('pickSupportedAudioMime (Safari/iOS fallback)', () => {
  it('prefers audio/webm;codecs=opus when supported and falls back to audio/mp4 on Safari/iOS', () => {
    expect(
      pickSupportedAudioMime((m) => m === 'audio/webm;codecs=opus' || m === 'audio/mp4'),
    ).toBe('audio/webm;codecs=opus');

    // Safari/iOS: webm returns false, audio/mp4 returns true
    expect(pickSupportedAudioMime((m) => m === 'audio/mp4')).toBe('audio/mp4');

    // No supported MIME types
    expect(pickSupportedAudioMime(() => false)).toBeNull();
  });
});

describe('useVoiceRecorder mic permission & 60s auto-stop', () => {
  const originalMediaRecorder = globalThis.MediaRecorder;
  const originalMediaDevices = navigator.mediaDevices;
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    FakeMediaRecorder.instances = [];
    FakeMediaRecorder.supportedMimes = new Set(['audio/webm;codecs=opus']);
    Object.defineProperty(globalThis, 'MediaRecorder', {
      value: FakeMediaRecorder,
      configurable: true,
      writable: true,
    });
    URL.createObjectURL = vi.fn(() => 'blob:mock-audio-url');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(globalThis, 'MediaRecorder', {
      value: originalMediaRecorder,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(navigator, 'mediaDevices', {
      value: originalMediaDevices,
      configurable: true,
      writable: true,
    });
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
  });

  it('sets errorCode to mic_denied when getUserMedia rejects with NotAllowedError', async () => {
    const deniedErr = new DOMException('Permission denied', 'NotAllowedError');
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: vi.fn().mockRejectedValue(deniedErr),
      },
      configurable: true,
    });

    const { result } = renderHook(() => useVoiceRecorder());

    await act(async () => {
      await result.current.start();
    });

    expect(result.current.state).toBe('error');
    expect(result.current.errorCode).toBe('mic_denied');
  });

  it('sets errorCode to unsupported when browser has no supported MIME type', async () => {
    FakeMediaRecorder.supportedMimes = new Set();
    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: vi.fn(),
      },
      configurable: true,
    });

    const { result } = renderHook(() => useVoiceRecorder());

    await act(async () => {
      await result.current.start();
    });

    expect(result.current.state).toBe('error');
    expect(result.current.errorCode).toBe('unsupported');
  });

  it('auto-stops cleanly at 60,000 ms and produces a valid recorded clip', async () => {
    vi.useFakeTimers();
    const stopTrack = vi.fn();
    const fakeStream = {
      getTracks: () => [{ stop: stopTrack }],
    } as unknown as MediaStream;

    Object.defineProperty(navigator, 'mediaDevices', {
      value: {
        getUserMedia: vi.fn().mockResolvedValue(fakeStream),
      },
      configurable: true,
    });

    const { result } = renderHook(() => useVoiceRecorder({ maxDurationMs: 60_000 }));

    await act(async () => {
      await result.current.start();
    });
    expect(result.current.state).toBe('recording');
    expect(FakeMediaRecorder.instances).toHaveLength(1);

    await act(async () => {
      vi.advanceTimersByTime(60_000);
    });

    expect(FakeMediaRecorder.instances[0]?.stopCalls).toBe(1);
    expect(result.current.state).toBe('recorded');
    expect(result.current.durationMs).toBeLessThanOrEqual(60_000);
    expect(result.current.audioBlob).not.toBeNull();
    expect(result.current.audioUrl).toBe('blob:mock-audio-url');
    expect(stopTrack).toHaveBeenCalledTimes(1);
  });
});

describe('local recording draft helpers', () => {
  it('saves, loads, and deletes local recording drafts cleanly', async () => {
    const store = new MemoryDraftStore();
    await saveLocalRecordingDraft(
      {
        id: 'draft-1',
        ladderId: 'hobbies',
        rungIndex: 1,
        promptText: 'Do you like drawing?',
        mimeType: 'audio/mp4',
        durationMs: 4200,
        blob: new Blob(['voice-bytes'], { type: 'audio/mp4' }),
        createdAt: 1700000000000,
      },
      store,
    );

    const loaded = await loadLocalRecordingDrafts(store);
    expect(loaded).toHaveLength(1);
    expect(loaded[0]?.id).toBe('draft-1');
    expect(loaded[0]?.mimeType).toBe('audio/mp4');

    await deleteLocalRecordingDraft('draft-1', store);
    await expect(loadLocalRecordingDrafts(store)).resolves.toHaveLength(0);
  });
});
