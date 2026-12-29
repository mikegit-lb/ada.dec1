import { afterEach, describe, expect, it, vi } from 'vitest';
import { syncVocabReviewBatch } from '@/app/learn/vocab/vocab-progress-client';

afterEach(() => vi.unstubAllGlobals());
describe('vocabulary review save', () => {
  it('reports rejected reviews as an error rather than saved', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 400 }));
    expect(await syncVocabReviewBatch({ isDemo: false, studentId: 'student-1', reviews: [{ clientEventId: 'event', wordId: 'word', wasCorrect: true, reviewedAt: '2026-12-29T00:00:00.000Z' }] })).toBe('error');
  });
});
