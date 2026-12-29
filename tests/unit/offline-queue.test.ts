// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  MemoryOutboxStore,
  enqueueOutboxItem,
  flushOutbox,
  createDefaultOutboxSender,
  attributeLegacyOutboxItem,
  useOfflineSync,
  type OutboxItem,
  type OutboxSender,
} from '@/lib/offline-queue';

function makeItem(
  id: string,
  kind: OutboxItem['kind'],
  createdAt: number,
): OutboxItem {
  return {
    id,
    kind,
    payload: { clientEventId: id },
    createdAt,
    attempts: 0,
  };
}

describe('IndexedDB / Memory Wi-Fi outbox retry queue', () => {
  it('retains the selected course when replaying a recording', async () => {
    let sentForm: FormData | undefined;
    const sender = createDefaultOutboxSender(async (_input, init) => {
      sentForm = init?.body as FormData;
      return { status: 201 } as Response;
    });
    await sender({ id: 'rec', studentId: 'student-one', kind: 'recording', createdAt: 0, attempts: 0, payload: { courseId: 'course-two', audio: new Blob(['audio'], { type: 'audio/webm' }), ladderId: 'l1', rungIndex: 1, promptText: 'Hello', durationMs: 1000 } });
    expect(sentForm?.get('courseId')).toBe('course-two');
    expect(sentForm?.get('clientRecordingId')).toBe('rec');
  });
  it('reports the outcome of each item without confusing a rejection for a save', async () => {
    const store = new MemoryOutboxStore();
    await store.enqueue(makeItem('bad', 'vocab_review', 0));
    const outcomes: string[] = [];
    await flushOutbox(async () => ({ status: 400 }), store, (item, outcome) => outcomes.push(`${item.id}:${outcome}`));
    expect(outcomes).toEqual(['bad:quarantined']);
  });
  it('never sends old queued activity whose student is unknown', async () => {
    const fetcher = vi.fn();
    const sender = createDefaultOutboxSender(fetcher);
    const result = await sender(makeItem('legacy', 'attempts', 0));
    expect(result.status).toBe(403);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('only attributes the selected legacy item and never changes an already owned item', async () => {
    const store = new MemoryOutboxStore();
    await store.enqueue(makeItem('legacy-1', 'attempts', 1));
    await store.enqueue(makeItem('legacy-2', 'attempts', 2));
    await attributeLegacyOutboxItem(store, 'legacy-1', 'student-one');
    expect((await store.list()).map(item => item.studentId)).toEqual(['student-one', undefined]);
    await expect(attributeLegacyOutboxItem(store, 'legacy-1', 'student-two')).rejects.toThrow();
  });
  it('does not allow two students to claim the same legacy item concurrently', async () => {
    const store = new MemoryOutboxStore();
    await store.enqueue(makeItem('legacy', 'attempts', 1));
    const claims = await Promise.allSettled([
      attributeLegacyOutboxItem(store, 'legacy', 'student-one'),
      attributeLegacyOutboxItem(store, 'legacy', 'student-two'),
    ]);
    expect(claims.filter(claim => claim.status === 'fulfilled')).toHaveLength(1);
  });
  it('attaches the owning student to queued retries', async () => {
    const fetcher = vi.fn().mockResolvedValue({ status: 200 });
    const sender = createDefaultOutboxSender(fetcher);
    await sender({ ...makeItem('owned', 'attempts', 0), studentId: 'student-one' });
    expect(fetcher).toHaveBeenCalledWith('/api/student/attempts', expect.objectContaining({ headers: expect.objectContaining({ 'X-Luna-Student-Id': 'student-one' }) }));
  });
  it('removes only succeeded (2xx/409) items on partial failure and retries remaining item cleanly without duplicates', async () => {
    const store = new MemoryOutboxStore();
    await enqueueOutboxItem(makeItem('attempt-1', 'attempts', 100), store);
    await enqueueOutboxItem(makeItem('attempt-2', 'attempts', 200), store);
    await enqueueOutboxItem(makeItem('rec-3', 'recording', 300), store);

    const sentFirstPass: string[] = [];
    const partialSender: OutboxSender = async (item) => {
      sentFirstPass.push(item.id);
      if (item.id === 'attempt-1') return { status: 200 };
      if (item.id === 'attempt-2') return { status: 500 };
      return { status: 201 };
    };

    const firstResult = await flushOutbox(partialSender, store);
    expect(sentFirstPass).toEqual(['attempt-1', 'attempt-2', 'rec-3']);
    expect(firstResult).toEqual({ flushed: 2, remaining: 1, quarantined: 0 });

    const remainingAfterFirst = await store.list();
    expect(remainingAfterFirst).toHaveLength(1);
    expect(remainingAfterFirst[0]?.id).toBe('attempt-2');
    expect(remainingAfterFirst[0]?.attempts).toBe(1);

    // Network recovers: second flush sends ONLY attempt-2 and empties queue
    const sentSecondPass: string[] = [];
    const recoverySender: OutboxSender = async (item) => {
      sentSecondPass.push(item.id);
      return { status: 409 }; // idempotent duplicate treated as synced
    };

    const secondResult = await flushOutbox(recoverySender, store);
    expect(sentSecondPass).toEqual(['attempt-2']);
    expect(secondResult).toEqual({ flushed: 1, remaining: 0, quarantined: 0 });
    await expect(store.list()).resolves.toHaveLength(0);
  });

  it('preserves items in order when sender throws a network error', async () => {
    const store = new MemoryOutboxStore();
    await enqueueOutboxItem(makeItem('ev-1', 'vocab_review', 10), store);
    await enqueueOutboxItem(makeItem('ev-2', 'attempts', 20), store);

    const offlineSender: OutboxSender = async () => {
      throw new Error('Failed to fetch');
    };

    const res = await flushOutbox(offlineSender, store);
    expect(res).toEqual({ flushed: 0, remaining: 2, quarantined: 0 });
    const queued = await store.list();
    expect(queued.map((i) => i.id)).toEqual(['ev-1', 'ev-2']);
    expect(queued.every((i) => i.attempts === 1)).toBe(true);
  });

  it('quarantines permanent 400 and 413 validation errors without blocking later items', async () => {
    const store = new MemoryOutboxStore();
    await enqueueOutboxItem(makeItem('bad-400', 'attempts', 100), store);
    await enqueueOutboxItem(makeItem('too-big-413', 'recording', 200), store);
    await enqueueOutboxItem(makeItem('good-200', 'vocab_review', 300), store);

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const sender: OutboxSender = async (item) => {
        if (item.id === 'bad-400') return { status: 400 };
        if (item.id === 'too-big-413') return { status: 413 };
        return { status: 200 };
      };

      const res = await flushOutbox(sender, store);
      expect(res).toEqual({ flushed: 1, remaining: 0, quarantined: 2 });
      await expect(store.list()).resolves.toHaveLength(0);
      expect(store.quarantined.map((q) => q.item.id)).toEqual([
        'bad-400',
        'too-big-413',
      ]);
    } finally {
      warnSpy.mockRestore();
    }
  });

  it('auto-flushes queued items when window fires online event via useOfflineSync', async () => {
    const store = new MemoryOutboxStore();
    await enqueueOutboxItem(makeItem('queued-1', 'attempts', 100), store);

    const sent: string[] = [];
    const sender: OutboxSender = async (item) => {
      sent.push(item.id);
      return { status: 200 };
    };

    const { result } = renderHook(() => useOfflineSync({ sender, store }));

    await act(async () => {
      window.dispatchEvent(new Event('online'));
      await Promise.resolve();
    });

    expect(sent).toEqual(['queued-1']);
    expect(result.current.pendingCount).toBe(0);
  });
});
