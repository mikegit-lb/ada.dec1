'use client';

import { useEffect, useState } from 'react';
import type { SortExercise } from '@/content/types';
import type { ExerciseSubmission } from '@/lib/grading';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

export interface CategorySortExerciseProps {
  item: SortExercise;
  disabled?: boolean;
  onSubmit: (submission: Extract<ExerciseSubmission, { kind: 'sort' }>) => void;
}

export function CategorySortExercise({
  item,
  disabled = false,
  onSubmit,
}: CategorySortExerciseProps) {
  const { turkishHelp } = useStudentPreferences();
  const [assignments, setAssignments] = useState<Record<string, string>>({});
  const [activeItemId, setActiveItemId] = useState<string | null>(
    item.items[0]?.id ?? null,
  );

  useEffect(() => {
    setAssignments({});
    setActiveItemId(item.items[0]?.id ?? null);
  }, [item]);

  const unassignedItems = item.items.filter((i) => !assignments[i.id]);
  const allAssigned = unassignedItems.length === 0;

  const assignToCategory = (categoryId: string) => {
    if (disabled || !activeItemId) return;
    const nextAssignments = { ...assignments, [activeItemId]: categoryId };
    setAssignments(nextAssignments);

    const nextUnassigned = item.items.find((i) => !nextAssignments[i.id]);
    setActiveItemId(nextUnassigned?.id ?? null);
  };

  const unassignItem = (itemId: string) => {
    if (disabled) return;
    setAssignments((prev) => {
      const copy = { ...prev };
      delete copy[itemId];
      return copy;
    });
    setActiveItemId(itemId);
  };

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-xl font-black text-purple-950">{item.promptEn}</h3>
        {turkishHelp && item.promptTr ? (
          <p className="mt-1 text-sm font-bold text-rose-800">{item.promptTr}</p>
        ) : null}
        <p className="mt-1 text-xs font-bold text-purple-700">
          Pick a word card, then tap the matching basket!
        </p>
      </div>

      {/* Unassigned Word Cards */}
      {unassignedItems.length > 0 ? (
        <div className="flex flex-wrap gap-2 rounded-2xl border-2 border-purple-100 bg-purple-50/50 p-3">
          {unassignedItems.map((sortItem) => {
            const isActive = activeItemId === sortItem.id;
            return (
              <button
                key={sortItem.id}
                type="button"
                disabled={disabled}
                onClick={() => setActiveItemId(sortItem.id)}
                className={`min-h-11 cursor-pointer rounded-xl border-2 px-4 py-2 text-sm font-extrabold transition ${
                  isActive
                    ? 'border-purple-600 bg-purple-700 text-white shadow-sm'
                    : 'border-purple-200 bg-white text-purple-950 hover:border-purple-400'
                }`}
              >
                {sortItem.text}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Category Buckets */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {item.categories.map((category) => {
          const itemsInCat = item.items.filter(
            (i) => assignments[i.id] === category.id,
          );
          return (
            <div
              key={category.id}
              className="flex flex-col justify-between rounded-2xl border-2 border-violet-200 bg-violet-50/60 p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="text-base font-black text-purple-950">
                      {category.labelEn}
                    </h4>
                    {turkishHelp && category.labelTr ? (
                      <p className="text-xs font-bold text-rose-800">
                        {category.labelTr}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    disabled={disabled || !activeItemId}
                    onClick={() => assignToCategory(category.id)}
                    className="min-h-10 cursor-pointer rounded-xl bg-purple-700 px-3 text-xs font-black text-white transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Drop here
                  </button>
                </div>

                <div className="mt-3 flex min-h-12 flex-wrap gap-2">
                  {itemsInCat.map((placed) => (
                    <button
                      key={placed.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => unassignItem(placed.id)}
                      className="min-h-10 cursor-pointer rounded-xl border-2 border-purple-300 bg-white px-3 py-1 text-sm font-extrabold text-purple-950 hover:bg-rose-50"
                    >
                      {placed.text} ×
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        disabled={disabled || !allAssigned}
        onClick={() => onSubmit({ kind: 'sort', assignments })}
        className="min-h-12 cursor-pointer rounded-2xl bg-purple-700 px-6 text-sm font-black text-white shadow-sm transition hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Check Sorting
      </button>
    </div>
  );
}
