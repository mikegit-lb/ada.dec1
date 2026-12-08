'use client';

import { Volume2 } from 'lucide-react';
import type { McqExercise } from '@/content/types';
import type { ExerciseSubmission } from '@/lib/grading';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

export interface MultipleChoiceExerciseProps {
  item: McqExercise;
  disabled?: boolean;
  selectedIndex?: number | null;
  showResult?: boolean;
  onSubmit: (submission: Extract<ExerciseSubmission, { kind: 'mcq' }>) => void;
}

export function MultipleChoiceExercise({
  item,
  disabled = false,
  selectedIndex = null,
  showResult = false,
  onSubmit,
}: MultipleChoiceExerciseProps) {
  const { turkishHelp, speak } = useStudentPreferences();

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-black text-purple-950">{item.promptEn}</h3>
          {turkishHelp && item.promptTr ? (
            <p className="mt-1 text-sm font-bold text-rose-800">{item.promptTr}</p>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => void speak(item.promptEn)}
          aria-label="Listen to prompt"
          className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-2 border-sky-200 bg-sky-50 text-sky-900 transition hover:bg-sky-100"
        >
          <Volume2 className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {item.options.map((option, index) => {
          const isChosen = selectedIndex === index;
          const isCorrectOption = index === item.correctIndex;

          let styleClass =
            'border-purple-200 bg-white text-purple-950 hover:border-purple-400 hover:bg-purple-50';
          if (showResult) {
            if (isCorrectOption) {
              styleClass = 'border-emerald-500 bg-emerald-50 text-emerald-950';
            } else if (isChosen && !isCorrectOption) {
              styleClass = 'border-rose-400 bg-rose-50 text-rose-950';
            } else {
              styleClass = 'border-purple-100 bg-purple-50/40 text-purple-700';
            }
          } else if (isChosen) {
            styleClass = 'border-purple-600 bg-purple-100 text-purple-950';
          }

          return (
            <button
              key={`${item.id}-opt-${index}`}
              type="button"
              disabled={disabled}
              onClick={() => onSubmit({ kind: 'mcq', selectedIndex: index })}
              className={`flex min-h-13 cursor-pointer items-center justify-between rounded-2xl border-2 px-4 py-3 text-left text-base font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 disabled:cursor-default ${styleClass}`}
            >
              <span>{option}</span>
              <span className="ml-2 text-xs font-black opacity-70" aria-hidden="true">
                {String.fromCharCode(65 + index)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
