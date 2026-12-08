import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { READING_PASSAGES, getReadingPassageBySlug } from '@/content/reading';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { ReadingPlayer } from '@/components/reading/ReadingPlayer';

export function generateStaticParams(): Array<{ slug: string }> {
  return READING_PASSAGES.map((passage) => ({ slug: passage.slug }));
}

export default async function ReadingPassagePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const passage = getReadingPassageBySlug(slug);

  if (!passage) {
    notFound();
  }

  return (
    <SkillWorkspaceShell
      activeSkill="reading"
      badgeText={`SKILL: READING · ${passage.level} · STORY`}
      title={`${passage.emoji} ${passage.titleEn}`}
      subtitle={passage.titleTr}
      tintClass="bg-tint-reading"
    >
      <div>
        <Link
          href="/learn/reading"
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-4 font-label text-label-sm text-light-on-surface transition-colors hover:border-light-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Story Library</span>
        </Link>
      </div>

      <ReadingPlayer passage={passage} />
    </SkillWorkspaceShell>
  );
}
