'use client';

import { useState } from 'react';
import type { DashboardOverview, DashboardRecordingEntry } from '@/lib/dashboard-service';

interface SpeakingReviewTabProps {
  studentId: string;
  recordings: readonly DashboardRecordingEntry[];
  onRefresh: () => Promise<void>;
}

const CHEER_STICKERS = [
  { value: '🌟', label: 'Super Star' },
  { value: '🎉', label: 'Awesome!' },
  { value: '💖', label: 'So Proud!' },
  { value: '🏆', label: 'Champion' },
  { value: '🐱', label: 'Luna Cheers' },
  { value: '🌈', label: 'Bright Voice' },
] as const;

interface RecordingCardProps {
  studentId: string;
  recording: DashboardRecordingEntry;
  onRefresh: () => Promise<void>;
}

function RecordingReviewCard({ studentId, recording, onRefresh }: RecordingCardProps) {
  const [sticker, setSticker] = useState(recording.adultSticker ?? '🌟');
  const [note, setNote] = useState(recording.adultFeedbackNote ?? '');
  const [bonusStars, setBonusStars] = useState(recording.bonusStarsAwarded || 5);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const res = await fetch(
        `/api/dashboard/students/${encodeURIComponent(studentId)}/recordings/${encodeURIComponent(recording.id)}/feedback`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sticker,
            note,
            bonusStars,
          }),
        },
      );
      const data: unknown = await res.json();
      if (!res.ok) {
        const errText =
          data && typeof data === 'object' && 'error' in data
            ? String((data as { error: unknown }).error)
            : 'Could not save feedback';
        setErrorMessage(errText);
        return;
      }
      const starsAdded =
        data && typeof data === 'object' && 'starsAdded' in data
          ? Number((data as { starsAdded: unknown }).starsAdded)
          : 0;
      setStatusMessage(
        starsAdded > 0
          ? `Feedback sent! +${starsAdded} bonus stars delivered.`
          : 'Feedback updated!',
      );
      await onRefresh();
    } catch {
      setErrorMessage('Network error while saving feedback.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAudio = async () => {
    setDeleting(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/recordings/${encodeURIComponent(recording.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        setErrorMessage('Could not delete audio recording.');
        return;
      }
      await onRefresh();
    } catch {
      setErrorMessage('Network error while deleting audio.');
    } finally {
      setDeleting(false);
    }
  };

  const durationSec = Math.max(1, Math.round(recording.durationMs / 1000));

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
              {recording.ladderTitleEn} · Rung {recording.rungIndex}
            </span>
            {recording.reviewedAt === null ? (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
                Needs Review
              </span>
            ) : (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                Reviewed
              </span>
            )}
          </div>
          <h4 className="mt-2 text-base font-semibold text-slate-900">
            {recording.promptText}
          </h4>
          <p className="mt-0.5 text-xs text-slate-500">
            Recorded {new Date(recording.createdAt).toLocaleString()} · {durationSec}s
          </p>
        </div>

        <div className="flex items-center gap-2">
          {recording.audioExpired ? (
            <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
              Audio expired after 10 days
            </span>
          ) : (
            <>
              <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-800">
                Deletes in {recording.daysRemaining}{' '}
                {recording.daysRemaining === 1 ? 'day' : 'days'}
              </span>
              <button
                type="button"
                onClick={() => void handleDeleteAudio()}
                disabled={deleting}
                className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete Audio'}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Audio Player or Expired Preservation Notice */}
      <div className="mt-4">
        {recording.audioExpired ? (
          <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
            Audio expired after 10 days. Rung completion, stars, and your encouragement note remain
            preserved below.
          </div>
        ) : (
          <audio
            controls
            preload="none"
            src={`/api/recordings/${recording.id}/audio`}
            aria-label={`Play recording for ${recording.promptText}`}
            className="w-full"
          />
        )}
      </div>

      {recording.transcriptPreview && (
        <p className="mt-3 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <span className="font-semibold text-slate-500">Live preview note:</span>{' '}
          {recording.transcriptPreview}
        </p>
      )}

      {/* Existing Saved Feedback Summary */}
      {(recording.adultSticker || recording.adultFeedbackNote) && (
        <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-sm text-emerald-950">
          <span className="mr-2 text-base">{recording.adultSticker ?? '🌟'}</span>
          <span>{recording.adultFeedbackNote}</span>
          {recording.bonusStarsAwarded > 0 && (
            <span className="ml-2 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-800">
              +{recording.bonusStarsAwarded} ⭐ awarded
            </span>
          )}
        </div>
      )}

      {/* Sticker + Bonus Stars + Encouragement Note Form */}
      <form
        onSubmit={(e) => void handleFeedbackSubmit(e)}
        className="mt-4 space-y-3 border-t border-slate-100 pt-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-600">Sticker:</span>
          {CHEER_STICKERS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => setSticker(s.value)}
              aria-pressed={sticker === s.value}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium ${
                sticker === s.value
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {s.value} {s.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="sm:col-span-3">
            <label
              htmlFor={`note-${recording.id}`}
              className="block text-xs font-medium text-slate-600"
            >
              Encouragement Note
            </label>
            <input
              id={`note-${recording.id}`}
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Great pronunciation! I loved your full sentence!"
              maxLength={500}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
            />
          </div>
          <div>
            <label
              htmlFor={`stars-${recording.id}`}
              className="block text-xs font-medium text-slate-600"
            >
              Bonus Stars (0–20)
            </label>
            <input
              id={`stars-${recording.id}`}
              type="number"
              min={0}
              max={20}
              value={bonusStars}
              onChange={(e) => setBonusStars(Math.min(20, Math.max(0, Number(e.target.value))))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-900"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs">
            {statusMessage && <span className="font-medium text-emerald-700">{statusMessage}</span>}
            {errorMessage && <span className="font-medium text-rose-700">{errorMessage}</span>}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'Sending...' : 'Send Sticker & Note'}
          </button>
        </div>
      </form>
    </article>
  );
}

export function SpeakingReviewTab({
  studentId,
  recordings,
  onRefresh,
}: SpeakingReviewTabProps) {
  if (recordings.length === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h3 className="text-base font-semibold text-slate-900">No Speaking Recordings Yet</h3>
        <p className="mt-1 text-sm text-slate-500">
          When your student records answers in the Speaking Studio, their private clips will appear
          here for playback and sticker cheers (auto-deleted after 10 days).
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        Privacy protection: All child voice clips stream exclusively to signed-in linked guardians
        and automatically hard-delete after <strong>10 days</strong> while preserving rung
        achievements and feedback notes.
      </div>
      {recordings.map((rec) => (
        <RecordingReviewCard
          key={rec.id}
          studentId={studentId}
          recording={rec}
          onRefresh={onRefresh}
        />
      ))}
    </div>
  );
}

export type SpeakingTabOverviewSlice = Pick<DashboardOverview, 'recordings'>;
