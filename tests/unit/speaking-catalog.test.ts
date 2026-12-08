import { describe, expect, it } from 'vitest';
import {
  SPEAKING_LADDERS,
  getSpeakingLadderById,
  getSpeakingLadderBySlug,
} from '@/content/speaking';
import {
  SPEAKING_RUNG_LEVELS,
  SPEAKING_RUNG_SEQUENCE,
  validateSpeakingCatalog,
} from '@/content/types';
import { collectAudioPhrases } from '../../scripts/export-audio-phrases';

const EXPECTED_THEMES = [
  'hobbies',
  'food',
  'pets-and-animals',
  'school-life',
  'weekends',
  'best-friend',
  'family',
  'dream-holiday',
  'music-and-movies',
  'seasons-and-weather',
  'my-room',
  'sports',
  'books-and-stories',
  'helping-at-home',
  'birthdays',
  'games-and-tech',
  'dream-job',
  'favourite-place-in-turkey',
  'shopping',
  'a-funny-memory',
] as const;

describe('Speaking Ladders Catalog (20 Ladders × 5 Escalating Rungs)', () => {
  it('passes validateSpeakingCatalog with exact 20 ladders and 100 rungs', () => {
    const report = validateSpeakingCatalog(SPEAKING_LADDERS);
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.stats).toEqual({
      totalLadders: 20,
      totalRungs: 100,
    });
  });

  it('covers all 20 themes from Spec §5.4 in order 1..20', () => {
    expect(SPEAKING_LADDERS).toHaveLength(20);
    expect(SPEAKING_LADDERS.map((ladder) => ladder.order)).toEqual(
      Array.from({ length: 20 }, (_, index) => index + 1),
    );
    expect(SPEAKING_LADDERS.map((ladder) => ladder.slug)).toEqual([...EXPECTED_THEMES]);
  });

  it('strictly escalates every ladder through all 5 rungs with bilingual support and starters', () => {
    const seenPrompts = new Set<string>();

    for (const ladder of SPEAKING_LADDERS) {
      expect(ladder.rungs).toHaveLength(5);

      ladder.rungs.forEach((rung, index) => {
        expect(rung.rungIndex).toBe(index + 1);
        expect(rung.questionType).toBe(SPEAKING_RUNG_SEQUENCE[index]);
        expect(rung.level).toBe(SPEAKING_RUNG_LEVELS[index]);

        expect(rung.promptEn.trim().length).toBeGreaterThan(8);
        expect(rung.promptTr.trim().length).toBeGreaterThan(6);
        expect(rung.starters).toHaveLength(2);
        expect(rung.starters[0].trim()).not.toBe('');
        expect(rung.starters[1].trim()).not.toBe('');
        expect(rung.starters[0]).not.toBe(rung.starters[1]);
        expect(rung.modelAnswerEn.trim().length).toBeGreaterThan(8);
        expect(rung.modelAnswerTr.trim().length).toBeGreaterThan(6);

        const normalizedPrompt = rung.promptEn.trim().toLowerCase();
        expect(seenPrompts.has(normalizedPrompt)).toBe(false);
        seenPrompts.add(normalizedPrompt);
      });
    }

    expect(seenPrompts.size).toBe(100);
  });

  it('supports lookup by slug and id', () => {
    const hobbies = getSpeakingLadderBySlug('hobbies');
    expect(hobbies).toBeDefined();
    expect(hobbies?.order).toBe(1);

    const turkey = getSpeakingLadderBySlug('favourite-place-in-turkey');
    expect(turkey).toBeDefined();
    expect(turkey?.order).toBe(18);

    expect(getSpeakingLadderById(turkey!.id)).toEqual(turkey);
    expect(getSpeakingLadderBySlug('non-existent-theme')).toBeUndefined();
    expect(getSpeakingLadderById('ladder-99')).toBeUndefined();
  });

  it('exports all 100 speaking prompts and 100 model answers via export-audio-phrases', () => {
    const exported = collectAudioPhrases({ ladders: SPEAKING_LADDERS });
    expect(exported.speakingPrompts).toHaveLength(100);
    expect(exported.speakingModelAnswers).toHaveLength(100);
    expect(exported.allPhrases).toHaveLength(200);
  });
});
