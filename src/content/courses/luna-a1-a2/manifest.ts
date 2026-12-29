import { GRAMMAR_UNITS, GRAMMAR_WORLDS } from '@/content/grammar';
import { VOCAB_SETS, VOCAB_WORDS } from '@/content/vocabulary';
import { READING_PASSAGES } from '@/content/reading';
import { SPEAKING_LADDERS } from '@/content/speaking';
import { STORYBOOKS } from '@/content/storybooks';
import type { CoursePackage, CourseTopicType } from '../types';

const topics = {
  grammar: GRAMMAR_UNITS,
  vocab: VOCAB_SETS,
  reading: READING_PASSAGES,
  speaking: SPEAKING_LADDERS,
  books: STORYBOOKS,
} as const;

const sections: readonly [CourseTopicType, string, string][] = [
  ['grammar', 'Grammar', 'Dilbilgisi'],
  ['vocab', 'Vocabulary', 'Kelimeler'],
  ['reading', 'Reading', 'Okuma'],
  ['speaking', 'Speaking', 'Konuşma'],
  ['books', 'Storybooks', 'Hikâye Kitapları'],
];

export const LUNA_A1_A2: CoursePackage = {
  manifest: {
    id: 'luna-a1-a2', version: 1,
    titleEn: 'Luna’s English Adventure A1–A2', titleTr: 'Luna’nın İngilizce Macerası A1–A2',
    levels: ['A1', 'A2'],
    modules: sections.map(([topicType, titleEn, titleTr], index) => ({
      id: topicType, topicType, titleEn, titleTr, order: index + 1,
      topicIds: topics[topicType].map(topic => topic.id),
    })),
  },
  topics,
  vocabularyWords: VOCAB_WORDS,
  grammarWorlds: GRAMMAR_WORLDS,
  certificateThresholds: {
    a1: { grammarA1: 20, vocabA1: 200, readingA1: 8, speakingLadders: 6 },
    a2: { grammarA2: 13, vocabTotal: 400, readingA2: 8, speakingLadders: 12 },
  },
};
