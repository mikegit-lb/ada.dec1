'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Lock, Sparkles, Trophy } from 'lucide-react';
import { EXPLORER_RANKS, STICKER_CATALOG } from '@/content/gamification/catalog';
import type { StickerCategory } from '@/content/types';
import { getExplorerRankProgress } from '@/lib/gamification';
import { LunaMascot } from '@/components/luna/LunaMascot';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { SyncStatusPill } from '@/components/student/SyncStatusPill';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

interface StickerProgressResponse {
  studentName?: string;
  starsBalance?: number;
  xp?: number;
  streakDays?: number;
  streakFreezeAvailable?: boolean;
  unlockedStickerIds?: string[];
}

const CATEGORIES: ReadonlyArray<{ id: 'all' | StickerCategory; labelEn: string; labelTr: string; emoji: string }> = [
  { id: 'all', labelEn: 'All Stickers', labelTr: 'Tümü', emoji: '✨' },
  { id: 'grammar', labelEn: 'Grammar', labelTr: 'Dilbilgisi', emoji: '📘' },
  { id: 'vocabulary', labelEn: '500 Words', labelTr: '500 Kelime', emoji: '🌱' },
  { id: 'reading', labelEn: 'Reading', labelTr: 'Okuma', emoji: '📖' },
  { id: 'speaking', labelEn: 'Speaking', labelTr: 'Konuşma', emoji: '🎤' },
  { id: 'streak', labelEn: 'Streaks', labelTr: 'Seri', emoji: '🔥' },
  { id: 'milestone', labelEn: 'Milestones', labelTr: 'Başarılar', emoji: '🏆' },
  { id: 'special', labelEn: 'Special', labelTr: 'Özel', emoji: '🌟' },
];

export default function StickerAlbumPage() {
  const { turkishHelp } = useStudentPreferences();
  const [isDemo, setIsDemo] = useState(true);
  const [studentName, setStudentName] = useState<string | undefined>(undefined);
  const [stars, setStars] = useState(0);
  const [xp, setXp] = useState(120);
  const [streakDays, setStreakDays] = useState(0);
  const [streakFreezeAvailable, setStreakFreezeAvailable] = useState(true);
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(() => new Set());
  const [category, setCategory] = useState<'all' | StickerCategory>('all');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/student/progress')
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as StickerProgressResponse;
      })
      .then((data) => {
        if (cancelled || !data) return;
        setIsDemo(false);
        setStudentName(data.studentName);
        if (typeof data.starsBalance === 'number') setStars(data.starsBalance);
        if (typeof data.xp === 'number') setXp(data.xp);
        if (typeof data.streakDays === 'number') setStreakDays(data.streakDays);
        if (typeof data.streakFreezeAvailable === 'boolean') {
          setStreakFreezeAvailable(data.streakFreezeAvailable);
        }
        if (Array.isArray(data.unlockedStickerIds)) {
          setUnlockedIds(new Set(data.unlockedStickerIds));
        }
      })
      .catch(() => {
        // Demo mode fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const rankProgress = useMemo(() => getExplorerRankProgress(xp), [xp]);

  const filteredStickers = useMemo(() => {
    if (category === 'all') return STICKER_CATALOG;
    return STICKER_CATALOG.filter((sticker) => sticker.category === category);
  }, [category]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffaf5] via-[#fdf4ff] to-[#f0f9ff]">
      <StudentTopBar
        studentName={studentName}
        stars={stars}
        streakDays={streakDays}
        streakFreezeAvailable={streakFreezeAvailable}
        isDemo={isDemo}
      />

      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              className="inline-flex min-h-10 items-center text-sm font-extrabold text-purple-700 hover:text-purple-950"
            >
              ← Back to Home
            </Link>
            <h1 className="mt-1 text-3xl font-black text-purple-950 sm:text-4xl">
              ✨ Sticker &amp; Charm Album
            </h1>
            <p className="mt-1 text-base font-semibold text-purple-800">
              Collect all {STICKER_CATALOG.length} shiny stickers by exploring grammar, words, stories, and speaking!
            </p>
            {turkishHelp ? (
              <p className="text-sm font-semibold text-rose-700">
                Her yeni başarıda albümüne parıltılı çıkartmalar eklenir!
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SyncStatusPill />
            <Link
              href="/learn/certificates"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-2 border-amber-300 bg-amber-100 px-4 py-2 text-sm font-extrabold text-amber-950 hover:bg-amber-200"
            >
              <Trophy className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <span>A1 &amp; A2 Certificates</span>
            </Link>
          </div>
        </div>

        {/* Explorer Rank Banner */}
        <section className="mb-7 rounded-3xl border-2 border-violet-200 bg-gradient-to-r from-violet-50 via-white to-pink-50 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <LunaMascot mood="cheering" size={76} />
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1 text-xs font-extrabold text-violet-900">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Explorer Rank · Level {rankProgress.current.level}</span>
                </div>
                <h2 className="mt-1 text-2xl font-black text-purple-950">
                  {rankProgress.current.emoji} {rankProgress.current.titleEn}
                  {turkishHelp ? (
                    <span className="ml-2 text-base font-bold text-rose-700">
                      ({rankProgress.current.titleTr})
                    </span>
                  ) : null}
                </h2>
                <p className="text-sm font-bold text-purple-700">
                  {xp} XP total
                  {rankProgress.next
                    ? ` · ${rankProgress.xpNeededForNext} XP to ${rankProgress.next.emoji} ${rankProgress.next.titleEn}`
                    : ' · Max Explorer Rank Reached! 👑'}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border-2 border-purple-200 bg-white px-4 py-2.5 text-center">
              <p className="text-2xl font-black text-purple-950">
                {unlockedIds.size} / {STICKER_CATALOG.length}
              </p>
              <p className="text-xs font-bold text-purple-700">Stickers Unlocked</p>
            </div>
          </div>

          <div className="mt-4 h-3.5 w-full overflow-hidden rounded-full bg-purple-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-pink-500 to-amber-400 transition-all"
              style={{ width: `${rankProgress.progressPercent}%` }}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {EXPLORER_RANKS.map((rank) => {
              const reached = xp >= rank.minXp;
              return (
                <div
                  key={rank.id}
                  className={`rounded-2xl border px-3 py-2 text-center text-xs ${
                    reached
                      ? 'border-violet-300 bg-violet-100/70 font-extrabold text-violet-950'
                      : 'border-purple-100 bg-white/70 font-semibold text-purple-500'
                  }`}
                >
                  <div className="text-lg" aria-hidden="true">
                    {rank.emoji}
                  </div>
                  <div className="truncate">{rank.titleEn}</div>
                  <div className="text-[11px]">{rank.minXp} XP</div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Category Filters */}
        <div className="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Sticker categories">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={category === cat.id}
              onClick={() => setCategory(cat.id)}
              className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 px-4 py-2 text-sm font-extrabold transition ${
                category === cat.id
                  ? 'border-purple-600 bg-purple-600 text-white shadow-sm'
                  : 'border-purple-200 bg-white text-purple-900 hover:bg-purple-50'
              }`}
            >
              <span aria-hidden="true">{cat.emoji}</span>
              <span>{turkishHelp ? cat.labelTr : cat.labelEn}</span>
            </button>
          ))}
        </div>

        {/* Sticker Grid */}
        <section className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filteredStickers.map((sticker) => {
            const isUnlocked = unlockedIds.has(sticker.id);
            return (
              <article
                key={sticker.id}
                className={`rounded-3xl border-2 p-4 transition ${
                  isUnlocked
                    ? 'border-amber-300 bg-gradient-to-b from-amber-50/70 to-white shadow-sm'
                    : 'border-purple-100 bg-white/80'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-2xl text-3xl ${
                      isUnlocked
                        ? 'bg-amber-100 shadow-xs'
                        : 'bg-purple-50 opacity-50 grayscale'
                    }`}
                    aria-hidden="true"
                  >
                    {sticker.emoji}
                  </div>
                  {isUnlocked ? (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-900">
                      Unlocked ✓
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-1 text-xs font-bold text-purple-700">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>Locked</span>
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-base font-black text-purple-950">
                  {sticker.nameEn}
                </h3>
                {turkishHelp ? (
                  <p className="text-xs font-bold text-rose-700">{sticker.nameTr}</p>
                ) : null}

                {sticker.descriptionEn ? (
                  <p className="mt-2 text-xs font-semibold text-purple-700">
                    {sticker.descriptionEn}
                  </p>
                ) : null}
                {turkishHelp && sticker.descriptionTr ? (
                  <p className="mt-1 text-xs font-medium text-purple-600">
                    {sticker.descriptionTr}
                  </p>
                ) : null}
              </article>
            );
          })}
        </section>
      </main>
    </div>
  );
}
