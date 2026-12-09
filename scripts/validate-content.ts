import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  validateGrammarCatalog,
  validateVocabCatalog,
  validateReadingCatalog,
  validateSpeakingCatalog,
  validateGamificationCatalog,
  validateStorybooksCatalog,
  type ValidationReport,
  type GrammarUnit,
  type GrammarWorld,
  type VocabSet,
  type VocabWord,
  type ReadingPassage,
  type SpeakingLadder,
  type StickerItem,
  type ShopItem,
  type BrainBreakActivity,
  type ExplorerRank,
  type Storybook,
} from '../src/content/types';

type ModuleRecord = Record<string, unknown>;

async function loadOptionalModule(absolutePath: string): Promise<ModuleRecord | null> {
  if (!existsSync(absolutePath)) {
    return null;
  }
  const url = pathToFileURL(absolutePath).href;
  const loaded: unknown = await import(url);
  if (typeof loaded !== 'object' || loaded === null) {
    return {};
  }
  return loaded as ModuleRecord;
}

function validateAudioManifest(repoRoot: string): ValidationReport {
  const manifestPath = path.join(repoRoot, 'public', 'audio', 'manifest.json');
  const errors: string[] = [];

  if (!existsSync(manifestPath)) {
    return {
      ok: false,
      errors: ['public/audio/manifest.json is missing'],
      stats: { voices: 0, entries: 0 },
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(manifestPath, 'utf8'));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      errors: [`Invalid JSON in public/audio/manifest.json: ${message}`],
      stats: { voices: 0, entries: 0 },
    };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      ok: false,
      errors: ['public/audio/manifest.json must be an object keyed by voice name'],
      stats: { voices: 0, entries: 0 },
    };
  }

  const voicesObj = parsed as Record<string, unknown>;
  const voiceNames = Object.keys(voicesObj);
  let totalEntries = 0;

  for (const voice of voiceNames) {
    const map = voicesObj[voice];
    if (typeof map !== 'object' || map === null || Array.isArray(map)) {
      errors.push(`Audio manifest voice "${voice}" must be a phrase-to-path object`);
      continue;
    }
    for (const [phrase, relUrl] of Object.entries(map as Record<string, unknown>)) {
      totalEntries += 1;
      if (typeof relUrl !== 'string' || !relUrl.startsWith('/audio/')) {
        errors.push(`Audio manifest [${voice}] "${phrase}": path must start with "/audio/"`);
        continue;
      }
      const diskPath = path.join(repoRoot, 'public', relUrl.replace(/^\//, ''));
      if (!existsSync(diskPath)) {
        errors.push(`Audio manifest [${voice}] "${phrase}": missing file on disk (${relUrl})`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: { voices: voiceNames.length, entries: totalEntries },
  };
}

function formatStats(stats: Record<string, number>): string {
  return Object.entries(stats)
    .map(([k, v]) => `${k}=${v}`)
    .join(', ');
}

function reportSection(
  name: string,
  report: ValidationReport | null,
  requireAll: boolean,
): boolean {
  if (report === null) {
    if (requireAll) {
      console.error(`[FAIL] ${name}: catalog file not found (--require-all)`);
      return false;
    }
    console.log(`[SKIP] ${name}: not authored yet`);
    return true;
  }

  const statsStr = formatStats(report.stats);
  if (report.ok) {
    console.log(`[PASS] ${name}${statsStr ? ` (${statsStr})` : ''}`);
    return true;
  }

  console.error(`[FAIL] ${name}${statsStr ? ` (${statsStr})` : ''} — ${report.errors.length} error(s):`);
  for (const err of report.errors.slice(0, 50)) {
    console.error(`  - ${err}`);
  }
  if (report.errors.length > 50) {
    console.error(`  ... and ${report.errors.length - 50} more error(s)`);
  }
  return false;
}

async function main(): Promise<void> {
  const requireAll = process.argv.includes('--require-all');
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(scriptDir, '..');
  let allPassed = true;

  console.log('Luna\'s English Adventure v3 — Strict Curriculum Content Validator');
  console.log('-----------------------------------------------------------------');

  // 1. Grammar
  const grammarMod = await loadOptionalModule(
    path.join(repoRoot, 'src', 'content', 'grammar', 'index.ts'),
  );
  if (grammarMod === null) {
    allPassed = reportSection('Grammar (40 A1-A2 units)', null, requireAll) && allPassed;
  } else {
    const units = Array.isArray(grammarMod.GRAMMAR_UNITS)
      ? (grammarMod.GRAMMAR_UNITS as GrammarUnit[])
      : null;
    const worlds = Array.isArray(grammarMod.GRAMMAR_WORLDS)
      ? (grammarMod.GRAMMAR_WORLDS as GrammarWorld[])
      : undefined;
    const report: ValidationReport = units
      ? validateGrammarCatalog(units, worlds)
      : {
          ok: false,
          errors: ['src/content/grammar/index.ts must export GRAMMAR_UNITS array'],
          stats: {},
        };
    allPassed = reportSection('Grammar (40 A1-A2 units)', report, requireAll) && allPassed;
  }

  // 2. Vocabulary
  const vocabMod = await loadOptionalModule(
    path.join(repoRoot, 'src', 'content', 'vocabulary', 'index.ts'),
  );
  if (vocabMod === null) {
    allPassed = reportSection('Vocabulary (25 sets / 500 words)', null, requireAll) && allPassed;
  } else {
    const sets = Array.isArray(vocabMod.VOCAB_SETS)
      ? (vocabMod.VOCAB_SETS as VocabSet[])
      : null;
    const words = Array.isArray(vocabMod.VOCAB_WORDS)
      ? (vocabMod.VOCAB_WORDS as VocabWord[])
      : null;
    const report: ValidationReport =
      sets && words
        ? validateVocabCatalog(sets, words)
        : {
            ok: false,
            errors: ['src/content/vocabulary/index.ts must export VOCAB_SETS and VOCAB_WORDS arrays'],
            stats: {},
          };
    allPassed = reportSection('Vocabulary (25 sets / 500 words)', report, requireAll) && allPassed;
  }

  // 3. Reading
  const readingMod = await loadOptionalModule(
    path.join(repoRoot, 'src', 'content', 'reading', 'index.ts'),
  );
  if (readingMod === null) {
    allPassed = reportSection('Reading (24 A1-A2 passages)', null, requireAll) && allPassed;
  } else {
    const passages = Array.isArray(readingMod.READING_PASSAGES)
      ? (readingMod.READING_PASSAGES as ReadingPassage[])
      : null;
    const report: ValidationReport = passages
      ? validateReadingCatalog(passages)
      : {
          ok: false,
          errors: ['src/content/reading/index.ts must export READING_PASSAGES array'],
          stats: {},
        };
    allPassed = reportSection('Reading (24 A1-A2 passages)', report, requireAll) && allPassed;
  }

  // 4. Speaking
  const speakingMod = await loadOptionalModule(
    path.join(repoRoot, 'src', 'content', 'speaking', 'index.ts'),
  );
  if (speakingMod === null) {
    allPassed = reportSection('Speaking (20 ladders / 100 rungs)', null, requireAll) && allPassed;
  } else {
    const ladders = Array.isArray(speakingMod.SPEAKING_LADDERS)
      ? (speakingMod.SPEAKING_LADDERS as SpeakingLadder[])
      : null;
    const report: ValidationReport = ladders
      ? validateSpeakingCatalog(ladders)
      : {
          ok: false,
          errors: ['src/content/speaking/index.ts must export SPEAKING_LADDERS array'],
          stats: {},
        };
    allPassed = reportSection('Speaking (20 ladders / 100 rungs)', report, requireAll) && allPassed;
  }

  // 5. Gamification
  const gamificationMod = await loadOptionalModule(
    path.join(repoRoot, 'src', 'content', 'gamification', 'catalog.ts'),
  );
  if (gamificationMod === null) {
    allPassed =
      reportSection('Gamification (Stickers / Shop / Breaks / Ranks)', null, requireAll) &&
      allPassed;
  } else {
    const stickers = Array.isArray(gamificationMod.STICKER_CATALOG)
      ? (gamificationMod.STICKER_CATALOG as StickerItem[])
      : null;
    const shopItems = Array.isArray(gamificationMod.SHOP_CATALOG)
      ? (gamificationMod.SHOP_CATALOG as ShopItem[])
      : null;
    const brainBreaks = Array.isArray(gamificationMod.BRAIN_BREAKS)
      ? (gamificationMod.BRAIN_BREAKS as BrainBreakActivity[])
      : null;
    const ranks = Array.isArray(gamificationMod.EXPLORER_RANKS)
      ? (gamificationMod.EXPLORER_RANKS as ExplorerRank[])
      : null;

    const report: ValidationReport =
      stickers && shopItems && brainBreaks && ranks
        ? validateGamificationCatalog({ stickers, shopItems, brainBreaks, ranks })
        : {
            ok: false,
            errors: [
              'src/content/gamification/catalog.ts must export STICKER_CATALOG, SHOP_CATALOG, BRAIN_BREAKS, and EXPLORER_RANKS',
            ],
            stats: {},
          };
    allPassed =
      reportSection('Gamification (Stickers / Shop / Breaks / Ranks)', report, requireAll) &&
      allPassed;
  }

  // 6. Storybooks Resource Bank
  const storybooksMod = await loadOptionalModule(
    path.join(repoRoot, 'src', 'content', 'storybooks', 'index.ts'),
  );
  if (storybooksMod === null) {
    allPassed =
      reportSection('Storybooks Resource Bank (15 A1-A2 books)', null, requireAll) &&
      allPassed;
  } else {
    const books = Array.isArray(storybooksMod.STORYBOOKS)
      ? (storybooksMod.STORYBOOKS as Storybook[])
      : null;
    const report: ValidationReport = books
      ? validateStorybooksCatalog(books)
      : {
          ok: false,
          errors: ['src/content/storybooks/index.ts must export STORYBOOKS array'],
          stats: {},
        };
    allPassed =
      reportSection('Storybooks Resource Bank (15 A1-A2 books)', report, requireAll) &&
      allPassed;
  }

  // 7. Audio Manifest
  const audioReport = validateAudioManifest(repoRoot);
  allPassed = reportSection('Audio Manifest (public/audio/manifest.json)', audioReport, true) && allPassed;

  console.log('-----------------------------------------------------------------');
  if (!allPassed) {
    console.error('Content validation FAILED.');
    process.exit(1);
  }
  console.log('Content validation PASSED.');
}

main().catch((err: unknown) => {
  console.error('Unexpected error running content validator:', err);
  process.exit(1);
});
