import { describe, it, expect } from 'vitest';
import {
  A1_PASSAGES,
  A2_PASSAGES,
  READING_PASSAGES,
  getReadingPassageBySlug,
  getReadingPassageById,
} from '@/content/reading';
import {
  READING_THEMES,
  countPassageWords,
  glossaryWordAppearsInText,
  validateReadingCatalog,
  type ReadingQuestionType,
  type ReadingTheme,
} from '@/content/types';

const SPEC_TITLES: readonly string[] = [
  // Animals & Nature (4)
  'Mochi the Rescue Kitten',
  'The Clever Octopus',
  'Journey of the Monarch Butterfly',
  'Glowing Ocean Secrets',
  // Science & Space (3)
  'Breakfast on the Space Station',
  'How Rainbows Are Made',
  "Girls' Robotics Club",
  // Culture & World (4)
  'The Friendly Cats of Istanbul',
  'Cherry Blossom Picnic in Japan',
  'Floating Boats in Thailand',
  'Games Kids Played in Ancient Egypt',
  // Mystery & Adventure (4)
  'The Mystery of the Missing Bookmark',
  'Secret Code in the Treehouse',
  'Camping Under a Million Stars',
  "The Map in Grandma's Attic",
  // Creativity & Sports (4)
  'Making a Stop-Motion Film',
  "Maya's First Skateboard Trick",
  'The Surprise Birthday Cake',
  'How Cartoons Come Alive',
  // Friendship & Everyday Life (5)
  'The New Girl in Class 4B',
  'Pen Pals Across the Sea',
  'Rainy Saturday Board Game Cup',
  'Designing My Dream Desk',
  'Helping at the Animal Shelter',
];

const EXPECTED_THEME_COUNTS: Readonly<Record<ReadingTheme, number>> = {
  animals_nature: 4,
  science_space: 3,
  culture_world: 4,
  mystery_adventure: 4,
  creativity_sports: 4,
  friendship_life: 5,
};

const ALL_QUESTION_TYPES: readonly ReadingQuestionType[] = [
  'main_idea',
  'detail',
  'true_false',
  'vocab_in_context',
  'sequence',
];

describe('Reading Catalog (24 A1-A2 Passages)', () => {
  it('passes validateReadingCatalog with zero errors', () => {
    const report = validateReadingCatalog(READING_PASSAGES);
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.stats.totalPassages).toBe(24);
    expect(report.stats.a1Passages).toBe(12);
    expect(report.stats.a2Passages).toBe(12);
    expect(report.stats.themesCovered).toBe(6);
    expect(report.stats.totalQuestions).toBe(120);
  });

  it('contains exactly 12 A1 and 12 A2 passages combined into 24 READING_PASSAGES', () => {
    expect(A1_PASSAGES).toHaveLength(12);
    expect(A2_PASSAGES).toHaveLength(12);
    expect(READING_PASSAGES).toHaveLength(24);
    expect(A1_PASSAGES.every((p) => p.level === 'A1')).toBe(true);
    expect(A2_PASSAGES.every((p) => p.level === 'A2')).toBe(true);
  });

  it('matches all 24 Spec §5.3 titles across all 6 themes with exact theme counts', () => {
    const actualTitles = new Set(READING_PASSAGES.map((p) => p.titleEn));
    expect(actualTitles.size).toBe(24);
    for (const expectedTitle of SPEC_TITLES) {
      expect(actualTitles.has(expectedTitle), `Missing spec title: ${expectedTitle}`).toBe(true);
    }

    const themeCounts: Record<ReadingTheme, number> = {
      animals_nature: 0,
      science_space: 0,
      culture_world: 0,
      mystery_adventure: 0,
      creativity_sports: 0,
      friendship_life: 0,
    };

    for (const passage of READING_PASSAGES) {
      themeCounts[passage.theme] += 1;
    }

    for (const theme of READING_THEMES) {
      expect(themeCounts[theme], `Theme count mismatch for ${theme}`).toBe(
        EXPECTED_THEME_COUNTS[theme],
      );
    }
  });

  it('keeps every A1 passage strictly within 60-110 words and every A2 passage strictly within 110-180 words', () => {
    for (const passage of A1_PASSAGES) {
      const words = countPassageWords(passage.sentences);
      expect(
        words,
        `${passage.id} (${passage.titleEn}) has ${words} words (expected 60-110)`,
      ).toBeGreaterThanOrEqual(60);
      expect(
        words,
        `${passage.id} (${passage.titleEn}) has ${words} words (expected 60-110)`,
      ).toBeLessThanOrEqual(110);
    }

    for (const passage of A2_PASSAGES) {
      const words = countPassageWords(passage.sentences);
      expect(
        words,
        `${passage.id} (${passage.titleEn}) has ${words} words (expected 110-180)`,
      ).toBeGreaterThanOrEqual(110);
      expect(
        words,
        `${passage.id} (${passage.titleEn}) has ${words} words (expected 110-180)`,
      ).toBeLessThanOrEqual(180);
    }
  });

  it('provides clean sentences, >=5 matching Turkish glossary words, all 5 question types, and EN+TR reflections per passage', () => {
    for (const passage of READING_PASSAGES) {
      expect(passage.sentences.length).toBeGreaterThanOrEqual(6);
      for (const sentence of passage.sentences) {
        expect(sentence.trim().length).toBeGreaterThan(0);
      }

      const fullText = passage.sentences.join(' ');
      expect(passage.glossary.length).toBeGreaterThanOrEqual(5);
      for (const entry of passage.glossary) {
        expect(entry.turkish.trim().length).toBeGreaterThan(0);
        expect(
          glossaryWordAppearsInText(entry.word, fullText),
          `${passage.id}: glossary word "${entry.word}" not found in passage text`,
        ).toBe(true);
      }

      expect(passage.questions).toHaveLength(5);
      const questionTypes = new Set(passage.questions.map((q) => q.type));
      for (const requiredType of ALL_QUESTION_TYPES) {
        expect(
          questionTypes.has(requiredType),
          `${passage.id}: missing question type "${requiredType}"`,
        ).toBe(true);
      }

      for (const q of passage.questions) {
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.correctIndex).toBeGreaterThanOrEqual(0);
        expect(q.correctIndex).toBeLessThan(q.options.length);
        expect(q.promptTr?.trim().length).toBeGreaterThan(0);
        expect(q.explanationTr?.trim().length).toBeGreaterThan(0);
      }

      expect(passage.reflectionPromptEn.trim().length).toBeGreaterThan(0);
      expect(passage.reflectionPromptTr.trim().length).toBeGreaterThan(0);
    }
  });

  it('supports lookup by slug and id', () => {
    const mochi = getReadingPassageBySlug('mochi-the-rescue-kitten');
    expect(mochi?.titleEn).toBe('Mochi the Rescue Kitten');
    expect(mochi?.level).toBe('A1');

    const istanbul = getReadingPassageBySlug('the-friendly-cats-of-istanbul');
    expect(istanbul?.titleEn).toBe('The Friendly Cats of Istanbul');
    expect(istanbul?.theme).toBe('culture_world');

    const space = getReadingPassageBySlug('breakfast-on-the-space-station');
    expect(space?.titleEn).toBe('Breakfast on the Space Station');

    const byId = getReadingPassageById('read-a2-12');
    expect(byId?.slug).toBe('helping-at-the-animal-shelter');

    expect(getReadingPassageBySlug('non-existent-story')).toBeUndefined();
    expect(getReadingPassageById('non-existent-id')).toBeUndefined();
  });
});
