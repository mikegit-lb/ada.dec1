'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Lightbulb,
  Lock,
  Mic,
  Play,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Star,
  Unlock,
  Volume2,
  WifiOff,
} from 'lucide-react';
import type { SpeakingLadder, SpeakingQuestionType, SpeakingRung } from '@/content/types';
import { LunaMascot, type LunaMood } from '@/components/luna/LunaMascot';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';
import { courseHref, useCourse } from '@/components/courses/CourseContext';
import {
  MAX_RECORDER_DURATION_MS,
  deleteLocalRecordingDraft,
  saveLocalRecordingDraft,
  useVoiceRecorder,
} from '@/lib/recorder';
import { enqueueOutboxItem } from '@/lib/offline-queue';

export interface SavedRecordingSummary {
  id: string;
  ladderId: string;
  rungIndex: number;
  promptText: string;
  durationMs: number;
  transcriptPreview: string | null;
  expiresAt: string;
  audioDeletedAt: string | null;
  adultFeedbackNote: string | null;
  adultSticker: string | null;
  bonusStarsAwarded: number;
  createdAt: string;
  localAudioUrl?: string;
}

export interface SpeakingLadderPlayerProps {
  ladder: SpeakingLadder;
  initialRecordings?: readonly SavedRecordingSummary[];
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0?: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike | undefined;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

const QUESTION_TYPE_LABELS: Readonly<Record<SpeakingQuestionType, { en: string; tr: string }>> = {
  yes_no: { en: 'Yes / No', tr: 'Evet / Hayır' },
  what_which: { en: 'What / Which', tr: 'Ne / Hangisi' },
  when_where_who: { en: 'When / Where / Who', tr: 'Ne zaman / Nerede / Kim' },
  why_how: { en: 'Why / How', tr: 'Neden / Nasıl' },
  story_stretch: { en: 'Story Stretch', tr: 'Hikâye Anlatımı' },
};

function formatDurationClock(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function isAudioExpired(recording: SavedRecordingSummary): boolean {
  if (recording.localAudioUrl) {
    return false;
  }
  if (recording.audioDeletedAt) {
    return true;
  }
  const expiryMs = Date.parse(recording.expiresAt);
  if (!Number.isFinite(expiryMs)) {
    return false;
  }
  return expiryMs <= Date.now();
}

function daysUntilExpiry(expiresAt: string): number {
  const expiryMs = Date.parse(expiresAt);
  if (!Number.isFinite(expiryMs)) {
    return 10;
  }
  const diffMs = expiryMs - Date.now();
  return Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
}

function fileExtensionForMime(mimeType: string | null): string {
  if (!mimeType) return 'webm';
  if (mimeType.includes('mp4')) return 'm4a';
  if (mimeType.includes('ogg')) return 'ogg';
  return 'webm';
}

function parseServerRecording(raw: unknown): SavedRecordingSummary | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (
    typeof r.id !== 'string' ||
    typeof r.ladderId !== 'string' ||
    typeof r.rungIndex !== 'number' ||
    typeof r.promptText !== 'string'
  ) {
    return null;
  }
  return {
    id: r.id,
    ladderId: r.ladderId,
    rungIndex: r.rungIndex,
    promptText: r.promptText,
    durationMs: typeof r.durationMs === 'number' ? r.durationMs : 1000,
    transcriptPreview: typeof r.transcriptPreview === 'string' ? r.transcriptPreview : null,
    expiresAt:
      typeof r.expiresAt === 'string'
        ? r.expiresAt
        : new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    audioDeletedAt: typeof r.audioDeletedAt === 'string' ? r.audioDeletedAt : null,
    adultFeedbackNote: typeof r.adultFeedbackNote === 'string' ? r.adultFeedbackNote : null,
    adultSticker: typeof r.adultSticker === 'string' ? r.adultSticker : null,
    bonusStarsAwarded: typeof r.bonusStarsAwarded === 'number' ? r.bonusStarsAwarded : 0,
    createdAt:
      typeof r.createdAt === 'string' ? r.createdAt : new Date().toISOString(),
  };
}

export function SpeakingLadderPlayer({
  ladder,
  initialRecordings,
}: SpeakingLadderPlayerProps) {
  const { courseId, isDemo, studentId } = useCourse();
  const { speak, turkishHelp } = useStudentPreferences();
  const recorder = useVoiceRecorder({ maxDurationMs: MAX_RECORDER_DURATION_MS });

  const [recordings, setRecordings] = useState<SavedRecordingSummary[]>(() =>
    initialRecordings ? initialRecordings.filter((r) => r.ladderId === ladder.id) : [],
  );
  const [activeRungIndex, setActiveRungIndex] = useState<number>(1);
  const [freePractice, setFreePractice] = useState<boolean>(false);
  const [helpOpen, setHelpOpen] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'celebrate' | 'offline' | 'demo' | 'error';
    textEn: string;
    textTr: string;
  } | null>(null);
  const [liveTranscript, setLiveTranscript] = useState<string>('');

  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // Load existing saved recordings from API when not explicitly provided
  useEffect(() => {
    if (initialRecordings !== undefined || isDemo) {
      return;
    }
    let cancelled = false;
    async function fetchSaved() {
      try {
        const res = await fetch(courseHref('/api/recordings', courseId), { headers: studentId ? { 'X-Luna-Student-Id': studentId } : {} });
        if (!res.ok) {
          return;
        }
        const data: unknown = await res.json();
        if (
          !cancelled &&
          data &&
          typeof data === 'object' &&
          'recordings' in data &&
          Array.isArray((data as { recordings: unknown[] }).recordings)
        ) {
          const parsed = (data as { recordings: unknown[] }).recordings
            .map(parseServerRecording)
            .filter(
              (item): item is SavedRecordingSummary =>
                item !== null && item.ladderId === ladder.id,
            );
          setRecordings(parsed);
        }
      } catch {
        // Offline or demo mode: keep local state silently
      }
    }
    void fetchSaved();
    return () => {
      cancelled = true;
    };
  }, [initialRecordings, ladder.id, courseId, isDemo, studentId]);

  // Clean up SpeechRecognition if component unmounts
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    };
  }, []);

  const completedRungSet = useMemo(() => {
    const set = new Set<number>();
    for (const rec of recordings) {
      if (rec.ladderId === ladder.id) {
        set.add(rec.rungIndex);
      }
    }
    return set;
  }, [ladder.id, recordings]);

  const isRungUnlocked = useCallback(
    (rungIndex: number): boolean => {
      if (rungIndex === 1) return true;
      if (freePractice) return true;
      return completedRungSet.has(rungIndex - 1) || completedRungSet.has(rungIndex);
    },
    [completedRungSet, freePractice],
  );

  const currentRung: SpeakingRung =
    ladder.rungs.find((r) => r.rungIndex === activeRungIndex) ?? ladder.rungs[0];

  const savedForCurrentRung = useMemo(() => {
    return recordings
      .filter((r) => r.ladderId === ladder.id && r.rungIndex === currentRung.rungIndex)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))[0] ?? null;
  }, [currentRung.rungIndex, ladder.id, recordings]);

  const stopSpeechRecognition = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
  }, []);

  const handleSelectRung = useCallback(
    (rungIndex: number) => {
      if (!isRungUnlocked(rungIndex)) return;
      stopSpeechRecognition();
      recorder.reset();
      setActiveRungIndex(rungIndex);
      setHelpOpen(false);
      setStatusMessage(null);
      setLiveTranscript('');
    },
    [isRungUnlocked, recorder, stopSpeechRecognition],
  );

  const handleStartRecording = useCallback(async () => {
    setStatusMessage(null);
    setLiveTranscript('');

    // Start optional non-blocking SpeechRecognition preview if supported
    const Ctor = getSpeechRecognitionCtor();
    if (Ctor) {
      try {
        const recognition = new Ctor();
        recognition.lang = 'en-US';
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.onresult = (event: SpeechRecognitionEventLike) => {
          const parts: string[] = [];
          for (let i = 0; i < event.results.length; i += 1) {
            const text = event.results[i]?.[0]?.transcript;
            if (text) parts.push(text.trim());
          }
          setLiveTranscript(parts.join(' ').trim());
        };
        recognition.onerror = () => {
          // Non-blocking: ignore recognition errors
        };
        recognition.start();
        recognitionRef.current = recognition;
      } catch {
        recognitionRef.current = null;
      }
    }

    await recorder.start();
  }, [recorder]);

  const handleStopRecording = useCallback(() => {
    stopSpeechRecognition();
    recorder.stop();
  }, [recorder, stopSpeechRecognition]);

  const handleTryAgain = useCallback(() => {
    stopSpeechRecognition();
    recorder.reset();
    setStatusMessage(null);
    setLiveTranscript('');
  }, [recorder, stopSpeechRecognition]);

  const handlePlayPreview = useCallback(() => {
    if (!previewAudioRef.current) return;
    previewAudioRef.current.currentTime = 0;
    void previewAudioRef.current.play().catch(() => {});
  }, []);

  const handleSaveRecording = useCallback(async () => {
    if (!recorder.audioBlob || isSaving) {
      return;
    }

    setIsSaving(true);
    setStatusMessage(null);

    const blob = recorder.audioBlob;
    const mimeType = recorder.mimeType ?? (blob.type || 'audio/webm');
    const durationMs = Math.max(1, Math.min(recorder.durationMs || 1000, MAX_RECORDER_DURATION_MS));
    const draftId = `draft-${courseId}-${ladder.id}-r${currentRung.rungIndex}-${Date.now()}`;
    const trimmedTranscript = liveTranscript.trim() || undefined;

    try {
      await saveLocalRecordingDraft({
        id: draftId,
        courseId,
        studentId,
        ladderId: ladder.id,
        rungIndex: currentRung.rungIndex,
        promptText: currentRung.promptEn,
        mimeType,
        durationMs,
        blob,
        createdAt: Date.now(),
      });
    } catch {
      // Continue upload even if local draft storage is unavailable
    }

    const ext = fileExtensionForMime(mimeType);
    const formData = new FormData();
    const audioFile =
      typeof File !== 'undefined'
        ? new File([blob], `speaking-rung-${currentRung.rungIndex}.${ext}`, { type: mimeType })
        : blob;
    formData.set('audio', audioFile);
    formData.set('courseId', courseId);
    formData.set('clientRecordingId', draftId);
    formData.set('ladderId', ladder.id);
    formData.set('rungIndex', String(currentRung.rungIndex));
    formData.set('promptText', currentRung.promptEn);
    formData.set('durationMs', String(durationMs));
    if (trimmedTranscript) {
      formData.set('transcriptPreview', trimmedTranscript);
    }

    try {
      const response = isDemo ? new Response(null, { status: 401 }) : await fetch('/api/recordings', {
        method: 'POST',
        headers: studentId ? { 'X-Luna-Student-Id': studentId } : undefined,
        body: formData,
      });

      if (response.status === 201) {
        const body: unknown = await response.json().catch(() => null);
        const rawRec =
          body && typeof body === 'object' && 'recording' in body
            ? (body as { recording: unknown }).recording
            : null;
        const parsed = parseServerRecording(rawRec) ?? {
          id: draftId,
          ladderId: ladder.id,
          rungIndex: currentRung.rungIndex,
          promptText: currentRung.promptEn,
          durationMs,
          transcriptPreview: trimmedTranscript ?? null,
          expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
          audioDeletedAt: null,
          adultFeedbackNote: null,
          adultSticker: null,
          bonusStarsAwarded: 0,
          createdAt: new Date().toISOString(),
        };

        try {
          await deleteLocalRecordingDraft(draftId);
        } catch {
          // Ignore draft cleanup error
        }
        setRecordings((prev) => [parsed, ...prev]);
        recorder.reset();
        setLiveTranscript('');
        setStatusMessage({
          kind: 'celebrate',
          textEn: `Awesome job! Rung ${currentRung.rungIndex} saved — you earned +15 ⭐!`,
          textTr: `Harikasın! ${currentRung.rungIndex}. basamak kaydedildi — +15 ⭐ kazandın!`,
        });
        return;
      }

      if (response.status === 401) {
        try {
          await deleteLocalRecordingDraft(draftId);
        } catch {
          // Ignore draft cleanup error
        }
        const localUrl =
          typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
            ? URL.createObjectURL(blob)
            : undefined;
        const demoSummary: SavedRecordingSummary = {
          id: `demo-${draftId}`,
          ladderId: ladder.id,
          rungIndex: currentRung.rungIndex,
          promptText: currentRung.promptEn,
          durationMs,
          transcriptPreview: trimmedTranscript ?? null,
          expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
          audioDeletedAt: null,
          adultFeedbackNote: null,
          adultSticker: null,
          bonusStarsAwarded: 0,
          createdAt: new Date().toISOString(),
          localAudioUrl: localUrl,
        };
        setRecordings((prev) => [demoSummary, ...prev]);
        recorder.reset();
        setLiveTranscript('');
        setStatusMessage({
          kind: 'demo',
          textEn: `Great speaking! Rung ${currentRung.rungIndex} unlocked in Demo Mode. Sign in to share recordings with your parents or teacher!`,
          textTr: `Harika konuştun! ${currentRung.rungIndex}. basamak Demo Modunda açıldı. Kayıtlarını ailenle veya öğretmeninle paylaşmak için giriş yap!`,
        });
        return;
      }

      if (response.status === 400 || response.status === 413) {
        setStatusMessage({
          kind: 'error',
          textEn: 'That clip could not be saved (keep recordings under 60 seconds). Please try again!',
          textTr: 'Bu kayıt yüklenemedi (kayıtları 60 saniyenin altında tut). Lütfen tekrar dene!',
        });
        return;
      }

      // 5xx -> enqueue in offline outbox
      await enqueueOutboxItem({
        id: draftId,
        studentId,
        kind: 'recording',
        payload: {
          courseId,
          audio: blob,
          ladderId: ladder.id,
          rungIndex: currentRung.rungIndex,
          promptText: currentRung.promptEn,
          durationMs,
          transcriptPreview: trimmedTranscript,
        },
        createdAt: Date.now(),
        attempts: 1,
      });
      setRecordings((prev) => [
        {
          id: draftId,
          ladderId: ladder.id,
          rungIndex: currentRung.rungIndex,
          promptText: currentRung.promptEn,
          durationMs,
          transcriptPreview: trimmedTranscript ?? null,
          expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
          audioDeletedAt: null,
          adultFeedbackNote: null,
          adultSticker: null,
          bonusStarsAwarded: 0,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      recorder.reset();
      setStatusMessage({
        kind: 'offline',
        textEn: 'Saved safely on this device! It will sync automatically when Wi-Fi is back.',
        textTr: 'Cihazına güvenle kaydedildi! İnternet bağlantısı gelince otomatik gönderilecek.',
      });
    } catch {
      try {
        await enqueueOutboxItem({
          id: draftId,
          studentId,
          kind: 'recording',
          payload: {
            courseId,
            audio: blob,
            ladderId: ladder.id,
            rungIndex: currentRung.rungIndex,
            promptText: currentRung.promptEn,
            durationMs,
            transcriptPreview: trimmedTranscript,
          },
          createdAt: Date.now(),
          attempts: 1,
        });
      } catch {
        // Ignore outbox error if storage is unavailable
      }
      setRecordings((prev) => [
        {
          id: draftId,
          ladderId: ladder.id,
          rungIndex: currentRung.rungIndex,
          promptText: currentRung.promptEn,
          durationMs,
          transcriptPreview: trimmedTranscript ?? null,
          expiresAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
          audioDeletedAt: null,
          adultFeedbackNote: null,
          adultSticker: null,
          bonusStarsAwarded: 0,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      recorder.reset();
      setStatusMessage({
        kind: 'offline',
        textEn: 'Saved safely on this device! It will sync automatically when Wi-Fi is back.',
        textTr: 'Cihazına güvenle kaydedildi! İnternet bağlantısı gelince otomatik gönderilecek.',
      });
    } finally {
      setIsSaving(false);
    }
  }, [currentRung.promptEn, currentRung.rungIndex, isSaving, ladder.id, liveTranscript, recorder, courseId, isDemo, studentId]);

  const lunaMood: LunaMood = useMemo(() => {
    if (statusMessage?.kind === 'celebrate' || statusMessage?.kind === 'demo') {
      return 'celebrating';
    }
    if (recorder.state === 'recording') {
      return 'cheering';
    }
    if (helpOpen) {
      return 'thinking';
    }
    return 'happy';
  }, [helpOpen, recorder.state, statusMessage?.kind]);

  const timerPercent = Math.min(100, Math.round((recorder.durationMs / MAX_RECORDER_DURATION_MS) * 100));
  const typeLabel = QUESTION_TYPE_LABELS[currentRung.questionType];
  const nextRungIndex = currentRung.rungIndex < 5 ? currentRung.rungIndex + 1 : null;
  const canGoNext = nextRungIndex !== null && isRungUnlocked(nextRungIndex);

  return (
    <div className="space-y-6">
      {/* Header Card with Luna & Free Practice Toggle */}
      <section className="rounded-3xl border-2 border-purple-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <LunaMascot mood={lunaMood} size={76} className="shrink-0" />
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-purple-100 px-3 py-1 text-xs font-extrabold text-purple-900">
                <span>Ladder {ladder.order} of 20</span>
                <span>•</span>
                <span>{completedRungSet.size}/5 Rungs Saved</span>
              </div>
              <h1 className="mt-1.5 text-2xl font-black text-purple-950 sm:text-3xl">
                <span aria-hidden="true" className="mr-2">
                  {ladder.emoji}
                </span>
                {ladder.titleEn}
              </h1>
              {turkishHelp ? (
                <p className="text-sm font-bold text-purple-700">{ladder.titleTr}</p>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setFreePractice((prev) => !prev)}
            aria-pressed={freePractice}
            className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border-2 px-4 py-2 text-sm font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 ${
              freePractice
                ? 'border-emerald-400 bg-emerald-100 text-emerald-950'
                : 'border-purple-200 bg-purple-50 text-purple-900 hover:bg-purple-100'
            }`}
          >
            {freePractice ? (
              <Unlock className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            ) : (
              <Lock className="h-4 w-4 text-purple-700" aria-hidden="true" />
            )}
            <span>Free Practice {freePractice ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* 5 Progressive Rung Stepper */}
        <nav
          aria-label="Speaking ladder rungs"
          className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-5"
        >
          {ladder.rungs.map((rung) => {
            const unlocked = isRungUnlocked(rung.rungIndex);
            const completed = completedRungSet.has(rung.rungIndex);
            const isActive = rung.rungIndex === currentRung.rungIndex;

            return (
              <button
                key={rung.rungIndex}
                type="button"
                disabled={!unlocked}
                aria-disabled={!unlocked}
                aria-current={isActive ? 'step' : undefined}
                onClick={() => handleSelectRung(rung.rungIndex)}
                className={`flex min-h-16 flex-col items-start justify-between rounded-2xl border-2 p-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 ${
                  isActive
                    ? 'border-purple-600 bg-purple-600 text-white shadow-md'
                    : unlocked
                      ? completed
                        ? 'cursor-pointer border-emerald-300 bg-emerald-50 text-emerald-950 hover:bg-emerald-100'
                        : 'cursor-pointer border-purple-200 bg-purple-50/70 text-purple-950 hover:bg-purple-100'
                      : 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1">
                  <span className="text-xs font-black uppercase tracking-wide">
                    Rung {rung.rungIndex}
                  </span>
                  {completed ? (
                    <CheckCircle2
                      className={`h-4 w-4 ${isActive ? 'text-amber-300' : 'text-emerald-600'}`}
                      aria-label="Completed"
                    />
                  ) : !unlocked ? (
                    <Lock className="h-3.5 w-3.5" aria-label="Locked" />
                  ) : (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : rung.level === 'A2'
                            ? 'bg-amber-200 text-amber-950'
                            : 'bg-sky-200 text-sky-950'
                      }`}
                    >
                      {rung.level}
                    </span>
                  )}
                </div>
                <span
                  className={`mt-1 text-xs font-bold ${
                    isActive ? 'text-purple-100' : unlocked ? 'text-purple-800' : 'text-slate-400'
                  }`}
                >
                  {QUESTION_TYPE_LABELS[rung.questionType].en}
                </span>
              </button>
            );
          })}
        </nav>
      </section>

      {/* Active Prompt & Voice Assist Card */}
      <section className="rounded-3xl border-2 border-pink-200 bg-gradient-to-br from-white via-purple-50/40 to-pink-50/50 p-6 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-purple-700 px-3 py-1 text-xs font-black text-white">
            Rung {currentRung.rungIndex} of 5
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-black ${
              currentRung.level === 'A2'
                ? 'bg-amber-200 text-amber-950'
                : 'bg-sky-200 text-sky-950'
            }`}
          >
            CEFR {currentRung.level}
          </span>
          <span className="rounded-full bg-pink-100 px-3 py-1 text-xs font-bold text-pink-900">
            {typeLabel.en}
            {turkishHelp ? ` • ${typeLabel.tr}` : ''}
          </span>
        </div>

        <h2 className="mt-4 text-2xl font-black leading-snug text-purple-950 sm:text-3xl">
          {currentRung.promptEn}
        </h2>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void speak(currentRung.promptEn)}
            className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-purple-600 px-5 py-3 text-base font-extrabold text-white shadow-sm transition hover:bg-purple-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700"
          >
            <Volume2 className="h-5 w-5" aria-hidden="true" />
            <span>🔊 Listen to Question</span>
          </button>

          <button
            type="button"
            onClick={() => setHelpOpen((prev) => !prev)}
            aria-expanded={helpOpen}
            className={`inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border-2 px-5 py-3 text-base font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
              helpOpen
                ? 'border-amber-400 bg-amber-100 text-amber-950'
                : 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
            }`}
          >
            <Lightbulb className="h-5 w-5 text-amber-700" aria-hidden="true" />
            <span>💡 Need Help? / Yardım</span>
          </button>
        </div>

        {/* Collapsible Help / Yardım Drawer */}
        {helpOpen ? (
          <div className="mt-5 space-y-4 rounded-2xl border-2 border-amber-200 bg-amber-50/90 p-5">
            <div>
              <p className="text-xs font-black uppercase tracking-wide text-amber-800">
                🇹🇷 Turkish Meaning / Türkçe Anlamı
              </p>
              <p className="mt-1 text-base font-bold text-amber-950">{currentRung.promptTr}</p>
            </div>

            <div>
              <p className="text-xs font-black uppercase tracking-wide text-amber-800">
                ✨ Sentence Starters / Cümle Başlangıçları
              </p>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {currentRung.starters.map((starter) => (
                  <li
                    key={starter}
                    className="rounded-xl border border-amber-300 bg-white px-3.5 py-2.5 text-sm font-extrabold text-purple-950"
                  >
                    {starter}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-purple-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-black uppercase tracking-wide text-purple-800">
                  🌟 Model Answer / Örnek Cevap
                </p>
                <button
                  type="button"
                  onClick={() => void speak(currentRung.modelAnswerEn)}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl bg-purple-100 px-3.5 py-1.5 text-sm font-extrabold text-purple-950 transition hover:bg-purple-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600"
                >
                  <Volume2 className="h-4 w-4 text-purple-700" aria-hidden="true" />
                  <span>🔊 Hear Model Answer</span>
                </button>
              </div>
              <p className="mt-2 text-base font-bold text-purple-950">
                {currentRung.modelAnswerEn}
              </p>
              <p className="mt-1 text-sm font-semibold text-purple-700">
                {currentRung.modelAnswerTr}
              </p>
            </div>
          </div>
        ) : null}
      </section>

      {/* Voice Recorder Studio Card */}
      <section className="rounded-3xl border-2 border-violet-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-black text-purple-950">
            🎤 Record Your Voice
            {turkishHelp ? (
              <span className="ml-2 text-sm font-bold text-purple-700">/ Sesini Kaydet</span>
            ) : null}
          </h3>
          <span className="rounded-full bg-violet-100 px-3 py-1 text-sm font-black text-violet-950">
            {formatDurationClock(recorder.durationMs)} / 01:00
          </span>
        </div>

        {/* 60-second progress bar */}
        <div
          className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-violet-100"
          role="progressbar"
          aria-label="Recording duration"
          aria-valuenow={timerPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className={`h-full rounded-full transition-all ${
              recorder.state === 'recording' ? 'bg-rose-500' : 'bg-violet-500'
            }`}
            style={{ width: `${timerPercent}%` }}
          />
        </div>

        {/* Live Volume Meter while recording */}
        {recorder.state === 'recording' ? (
          <div className="mt-4 space-y-2 rounded-2xl border-2 border-rose-200 bg-rose-50 p-4">
            <div className="flex items-center justify-between text-xs font-extrabold text-rose-900">
              <span>🎙️ Listening to you... / Seni dinliyorum...</span>
              <span>Speak clearly!</span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-rose-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-100"
                style={{ width: `${Math.max(8, Math.round(recorder.level * 100))}%` }}
              />
            </div>
            {liveTranscript ? (
              <p className="rounded-xl bg-white/80 px-3 py-2 text-sm font-semibold italic text-purple-900">
                “{liveTranscript}”
              </p>
            ) : null}
          </div>
        ) : null}

        {/* Friendly Bilingual Mic Permission / Unsupported Fallback */}
        {recorder.state === 'error' ? (
          <div
            role="alert"
            className="mt-4 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-amber-950"
          >
            {recorder.errorCode === 'mic_denied' ? (
              <>
                <p className="text-base font-black">
                  🎙️ Microphone Permission Needed / Mikrofon İzni Gerekli
                </p>
                <p className="mt-1 text-sm font-semibold">
                  Tap the lock or microphone icon next to the website address above, choose{' '}
                  <strong>Allow Microphone</strong>, and tap Try Again.
                </p>
                <p className="mt-1 text-sm font-semibold text-amber-900">
                  Yukarıdaki adres çubuğunun yanındaki kilit veya mikrofon simgesine dokun,{' '}
                  <strong>Mikrofona İzin Ver</strong> seçeneğini aç ve Tekrar Dene&apos;ye bas.
                </p>
              </>
            ) : (
              <>
                <p className="text-base font-black">
                  🎙️ Voice Recording Unavailable Here / Bu Tarayıcıda Kayıt Desteklenmiyor
                </p>
                <p className="mt-1 text-sm font-semibold">
                  Try opening Luna&apos;s Adventure in Chrome, Safari, or Edge to record your voice.
                  You can still practice aloud using Listen to Question and Hear Model Answer!
                </p>
              </>
            )}
            <button
              type="button"
              onClick={handleTryAgain}
              className="mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-amber-600 px-4 py-2 text-sm font-extrabold text-white hover:bg-amber-700"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>🔄 Try Again / Tekrar Dene</span>
            </button>
          </div>
        ) : null}

        {/* Action Controls */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {recorder.state === 'idle' ? (
            <button
              type="button"
              onClick={() => void handleStartRecording()}
              className="inline-flex min-h-14 cursor-pointer items-center gap-2.5 rounded-2xl bg-gradient-to-r from-rose-500 to-pink-600 px-6 py-3.5 text-lg font-black text-white shadow-md transition hover:from-rose-600 hover:to-pink-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600"
            >
              <Mic className="h-6 w-6" aria-hidden="true" />
              <span>🎤 Record My Answer</span>
            </button>
          ) : null}

          {recorder.state === 'recording' ? (
            <button
              type="button"
              onClick={handleStopRecording}
              className="inline-flex min-h-14 cursor-pointer items-center gap-2.5 rounded-2xl bg-rose-700 px-6 py-3.5 text-lg font-black text-white shadow-md transition hover:bg-rose-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700"
            >
              <Square className="h-5 w-5 fill-white" aria-hidden="true" />
              <span>⏹ Stop</span>
            </button>
          ) : null}

          {recorder.state === 'recorded' && recorder.audioUrl ? (
            <>
              <audio
                ref={previewAudioRef}
                src={recorder.audioUrl}
                controls
                className="max-w-full rounded-xl"
                aria-label="Preview your recording"
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handlePlayPreview}
                  className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border-2 border-purple-300 bg-purple-50 px-5 py-2.5 text-base font-extrabold text-purple-950 transition hover:bg-purple-100"
                >
                  <Play className="h-4 w-4 fill-purple-700 text-purple-700" aria-hidden="true" />
                  <span>▶ Play Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleTryAgain}
                  disabled={isSaving}
                  className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl border-2 border-slate-300 bg-slate-50 px-5 py-2.5 text-base font-extrabold text-slate-900 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>🔄 Try Again</span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleSaveRecording()}
                  disabled={isSaving}
                  className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-2.5 text-base font-black text-white shadow-md transition hover:from-emerald-600 hover:to-teal-700 disabled:opacity-60"
                >
                  <Save className="h-5 w-5" aria-hidden="true" />
                  <span>{isSaving ? 'Saving...' : '💾 Save & Earn Stars!'}</span>
                </button>
              </div>
            </>
          ) : null}
        </div>

        {/* Status / Celebration Banner */}
        {statusMessage ? (
          <div
            role="status"
            className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-4 ${
              statusMessage.kind === 'celebrate'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                : statusMessage.kind === 'demo'
                  ? 'border-amber-300 bg-amber-50 text-amber-950'
                  : statusMessage.kind === 'offline'
                    ? 'border-sky-300 bg-sky-50 text-sky-950'
                    : 'border-rose-300 bg-rose-50 text-rose-950'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {statusMessage.kind === 'offline' ? (
                <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" aria-hidden="true" />
              ) : (
                <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
              )}
              <div>
                <p className="text-base font-black">{statusMessage.textEn}</p>
                {turkishHelp ? (
                  <p className="text-sm font-semibold opacity-90">{statusMessage.textTr}</p>
                ) : null}
              </div>
            </div>

            {canGoNext && nextRungIndex !== null ? (
              <button
                type="button"
                onClick={() => handleSelectRung(nextRungIndex)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-sm font-extrabold text-white hover:bg-purple-700"
              >
                <span>Next: Rung {nextRungIndex} →</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* Saved Recording & Adult Feedback Card for Current Rung */}
      {savedForCurrentRung ? (
        <section className="rounded-3xl border-2 border-emerald-200 bg-emerald-50/60 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-black text-emerald-950">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <span>Your Saved Recording (Rung {currentRung.rungIndex})</span>
            </h3>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-emerald-900">
              {formatDurationClock(savedForCurrentRung.durationMs)}
            </span>
          </div>

          {isAudioExpired(savedForCurrentRung) ? (
            <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-950">
              <p>🕒 Audio expired after 10 days</p>
              {turkishHelp ? (
                <p className="mt-0.5 text-xs font-semibold text-amber-900">
                  Ses kaydı gizlilik için 10 gün sonra silindi, ama başarın ve aldığın notlar hep
                  saklanıyor!
                </p>
              ) : null}
            </div>
          ) : (
            <div className="mt-3 space-y-2">
              <audio
                controls
                src={
                  savedForCurrentRung.localAudioUrl ??
                  `/api/recordings/${savedForCurrentRung.id}/audio`
                }
                className="w-full max-w-md"
                aria-label={`Saved recording for rung ${currentRung.rungIndex}`}
              />
              <p className="text-xs font-semibold text-emerald-800">
                Private clip — auto-deletes in {daysUntilExpiry(savedForCurrentRung.expiresAt)} day
                {daysUntilExpiry(savedForCurrentRung.expiresAt) === 1 ? '' : 's'}.
              </p>
            </div>
          )}

          {savedForCurrentRung.transcriptPreview ? (
            <p className="mt-2 text-xs font-semibold italic text-emerald-900">
              Caption preview: “{savedForCurrentRung.transcriptPreview}”
            </p>
          ) : null}

          {/* Adult Sticker & Note Cheer Box (Always preserved even after audio expiry) */}
          {savedForCurrentRung.adultSticker ||
          savedForCurrentRung.adultFeedbackNote ||
          savedForCurrentRung.bonusStarsAwarded > 0 ? (
            <div className="mt-4 rounded-2xl border-2 border-pink-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-black uppercase tracking-wide text-pink-800">
                  💌 Parent / Teacher Cheer
                </p>
                {savedForCurrentRung.bonusStarsAwarded > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-950">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-600" aria-hidden="true" />
                    +{savedForCurrentRung.bonusStarsAwarded} Bonus Stars
                  </span>
                ) : null}
              </div>
              <div className="mt-2 flex items-center gap-3">
                {savedForCurrentRung.adultSticker ? (
                  <span className="text-3xl" aria-label="Adult cheer sticker">
                    {savedForCurrentRung.adultSticker}
                  </span>
                ) : null}
                {savedForCurrentRung.adultFeedbackNote ? (
                  <p className="text-base font-bold text-purple-950">
                    {savedForCurrentRung.adultFeedbackNote}
                  </p>
                ) : null}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
