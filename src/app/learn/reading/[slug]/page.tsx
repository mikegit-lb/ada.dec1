import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { READING_PASSAGES, getReadingPassageBySlug } from '@/content/reading';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { ReadingPlayer } from '@/components/reading/ReadingPlayer';

export function generateStaticParams(): Array<{ slug: string }> {
  return READING_PASSAGES.map((passage) => ({ slug: passage.slug }));
}

export default async function ReadingPassagePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const passage = getReadingPassageBySlug(slug);

  if (!passage) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffaf5] via-[#f0f9ff] to-[#fdf4ff]">
      <StudentTopBar isDemo={true} stars={0} streakDays={0} />

      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-4">
          <Link
            href="/learn/reading"
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-purple-200 bg-white px-4 text-sm font-extrabold text-purple-950 transition hover:bg-purple-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Story Library</span>
          </Link>
        </div>

        <ReadingPlayer passage={passage} />
      </main>
    </div>
  );
}
