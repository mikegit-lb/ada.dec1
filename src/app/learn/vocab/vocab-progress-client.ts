'use client';

import { courseHref, courseStorageKey, DEFAULT_COURSE_ID } from '@/components/courses/CourseContext';

import {
  enqueueOutboxItem,
  createDefaultOutboxSender,
  flushOutbox,
  getDefaultOutboxStore,
  type OutboxItem,
} from '@/lib/offline-queue';
import type { LeitnerBox, SrsRecord } from '@/lib/srs';

export const DEMO_SRS_STORAGE_KEY = 'luna-demo-vocab-srs-v1';

export interface StudentVocabHeaderState {
  isDemo: boolean;
  studentName?: string;
  stars: number;
  streakDays: number;
  streakFreezeAvailable: boolean;
}

export interface LoadedVocabProgress {
  header: StudentVocabHeaderState;
  srsMap: Map<string, SrsRecord>;
}

export interface VocabReviewSubmissionItem {
  clientEventId: string;
  wordId: string;
  wasCorrect: boolean;
  reviewedAt: string;
}

interface SerializedSrsRecord {
  wordId: string;
  box: number;
  correctCount: number;
  wrongCount: number;
  nextReviewAt: string;
  lastReviewedAt: string;
}

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toLeitnerBox(value: unknown): LeitnerBox {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const clamped = Math.min(5, Math.max(1, Math.round(value)));
    return clamped as LeitnerBox;
  }
  return 1;
}

function parseSrsRecord(raw: unknown): SrsRecord | null {
  if (!isRecordObject(raw)) {
    return null;
  }
  const wordId = typeof raw.wordId === 'string' ? raw.wordId : null;
  if (!wordId) {
    return null;
  }

  const nextReviewRaw = raw.nextReviewAt;
  const lastReviewedRaw = raw.lastReviewedAt;
  const nextReviewAt =
    nextReviewRaw instanceof Date
      ? nextReviewRaw
      : typeof nextReviewRaw === 'string' || typeof nextReviewRaw === 'number'
        ? new Date(nextReviewRaw)
        : new Date();
  const lastReviewedAt =
    lastReviewedRaw instanceof Date
      ? lastReviewedRaw
      : typeof lastReviewedRaw === 'string' || typeof lastReviewedRaw === 'number'
        ? new Date(lastReviewedRaw)
        : new Date();

  if (Number.isNaN(nextReviewAt.getTime()) || Number.isNaN(lastReviewedAt.getTime())) {
    return null;
  }

  return {
    wordId,
    box: toLeitnerBox(raw.box),
    correctCount:
      typeof raw.correctCount === 'number' && Number.isFinite(raw.correctCount)
        ? Math.max(0, Math.floor(raw.correctCount))
        : 0,
    wrongCount:
      typeof raw.wrongCount === 'number' && Number.isFinite(raw.wrongCount)
        ? Math.max(0, Math.floor(raw.wrongCount))
        : 0,
    nextReviewAt,
    lastReviewedAt,
  };
}

export function loadDemoSrsMap(courseId = DEFAULT_COURSE_ID, studentId?: string): Map<string, SrsRecord> {
  const map = new Map<string, SrsRecord>();
  if (typeof window === 'undefined' || !window.localStorage) {
    return map;
  }

  try {
    const raw = window.localStorage.getItem(courseStorageKey(DEMO_SRS_STORAGE_KEY, courseId, studentId));
    if (!raw) {
      return map;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return map;
    }
    for (const entry of parsed) {
      const record = parseSrsRecord(entry);
      if (record) {
        map.set(record.wordId, record);
      }
    }
  } catch {
    return new Map<string, SrsRecord>();
  }

  return map;
}

export function saveDemoSrsMap(srsMap: ReadonlyMap<string, SrsRecord>, courseId = DEFAULT_COURSE_ID, studentId?: string): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  const serialized: SerializedSrsRecord[] = Array.from(srsMap.values()).map((r) => ({
    wordId: r.wordId,
    box: r.box,
    correctCount: r.correctCount,
    wrongCount: r.wrongCount,
    nextReviewAt: r.nextReviewAt.toISOString(),
    lastReviewedAt: r.lastReviewedAt.toISOString(),
  }));
  try {
    window.localStorage.setItem(courseStorageKey(DEMO_SRS_STORAGE_KEY, courseId, studentId), JSON.stringify(serialized));
  } catch {
    // Ignore storage quota / private-browsing errors gracefully
  }
}

export function countDueWords(
  srsMap: ReadonlyMap<string, SrsRecord>,
  now: Date = new Date(),
): number {
  const nowMs = now.getTime();
  let count = 0;
  for (const record of srsMap.values()) {
    if (record.nextReviewAt.getTime() <= nowMs) {
      count += 1;
    }
  }
  return count;
}

function readNumberField(
  obj: Record<string, unknown>,
  keys: readonly string[],
  fallback: number,
): number {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
  }
  return fallback;
}

function readStringField(
  obj: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }
  return undefined;
}

export async function fetchStudentVocabProgress(courseId = DEFAULT_COURSE_ID, knownDemo?: boolean, studentId?: string): Promise<LoadedVocabProgress> {
  const fallback: LoadedVocabProgress = {
    header: {
      isDemo: knownDemo ?? true,
      stars: 0,
      streakDays: 0,
      streakFreezeAvailable: true,
    },
    srsMap: loadDemoSrsMap(courseId, studentId),
  };

  if (knownDemo || typeof fetch !== 'function') {
    return fallback;
  }

  try {
    const res = await fetch(courseHref('/api/student/progress', courseId), {
      method: 'GET',
      headers: { Accept: 'application/json', ...(studentId ? { 'X-Luna-Student-Id': studentId } : {}) },
    });

    if (res.status === 401) {
      return { ...fallback, header: { ...fallback.header, isDemo: true } };
    }
    if (!res.ok) {
      return fallback;
    }

    const body: unknown = await res.json();
    if (!isRecordObject(body)) {
      return fallback;
    }

    const studentObj = isRecordObject(body.student) ? body.student : body;
    const rawSrsList = Array.isArray(body.vocabSrs) ? body.vocabSrs : [];
    const srsMap = new Map<string, SrsRecord>();

    for (const entry of rawSrsList) {
      const record = parseSrsRecord(entry);
      if (record) {
        srsMap.set(record.wordId, record);
      }
    }

    const freezeVal = studentObj.streakFreezeAvailable;
    return {
      header: {
        isDemo: false,
        studentName: readStringField(studentObj, ['studentName', 'displayName']),
        stars: readNumberField(studentObj, ['starsBalance', 'stars'], 0),
        streakDays: readNumberField(studentObj, ['streakDays'], 0),
        streakFreezeAvailable: typeof freezeVal === 'boolean' ? freezeVal : true,
      },
      srsMap,
    };
  } catch {
    return fallback;
  }
}

export function generateClientEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `vocab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export type VocabSyncOutcome = 'synced' | 'queued' | 'demo' | 'error';

export async function syncVocabReviewBatch(params: {
  reviews: readonly VocabReviewSubmissionItem[];
  isDemo: boolean;
  courseId?: string;
  studentId?: string;
  onDemoFallback?: () => void;
}): Promise<VocabSyncOutcome> {
  if (params.reviews.length === 0) {
    return params.isDemo ? 'demo' : 'synced';
  }

  if (params.isDemo) {
    return 'demo';
  }

  const outboxItem: OutboxItem = {
    id: generateClientEventId(),
    studentId: params.studentId,
    kind: 'vocab_review',
    payload: { courseId: params.courseId ?? DEFAULT_COURSE_ID, reviews: params.reviews },
    createdAt: Date.now(),
    attempts: 0,
  };

  try {
    await enqueueOutboxItem(outboxItem);

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'queued';
  }

  const store = getDefaultOutboxStore();
  let outcome: VocabSyncOutcome = 'queued';
  await flushOutbox(createDefaultOutboxSender(), store, (item, result) => {
    if (item.id === outboxItem.id) outcome = result === 'quarantined' ? 'error' : result;
  });
  return outcome;
  } catch { return 'error'; }
}
