'use client';
import type { RecordAttemptsPayload } from '@/lib/progress-service';
import { enqueueOutboxItem } from '@/lib/offline-queue';

export function newLessonEventId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID() : `lesson-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function syncLessonAttempts(payload: RecordAttemptsPayload, isDemo: boolean, fetcher: typeof fetch = fetch, studentId?: string): Promise<'synced' | 'queued' | 'demo' | 'error'> {
  if (isDemo) return 'demo';
  try {
    const response = await fetcher('/api/student/attempts', {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...(studentId ? { 'X-Luna-Student-Id': studentId } : {}) }, body: JSON.stringify(payload),
    });
    if (response.ok) return 'synced';
    if (response.status < 500) return 'error';
  } catch {
    // Network failures are retried with the same event IDs.
  }
  try {
    await enqueueOutboxItem({ id: newLessonEventId(), studentId, kind: 'attempts', payload, createdAt: Date.now(), attempts: 0 });
    return 'queued';
  } catch { return 'error'; }
}
