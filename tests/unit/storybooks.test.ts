import { describe, expect, it } from 'vitest';
import { validateStorybooksCatalog } from '@/content/types';
import {
  STORYBOOKS,
  STORYBOOK_CATEGORY_META,
  getNextStorybook,
  getStorybookById,
  getStorybookBySlug,
} from '@/content/storybooks';
import { collectAudioPhrases, LUNA_GREETINGS } from '../../scripts/export-audio-phrases';

describe('Storybook Resource Bank catalog (15 A1-A2 books)', () => {
  it('passes strict Zod & cross-reference validation with 15 unique storybooks', () => {
    const report = validateStorybooksCatalog(STORYBOOKS);
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.stats.totalBooks).toBe(15);
    expect(report.stats.a1Books).toBe(8);
    expect(report.stats.a2Books).toBe(7);
    expect(report.stats.categoriesCovered).toBe(6);
    expect(report.stats.totalPages).toBe(75);
  });

  it('resolves every storybook by slug, id, and next-book wraparound', () => {
    for (const book of STORYBOOKS) {
      expect(getStorybookBySlug(book.slug)).toEqual(book);
      expect(getStorybookById(book.id)).toEqual(book);
      expect(STORYBOOK_CATEGORY_META[book.category]).toBeDefined();
    }

    const last = STORYBOOKS[STORYBOOKS.length - 1]!;
    expect(getNextStorybook(last.slug)?.id).toBe(STORYBOOKS[0]?.id);
  });

  it('exports Kopuk greeting and all 15 storybook pages + words for neural audio', () => {
    expect(LUNA_GREETINGS).toContain(
      "Hello! I'm Köpük! Let's learn English together!",
    );

    const exported = collectAudioPhrases({
      uiGreetings: LUNA_GREETINGS,
      storybooks: STORYBOOKS,
    });
    expect(exported.storybookPages.length).toBe(90); // 75 pages + 15 discussion prompts
    expect(exported.storybookWords.length).toBeGreaterThanOrEqual(150);
  });
});
