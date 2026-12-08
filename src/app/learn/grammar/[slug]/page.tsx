import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { GRAMMAR_UNITS, getGrammarUnitBySlug } from '@/content/grammar';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { GrammarUnitPlayer } from '@/components/grammar/GrammarUnitPlayer';

export function generateStaticParams(): Array<{ slug: string }> {
  return GRAMMAR_UNITS.map((unit) => ({ slug: unit.slug }));
}

export default async function GrammarUnitPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const unit = getGrammarUnitBySlug(slug);

  if (!unit) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffaf5] via-[#faf5ff] to-[#fffbeb]">
      <StudentTopBar isDemo={true} stars={0} streakDays={0} />

      <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-4">
          <Link
            href="/learn/grammar"
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-purple-200 bg-white px-4 text-sm font-extrabold text-purple-950 transition hover:bg-purple-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Grammar Map</span>
          </Link>
        </div>

        <GrammarUnitPlayer unit={unit} />
      </main>
    </div>
  );
}
