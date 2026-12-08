'use client';

import { useState } from 'react';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import type { ExerciseItem } from '@/content/types';
import {
  calculateAttemptReward,
  gradeExercise,
  type ExerciseSubmission,
  type GradeResult,
  type MasteryCrowns,
} from '@/lib/grading';
import { LunaMascot, type LunaMood } from '@/components/luna/LunaMascot';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';
import { MultipleChoiceExercise } from './MultipleChoiceExercise';
import { FillBlankExercise } from './FillBlankExercise';
import { SentenceBuilderExercise } from './SentenceBuilderExercise';
import { SpotMistakeExercise } from './SpotMistakeExercise';
import { CategorySortExercise } from './CategorySortExercise';

export interface ExerciseAnswerRecord {
  item: ExerciseItem;
  submission: ExerciseSubmission;
  result: GradeResult;
  questionIndex: number;
}

export interface ExerciseRunSummary {
  correctCount: number;
  totalCount: number;
  crowns: MasteryCrowns;
  stars: number;
  xp: number;
  answers: ExerciseAnswerRecord[];
}

export interface ExerciseRunnerProps {
  items: readonly ExerciseItem[];
  title?: string;
  onAnswer?: (record: ExerciseAnswerRecord) => void;
  onComplete?: (summary: ExerciseRunSummary) => void;
}

export function ExerciseRunner({
  items,
  title,
  onAnswer,
  onComplete,
}: ExerciseRunnerProps) {
  const { turkishHelp } = useStudentPreferences();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentSubmission, setCurrentSubmission] =
    useState<ExerciseSubmission | null>(null);
  const [currentResult, setCurrentResult] = useState<GradeResult | null>(null);
  const [answers, setAnswers] = useState<ExerciseAnswerRecord[]>([]);

  const currentItem = items[currentIndex];
  if (!currentItem) {
    return null;
  }

  const isLast = currentIndex === items.length - 1;
  const progressPercent = Math.round(
    ((currentIndex + (currentResult ? 1 : 0)) / items.length) * 100,
  );

  const lunaMood: LunaMood = !currentResult
    ? 'happy'
    : currentResult.correct
      ? 'celebrating'
      : 'thinking';

  const handleSubmit = (submission: ExerciseSubmission) => {
    if (currentResult) return;
    const result = gradeExercise(currentItem, submission);
    const record: ExerciseAnswerRecord = {
      item: currentItem,
      submission,
      result,
      questionIndex: currentIndex,
    };
    setCurrentSubmission(submission);
    setCurrentResult(result);
    setAnswers((prev) => [...prev, record]);
    onAnswer?.(record);
  };

  const handleNext = () => {
    if (isLast) {
      const correctCount = answers.filter((a) => a.result.correct).length;
      const reward = calculateAttemptReward(correctCount, items.length);
      onComplete?.({
        correctCount,
        totalCount: items.length,
        crowns: reward.crowns,
        stars: reward.stars,
        xp: reward.xp,
        answers,
      });
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setCurrentSubmission(null);
    setCurrentResult(null);
  };

  return (
    <section className="rounded-3xl border-2 border-purple-200 bg-white p-5 shadow-sm sm:p-6">
      {/* Progress Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          {title ? (
            <p className="text-xs font-black tracking-wide text-purple-700 uppercase">
              {title}
            </p>
          ) : null}
          <p className="text-sm font-extrabold text-purple-950">
            Question {currentIndex + 1} of {items.length}
          </p>
        </div>

        <div className="h-3 w-40 overflow-hidden rounded-full bg-purple-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Active Exercise Widget */}
      {currentItem.kind === 'mcq' ? (
        <MultipleChoiceExercise
          item={currentItem}
          disabled={currentResult !== null}
          selectedIndex={
            currentSubmission?.kind === 'mcq'
              ? currentSubmission.selectedIndex
              : null
          }
          showResult={currentResult !== null}
          onSubmit={handleSubmit}
        />
      ) : null}

      {currentItem.kind === 'fill' ? (
        <FillBlankExercise
          item={currentItem}
          disabled={currentResult !== null}
          onSubmit={handleSubmit}
        />
      ) : null}

      {currentItem.kind === 'builder' ? (
        <SentenceBuilderExercise
          item={currentItem}
          disabled={currentResult !== null}
          onSubmit={handleSubmit}
        />
      ) : null}

      {currentItem.kind === 'spot_mistake' ? (
        <SpotMistakeExercise
          item={currentItem}
          disabled={currentResult !== null}
          onSubmit={handleSubmit}
        />
      ) : null}

      {currentItem.kind === 'sort' ? (
        <CategorySortExercise
          item={currentItem}
          disabled={currentResult !== null}
          onSubmit={handleSubmit}
        />
      ) : null}

      {/* Gentle Feedback Banner */}
      {currentResult ? (
        <div
          role="status"
          className={`mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border-2 p-4 sm:flex-row sm:items-center ${
            currentResult.correct
              ? 'border-emerald-300 bg-emerald-50'
              : 'border-amber-300 bg-amber-50'
          }`}
        >
          <div className="flex items-center gap-3">
            <LunaMascot mood={lunaMood} size={56} />
            <div>
              <p className="flex items-center gap-1.5 text-base font-black text-purple-950">
                {currentResult.correct ? (
                  <>
                    <Sparkles className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                    <span>Awesome job! +3 ⭐</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-amber-700" aria-hidden="true" />
                    <span>Good try! The answer is: {currentResult.expectedDisplay}</span>
                  </>
                )}
              </p>

              {turkishHelp && currentResult.explanationTr ? (
                <p className="mt-1 text-xs font-bold text-rose-800">
                  {currentResult.explanationTr}
                </p>
              ) : turkishHelp && !currentResult.correct && currentResult.hintTr ? (
                <p className="mt-1 text-xs font-bold text-rose-800">
                  💡 İpucu: {currentResult.hintTr}
                </p>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex min-h-12 shrink-0 cursor-pointer items-center gap-2 rounded-2xl bg-purple-700 px-5 text-sm font-black text-white shadow-sm transition hover:bg-purple-800"
          >
            <span>{isLast ? 'Finish' : 'Next Question'}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
