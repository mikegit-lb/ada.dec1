import type { GrammarUnit, GrammarWorld, VocabSet, VocabWord, ReadingPassage, SpeakingLadder, Storybook } from '@/content/types';

export type CourseTopicType = 'grammar' | 'vocab' | 'reading' | 'speaking' | 'books';

export interface CourseModule {
  id: string;
  topicType: CourseTopicType;
  titleEn: string;
  titleTr: string;
  order: number;
  topicIds: readonly string[];
}

export interface CourseManifest {
  id: string;
  version: number;
  titleEn: string;
  titleTr: string;
  levels: readonly string[];
  modules: readonly CourseModule[];
}

export interface CourseTopicSummary {
  courseId: string;
  topicType: CourseTopicType;
  topicId: string;
  titleEn: string;
  titleTr: string;
}

export interface CourseTopic {
  id: string;
  slug?: string;
  titleEn: string;
  titleTr: string;
}

export interface CourseCertificateThresholds {
  a1: { grammarA1: number; vocabA1: number; readingA1: number; speakingLadders: number };
  a2: { grammarA2: number; vocabTotal: number; readingA2: number; speakingLadders: number };
}

export interface CoursePackage {
  manifest: CourseManifest;
  topics: {
    grammar: readonly GrammarUnit[];
    vocab: readonly VocabSet[];
    reading: readonly ReadingPassage[];
    speaking: readonly SpeakingLadder[];
    books: readonly Storybook[];
  };
  vocabularyWords: readonly VocabWord[];
  grammarWorlds: readonly GrammarWorld[];
  certificateThresholds: CourseCertificateThresholds;
}

