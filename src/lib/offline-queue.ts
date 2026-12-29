'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type OutboxItemKind = 'attempts' | 'vocab_review' | 'recording';

export interface OutboxItem {
  id: string;
  studentId?: string;
  kind: OutboxItemKind;
  payload: unknown;
  createdAt: number;
  attempts: number;
}

export interface OutboxSendResult {
  status: number;
}

export type OutboxSender = (item: OutboxItem) => Promise<OutboxSendResult>;

export interface QuarantinedOutboxEntry {
  item: OutboxItem;
  reason: string;
  quarantinedAt: number;
}

export interface OutboxStore {
  enqueue(item: OutboxItem): Promise<void>;
  list(): Promise<OutboxItem[]>;
  update(item: OutboxItem): Promise<void>;
  remove(id: string): Promise<void>;
  quarantine?(item: OutboxItem, reason: string): Promise<void>;
  attributeIfUnowned?(id: string, studentId: string): Promise<boolean>;
}

export interface FlushOutboxResult {
  flushed: number;
  remaining: number;
  quarantined: number;
}

export class MemoryOutboxStore implements OutboxStore {
  private readonly items = new Map<string, OutboxItem>();
  readonly quarantined: QuarantinedOutboxEntry[] = [];

  async attributeIfUnowned(id: string, studentId: string): Promise<boolean> {
    const item = this.items.get(id);
    if (!item || item.studentId) return false;
    this.items.set(id, { ...item, studentId });
    return true;
  }

  async enqueue(item: OutboxItem): Promise<void> {
    this.items.set(item.id, { ...item });
  }

  async list(): Promise<OutboxItem[]> {
    return Array.from(this.items.values())
      .map((item) => ({ ...item }))
      .sort((a, b) => a.createdAt - b.createdAt);
  }

  async update(item: OutboxItem): Promise<void> {
    if (this.items.has(item.id)) {
      this.items.set(item.id, { ...item });
    }
  }

  async remove(id: string): Promise<void> {
    this.items.delete(id);
  }

  async quarantine(item: OutboxItem, reason: string): Promise<void> {
    this.quarantined.push({
      item: { ...item },
      reason,
      quarantinedAt: Date.now(),
    });
  }
}

const OUTBOX_DB_NAME = 'luna-offline-outbox';
const OUTBOX_STORE_NAME = 'outbox';
const QUARANTINE_STORE_NAME = 'quarantine';

export class IndexedDbOutboxStore implements OutboxStore {
  private openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(OUTBOX_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(OUTBOX_STORE_NAME)) {
          db.createObjectStore(OUTBOX_STORE_NAME, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(QUARANTINE_STORE_NAME)) {
          db.createObjectStore(QUARANTINE_STORE_NAME, { keyPath: 'item.id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Failed to open outbox IndexedDB'));
    });
  }

  async attributeIfUnowned(id: string, studentId: string): Promise<boolean> {
    const db = await this.openDb();
    try {
      return await new Promise<boolean>((resolve, reject) => {
        const tx = db.transaction(OUTBOX_STORE_NAME, 'readwrite');
        const objectStore = tx.objectStore(OUTBOX_STORE_NAME);
        let changed = false;
        const request = objectStore.get(id);
        request.onsuccess = () => {
          const item = request.result as OutboxItem | undefined;
          if (item && !item.studentId) { objectStore.put({ ...item, studentId }); changed = true; }
        };
        tx.oncomplete = () => resolve(changed);
        tx.onerror = () => reject(tx.error ?? new Error('Failed to attribute outbox item'));
        tx.onabort = () => reject(tx.error ?? new Error('Failed to attribute outbox item'));
      });
    } finally { db.close(); }
  }

  async enqueue(item: OutboxItem): Promise<void> {
    const db = await this.openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(OUTBOX_STORE_NAME, 'readwrite');
        tx.objectStore(OUTBOX_STORE_NAME).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Failed to enqueue outbox item'));
      });
    } finally {
      db.close();
    }
  }

  async list(): Promise<OutboxItem[]> {
    const db = await this.openDb();
    try {
      return await new Promise<OutboxItem[]>((resolve, reject) => {
        const tx = db.transaction(OUTBOX_STORE_NAME, 'readonly');
        const req = tx.objectStore(OUTBOX_STORE_NAME).getAll();
        req.onsuccess = () => {
          const rows = (req.result as OutboxItem[]).slice();
          rows.sort((a, b) => a.createdAt - b.createdAt);
          resolve(rows);
        };
        req.onerror = () => reject(req.error ?? new Error('Failed to list outbox items'));
      });
    } finally {
      db.close();
    }
  }

  async update(item: OutboxItem): Promise<void> {
    await this.enqueue(item);
  }

  async remove(id: string): Promise<void> {
    const db = await this.openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(OUTBOX_STORE_NAME, 'readwrite');
        tx.objectStore(OUTBOX_STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Failed to remove outbox item'));
      });
    } finally {
      db.close();
    }
  }

  async quarantine(item: OutboxItem, reason: string): Promise<void> {
    const db = await this.openDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(QUARANTINE_STORE_NAME, 'readwrite');
        tx.objectStore(QUARANTINE_STORE_NAME).put({
          item,
          reason,
          quarantinedAt: Date.now(),
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error('Failed to quarantine outbox item'));
      });
    } finally {
      db.close();
    }
  }
}

let sharedDefaultStore: OutboxStore | null = null;

export function getDefaultOutboxStore(): OutboxStore {
  if (!sharedDefaultStore) {
    sharedDefaultStore =
      typeof indexedDB !== 'undefined'
        ? new IndexedDbOutboxStore()
        : new MemoryOutboxStore();
  }
  return sharedDefaultStore;
}

export async function enqueueOutboxItem(
  item: OutboxItem,
  store?: OutboxStore,
): Promise<void> {
  await (store ?? getDefaultOutboxStore()).enqueue(item);
}

/** Assign only an explicitly selected, unidentified item after the user verifies its owner. */
export async function attributeLegacyOutboxItem(store: OutboxStore, itemId: string, studentId: string): Promise<void> {
  if (!studentId) throw new Error('A signed-in student is required');
  if (!store.attributeIfUnowned || !await store.attributeIfUnowned(itemId, studentId)) throw new Error('This activity is no longer available for attribution');
}

export async function flushOutbox(
  sender: OutboxSender,
  store?: OutboxStore,
  onOutcome?: (item: OutboxItem, outcome: 'synced' | 'quarantined' | 'queued') => void,
): Promise<FlushOutboxResult> {
  const activeStore = store ?? getDefaultOutboxStore();
  const items = await activeStore.list();

  let flushed = 0;
  let quarantined = 0;

  for (const item of items) {
    let status = 0;
    try {
      const result = await sender(item);
      status = result.status;
    } catch {
      status = 0;
    }

    if ((status >= 200 && status < 300) || status === 409) {
      await activeStore.remove(item.id);
      flushed += 1;
      onOutcome?.(item, 'synced');
      continue;
    }

    if (status === 400 || status === 413) {
      console.warn(
        `Quarantining permanent outbox failure (HTTP ${status}) for item ${item.id} (${item.kind})`,
      );
      if (activeStore.quarantine) {
        await activeStore.quarantine(item, `HTTP ${status}`);
      }
      await activeStore.remove(item.id);
      quarantined += 1;
      onOutcome?.(item, 'quarantined');
      continue;
    }

    if (status === 403 && !item.studentId) continue;
    await activeStore.update({
      ...item,
      attempts: item.attempts + 1,
    });
    onOutcome?.(item, 'queued');
  }

  const remainingItems = await activeStore.list();
  return {
    flushed,
    remaining: remainingItems.length,
    quarantined,
  };
}

interface RecordingOutboxPayload {
  courseId?: string;
  audio: Blob;
  ladderId: string;
  rungIndex: number;
  promptText: string;
  durationMs: number;
  transcriptPreview?: string;
}

function isRecordingOutboxPayload(payload: unknown): payload is RecordingOutboxPayload {
  if (!payload || typeof payload !== 'object') {
    return false;
  }
  const candidate = payload as Record<string, unknown>;
  return (
    candidate.audio instanceof Blob &&
    (candidate.courseId === undefined || typeof candidate.courseId === 'string') &&
    typeof candidate.ladderId === 'string' &&
    typeof candidate.rungIndex === 'number' &&
    typeof candidate.promptText === 'string' &&
    typeof candidate.durationMs === 'number'
  );
}

export function createDefaultOutboxSender(
  fetchImpl: typeof fetch = fetch,
): OutboxSender {
  return async (item: OutboxItem): Promise<OutboxSendResult> => {
    // Older queued items cannot be safely attributed on a shared device.
    if (!item.studentId) return { status: 403 };
    if (item.kind === 'recording') {
      if (!isRecordingOutboxPayload(item.payload)) {
        return { status: 400 };
      }
      const formData = new FormData();
      formData.set('clientRecordingId', item.id);
      if (item.payload.courseId) formData.set('courseId', item.payload.courseId);
      formData.set('audio', item.payload.audio, 'recording.webm');
      formData.set('ladderId', item.payload.ladderId);
      formData.set('rungIndex', String(item.payload.rungIndex));
      formData.set('promptText', item.payload.promptText);
      formData.set('durationMs', String(item.payload.durationMs));
      if (item.payload.transcriptPreview) {
        formData.set('transcriptPreview', item.payload.transcriptPreview);
      }
      const res = await fetchImpl('/api/recordings', {
        method: 'POST',
        headers: { 'X-Luna-Student-Id': item.studentId },
        body: formData,
      });
      return { status: res.status };
    }

    const endpoint =
      item.kind === 'vocab_review'
        ? '/api/student/vocab-review'
        : '/api/student/attempts';

    const res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Luna-Student-Id': item.studentId },
      body: JSON.stringify(item.payload),
    });
    return { status: res.status };
  };
}

export interface UseOfflineSyncOptions {
  sender?: OutboxSender;
  store?: OutboxStore;
}

export interface UseOfflineSyncResult {
  isOnline: boolean;
  pendingCount: number;
  unattributedCount: number;
  isSyncing: boolean;
  flushNow: () => Promise<FlushOutboxResult>;
  enqueueAndFlush: (item: OutboxItem) => Promise<FlushOutboxResult>;
}

export function useOfflineSync(
  opts: UseOfflineSyncOptions = {},
): UseOfflineSyncResult {
  const storeRef = useRef<OutboxStore>(opts.store ?? getDefaultOutboxStore());
  const senderRef = useRef<OutboxSender>(opts.sender ?? createDefaultOutboxSender());
  const inFlightRef = useRef<boolean>(false);

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [unattributedCount, setUnattributedCount] = useState<number>(0);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  useEffect(() => {
    if (opts.store) {
      storeRef.current = opts.store;
    }
    if (opts.sender) {
      senderRef.current = opts.sender;
    }
  }, [opts.sender, opts.store]);

  const refreshCount = useCallback(async () => {
    const rows = await storeRef.current.list();
    setPendingCount(rows.length);
    setUnattributedCount(rows.filter(item => !item.studentId).length);
  }, []);

  const flushNow = useCallback(async (): Promise<FlushOutboxResult> => {
    if (inFlightRef.current) {
      const rows = await storeRef.current.list();
      return { flushed: 0, remaining: rows.length, quarantined: 0 };
    }
    inFlightRef.current = true;
    setIsSyncing(true);
    try {
      const result = await flushOutbox(senderRef.current, storeRef.current);
      await refreshCount();
      return result;
    } finally {
      inFlightRef.current = false;
      setIsSyncing(false);
    }
  }, [refreshCount]);

  const enqueueAndFlush = useCallback(
    async (item: OutboxItem): Promise<FlushOutboxResult> => {
      await enqueueOutboxItem(item, storeRef.current);
      await refreshCount();
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        const rows = await storeRef.current.list();
        return { flushed: 0, remaining: rows.length, quarantined: 0 };
      }
      return flushNow();
    },
    [flushNow, refreshCount],
  );

  useEffect(() => {
    void refreshCount();

    if (typeof window === 'undefined') {
      return;
    }

    const handleOnline = () => {
      setIsOnline(true);
      void flushNow();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void flushNow();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [flushNow, refreshCount]);

  return {
    isOnline,
    pendingCount,
    unattributedCount,
    isSyncing,
    flushNow,
    enqueueAndFlush,
  };
}
