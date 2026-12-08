'use client';

import { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { BuilderExercise } from '@/content/types';
import type { ExerciseSubmission } from '@/lib/grading';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

export interface SentenceBuilderExerciseProps {
  item: BuilderExercise;
  disabled?: boolean;
  onSubmit: (submission: Extract<ExerciseSubmission, { kind: 'builder' }>) => void;
}

interface BankTile {
  key: string;
  text: string;
}

function deterministicShuffle<T>(list: readonly T[], seedText: string): T[] {
  const arr = [...list];
  let seed = 0;
  for (let i = 0; i < seedText.length; i += 1) {
    seed = (seed * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const temp = arr[i];
    arr[i] = arr[j] as T;
    arr[j] = temp as T;
  }
  return arr;
}

export function SentenceBuilderExercise({
  item,
  disabled = false,
  onSubmit,
}: SentenceBuilderExerciseProps) {
  const { turkishHelp } = useStudentPreferences();

  const bankTiles = useMemo<BankTile[]>(() => {
    const raw = [...item.correctOrder, ...(item.distractors ?? [])].map(
      (text, idx) => ({ key: `${item.id}-tile-${idx}`, text }),
    );
    return deterministicShuffle(raw, item.id);
  }, [item]);

  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  useEffect(() => {
    setSelectedKeys([]);
  }, [item.id]);

  const selectedTiles = selectedKeys
    .map((key) => bankTiles.find((tile) => tile.key === key))
    .filter((tile): tile is BankTile => tile !== undefined);

  const selectedSet = new Set(selectedKeys);

  const handleAddTile = (key: string) => {
    if (disabled || selectedSet.has(key)) return;
    setSelectedKeys((prev) => [...prev, key]);
  };

  const handleRemoveTile = (key: string) => {
    if (disabled) return;
    setSelectedKeys((prev) => prev.filter((k) => k !== key));
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-xl font-black text-purple-950">{item.promptEn}</h3>
        {turkishHelp && item.promptTr ? (
          <p className="mt-1 text-sm font-bold text-rose-800">{item.promptTr}</p>
        ) : null}
      </div>

      {/* Assembled Sentence Drop Zone */}
      <div
        aria-label="Your built sentence"
        className="flex min-h-18 flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-purple-300 bg-purple-50/50 p-3"
      >
        {selectedTiles.length === 0 ? (
          <span className="text-sm font-semibold text-purple-500">
            Tap the word tiles below in order...
          </span>
        ) : (
          selectedTiles.map((tile) => (
            <button
              key={tile.key}
              type="button"
              disabled={disabled}
              onClick={() => handleRemoveTile(tile.key)}
              className="min-h-11 cursor-pointer rounded-xl border-2 border-purple-500 bg-white px-3.5 py-2 text-base font-extrabold text-purple-950 shadow-xs transition hover:bg-rose-50 disabled:cursor-default"
            >
              {tile.text}
            </button>
          ))
        )}
      </div>

      {/* Word Bank Tiles */}
      <div className="flex flex-wrap gap-2" aria-label="Word tiles">
        {bankTiles.map((tile) => {
          const used = selectedSet.has(tile.key);
          return (
            <button
              key={tile.key}
              type="button"
              disabled={disabled || used}
              onClick={() => handleAddTile(tile.key)}
              className={`min-h-11 cursor-pointer rounded-xl border-2 px-3.5 py-2 text-base font-extrabold transition ${
                used
                  ? 'border-purple-100 bg-purple-50 text-purple-300'
                  : 'border-violet-200 bg-violet-50 text-violet-950 hover:border-violet-400 hover:bg-violet-100'
              }`}
            >
              {tile.text}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={disabled || selectedTiles.length === 0}
          onClick={() =>
            onSubmit({
              kind: 'builder',
              tokens: selectedTiles.map((tile) => tile.text),
            })
          }
          className="min-h-12 cursor-pointer rounded-2xl bg-purple-700 px-6 text-sm font-black text-white shadow-sm transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Check Sentence
        </button>

        <button
          type="button"
          disabled={disabled || selectedTiles.length === 0}
          onClick={() => setSelectedKeys([])}
          className="inline-flex min-h-12 cursor-pointer items-center gap-1.5 rounded-2xl border-2 border-purple-200 bg-white px-4 text-sm font-extrabold text-purple-900 transition hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
