import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SPEAKING_LADDERS } from '@/content/speaking';
import { resolveCourseTopic } from '@/content/courses/registry';
import { getCourseForPage } from '@/lib/learner-course';
import { courseHref } from '@/lib/course-navigation';
import { CourseProvider } from '@/components/courses/CourseContext';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { SpeakingLadderPlayer } from '@/components/speaking/SpeakingLadderPlayer';

export interface SpeakingLadderPageProps {
  params: Promise<{ ladderId: string }>;
  searchParams?: Promise<{ courseId?: string }>;
}

export function generateStaticParams() {
  return SPEAKING_LADDERS.map((ladder) => ({ ladderId: ladder.slug }));
}

export default async function SpeakingLadderPage({
  params,
  searchParams,
}: SpeakingLadderPageProps) {
  const { ladderId } = await params;
  const { course, isDemo, studentId } = await getCourseForPage((await searchParams)?.courseId);
  const courseId = course.manifest.id;
  const ladders = course.topics.speaking.filter(item => resolveCourseTopic(courseId, 'speaking', item.id));
  const ladder = ladders.find(item => item.slug === ladderId || item.id === ladderId);

  if (!ladder) {
    notFound();
  }

  const index = ladders.findIndex((item) => item.id === ladder.id);
  const prevLadder = index > 0 ? ladders[index - 1] : null;
  const nextLadder =
    index >= 0 && index + 1 < ladders.length
      ? ladders[index + 1]
      : null;

  return (
    <CourseProvider courseId={courseId} isDemo={isDemo} studentId={studentId}>
    <SkillWorkspaceShell
      activeSkill="speaking"
      badgeText={`SKILL: SPEAKING · LADDER #${ladder.order}`}
      title={`${ladder.emoji} ${ladder.titleEn}`}
      subtitle={ladder.titleTr}
      tintClass="bg-tint-speaking"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href={courseHref('/learn/speaking', courseId)}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-4 font-label text-label-sm text-light-on-surface transition-colors hover:border-light-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>All Speaking Ladders</span>
        </Link>

        <div className="flex items-center gap-2">
          {prevLadder ? (
            <Link
              href={courseHref(`/learn/speaking/${prevLadder.slug}`, courseId)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface px-3.5 font-label text-label-sm text-light-on-surface transition-colors hover:border-light-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{prevLadder.emoji} Prev</span>
            </Link>
          ) : null}
          {nextLadder ? (
            <Link
              href={courseHref(`/learn/speaking/${nextLadder.slug}`, courseId)}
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
    </CourseProvider>
  );
}
