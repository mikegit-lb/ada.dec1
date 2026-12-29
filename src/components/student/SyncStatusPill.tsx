'use client';

import { useState } from 'react';
import { useCourse } from '@/components/courses/CourseContext';

import {
  useOfflineSync,
  getDefaultOutboxStore,
  attributeLegacyOutboxItem,
  type OutboxItem,
  type OutboxSender,
  type OutboxStore,
} from '@/lib/offline-queue';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

export interface SyncStatusPillProps {
  store?: OutboxStore;
  sender?: OutboxSender;
  className?: string;
  studentName?: string;
}

function activityPreview(item: OutboxItem): string {
  if (!item.payload || typeof item.payload !== 'object') return 'Activity details unavailable';
  const payload = item.payload as Record<string, unknown>;
  const entries = Array.isArray(payload.events) ? payload.events : Array.isArray(payload.reviews) ? payload.reviews : [];
  const details = entries.flatMap((entry: unknown) => {
    if (!entry || typeof entry !== 'object') return [];
    const row = entry as Record<string, unknown>;
    return [row.promptText, row.wordId, row.topicId].filter((value): value is string => typeof value === 'string' && value.length > 0);
  });
  if (typeof payload.promptText === 'string') details.unshift(payload.promptText);
  return details.slice(0, 8).join(' · ') || 'Activity details unavailable';
}

export function SyncStatusPill({ store, sender, className = '', studentName }: SyncStatusPillProps) {
  const { turkishHelp } = useStudentPreferences();
  const { studentId } = useCourse();
  const [legacy, setLegacy] = useState<OutboxItem[] | null>(null);
  const [recoveryError, setRecoveryError] = useState('');
  const { isOnline, pendingCount, unattributedCount, isSyncing, flushNow } = useOfflineSync({ store, sender });

  if (unattributedCount > 0) {
    return <div className={`rounded-xl border border-amber-300 bg-amber-50 p-2 text-xs font-bold text-amber-950 ${className}`}>
      <span>Older offline activity needs help. </span>
      <button type="button" onClick={() => { void (store ?? getDefaultOutboxStore()).list().then(rows => setLegacy(rows.filter(item => !item.studentId))).catch(() => setRecoveryError('Could not open offline activity.')); }}>Review older offline activity ({unattributedCount})</button>
      {legacy && <div role="region" aria-label="Older offline activity">
        <p>Ask an adult to check who completed each item. Only save it to the signed-in student if you recognize it. Unselected items stay on this device.</p>
        {!studentId && <p>Open a lesson while signed in as the student to recover an item.</p>}
        {legacy.map(item => <div key={item.id} className="mt-2 rounded bg-white p-2">
          <p>{item.kind.replace('_', ' ')} · {new Date(item.createdAt).toLocaleString()}</p>
          <p className="max-h-32 overflow-auto font-normal">{activityPreview(item)}</p>
          {studentId && <button type="button" onClick={() => { void (async () => {
            try {
              await attributeLegacyOutboxItem(store ?? getDefaultOutboxStore(), item.id, studentId);
              setLegacy(current => current?.filter(row => row.id !== item.id) ?? null);
              await flushNow();
            } catch { setRecoveryError('Could not recover this item. Please try again.'); }
          })(); }}>This belongs to {studentName || 'the signed-in student'} — save it</button>}
        </div>)}
        {recoveryError && <p role="alert">{recoveryError}</p>}
        <button type="button" onClick={() => setLegacy(null)}>Close</button>
      </div>}
    </div>;
  }

  if (isSyncing) {
    return (
      <span
        role="status"
        aria-live="polite"
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-extrabold text-sky-900 ${className}`}
      >
        <span aria-hidden="true">✨</span>
        <span>{turkishHelp ? 'Kaydediliyor...' : 'Syncing...'}</span>
      </span>
    );
  }

  if (!isOnline || pendingCount > 0) {
    return (
      <span
        role="status"
        aria-live="polite"
        title={
          turkishHelp
            ? 'İnternet dönünce ilerlemen otomatik kaydedilecek.'
            : 'Your progress is safely stored and will sync automatically when Wi-Fi returns.'
        }
        className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-950 ${className}`}
      >
        <span aria-hidden="true">📡</span>
        <span>
          Saving when Wi-Fi returns...
          {pendingCount > 0 ? ` (${pendingCount})` : ''}
        </span>
      </span>
    );
  }

  return (
    <span
      role="status"
      aria-live="polite"
      title={turkishHelp ? 'Tüm yıldızların güvende!' : 'All progress saved'}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-900 ${className}`}
    >
      <span aria-hidden="true">☁️</span>
      <span>Saved</span>
    </span>
  );
}
