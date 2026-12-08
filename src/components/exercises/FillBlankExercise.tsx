'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Volume2 } from 'lucide-react';
import type { FillExercise } from '@/content/types';
import type { ExerciseSubmission } from '@/lib/grading';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

export interface FillBlankExerciseProps {
  item: FillExercise;
  disabled?: boolean;
  onSubmit: (submission: Extract<ExerciseSubmission, { kind: 'fill' }>) => void;
}

export function FillBlankExercise({
  item,
  disabled = false,
  onSubmit,
}: FillBlankExerciseProps) {
  const { turkishHelp, speak } = useStudentPreferences();
  const [value, setValue] = useState('');

  useEffect(() => {
    setValue('');
  }, [item.id]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled || value.trim().length === 0) {
      return;
    }
    onSubmit({ kind: 'fill', value });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-extrabold text-purple-700">{item.promptEn}</p>
          {turkishHelp && item.promptTr ? (
            <p className="mt-0.5 text-xs font-bold text-rose-800">{item.promptTr}</p>
          ) : null}
          <p className="mt-2 rounded-2xl border-2 border-purple-100 bg-purple-50/70 px-4 py-3 text-lg font-black text-purple-950">
            {item.sentenceWithBlank}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void speak(item.sentenceWithBlank.replace(/_{2,}/g, 'blank'))}
          aria-label="Listen to sentence"
          className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl border-2 border-sky-200 bg-sky-50 text-sky-900 transition hover:bg-sky-100"
        >
          <Volume2 className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {item.wordBank && item.wordBank.length > 0 ? (
        <div className="flex flex-wrap gap-2" aria-label="Word bank choices">
          {item.wordBank.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={disabled}
              onClick={() => setValue(chip)}
              className="min-h-11 cursor-pointer rounded-full border-2 border-violet-200 bg-violet-50 px-4 py-1.5 text-sm font-extrabold text-violet-950 transition hover:border-violet-400 hover:bg-violet-100 disabled:cursor-default disabled:opacity-60"
            >
              {chip}
            </button>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          value={value}
          disabled={disabled}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Type your answer here..."
          aria-label="Fill in the blank answer"
          className="min-h-12 flex-1 rounded-2xl border-2 border-purple-200 bg-white px-4 text-base font-bold text-purple-950 placeholder:text-purple-400 focus:border-purple-600 focus:outline-none disabled:bg-purple-50/50"
        />

        <button
          type="submit"
          disabled={disabled || value.trim().length === 0}
          className="min-h-12 cursor-pointer rounded-2xl bg-purple-700 px-6 text-sm font-black text-white shadow-sm transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Check Answer
        </button>
      </div>
    </form>
  );
}
