import type { ReadingPassage } from '../types';
import { A1_PASSAGES } from './a1-passages';
import { A2_PASSAGES } from './a2-passages';

export { A1_PASSAGES } from './a1-passages';
export { A2_PASSAGES } from './a2-passages';

export const READING_PASSAGES: readonly ReadingPassage[] = [
  ...A1_PASSAGES,
  ...A2_PASSAGES,
];

const PASSAGE_BY_SLUG = new Map<string, ReadingPassage>(
  READING_PASSAGES.map((passage) => [passage.slug, passage]),
);

const PASSAGE_BY_ID = new Map<string, ReadingPassage>(
  READING_PASSAGES.map((passage) => [passage.id, passage]),
);

export function getReadingPassageBySlug(slug: string): ReadingPassage | undefined {
  return PASSAGE_BY_SLUG.get(slug);
}

export function getReadingPassageById(id: string): ReadingPassage | undefined {
  return PASSAGE_BY_ID.get(id);
}
