import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  resolveAudioClip,
  speakPhrase,
  resetAudioManifestCache,
  type AudioManifest,
} from '@/lib/voice-assist';

const sampleManifest: AudioManifest = {
  'en-US-AvaNeural': {
    'A bird can fly.': '/audio/en-US-AvaNeural/bird.mp3',
    'Good morning!': '/audio/en-US-AvaNeural/morning.mp3',
  },
  'en-US-AndrewNeural': {
    'A bird can fly.': '/audio/en-US-AndrewNeural/bird.mp3',
    'Only male clip.': '/audio/en-US-AndrewNeural/only-male.mp3',
  },
};

describe('voice-assist: resolveAudioClip', () => {
  it('resolves preferred voice clip for female and male voices', () => {
    expect(resolveAudioClip('A bird can fly.', 'female', sampleManifest)).toBe(
      '/audio/en-US-AvaNeural/bird.mp3',
    );
    expect(resolveAudioClip('A bird can fly.', 'male', sampleManifest)).toBe(
      '/audio/en-US-AndrewNeural/bird.mp3',
    );
  });

  it('falls back to alternate voice when preferred voice lacks the phrase', () => {
    expect(resolveAudioClip('Only male clip.', 'female', sampleManifest)).toBe(
      '/audio/en-US-AndrewNeural/only-male.mp3',
    );
    expect(resolveAudioClip('Good morning!', 'male', sampleManifest)).toBe(
      '/audio/en-US-AvaNeural/morning.mp3',
    );
  });

  it('normalizes extra leading, trailing, and internal whitespace', () => {
    expect(
      resolveAudioClip('   A   bird\t\ncan   fly.  ', 'female', sampleManifest),
    ).toBe('/audio/en-US-AvaNeural/bird.mp3');
  });

  it('returns null when phrase is missing or blank', () => {
    expect(resolveAudioClip('Unknown phrase here', 'female', sampleManifest)).toBeNull();
    expect(resolveAudioClip('   ', 'female', sampleManifest)).toBeNull();
  });
});

describe('voice-assist: speakPhrase', () => {
  const originalAudio = globalThis.Audio;
  const originalSpeechSynthesis = globalThis.speechSynthesis;
  const originalUtterance = globalThis.SpeechSynthesisUtterance;

  beforeEach(() => {
    resetAudioManifestCache();
  });

  afterEach(() => {
    globalThis.Audio = originalAudio;
    Object.defineProperty(globalThis, 'speechSynthesis', {
      value: originalSpeechSynthesis,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      value: originalUtterance,
      configurable: true,
      writable: true,
    });
    vi.restoreAllMocks();
  });

  it('plays neural audio clip with requested playbackRate and returns "clip"', async () => {
    const playSpy = vi.fn().mockResolvedValue(undefined);
    const pauseSpy = vi.fn();
    let createdSrc = '';
    let appliedRate = 0;

    class MockAudio {
      src: string;
      private _playbackRate = 1;
      currentTime = 0;
      play = playSpy;
      pause = pauseSpy;
      constructor(src: string) {
        this.src = src;
        createdSrc = src;
      }
      set playbackRate(val: number) {
        this._playbackRate = val;
        appliedRate = val;
      }
      get playbackRate() {
        return this._playbackRate;
      }
    }

    globalThis.Audio = MockAudio as unknown as typeof Audio;

    const result = await speakPhrase('A bird can fly.', {
      voice: 'female',
      rate: 0.75,
      manifest: sampleManifest,
    });

    expect(result).toBe('clip');
    expect(createdSrc).toBe('/audio/en-US-AvaNeural/bird.mp3');
    expect(appliedRate).toBe(0.75);
    expect(playSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back to speechSynthesis and returns "tts" when clip is absent', async () => {
    const speakSpy = vi.fn();
    const cancelSpy = vi.fn();

    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      voice: SpeechSynthesisVoice | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    Object.defineProperty(globalThis, 'speechSynthesis', {
      value: {
        speak: speakSpy,
        cancel: cancelSpy,
        getVoices: () => [],
      },
      configurable: true,
      writable: true,
    });
    Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
      value: MockUtterance,
      configurable: true,
      writable: true,
    });

    const result = await speakPhrase('Brand new sentence not in manifest.', {
      voice: 'male',
      rate: 0.9,
      manifest: sampleManifest,
    });

    expect(result).toBe('tts');
    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(speakSpy).toHaveBeenCalledTimes(1);
    const utteranceArg = speakSpy.mock.calls[0]?.[0] as MockUtterance;
    expect(utteranceArg.text).toBe('Brand new sentence not in manifest.');
    expect(utteranceArg.rate).toBe(0.9);
    expect(utteranceArg.lang).toBe('en-US');
  });

  it('returns "noop" when phrase is blank or no playback engine exists', async () => {
    Object.defineProperty(globalThis, 'speechSynthesis', {
      value: undefined,
      configurable: true,
      writable: true,
    });

    const blankResult = await speakPhrase('   ', {
      voice: 'female',
      rate: 1,
      manifest: sampleManifest,
    });
    expect(blankResult).toBe('noop');

    const noEngineResult = await speakPhrase('Missing phrase without TTS', {
      voice: 'female',
      rate: 1,
      manifest: sampleManifest,
    });
    expect(noEngineResult).toBe('noop');
  });
});
