import { describe, it, expect } from 'vitest';
import {
  escapeCsvCell,
  serializeProgressCsv,
  type CsvProgressReportInput,
} from '@/lib/csv-export';

describe('escapeCsvCell formula-injection neutralization & RFC 4180 quoting', () => {
  it('prefixes leading formula triggers (=, +, -, @, tab, CR) with single quote', () => {
    expect(escapeCsvCell('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)");
    expect(escapeCsvCell("=cmd|'/C calc'!A0")).toBe("'=cmd|'/C calc'!A0");
    expect(escapeCsvCell('+1+1')).toBe("'+1+1");
    expect(escapeCsvCell('-2+3')).toBe("'-2+3");
    expect(escapeCsvCell('@evil')).toBe("'@evil");
    expect(escapeCsvCell('\t=1+1')).toBe("'\t=1+1");
    expect(escapeCsvCell('\r=1+1')).toBe('"\'\r=1+1"');
  });

  it('quotes cells containing commas, double quotes, or newlines per RFC 4180', () => {
    expect(escapeCsvCell('Hello, Ada')).toBe('"Hello, Ada"');
    expect(escapeCsvCell('She said "hi"')).toBe('"She said ""hi"""');
    expect(escapeCsvCell('Line 1\nLine 2')).toBe('"Line 1\nLine 2"');
    expect(escapeCsvCell('=HYPERLINK("http://x","go")')).toBe(
      '"\'=HYPERLINK(""http://x"",""go"")"',
    );
  });

  it('handles null, undefined, numbers, and booleans safely', () => {
    expect(escapeCsvCell(null)).toBe('');
    expect(escapeCsvCell(undefined)).toBe('');
    expect(escapeCsvCell(42)).toBe('42');
    expect(escapeCsvCell(true)).toBe('true');
  });
});

describe('serializeProgressCsv', () => {
  it('serializes summary, all 40 grammar units, all 25 vocab sets, mistakes, and neutralized reflections', () => {
    const input: CsvProgressReportInput = {
      student: {
        displayName: '=cmd|\'/C calc\'!A0',
        studentCode: 'ADA-2026',
        starsBalance: 120,
        totalStarsEarned: 350,
        xp: 1400,
        streakDays: 7,
      },
      generatedAt: '2026-12-08T12:00:00Z',
      summary: {
        a1Percent: 85,
        a2Percent: 40,
        wordsMastered: 215,
        wordsInProgress: 95,
        readingsCompleted: 10,
        speakingLaddersCompleted: 8,
      },
      grammarGrid: Array.from({ length: 40 }, (_, i) => ({
        unitId: `g-${String(i + 1).padStart(2, '0')}`,
        order: i + 1,
        level: i < 24 ? 'A1' : 'A2',
        titleEn: `Unit ${i + 1}`,
        status: i < 20 ? 'completed' : 'not_started',
        crowns: i < 20 ? 3 : 0,
        bestScore: i < 20 ? 95 : 0,
        attempts: i < 20 ? 2 : 0,
      })),
      vocabSets: Array.from({ length: 25 }, (_, i) => ({
        setId: `set-${String(i + 1).padStart(2, '0')}`,
        order: i + 1,
        titleEn: `Vocab Set ${i + 1}`,
        totalWords: 20,
        masteredCount: i < 10 ? 20 : 1,
        learningCount: i < 10 ? 0 : 4,
      })),
      mistakes: [
        {
          answeredAt: '2026-12-08T10:30:00Z',
          topicType: 'grammar',
          topicId: 'g-01',
          promptText: 'She ___ happy.',
          expectedAnswer: 'is',
          chosenAnswer: '+are',
        },
      ],
      reflections: [
        {
          passageId: 'r-01',
          passageTitle: 'Mochi the Rescue Kitten',
          responseText: '+SUM(A1) I loved Mochi, "so cute"!',
          createdAt: '2026-12-08T11:00:00Z',
        },
      ],
    };

    const csv = serializeProgressCsv(input);
    expect(csv).toContain("Student Name,'=cmd|'/C calc'!A0");
    expect(csv).toContain('Student Code,ADA-2026');
    expect(csv).toContain('A1 Progress (%),85');
    expect(csv).toContain('g-01,1,A1,Unit 1,completed,3,95,2');
    expect(csv).toContain('g-40,40,A2,Unit 40,not_started,0,0,0');
    expect(csv).toContain('set-01,1,Vocab Set 1,20,20,0');
    expect(csv).toContain('set-25,25,Vocab Set 25,20,1,4');
    expect(csv).toContain("'+are");
    expect(csv).toContain('"\'+SUM(A1) I loved Mochi, ""so cute""!"');
  });
});
