import { notFound } from 'next/navigation';
import { VOCAB_SETS } from '@/content/vocabulary';
import { resolveCourseTopic } from '@/content/courses/registry';
import { getCourseForPage } from '@/lib/learner-course';
import { CourseProvider } from '@/components/courses/CourseContext';
import { VocabSetClient } from './VocabSetClient';

export function generateStaticParams(): Array<{ setId: string }> {
  return [
    ...VOCAB_SETS.map((set) => ({ setId: set.id })),
    { setId: 'due' },
  ];
}

export default async function VocabSetPage({
  params,
  searchParams,
}: {
  params: Promise<{ setId: string }>;
  searchParams?: Promise<{ courseId?: string }>;
}) {
  const { setId } = await params;
  const { course, isDemo, studentId } = await getCourseForPage((await searchParams)?.courseId);
  const courseId = course.manifest.id;
  const sets = course.topics.vocab.filter(set => resolveCourseTopic(courseId, 'vocab', set.id));
  const ids = new Set(sets.map(set => set.id));

  if (setId === 'due') {
    return (
      <CourseProvider courseId={courseId} isDemo={isDemo} studentId={studentId}><VocabSetClient
        setId="due"
        setOrder={0}
        titleEn="Due Words Review"
        titleTr="Tekrar Zamanı Gelen Kelimeler"
        emoji="🌱"
        descriptionTr="500 kelimelik bahçenden tekrar zamanı gelen kelimeleri pekiştir!"
        poolWords={course.vocabularyWords.filter(word => ids.has(word.setId))}
        isDueMode={true}
      /></CourseProvider>
    );
  }

  const vocabSet = sets.find((set) => set.id === setId);
  if (!vocabSet) {
    notFound();
  }

  const setWords = course.vocabularyWords.filter(word => word.setId === vocabSet.id);

  return (
    <CourseProvider courseId={courseId} isDemo={isDemo} studentId={studentId}><VocabSetClient
      setId={vocabSet.id}
      setOrder={vocabSet.order}
      titleEn={vocabSet.titleEn}
      titleTr={vocabSet.titleTr}
      emoji={vocabSet.emoji}
      descriptionTr={vocabSet.descriptionTr}
      poolWords={setWords}
      isDueMode={false}
    /></CourseProvider>
  );
}
