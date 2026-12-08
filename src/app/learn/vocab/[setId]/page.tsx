import { notFound } from 'next/navigation';
import {
  VOCAB_SETS,
  VOCAB_WORDS,
  getWordsBySetId,
} from '@/content/vocabulary';
import { VocabSetClient } from './VocabSetClient';

export function generateStaticParams(): Array<{ setId: string }> {
  return [
    ...VOCAB_SETS.map((set) => ({ setId: set.id })),
    { setId: 'due' },
  ];
}

export default async function VocabSetPage({
  params,
}: {
  params: Promise<{ setId: string }>;
}) {
  const { setId } = await params;

  if (setId === 'due') {
    return (
      <VocabSetClient
        setId="due"
        setOrder={0}
        titleEn="Due Words Review"
        titleTr="Tekrar Zamanı Gelen Kelimeler"
        emoji="🌱"
        descriptionTr="500 kelimelik bahçenden tekrar zamanı gelen kelimeleri pekiştir!"
        poolWords={VOCAB_WORDS}
        isDueMode={true}
      />
    );
  }

  const vocabSet = VOCAB_SETS.find((set) => set.id === setId);
  if (!vocabSet) {
    notFound();
  }

  const setWords = getWordsBySetId(vocabSet.id);

  return (
    <VocabSetClient
      setId={vocabSet.id}
      setOrder={vocabSet.order}
      titleEn={vocabSet.titleEn}
      titleTr={vocabSet.titleTr}
      emoji={vocabSet.emoji}
      descriptionTr={vocabSet.descriptionTr}
      poolWords={setWords}
      isDueMode={false}
    />
  );
}
