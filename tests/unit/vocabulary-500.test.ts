import { describe, it, expect } from 'vitest';
import {
  validateVocabCatalog,
  normalizeVocabWordKey,
  glossaryWordAppearsInText,
  VocabSetSchema,
  VocabWordSchema,
} from '@/content/types';
import {
  VOCAB_SETS,
  VOCAB_WORDS,
  getWordsBySetId,
  getWordById,
} from '@/content/vocabulary';

const EXPECTED_SET_TITLES: readonly string[] = [
  'Morning & Daily Routine',
  'Bedroom & Home',
  'Kitchen & Cooking',
  'School & Classroom',
  'School Subjects & Learning',
  'Family & Friends',
  'Feelings & Personality',
  'Food & Drinks',
  'Fruits, Veggies & Snacks',
  'Clothes & Accessories',
  'Pets & Farm Animals',
  'Wild Animals & Nature',
  'Weather & Seasons',
  'Body & Health',
  'Sports & Active Play',
  'Music, Art & Crafts',
  'Town, Places & Directions',
  'Transport & Travel',
  'Jobs & Community Helpers',
  'Technology & Media',
  'Shopping & Money',
  'Holidays & Celebrations',
  'Everyday Action Verbs',
  'Everyday Adjectives',
  'Time, Calendar & Useful Everyday Expressions',
];

describe('500 Everyday Words Vocabulary Catalog', () => {
  it('passes validateVocabCatalog with exact 25 sets x 20 unique words = 500 words', () => {
    expect(VOCAB_SETS).toHaveLength(25);
    expect(VOCAB_WORDS).toHaveLength(500);

    const report = validateVocabCatalog(VOCAB_SETS, VOCAB_WORDS);
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.stats.totalSets).toBe(25);
    expect(report.stats.totalWords).toBe(500);
    expect(report.stats.uniqueWords).toBe(500);
  });

  it('matches all 25 themed set titles from spec §5.2 in exact order 1..25', () => {
    expect(VOCAB_SETS.map((s) => s.order)).toEqual(
      Array.from({ length: 25 }, (_, i) => i + 1),
    );
    expect(VOCAB_SETS.map((s) => s.titleEn)).toEqual([...EXPECTED_SET_TITLES]);

    for (const set of VOCAB_SETS) {
      expect(() => VocabSetSchema.parse(set)).not.toThrow();
      expect(set.titleTr.trim().length).toBeGreaterThan(0);
      expect(set.emoji.trim().length).toBeGreaterThan(0);
      expect(set.accentColor?.trim().length).toBeGreaterThan(0);
      expect(set.descriptionTr?.trim().length).toBeGreaterThan(0);
    }
  });

  it('contains 500 unique normalized English words with rich A1 and A2 coverage', () => {
    const normalizedKeys = new Set(VOCAB_WORDS.map((w) => normalizeVocabWordKey(w.word)));
    expect(normalizedKeys.size).toBe(500);

    const a1Words = VOCAB_WORDS.filter((w) => w.cefr === 'A1');
    const a2Words = VOCAB_WORDS.filter((w) => w.cefr === 'A2');

    // A1 certificate requires >= 200 A1 words mastered; ensure comfortable headroom for both levels
    expect(a1Words.length).toBeGreaterThanOrEqual(250);
    expect(a2Words.length).toBeGreaterThanOrEqual(150);
    expect(a1Words.length + a2Words.length).toBe(500);

    // Every set should cover both A1 and A2 words
    for (const set of VOCAB_SETS) {
      const words = getWordsBySetId(set.id);
      expect(words).toHaveLength(20);
      expect(words.some((w) => w.cefr === 'A1')).toBe(true);
      expect(words.some((w) => w.cefr === 'A2')).toBe(true);
    }
  });

  it('includes accurate Turkish meanings, natural EN+TR sentences embedding each target word, and phonetic tips for Turkish traps', () => {
    const wordsWithPhoneticTip = VOCAB_WORDS.filter(
      (w) => typeof w.phoneticTipTr === 'string' && w.phoneticTipTr.trim().length > 0,
    );
    expect(wordsWithPhoneticTip.length).toBeGreaterThanOrEqual(150);

    const missingInExample: string[] = [];
    for (const word of VOCAB_WORDS) {
      expect(() => VocabWordSchema.parse(word)).not.toThrow();
      expect(word.turkish.trim().length).toBeGreaterThan(0);
      expect(word.exampleEn.trim().length).toBeGreaterThanOrEqual(10);
      expect(word.exampleTr.trim().length).toBeGreaterThanOrEqual(8);

      if (!glossaryWordAppearsInText(word.word, word.exampleEn)) {
        missingInExample.push(`${word.id} ("${word.word}" not in "${word.exampleEn}")`);
      }
    }

    expect(missingInExample).toEqual([]);
  });

  it('provides working getWordsBySetId and getWordById lookup helpers', () => {
    const firstSet = VOCAB_SETS[0]!;
    const firstSetWords = getWordsBySetId(firstSet.id);
    expect(firstSetWords).toHaveLength(20);
    expect(firstSetWords.every((w) => w.setId === firstSet.id)).toBe(true);

    const sampleWord = firstSetWords[0]!;
    expect(getWordById(sampleWord.id)).toEqual(sampleWord);
    expect(getWordsBySetId('nonexistent-set')).toEqual([]);
    expect(getWordById('nonexistent-word')).toBeUndefined();
  });
});
