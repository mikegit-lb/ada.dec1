import { resolveCourseTopic } from '@/content/courses/registry';
import { getCourseForPage } from '@/lib/learner-course';
import { CourseProvider } from '@/components/courses/CourseContext';
import VocabGardenClient from './VocabGardenClient';

export default async function VocabGardenPage({ searchParams }: { searchParams?: Promise<{ courseId?: string }> }) {
  const { course, isDemo, studentId } = await getCourseForPage((await searchParams)?.courseId);
  const courseId = course.manifest.id;
  const sets = course.topics.vocab.filter(set => resolveCourseTopic(courseId, 'vocab', set.id));
  const ids = new Set(sets.map(set => set.id));
  const words = course.vocabularyWords.filter(word => ids.has(word.setId));
  return <CourseProvider courseId={courseId} isDemo={isDemo} studentId={studentId}><VocabGardenClient sets={sets} words={words} /></CourseProvider>;
}
