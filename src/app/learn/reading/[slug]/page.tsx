import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { READING_PASSAGES } from '@/content/reading';
import { resolveCourseTopic } from '@/content/courses/registry';
import { getCourseForPage } from '@/lib/learner-course';
import { courseHref } from '@/lib/course-navigation';
import { CourseProvider } from '@/components/courses/CourseContext';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { ReadingPlayer } from '@/components/reading/ReadingPlayer';

export function generateStaticParams(): Array<{ slug: string }> {
  return READING_PASSAGES.map((passage) => ({ slug: passage.slug }));
}

export default async function ReadingPassagePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ courseId?: string }>;
}) {
  const { slug } = await params;
  const { course, isDemo, studentId } = await getCourseForPage((await searchParams)?.courseId);
  const courseId = course.manifest.id;
  const passage = course.topics.reading.find(item => item.slug === slug && resolveCourseTopic(courseId, 'reading', item.id));

  if (!passage) {
    notFound();
  }

  return (
    <CourseProvider courseId={courseId} isDemo={isDemo} studentId={studentId}>
    <SkillWorkspaceShell
      activeSkill="reading"
      badgeText={`SKILL: READING · ${passage.level} · STORY`}
      title={`${passage.emoji} ${passage.titleEn}`}
      subtitle={passage.titleTr}
      tintClass="bg-tint-reading"
    >
      <div>
        <Link
          href={courseHref('/learn/reading', courseId)}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-4 font-label text-label-sm text-light-on-surface transition-colors hover:border-light-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Story Library</span>
        </Link>
      </div>

      <ReadingPlayer passage={passage} />
    </SkillWorkspaceShell>
    </CourseProvider>
  );
}
