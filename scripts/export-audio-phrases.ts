import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { ReadingPassage, SpeakingLadder } from '../src/content/types';

export interface ExportedAudioPhrases {
  readingSentences: string[];
  readingGlossaryWords: string[];
  speakingPrompts: string[];
  speakingModelAnswers: string[];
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
  passages?: readonly ReadingPassage[];
  ladders?: readonly SpeakingLadder[];
}): ExportedAudioPhrases {
  const readingSentencesRaw: string[] = [];
  const readingGlossaryRaw: string[] = [];
  const speakingPromptsRaw: string[] = [];
  const speakingModelsRaw: string[] = [];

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

  const readingSentences = uniquePhrases(readingSentencesRaw);
  const readingGlossaryWords = uniquePhrases(readingGlossaryRaw);
  const speakingPrompts = uniquePhrases(speakingPromptsRaw);
  const speakingModelAnswers = uniquePhrases(speakingModelsRaw);

  // Priority order for neural MP3 rendering: reading sentences -> speaking prompts -> speaking model answers -> glossary words
  const allPhrases = uniquePhrases([
    ...readingSentences,
    ...speakingPrompts,
    ...speakingModelAnswers,
    ...readingGlossaryWords,
  ]);

  return {
    readingSentences,
    readingGlossaryWords,
    speakingPrompts,
    speakingModelAnswers,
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

  const readingMod = await loadOptionalModule(
    path.join(repoRoot, 'src', 'content', 'reading', 'index.ts'),
  );
  const speakingMod = await loadOptionalModule(
    path.join(repoRoot, 'src', 'content', 'speaking', 'index.ts'),
  );

  const passages =
    readingMod && Array.isArray(readingMod.READING_PASSAGES)
      ? (readingMod.READING_PASSAGES as ReadingPassage[])
      : [];
  const ladders =
    speakingMod && Array.isArray(speakingMod.SPEAKING_LADDERS)
      ? (speakingMod.SPEAKING_LADDERS as SpeakingLadder[])
      : [];

  const exported = collectAudioPhrases({ passages, ladders });
  const jsonOutput = `${JSON.stringify(exported, null, 2)}\n`;

  const outArg = parseOutArg(process.argv.slice(2));
  if (outArg) {
    const outPath = path.isAbsolute(outArg) ? outArg : path.resolve(repoRoot, outArg);
    mkdirSync(path.dirname(outPath), { recursive: true });
    writeFileSync(outPath, jsonOutput, 'utf8');
    console.error(
      `Exported ${exported.allPhrases.length} audio phrases ` +
        `(readingSentences=${exported.readingSentences.length}, ` +
        `speakingPrompts=${exported.speakingPrompts.length}, ` +
        `speakingModels=${exported.speakingModelAnswers.length}, ` +
        `glossary=${exported.readingGlossaryWords.length}) to ${outPath}`,
    );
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
