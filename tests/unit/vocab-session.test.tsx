import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { StudentPreferencesProvider } from '@/components/student/StudentPreferencesContext';
import { VocabSessionPlayer } from '@/components/vocab/VocabSessionPlayer';
import { VocabGarden } from '@/components/vocab/VocabGarden';
import { ExerciseRunner } from '@/components/exercises/ExerciseRunner';
import { TopicMiniGame } from '@/components/games/TopicMiniGame';
import type { ExerciseItem, VocabSet, VocabWord } from '@/content/types';

afterEach(() => {
  cleanup();
  if (typeof window.localStorage?.clear === 'function') {
    window.localStorage.clear();
  }
});

const SAMPLE_WORDS: readonly VocabWord[] = [
  {
    id: 'w-kitten',
    setId: 'set-pets',
    word: 'kitten',
    turkish: 'yavru kedi',
    emoji: '🐱',
    cefr: 'A1',
    partOfSpeech: 'noun',
    exampleEn: 'The little kitten sleeps on my bed.',
    exampleTr: 'Küçük yavru kedi yatağımda uyuyor.',
  },
  {
    id: 'w-picnic',
    setId: 'set-pets',
    word: 'picnic',
    turkish: 'piknik',
    emoji: '🧺',
    cefr: 'A1',
    partOfSpeech: 'noun',
    exampleEn: 'We have a sunny picnic in the park.',
    exampleTr: 'Parkta güneşli bir piknik yaparız.',
  },
];

describe('VocabSessionPlayer: 5-stage repetitive loop, re-queue & Turkish İ safety (Review Focus #5)', () => {
  it('progresses through all 5 stages, re-queues missed words in Stage 4, and accepts Turkish İ typing', () => {
    const onComplete = vi.fn();
    const onStageAttempt = vi.fn();

    render(
      <StudentPreferencesProvider>
        <VocabSessionPlayer
          words={SAMPLE_WORDS}
          setTitleEn="Pets & Fun"
          setTitleTr="Evcil Hayvanlar"
          onStageAttempt={onStageAttempt}
          onSessionComplete={onComplete}
        />
      </StudentPreferencesProvider>,
    );

    // ── Stage 1: See & Hear ──
    expect(screen.getByText(/Stage 1 of 5/i)).toBeInTheDocument();
    expect(screen.getByText('kitten')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /next word/i }));
    expect(screen.getByText('picnic')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /start quick match/i }));

    // ── Stage 2: Quick Match ──
    expect(screen.getByText(/Stage 2 of 5/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^kitten$/i }));
    fireEvent.click(screen.getByRole('button', { name: /yavru kedi/i }));
    fireEvent.click(screen.getByRole('button', { name: /^picnic$/i }));
    fireEvent.click(screen.getByRole('button', { name: /piknik/i }));
    fireEvent.click(screen.getByRole('button', { name: /continue to listen/i }));

    // ── Stage 3: Listen & Catch ──
    expect(screen.getByText(/Stage 3 of 5/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /kitten/i }));
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    fireEvent.click(screen.getByRole('button', { name: /picnic/i }));
    fireEvent.click(screen.getByRole('button', { name: /continue to spell builder/i }));

    // ── Stage 4: Spell Builder (miss "kitten" once → re-queued, then pass "picnic" with Turkish İ!) ──
    expect(screen.getByText(/Stage 4 of 5/i)).toBeInTheDocument();
    const spellInput = screen.getByLabelText(/type or tap letters/i);

    // Deliberately miss "kitten" first
    fireEvent.change(spellInput, { target: { value: 'kitt' } });
    fireEvent.click(screen.getByRole('button', { name: /check spelling/i }));
    expect(screen.getByText(/try it again soon/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /next/i }));

    // Answer "picnic" using Turkish capital dotted İ and dotless ı!
    const spellInput2 = screen.getByLabelText(/type or tap letters/i);
    fireEvent.change(spellInput2, { target: { value: 'PİCNıC' } });
    fireEvent.click(screen.getByRole('button', { name: /check spelling/i }));
    expect(screen.getByText(/awesome spelling/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /next/i }));

    // "kitten" must be re-queued right here before advancing to Stage 5!
    expect(screen.getByText(/yavru kedi/i)).toBeInTheDocument();
    const spellInputRetry = screen.getByLabelText(/type or tap letters/i);
    fireEvent.change(spellInputRetry, { target: { value: 'KİTTEN' } });
    fireEvent.click(screen.getByRole('button', { name: /check spelling/i }));
    fireEvent.click(screen.getByRole('button', { name: /continue to sentence fit/i }));

    // ── Stage 5: Sentence Fit ──
    expect(screen.getByText(/Stage 5 of 5/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^kitten$/i }));
    fireEvent.click(screen.getByRole('button', { name: /next/i }));
    fireEvent.click(screen.getByRole('button', { name: /^picnic$/i }));
    fireEvent.click(screen.getByRole('button', { name: /finish session/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onStageAttempt).toHaveBeenCalled();
  });
});

describe('VocabGarden, ExerciseRunner & TopicMiniGame rendering', () => {
  it('renders VocabGarden stats and set links', () => {
    const sets: VocabSet[] = [
      {
        id: 'set-pets',
        order: 1,
        titleEn: 'Pets & Fun',
        titleTr: 'Evcil Hayvanlar',
        emoji: '🐾',
      },
    ];

    render(
      <StudentPreferencesProvider>
        <VocabGarden sets={sets} words={SAMPLE_WORDS} srsMap={new Map()} dueCount={2} />
      </StudentPreferencesProvider>,
    );

    expect(screen.getByRole('heading', { name: new RegExp(`${SAMPLE_WORDS.length}-Word Garden`, 'i') })).toBeInTheDocument();
    expect(screen.getByText('Pets & Fun')).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Pets & Fun/i });
    expect(link).toHaveAttribute('href', '/learn/vocab/set-pets');
  });

  it('runs mixed exercises in ExerciseRunner and calculates crowns on completion', () => {
    const onComplete = vi.fn();
    const items: ExerciseItem[] = [
      {
        id: 'ex-1',
        kind: 'mcq',
        promptEn: 'I ___ a student.',
        options: ['am', 'is', 'are'],
        correctIndex: 0,
      },
      {
        id: 'ex-2',
        kind: 'fill',
        promptEn: 'Fill in the blank.',
        sentenceWithBlank: 'She ___ like rain.',
        acceptedAnswers: ["doesn't", 'does not'],
      },
    ];

    render(
      <StudentPreferencesProvider>
        <ExerciseRunner items={items} onComplete={onComplete} />
      </StudentPreferencesProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /^am$/i }));
    fireEvent.click(screen.getByRole('button', { name: /next question/i }));

    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: 'Doesn’t' } });
    fireEvent.click(screen.getByRole('button', { name: /check answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /finish/i }));

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0]?.[0]).toMatchObject({
      correctCount: 2,
      totalCount: 2,
      crowns: 3,
    });
  });

  it('renders TopicMiniGame truefalse mode cleanly and finishes', () => {
    const onFinish = vi.fn();
    render(
      <StudentPreferencesProvider>
        <TopicMiniGame
          mode="truefalse"
          title="Quick Blitz"
          items={[
            {
              id: 'tf-1',
              prompt: 'She is happy.',
              answer: 'true',
              turkish: 'O mutlu.',
            },
          ]}
          onFinish={onFinish}
        />
      </StudentPreferencesProvider>,
    );

    expect(screen.getByText('Quick Blitz')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^true$/i }));
    fireEvent.click(screen.getByRole('button', { name: /collect stars/i }));
    expect(onFinish).toHaveBeenCalledTimes(1);
  });
});
