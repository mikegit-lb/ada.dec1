'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export const MAX_RECORDER_DURATION_MS = 60_000;

export const PREFERRED_AUDIO_MIMES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
] as const;

export type RecorderState = 'idle' | 'recording' | 'recorded' | 'error';
export type RecorderErrorCode = 'mic_denied' | 'unsupported' | 'unknown';

export interface UseVoiceRecorderOptions {
  maxDurationMs?: number;
}

export interface UseVoiceRecorderResult {
  state: RecorderState;
  errorCode?: RecorderErrorCode;
  durationMs: number;
  level: number;
  audioBlob: Blob | null;
  audioUrl: string | null;
  mimeType: string | null;
  start: () => Promise<void>;
  stop: () => void;
  reset: () => void;
}

export function pickSupportedAudioMime(
  isTypeSupported: (mime: string) => boolean,
): string | null {
  for (const mime of PREFERRED_AUDIO_MIMES) {
    if (isTypeSupported(mime)) {
      return mime;
    }
  }
  return null;
}

function classifyMediaError(err: unknown): RecorderErrorCode {
  if (err && typeof err === 'object' && 'name' in err) {
    const name = String((err as { name: unknown }).name);
    if (
      name === 'NotAllowedError' ||
      name === 'PermissionDeniedError' ||
      name === 'SecurityError'
    ) {
      return 'mic_denied';
    }
    if (name === 'NotSupportedError' || name === 'NotFoundError') {
      return 'unsupported';
    }
  }
  return 'unknown';
}

export function useVoiceRecorder(
  opts: UseVoiceRecorderOptions = {},
): UseVoiceRecorderResult {
  const maxDurationMs = Math.min(
    Math.max(1_000, opts.maxDurationMs ?? MAX_RECORDER_DURATION_MS),
    MAX_RECORDER_DURATION_MS,
  );

  const [state, setState] = useState<RecorderState>('idle');
  const [errorCode, setErrorCode] = useState<RecorderErrorCode | undefined>(undefined);
  const [durationMs, setDurationMs] = useState(0);
  const [level, setLevel] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number>(0);
  const tickTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioUrlRef = useRef<string | null>(null);

  const clearTimersAndAudio = useCallback(() => {
    if (tickTimerRef.current !== null) {
      clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
    if (autoStopTimerRef.current !== null) {
      clearTimeout(autoStopTimerRef.current);
      autoStopTimerRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setLevel(0);
  }, []);

  const revokeCurrentUrl = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      const elapsed = Math.min(Date.now() - startedAtRef.current, maxDurationMs);
      setDurationMs(Math.max(1, elapsed));
      recorder.stop();
    }
    clearTimersAndAudio();
  }, [clearTimersAndAudio, maxDurationMs]);

  const reset = useCallback(() => {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = null;
      recorder.stop();
    }
    recorderRef.current = null;
    chunksRef.current = [];
    clearTimersAndAudio();
    revokeCurrentUrl();
    setState('idle');
    setErrorCode(undefined);
    setDurationMs(0);
    setLevel(0);
    setAudioBlob(null);
    setAudioUrl(null);
    setMimeType(null);
  }, [clearTimersAndAudio, revokeCurrentUrl]);

  const start = useCallback(async () => {
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      setState('error');
      setErrorCode('unsupported');
      return;
    }

    const pickedMime = pickSupportedAudioMime((candidate) =>
      typeof MediaRecorder.isTypeSupported === 'function'
        ? MediaRecorder.isTypeSupported(candidate)
        : false,
    );

    if (!pickedMime) {
      setState('error');
      setErrorCode('unsupported');
      return;
    }

    revokeCurrentUrl();
    setAudioBlob(null);
    setAudioUrl(null);
    setErrorCode(undefined);
    setDurationMs(0);
    chunksRef.current = [];

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err: unknown) {
      setState('error');
      setErrorCode(classifyMediaError(err));
      return;
    }

    streamRef.current = stream;

    try {
      const AudioCtx =
        typeof window !== 'undefined'
          ? window.AudioContext
          : undefined;
      if (typeof AudioCtx === 'function') {
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        audioContextRef.current = ctx;
        analyserRef.current = analyser;
      }
    } catch {
      // Optional volume meter; safe to skip if unavailable
    }

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, { mimeType: pickedMime });
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch (err: unknown) {
        clearTimersAndAudio();
        setState('error');
        setErrorCode(classifyMediaError(err));
        return;
      }
    }

    const actualMime = recorder.mimeType || pickedMime;
    recorderRef.current = recorder;
    startedAtRef.current = Date.now();

    recorder.ondataavailable = (event: BlobEvent) => {
      if (event.data && event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onerror = () => {
      clearTimersAndAudio();
      setState('error');
      setErrorCode('unknown');
    };

    recorder.onstop = () => {
      const elapsed = Math.min(
        Math.max(1, Date.now() - startedAtRef.current),
        maxDurationMs,
      );
      clearTimersAndAudio();
      const blob = new Blob(chunksRef.current, { type: actualMime });
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      setDurationMs(elapsed);
      setAudioBlob(blob);
      setAudioUrl(url);
      setMimeType(actualMime);
      setState('recorded');
    };

    setMimeType(actualMime);
    setState('recording');
    recorder.start();

    tickTimerRef.current = setInterval(() => {
      const elapsed = Math.min(Date.now() - startedAtRef.current, maxDurationMs);
      setDurationMs(elapsed);

      if (analyserRef.current) {
        const data = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteTimeDomainData(data);
        let sumSquares = 0;
        for (let i = 0; i < data.length; i += 1) {
          const centered = ((data[i] ?? 128) - 128) / 128;
          sumSquares += centered * centered;
        }
        const rms = Math.sqrt(sumSquares / Math.max(1, data.length));
        setLevel(Math.min(1, rms * 2.5));
      }
    }, 100);

    autoStopTimerRef.current = setTimeout(() => {
      stop();
    }, maxDurationMs);
  }, [clearTimersAndAudio, maxDurationMs, revokeCurrentUrl, stop]);

  useEffect(() => {
    return () => {
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null;
        recorder.stop();
      }
      clearTimersAndAudio();
      revokeCurrentUrl();
    };
  }, [clearTimersAndAudio, revokeCurrentUrl]);

  return {
    state,
    errorCode,
    durationMs,
    level,
    audioBlob,
    audioUrl,
    mimeType,
    start,
    stop,
    reset,
  };
}

// ── IndexedDB Local Recording Drafts ──

export interface LocalRecordingDraft {
  id: string;
  courseId?: string;
  studentId?: string;
  ladderId: string;
  rungIndex: number;
  promptText: string;
  mimeType: string;
  durationMs: number;
  blob: Blob;
  createdAt: number;
}

export interface DraftStore {
  save(draft: LocalRecordingDraft): Promise<void>;
  loadAll(): Promise<LocalRecordingDraft[]>;
  remove(id: string): Promise<void>;
}

export class MemoryDraftStore implements DraftStore {
  private readonly map = new Map<string, LocalRecordingDraft>();

  async save(draft: LocalRecordingDraft): Promise<void> {
    this.map.set(draft.id, draft);
  }

  async loadAll(): Promise<LocalRecordingDraft[]> {
    return Array.from(this.map.values()).sort((a, b) => a.createdAt - b.createdAt);
  }

  async remove(id: string): Promise<void> {
    this.map.delete(id);
  }
}

const DRAFT_DB_NAME = 'luna-recording-drafts';
const DRAFT_STORE_NAME = 'drafts';

export class IndexedDbDraftStore implements DraftStore {
  private openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DRAFT_DB_NAME, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(DRAFT_STORE_NAME)) {
          db.createObjectStore(DRAFT_STORE_NAME, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'));
    });
  }

  async save(draft: LocalRecordingDraft): Promise<void> {
    const db = await this.openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(DRAFT_STORE_NAME, 'readwrite');
        tx.objectStore(DRAFT_STORE_NAME).put(draft);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Failed to save recording draft'));
      });
    } finally {
      db.close();
    }
  }

  async loadAll(): Promise<LocalRecordingDraft[]> {
    const db = await this.openDb();
    try {
      return await new Promise<LocalRecordingDraft[]>((resolve, reject) => {
        const tx = db.transaction(DRAFT_STORE_NAME, 'readonly');
        const req = tx.objectStore(DRAFT_STORE_NAME).getAll();
        req.onsuccess = () => {
          const rows = (req.result as LocalRecordingDraft[]).slice();
          rows.sort((a, b) => a.createdAt - b.createdAt);
          resolve(rows);
        };
        req.onerror = () => reject(req.error ?? new Error('Failed to load recording drafts'));
      });
    } finally {
      db.close();
    }
  }

  async remove(id: string): Promise<void> {
    const db = await this.openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(DRAFT_STORE_NAME, 'readwrite');
        tx.objectStore(DRAFT_STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Failed to remove recording draft'));
      });
    } finally {
      db.close();
    }
  }
}

let defaultDraftStore: DraftStore | null = null;

function getDefaultDraftStore(): DraftStore {
  if (!defaultDraftStore) {
    defaultDraftStore =
      typeof indexedDB !== 'undefined'
        ? new IndexedDbDraftStore()
        : new MemoryDraftStore();
  }
  return defaultDraftStore;
}

export async function saveLocalRecordingDraft(
  draft: LocalRecordingDraft,
  store?: DraftStore,
): Promise<void> {
  await (store ?? getDefaultDraftStore()).save(draft);
}

export async function loadLocalRecordingDrafts(
  store?: DraftStore,
): Promise<LocalRecordingDraft[]> {
  return (store ?? getDefaultDraftStore()).loadAll();
}

export async function deleteLocalRecordingDraft(
  id: string,
  store?: DraftStore,
): Promise<void> {
  await (store ?? getDefaultDraftStore()).remove(id);
}
