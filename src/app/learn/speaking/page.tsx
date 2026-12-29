import { resolveCourseTopic } from '@/content/courses/registry';
import { getCourseForPage } from '@/lib/learner-course';
import { CourseProvider } from '@/components/courses/CourseContext';
import SpeakingStudioClient from './SpeakingStudioClient';

export default async function SpeakingStudioPage({ searchParams }: { searchParams?: Promise<{ courseId?: string }> }) {
  const { course, isDemo, studentId } = await getCourseForPage((await searchParams)?.courseId);
  const courseId = course.manifest.id;
  const ladders = course.topics.speaking.filter(item => resolveCourseTopic(courseId, 'speaking', item.id));
  return <CourseProvider courseId={courseId} isDemo={isDemo} studentId={studentId}><SpeakingStudioClient ladders={ladders} /></CourseProvider>;
}
