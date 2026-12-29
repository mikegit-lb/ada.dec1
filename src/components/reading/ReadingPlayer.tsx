'use client';

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  BookOpen,
  Crown,
  Pause,
  Play,
  Send,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {
  countPassageWords,
  type McqExercise,
  type ReadingGlossaryEntry,
  type ReadingPassage,
  type ReadingTheme,
} from '@/content/types';
import { stopSpeech } from '@/lib/voice-assist';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';
import { courseStorageKey, useCourse } from '@/components/courses/CourseContext';
import { newLessonEventId, syncLessonAttempts } from '@/lib/lesson-sync';
import type { RecordAttemptsPayload } from '@/lib/progress-service';
import { LunaMascot } from '@/components/luna/LunaMascot';
import {
  ExerciseRunner,
  type ExerciseRunSummary,
} from '@/components/exercises/ExerciseRunner';

export const READING_CROWNS_STORAGE_KEY = 'luna_reading_crowns_v3';

export const READING_THEME_META: Readonly<
  Record<ReadingTheme, { labelEn: string; labelTr: string; emoji: string }>
> = {
  animals_nature: {
    labelEn: 'Animals & Nature',
    labelTr: 'Hayvanlar ve Doğa',
    emoji: '🐾',
  },
  science_space: {
    labelEn: 'Science & Space',
    labelTr: 'Bilim ve Uzay',
    emoji: '🚀',
  },
  culture_world: {
    labelEn: 'Culture & World',
    labelTr: 'Kültür ve Dünya',
    emoji: '🌍',
  },
  mystery_adventure: {
    labelEn: 'Mystery & Adventure',
    labelTr: 'Gizem ve Macera',
    emoji: '🧭',
  },
  creativity_sports: {
    labelEn: 'Creativity & Sports',
    labelTr: 'Yaratıcılık ve Spor',
    emoji: '🎨',
  },
  friendship_life: {
    labelEn: 'Friendship & Life',
    labelTr: 'Arkadaşlık ve Yaşam',
    emoji: '💛',
  },
};

export interface ReadingPlayerProps {
  passage: ReadingPassage;
  onQuizComplete?: (summary: ExerciseRunSummary) => void;
  onReflectionSaved?: (reflection: {
    passageId: string;
    responseText: string;
    mode: 'synced' | 'demo';
  }) => void;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildGlossaryRegex(glossary: readonly ReadingGlossaryEntry[]): RegExp | null {
  if (glossary.length === 0) return null;
  const sorted = [...glossary]
    .map((entry) => entry.word.trim())
    .filter((w) => w.length > 0)
    .sort((a, b) => b.length - a.length);

  if (sorted.length === 0) return null;
  const pattern = sorted
    .map((word) => {
      const escaped = escapeRegExp(word);
      const start = /^[A-Za-z]/.test(word) ? '(?<![A-Za-z])' : '';
      const end = /[A-Za-z]$/.test(word) ? '(?![A-Za-z])' : '';
      return `${start}${escaped}${end}`;
    })
    .join('|');

  return new RegExp(`(${pattern})`, 'gi');
}

function saveEarnedCrownLocally(passageId: string, crowns: number, courseId: string, studentId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const key = courseStorageKey(READING_CROWNS_STORAGE_KEY, courseId, studentId);
    const raw = window.localStorage.getItem(key);
    const parsed: Record<string, number> =
      raw && typeof JSON.parse(raw) === 'object'
        ? (JSON.parse(raw) as Record<string, number>)
        : {};
    const prev = parsed[passageId] ?? 0;
    parsed[passageId] = Math.max(prev, crowns);
    window.localStorage.setItem(key, JSON.stringify(parsed));
  } catch {
    // Ignore localStorage unavailability.
  }
}

export function ReadingPlayer({
  passage,
  onQuizComplete,
  onReflectionSaved,
}: ReadingPlayerProps) {
  const { courseId, isDemo, studentId } = useCourse();
  const { turkishHelp, speak, rate } = useStudentPreferences();

  const [activeSentenceIndex, setActiveSentenceIndex] = useState<number | null>(
    null,
  );
  const [isPlayingStory, setIsPlayingStory] = useState(false);
  const [selectedGlossary, setSelectedGlossary] =
    useState<ReadingGlossaryEntry | null>(null);
  const [quizSummary, setQuizSummary] = useState<ExerciseRunSummary | null>(null);
  const [quizSave, setQuizSave] = useState<'saving' | 'synced' | 'queued' | 'demo' | 'error'>('saving');
  const quizPayload = useRef<RecordAttemptsPayload | null>(null);

  // Reflection state
  const [reflectionText, setReflectionText] = useState('');
  const [reflectionError, setReflectionError] = useState<string | null>(null);
  const [reflectionSaving, setReflectionSaving] = useState(false);
  const [reflectionStatus, setReflectionStatus] = useState<
    { mode: 'synced' | 'demo'; text: string } | null
  >(null);

  const playRunIdRef = useRef(0);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const wordCount = useMemo(
    () => countPassageWords(passage.sentences),
    [passage.sentences],
  );

  const glossaryMap = useMemo(() => {
    const map = new Map<string, ReadingGlossaryEntry>();
    for (const entry of passage.glossary) {
      map.set(entry.word.trim().toLowerCase(), entry);
    }
    return map;
  }, [passage.glossary]);

  const glossaryRegex = useMemo(
    () => buildGlossaryRegex(passage.glossary),
    [passage.glossary],
  );

  const quizItems = useMemo<McqExercise[]>(
    () =>
      passage.questions.map((q) => ({
        id: q.id,
        kind: 'mcq',
        promptEn: q.promptEn,
        promptTr: q.promptTr,
        options: q.options,
        correctIndex: q.correctIndex,
        explanationTr: q.explanationTr,
      })),
    [passage.questions],
  );

  const cancelPlayback = useCallback(() => {
    playRunIdRef.current += 1;
    if (advanceTimerRef.current !== null) {
      clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    stopSpeech();
    setIsPlayingStory(false);
  }, []);

  useEffect(() => {
    return () => {
      playRunIdRef.current += 1;
      if (advanceTimerRef.current !== null) {
        clearTimeout(advanceTimerRef.current);
      }
      stopSpeech();
    };
  }, []);

  const playSentenceStep = useCallback(
    (index: number, runId: number) => {
      if (playRunIdRef.current !== runId) {
        return;
      }
      const sentence = passage.sentences[index];
      if (!sentence) {
        setIsPlayingStory(false);
        return;
      }

      setActiveSentenceIndex(index);
      void speak(sentence).then(() => {
        if (playRunIdRef.current !== runId) {
          return;
        }
        const nextIndex = index + 1;
        if (nextIndex >= passage.sentences.length) {
          advanceTimerRef.current = setTimeout(() => {
            if (playRunIdRef.current === runId) {
              setIsPlayingStory(false);
            }
          }, 1500);
          return;
        }

        const paceMultiplier = 1 / rate;
        const estimatedMs = Math.max(
          1800,
          Math.round(sentence.length * 60 * paceMultiplier),
        );
        advanceTimerRef.current = setTimeout(() => {
          playSentenceStep(nextIndex, runId);
        }, estimatedMs);
      });
    },
    [passage.sentences, rate, speak],
  );

  const handleTogglePlayStory = () => {
    if (isPlayingStory) {
      cancelPlayback();
      return;
    }
    cancelPlayback();
    const runId = playRunIdRef.current + 1;
    playRunIdRef.current = runId;
    setIsPlayingStory(true);
    playSentenceStep(0, runId);
  };

  const handleSentenceTap = (index: number) => {
    cancelPlayback();
    setActiveSentenceIndex(index);
    const sentence = passage.sentences[index];
    if (sentence) {
      void speak(sentence);
    }
  };

  const renderSentenceWithGlossary = (sentence: string): ReactNode => {
    if (!glossaryRegex) {
      return sentence;
    }
    const parts = sentence.split(glossaryRegex);
    return parts.map((segment, segIdx) => {
      const entry = glossaryMap.get(segment.trim().toLowerCase());
      if (!entry) {
        return <span key={segIdx}>{segment}</span>;
      }
      const isSelected =
        selectedGlossary?.word.toLowerCase() === entry.word.toLowerCase();
      return (
        <button
          key={`${segIdx}-${entry.word}`}
          type="button"
          data-glossary-word={entry.word}
          onClick={(event) => {
            event.stopPropagation();
            setSelectedGlossary(entry);
          }}
          className={`mx-0.5 inline cursor-pointer rounded-lg border-b-2 px-1 font-extrabold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-purple-600 ${
            isSelected
              ? 'border-rose-500 bg-rose-100 text-rose-950'
              : 'border-amber-400 bg-amber-100/80 text-purple-950 hover:bg-amber-200'
          }`}
        >
          {segment}
        </button>
      );
    });
  };

  const saveQuiz = async (payload: RecordAttemptsPayload) => {
    setQuizSave('saving');
    setQuizSave(await syncLessonAttempts(payload, isDemo, fetch, studentId));
  };

  const handleQuizComplete = (summary: ExerciseRunSummary) => {
    setQuizSummary(summary);
    saveEarnedCrownLocally(passage.id, summary.crowns, courseId, studentId);
    const payload: RecordAttemptsPayload = {
      courseId,
      events: summary.answers.map(answer => ({
        clientEventId: newLessonEventId(), topicType: 'reading', topicId: passage.id,
        questionId: answer.item.id, promptText: answer.item.promptEn,
        expectedAnswer: answer.result.expectedDisplay, chosenAnswer: answer.result.chosenDisplay,
        wasCorrect: answer.result.correct, answeredAt: new Date().toISOString(),
      })),
      topicCompletion: { topicType: 'reading', topicId: passage.id, score: summary.correctCount, total: summary.totalCount },
    };
    quizPayload.current = payload;
    void saveQuiz(payload);
    onQuizComplete?.(summary);
  };

  const handleReflectionSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = reflectionText.trim();
    if (trimmed.length === 0) {
      setReflectionError('Please write at least one word before saving!');
      return;
    }
    if (trimmed.length > 500) {
      setReflectionError('Please keep your reflection under 500 characters.');
      return;
    }

    setReflectionError(null);
    setReflectionSaving(true);

    try {
      const response = isDemo ? new Response(null, { status: 401 }) : await fetch('/api/student/reading-reflection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(studentId ? { 'X-Luna-Student-Id': studentId } : {}) },
        body: JSON.stringify({
          courseId,
          passageId: passage.id,
          responseText: trimmed,
        }),
      });

      if (response.status === 401) {
        setReflectionStatus({
          mode: 'demo',
          text: 'Saved in Demo Mode! Enter your Student Code to keep your journal.',
        });
        onReflectionSaved?.({
          passageId: passage.id,
          responseText: trimmed,
          mode: 'demo',
        });
        return;
      }

      if (!response.ok) {
        setReflectionError('Could not save right now. Please try again!');
        return;
      }

      setReflectionStatus({
        mode: 'synced',
        text: 'Reflection saved! Wonderful writing, Explorer!',
      });
      onReflectionSaved?.({
        passageId: passage.id,
        responseText: trimmed,
        mode: 'synced',
      });
    } catch {
      setReflectionStatus({
        mode: 'demo',
        text: 'Saved in Demo Mode! We can sync it once your connection is back.',
      });
      onReflectionSaved?.({
        passageId: passage.id,
        responseText: trimmed,
        mode: 'demo',
      });
    } finally {
      setReflectionSaving(false);
    }
  };

  const themeInfo = READING_THEME_META[passage.theme];

  return (
    <div className="space-y-6">
      {/* Story Card */}
      <article className="rounded-3xl border-2 border-sky-200 bg-white p-5 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-sky-100 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-black text-purple-950">
                {passage.level}
              </span>
              <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-extrabold text-sky-950">
                {themeInfo.emoji} {themeInfo.labelEn}
              </span>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-950">
                {wordCount} words
              </span>
            </div>

            <h1 className="mt-3 flex items-center gap-2.5 text-2xl font-black text-purple-950 sm:text-3xl">
              <span aria-hidden="true" className="text-3xl">
                {passage.emoji}
              </span>
              <span>{passage.titleEn}</span>
            </h1>

            {turkishHelp ? (
              <p className="mt-1 text-sm font-bold text-rose-800">
                {passage.titleTr}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleTogglePlayStory}
            className={`inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl px-5 text-sm font-black shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              isPlayingStory
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-sky-600 text-white hover:bg-sky-700'
            }`}
          >
            {isPlayingStory ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>Stop Story</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Listen to Story</span>
              </>
            )}
          </button>
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-xs font-extrabold text-purple-700">
          <BookOpen className="h-4 w-4 text-sky-600" aria-hidden="true" />
          <span>
            Tap any sentence to hear it aloud, or tap a yellow word for Turkish help!
          </span>
        </p>

        {/* Inline Glossary Popover */}
        {selectedGlossary ? (
          <div
            role="dialog"
            aria-label={`Glossary word ${selectedGlossary.word}`}
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 shadow-sm"
          >
            <div>
              <p className="text-xs font-black tracking-wide text-amber-800 uppercase">
                🇹🇷 Word Helper
              </p>
              <p className="mt-0.5 text-lg font-black text-purple-950">
                {selectedGlossary.word}{' '}
                <span className="font-bold text-rose-800">
                  = {selectedGlossary.turkish}
                </span>
              </p>
              {selectedGlossary.exampleTr ? (
                <p className="mt-0.5 text-xs font-bold text-purple-800">
                  {selectedGlossary.exampleTr}
                </p>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void speak(selectedGlossary.word)}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 text-xs font-black text-white hover:bg-sky-700"
              >
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>Hear word</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedGlossary(null)}
                aria-label="Close glossary popover"
                className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-amber-300 bg-white text-amber-950 hover:bg-amber-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        {/* Story Sentences */}
        <div className="mt-5 space-y-2.5 leading-relaxed">
          {passage.sentences.map((sentence, idx) => {
            const isActive = activeSentenceIndex === idx;
            return (
              <div
                key={`${passage.id}-s-${idx}`}
                data-testid={`reading-sentence-${idx}`}
                data-active={isActive ? 'true' : 'false'}
                onClick={() => handleSentenceTap(idx)}
                className={`cursor-pointer rounded-2xl border-2 px-4 py-3 text-lg font-semibold transition ${
                  isActive
                    ? 'border-sky-400 bg-sky-50 text-purple-950 shadow-xs'
                    : 'border-transparent bg-purple-50/35 text-purple-950 hover:border-purple-200 hover:bg-purple-50/70'
                }`}
              >
                <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-black text-sky-700 shadow-2xs">
                  {idx + 1}
                </span>
                {renderSentenceWithGlossary(sentence)}
              </div>
            );
          })}
        </div>

        {/* Quick Glossary Chips */}
        <div className="mt-6 border-t-2 border-sky-100 pt-4">
          <p className="mb-2 text-xs font-black tracking-wide text-purple-700 uppercase">
            Key Words ({passage.glossary.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {passage.glossary.map((entry) => (
              <button
                key={entry.word}
                type="button"
                onClick={() => setSelectedGlossary(entry)}
                className="min-h-10 cursor-pointer rounded-full border-2 border-amber-200 bg-amber-50 px-3.5 text-xs font-extrabold text-purple-950 transition hover:border-amber-400 hover:bg-amber-100"
              >
                {entry.word}
                {turkishHelp ? ` · ${entry.turkish}` : ''}
              </button>
            ))}
          </div>
        </div>
      </article>

      {/* 5-Question Comprehension Quiz */}
      {quizSummary ? (
        <section className="rounded-3xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50 via-amber-50 to-pink-50 p-6 text-center shadow-sm">
          <div className="flex flex-col items-center gap-3">
            <LunaMascot mood="celebrating" size={92} />
            <h2 className="flex items-center gap-2 text-2xl font-black text-purple-950">
              <Crown className="h-6 w-6 fill-amber-400 text-amber-600" aria-hidden="true" />
              <span>Story Quiz Complete!</span>
            </h2>
            <p className="text-base font-extrabold text-purple-900">
              {quizSummary.correctCount} / {quizSummary.totalCount} right ·{' '}
              {quizSummary.crowns} {quizSummary.crowns === 1 ? 'Crown' : 'Crowns'} 👑 · +
              {quizSummary.stars} ⭐
            </p>
            <p role="status">{quizSave === 'error' ? 'Quiz progress could not be saved.' : quizSave === 'synced' ? 'Quiz progress saved.' : quizSave === 'queued' ? 'Quiz progress queued for sync.' : quizSave === 'demo' ? 'Quiz progress saved on this device.' : 'Saving quiz progress…'}</p>
            {quizSave === 'error' && quizPayload.current ? <button type="button" onClick={() => { if (quizPayload.current) void saveQuiz(quizPayload.current); }}>Retry saving</button> : null}
            <button
              type="button"
              onClick={() => setQuizSummary(null)}
              className="mt-1 min-h-11 cursor-pointer rounded-2xl border-2 border-purple-300 bg-white px-5 text-sm font-black text-purple-950 hover:bg-purple-50"
            >
              Play Quiz Again
            </button>
          </div>
        </section>
      ) : (
        <ExerciseRunner
          items={quizItems}
          title="Story Comprehension Quiz"
          onComplete={handleQuizComplete}
        />
      )}

      {/* Optional 1-Sentence Personal Reflection Journal */}
      <section className="rounded-3xl border-2 border-pink-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-pink-600" aria-hidden="true" />
          <h2 className="text-xl font-black text-purple-950">
            My Story Thought (Optional)
          </h2>
        </div>

        <p className="mt-2 text-base font-extrabold text-purple-900">
          {passage.reflectionPromptEn}
        </p>
        {turkishHelp ? (
          <p className="mt-0.5 text-sm font-bold text-rose-800">
            {passage.reflectionPromptTr}
          </p>
        ) : null}

        <form onSubmit={handleReflectionSubmit} className="mt-4 space-y-3" noValidate>
          <textarea
            value={reflectionText}
            onChange={(e) => {
              setReflectionError(null);
              setReflectionText(e.target.value);
            }}
            rows={3}
            maxLength={500}
            aria-label="Your reflection"
            placeholder="Write 1 or 2 sentences in English..."
            className="w-full rounded-2xl border-2 border-pink-200 bg-pink-50/30 p-4 text-base font-semibold text-purple-950 placeholder:text-purple-400 focus:border-purple-600 focus:bg-white focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-bold text-purple-700">
              {reflectionText.trim().length} / 500
            </span>

            <button
              type="submit"
              disabled={reflectionSaving}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-2xl bg-purple-700 px-5 text-sm font-black text-white shadow-sm transition hover:bg-purple-800 disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>
                {reflectionSaving ? 'Saving...' : 'Save My Reflection'}
              </span>
            </button>
          </div>

          {reflectionError ? (
            <p
              role="alert"
              className="rounded-2xl border-2 border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-900"
            >
              {reflectionError}
            </p>
          ) : null}

          {reflectionStatus ? (
            <p
              role="status"
              className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-extrabold text-emerald-950"
            >
              {reflectionStatus.text}
            </p>
          ) : null}
        </form>
      </section>
    </div>
  );
}
