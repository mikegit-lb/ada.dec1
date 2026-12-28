'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Delete, KeyRound, Sparkles } from 'lucide-react';
import { LunaMascot, type LunaMood } from '@/components/luna/LunaMascot';
import { useStudentPreferences } from '@/components/student/StudentPreferencesContext';

const KEYPAD_ROWS: readonly (readonly string[])[] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

interface ApiErrorPayload {
  error?: string;
}

export default function PlayLoginPage() {
  const router = useRouter();
  const { turkishHelp } = useStudentPreferences();
  const [studentCode, setStudentCode] = useState('');
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lunaMood, setLunaMood] = useState<LunaMood>('happy');

  const appendDigit = (digit: string) => {
    setErrorMessage(null);
    setLunaMood('happy');
    setPin((prev) => (prev.length < 4 ? `${prev}${digit}` : prev));
  };

  const handleBackspace = () => {
    setErrorMessage(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClearPin = () => {
    setErrorMessage(null);
    setPin('');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedCode = studentCode.trim().toUpperCase();

    if (!cleanedCode) {
      setLunaMood('thinking');
      setErrorMessage('Please type your Student Code first!');
      return;
    }

    if (!/^\d{4}$/.test(pin)) {
      setLunaMood('thinking');
      setErrorMessage('Tap 4 numbers for your secret PIN!');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/auth/student-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentCode: cleanedCode, pin }),
      });

      if (!response.ok) {
        let serverError = 'Hmm, that code or PIN did not match. Let’s try again!';
        try {
          const payload = (await response.json()) as ApiErrorPayload;
          if (typeof payload.error === 'string' && payload.error.trim().length > 0) {
            serverError = payload.error;
          }
        } catch {
          // Use friendly fallback message.
        }
        setLunaMood('thinking');
        setPin('');
        setErrorMessage(serverError);
        return;
      }

      setLunaMood('celebrating');
      router.push('/');
      router.refresh();
    } catch {
      setLunaMood('thinking');
      setErrorMessage('Oops! Check your internet connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-xl border border-light-outline-variant bg-light-surface p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <LunaMascot mood={lunaMood} size={100} />

          <h1 className="mt-3 font-headline text-headline-lg text-light-on-surface">
            Let&apos;s Play!
          </h1>

          <p className="mt-1 font-body text-body-md text-light-on-surface-variant">
            Enter your Student Code and 4-digit PIN to load your stars.
          </p>

          {turkishHelp ? (
            <p className="mt-1 font-label text-label-sm text-light-primary">
              Yıldızlarını yüklemek için Öğrenci Kodunu ve 4 haneli şifreni gir!
            </p>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          {/* Student Code */}
          <div>
            <label
              htmlFor="student-code"
              className="mb-1.5 flex items-center gap-1.5 text-sm font-extrabold text-purple-950"
            >
              <KeyRound className="h-4 w-4 text-purple-700" aria-hidden="true" />
              <span>Student Code</span>
            </label>
            <input
              id="student-code"
              name="studentCode"
              type="text"
              autoComplete="username"
              autoCapitalize="characters"
              placeholder="ADA-2026"
              value={studentCode}
              onChange={(e) => {
                setErrorMessage(null);
                setStudentCode(e.target.value.toUpperCase());
              }}
              className="min-h-12 w-full rounded-2xl border-2 border-purple-200 bg-purple-50/40 px-4 text-center text-lg font-black tracking-widest text-purple-950 uppercase placeholder:font-semibold placeholder:text-purple-400 focus:border-purple-600 focus:bg-white focus:outline-none"
            />
          </div>

          {/* 4-Digit PIN Dots */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-extrabold text-purple-950">
                4-Digit Secret PIN
              </span>
              <span className="text-xs font-bold text-purple-700">
                {pin.length} / 4
              </span>
            </div>

            <div
              role="group"
              aria-label={`Entered ${pin.length} of 4 PIN digits`}
              className="grid grid-cols-4 gap-3"
            >
              {[0, 1, 2, 3].map((slot) => {
                const filled = slot < pin.length;
                return (
                  <div
                    key={slot}
                    className={`flex h-14 items-center justify-center rounded-2xl border-2 text-2xl font-black transition ${
                      filled
                        ? 'border-purple-500 bg-purple-100 text-purple-950'
                        : 'border-purple-200 bg-purple-50/30 text-purple-300'
                    }`}
                    aria-hidden="true"
                  >
                    {filled ? '★' : '○'}
                  </div>
                );
              })}
            </div>

            {/* Numeric Keypad */}
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              {KEYPAD_ROWS.flat().map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() => appendDigit(digit)}
                  disabled={submitting || pin.length >= 4}
                  className="flex min-h-13 cursor-pointer items-center justify-center rounded-2xl border-2 border-purple-200 bg-purple-50 text-xl font-black text-purple-950 shadow-xs transition hover:border-purple-400 hover:bg-purple-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                onClick={handleClearPin}
                disabled={submitting || pin.length === 0}
                className="flex min-h-13 cursor-pointer items-center justify-center rounded-2xl border-2 border-rose-200 bg-rose-50 text-sm font-extrabold text-rose-900 transition hover:bg-rose-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={() => appendDigit('0')}
                disabled={submitting || pin.length >= 4}
                className="flex min-h-13 cursor-pointer items-center justify-center rounded-2xl border-2 border-purple-200 bg-purple-50 text-xl font-black text-purple-950 shadow-xs transition hover:border-purple-400 hover:bg-purple-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                0
              </button>

              <button
                type="button"
                onClick={handleBackspace}
                disabled={submitting || pin.length === 0}
                aria-label="Delete last PIN digit"
                className="flex min-h-13 cursor-pointer items-center justify-center rounded-2xl border-2 border-amber-200 bg-amber-50 text-amber-950 transition hover:bg-amber-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Delete className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {errorMessage ? (
            <p
              role="alert"
              className="rounded-2xl border-2 border-rose-200 bg-rose-50 px-4 py-3 text-center text-sm font-bold text-rose-900"
            >
              {errorMessage}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-purple-700 px-5 py-3 text-base font-black text-white shadow-sm transition hover:bg-purple-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{submitting ? 'Opening your adventure...' : 'Start My Adventure!'}</span>
          </button>
        </form>

        <div className="mt-5 border-t-2 border-purple-100 pt-5 text-center">
          <p className="mb-4 text-sm"><Link href="/signup" className="font-bold text-purple-700 underline">New here? See signup choices</Link></p>
          <Link
            href="/"
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-amber-300 bg-amber-100 px-5 py-2.5 text-sm font-black text-amber-950 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
          >
            <Sparkles className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <span>Try Demo Mode</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
