'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import type {
  DashboardOverview,
  MistakeEntry,
  StudentSummary,
} from '@/lib/dashboard-service';
import type { AdultRole } from '@/lib/auth/session';
import { FocusRewardsTab } from './FocusRewardsTab';
import { GrammarMistakesTab } from './GrammarMistakesTab';
import { OverviewTab } from './OverviewTab';
import { PrintableReport } from './PrintableReport';
import { ReadingReflectionsTab } from './ReadingReflectionsTab';
import { SpeakingReviewTab } from './SpeakingReviewTab';
import { VocabTrackerTab } from './VocabTrackerTab';

type DashboardTabId = 'overview' | 'grammar' | 'vocab' | 'speaking' | 'reading' | 'focus';

interface DashboardClientProps {
  adult: {
    userId: string;
    displayName: string;
    email: string;
    role: AdultRole;
  };
  initialStudents: StudentSummary[];
  initialOverview: DashboardOverview | null;
  initialMistakes: MistakeEntry[];
}

const TABS: ReadonlyArray<{ id: DashboardTabId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'grammar', label: 'Grammar & Mistakes' },
  { id: 'vocab', label: '500 Words' },
  { id: 'speaking', label: 'Speaking Review' },
  { id: 'reading', label: 'Reading & Writing' },
  { id: 'focus', label: 'Focus & Rewards' },
];

export function DashboardClient({
  adult,
  initialStudents,
  initialOverview,
  initialMistakes,
}: DashboardClientProps) {
  const router = useRouter();
  const [studentsList, setStudentsList] = useState<StudentSummary[]>(initialStudents);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    initialOverview?.student.id ?? initialStudents[0]?.id ?? '',
  );
  const [overview, setOverview] = useState<DashboardOverview | null>(initialOverview);
  const [mistakes, setMistakes] = useState<MistakeEntry[]>(initialMistakes);
  const [activeTab, setActiveTab] = useState<DashboardTabId>('overview');
  const [loading, setLoading] = useState(false);

  // First-time student creation when guardian has 0 students
  const [firstName, setFirstName] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [firstErr, setFirstErr] = useState<string | null>(null);

  const loadStudentData = useCallback(async (studentId: string) => {
    setLoading(true);
    try {
      const [overviewRes, mistakesRes] = await Promise.all([
        fetch(`/api/dashboard/students/${encodeURIComponent(studentId)}/overview`),
        fetch(`/api/dashboard/students/${encodeURIComponent(studentId)}/mistakes`),
      ]);
      if (overviewRes.ok) {
        const nextOverview = (await overviewRes.json()) as DashboardOverview;
        setOverview(nextOverview);
      }
      if (mistakesRes.ok) {
        const data = (await mistakesRes.json()) as { mistakes: MistakeEntry[] };
        setMistakes(data.mistakes);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSelectStudent = async (nextId: string) => {
    setSelectedStudentId(nextId);
    await loadStudentData(nextId);
  };

  const handleRefreshMistakes = async (filters: {
    topicType?: string;
    topicId?: string;
  }) => {
    if (!selectedStudentId) return;
    const params = new URLSearchParams();
    if (filters.topicType) params.set('topicType', filters.topicType);
    if (filters.topicId) params.set('topicId', filters.topicId);
    const res = await fetch(
      `/api/dashboard/students/${encodeURIComponent(selectedStudentId)}/mistakes?${params.toString()}`,
    );
    if (res.ok) {
      const data = (await res.json()) as { mistakes: MistakeEntry[] };
      setMistakes(data.mistakes);
    }
  };

  const handleStudentCreated = async (newStudentId: string) => {
    const listRes = await fetch('/api/dashboard/students');
    if (listRes.ok) {
      const data = (await listRes.json()) as { students: StudentSummary[] };
      setStudentsList(data.students);
    }
    setSelectedStudentId(newStudentId);
    await loadStudentData(newStudentId);
  };

  const handleFirstStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFirstErr(null);
    const res = await fetch('/api/dashboard/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: firstName, pin: firstPin }),
    });
    if (!res.ok) {
      setFirstErr('Please enter a name and a 4-digit numeric PIN.');
      return;
    }
    const created = (await res.json()) as { studentId: string };
    await handleStudentCreated(created.studentId);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Adult Portal Header */}
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900">
                Luna&apos;s English Adventure —{' '}
                {adult.role === 'teacher' ? 'Teacher' : 'Parent'} Portal
              </h1>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold capitalize text-indigo-700">
                {adult.role}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Signed in as {adult.displayName} ({adult.email})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {studentsList.length > 0 && (
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                Student:
                <select
                  aria-label="Select student"
                  value={selectedStudentId}
                  onChange={(e) => void handleSelectStudent(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900"
                >
                  {studentsList.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.displayName} ({st.studentCode})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* 6-Tab Navigation */}
        {overview && (
          <nav
            aria-label="Portal sections"
            className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6"
          >
            {TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
                    active
                      ? 'border-indigo-600 text-indigo-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                  {tab.id === 'speaking' && overview.unreviewedRecordingsCount > 0 && (
                    <span className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1.5 text-[11px] font-bold text-white">
                      {overview.unreviewedRecordingsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 print:hidden">
        {!overview ? (
          <section className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">Create Your First Student Profile</h2>
            <p className="mt-1 text-sm text-slate-600">
              Add a learner profile to generate a kid-friendly Student Code and 4-digit PIN.
            </p>
            <form onSubmit={(e) => void handleFirstStudentSubmit(e)} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Student Display Name
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="e.g., Ada"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  4-Digit Kid PIN
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={4}
                  value={firstPin}
                  onChange={(e) => setFirstPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="e.g., 2468"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              {firstErr && <p className="text-xs font-medium text-rose-700">{firstErr}</p>}
              <button
                type="submit"
                className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Create Student Profile
              </button>
            </form>
          </section>
        ) : loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Loading student progress...
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewTab overview={overview} onNavigateTab={(tab) => setActiveTab(tab)} />
            )}
            {activeTab === 'grammar' && (
              <GrammarMistakesTab
                overview={overview}
                mistakes={mistakes}
                onRefreshMistakes={handleRefreshMistakes}
              />
            )}
            {activeTab === 'vocab' && <VocabTrackerTab overview={overview} />}
            {activeTab === 'speaking' && (
              <SpeakingReviewTab
                studentId={overview.student.id}
                recordings={overview.recordings}
                onRefresh={() => loadStudentData(overview.student.id)}
              />
            )}
            {activeTab === 'reading' && <ReadingReflectionsTab overview={overview} />}
            {activeTab === 'focus' && (
              <FocusRewardsTab
                overview={overview}
                onRefresh={() => loadStudentData(overview.student.id)}
                onStudentCreated={handleStudentCreated}
              />
            )}
          </>
        )}
      </main>

      {/* Print-Only Summary View */}
      {overview && <PrintableReport overview={overview} mistakes={mistakes} />}
    </div>
  );
}
