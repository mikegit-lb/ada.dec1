import type { GrammarUnit } from '@/content/types';
import { GRAMMAR_WORLDS } from './worlds';
import { WORLD_1_UNITS } from './world-1';
import { WORLD_2_UNITS } from './world-2';
import { WORLD_3_UNITS } from './world-3';
import { WORLD_4_UNITS } from './world-4';
import { WORLD_5_UNITS } from './world-5';
import { WORLD_6_UNITS } from './world-6';
import { WORLD_7_UNITS } from './world-7';

export { GRAMMAR_WORLDS };
export {
  WORLD_1_UNITS,
  WORLD_2_UNITS,
  WORLD_3_UNITS,
  WORLD_4_UNITS,
  WORLD_5_UNITS,
  WORLD_6_UNITS,
  WORLD_7_UNITS,
};

export const GRAMMAR_UNITS: readonly GrammarUnit[] = [
  ...WORLD_1_UNITS,
  ...WORLD_2_UNITS,
  ...WORLD_3_UNITS,
  ...WORLD_4_UNITS,
  ...WORLD_5_UNITS,
  ...WORLD_6_UNITS,
  ...WORLD_7_UNITS,
].sort((a, b) => a.order - b.order);

const UNIT_BY_SLUG = new Map<string, GrammarUnit>(
  GRAMMAR_UNITS.map((unit) => [unit.slug, unit]),
);

const UNIT_BY_ID = new Map<string, GrammarUnit>(
  GRAMMAR_UNITS.map((unit) => [unit.id, unit]),
);

export function getGrammarUnitBySlug(slug: string): GrammarUnit | undefined {
  return UNIT_BY_SLUG.get(slug);
}

export function getGrammarUnitById(id: string): GrammarUnit | undefined {
  return UNIT_BY_ID.get(id);
}
