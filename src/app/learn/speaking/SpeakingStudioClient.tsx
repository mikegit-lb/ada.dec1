'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Mic, Sparkles } from 'lucide-react';
import { SPEAKING_LADDERS } from '@/content/speaking';
import type { SpeakingLadder } from '@/content/types';
import { courseHref, useCourse } from '@/components/courses/CourseContext';
import { LunaMascot } from '@/components/luna/LunaMascot';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

interface RecordingProgressRow {
  ladderId: string;
  rungIndex: number;
}

export default function SpeakingStudioPage({ ladders = SPEAKING_LADDERS }: { ladders?: readonly SpeakingLadder[] }) {
  const { courseId, isDemo, studentId } = useCourse();
  const { turkishHelp } = useStudentPreferences();
  const [savedByLadder, setSavedByLadder] = useState<
    ReadonlyMap<string, ReadonlySet<number>>
  >(() => new Map());

  useEffect(() => {
    let cancelled = false;
    async function loadProgress() {
      if (isDemo) return;
      try {
        const res = await fetch(courseHref('/api/recordings', courseId), { headers: studentId ? { 'X-Luna-Student-Id': studentId } : {} });
        if (!res.ok) return;
        const data: unknown = await res.json();
        if (
          cancelled ||
          !data ||
          typeof data !== 'object' ||
          !('recordings' in data) ||
          !Array.isArray((data as { recordings: unknown[] }).recordings)
        ) {
          return;
        }
        const map = new Map<string, Set<number>>();
        for (const row of (data as { recordings: unknown[] }).recordings) {
          if (!row || typeof row !== 'object') continue;
          const r = row as Partial<RecordingProgressRow>;
          if (typeof r.ladderId === 'string' && typeof r.rungIndex === 'number') {
            const set = map.get(r.ladderId) ?? new Set<number>();
            set.add(r.rungIndex);
            map.set(r.ladderId, set);
          }
        }
        if (!cancelled) {
          setSavedByLadder(map);
        }
      } catch {
        // Demo or offline mode — render clean empty progress dots
      }
    }
    void loadProgress();
    return () => {
      cancelled = true;
    };
  }, [courseId, isDemo, studentId]);

  const stats = useMemo(() => {
    let startedLadders = 0;
    let totalRungsSaved = 0;
    for (const ladder of ladders) {
      const count = savedByLadder.get(ladder.id)?.size ?? 0;
      if (count > 0) startedLadders += 1;
      totalRungsSaved += Math.min(5, count);
    }
    return { startedLadders, totalRungsSaved };
  }, [savedByLadder, ladders]);

  return (
    <SkillWorkspaceShell
      activeSkill="speaking"
      badgeText={`SKILL: SPEAKING · ${ladders.length} LADDERS · ${ladders.length * 5} PROMPTS`}
      title="🎤 Speaking Studio"
      subtitle={
        turkishHelp
          ? 'Konuşma Stüdyosu — Kolay Evet/Hayır sorularından tam hikâyelere adım adım çık ve sesini kaydet!'
          : 'Climb from easy Yes/No answers all the way to A2 storytelling and record your voice!'
      }
      tintClass="bg-tint-speaking"
    >
      {/* Stats Strip */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-light-outline-variant bg-tint-speaking p-gutter-md md:p-gutter-lg">
        <div className="flex items-center gap-4">
          <LunaMascot mood="cheering" size={72} className="shrink-0" />
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-light-surface px-3 py-1 font-mono text-mono-sm text-light-primary">
              <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              <span>VOICE ASSIST + PRIVATE RECORD &amp; SAVE</span>
            </p>
            <p className="mt-1 font-body text-body-md text-on-tint">
              {turkishHelp
                ? 'Dinle, Türkçe ipuçlarına bak ve cevabını güvenle kaydet!'
                : 'Listen to each question, open hints if needed, and record your own answer.'}
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <div className="rounded-md border border-light-outline-variant bg-light-surface px-4 py-2.5 text-center">
            <p className="font-mono text-title-lg text-light-primary tabular-nums">
              {stats.startedLadders}/{ladders.length}
            </p>
            <p className="font-label text-label-sm text-light-on-surface-variant">
              Ladders Active
            </p>
          </div>
          <div className="rounded-md border border-light-outline-variant bg-light-surface px-4 py-2.5 text-center">
            <p className="font-mono text-title-lg text-light-primary tabular-nums">
              {stats.totalRungsSaved}/{ladders.length * 5}
            </p>
            <p className="font-label text-label-sm text-light-on-surface-variant">
              Rungs Saved
            </p>
          </div>
        </div>
      </section>

      {/* 20 Speaking Ladder Cards */}
      <section
        aria-label="Speaking Ladders"
        className="grid gap-gutter-md sm:grid-cols-2 lg:grid-cols-3"
      >
        {ladders.map((ladder) => {
          const savedSet = savedByLadder.get(ladder.id);
          const savedCount = savedSet ? Math.min(5, savedSet.size) : 0;
          const isComplete = savedCount === 5;

          return (
            <Link
              key={ladder.id}
              href={courseHref(`/learn/speaking/${ladder.slug}`, courseId)}
              className={`group flex flex-col justify-between rounded-lg border p-gutter-md transition-colors duration-120 hover:border-light-primary focus-visible:outline-2 focus-visible:outline-light-primary ${
                isComplete
                  ? 'border-light-primary bg-light-secondary-container/40'
                  : 'border-light-outline-variant bg-light-surface'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-light-outline-variant bg-tint-speaking text-2xl">
                    {ladder.emoji}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-light-surface-container px-2.5 py-1 font-mono text-mono-sm text-light-primary">
                    {isComplete ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Done!</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>#{ladder.order}</span>
                      </>
                    )}
                  </span>
                </div>

                <h2 className="mt-3 font-headline text-title-lg text-light-on-surface group-hover:text-light-primary">
                  {ladder.titleEn}
                </h2>
                {turkishHelp ? (
                  <p className="mt-0.5 font-label text-label-sm text-light-on-surface-variant">
                    {ladder.titleTr}
                  </p>
                ) : null}
              </div>

              {/* 5 Rung Progress Dots */}
              <div className="mt-4 flex items-center justify-between border-t border-light-outline-variant pt-3">
                <div
                  className="flex items-center gap-1.5"
                  aria-label={`${savedCount} of 5 rungs completed`}
                >
                  {[1, 2, 3, 4, 5].map((rungIdx) => {
                    const done = savedSet?.has(rungIdx) ?? false;
                    return (
                      <span
                        key={rungIdx}
                        className={`h-3 w-3 rounded-full border ${
                          done
                            ? 'border-light-primary bg-light-primary'
                            : rungIdx === 1
                              ? 'border-light-primary bg-tint-speaking'
                              : 'border-light-outline-variant bg-light-surface-container'
                        }`}
                        title={`Rung ${rungIdx}`}
                      />
                    );
                  })}
                </div>
                <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                  {savedCount}/5
                </span>
              </div>
            </Link>
          );
        })}
      </section>
    </SkillWorkspaceShell>
  );
}
