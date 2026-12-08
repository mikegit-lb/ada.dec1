export type VoiceGender = 'female' | 'male';

export type SpeechRate = 0.75 | 0.9 | 1;

export type AudioManifest = Record<string, Record<string, string>>;

export type SpeakResult = 'clip' | 'tts' | 'noop';

export interface SpeakPhraseOptions {
  voice: VoiceGender;
  rate: SpeechRate;
  manifest?: AudioManifest | null;
}

export const VOICE_MAP: Readonly<Record<VoiceGender, string>> = {
  female: 'en-US-AvaNeural',
  male: 'en-US-AndrewNeural',
};

export const SPEECH_RATES: readonly SpeechRate[] = [0.75, 0.9, 1];

let cachedManifestPromise: Promise<AudioManifest | null> | null = null;
let activeAudio: HTMLAudioElement | null = null;

export function normalizePhrase(phrase: string): string {
  return phrase.trim().replace(/\s+/g, ' ');
}

function findInVoiceBucket(
  normalized: string,
  bucket: Record<string, string> | undefined,
): string | null {
  if (!bucket) {
    return null;
  }

  const direct = bucket[normalized];
  if (typeof direct === 'string' && direct.length > 0) {
    return direct;
  }

  const lowerTarget = normalized.toLowerCase();
  for (const [key, value] of Object.entries(bucket)) {
    if (normalizePhrase(key).toLowerCase() === lowerTarget && value.length > 0) {
      return value;
    }
  }

  return null;
}

export function resolveAudioClip(
  phrase: string,
  voice: VoiceGender,
  manifest: AudioManifest,
): string | null {
  const normalized = normalizePhrase(phrase);
  if (normalized.length === 0) {
    return null;
  }

  const preferredKey = VOICE_MAP[voice];
  const alternateKey = VOICE_MAP[voice === 'female' ? 'male' : 'female'];

  const preferredHit = findInVoiceBucket(normalized, manifest[preferredKey]);
  if (preferredHit) {
    return preferredHit;
  }

  return findInVoiceBucket(normalized, manifest[alternateKey]);
}

export function resetAudioManifestCache(): void {
  cachedManifestPromise = null;
}

export async function loadAudioManifest(): Promise<AudioManifest | null> {
  if (cachedManifestPromise) {
    return cachedManifestPromise;
  }

  if (typeof fetch !== 'function') {
    return null;
  }

  cachedManifestPromise = fetch('/audio/manifest.json')
    .then(async (response) => {
      if (!response.ok) {
        return null;
      }
      const data: unknown = await response.json();
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        return data as AudioManifest;
      }
      return null;
    })
    .catch(() => null);

  return cachedManifestPromise;
}

export function stopSpeech(): void {
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // Ignore audio element stop errors in non-browser environments.
    }
    activeAudio = null;
  }

  if (typeof globalThis.speechSynthesis !== 'undefined') {
    try {
      globalThis.speechSynthesis.cancel();
    } catch {
      // Ignore speechSynthesis cancel errors.
    }
  }
}

function pickSynthesisVoice(
  voices: SpeechSynthesisVoice[],
  gender: VoiceGender,
): SpeechSynthesisVoice | null {
  const englishVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (englishVoices.length === 0) {
    return null;
  }

  const genderHints =
    gender === 'female'
      ? ['ava', 'aria', 'jenny', 'samantha', 'victoria', 'zira', 'female', 'woman', 'girl']
      : ['andrew', 'guy', 'david', 'alex', 'daniel', 'mark', 'male', 'man', 'boy'];

  const matched = englishVoices.find((v) => {
    const name = v.name.toLowerCase();
    return genderHints.some((hint) => name.includes(hint));
  });

  return matched ?? englishVoices[0] ?? null;
}

export async function speakPhrase(
  phrase: string,
  opts: SpeakPhraseOptions,
): Promise<SpeakResult> {
  const normalized = normalizePhrase(phrase);
  if (normalized.length === 0) {
    return 'noop';
  }

  const manifest =
    opts.manifest !== undefined ? opts.manifest : await loadAudioManifest();

  const clipUrl = manifest ? resolveAudioClip(normalized, opts.voice, manifest) : null;

  if (clipUrl && typeof globalThis.Audio === 'function') {
    stopSpeech();
    try {
      const audio = new globalThis.Audio(clipUrl);
      audio.playbackRate = opts.rate;
      activeAudio = audio;
      await audio.play();
      return 'clip';
    } catch {
      activeAudio = null;
      // Fall through to browser speechSynthesis fallback.
    }
  }

  const synth = globalThis.speechSynthesis;
  const UtteranceCtor = globalThis.SpeechSynthesisUtterance;

  if (synth && typeof UtteranceCtor === 'function') {
    try {
      synth.cancel();
      const utterance = new UtteranceCtor(normalized);
      utterance.lang = 'en-US';
      utterance.rate = opts.rate;

      if (typeof synth.getVoices === 'function') {
        const chosenVoice = pickSynthesisVoice(synth.getVoices(), opts.voice);
        if (chosenVoice) {
          utterance.voice = chosenVoice;
        }
      }

      synth.speak(utterance);
      return 'tts';
    } catch {
      return 'noop';
    }
  }

  return 'noop';
}

export const playPhrase = speakPhrase;
