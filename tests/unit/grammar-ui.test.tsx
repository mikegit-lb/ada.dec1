import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import * as voiceAssist from '@/lib/voice-assist';
import { GRAMMAR_UNITS, GRAMMAR_WORLDS } from '@/content/grammar';
import { StudentPreferencesProvider } from '@/components/student/StudentPreferencesContext';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { GrammarUnitPlayer } from '@/components/grammar/GrammarUnitPlayer';
import { GrammarMapBrowser } from '@/components/grammar/GrammarMapBrowser';
import { CourseProvider } from '@/components/courses/CourseContext';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  if (typeof window.localStorage?.clear === 'function') {
    window.localStorage.clear();
  }
});

const UNIT_1 = GRAMMAR_UNITS[0]!;

describe('Grammar Lab UI (GrammarUnitPlayer & GrammarMapBrowser)', () => {
  it('restores a signed-in student’s saved course crowns from the server', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ topicProgress: [{ topicType: 'grammar', topicId: UNIT_1.id, crowns: 2 }] }), { status: 200 })));
    render(<StudentPreferencesProvider><CourseProvider courseId="luna-a1-a2" isDemo={false} studentId="student-one"><GrammarMapBrowser worlds={GRAMMAR_WORLDS} units={GRAMMAR_UNITS} /></CourseProvider></StudentPreferencesProvider>);
    expect(await screen.findByLabelText('2 of 3 crowns')).toBeInTheDocument();
    vi.unstubAllGlobals();
  });
  it('renders visual rule cards, toggles Turkish Trap Card with Yardım button, and plays example audio', () => {
    const speakSpy = vi
      .spyOn(voiceAssist, 'speakPhrase')
      .mockResolvedValue('clip');

    render(
      <StudentPreferencesProvider>
        <StudentTopBar isDemo={true} />
        <GrammarUnitPlayer unit={UNIT_1} />
      </StudentPreferencesProvider>,
    );

    // Visual rule cards render
    expect(screen.getByText(UNIT_1.ruleCards[0]!.titleEn)).toBeInTheDocument();
    expect(
      screen.getByText(UNIT_1.ruleCards[0]!.formula.replace(/\s+/g, ' ')),
    ).toBeInTheDocument();

    // Turkish Trap Card is visible when Yardım is ON
    expect(screen.getByText(/Dikkat! Türkçe Tuzak/i)).toBeInTheDocument();
    expect(screen.getByText(UNIT_1.trTrap.mistakeEn)).toBeInTheDocument();

    // Toggling 🇹🇷 Yardım OFF hides the Turkish Trap Card
    const yardimBtn = screen.getByRole('button', { name: /yardım/i });
    fireEvent.click(yardimBtn);
    expect(screen.queryByText(/Dikkat! Türkçe Tuzak/i)).not.toBeInTheDocument();

    // Toggling back ON shows it again
    fireEvent.click(yardimBtn);
    expect(screen.getByText(/Dikkat! Türkçe Tuzak/i)).toBeInTheDocument();

    // Tap-to-hear audio example button invokes speakPhrase
    const firstExample = UNIT_1.ruleCards[0]!.examples[0]!;
    const audioButtons = screen.getAllByRole('button', {
      name: new RegExp(`hear example.*${firstExample.en.slice(0, 12)}`, 'i'),
    });
    expect(audioButtons.length).toBeGreaterThan(0);
    fireEvent.click(audioButtons[0]!);
    expect(speakSpy).toHaveBeenCalledWith(
      firstExample.en,
      expect.objectContaining({ voice: 'female', rate: 1 }),
    );
  });

  it('transitions into Guided Practice and grades a question cleanly', () => {
    render(
      <StudentPreferencesProvider>
        <GrammarUnitPlayer unit={UNIT_1} />
      </StudentPreferencesProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /start guided practice/i }));
    expect(screen.getByText(/Question 1 of/i)).toBeInTheDocument();

    const firstExercise = UNIT_1.guidedPractice[0]!;
    if (firstExercise.kind === 'mcq') {
      const correctOption = firstExercise.options[firstExercise.correctIndex]!;
      fireEvent.click(
        screen.getByRole('button', {
          name: new RegExp(`^${correctOption.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i'),
        }),
      );
      expect(screen.getByText(/Awesome job/i)).toBeInTheDocument();
    }
  });

  it('renders open 7-World GrammarMapBrowser with Recommended Next and all 40 unit links', () => {
    render(
      <StudentPreferencesProvider>
        <GrammarMapBrowser worlds={GRAMMAR_WORLDS} units={GRAMMAR_UNITS} />
      </StudentPreferencesProvider>,
    );

    expect(screen.getByText(/Recommended Next/i)).toBeInTheDocument();
    for (const world of GRAMMAR_WORLDS) {
      expect(screen.getByText(world.titleEn)).toBeInTheDocument();
    }

    const links = screen.getAllByRole('link');
    const hrefs = new Set(links.map((l) => l.getAttribute('href')));
    for (const unit of GRAMMAR_UNITS) {
      expect(hrefs.has(`/learn/grammar/${unit.slug}`)).toBe(true);
    }
  });
});
