import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { STORYBOOKS } from '@/content/storybooks';
import { resolveCourseTopic } from '@/content/courses/registry';
import { getCourseForPage } from '@/lib/learner-course';
import { courseHref } from '@/lib/course-navigation';
import { CourseProvider } from '@/components/courses/CourseContext';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { StorybookReader } from '@/components/books/StorybookReader';

export function generateStaticParams(): Array<{ slug: string }> {
  return STORYBOOKS.map((book) => ({ slug: book.slug }));
}

export default async function StorybookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ courseId?: string }>;
}) {
  const { slug } = await params;
  const { course, isDemo, studentId } = await getCourseForPage((await searchParams)?.courseId);
  const courseId = course.manifest.id;
  const books = course.topics.books.filter(item => resolveCourseTopic(courseId, 'books', item.id));
  const book = books.find(item => item.slug === slug);

  if (!book) {
    notFound();
  }

  const nextBook = books[(books.findIndex(item => item.id === book.id) + 1) % books.length];

  return (
    <CourseProvider courseId={courseId} isDemo={isDemo} studentId={studentId}>
    <SkillWorkspaceShell
      activeSkill="books"
      badgeText={`RESOURCE BANK · BOOK ${String(book.order).padStart(2, '0')} · ${book.level}`}
      title={`${book.coverEmoji} ${book.titleEn}`}
      subtitle={book.titleTr}
      tintClass="bg-tint-reading"
    >
      <div>
        <Link
          href={courseHref('/learn/books', courseId)}
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-4 font-label text-label-sm text-light-on-surface transition-colors hover:border-light-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Resource Bank (15 Books)</span>
        </Link>
      </div>

      <StorybookReader book={book} nextBook={nextBook} />
    </SkillWorkspaceShell>
    </CourseProvider>
  );
}
