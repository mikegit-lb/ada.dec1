'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  SPEECH_RATES,
  speakPhrase,
  type SpeakResult,
  type SpeechRate,
  type VoiceGender,
} from '@/lib/voice-assist';

const STORAGE_KEY = 'luna_student_prefs_v3';

export interface StudentPreferencesState {
  turkishHelp: boolean;
  voice: VoiceGender;
  rate: SpeechRate;
}

export interface StudentPreferencesContextValue extends StudentPreferencesState {
  toggleTurkishHelp: () => void;
  setTurkishHelp: (enabled: boolean) => void;
  setVoice: (voice: VoiceGender) => void;
  toggleVoice: () => void;
  setRate: (rate: SpeechRate) => void;
  cycleRate: () => void;
  speak: (text: string) => Promise<SpeakResult>;
}

const DEFAULT_PREFS: StudentPreferencesState = {
  turkishHelp: true,
  voice: 'female',
  rate: 1,
};

const StudentPreferencesContext = createContext<StudentPreferencesContextValue | null>(
  null,
);

function isVoiceGender(value: unknown): value is VoiceGender {
  return value === 'female' || value === 'male';
}

function isSpeechRate(value: unknown): value is SpeechRate {
  return value === 0.75 || value === 0.9 || value === 1;
}

function readStoredPreferences(): Partial<StudentPreferencesState> | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }
    const record = parsed as Record<string, unknown>;
    const result: Partial<StudentPreferencesState> = {};
    if (typeof record.turkishHelp === 'boolean') {
      result.turkishHelp = record.turkishHelp;
    }
    if (isVoiceGender(record.voice)) {
      result.voice = record.voice;
    }
    if (isSpeechRate(record.rate)) {
      result.rate = record.rate;
    }
    return result;
  } catch {
    return null;
  }
}

export interface StudentPreferencesProviderProps {
  children: ReactNode;
  initialPreferences?: Partial<StudentPreferencesState>;
}

export function StudentPreferencesProvider({
  children,
  initialPreferences,
}: StudentPreferencesProviderProps) {
  const [turkishHelp, setTurkishHelp] = useState<boolean>(
    initialPreferences?.turkishHelp ?? DEFAULT_PREFS.turkishHelp,
  );
  const [voice, setVoice] = useState<VoiceGender>(
    initialPreferences?.voice ?? DEFAULT_PREFS.voice,
  );
  const [rate, setRate] = useState<SpeechRate>(
    initialPreferences?.rate ?? DEFAULT_PREFS.rate,
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readStoredPreferences();
    if (stored) {
      if (stored.turkishHelp !== undefined) {
        setTurkishHelp(stored.turkishHelp);
      }
      if (stored.voice !== undefined) {
        setVoice(stored.voice);
      }
      if (stored.rate !== undefined) {
        setRate(stored.rate);
      }
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') {
      return;
    }
    try {
      const payload: StudentPreferencesState = { turkishHelp, voice, rate };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota / privacy mode errors.
    }
  }, [hydrated, turkishHelp, voice, rate]);

  const toggleTurkishHelp = useCallback(() => {
    setTurkishHelp((prev) => !prev);
  }, []);

  const toggleVoice = useCallback(() => {
    setVoice((prev) => (prev === 'female' ? 'male' : 'female'));
  }, []);

  const cycleRate = useCallback(() => {
    setRate((prev) => {
      const idx = SPEECH_RATES.indexOf(prev);
      const nextIdx = (idx + 1) % SPEECH_RATES.length;
      return SPEECH_RATES[nextIdx] ?? 1;
    });
  }, []);

  const speak = useCallback(
    (text: string): Promise<SpeakResult> => speakPhrase(text, { voice, rate }),
    [voice, rate],
  );

  const value = useMemo<StudentPreferencesContextValue>(
    () => ({
      turkishHelp,
      toggleTurkishHelp,
      setTurkishHelp,
      voice,
      setVoice,
      toggleVoice,
      rate,
      setRate,
      cycleRate,
      speak,
    }),
    [turkishHelp, toggleTurkishHelp, voice, toggleVoice, rate, cycleRate, speak],
  );

  return (
    <StudentPreferencesContext.Provider value={value}>
      {children}
    </StudentPreferencesContext.Provider>
  );
}

export function useStudentPreferences(): StudentPreferencesContextValue {
  const ctx = useContext(StudentPreferencesContext);
  if (!ctx) {
    throw new Error(
      'useStudentPreferences must be used within a StudentPreferencesProvider',
    );
  }
  return ctx;
}
