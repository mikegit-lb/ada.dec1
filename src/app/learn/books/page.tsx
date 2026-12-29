import { resolveCourseTopic } from '@/content/courses/registry';
import { getCourseForPage } from '@/lib/learner-course';
import { CourseProvider } from '@/components/courses/CourseContext';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { ResourceBankBrowser } from '@/components/books/ResourceBankBrowser';

export default async function ResourceBankPage({ searchParams }: { searchParams?: Promise<{ courseId?: string }> }) {
  const { course, isDemo, studentId } = await getCourseForPage((await searchParams)?.courseId);
  const courseId = course.manifest.id;
  const books = course.topics.books.filter(book => resolveCourseTopic(courseId, 'books', book.id));
  return (
    <CourseProvider courseId={courseId} isDemo={isDemo} studentId={studentId}>
    <SkillWorkspaceShell
      activeSkill="books"
      badgeText={`RESOURCE BANK · ${books.length} STORYBOOKS · READ-ALOUD AUDIO`}
      title="Storybook Resource Bank"
      subtitle="Explore illustrated storybooks with read-aloud audio and tap-to-translate Turkish words."
      tintClass="bg-tint-reading"
    >
      <ResourceBankBrowser books={books} />
    </SkillWorkspaceShell>
    </CourseProvider>
  );
}
