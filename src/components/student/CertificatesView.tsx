'use client';

import Link from 'next/link';
import { Award, CheckCircle2, Lock, Printer, Sparkles } from 'lucide-react';
import { LunaMascot } from '@/components/luna/LunaMascot';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';
import {
  evaluateCertificates,
  type CertificateStatus,
  type StudentProgressSnapshot,
} from '@/lib/gamification';

export interface CertificatesViewProps {
  studentName: string;
  snapshot: StudentProgressSnapshot;
  completionDate?: string;
  isDemo?: boolean;
}

function formatDisplayDate(dateStr?: string): string {
  if (dateStr && dateStr.trim().length > 0) {
    return dateStr;
  }
  return new Date().toISOString().slice(0, 10);
}

interface CertificateCardProps {
  status: CertificateStatus;
  studentName: string;
  displayDate: string;
  turkishHelp: boolean;
}

function CertificateCard({
  status,
  studentName,
  displayDate,
  turkishHelp,
}: CertificateCardProps) {
  const isA1 = status.level === 'A1';
  const titleEn = isA1 ? 'A1 Mastery Certificate' : 'A2 Mastery Certificate';
  const titleTr = isA1 ? 'A1 Ustalık Sertifikası' : 'A2 Ustalık Sertifikası';
  const accentBorder = isA1 ? 'border-amber-300' : 'border-violet-300';
  const accentBg = isA1
    ? 'from-amber-50 via-[#fffaf5] to-rose-50'
    : 'from-violet-50 via-[#fffaf5] to-sky-50';

  if (status.unlocked) {
    return (
      <section
        data-certificate-level={status.level}
        className={`rounded-3xl border-4 ${accentBorder} bg-gradient-to-br ${accentBg} p-6 shadow-lg print:break-inside-avoid print:border-amber-500 print:shadow-none sm:p-8`}
      >
        <div className="rounded-2xl border-2 border-dashed border-amber-400/80 bg-white/90 p-6 text-center sm:p-8">
          <div className="flex flex-col items-center">
            <LunaMascot mood="celebrating" size={96} />
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-4 py-1 text-xs font-black tracking-wider text-amber-950 uppercase">
              <Award className="h-4 w-4 text-amber-700" aria-hidden="true" />
              <span>Luna&apos;s English Adventure · CEFR {status.level}</span>
            </div>
            <h2 className="mt-3 text-3xl font-black text-purple-950 sm:text-4xl">
              Certificate of {status.level} Mastery
            </h2>
            {turkishHelp ? (
              <p className="mt-1 text-sm font-bold text-purple-700">{titleTr}</p>
            ) : null}
          </div>

          <p className="mt-5 text-sm font-bold tracking-wide text-purple-700 uppercase">
            Proudly awarded to
          </p>
          <p className="mt-2 text-4xl font-black text-purple-950 underline decoration-amber-400 decoration-4 underline-offset-8">
            {studentName}
          </p>

          <p className="mx-auto mt-5 max-w-lg text-base font-semibold text-purple-900">
            For awesome dedication across Grammar, 500 Everyday Words, Reading Stories,
            and Speaking Ladders!
          </p>
          {turkishHelp ? (
            <p className="mx-auto mt-1 max-w-lg text-sm font-semibold text-rose-700">
              Dilbilgisi, Kelime Bahçesi, Okuma ve Konuşma yolculuğundaki harika emeğin için tebrikler!
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-sm font-bold text-purple-800">
            <div>
              <span className="text-purple-600">Date: </span>
              <span>{displayDate}</span>
            </div>
            <div>
              <span className="text-purple-600">Mascot Seal: </span>
              <span>🐾 Luna the Cat</span>
            </div>
          </div>

          <div className="mt-6 flex justify-center print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              aria-label={`Print ${status.level} Certificate`}
              className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-purple-600 to-pink-600 px-6 py-3 text-base font-extrabold text-white shadow-md transition hover:from-purple-700 hover:to-pink-700"
            >
              <Printer className="h-5 w-5" aria-hidden="true" />
              <span>Print {status.level} Certificate</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      data-certificate-level={status.level}
      className="rounded-3xl border-2 border-purple-200 bg-white p-6 shadow-sm print:hidden"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-100 text-purple-700">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-purple-950">{titleEn}</h2>
            {turkishHelp ? (
              <p className="text-sm font-semibold text-purple-700">{titleTr}</p>
            ) : null}
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 bg-purple-50 px-4 py-1.5 text-sm font-extrabold text-purple-900">
          <Sparkles className="h-4 w-4 text-purple-600" aria-hidden="true" />
          <span>{status.overallPercent}% Ready</span>
        </span>
      </div>

      {/* Overall Progress Bar */}
      <div className="mt-4 h-3.5 w-full overflow-hidden rounded-full bg-purple-100">
        <div
          className={`h-full rounded-full transition-all ${
            isA1
              ? 'bg-gradient-to-r from-amber-400 to-pink-500'
              : 'bg-gradient-to-r from-violet-500 to-sky-500'
          }`}
          style={{ width: `${status.overallPercent}%` }}
        />
      </div>

      <ul className="mt-5 space-y-3">
        {status.requirements.map((req) => {
          const pct = req.target <= 0 ? 100 : Math.min(100, Math.round((req.current / req.target) * 100));
          return (
            <li
              key={req.key}
              className={`rounded-2xl border-2 p-3.5 ${
                req.met
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : 'border-purple-100 bg-purple-50/40'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {req.met ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Lock className="h-4 w-4 text-purple-500" aria-hidden="true" />
                  )}
                  <div>
                    <p className="text-sm font-extrabold text-purple-950">{req.labelEn}</p>
                    {turkishHelp ? (
                      <p className="text-xs font-semibold text-purple-700">{req.labelTr}</p>
                    ) : null}
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-sm font-black text-purple-950">
                    {req.current} / {req.target}
                  </span>
                  <p
                    className={`text-xs font-bold ${
                      req.met ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {req.met ? 'Complete! ✓' : `${req.remaining} more needed`}
                  </p>
                </div>
              </div>

              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white">
                <div
                  className={`h-full rounded-full ${
                    req.met ? 'bg-emerald-500' : 'bg-purple-400'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function CertificatesView({
  studentName,
  snapshot,
  completionDate,
  isDemo = false,
}: CertificatesViewProps) {
  const { turkishHelp } = useStudentPreferences();
  const evaluation = evaluateCertificates(snapshot);
  const displayDate = formatDisplayDate(completionDate);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-1 text-sm font-extrabold text-purple-700 hover:text-purple-950"
          >
            ← Back to Home
          </Link>
          <h1 className="mt-1 text-3xl font-black text-purple-950 sm:text-4xl">
            🏆 A1 &amp; A2 Mastery Certificates
          </h1>
          <p className="mt-1 text-base font-semibold text-purple-800">
            Unlock your official printable certificates as you master English with Luna!
          </p>
          {turkishHelp ? (
            <p className="text-sm font-semibold text-rose-700">
              Dilbilgisi, kelime, okuma ve konuşma hedeflerini tamamladıkça yazdırılabilir sertifikaların açılır!
            </p>
          ) : null}
        </div>
        {isDemo ? (
          <Link
            href="/play-login"
            className="inline-flex min-h-11 items-center rounded-full border-2 border-amber-300 bg-amber-100 px-4 py-2 text-sm font-extrabold text-amber-950 hover:bg-amber-200"
          >
            Sign in to save your certificate →
          </Link>
        ) : null}
      </div>

      <div className="space-y-8">
        <CertificateCard
          status={evaluation.a1}
          studentName={studentName}
          displayDate={displayDate}
          turkishHelp={turkishHelp}
        />
        <CertificateCard
          status={evaluation.a2}
          studentName={studentName}
          displayDate={displayDate}
          turkishHelp={turkishHelp}
        />
      </div>
    </main>
  );
}
