import { describe, expect, it } from 'vitest';
import {
  calculateCrowns,
  gradeExercise,
  normalizeAnswer,
} from '@/lib/grading';
import type {
  BuilderExercise,
  FillExercise,
  McqExercise,
  SortExercise,
  SpotMistakeExercise,
} from '@/content/types';

describe('grading: normalizeAnswer (Review Focus #1 & #5)', () => {
  it('handles curly apostrophes, extra whitespace, case, and trailing punctuation', () => {
    expect(normalizeAnswer('  Doesn’t! ')).toBe("doesn't");
    expect(normalizeAnswer("  I'm   happy...  ")).toBe("i'm happy");
    expect(normalizeAnswer('She’s a student?')).toBe("she's a student");
  });

  it('normalizes Turkish dotted İ and dotless ı safely into ASCII i', () => {
    expect(normalizeAnswer('İs')).toBe('is');
    expect(normalizeAnswer('I\u0307s')).toBe('is');
    expect(normalizeAnswer('pıcnıc')).toBe('picnic');
    expect(normalizeAnswer('KİTTEN')).toBe('kitten');
  });
});

describe('grading: gradeExercise across all 5 ExerciseItem kinds', () => {
  it('grades mcq exercises accurately', () => {
    const mcq: McqExercise = {
      id: 'mcq-1',
      kind: 'mcq',
      promptEn: 'She ___ my best friend.',
      options: ['am', 'is', 'are'],
      correctIndex: 1,
      hintTr: 'She ile "is" kullanılır.',
    };

    const right = gradeExercise(mcq, { kind: 'mcq', selectedIndex: 1 });
    expect(right.correct).toBe(true);
    expect(right.expectedDisplay).toBe('is');

    const wrong = gradeExercise(mcq, { kind: 'mcq', selectedIndex: 2 });
    expect(wrong.correct).toBe(false);
    expect(wrong.hintTr).toBe('She ile "is" kullanılır.');
  });

  it('grades fill exercises with contraction, curly apostrophe, and Turkish İ tolerance', () => {
    const fill: FillExercise = {
      id: 'fill-1',
      kind: 'fill',
      promptEn: 'Complete the negative sentence.',
      sentenceWithBlank: 'He ___ like spiders.',
      acceptedAnswers: ["doesn't", 'does not'],
    };

    expect(gradeExercise(fill, { kind: 'fill', value: "doesn't" }).correct).toBe(true);
    expect(gradeExercise(fill, { kind: 'fill', value: 'doesnt' }).correct).toBe(true);
    expect(gradeExercise(fill, { kind: 'fill', value: '  Doesn’t!  ' }).correct).toBe(true);
    expect(gradeExercise(fill, { kind: 'fill', value: 'DOES NOT.' }).correct).toBe(true);
    expect(gradeExercise(fill, { kind: 'fill', value: "don't" }).correct).toBe(false);

    const turkishFill: FillExercise = {
      id: 'fill-2',
      kind: 'fill',
      promptEn: 'Fill in the verb to be.',
      sentenceWithBlank: 'Luna ___ a purple cat.',
      acceptedAnswers: ['is'],
    };
    expect(gradeExercise(turkishFill, { kind: 'fill', value: 'İs' }).correct).toBe(true);
  });

  it('grades builder exercises by exact normalized token sequence', () => {
    const builder: BuilderExercise = {
      id: 'builder-1',
      kind: 'builder',
      promptEn: 'Build the sentence.',
      correctOrder: ['Luna', 'loves', 'reading', 'books.'],
      distractors: ['is'],
    };

    expect(
      gradeExercise(builder, {
        kind: 'builder',
        tokens: ['Luna', 'loves', 'reading', 'books.'],
      }).correct,
    ).toBe(true);

    expect(
      gradeExercise(builder, {
        kind: 'builder',
        tokens: ['Luna', 'reading', 'loves', 'books.'],
      }).correct,
    ).toBe(false);
  });

  it('grades spot_mistake exercises checking both token index and replacement', () => {
    const spot: SpotMistakeExercise = {
      id: 'spot-1',
      kind: 'spot_mistake',
      promptEn: 'Tap the wrong word and fix it.',
      sentenceTokens: ['She', 'go', 'to', 'school', 'every', 'day.'],
      mistakeIndex: 1,
      correctionOptions: ['goes', 'going', 'went'],
      correctReplacement: 'goes',
    };

    expect(
      gradeExercise(spot, {
        kind: 'spot_mistake',
        selectedIndex: 1,
        replacement: 'Goes',
      }).correct,
    ).toBe(true);

    expect(
      gradeExercise(spot, {
        kind: 'spot_mistake',
        selectedIndex: 0,
        replacement: 'goes',
      }).correct,
    ).toBe(false);

    expect(
      gradeExercise(spot, {
        kind: 'spot_mistake',
        selectedIndex: 1,
        replacement: 'going',
      }).correct,
    ).toBe(false);
  });

  it('grades sort exercises verifying every item is placed in the right category', () => {
    const sort: SortExercise = {
      id: 'sort-1',
      kind: 'sort',
      promptEn: 'Sort into a or an.',
      categories: [
        { id: 'cat-a', labelEn: 'a' },
        { id: 'cat-an', labelEn: 'an' },
      ],
      items: [
        { id: 'i1', text: 'apple', categoryId: 'cat-an' },
        { id: 'i2', text: 'kitten', categoryId: 'cat-a' },
        { id: 'i3', text: 'umbrella', categoryId: 'cat-an' },
      ],
    };

    expect(
      gradeExercise(sort, {
        kind: 'sort',
        assignments: { i1: 'cat-an', i2: 'cat-a', i3: 'cat-an' },
      }).correct,
    ).toBe(true);

    expect(
      gradeExercise(sort, {
        kind: 'sort',
        assignments: { i1: 'cat-a', i2: 'cat-a', i3: 'cat-an' },
      }).correct,
    ).toBe(false);
  });
});

describe('grading: calculateCrowns', () => {
  it('awards 3/2/1/0 crowns at exact percentage thresholds', () => {
    expect(calculateCrowns(5, 5)).toBe(3); // 100%
    expect(calculateCrowns(9, 10)).toBe(3); // 90%
    expect(calculateCrowns(4, 5)).toBe(2); // 80%
    expect(calculateCrowns(7, 10)).toBe(2); // 70%
    expect(calculateCrowns(3, 5)).toBe(1); // 60%
    expect(calculateCrowns(5, 10)).toBe(1); // 50%
    expect(calculateCrowns(2, 5)).toBe(0); // 40%
    expect(calculateCrowns(0, 0)).toBe(0);
  });
});
