import { describe, it, expect } from 'vitest';
import { GrammarUnitSchema, type ExerciseKind, type GrammarUnit } from '@/content/types';
import { WORLD_1_UNITS } from '@/content/grammar/world-1';
import { WORLD_2_UNITS } from '@/content/grammar/world-2';
import { WORLD_3_UNITS } from '@/content/grammar/world-3';
import { WORLD_4_UNITS } from '@/content/grammar/world-4';

const ALL_A1_UNITS: readonly GrammarUnit[] = [
  ...WORLD_1_UNITS,
  ...WORLD_2_UNITS,
  ...WORLD_3_UNITS,
  ...WORLD_4_UNITS,
];

describe('Phase 2 Task 2: 24 A1 Grammar Units (Worlds 1-4)', () => {
  it('exports 6 units per world across Worlds 1-4 totaling 24 A1 units', () => {
    expect(WORLD_1_UNITS).toHaveLength(6);
    expect(WORLD_2_UNITS).toHaveLength(6);
    expect(WORLD_3_UNITS).toHaveLength(6);
    expect(WORLD_4_UNITS).toHaveLength(6);
    expect(ALL_A1_UNITS).toHaveLength(24);
  });

  it('covers exact orders 1..24 with matching worlds 1..4, level A1, and unique ids/slugs', () => {
    const ids = new Set<string>();
    const slugs = new Set<string>();

    ALL_A1_UNITS.forEach((unit, idx) => {
      const expectedOrder = idx + 1;
      const expectedWorld = Math.ceil(expectedOrder / 6);

      expect(unit.order).toBe(expectedOrder);
      expect(unit.world).toBe(expectedWorld);
      expect(unit.level).toBe('A1');
      expect(ids.has(unit.id)).toBe(false);
      expect(slugs.has(unit.slug)).toBe(false);
      ids.add(unit.id);
      slugs.add(unit.slug);
    });
  });

  it('passes strict GrammarUnitSchema validation with Turkish traps, rule cards, and exercise variety', () => {
    const globalExerciseIds = new Set<string>();

    for (const unit of ALL_A1_UNITS) {
      expect(() => GrammarUnitSchema.parse(unit)).not.toThrow();

      expect(unit.ruleCards.length).toBeGreaterThanOrEqual(2);
      expect(unit.trExplanation.trim().length).toBeGreaterThan(15);
      expect(unit.trTrap.mistakeEn.trim().length).toBeGreaterThan(0);
      expect(unit.trTrap.correctEn.trim().length).toBeGreaterThan(0);
      expect(unit.trTrap.explanationTr.trim().length).toBeGreaterThan(15);
      expect(unit.trTrap.mistakeEn).not.toBe(unit.trTrap.correctEn);

      expect(unit.guidedPractice.length).toBeGreaterThanOrEqual(6);
      expect(unit.mixAndPlay.length).toBeGreaterThanOrEqual(6);
      expect(unit.bossChallenge.length).toBe(5);

      const allExercises = [
        ...unit.guidedPractice,
        ...unit.mixAndPlay,
        ...unit.bossChallenge,
      ];
      expect(allExercises.length).toBeGreaterThanOrEqual(14);

      const kinds = new Set<ExerciseKind>(allExercises.map((ex) => ex.kind));
      expect(kinds.size).toBeGreaterThanOrEqual(3);

      for (const ex of allExercises) {
        expect(globalExerciseIds.has(ex.id)).toBe(false);
        globalExerciseIds.add(ex.id);
      }
    }
  });

  it('matches key Spec §5.1 A1 syllabus landmarks verbatim', () => {
    expect(ALL_A1_UNITS[0]!.titleEn).toMatch(/to be/i);
    expect(ALL_A1_UNITS[1]!.titleEn).toMatch(/article/i);
    expect(ALL_A1_UNITS[4]!.titleEn).toMatch(/possessive/i);
    expect(ALL_A1_UNITS[5]!.titleEn).toMatch(/there is/i);
    expect(ALL_A1_UNITS[6]!.titleEn).toMatch(/have got/i);
    expect(ALL_A1_UNITS[7]!.titleEn).toMatch(/can/i);
    expect(ALL_A1_UNITS[10]!.titleEn).toMatch(/prepositions of place/i);
    expect(ALL_A1_UNITS[11]!.titleEn).toMatch(/prepositions of time/i);
    expect(ALL_A1_UNITS[12]!.titleEn).toMatch(/present simple/i);
    expect(ALL_A1_UNITS[15]!.titleEn).toMatch(/present continuous/i);
    expect(ALL_A1_UNITS[16]!.titleEn).toMatch(/present simple vs/i);
    expect(ALL_A1_UNITS[22]!.titleEn).toMatch(/was|were|to be/i);
    expect(ALL_A1_UNITS[23]!.titleEn).toMatch(/going to/i);
  });
});
