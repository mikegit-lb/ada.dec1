const FORMULA_TRIGGER_PATTERN = /^[=+\-@\t\r]/;
const NEEDS_QUOTING_PATTERN = /[",\n\r]/;

export type CsvCellValue = string | number | boolean | null | undefined;

/**
 * Serializes a single CSV cell per RFC 4180 while neutralizing spreadsheet
 * formula injection (`=`, `+`, `-`, `@`, `\t`, `\r` prefixed with `'`).
 */
export function escapeCsvCell(value: CsvCellValue): string {
  if (value === null || value === undefined) {
    return '';
  }

  let str = String(value);
  if (FORMULA_TRIGGER_PATTERN.test(str)) {
    str = `'${str}`;
  }

  if (NEEDS_QUOTING_PATTERN.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }

  return str;
}

function formatCsvRow(cells: readonly CsvCellValue[]): string {
  return cells.map((cell) => escapeCsvCell(cell)).join(',');
}

function formatDateValue(value: string | Date | undefined): string {
  if (!value) {
    return '';
  }
  return value instanceof Date ? value.toISOString() : value;
}

export interface CsvGrammarEntry {
  unitId: string;
  order: number;
  level: 'A1' | 'A2';
  titleEn: string;
  status: string;
  crowns: number;
  bestScore: number;
  attempts: number;
}

export interface CsvVocabSetEntry {
  setId: string;
  order: number;
  titleEn: string;
  totalWords: number;
  masteredCount: number;
  learningCount: number;
}

export interface CsvMistakeEntry {
  answeredAt: string | Date;
  topicType: string;
  topicId: string;
  promptText: string;
  expectedAnswer: string;
  chosenAnswer: string;
}

export interface CsvReflectionEntry {
  passageId: string;
  passageTitle?: string;
  responseText: string;
  createdAt: string | Date;
}

export interface CsvProgressReportInput {
  student: {
    displayName: string;
    studentCode: string;
    starsBalance: number;
    totalStarsEarned: number;
    xp: number;
    streakDays: number;
  };
  generatedAt?: string | Date;
  summary: {
    a1Percent: number;
    a2Percent: number;
    wordsMastered: number;
    wordsInProgress?: number;
    readingsCompleted?: number;
    speakingLaddersCompleted?: number;
  };
  grammarGrid: readonly CsvGrammarEntry[];
  vocabSets: readonly CsvVocabSetEntry[];
  mistakes: readonly CsvMistakeEntry[];
  reflections?: readonly CsvReflectionEntry[];
}

export function serializeProgressCsv(input: CsvProgressReportInput): string {
  const lines: string[] = [];

  lines.push(formatCsvRow(['Section', 'Field', 'Value']));
  lines.push(formatCsvRow(['Summary', 'Student Name', input.student.displayName]));
  lines.push(formatCsvRow(['Summary', 'Student Code', input.student.studentCode]));
  lines.push(
    formatCsvRow([
      'Summary',
      'Generated At',
      formatDateValue(input.generatedAt ?? new Date()),
    ]),
  );
  lines.push(formatCsvRow(['Summary', 'A1 Progress (%)', input.summary.a1Percent]));
  lines.push(formatCsvRow(['Summary', 'A2 Progress (%)', input.summary.a2Percent]));
  lines.push(formatCsvRow(['Summary', 'Words Mastered', input.summary.wordsMastered]));
  lines.push(
    formatCsvRow(['Summary', 'Words In Progress', input.summary.wordsInProgress ?? 0]),
  );
  lines.push(
    formatCsvRow(['Summary', 'Readings Completed', input.summary.readingsCompleted ?? 0]),
  );
  lines.push(
    formatCsvRow([
      'Summary',
      'Speaking Ladders Completed',
      input.summary.speakingLaddersCompleted ?? 0,
    ]),
  );
  lines.push(formatCsvRow(['Summary', 'Stars Balance', input.student.starsBalance]));
  lines.push(
    formatCsvRow(['Summary', 'Total Stars Earned', input.student.totalStarsEarned]),
  );
  lines.push(formatCsvRow(['Summary', 'XP', input.student.xp]));
  lines.push(formatCsvRow(['Summary', 'Streak Days', input.student.streakDays]));

  lines.push('');
  lines.push(
    formatCsvRow([
      'Grammar Unit ID',
      'Order',
      'Level',
      'Title',
      'Status',
      'Crowns',
      'Best Score',
      'Attempts',
    ]),
  );
  for (const unit of input.grammarGrid) {
    lines.push(
      formatCsvRow([
        unit.unitId,
        unit.order,
        unit.level,
        unit.titleEn,
        unit.status,
        unit.crowns,
        unit.bestScore,
        unit.attempts,
      ]),
    );
  }

  lines.push('');
  lines.push(
    formatCsvRow([
      'Vocab Set ID',
      'Order',
      'Title',
      'Total Words',
      'Mastered',
      'Learning',
    ]),
  );
  for (const set of input.vocabSets) {
    lines.push(
      formatCsvRow([
        set.setId,
        set.order,
        set.titleEn,
        set.totalWords,
        set.masteredCount,
        set.learningCount,
      ]),
    );
  }

  lines.push('');
  lines.push(
    formatCsvRow([
      'Answered At',
      'Topic Type',
      'Topic ID',
      'Prompt',
      'Expected Answer',
      'Chosen Answer',
    ]),
  );
  for (const mistake of input.mistakes) {
    lines.push(
      formatCsvRow([
        formatDateValue(mistake.answeredAt),
        mistake.topicType,
        mistake.topicId,
        mistake.promptText,
        mistake.expectedAnswer,
        mistake.chosenAnswer,
      ]),
    );
  }

  if (input.reflections && input.reflections.length > 0) {
    lines.push('');
    lines.push(
      formatCsvRow(['Created At', 'Passage ID', 'Passage Title', 'Reflection']),
    );
    for (const reflection of input.reflections) {
      lines.push(
        formatCsvRow([
          formatDateValue(reflection.createdAt),
          reflection.passageId,
          reflection.passageTitle ?? '',
          reflection.responseText,
        ]),
      );
    }
  }

  return `${lines.join('\r\n')}\r\n`;
}
