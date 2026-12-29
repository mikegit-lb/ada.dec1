import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { CourseProvider } from '@/components/courses/CourseContext';
import * as voiceAssist from '@/lib/voice-assist';
import { StudentPreferencesProvider } from '@/components/student/StudentPreferencesContext';
import { ReadingPlayer } from '@/components/reading/ReadingPlayer';
import { READING_PASSAGES } from '@/content/reading';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  if (typeof window.localStorage?.clear === 'function') {
    window.localStorage.clear();
  }
});

const FIRST_PASSAGE = READING_PASSAGES[0]!;

describe('ReadingPlayer: glossary popover, sentence-synced audio & reflection form', () => {
  it('keeps a demo reflection local without making a write request', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(<StudentPreferencesProvider><CourseProvider courseId="luna-a1-a2" isDemo={true}><ReadingPlayer passage={FIRST_PASSAGE} /></CourseProvider></StudentPreferencesProvider>);
    fireEvent.change(screen.getByLabelText(/your reflection/i), { target: { value: 'A lovely story' } });
    fireEvent.click(screen.getByRole('button', { name: /save my reflection/i }));
    expect(await screen.findByText(/saved in demo mode/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it('opens an inline Turkish glossary popover when clicking a highlighted word without navigating away', () => {
    render(
      <StudentPreferencesProvider>
        <ReadingPlayer passage={FIRST_PASSAGE} />
      </StudentPreferencesProvider>,
    );

    const firstGlossary = FIRST_PASSAGE.glossary[0]!;
    const glossaryButtons = screen.getAllByRole('button', {
      name: new RegExp(`^${firstGlossary.word}$`, 'i'),
    });

    expect(glossaryButtons.length).toBeGreaterThan(0);
    fireEvent.click(glossaryButtons[0]!);

    const popover = screen.getByRole('dialog', { name: /glossary/i });
    expect(popover).toBeInTheDocument();
    expect(popover).toHaveTextContent(firstGlossary.turkish);
  });

  it('highlights sentence 0 and invokes speak with sentence 0 text when clicking Listen to Story', async () => {
    const speakSpy = vi
      .spyOn(voiceAssist, 'speakPhrase')
      .mockResolvedValue('tts');

    render(
      <StudentPreferencesProvider>
        <ReadingPlayer passage={FIRST_PASSAGE} />
      </StudentPreferencesProvider>,
    );

    const listenButton = screen.getByRole('button', { name: /listen to story/i });
    fireEvent.click(listenButton);

    const sentence0 = screen.getByTestId('reading-sentence-0');
    expect(sentence0).toHaveAttribute('data-active', 'true');

    await waitFor(() => {
      expect(speakSpy).toHaveBeenCalledWith(
        FIRST_PASSAGE.sentences[0],
        expect.objectContaining({ voice: 'female', rate: 1 }),
      );
    });
  });

  it('rejects blank reflection whitespace and posts valid { passageId, responseText }', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          ok: true,
          reflection: {
            id: 'ref-1',
            passageId: FIRST_PASSAGE.id,
            responseText: 'I love kittens too!',
          },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(
      <StudentPreferencesProvider>
        <ReadingPlayer passage={FIRST_PASSAGE} />
      </StudentPreferencesProvider>,
    );

    const textarea = screen.getByLabelText(/your reflection/i);
    const submitBtn = screen.getByRole('button', { name: /save my reflection/i });

    // Blank whitespace should be rejected client-side without calling fetch
    fireEvent.change(textarea, { target: { value: '    \n  ' } });
    fireEvent.click(submitBtn);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    // Valid reflection posts exact JSON payload
    fireEvent.change(textarea, { target: { value: '  I love kittens too!  ' } });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/student/reading-reflection',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            courseId: 'luna-a1-a2',
            passageId: FIRST_PASSAGE.id,
            responseText: 'I love kittens too!',
          }),
        }),
      );
    });

    expect(await screen.findByText(/reflection saved/i)).toBeInTheDocument();
  });

  it('handles 401 Demo Mode gracefully when saving a reflection without throwing', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: 'Authentication required' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    render(
      <StudentPreferencesProvider>
        <ReadingPlayer passage={FIRST_PASSAGE} />
      </StudentPreferencesProvider>,
    );

    const textarea = screen.getByLabelText(/your reflection/i);
    fireEvent.change(textarea, { target: { value: 'This story made me smile!' } });
    fireEvent.click(screen.getByRole('button', { name: /save my reflection/i }));

    expect(await screen.findByText(/saved in demo mode/i)).toBeInTheDocument();
  });
});
