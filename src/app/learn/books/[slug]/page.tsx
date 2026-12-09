import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import {
  STORYBOOKS,
  getNextStorybook,
  getStorybookBySlug,
} from '@/content/storybooks';
import { SkillWorkspaceShell } from '@/components/student/SkillWorkspaceShell';
import { StorybookReader } from '@/components/books/StorybookReader';

export function generateStaticParams(): Array<{ slug: string }> {
  return STORYBOOKS.map((book) => ({ slug: book.slug }));
}

export default async function StorybookPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const book = getStorybookBySlug(slug);

  if (!book) {
    notFound();
  }

  const nextBook = getNextStorybook(book.slug);

  return (
    <SkillWorkspaceShell
      activeSkill="books"
      badgeText={`RESOURCE BANK · BOOK ${String(book.order).padStart(2, '0')} · ${book.level}`}
      title={`${book.coverEmoji} ${book.titleEn}`}
      subtitle={book.titleTr}
      tintClass="bg-tint-reading"
    >
      <div>
        <Link
          href="/learn/books"
          className="inline-flex min-h-10 items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface px-4 font-label text-label-sm text-light-on-surface transition-colors hover:border-light-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Resource Bank (15 Books)</span>
        </Link>
      </div>

      <StorybookReader book={book} nextBook={nextBook} />
    </SkillWorkspaceShell>
  );
}
