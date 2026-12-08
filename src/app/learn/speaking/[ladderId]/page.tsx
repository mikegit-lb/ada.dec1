import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  SPEAKING_LADDERS,
  getSpeakingLadderById,
  getSpeakingLadderBySlug,
} from '@/content/speaking';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { SpeakingLadderPlayer } from '@/components/speaking/SpeakingLadderPlayer';

export interface SpeakingLadderPageProps {
  params: Promise<{ ladderId: string }>;
}

export function generateStaticParams() {
  return SPEAKING_LADDERS.map((ladder) => ({ ladderId: ladder.slug }));
}

export default async function SpeakingLadderPage({ params }: SpeakingLadderPageProps) {
  const { ladderId } = await params;
  const ladder = getSpeakingLadderBySlug(ladderId) ?? getSpeakingLadderById(ladderId);

  if (!ladder) {
    notFound();
  }

  const index = SPEAKING_LADDERS.findIndex((item) => item.id === ladder.id);
  const prevLadder = index > 0 ? SPEAKING_LADDERS[index - 1] : null;
  const nextLadder =
    index >= 0 && index + 1 < SPEAKING_LADDERS.length ? SPEAKING_LADDERS[index + 1] : null;

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffaf5] via-[#fdf4ff] to-[#fffbeb]">
      <StudentTopBar isDemo={true} />

      <main className="mx-auto max-w-4xl px-4 py-6 sm:py-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/learn/speaking"
            className="inline-flex min-h-11 items-center gap-2 rounded-2xl border-2 border-purple-200 bg-white px-4 py-2 text-sm font-extrabold text-purple-900 transition hover:bg-purple-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>All 20 Speaking Ladders</span>
          </Link>

          <div className="flex items-center gap-2">
            {prevLadder ? (
              <Link
                href={`/learn/speaking/${prevLadder.slug}`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl border-2 border-purple-200 bg-white px-3.5 py-2 text-xs font-extrabold text-purple-900 transition hover:bg-purple-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{prevLadder.emoji} Prev</span>
              </Link>
            ) : null}
            {nextLadder ? (
              <Link
                href={`/learn/speaking/${nextLadder.slug}`}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-2xl border-2 border-purple-200 bg-white px-3.5 py-2 text-xs font-extrabold text-purple-900 transition hover:bg-purple-50"
              >
                <span>Next {nextLadder.emoji}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </div>

        <SpeakingLadderPlayer ladder={ladder} />
      </main>
    </div>
  );
}
