import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type {
  BrainBreakActivity,
  GrammarUnit,
  ReadingPassage,
  SpeakingLadder,
  Storybook,
  VocabWord,
} from '../src/content/types';

export const LUNA_GREETINGS: readonly string[] = [
  "Hello! I'm Luna. Let's learn English together!",
  "Hello! I'm Köpük! Let's learn English together!",
];

export interface ExportedAudioPhrases {
  uiGreetings: string[];
  readingSentences: string[];
  readingGlossaryWords: string[];
  speakingPrompts: string[];
  speakingModelAnswers: string[];
  grammarExamples: string[];
  vocabWords: string[];
  vocabExamples: string[];
  brainBreaks: string[];
  storybookPages: string[];
  storybookWords: string[];
  allPhrases: string[];
}

function normalizePhrase(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

function uniquePhrases(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of values) {
    const cleaned = normalizePhrase(raw);
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      result.push(cleaned);
    }
  }
  return result;
}

export function collectAudioPhrases(input: {
  uiGreetings?: readonly string[];
  passages?: readonly ReadingPassage[];
  ladders?: readonly SpeakingLadder[];
  grammarUnits?: readonly GrammarUnit[];
  vocabWords?: readonly VocabWord[];
  brainBreaks?: readonly BrainBreakActivity[];
  storybooks?: readonly Storybook[];
}): ExportedAudioPhrases {
  const readingSentencesRaw: string[] = [];
  const readingGlossaryRaw: string[] = [];
  const speakingPromptsRaw: string[] = [];
  const speakingModelsRaw: string[] = [];
  const grammarExamplesRaw: string[] = [];
  const vocabWordsRaw: string[] = [];
  const vocabExamplesRaw: string[] = [];
  const brainBreaksRaw: string[] = [];
  const storybookPagesRaw: string[] = [];
  const storybookWordsRaw: string[] = [];

  for (const passage of input.passages ?? []) {
    for (const sentence of passage.sentences) {
      readingSentencesRaw.push(sentence);
    }
    for (const entry of passage.glossary) {
      readingGlossaryRaw.push(entry.word);
    }
  }

  for (const ladder of input.ladders ?? []) {
    for (const rung of ladder.rungs) {
      speakingPromptsRaw.push(rung.promptEn);
      speakingModelsRaw.push(rung.modelAnswerEn);
    }
  }

  for (const unit of input.grammarUnits ?? []) {
    for (const card of unit.ruleCards) {
      for (const ex of card.examples) {
        grammarExamplesRaw.push(ex.en);
      }
    }
  }

  for (const item of input.vocabWords ?? []) {
    vocabWordsRaw.push(item.word);
    vocabExamplesRaw.push(item.exampleEn);
  }

  for (const act of input.brainBreaks ?? []) {
    brainBreaksRaw.push(act.textEn);
  }

  for (const book of input.storybooks ?? []) {
    for (const page of book.pages) {
      storybookPagesRaw.push(page.textEn);
      for (const kw of page.keyWords) {
        storybookWordsRaw.push(kw.word);
      }
    }
    storybookPagesRaw.push(book.discussionPromptEn);
  }

  const uiGreetings = uniquePhrases(input.uiGreetings ?? []);
  const readingSentences = uniquePhrases(readingSentencesRaw);
  const readingGlossaryWords = uniquePhrases(readingGlossaryRaw);
  const speakingPrompts = uniquePhrases(speakingPromptsRaw);
  const speakingModelAnswers = uniquePhrases(speakingModelsRaw);
  const grammarExamples = uniquePhrases(grammarExamplesRaw);
  const vocabWords = uniquePhrases(vocabWordsRaw);
  const vocabExamples = uniquePhrases(vocabExamplesRaw);
  const brainBreaks = uniquePhrases(brainBreaksRaw);
  const storybookPages = uniquePhrases(storybookPagesRaw);
  const storybookWords = uniquePhrases(storybookWordsRaw);

  const allPhrases = uniquePhrases([
    ...uiGreetings,
    ...readingSentences,
    ...speakingPrompts,
    ...speakingModelAnswers,
    ...grammarExamples,
    ...vocabWords,
    ...vocabExamples,
    ...readingGlossaryWords,
    ...brainBreaks,
    ...storybookPages,
    ...storybookWords,
  ]);

  return {
    uiGreetings,
    readingSentences,
    readingGlossaryWords,
    speakingPrompts,
    speakingModelAnswers,
    grammarExamples,
    vocabWords,
    vocabExamples,
    brainBreaks,
    storybookPages,
    storybookWords,
    allPhrases,
  };
}

type ModuleRecord = Record<string, unknown>;

async function loadOptionalModule(absolutePath: string): Promise<ModuleRecord | null> {
  if (!existsSync(absolutePath)) {
    return null;
  }
  const loaded: unknown = await import(pathToFileURL(absolutePath).href);
  if (typeof loaded !== 'object' || loaded === null) {
    return null;
  }
  return loaded as ModuleRecord;
}

function parseOutArg(argv: readonly string[]): string | null {
  const outIdx = argv.indexOf('--out');
  if (outIdx === -1) return null;
  const next = argv[outIdx + 1];
  return next && !next.startsWith('--') ? next : null;
}

async function main(): Promise<void> {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(scriptDir, '..');

  const [readingMod, speakingMod, grammarMod, vocabMod, gamifyMod, booksMod] = await Promise.all([
    loadOptionalModule(path.join(repoRoot, 'src', 'content', 'reading', 'index.ts')),
    loadOptionalModule(path.join(repoRoot, 'src', 'content', 'speaking', 'index.ts')),
    loadOptionalModule(path.join(repoRoot, 'src', 'content', 'grammar', 'index.ts')),
    loadOptionalModule(path.join(repoRoot, 'src', 'content', 'vocabulary', 'index.ts')),
    loadOptionalModule(path.join(repoRoot, 'src', 'content', 'gamification', 'catalog.ts')),
    loadOptionalModule(path.join(repoRoot, 'src', 'content', 'storybooks', 'index.ts')),
  ]);

  const passages =
    readingMod && Array.isArray(readingMod.READING_PASSAGES)
      ? (readingMod.READING_PASSAGES as ReadingPassage[])
      : [];
  const ladders =
    speakingMod && Array.isArray(speakingMod.SPEAKING_LADDERS)
      ? (speakingMod.SPEAKING_LADDERS as SpeakingLadder[])
      : [];
  const grammarUnits =
    grammarMod && Array.isArray(grammarMod.GRAMMAR_UNITS)
      ? (grammarMod.GRAMMAR_UNITS as GrammarUnit[])
      : [];
  const vocabWords =
    vocabMod && Array.isArray(vocabMod.VOCAB_WORDS)
      ? (vocabMod.VOCAB_WORDS as VocabWord[])
      : [];
  const brainBreaks =
    gamifyMod && Array.isArray(gamifyMod.BRAIN_BREAKS)
      ? (gamifyMod.BRAIN_BREAKS as BrainBreakActivity[])
      : [];
  const storybooks =
    booksMod && Array.isArray(booksMod.STORYBOOKS)
      ? (booksMod.STORYBOOKS as Storybook[])
      : [];

  const exported = collectAudioPhrases({
    uiGreetings: LUNA_GREETINGS,
    passages,
    ladders,
    grammarUnits,
    vocabWords,
    brainBreaks,
    storybooks,
  });
  const jsonOutput = `${JSON.stringify(exported, null, 2)}\n`;

  const outArg = parseOutArg(process.argv.slice(2));
  if (outArg) {
    const outPath = path.isAbsolute(outArg) ? outArg : path.resolve(repoRoot, outArg);
    mkdirSync(path.dirname(outPath), { recursive: true });
    writeFileSync(outPath, jsonOutput, 'utf8');
    console.error(`Exported ${exported.allPhrases.length} audio phrases to ${outPath}`);
    return;
  }

  process.stdout.write(jsonOutput);
}

const isMain =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  main().catch((err: unknown) => {
    console.error('Failed to export audio phrases:', err);
    process.exit(1);
  });
}
