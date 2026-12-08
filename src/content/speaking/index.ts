import type { SpeakingLadder } from '../types';
import { SPEAKING_LADDERS_01_10 } from './ladders-01-10';
import { SPEAKING_LADDERS_11_20 } from './ladders-11-20';

export const SPEAKING_LADDERS: readonly SpeakingLadder[] = [
  ...SPEAKING_LADDERS_01_10,
  ...SPEAKING_LADDERS_11_20,
];

export function getSpeakingLadderBySlug(slug: string): SpeakingLadder | undefined {
  return SPEAKING_LADDERS.find((ladder) => ladder.slug === slug);
}

export function getSpeakingLadderById(id: string): SpeakingLadder | undefined {
  return SPEAKING_LADDERS.find((ladder) => ladder.id === id);
}

export { SPEAKING_LADDERS_01_10, SPEAKING_LADDERS_11_20 };
