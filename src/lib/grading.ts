import type { ExerciseItem } from '@/content/types';

export type ExerciseSubmission =
  | { kind: 'mcq'; selectedIndex: number }
  | { kind: 'fill'; value: string }
  | { kind: 'builder'; tokens: readonly string[] }
  | { kind: 'spot_mistake'; selectedIndex: number; replacement: string }
  | { kind: 'sort'; assignments: Readonly<Record<string, string>> };

export interface GradeResult {
  correct: boolean;
  expectedDisplay: string;
  chosenDisplay: string;
  hintTr?: string;
  explanationTr?: string;
}

export type MasteryCrowns = 0 | 1 | 2 | 3;

/**
 * Normalizes typed student answers safely for Turkish keyboards & kids' typing:
 * - Converts Turkish dotted İ (and decomposed I + combining dot above) and dotless ı to ASCII i
 * - Converts curly/smart apostrophes and backticks to straight '
 * - Collapses whitespace and strips trailing sentence punctuation
 */
export function normalizeAnswer(input: string): string {
  return input
    .replace(/I\u0307/g, 'i')
    .replace(/İ/g, 'I')
    .replace(/ı/g, 'i')
    .replace(/[\u2018\u2019\u02BC`]/g, "'")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[.!?,;:]+$/g, '')
    .trim();
}

function stripApostrophes(normalized: string): string {
  return normalized.replace(/'/g, '');
}

export function matchesNormalizedAnswer(
  submitted: string,
  accepted: readonly string[],
): boolean {
  const normSubmitted = normalizeAnswer(submitted);
  if (normSubmitted.length === 0) {
    return false;
  }
  const strippedSubmitted = stripApostrophes(normSubmitted);

  for (const candidate of accepted) {
    const normCandidate = normalizeAnswer(candidate);
    if (normCandidate.length === 0) {
      continue;
    }
    if (
      normSubmitted === normCandidate ||
      strippedSubmitted === stripApostrophes(normCandidate)
    ) {
      return true;
    }
  }
  return false;
}

export function gradeExercise(
  item: ExerciseItem,
  submission: ExerciseSubmission,
): GradeResult {
  if (item.kind !== submission.kind) {
    return {
      correct: false,
      expectedDisplay: '',
      chosenDisplay: '',
      hintTr: item.hintTr,
      explanationTr: item.explanationTr,
    };
  }

  switch (item.kind) {
    case 'mcq': {
      const sub = submission as Extract<ExerciseSubmission, { kind: 'mcq' }>;
      const correct = sub.selectedIndex === item.correctIndex;
      return {
        correct,
        expectedDisplay: item.options[item.correctIndex] ?? '',
        chosenDisplay: item.options[sub.selectedIndex] ?? '',
        hintTr: item.hintTr,
        explanationTr: item.explanationTr,
      };
    }

    case 'fill': {
      const sub = submission as Extract<ExerciseSubmission, { kind: 'fill' }>;
      const correct = matchesNormalizedAnswer(sub.value, item.acceptedAnswers);
      return {
        correct,
        expectedDisplay: item.acceptedAnswers[0] ?? '',
        chosenDisplay: sub.value.trim(),
        hintTr: item.hintTr,
        explanationTr: item.explanationTr,
      };
    }

    case 'builder': {
      const sub = submission as Extract<ExerciseSubmission, { kind: 'builder' }>;
      const expectedTokens = item.correctOrder;
      const correct =
        sub.tokens.length === expectedTokens.length &&
        sub.tokens.every((token, index) => {
          const expectedToken = expectedTokens[index] ?? '';
          return normalizeAnswer(token) === normalizeAnswer(expectedToken);
        });
      return {
        correct,
        expectedDisplay: expectedTokens.join(' '),
        chosenDisplay: sub.tokens.join(' '),
        hintTr: item.hintTr,
        explanationTr: item.explanationTr,
      };
    }

    case 'spot_mistake': {
      const sub = submission as Extract<ExerciseSubmission, { kind: 'spot_mistake' }>;
      const accepted = [
        item.correctReplacement,
        ...(item.acceptedReplacements ?? []),
      ];
      const correct =
        sub.selectedIndex === item.mistakeIndex &&
        matchesNormalizedAnswer(sub.replacement, accepted);

      const wrongToken = item.sentenceTokens[item.mistakeIndex] ?? '';
      const chosenToken = item.sentenceTokens[sub.selectedIndex] ?? '';
      return {
        correct,
        expectedDisplay: `${wrongToken} → ${item.correctReplacement}`,
        chosenDisplay: `${chosenToken} → ${sub.replacement.trim()}`,
        hintTr: item.hintTr,
        explanationTr: item.explanationTr,
      };
    }

    case 'sort': {
      const sub = submission as Extract<ExerciseSubmission, { kind: 'sort' }>;
      const categoryLabelById = new Map(
        item.categories.map((cat) => [cat.id, cat.labelEn]),
      );
      const correct = item.items.every(
        (sortItem) => sub.assignments[sortItem.id] === sortItem.categoryId,
      );
      const expectedDisplay = item.items
        .map((s) => `${s.text} (${categoryLabelById.get(s.categoryId) ?? s.categoryId})`)
        .join(', ');
      const chosenDisplay = item.items
        .map((s) => {
          const chosenCat = sub.assignments[s.id];
          return `${s.text} (${chosenCat ? (categoryLabelById.get(chosenCat) ?? chosenCat) : '—'})`;
        })
        .join(', ');
      return {
        correct,
        expectedDisplay,
        chosenDisplay,
        hintTr: item.hintTr,
        explanationTr: item.explanationTr,
      };
    }
  }
}

export function calculateCrowns(
  correctCount: number,
  totalCount: number,
): MasteryCrowns {
  if (totalCount <= 0 || correctCount <= 0) {
    return 0;
  }
  const ratio = correctCount / totalCount;
  if (ratio >= 0.9) return 3;
  if (ratio >= 0.7) return 2;
  if (ratio >= 0.5) return 1;
  return 0;
}

export function calculateAttemptReward(
  correctCount: number,
  totalCount: number,
): { crowns: MasteryCrowns; stars: number; xp: number } {
  const crowns = calculateCrowns(correctCount, totalCount);
  const stars = Math.max(0, correctCount) * 3 + crowns * 5;
  const xp = Math.max(0, correctCount) * 10 + crowns * 15;
  return { crowns, stars, xp };
}
