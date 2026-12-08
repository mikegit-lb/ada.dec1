import { describe, expect, it } from 'vitest';
import {
  GrammarUnitSchema,
  GrammarWorldSchema,
  type ExerciseItem,
  type GrammarUnit,
} from '@/content/types';
import { GRAMMAR_WORLDS } from '@/content/grammar/worlds';
import { WORLD_5_UNITS } from '@/content/grammar/world-5';
import { WORLD_6_UNITS } from '@/content/grammar/world-6';
import { WORLD_7_UNITS } from '@/content/grammar/world-7';

const ALL_A2_UNITS: readonly GrammarUnit[] = [
  ...WORLD_5_UNITS,
  ...WORLD_6_UNITS,
  ...WORLD_7_UNITS,
];

function collectExercises(unit: GrammarUnit): ExerciseItem[] {
  return [...unit.guidedPractice, ...unit.mixAndPlay, ...unit.bossChallenge];
}

describe('GRAMMAR_WORLDS metadata (Worlds 1–7)', () => {
  it('defines exactly 7 valid worlds with A1 (1–4) and A2 (5–7) levels', () => {
    expect(GRAMMAR_WORLDS).toHaveLength(7);

    const worldNumbers = new Set<number>();
    for (const [idx, world] of GRAMMAR_WORLDS.entries()) {
      const parsed = GrammarWorldSchema.parse(world);
      expect(parsed.world).toBe(idx + 1);
      expect(worldNumbers.has(parsed.world)).toBe(false);
      worldNumbers.add(parsed.world);

      const expectedLevel = parsed.world <= 4 ? 'A1' : 'A2';
      expect(parsed.level).toBe(expectedLevel);
      expect(parsed.accentColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(parsed.titleEn.trim().length).toBeGreaterThan(0);
      expect(parsed.titleTr.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('A2 Grammar Units (Worlds 5–7, Units 25–40)', () => {
  it('contains exact world slices (4 + 5 + 7 = 16 A2 units) in contiguous order 25..40', () => {
    expect(WORLD_5_UNITS).toHaveLength(4);
    expect(WORLD_6_UNITS).toHaveLength(5);
    expect(WORLD_7_UNITS).toHaveLength(7);
    expect(ALL_A2_UNITS).toHaveLength(16);

    for (const [index, unit] of ALL_A2_UNITS.entries()) {
      const expectedOrder = 25 + index;
      expect(unit.order).toBe(expectedOrder);
      expect(unit.level).toBe('A2');

      const expectedWorld = expectedOrder <= 28 ? 5 : expectedOrder <= 33 ? 6 : 7;
      expect(unit.world).toBe(expectedWorld);
    }
  });

  it('passes GrammarUnitSchema.parse for every A2 unit with unique IDs, slugs, and question IDs', () => {
    const seenUnitIds = new Set<string>();
    const seenSlugs = new Set<string>();
    const seenQuestionIds = new Set<string>();

    for (const unit of ALL_A2_UNITS) {
      const parsed = GrammarUnitSchema.parse(unit);

      expect(seenUnitIds.has(parsed.id)).toBe(false);
      seenUnitIds.add(parsed.id);

      expect(seenSlugs.has(parsed.slug)).toBe(false);
      seenSlugs.add(parsed.slug);

      const exercises = collectExercises(parsed);
      expect(exercises.length).toBeGreaterThanOrEqual(14);
      expect(parsed.guidedPractice.length).toBeGreaterThanOrEqual(6);
      expect(parsed.mixAndPlay.length).toBeGreaterThanOrEqual(6);
      expect(parsed.bossChallenge).toHaveLength(5);

      const distinctKinds = new Set(exercises.map((ex) => ex.kind));
      expect(distinctKinds.size).toBeGreaterThanOrEqual(3);

      for (const ex of exercises) {
        expect(seenQuestionIds.has(ex.id)).toBe(false);
        seenQuestionIds.add(ex.id);

        if (ex.kind === 'spot_mistake') {
          const originalToken = ex.sentenceTokens[ex.mistakeIndex];
          expect(originalToken).toBeDefined();
          expect(originalToken.trim().toLowerCase()).not.toBe(
            ex.correctReplacement.trim().toLowerCase(),
          );
        }
      }
    }
  });

  it('provides authentic Turkish explanations and Turkish L1 trap cards on every unit', () => {
    for (const unit of ALL_A2_UNITS) {
      expect(unit.trExplanation.trim().length).toBeGreaterThan(40);
      expect(unit.trTrap.mistakeEn.trim().length).toBeGreaterThan(5);
      expect(unit.trTrap.correctEn.trim().length).toBeGreaterThan(5);
      expect(unit.trTrap.mistakeEn.trim()).not.toBe(unit.trTrap.correctEn.trim());
      expect(unit.trTrap.explanationTr.trim().length).toBeGreaterThan(40);
      expect(unit.ruleCards.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('covers all key A2 syllabus landmarks from Spec §5.1', () => {
    const byOrder = new Map<number, GrammarUnit>(
      ALL_A2_UNITS.map((unit) => [unit.order, unit]),
    );

    const u25 = byOrder.get(25);
    expect(u25?.titleEn).toMatch(/Past Simple/i);
    expect(u25?.titleEn).toMatch(/Regular/i);

    const u26 = byOrder.get(26);
    expect(u26?.titleEn).toMatch(/Irregular/i);
    expect(u26?.trTrap.explanationTr).toMatch(/didn['’]t|did/i);

    const u28 = byOrder.get(28);
    expect(u28?.titleEn).toMatch(/when/i);
    expect(u28?.titleEn).toMatch(/while/i);

    const u29 = byOrder.get(29);
    expect(u29?.titleEn).toMatch(/will/i);
    expect(u29?.titleEn).toMatch(/Shall/i);

    const u30 = byOrder.get(30);
    expect(u30?.titleEn).toMatch(/Future Forms/i);

    const u31 = byOrder.get(31);
    expect(u31?.titleEn).toMatch(/Present Perfect/i);
    expect(u31?.titleEn).toMatch(/ever/i);

    const u32 = byOrder.get(32);
    expect(u32?.titleEn).toMatch(/just/i);
    expect(u32?.titleEn).toMatch(/since/i);

    const u33 = byOrder.get(33);
    expect(u33?.titleEn).toMatch(/Present Perfect/i);
    expect(u33?.titleEn).toMatch(/Past Simple/i);
    expect(u33?.trExplanation).toMatch(/-di/i);
    expect(u33?.trExplanation).toMatch(/-miş/i);
    expect(u33?.trTrap.explanationTr).toMatch(/-di/i);
    expect(u33?.trTrap.explanationTr).toMatch(/-miş/i);

    const u36 = byOrder.get(36);
    expect(u36?.trTrap.explanationTr).toMatch(/mustn['’]t/i);
    expect(u36?.trTrap.explanationTr).toMatch(/don['’]t have to/i);

    const u39 = byOrder.get(39);
    expect(u39?.titleEn).toMatch(/Zero/i);
    expect(u39?.titleEn).toMatch(/First Conditionals/i);

    const u40 = byOrder.get(40);
    expect(u40?.titleEn).toMatch(/Verb Patterns/i);
    expect(u40?.titleEn).toMatch(/Relative Clauses/i);
    expect(u40?.titleEn).toMatch(/Passive/i);
  });
});
