import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { GRAMMAR_UNITS, getGrammarUnitBySlug } from '@/content/grammar';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { GrammarUnitPlayer } from '@/components/grammar/GrammarUnitPlayer';

export function generateStaticParams(): Array<{ slug: string }> {
  return GRAMMAR_UNITS.map((unit) => ({ slug: unit.slug }));
}

export default async function GrammarUnitPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const unit = getGrammarUnitBySlug(slug);

  if (!unit) {
    notFound();
  }

  return (
    <SkillWorkspaceShell
      activeSkill="grammar"
      badgeText={`SKILL: GRAMMAR · ${unit.level} · UNIT ${unit.order} OF 40`}
      title={`${unit.emoji} ${unit.titleEn}`}
      subtitle={unit.titleTr}
      tintClass="bg-tint-grammar"
    >
      <div>
        <Link
          href="/learn/grammar"
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-4 font-label text-label-sm text-light-on-surface transition-colors hover:border-light-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Grammar Map</span>
        </Link>
      </div>

      <GrammarUnitPlayer unit={unit} />
    </SkillWorkspaceShell>
  );
}
