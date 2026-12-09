import { z } from 'zod';

// ── Shared Primitives & Helpers ──────────────────────────────────────────────

const nonEmptyString = () =>
  z.string().refine((value) => value.trim().length > 0, {
    message: 'Must not be empty or whitespace-only',
  });

export const CefrLevelSchema = z.enum(['A1', 'A2']);
export type CefrLevel = z.infer<typeof CefrLevelSchema>;

export interface ValidationReport {
  ok: boolean;
  errors: string[];
  stats: Record<string, number>;
}

/**
 * Counts words across reading passage sentences (ignoring punctuation-only tokens).
 */
export function countPassageWords(sentences: readonly string[]): number {
  const joined = sentences.join(' ').trim();
  if (!joined) return 0;
  return joined
    .split(/\s+/)
    .filter((token) => /[A-Za-z0-9]/.test(token)).length;
}

/**
 * Normalizes a vocabulary English word/phrase for cross-set duplicate detection.
 */
export function normalizeVocabWordKey(word: string): string {
  return word.trim().toLowerCase().replace(/\s+/g, ' ');
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Checks whether a glossary word or phrase appears in the passage text (case-insensitive,
 * respecting ASCII word boundaries when the term starts/ends with letters).
 */
export function glossaryWordAppearsInText(word: string, text: string): boolean {
  const cleaned = word.trim();
  if (!cleaned) return false;
  const escaped = escapeRegex(cleaned);
  const startsWithLetter = /^[A-Za-z]/.test(cleaned);
  const endsWithLetter = /[A-Za-z]$/.test(cleaned);
  const pattern = `${startsWithLetter ? '(?<![A-Za-z])' : ''}${escaped}${endsWithLetter ? '(?![A-Za-z])' : ''}`;
  return new RegExp(pattern, 'i').test(text);
}

function formatZodIssues(prefix: string, issues: readonly z.ZodIssue[]): string[] {
  return issues.map((issue) => {
    const path = issue.path.length > 0 ? `.${issue.path.join('.')}` : '';
    return `${prefix}${path}: ${issue.message}`;
  });
}

// ── 1. Grammar Domain ────────────────────────────────────────────────────────

export const GrammarWorldSchema = z.object({
  world: z.number().int().min(1).max(7),
  level: CefrLevelSchema,
  titleEn: nonEmptyString(),
  titleTr: nonEmptyString(),
  emoji: nonEmptyString(),
  accentColor: nonEmptyString(),
  descriptionEn: nonEmptyString().optional(),
  descriptionTr: nonEmptyString().optional(),
});
export type GrammarWorld = z.infer<typeof GrammarWorldSchema>;

export const GrammarExampleSchema = z.object({
  en: nonEmptyString(),
  tr: nonEmptyString(),
  highlight: nonEmptyString().optional(),
});
export type GrammarExample = z.infer<typeof GrammarExampleSchema>;

export const GrammarRuleTableRowSchema = z.object({
  label: nonEmptyString(),
  positive: nonEmptyString(),
  negative: nonEmptyString().optional(),
  question: nonEmptyString().optional(),
});
export type GrammarRuleTableRow = z.infer<typeof GrammarRuleTableRowSchema>;

export const GrammarRuleCardSchema = z.object({
  titleEn: nonEmptyString(),
  titleTr: nonEmptyString(),
  formula: nonEmptyString(),
  explanationEn: nonEmptyString(),
  explanationTr: nonEmptyString(),
  examples: z.array(GrammarExampleSchema).min(1),
  table: z.array(GrammarRuleTableRowSchema).optional(),
});
export type GrammarRuleCard = z.infer<typeof GrammarRuleCardSchema>;

export const TurkishTrapCardSchema = z.object({
  mistakeEn: nonEmptyString(),
  correctEn: nonEmptyString(),
  explanationTr: nonEmptyString(),
  explanationEn: nonEmptyString().optional(),
});
export type TurkishTrapCard = z.infer<typeof TurkishTrapCardSchema>;

const ExerciseCommonFields = {
  id: nonEmptyString(),
  promptEn: nonEmptyString(),
  promptTr: nonEmptyString().optional(),
  hintTr: nonEmptyString().optional(),
  explanationTr: nonEmptyString().optional(),
};

export const McqExerciseSchema = z.object({
  ...ExerciseCommonFields,
  kind: z.literal('mcq'),
  options: z.array(nonEmptyString()).min(2),
  correctIndex: z.number().int().min(0),
});
export type McqExercise = z.infer<typeof McqExerciseSchema>;

export const FillExerciseSchema = z.object({
  ...ExerciseCommonFields,
  kind: z.literal('fill'),
  sentenceWithBlank: nonEmptyString(),
  acceptedAnswers: z.array(nonEmptyString()).min(1),
  wordBank: z.array(nonEmptyString()).min(2).optional(),
});
export type FillExercise = z.infer<typeof FillExerciseSchema>;

export const BuilderExerciseSchema = z.object({
  ...ExerciseCommonFields,
  kind: z.literal('builder'),
  correctOrder: z.array(nonEmptyString()).min(2),
  distractors: z.array(nonEmptyString()).optional(),
});
export type BuilderExercise = z.infer<typeof BuilderExerciseSchema>;

export const SpotMistakeExerciseSchema = z.object({
  ...ExerciseCommonFields,
  kind: z.literal('spot_mistake'),
  sentenceTokens: z.array(nonEmptyString()).min(2),
  mistakeIndex: z.number().int().min(0),
  correctionOptions: z.array(nonEmptyString()).min(2).optional(),
  correctReplacement: nonEmptyString(),
  acceptedReplacements: z.array(nonEmptyString()).min(1).optional(),
});
export type SpotMistakeExercise = z.infer<typeof SpotMistakeExerciseSchema>;

export const SortCategorySchema = z.object({
  id: nonEmptyString(),
  labelEn: nonEmptyString(),
  labelTr: nonEmptyString().optional(),
});
export type SortCategory = z.infer<typeof SortCategorySchema>;

export const SortExerciseItemSchema = z.object({
  id: nonEmptyString(),
  text: nonEmptyString(),
  categoryId: nonEmptyString(),
});
export type SortExerciseItem = z.infer<typeof SortExerciseItemSchema>;

export const SortExerciseSchema = z.object({
  ...ExerciseCommonFields,
  kind: z.literal('sort'),
  categories: z.array(SortCategorySchema).min(2),
  items: z.array(SortExerciseItemSchema).min(2),
});
export type SortExercise = z.infer<typeof SortExerciseSchema>;

export const ExerciseKindSchema = z.enum([
  'mcq',
  'fill',
  'builder',
  'spot_mistake',
  'sort',
]);
export type ExerciseKind = z.infer<typeof ExerciseKindSchema>;

const ExerciseItemBaseSchema = z.discriminatedUnion('kind', [
  McqExerciseSchema,
  FillExerciseSchema,
  BuilderExerciseSchema,
  SpotMistakeExerciseSchema,
  SortExerciseSchema,
]);

export const ExerciseItemSchema = ExerciseItemBaseSchema.superRefine((item, ctx) => {
  if (item.kind === 'mcq') {
    if (item.correctIndex >= item.options.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['correctIndex'],
        message: `correctIndex (${item.correctIndex}) must be < options.length (${item.options.length})`,
      });
    }
  } else if (item.kind === 'spot_mistake') {
    if (item.mistakeIndex >= item.sentenceTokens.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['mistakeIndex'],
        message: `mistakeIndex (${item.mistakeIndex}) must be < sentenceTokens.length (${item.sentenceTokens.length})`,
      });
    }
    if (item.correctionOptions) {
      const target = item.correctReplacement.trim().toLowerCase();
      const hasMatch = item.correctionOptions.some(
        (opt) => opt.trim().toLowerCase() === target,
      );
      if (!hasMatch) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['correctReplacement'],
          message: `correctReplacement "${item.correctReplacement}" must appear in correctionOptions`,
        });
      }
    }
  } else if (item.kind === 'sort') {
    const categoryIds = new Set<string>();
    for (const [catIdx, category] of item.categories.entries()) {
      if (categoryIds.has(category.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['categories', catIdx, 'id'],
          message: `Duplicate sort category id "${category.id}"`,
        });
      }
      categoryIds.add(category.id);
    }
    const itemIds = new Set<string>();
    for (const [itemIdx, sortItem] of item.items.entries()) {
      if (itemIds.has(sortItem.id)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['items', itemIdx, 'id'],
          message: `Duplicate sort item id "${sortItem.id}"`,
        });
      }
      itemIds.add(sortItem.id);
      if (!categoryIds.has(sortItem.categoryId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['items', itemIdx, 'categoryId'],
          message: `Unknown sort categoryId "${sortItem.categoryId}"`,
        });
      }
    }
  }
});
export type ExerciseItem = z.infer<typeof ExerciseItemSchema>;

export const MiniGameModeSchema = z.enum([
  'scramble',
  'sprint',
  'memory',
  'truefalse',
  'balloon',
  'spelling',
]);
export type MiniGameMode = z.infer<typeof MiniGameModeSchema>;

export const GrammarUnitSchema = z.object({
  id: nonEmptyString(),
  slug: nonEmptyString(),
  level: CefrLevelSchema,
  order: z.number().int().min(1).max(40),
  world: z.number().int().min(1).max(7),
  titleEn: nonEmptyString(),
  titleTr: nonEmptyString(),
  emoji: nonEmptyString(),
  estimatedMinutes: z.number().int().min(3).max(15),
  trExplanation: nonEmptyString(),
  trTrap: TurkishTrapCardSchema,
  ruleCards: z.array(GrammarRuleCardSchema).min(2),
  guidedPractice: z.array(ExerciseItemSchema).min(6),
  mixAndPlay: z.array(ExerciseItemSchema).min(6),
  bossChallenge: z.array(ExerciseItemSchema).length(5),
  miniGameMode: MiniGameModeSchema.optional(),
});
export type GrammarUnit = z.infer<typeof GrammarUnitSchema>;

export function validateGrammarCatalog(
  units: readonly GrammarUnit[],
  worlds?: readonly GrammarWorld[],
): ValidationReport {
  const errors: string[] = [];

  if (units.length !== 40) {
    errors.push(`Expected exactly 40 grammar units, found ${units.length}`);
  }

  let a1Units = 0;
  let a2Units = 0;
  let totalExercises = 0;
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenOrders = new Set<number>();
  const coveredWorlds = new Set<number>();

  for (const [index, unit] of units.entries()) {
    const label = `GrammarUnit[${index}] (${unit.id || 'unknown'})`;
    const parsed = GrammarUnitSchema.safeParse(unit);
    if (!parsed.success) {
      errors.push(...formatZodIssues(label, parsed.error.issues));
    }

    if (unit.level === 'A1') a1Units += 1;
    if (unit.level === 'A2') a2Units += 1;

    if (unit.level === 'A1' && (unit.world < 1 || unit.world > 4)) {
      errors.push(`${label}: A1 unit must belong to Worlds 1-4 (got world ${unit.world})`);
    }
    if (unit.level === 'A2' && (unit.world < 5 || unit.world > 7)) {
      errors.push(`${label}: A2 unit must belong to Worlds 5-7 (got world ${unit.world})`);
    }

    if (seenIds.has(unit.id)) {
      errors.push(`${label}: duplicate unit id "${unit.id}"`);
    }
    seenIds.add(unit.id);

    if (seenSlugs.has(unit.slug)) {
      errors.push(`${label}: duplicate unit slug "${unit.slug}"`);
    }
    seenSlugs.add(unit.slug);

    if (seenOrders.has(unit.order)) {
      errors.push(`${label}: duplicate unit order ${unit.order}`);
    }
    seenOrders.add(unit.order);
    coveredWorlds.add(unit.world);

    const allExercises: ExerciseItem[] = [
      ...unit.guidedPractice,
      ...unit.mixAndPlay,
      ...unit.bossChallenge,
    ];
    totalExercises += allExercises.length;

    if (allExercises.length < 14) {
      errors.push(
        `${label}: must have at least 14 exercises total, found ${allExercises.length}`,
      );
    }

    const distinctKinds = new Set<ExerciseKind>(allExercises.map((ex) => ex.kind));
    if (distinctKinds.size < 3) {
      errors.push(
        `${label}: must span at least 3 distinct exercise kinds, found ${distinctKinds.size}`,
      );
    }

    const unitExerciseIds = new Set<string>();
    for (const ex of allExercises) {
      if (unitExerciseIds.has(ex.id)) {
        errors.push(`${label}: duplicate exercise id "${ex.id}"`);
      }
      unitExerciseIds.add(ex.id);
    }
  }

  if (a1Units !== 24) {
    errors.push(`Expected exactly 24 A1 grammar units, found ${a1Units}`);
  }
  if (a2Units !== 16) {
    errors.push(`Expected exactly 16 A2 grammar units, found ${a2Units}`);
  }

  for (let order = 1; order <= 40; order += 1) {
    if (!seenOrders.has(order)) {
      errors.push(`Missing grammar unit with order ${order}`);
    }
  }

  if (worlds !== undefined) {
    if (worlds.length !== 7) {
      errors.push(`Expected exactly 7 grammar worlds, found ${worlds.length}`);
    }
    const seenWorldNumbers = new Set<number>();
    for (const [index, world] of worlds.entries()) {
      const label = `GrammarWorld[${index}]`;
      const parsed = GrammarWorldSchema.safeParse(world);
      if (!parsed.success) {
        errors.push(...formatZodIssues(label, parsed.error.issues));
      }
      if (seenWorldNumbers.has(world.world)) {
        errors.push(`${label}: duplicate world number ${world.world}`);
      }
      seenWorldNumbers.add(world.world);
      const expectedLevel: CefrLevel = world.world <= 4 ? 'A1' : 'A2';
      if (world.level !== expectedLevel) {
        errors.push(
          `${label}: world ${world.world} must be level ${expectedLevel}, found ${world.level}`,
        );
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      totalUnits: units.length,
      a1Units,
      a2Units,
      totalExercises,
      worldsCovered: coveredWorlds.size,
    },
  };
}

// ── 2. Vocabulary Domain ─────────────────────────────────────────────────────

export const PartOfSpeechSchema = z.enum([
  'noun',
  'verb',
  'adjective',
  'adverb',
  'phrase',
  'preposition',
  'pronoun',
  'conjunction',
  'interjection',
  'number',
  'determiner',
]);
export type PartOfSpeech = z.infer<typeof PartOfSpeechSchema>;

export const VocabSetSchema = z.object({
  id: nonEmptyString(),
  order: z.number().int().min(1).max(25),
  titleEn: nonEmptyString(),
  titleTr: nonEmptyString(),
  emoji: nonEmptyString(),
  accentColor: nonEmptyString().optional(),
  descriptionTr: nonEmptyString().optional(),
});
export type VocabSet = z.infer<typeof VocabSetSchema>;

export const VocabWordSchema = z.object({
  id: nonEmptyString(),
  setId: nonEmptyString(),
  word: nonEmptyString(),
  turkish: nonEmptyString(),
  emoji: nonEmptyString(),
  cefr: CefrLevelSchema,
  partOfSpeech: PartOfSpeechSchema,
  phoneticTipTr: nonEmptyString().optional(),
  exampleEn: nonEmptyString(),
  exampleTr: nonEmptyString(),
});
export type VocabWord = z.infer<typeof VocabWordSchema>;

export function validateVocabCatalog(
  sets: readonly VocabSet[],
  words: readonly VocabWord[],
): ValidationReport {
  const errors: string[] = [];

  if (sets.length !== 25) {
    errors.push(`Expected exactly 25 vocabulary sets, found ${sets.length}`);
  }
  if (words.length !== 500) {
    errors.push(`Expected exactly 500 vocabulary words, found ${words.length}`);
  }

  const seenSetIds = new Set<string>();
  const seenSetOrders = new Set<number>();
  const countsBySet = new Map<string, number>();

  for (const [index, set] of sets.entries()) {
    const label = `VocabSet[${index}] (${set.id || 'unknown'})`;
    const parsed = VocabSetSchema.safeParse(set);
    if (!parsed.success) {
      errors.push(...formatZodIssues(label, parsed.error.issues));
    }
    if (seenSetIds.has(set.id)) {
      errors.push(`${label}: duplicate set id "${set.id}"`);
    }
    seenSetIds.add(set.id);
    countsBySet.set(set.id, 0);

    if (seenSetOrders.has(set.order)) {
      errors.push(`${label}: duplicate set order ${set.order}`);
    }
    seenSetOrders.add(set.order);
  }

  for (let order = 1; order <= 25; order += 1) {
    if (!seenSetOrders.has(order)) {
      errors.push(`Missing vocabulary set with order ${order}`);
    }
  }

  const seenWordIds = new Set<string>();
  const seenWordKeys = new Map<string, string>();
  let a1Words = 0;
  let a2Words = 0;

  for (const [index, word] of words.entries()) {
    const label = `VocabWord[${index}] (${word.id || 'unknown'})`;
    const parsed = VocabWordSchema.safeParse(word);
    if (!parsed.success) {
      errors.push(...formatZodIssues(label, parsed.error.issues));
    }

    if (seenWordIds.has(word.id)) {
      errors.push(`${label}: duplicate word id "${word.id}"`);
    }
    seenWordIds.add(word.id);

    if (!seenSetIds.has(word.setId)) {
      errors.push(`${label}: references unknown setId "${word.setId}"`);
    } else {
      countsBySet.set(word.setId, (countsBySet.get(word.setId) ?? 0) + 1);
    }

    const normalizedKey = normalizeVocabWordKey(word.word);
    if (normalizedKey) {
      const existingOwner = seenWordKeys.get(normalizedKey);
      if (existingOwner !== undefined) {
        errors.push(
          `${label}: duplicate English word "${word.word}" (normalized "${normalizedKey}", already defined by ${existingOwner})`,
        );
      } else {
        seenWordKeys.set(normalizedKey, word.id);
      }
    }

    if (word.cefr === 'A1') a1Words += 1;
    if (word.cefr === 'A2') a2Words += 1;
  }

  for (const [setId, count] of countsBySet.entries()) {
    if (count !== 20) {
      errors.push(`VocabSet "${setId}": expected exactly 20 words, found ${count}`);
    }
  }

  if (a1Words === 0 || a2Words === 0) {
    errors.push(
      `Vocabulary catalog must include both A1 and A2 words (found A1=${a1Words}, A2=${a2Words})`,
    );
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      totalSets: sets.length,
      totalWords: words.length,
      a1Words,
      a2Words,
      uniqueWords: seenWordKeys.size,
    },
  };
}

// ── 3. Reading Domain ────────────────────────────────────────────────────────

export const READING_THEMES = [
  'animals_nature',
  'science_space',
  'culture_world',
  'mystery_adventure',
  'creativity_sports',
  'friendship_life',
] as const;

export const ReadingThemeSchema = z.enum(READING_THEMES);
export type ReadingTheme = z.infer<typeof ReadingThemeSchema>;

export const ReadingQuestionTypeSchema = z.enum([
  'main_idea',
  'detail',
  'true_false',
  'vocab_in_context',
  'sequence',
]);
export type ReadingQuestionType = z.infer<typeof ReadingQuestionTypeSchema>;

export const ReadingQuestionSchema = z
  .object({
    id: nonEmptyString(),
    type: ReadingQuestionTypeSchema,
    promptEn: nonEmptyString(),
    promptTr: nonEmptyString().optional(),
    options: z.array(nonEmptyString()).min(2),
    correctIndex: z.number().int().min(0),
    explanationTr: nonEmptyString().optional(),
  })
  .superRefine((q, ctx) => {
    if (q.correctIndex >= q.options.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['correctIndex'],
        message: `correctIndex (${q.correctIndex}) must be < options.length (${q.options.length})`,
      });
    }
  });
export type ReadingQuestion = z.infer<typeof ReadingQuestionSchema>;

export const ReadingGlossaryEntrySchema = z.object({
  word: nonEmptyString(),
  turkish: nonEmptyString(),
  exampleTr: nonEmptyString().optional(),
});
export type ReadingGlossaryEntry = z.infer<typeof ReadingGlossaryEntrySchema>;

export const ReadingPassageSchema = z.object({
  id: nonEmptyString(),
  slug: nonEmptyString(),
  level: CefrLevelSchema,
  theme: ReadingThemeSchema,
  emoji: nonEmptyString(),
  titleEn: nonEmptyString(),
  titleTr: nonEmptyString(),
  sentences: z.array(nonEmptyString()).min(3),
  glossary: z.array(ReadingGlossaryEntrySchema).min(5),
  questions: z.array(ReadingQuestionSchema).length(5),
  reflectionPromptEn: nonEmptyString(),
  reflectionPromptTr: nonEmptyString(),
});
export type ReadingPassage = z.infer<typeof ReadingPassageSchema>;

export function validateReadingCatalog(
  passages: readonly ReadingPassage[],
): ValidationReport {
  const errors: string[] = [];

  if (passages.length !== 24) {
    errors.push(`Expected exactly 24 reading passages, found ${passages.length}`);
  }

  let a1Passages = 0;
  let a2Passages = 0;
  let totalQuestions = 0;
  let totalSentences = 0;
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const coveredThemes = new Set<ReadingTheme>();

  for (const [index, passage] of passages.entries()) {
    const label = `ReadingPassage[${index}] (${passage.id || 'unknown'})`;
    const parsed = ReadingPassageSchema.safeParse(passage);
    if (!parsed.success) {
      errors.push(...formatZodIssues(label, parsed.error.issues));
    }

    if (seenIds.has(passage.id)) {
      errors.push(`${label}: duplicate passage id "${passage.id}"`);
    }
    seenIds.add(passage.id);

    if (seenSlugs.has(passage.slug)) {
      errors.push(`${label}: duplicate passage slug "${passage.slug}"`);
    }
    seenSlugs.add(passage.slug);

    if (passage.level === 'A1') a1Passages += 1;
    if (passage.level === 'A2') a2Passages += 1;
    coveredThemes.add(passage.theme);

    totalSentences += passage.sentences.length;
    totalQuestions += passage.questions.length;

    const wordCount = countPassageWords(passage.sentences);
    if (passage.level === 'A1' && (wordCount < 60 || wordCount > 110)) {
      errors.push(
        `${label}: A1 passage word count must be 60-110 words, found ${wordCount}`,
      );
    }
    if (passage.level === 'A2' && (wordCount < 110 || wordCount > 180)) {
      errors.push(
        `${label}: A2 passage word count must be 110-180 words, found ${wordCount}`,
      );
    }

    const fullText = passage.sentences.join(' ');
    const seenGlossaryWords = new Set<string>();
    for (const entry of passage.glossary) {
      const key = entry.word.trim().toLowerCase();
      if (seenGlossaryWords.has(key)) {
        errors.push(`${label}: duplicate glossary entry "${entry.word}"`);
      }
      seenGlossaryWords.add(key);

      if (!glossaryWordAppearsInText(entry.word, fullText)) {
        errors.push(
          `${label}: glossary word "${entry.word}" does not appear in passage sentences`,
        );
      }
    }

    const seenQuestionIds = new Set<string>();
    for (const question of passage.questions) {
      if (seenQuestionIds.has(question.id)) {
        errors.push(`${label}: duplicate question id "${question.id}"`);
      }
      seenQuestionIds.add(question.id);
    }
  }

  if (a1Passages !== 12) {
    errors.push(`Expected exactly 12 A1 reading passages, found ${a1Passages}`);
  }
  if (a2Passages !== 12) {
    errors.push(`Expected exactly 12 A2 reading passages, found ${a2Passages}`);
  }

  for (const theme of READING_THEMES) {
    if (!coveredThemes.has(theme)) {
      errors.push(`Missing reading theme "${theme}"`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      totalPassages: passages.length,
      a1Passages,
      a2Passages,
      themesCovered: coveredThemes.size,
      totalQuestions,
      totalSentences,
    },
  };
}

// ── 4. Speaking Domain ───────────────────────────────────────────────────────

export const SPEAKING_RUNG_SEQUENCE = [
  'yes_no',
  'what_which',
  'when_where_who',
  'why_how',
  'story_stretch',
] as const;

export const SPEAKING_RUNG_LEVELS = ['A1', 'A1', 'A1', 'A2', 'A2'] as const;

export const SpeakingRungIndexSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
]);
export type SpeakingRungIndex = z.infer<typeof SpeakingRungIndexSchema>;

export const SpeakingQuestionTypeSchema = z.enum(SPEAKING_RUNG_SEQUENCE);
export type SpeakingQuestionType = z.infer<typeof SpeakingQuestionTypeSchema>;

export const SpeakingRungSchema = z.object({
  rungIndex: SpeakingRungIndexSchema,
  level: CefrLevelSchema,
  questionType: SpeakingQuestionTypeSchema,
  promptEn: nonEmptyString(),
  promptTr: nonEmptyString(),
  starters: z.tuple([nonEmptyString(), nonEmptyString()]),
  modelAnswerEn: nonEmptyString(),
  modelAnswerTr: nonEmptyString(),
});
export type SpeakingRung = z.infer<typeof SpeakingRungSchema>;

export const SpeakingLadderSchema = z.object({
  id: nonEmptyString(),
  slug: nonEmptyString(),
  order: z.number().int().min(1).max(20),
  titleEn: nonEmptyString(),
  titleTr: nonEmptyString(),
  emoji: nonEmptyString(),
  rungs: z.tuple([
    SpeakingRungSchema,
    SpeakingRungSchema,
    SpeakingRungSchema,
    SpeakingRungSchema,
    SpeakingRungSchema,
  ]),
});
export type SpeakingLadder = z.infer<typeof SpeakingLadderSchema>;

export function validateSpeakingCatalog(
  ladders: readonly SpeakingLadder[],
): ValidationReport {
  const errors: string[] = [];

  if (ladders.length !== 20) {
    errors.push(`Expected exactly 20 speaking ladders, found ${ladders.length}`);
  }

  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenOrders = new Set<number>();
  let totalRungs = 0;

  for (const [index, ladder] of ladders.entries()) {
    const label = `SpeakingLadder[${index}] (${ladder.id || 'unknown'})`;
    const parsed = SpeakingLadderSchema.safeParse(ladder);
    if (!parsed.success) {
      errors.push(...formatZodIssues(label, parsed.error.issues));
    }

    if (seenIds.has(ladder.id)) {
      errors.push(`${label}: duplicate ladder id "${ladder.id}"`);
    }
    seenIds.add(ladder.id);

    if (seenSlugs.has(ladder.slug)) {
      errors.push(`${label}: duplicate ladder slug "${ladder.slug}"`);
    }
    seenSlugs.add(ladder.slug);

    if (seenOrders.has(ladder.order)) {
      errors.push(`${label}: duplicate ladder order ${ladder.order}`);
    }
    seenOrders.add(ladder.order);

    totalRungs += ladder.rungs.length;

    for (let rungIdx = 0; rungIdx < ladder.rungs.length; rungIdx += 1) {
      const rung = ladder.rungs[rungIdx];
      if (!rung) continue;
      const expectedIndex = rungIdx + 1;
      const expectedType = SPEAKING_RUNG_SEQUENCE[rungIdx];
      const expectedLevel = SPEAKING_RUNG_LEVELS[rungIdx];

      if (rung.rungIndex !== expectedIndex) {
        errors.push(
          `${label}.rungs[${rungIdx}]: expected rungIndex ${expectedIndex}, found ${rung.rungIndex}`,
        );
      }
      if (expectedType && rung.questionType !== expectedType) {
        errors.push(
          `${label}.rungs[${rungIdx}]: expected questionType "${expectedType}", found "${rung.questionType}"`,
        );
      }
      if (expectedLevel && rung.level !== expectedLevel) {
        errors.push(
          `${label}.rungs[${rungIdx}]: expected level "${expectedLevel}", found "${rung.level}"`,
        );
      }
    }
  }

  for (let order = 1; order <= 20; order += 1) {
    if (!seenOrders.has(order)) {
      errors.push(`Missing speaking ladder with order ${order}`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      totalLadders: ladders.length,
      totalRungs,
    },
  };
}

// ── 5. Gamification Domain ───────────────────────────────────────────────────

export const StickerCategorySchema = z.enum([
  'grammar',
  'vocabulary',
  'reading',
  'speaking',
  'streak',
  'milestone',
  'special',
]);
export type StickerCategory = z.infer<typeof StickerCategorySchema>;

export const StickerUnlockRuleSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('grammar_world_complete'), world: z.number().int().min(1).max(7) }),
  z.object({ type: z.literal('grammar_units_completed'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('grammar_crowns'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('vocab_mastered'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('vocab_sets_started'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('reading_completed'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('reading_theme_complete'), theme: ReadingThemeSchema }),
  z.object({ type: z.literal('speaking_rungs_saved'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('speaking_ladders_started'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('streak_days'), days: z.number().int().min(1) }),
  z.object({ type: z.literal('stars_earned'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('certificate'), level: CefrLevelSchema }),
]);
export type StickerUnlockRule = z.infer<typeof StickerUnlockRuleSchema>;

export const StickerItemSchema = z.object({
  id: nonEmptyString(),
  nameEn: nonEmptyString(),
  nameTr: nonEmptyString(),
  emoji: nonEmptyString(),
  category: StickerCategorySchema,
  descriptionEn: nonEmptyString().optional(),
  descriptionTr: nonEmptyString().optional(),
  unlockRule: StickerUnlockRuleSchema,
});
export type StickerItem = z.infer<typeof StickerItemSchema>;

export const SHOP_SLOTS = [
  'outfit',
  'hat',
  'glasses',
  'furniture',
  'pet',
  'room_theme',
] as const;

export const ShopSlotSchema = z.enum(SHOP_SLOTS);
export type ShopSlot = z.infer<typeof ShopSlotSchema>;

export const ShopItemSchema = z.object({
  id: nonEmptyString(),
  slot: ShopSlotSchema,
  nameEn: nonEmptyString(),
  nameTr: nonEmptyString(),
  emoji: nonEmptyString().optional(),
  priceStars: z.number().int().min(1),
  svgKey: nonEmptyString(),
  descriptionTr: nonEmptyString().optional(),
});
export type ShopItem = z.infer<typeof ShopItemSchema>;

export const BrainBreakActivitySchema = z.object({
  id: nonEmptyString(),
  emoji: nonEmptyString(),
  textEn: nonEmptyString(),
  textTr: nonEmptyString(),
  seconds: z.number().int().min(15).max(30),
});
export type BrainBreakActivity = z.infer<typeof BrainBreakActivitySchema>;

export const ExplorerRankSchema = z.object({
  level: z.number().int().min(1),
  id: nonEmptyString(),
  titleEn: nonEmptyString(),
  titleTr: nonEmptyString(),
  emoji: nonEmptyString(),
  minXp: z.number().int().min(0),
});
export type ExplorerRank = z.infer<typeof ExplorerRankSchema>;

export interface GamificationCatalog {
  stickers: readonly StickerItem[];
  shopItems: readonly ShopItem[];
  brainBreaks: readonly BrainBreakActivity[];
  ranks: readonly ExplorerRank[];
}

export function validateGamificationCatalog(
  catalog: GamificationCatalog,
): ValidationReport {
  const errors: string[] = [];

  if (catalog.stickers.length < 48) {
    errors.push(`Expected at least 48 stickers, found ${catalog.stickers.length}`);
  }
  const seenStickerIds = new Set<string>();
  for (const [index, sticker] of catalog.stickers.entries()) {
    const label = `Sticker[${index}] (${sticker.id || 'unknown'})`;
    const parsed = StickerItemSchema.safeParse(sticker);
    if (!parsed.success) {
      errors.push(...formatZodIssues(label, parsed.error.issues));
    }
    if (seenStickerIds.has(sticker.id)) {
      errors.push(`${label}: duplicate sticker id "${sticker.id}"`);
    }
    seenStickerIds.add(sticker.id);
  }

  if (catalog.shopItems.length < 12) {
    errors.push(`Expected at least 12 shop items, found ${catalog.shopItems.length}`);
  }
  const seenShopIds = new Set<string>();
  const coveredSlots = new Set<ShopSlot>();
  for (const [index, item] of catalog.shopItems.entries()) {
    const label = `ShopItem[${index}] (${item.id || 'unknown'})`;
    const parsed = ShopItemSchema.safeParse(item);
    if (!parsed.success) {
      errors.push(...formatZodIssues(label, parsed.error.issues));
    }
    if (seenShopIds.has(item.id)) {
      errors.push(`${label}: duplicate shop item id "${item.id}"`);
    }
    seenShopIds.add(item.id);
    coveredSlots.add(item.slot);
  }
  for (const slot of SHOP_SLOTS) {
    if (!coveredSlots.has(slot)) {
      errors.push(`Missing shop item for slot "${slot}"`);
    }
  }

  if (catalog.brainBreaks.length !== 24) {
    errors.push(
      `Expected exactly 24 brain break activities, found ${catalog.brainBreaks.length}`,
    );
  }
  const seenBreakIds = new Set<string>();
  for (const [index, activity] of catalog.brainBreaks.entries()) {
    const label = `BrainBreak[${index}] (${activity.id || 'unknown'})`;
    const parsed = BrainBreakActivitySchema.safeParse(activity);
    if (!parsed.success) {
      errors.push(...formatZodIssues(label, parsed.error.issues));
    }
    if (seenBreakIds.has(activity.id)) {
      errors.push(`${label}: duplicate brain break id "${activity.id}"`);
    }
    seenBreakIds.add(activity.id);
  }

  if (catalog.ranks.length !== 6) {
    errors.push(`Expected exactly 6 explorer ranks, found ${catalog.ranks.length}`);
  }
  const seenRankIds = new Set<string>();
  const seenRankLevels = new Set<number>();
  let previousMinXp = -1;
  for (const [index, rank] of catalog.ranks.entries()) {
    const label = `ExplorerRank[${index}] (${rank.id || 'unknown'})`;
    const parsed = ExplorerRankSchema.safeParse(rank);
    if (!parsed.success) {
      errors.push(...formatZodIssues(label, parsed.error.issues));
    }
    if (seenRankIds.has(rank.id)) {
      errors.push(`${label}: duplicate rank id "${rank.id}"`);
    }
    seenRankIds.add(rank.id);
    if (seenRankLevels.has(rank.level)) {
      errors.push(`${label}: duplicate rank level ${rank.level}`);
    }
    seenRankLevels.add(rank.level);

    if (index === 0 && rank.minXp !== 0) {
      errors.push(`${label}: first explorer rank must start at minXp 0 (found ${rank.minXp})`);
    }
    if (rank.minXp <= previousMinXp) {
      errors.push(
        `${label}: rank minXp (${rank.minXp}) must be strictly greater than previous rank (${previousMinXp})`,
      );
    }
    previousMinXp = rank.minXp;
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      stickers: catalog.stickers.length,
      shopItems: catalog.shopItems.length,
      brainBreaks: catalog.brainBreaks.length,
      ranks: catalog.ranks.length,
    },
  };
}

// ── 6. Storybook Resource Bank Domain ────────────────────────────────────────

export const STORYBOOK_CATEGORIES = [
  'pets_poodles',
  'adventure_mystery',
  'turkey_culture',
  'magic_imagination',
  'nature_science',
  'friendship_school',
] as const;

export const StorybookCategorySchema = z.enum(STORYBOOK_CATEGORIES);
export type StorybookCategory = z.infer<typeof StorybookCategorySchema>;

export const StorybookGlossaryWordSchema = z.object({
  word: nonEmptyString(),
  turkish: nonEmptyString(),
});
export type StorybookGlossaryWord = z.infer<typeof StorybookGlossaryWordSchema>;

export const StorybookPageSchema = z.object({
  pageNumber: z.number().int().min(1).max(10),
  headingEn: nonEmptyString(),
  headingTr: nonEmptyString(),
  illustrationEmoji: nonEmptyString(),
  textEn: nonEmptyString(),
  textTr: nonEmptyString(),
  keyWords: z.array(StorybookGlossaryWordSchema).min(2).max(5),
});
export type StorybookPage = z.infer<typeof StorybookPageSchema>;

export const StorybookSchema = z.object({
  id: nonEmptyString(),
  slug: nonEmptyString(),
  order: z.number().int().min(1).max(15),
  level: CefrLevelSchema,
  category: StorybookCategorySchema,
  titleEn: nonEmptyString(),
  titleTr: nonEmptyString(),
  subtitleEn: nonEmptyString(),
  subtitleTr: nonEmptyString(),
  coverEmoji: nonEmptyString(),
  coverImage: nonEmptyString().optional(),
  coverTintClass: nonEmptyString(),
  readingMinutes: z.number().int().min(2).max(10),
  pages: z.array(StorybookPageSchema).min(5).max(6),
  moralEn: nonEmptyString(),
  moralTr: nonEmptyString(),
  discussionPromptEn: nonEmptyString(),
  discussionPromptTr: nonEmptyString(),
});
export type Storybook = z.infer<typeof StorybookSchema>;

export function validateStorybooksCatalog(
  books: readonly Storybook[],
): ValidationReport {
  const errors: string[] = [];

  if (books.length !== 15) {
    errors.push(`Expected exactly 15 storybooks, found ${books.length}`);
  }

  let a1Books = 0;
  let a2Books = 0;
  let totalPages = 0;
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const seenOrders = new Set<number>();
  const coveredCategories = new Set<StorybookCategory>();

  for (const [index, book] of books.entries()) {
    const label = `Storybook[${index}] (${book.id || 'unknown'})`;
    const parsed = StorybookSchema.safeParse(book);
    if (!parsed.success) {
      errors.push(...formatZodIssues(label, parsed.error.issues));
    }

    if (seenIds.has(book.id)) {
      errors.push(`${label}: duplicate storybook id "${book.id}"`);
    }
    seenIds.add(book.id);

    if (seenSlugs.has(book.slug)) {
      errors.push(`${label}: duplicate storybook slug "${book.slug}"`);
    }
    seenSlugs.add(book.slug);

    if (seenOrders.has(book.order)) {
      errors.push(`${label}: duplicate storybook order ${book.order}`);
    }
    seenOrders.add(book.order);

    if (book.level === 'A1') a1Books += 1;
    if (book.level === 'A2') a2Books += 1;
    coveredCategories.add(book.category);

    for (let pageIdx = 0; pageIdx < book.pages.length; pageIdx += 1) {
      const page = book.pages[pageIdx];
      if (!page) continue;
      totalPages += 1;
      const expectedPageNum = pageIdx + 1;
      if (page.pageNumber !== expectedPageNum) {
        errors.push(
          `${label}.pages[${pageIdx}]: expected pageNumber ${expectedPageNum}, found ${page.pageNumber}`,
        );
      }

      const seenPageWords = new Set<string>();
      for (const kw of page.keyWords) {
        const key = kw.word.trim().toLowerCase();
        if (seenPageWords.has(key)) {
          errors.push(`${label}.pages[${pageIdx}]: duplicate keyWord "${kw.word}"`);
        }
        seenPageWords.add(key);

        if (!glossaryWordAppearsInText(kw.word, page.textEn)) {
          errors.push(
            `${label}.pages[${pageIdx}]: keyWord "${kw.word}" does not appear in page textEn`,
          );
        }
      }
    }
  }

  for (let order = 1; order <= 15; order += 1) {
    if (!seenOrders.has(order)) {
      errors.push(`Missing storybook with order ${order}`);
    }
  }

  for (const cat of STORYBOOK_CATEGORIES) {
    if (!coveredCategories.has(cat)) {
      errors.push(`Missing storybook category "${cat}"`);
    }
  }

  if (a1Books === 0 || a2Books === 0) {
    errors.push(`Storybooks must include both A1 and A2 books (found A1=${a1Books}, A2=${a2Books})`);
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      totalBooks: books.length,
      a1Books,
      a2Books,
      categoriesCovered: coveredCategories.size,
      totalPages,
    },
  };
}
