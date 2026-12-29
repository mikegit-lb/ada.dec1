import { describe, expect, it, vi } from 'vitest';
const queue = vi.hoisted(() => vi.fn());
vi.mock('@/lib/offline-queue', () => ({ enqueueOutboxItem: queue }));
import { syncLessonAttempts } from '@/lib/lesson-sync';

const payload = { courseId: 'course-two', events: [{ clientEventId: 'event-1', topicType: 'reading', topicId: 'story-1', questionId: 'q1', promptText: 'Question?', expectedAnswer: 'yes', chosenAnswer: 'yes', wasCorrect: true }] };
describe('lesson progress sync', () => {
  it('does not send demo practice to the server', async () => {
    const fetcher = vi.fn();
    expect(await syncLessonAttempts(payload, true, fetcher)).toBe('demo');
    expect(fetcher).not.toHaveBeenCalled();
  });
  it('preserves course and event IDs in offline retries', async () => {
    queue.mockReset();
    expect(await syncLessonAttempts(payload, false, vi.fn().mockRejectedValue(new Error('offline')), 'student-one')).toBe('queued');
    expect(queue).toHaveBeenCalledWith(expect.objectContaining({ kind: 'attempts', studentId: 'student-one', payload }));
  });
});
