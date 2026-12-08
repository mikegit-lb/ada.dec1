import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  SPEAKING_LADDERS,
  getSpeakingLadderById,
  getSpeakingLadderBySlug,
} from '@/content/speaking';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { SpeakingLadderPlayer } from '@/components/speaking/SpeakingLadderPlayer';

export interface SpeakingLadderPageProps {
  params: Promise<{ ladderId: string }>;
}

export function generateStaticParams() {
  return SPEAKING_LADDERS.map((ladder) => ({ ladderId: ladder.slug }));
}

export default async function SpeakingLadderPage({
  params,
}: SpeakingLadderPageProps) {
  const { ladderId } = await params;
  const ladder =
    getSpeakingLadderBySlug(ladderId) ?? getSpeakingLadderById(ladderId);

  if (!ladder) {
    notFound();
  }

  const index = SPEAKING_LADDERS.findIndex((item) => item.id === ladder.id);
  const prevLadder = index > 0 ? SPEAKING_LADDERS[index - 1] : null;
  const nextLadder =
    index >= 0 && index + 1 < SPEAKING_LADDERS.length
      ? SPEAKING_LADDERS[index + 1]
      : null;

  return (
    <SkillWorkspaceShell
      activeSkill="speaking"
      badgeText={`SKILL: SPEAKING · LADDER #${ladder.order} OF 20`}
      title={`${ladder.emoji} ${ladder.titleEn}`}
      subtitle={ladder.titleTr}
      tintClass="bg-tint-speaking"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/learn/speaking"
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-4 font-label text-label-sm text-light-on-surface transition-colors hover:border-light-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>All 20 Speaking Ladders</span>
        </Link>

        <div className="flex items-center gap-2">
          {prevLadder ? (
            <Link
              href={`/learn/speaking/${prevLadder.slug}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface px-3.5 font-label text-label-sm text-light-on-surface transition-colors hover:border-light-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{prevLadder.emoji} Prev</span>
            </Link>
          ) : null}
          {nextLadder ? (
            <Link
              href={`/learn/speaking/${nextLadder.slug}`}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-light-primary px-3.5 font-label text-label-sm text-light-on-primary transition-colors hover:bg-light-primary-container"
            >
              <span>Next {nextLadder.emoji}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>

      <SpeakingLadderPlayer ladder={ladder} />
    </SkillWorkspaceShell>
  );
}
