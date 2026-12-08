import type { VocabSet, VocabWord } from '../types';
import { SETS_01_05, WORDS_01_05 } from './sets-01-05';
import { SETS_06_10, WORDS_06_10 } from './sets-06-10';
import { SETS_11_15, WORDS_11_15 } from './sets-11-15';
import { SETS_16_20, WORDS_16_20 } from './sets-16-20';
import { SETS_21_25, WORDS_21_25 } from './sets-21-25';

export const VOCAB_SETS: readonly VocabSet[] = [
  ...SETS_01_05,
  ...SETS_06_10,
  ...SETS_11_15,
  ...SETS_16_20,
  ...SETS_21_25,
];

export const VOCAB_WORDS: readonly VocabWord[] = [
  ...WORDS_01_05,
  ...WORDS_06_10,
  ...WORDS_11_15,
  ...WORDS_16_20,
  ...WORDS_21_25,
];

const WORDS_BY_SET_ID = new Map<string, VocabWord[]>();
const WORD_BY_ID = new Map<string, VocabWord>();

for (const word of VOCAB_WORDS) {
  WORD_BY_ID.set(word.id, word);
  const bucket = WORDS_BY_SET_ID.get(word.setId);
  if (bucket) {
    bucket.push(word);
  } else {
    WORDS_BY_SET_ID.set(word.setId, [word]);
  }
}

export function getWordsBySetId(setId: string): VocabWord[] {
  const bucket = WORDS_BY_SET_ID.get(setId);
  return bucket ? [...bucket] : [];
}

export function getWordById(wordId: string): VocabWord | undefined {
  return WORD_BY_ID.get(wordId);
}
