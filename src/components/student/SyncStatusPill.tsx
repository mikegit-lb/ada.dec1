'use client';

import {
  useOfflineSync,
  type OutboxSender,
  type OutboxStore,
} from '@/lib/offline-queue';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

export interface SyncStatusPillProps {
  store?: OutboxStore;
  sender?: OutboxSender;
  className?: string;
}

export function SyncStatusPill({ store, sender, className = '' }: SyncStatusPillProps) {
  const { turkishHelp } = useStudentPreferences();
  const { isOnline, pendingCount, unattributedCount, isSyncing } = useOfflineSync({ store, sender });

  if (unattributedCount > 0) {
    return <span role="status" className={`rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-950 ${className}`} title="Some older offline activity could not be linked to a student and remains on this device.">Older offline activity needs help</span>;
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
