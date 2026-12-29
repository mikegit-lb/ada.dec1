import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { CourseProvider } from '@/components/courses/CourseContext';
import { StudentPreferencesProvider } from '@/components/student/StudentPreferencesContext';
import { SyncStatusPill } from '@/components/student/SyncStatusPill';
import { MemoryOutboxStore } from '@/lib/offline-queue';

describe('offline activity recovery', () => {
  it('lets an adult inspect and attribute only a selected item to the signed-in student', async () => {
    const store = new MemoryOutboxStore();
    await store.enqueue({ id: 'old-1', kind: 'attempts', payload: { events: [{ promptText: 'A red apple' }] }, createdAt: 1, attempts: 0 });
    await store.enqueue({ id: 'old-2', kind: 'attempts', payload: { events: [{ promptText: 'A blue car' }] }, createdAt: 2, attempts: 0 });
    const sender = vi.fn().mockResolvedValue({ status: 500 });
    render(<StudentPreferencesProvider><CourseProvider courseId="luna-a1-a2" isDemo={false} studentId="student-1"><SyncStatusPill studentName="Ada" store={store} sender={sender} /></CourseProvider></StudentPreferencesProvider>);
    fireEvent.click(await screen.findByRole('button', { name: /review older offline activity/i }));
    expect(await screen.findByText(/red apple/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /this belongs to Ada/i })[0]!);
    await waitFor(async () => expect((await store.list())[0]?.studentId).toBe('student-1'));
    expect((await store.list())[1]?.studentId).toBeUndefined();
  });
});
