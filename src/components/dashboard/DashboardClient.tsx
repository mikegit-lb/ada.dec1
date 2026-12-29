'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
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
import { courseHref, DEFAULT_COURSE_ID } from '@/lib/course-navigation';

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
  availableCourses?: readonly { id: string; titleEn: string }[];
}

const TABS: ReadonlyArray<{ id: DashboardTabId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'grammar', label: 'Grammar & Mistakes' },
  { id: 'vocab', label: 'Vocabulary' },
  { id: 'speaking', label: 'Speaking Review' },
  { id: 'reading', label: 'Reading & Writing' },
  { id: 'focus', label: 'Focus & Rewards' },
];

export function DashboardClient({
  adult,
  initialStudents,
  initialOverview,
  initialMistakes,
  availableCourses = [{ id: DEFAULT_COURSE_ID, titleEn: 'Luna’s English Adventure A1–A2' }],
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
  const [selectedCourseId, setSelectedCourseId] = useState(initialOverview?.courseId ?? DEFAULT_COURSE_ID);
  const [enrolledIds, setEnrolledIds] = useState<string[]>([initialOverview?.courseId ?? DEFAULT_COURSE_ID]);
  const [courseToAdd, setCourseToAdd] = useState('');
  const [courseError, setCourseError] = useState<string | null>(null);
  const requestVersion = useRef(0);
  const enrollmentVersion = useRef(0);
  const studentIdRef = useRef(selectedStudentId);

  // First-time student creation when guardian has 0 students
  const [firstName, setFirstName] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [firstErr, setFirstErr] = useState<string | null>(null);

  const loadStudentData = useCallback(async (studentId: string, courseId: string) => {
    const version = ++requestVersion.current;
    setLoading(true);
    setCourseError(null);
    try {
      const [overviewRes, mistakesRes] = await Promise.all([
        fetch(courseHref(`/api/dashboard/students/${encodeURIComponent(studentId)}/overview`, courseId)),
        fetch(courseHref(`/api/dashboard/students/${encodeURIComponent(studentId)}/mistakes`, courseId)),
      ]);
      if (!overviewRes.ok || !mistakesRes.ok) throw new Error('Could not load course progress');
      const [nextOverview, data] = await Promise.all([
        overviewRes.json() as Promise<DashboardOverview>,
        mistakesRes.json() as Promise<{ mistakes: MistakeEntry[] }>,
      ]);
      if (version !== requestVersion.current) return;
      setOverview(nextOverview);
      setMistakes(data.mistakes);
    } catch {
      if (version === requestVersion.current) {
        setOverview(null);
        setMistakes([]);
        setCourseError('Unable to load progress for this course.');
      }
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedStudentId) return;
    let active = true;
    const version = ++enrollmentVersion.current;
    fetch(`/api/dashboard/students/${encodeURIComponent(selectedStudentId)}/courses`)
      .then(async response => response.ok ? response.json() : null)
      .then((data: { courses?: Array<{ courseId: string }> } | null) => {
        if (active && version === enrollmentVersion.current && data?.courses) setEnrolledIds(data.courses.map(course => course.courseId));
      }).catch(() => { if (active) setCourseError('Unable to load course enrollments.'); });
    return () => { active = false; };
  }, [selectedStudentId]);

  const handleSelectStudent = async (nextId: string) => {
    studentIdRef.current = nextId;
    setSelectedStudentId(nextId);
    setSelectedCourseId(DEFAULT_COURSE_ID);
    setEnrolledIds([DEFAULT_COURSE_ID]);
    await loadStudentData(nextId, DEFAULT_COURSE_ID);
  };

  const handleSelectCourse = async (courseId: string) => {
    setSelectedCourseId(courseId);
    await loadStudentData(selectedStudentId, courseId);
  };

  const handleEnroll = async () => {
    if (!selectedStudentId || !courseToAdd) return;
    const targetStudentId = selectedStudentId;
    setCourseError(null);
    try {
      const res = await fetch(`/api/dashboard/students/${encodeURIComponent(targetStudentId)}/courses`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ courseId: courseToAdd }),
      });
      if (studentIdRef.current !== targetStudentId) return;
      if (!res.ok) { setCourseError('Unable to add this course.'); return; }
      enrollmentVersion.current += 1;
      setEnrolledIds(previous => [...new Set([...previous, courseToAdd])]);
      setCourseToAdd('');
      await handleSelectCourse(courseToAdd);
    } catch { setCourseError('Unable to add this course.'); }
  };

  const handleRefreshMistakes = async (filters: {
    topicType?: string;
    topicId?: string;
  }) => {
    if (!selectedStudentId) return;
    const params = new URLSearchParams();
    if (filters.topicType) params.set('topicType', filters.topicType);
    if (filters.topicId) params.set('topicId', filters.topicId);
    params.set('courseId', selectedCourseId);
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
    studentIdRef.current = newStudentId;
    setSelectedStudentId(newStudentId);
    setSelectedCourseId(DEFAULT_COURSE_ID);
    setEnrolledIds([DEFAULT_COURSE_ID]);
    await loadStudentData(newStudentId, DEFAULT_COURSE_ID);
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
            {studentsList.length > 0 && <label className="flex items-center gap-2 text-xs font-medium text-slate-600">Course:
              <select aria-label="Select course" value={selectedCourseId} onChange={e => void handleSelectCourse(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm">
                {availableCourses.filter(course => enrolledIds.includes(course.id)).map(course => <option key={course.id} value={course.id}>{course.titleEn}</option>)}
              </select>
            </label>}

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
        {studentsList.length > 0 && availableCourses.some(course => !enrolledIds.includes(course.id)) && <div className="mb-4 flex flex-wrap gap-2 rounded-xl border bg-white p-3">
          <select aria-label="Course to add" value={courseToAdd} onChange={event => setCourseToAdd(event.target.value)} className="rounded border px-2 py-1"><option value="">Choose a course</option>{availableCourses.filter(course => !enrolledIds.includes(course.id)).map(course => <option key={course.id} value={course.id}>{course.titleEn}</option>)}</select>
          <button type="button" disabled={!courseToAdd} onClick={() => void handleEnroll()} className="rounded bg-indigo-700 px-3 py-1 font-semibold text-white disabled:opacity-50">Add course</button>
        </div>}
        {courseError && <p role="alert" className="mb-4 text-rose-700">{courseError}</p>}
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading student progress...</div>
        ) : !overview && studentsList.length > 0 ? (
          <p className="rounded-xl border bg-white p-6 text-slate-700">Choose an enrolled course to see student progress.</p>
        ) : !overview ? (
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
                onRefresh={() => loadStudentData(overview.student.id, selectedCourseId)}
              />
            )}
            {activeTab === 'reading' && <ReadingReflectionsTab overview={overview} />}
            {activeTab === 'focus' && (
              <FocusRewardsTab
                overview={overview}
                onRefresh={() => loadStudentData(overview.student.id, selectedCourseId)}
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
