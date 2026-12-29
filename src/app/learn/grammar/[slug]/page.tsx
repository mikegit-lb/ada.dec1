import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { GRAMMAR_UNITS } from '@/content/grammar';
import { resolveCourseTopic } from '@/content/courses/registry';
import { getCourseForPage } from '@/lib/learner-course';
import { courseHref } from '@/lib/course-navigation';
import { CourseProvider } from '@/components/courses/CourseContext';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { GrammarUnitPlayer } from '@/components/grammar/GrammarUnitPlayer';

export function generateStaticParams(): Array<{ slug: string }> {
  return GRAMMAR_UNITS.map((unit) => ({ slug: unit.slug }));
}

export default async function GrammarUnitPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ courseId?: string }>;
}) {
  const { slug } = await params;
  const { course, isDemo, studentId } = await getCourseForPage((await searchParams)?.courseId);
  const courseId = course.manifest.id;
  const unit = course.topics.grammar.find(item => item.slug === slug && resolveCourseTopic(courseId, 'grammar', item.id));

  if (!unit) {
    notFound();
  }

  return (
    <CourseProvider courseId={courseId} isDemo={isDemo} studentId={studentId}>
    <SkillWorkspaceShell
      activeSkill="grammar"
      badgeText={`SKILL: GRAMMAR · ${unit.level} · UNIT ${unit.order}`}
      title={`${unit.emoji} ${unit.titleEn}`}
      subtitle={unit.titleTr}
      tintClass="bg-tint-grammar"
    >
      <div>
        <Link
          href={courseHref('/learn/grammar', courseId)}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-4 font-label text-label-sm text-light-on-surface transition-colors hover:border-light-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Grammar Map</span>
        </Link>
      </div>

      <GrammarUnitPlayer unit={unit} />
    </SkillWorkspaceShell>
    </CourseProvider>
  );
}
