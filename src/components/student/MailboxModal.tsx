'use client';

import { useEffect, useState } from 'react';
import { Heart, Mail, Sparkles, Star, X } from 'lucide-react';
import { LunaMascot } from '@/components/luna/LunaMascot';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

export interface MailboxCheerNote {
  id: string;
  ladderId: string;
  rungIndex: number;
  promptText: string;
  adultFeedbackNote: string | null;
  adultSticker: string | null;
  bonusStarsAwarded: number;
  feedbackSeenByStudent: boolean;
  reviewedAt: string | null;
  reviewerName?: string | null;
}

export interface MailboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  notes?: readonly MailboxCheerNote[];
  onNotesMarkedSeen?: (ids: string[]) => void;
}

interface MailboxApiResponse {
  notes?: MailboxCheerNote[];
}

export function MailboxModal({
  isOpen,
  onClose,
  notes: controlledNotes,
  onNotesMarkedSeen,
}: MailboxModalProps) {
  const { turkishHelp } = useStudentPreferences();
  const [fetchedNotes, setFetchedNotes] = useState<MailboxCheerNote[]>([]);
  const [loading, setLoading] = useState(false);
  const [marking, setMarking] = useState(false);
  const [seenIds, setSeenIds] = useState<Set<string>>(() => new Set());

  const activeNotes: readonly MailboxCheerNote[] = controlledNotes ?? fetchedNotes;

  useEffect(() => {
    if (!isOpen || controlledNotes !== undefined) {
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch('/api/student/mailbox')
      .then(async (res) => {
        if (!res.ok) return [] as MailboxCheerNote[];
        const data = (await res.json()) as MailboxApiResponse;
        return Array.isArray(data.notes) ? data.notes : [];
      })
      .then((list) => {
        if (!cancelled) {
          setFetchedNotes(list);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetchedNotes([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, controlledNotes]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const unreadNotes = activeNotes.filter(
    (note) => !note.feedbackSeenByStudent && !seenIds.has(note.id),
  );

  const handleMarkSeen = async (ids: string[]) => {
    if (ids.length === 0 || marking) return;
    setMarking(true);
    try {
      await fetch('/api/student/mailbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recordingIds: ids }),
      });
    } catch {
      // Demo mode or offline — still update local UI smoothly
    } finally {
      setSeenIds((prev) => {
        const next = new Set(prev);
        for (const id of ids) next.add(id);
        return next;
      });
      onNotesMarkedSeen?.(ids);
      setMarking(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-purple-950/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mailbox-modal-title"
    >
      <div className="relative max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl border-2 border-pink-200 bg-gradient-to-b from-[#fffaf5] to-[#fdf4ff] p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close mailbox"
          className="absolute top-4 right-4 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border-2 border-purple-200 bg-white text-purple-900 transition hover:bg-purple-50"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-4 pr-12">
          <LunaMascot mood={unreadNotes.length > 0 ? 'celebrating' : 'happy'} size={76} />
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-pink-100 px-3 py-1 text-xs font-extrabold text-pink-900">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Luna&apos;s Cheer Mailbox</span>
            </div>
            <h2
              id="mailbox-modal-title"
              className="mt-1 text-2xl font-black text-purple-950"
            >
              Notes &amp; Stickers for You!
            </h2>
            {turkishHelp ? (
              <p className="text-sm font-semibold text-purple-700">
                Ailenden ve öğretmeninden gelen alkışlar ve bonus yıldızlar 💌
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {loading ? (
            <div className="rounded-2xl border-2 border-purple-100 bg-white p-6 text-center text-sm font-bold text-purple-700">
              Opening your mailbox...
            </div>
          ) : activeNotes.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-purple-200 bg-white p-6 text-center">
              <p className="text-3xl" aria-hidden="true">
                📬
              </p>
              <p className="mt-2 text-base font-extrabold text-purple-950">
                No new notes yet!
              </p>
              <p className="mt-1 text-sm font-medium text-purple-700">
                Record a speaking answer and your parent or teacher can send you a sticker and bonus stars here!
              </p>
              {turkishHelp ? (
                <p className="mt-1 text-xs font-semibold text-rose-700">
                  Ses kaydı yaptığında ailen veya öğretmenin sana çıkartma ve bonus yıldız gönderebilir.
                </p>
              ) : null}
            </div>
          ) : (
            activeNotes.map((note) => {
              const isSeen = note.feedbackSeenByStudent || seenIds.has(note.id);
              return (
                <article
                  key={note.id}
                  className={`rounded-2xl border-2 p-4 transition ${
                    isSeen
                      ? 'border-purple-100 bg-white/80'
                      : 'border-amber-300 bg-gradient-to-r from-amber-50 to-pink-50 shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl shadow-xs"
                        aria-hidden="true"
                      >
                        {note.adultSticker || '🌟'}
                      </span>
                      <div>
                        <p className="text-sm font-extrabold text-purple-950">
                          {note.reviewerName ? `From ${note.reviewerName}` : 'Special Cheer!'}
                        </p>
                        <p className="text-xs font-semibold text-purple-700">
                          Speaking Rung {note.rungIndex}: &ldquo;{note.promptText}&rdquo;
                        </p>
                      </div>
                    </div>

                    {note.bonusStarsAwarded > 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-xs font-black text-amber-950">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-600" aria-hidden="true" />
                        +{note.bonusStarsAwarded}
                      </span>
                    ) : null}
                  </div>

                  {note.adultFeedbackNote ? (
                    <p className="mt-3 rounded-xl bg-white/90 px-3.5 py-2.5 text-sm font-bold text-purple-950">
                      &ldquo;{note.adultFeedbackNote}&rdquo;
                    </p>
                  ) : null}

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-purple-600">
                      {isSeen ? 'Opened ✓' : 'New cheer! ✨'}
                    </span>
                    {!isSeen ? (
                      <button
                        type="button"
                        disabled={marking}
                        onClick={() => void handleMarkSeen([note.id])}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:from-pink-600 hover:to-purple-700 disabled:opacity-60"
                      >
                        <Heart className="h-3.5 w-3.5 fill-white" aria-hidden="true" />
                        <span>Yay! Thank You!</span>
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })
          )}
        </div>

        {unreadNotes.length > 1 ? (
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              disabled={marking}
              onClick={() => void handleMarkSeen(unreadNotes.map((n) => n.id))}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-purple-700 px-5 py-2.5 text-sm font-extrabold text-white transition hover:bg-purple-800 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>Mark All as Read ({unreadNotes.length})</span>
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
