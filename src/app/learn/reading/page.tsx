import { resolveCourseTopic } from '@/content/courses/registry';
import { getCourseForPage } from '@/lib/learner-course';
import { CourseProvider } from '@/components/courses/CourseContext';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { ReadingLibraryBrowser } from '@/components/reading/ReadingLibraryBrowser';

export default async function ReadingLibraryPage({ searchParams }: { searchParams?: Promise<{ courseId?: string }> }) {
  const { course, isDemo, studentId } = await getCourseForPage((await searchParams)?.courseId);
  const courseId = course.manifest.id;
  const passages = course.topics.reading.filter(item => resolveCourseTopic(courseId, 'reading', item.id));
  return (
    <CourseProvider courseId={courseId} isDemo={isDemo} studentId={studentId}>
    <SkillWorkspaceShell
      activeSkill="reading"
      badgeText={`SKILL: READING · ${passages.length} STORIES · READ-ALOUD AUDIO`}
      title="Story Library"
      subtitle="Read and listen sentence-by-sentence, tap highlighted words for instant Turkish help, and solve story quizzes."
      tintClass="bg-tint-reading"
    >
      <ReadingLibraryBrowser passages={passages} />
    </SkillWorkspaceShell>
    </CourseProvider>
  );
}
