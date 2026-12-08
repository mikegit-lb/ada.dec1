import { describe, expect, it } from 'vitest';
import { validateGrammarCatalog } from '@/content/types';
import {
  GRAMMAR_UNITS,
  GRAMMAR_WORLDS,
  getGrammarUnitById,
  getGrammarUnitBySlug,
} from '@/content/grammar';

describe('Complete 40-unit A1-A2 Grammar Registry (Review Focus #4)', () => {
  it('passes validateGrammarCatalog with exact 40 units (24 A1 + 16 A2) across all 7 worlds', () => {
    const report = validateGrammarCatalog(GRAMMAR_UNITS, GRAMMAR_WORLDS);
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.stats.totalUnits).toBe(40);
    expect(report.stats.a1Units).toBe(24);
    expect(report.stats.a2Units).toBe(16);
    expect(report.stats.worldsCovered).toBe(7);
    expect(GRAMMAR_WORLDS).toHaveLength(7);
  });

  it('orders units strictly 1..40 with unique slugs and lookup helpers', () => {
    const orders = GRAMMAR_UNITS.map((u) => u.order);
    expect(orders).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));

    const slugs = new Set(GRAMMAR_UNITS.map((u) => u.slug));
    const ids = new Set(GRAMMAR_UNITS.map((u) => u.id));
    expect(slugs.size).toBe(40);
    expect(ids.size).toBe(40);

    const first = GRAMMAR_UNITS[0]!;
    expect(getGrammarUnitBySlug(first.slug)).toEqual(first);
    expect(getGrammarUnitById(first.id)).toEqual(first);
    expect(getGrammarUnitBySlug('does-not-exist')).toBeUndefined();
  });

  it('includes key A2 syllabus landmarks (Units 26, 33, 39, 40) with Turkish L1 traps', () => {
    const u26 = GRAMMAR_UNITS.find((u) => u.order === 26);
    const u33 = GRAMMAR_UNITS.find((u) => u.order === 33);
    const u39 = GRAMMAR_UNITS.find((u) => u.order === 39);
    const u40 = GRAMMAR_UNITS.find((u) => u.order === 40);

    expect(u26?.level).toBe('A2');
    expect(u26?.titleEn.toLowerCase()).toContain('irregular');

    expect(u33?.level).toBe('A2');
    expect(u33?.titleEn.toLowerCase()).toContain('present perfect');
    expect(u33?.trTrap.explanationTr.length).toBeGreaterThan(20);

    expect(u39?.level).toBe('A2');
    expect(u39?.titleEn.toLowerCase()).toContain('conditional');

    expect(u40?.level).toBe('A2');
    expect(u40?.titleEn.toLowerCase()).toContain('passive');
  });
});
