'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Gamepad2, RotateCcw, Star } from 'lucide-react';
import {
  TopicMiniGame,
  type TopicMiniGameItem,
  type TopicMiniGameMode,
  type TopicMiniGameResult,
} from '@/components/games/TopicMiniGame';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

interface ArcadeGameCard {
  mode: TopicMiniGameMode;
  titleEn: string;
  titleTr: string;
  subtitleEn: string;
  subtitleTr: string;
  emoji: string;
  accent: string;
  items: readonly TopicMiniGameItem[];
}

const ARCADE_GAMES: readonly ArcadeGameCard[] = [
  {
    mode: 'scramble',
    titleEn: 'Word Scramble',
    titleTr: 'Kelime Karıştırma',
    subtitleEn: 'Unscramble fun everyday English words!',
    subtitleTr: 'Karışık harfleri doğru sıraya diz!',
    emoji: '🔤',
    accent: 'from-pink-100 to-rose-100 border-pink-300',
    items: [
      { id: 'scr-1', prompt: 'A cute pet that purrs 🐱', answer: 'kitten', turkish: 'yavru kedi', emoji: '🐱' },
      { id: 'scr-2', prompt: 'Colorful arc in the sky after rain 🌈', answer: 'rainbow', turkish: 'gökkuşağı', emoji: '🌈' },
      { id: 'scr-3', prompt: 'You wear it on your back for school 🎒', answer: 'backpack', turkish: 'sırt çantası', emoji: '🎒' },
      { id: 'scr-4', prompt: 'A sweet red summer fruit 🍓', answer: 'berry', turkish: 'böğürtlen / dut', emoji: '🍓' },
      { id: 'scr-5', prompt: 'You use it to look at the stars 🔭', answer: 'planet', turkish: 'gezegen', emoji: '🪐' },
    ],
  },
  {
    mode: 'sprint',
    titleEn: 'Sentence Sprint',
    titleTr: 'Cümle Yarışı',
    subtitleEn: 'Pick the right grammar match super fast!',
    subtitleTr: 'Doğru dilbilgisi cevabını hızlıca seç!',
    emoji: '⚡',
    accent: 'from-amber-100 to-yellow-100 border-amber-300',
    items: [
      {
        id: 'spr-1',
        prompt: 'Luna ___ a clever cat.',
        answer: 'is',
        distractors: ['am', 'are', 'be'],
        turkish: 'Luna akıllı bir kedidir.',
      },
      {
        id: 'spr-2',
        prompt: 'My birthday is ___ Saturday.',
        answer: 'on',
        distractors: ['in', 'at', 'to'],
        turkish: 'Günlerle "on" kullanılır!',
      },
      {
        id: 'spr-3',
        prompt: 'She ___ to school every morning.',
        answer: 'walks',
        distractors: ['walk', 'walking', 'is walk'],
        turkish: 'She ile -s eki gelir!',
      },
      {
        id: 'spr-4',
        prompt: 'There ___ three butterflies in the garden.',
        answer: 'are',
        distractors: ['is', 'have', 'am'],
        turkish: 'Çoğul isimlerle "There are".',
      },
      {
        id: 'spr-5',
        prompt: 'I would like ___ an astronaut!',
        answer: 'to be',
        distractors: ['being', 'be', 'am'],
        turkish: 'would like + to + fiil!',
      },
    ],
  },
  {
    mode: 'memory',
    titleEn: 'Memory Match',
    titleTr: 'Hafıza Eşleştirme',
    subtitleEn: 'Flip cards to pair English words & meanings!',
    subtitleTr: 'Kartları çevir, İngilizce ve Türkçe eşleri bul!',
    emoji: '🃏',
    accent: 'from-violet-100 to-purple-100 border-violet-300',
    items: [
      { id: 'mem-1', prompt: 'butterfly 🦋', answer: 'kelebek' },
      { id: 'mem-2', prompt: 'library 📚', answer: 'kütüphane' },
      { id: 'mem-3', prompt: 'umbrella ☂️', answer: 'şemsiye' },
      { id: 'mem-4', prompt: 'friendship 🤝', answer: 'dostluk' },
      { id: 'mem-5', prompt: 'moonlight 🌙', answer: 'ay ışığı' },
      { id: 'mem-6', prompt: 'adventure 🗺️', answer: 'macera' },
    ],
  },
  {
    mode: 'truefalse',
    titleEn: 'True / False Blitz',
    titleTr: 'Doğru / Yanlış Turu',
    subtitleEn: 'Spot tricky English grammar traps!',
    subtitleTr: 'Türkçe-İngilizce tuzaklarını yakala!',
    emoji: '✅',
    accent: 'from-emerald-100 to-teal-100 border-emerald-300',
    items: [
      { id: 'tf-1', prompt: 'We say "on Monday" (not "in Monday").', answer: 'True', turkish: 'Günlerle "on" kullanılır.' },
      { id: 'tf-2', prompt: '"She doesn\'t likes apples" is correct.', answer: 'False', turkish: "doesn't sonrası fiil yalın (like) olur!" },
      { id: 'tf-3', prompt: 'The plural of "child" is "children".', answer: 'True', turkish: 'child → children (düzensiz).' },
      { id: 'tf-4', prompt: '"I have many homeworks" is correct.', answer: 'False', turkish: 'homework sayılamaz, -s almaz!' },
      { id: 'tf-5', prompt: '"Luna walks gently" uses an adverb correctly.', answer: 'True', turkish: 'gently fiili niteleyen bir zarftır.' },
    ],
  },
  {
    mode: 'balloon',
    titleEn: 'Balloon Pop Sort',
    titleTr: 'Balon Patlatma',
    subtitleEn: 'Pop the balloon with the right answer!',
    subtitleTr: 'Doğru cevabı taşıyan balonu patlat!',
    emoji: '🎈',
    accent: 'from-sky-100 to-cyan-100 border-sky-300',
    items: [
      {
        id: 'bal-1',
        prompt: 'I ate ___ orange for a snack.',
        answer: 'an',
        distractors: ['a', 'the', 'two'],
        turkish: 'Ünlü sesle başlayanlarda "an".',
      },
      {
        id: 'bal-2',
        prompt: 'School starts ___ 8:30.',
        answer: 'at',
        distractors: ['on', 'in', 'under'],
        turkish: 'Saatlerde "at" kullanılır.',
      },
      {
        id: 'bal-3',
        prompt: 'How ___ strawberries are in the basket?',
        answer: 'many',
        distractors: ['much', 'some', 'any'],
        turkish: 'Sayılabilenlerde "How many".',
      },
      {
        id: 'bal-4',
        prompt: 'Yesterday we ___ at the science museum.',
        answer: 'were',
        distractors: ['was', 'are', 'did'],
        turkish: 'We ile geçmişte "were".',
      },
      {
        id: 'bal-5',
        prompt: 'This sketchbook belongs to Ada. It is ___.',
        answer: 'hers',
        distractors: ['her', 'she', 'his'],
        turkish: 'Arkasında isim yoksa "hers"!',
      },
    ],
  },
  {
    mode: 'spelling',
    titleEn: 'Spelling Bee',
    titleTr: 'Heceleme Yarışı',
    subtitleEn: 'Type tricky A1–A2 words letter by letter!',
    subtitleTr: 'A1-A2 kelimelerini doğru harflerle yaz!',
    emoji: '🐝',
    accent: 'from-orange-100 to-amber-100 border-orange-300',
    items: [
      { id: 'spl-1', prompt: 'Type the English word for "arkadaş"', answer: 'friend', turkish: 'arkadaş', emoji: '🤝' },
      { id: 'spl-2', prompt: 'Type the English word for "çünkü"', answer: 'because', turkish: 'çünkü', emoji: '🔗' },
      { id: 'spl-3', prompt: 'Type the English word for "kütüphane"', answer: 'library', turkish: 'kütüphane', emoji: '📚' },
      { id: 'spl-4', prompt: 'Type the English word for "yarın"', answer: 'tomorrow', turkish: 'yarın', emoji: '🌅' },
      { id: 'spl-5', prompt: 'Type the English word for "kelebek"', answer: 'butterfly', turkish: 'kelebek', emoji: '🦋' },
    ],
  },
];

export default function GameArcadePage() {
  const { turkishHelp } = useStudentPreferences();
  const [selectedMode, setSelectedMode] = useState<TopicMiniGameMode | null>(null);
  const [roundKey, setRoundKey] = useState(0);
  const [arcadeStars, setArcadeStars] = useState(0);
  const [lastResult, setLastResult] = useState<TopicMiniGameResult | null>(null);

  const activeGame = selectedMode
    ? ARCADE_GAMES.find((g) => g.mode === selectedMode) ?? null
    : null;

  const handleFinish = (result: TopicMiniGameResult) => {
    setLastResult(result);
    setArcadeStars((prev) => prev + result.starsEarned);
  };

  return (
    <div className="min-h-screen">
      <StudentTopBar isDemo={true} stars={arcadeStars} streakDays={0} />

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/"
              className="inline-flex min-h-10 items-center rounded-full border border-light-outline-variant bg-light-surface px-3.5 font-label text-label-sm text-light-on-surface hover:border-light-primary"
            >
              ← Back to Home
            </Link>
            <h1 className="mt-2 font-headline text-headline-md text-light-on-surface sm:text-headline-lg">
              🎮 Luna&apos;s Game Arcade
            </h1>
            <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
              Pick any of the 6 mini-games to boost your English skills and win bonus stars!
            </p>
            {turkishHelp ? (
              <p className="text-sm font-semibold text-rose-700">
                6 eğlenceli mini oyundan istediğini seç, oynayarak İngilizceni güçlendir!
              </p>
            ) : null}
          </div>

          {arcadeStars > 0 ? (
            <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-amber-100 px-4 py-2 text-sm font-black text-amber-950">
              <Star className="h-4 w-4 fill-amber-400 text-amber-600" aria-hidden="true" />
              <span>Arcade Stars: +{arcadeStars}</span>
            </div>
          ) : null}
        </div>

        {activeGame ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedMode(null);
                  setLastResult(null);
                }}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 border-purple-200 bg-white px-4 py-2 text-sm font-extrabold text-purple-900 hover:bg-purple-50"
              >
                ← All 6 Arcade Games
              </button>

              <button
                type="button"
                onClick={() => {
                  setRoundKey((k) => k + 1);
                  setLastResult(null);
                }}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border-2 border-violet-300 bg-violet-100 px-4 py-2 text-sm font-extrabold text-violet-950 hover:bg-violet-200"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Play Again</span>
              </button>
            </div>

            <TopicMiniGame
              key={`${activeGame.mode}-${roundKey}`}
              mode={activeGame.mode}
              title={`${activeGame.emoji} ${activeGame.titleEn}`}
              items={activeGame.items}
              onFinish={handleFinish}
            />

            {lastResult ? (
              <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4 text-center text-sm font-extrabold text-emerald-950">
                Awesome round! Score: {lastResult.score} / {lastResult.total} (+{lastResult.starsEarned} ⭐)
              </div>
            ) : null}
          </section>
        ) : (
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ARCADE_GAMES.map((game) => (
              <button
                key={game.mode}
                type="button"
                onClick={() => {
                  setSelectedMode(game.mode);
                  setRoundKey((k) => k + 1);
                  setLastResult(null);
                }}
                className={`group flex min-h-48 cursor-pointer flex-col justify-between rounded-3xl border-2 bg-gradient-to-br ${game.accent} p-5 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-4xl" aria-hidden="true">
                      {game.emoji}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-xs font-extrabold text-purple-900">
                      <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{game.items.length} rounds</span>
                    </span>
                  </div>
                  <h2 className="mt-3 text-xl font-black text-purple-950">
                    {game.titleEn}
                  </h2>
                  {turkishHelp ? (
                    <p className="text-sm font-bold text-rose-700">{game.titleTr}</p>
                  ) : null}
                  <p className="mt-2 text-sm font-semibold text-purple-900/80">
                    {game.subtitleEn}
                  </p>
                  {turkishHelp ? (
                    <p className="mt-0.5 text-xs font-semibold text-purple-800/80">
                      {game.subtitleTr}
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 inline-flex items-center gap-1 text-sm font-black text-purple-950 group-hover:underline">
                  <span>Play Now →</span>
                </div>
              </button>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
