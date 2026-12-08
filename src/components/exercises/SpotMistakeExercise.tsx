'use client';

import { useEffect, useState, type FormEvent } from 'react';
import type { SpotMistakeExercise as SpotMistakeExerciseType } from '@/content/types';
import type { ExerciseSubmission } from '@/lib/grading';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

export interface SpotMistakeExerciseProps {
  item: SpotMistakeExerciseType;
  disabled?: boolean;
  onSubmit: (
    submission: Extract<ExerciseSubmission, { kind: 'spot_mistake' }>,
  ) => void;
}

export function SpotMistakeExercise({
  item,
  disabled = false,
  onSubmit,
}: SpotMistakeExerciseProps) {
  const { turkishHelp } = useStudentPreferences();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [replacement, setReplacement] = useState('');

  useEffect(() => {
    setSelectedIndex(null);
    setReplacement('');
  }, [item.id]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled || selectedIndex === null || replacement.trim().length === 0) {
      return;
    }
    onSubmit({
      kind: 'spot_mistake',
      selectedIndex,
      replacement: replacement.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h3 className="text-xl font-black text-purple-950">{item.promptEn}</h3>
        {turkishHelp && item.promptTr ? (
          <p className="mt-1 text-sm font-bold text-rose-800">{item.promptTr}</p>
        ) : null}
        <p className="mt-1 text-xs font-bold text-purple-700">
          Step 1: Tap the wrong word. Step 2: Pick or type the right fix!
        </p>
      </div>

      {/* Clickable Sentence Tokens */}
      <div
        className="flex flex-wrap gap-2 rounded-2xl border-2 border-purple-100 bg-purple-50/50 p-4"
        aria-label="Sentence words"
      >
        {item.sentenceTokens.map((token, idx) => {
          const isSelected = selectedIndex === idx;
          return (
            <button
              key={`${item.id}-tok-${idx}`}
              type="button"
              disabled={disabled}
              onClick={() => setSelectedIndex(idx)}
              className={`min-h-11 cursor-pointer rounded-xl border-2 px-3.5 py-2 text-base font-extrabold transition ${
                isSelected
                  ? 'border-rose-500 bg-rose-100 text-rose-950 shadow-xs'
                  : 'border-purple-200 bg-white text-purple-950 hover:border-purple-400 hover:bg-purple-50'
              }`}
            >
              {token}
            </button>
          );
        })}
      </div>

      {/* Replacement Picker / Input */}
      {selectedIndex !== null ? (
        <div className="space-y-3 rounded-2xl border-2 border-amber-200 bg-amber-50/60 p-4">
          <p className="text-sm font-extrabold text-amber-950">
            Replace{' '}
            <span className="rounded-lg bg-rose-200 px-2 py-0.5 text-rose-950">
              {item.sentenceTokens[selectedIndex]}
            </span>{' '}
            with:
          </p>

          {item.correctionOptions && item.correctionOptions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {item.correctionOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={disabled}
                  onClick={() => setReplacement(opt)}
                  className={`min-h-11 cursor-pointer rounded-xl border-2 px-4 py-2 text-sm font-extrabold transition ${
                    replacement === opt
                      ? 'border-purple-600 bg-purple-700 text-white'
                      : 'border-purple-200 bg-white text-purple-950 hover:border-purple-400'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          ) : (
            <input
              type="text"
              value={replacement}
              disabled={disabled}
              onChange={(e) => setReplacement(e.target.value)}
              placeholder="Type the correct word..."
              aria-label="Replacement word"
              className="min-h-11 w-full rounded-xl border-2 border-purple-200 bg-white px-3.5 text-base font-bold text-purple-950 focus:border-purple-600 focus:outline-none"
            />
          )}

          <button
            type="submit"
            disabled={disabled || replacement.trim().length === 0}
            className="min-h-12 cursor-pointer rounded-2xl bg-purple-700 px-6 text-sm font-black text-white shadow-sm transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Fix the Mistake
          </button>
        </div>
      ) : null}
    </form>
  );
}
