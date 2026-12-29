'use client';

import { useMemo, useState } from 'react';
import type { DashboardOverview } from '@/lib/dashboard-service';
import { courseHref } from '@/lib/course-navigation';

interface FocusRewardsTabProps {
  overview: DashboardOverview;
  onRefresh: () => Promise<void>;
  onStudentCreated: (studentId: string) => Promise<void>;
}

export function FocusRewardsTab({
  overview,
  onRefresh,
  onStudentCreated,
}: FocusRewardsTabProps) {
  const studentId = overview.student.id;

  // Focus assignment form
  const [topicType, setTopicType] = useState<'grammar' | 'vocab' | 'reading' | 'speaking'>(
    'grammar',
  );
  const topicsForType = useMemo(
    () => overview.availableTopics.filter((t) => t.topicType === topicType),
    [overview.availableTopics, topicType],
  );
  const [topicId, setTopicId] = useState<string>(topicsForType[0]?.topicId ?? '');
  const [assignmentNote, setAssignmentNote] = useState('');
  const [assignmentMsg, setAssignmentMsg] = useState<string | null>(null);

  // Reward milestone form
  const [rewardTitle, setRewardTitle] = useState('');
  const [targetStars, setTargetStars] = useState(100);
  const [rewardMsg, setRewardMsg] = useState<string | null>(null);

  // Pairing link state
  const [pairUrl, setPairUrl] = useState<string | null>(null);
  const [pairExpiresAt, setPairExpiresAt] = useState<string | null>(null);
  const [pairCopied, setPairCopied] = useState(false);

  // PIN reset state
  const [newPin, setNewPin] = useState('');
  const [pinMsg, setPinMsg] = useState<string | null>(null);

  // Invite code state
  const [inviteRole, setInviteRole] = useState<'parent' | 'teacher'>('parent');
  const [inviteCode, setInviteCode] = useState<string | null>(null);

  // Add student state
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentPin, setNewStudentPin] = useState('');
  const [newStudentMsg, setNewStudentMsg] = useState<string | null>(null);

  const selectedTopicId =
    topicsForType.some((t) => t.topicId === topicId)
      ? topicId
      : (topicsForType[0]?.topicId ?? '');

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignmentMsg(null);
    const res = await fetch(
      `/api/dashboard/students/${encodeURIComponent(studentId)}/assignments`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseId: overview.courseId,
          topicType,
          topicId: selectedTopicId,
          note: assignmentNote || undefined,
        }),
      },
    );
    if (!res.ok) {
      setAssignmentMsg('Could not pin Focus Topic.');
      return;
    }
    setAssignmentNote('');
    setAssignmentMsg('Focus Topic pinned!');
    await onRefresh();
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    await fetch(
      `/api/dashboard/students/${encodeURIComponent(studentId)}/assignments/${encodeURIComponent(assignmentId)}`,
      { method: 'DELETE' },
    );
    await onRefresh();
  };

  const handleCreateReward = async (e: React.FormEvent) => {
    e.preventDefault();
    setRewardMsg(null);
    const res = await fetch(
      `/api/dashboard/students/${encodeURIComponent(studentId)}/rewards`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: rewardTitle, targetStars }),
      },
    );
    if (!res.ok) {
      setRewardMsg('Could not create reward milestone.');
      return;
    }
    setRewardTitle('');
    setRewardMsg('Reward milestone added!');
    await onRefresh();
  };

  const handleClaimReward = async (rewardId: string, force: boolean) => {
    const res = await fetch(
      `/api/dashboard/students/${encodeURIComponent(studentId)}/rewards/${encodeURIComponent(rewardId)}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force }),
      },
    );
    if (!res.ok) {
      setRewardMsg('Student has not reached the star goal yet.');
      return;
    }
    setRewardMsg('Reward marked as claimed!');
    await onRefresh();
  };

  const handleDeleteReward = async (rewardId: string) => {
    await fetch(
      `/api/dashboard/students/${encodeURIComponent(studentId)}/rewards/${encodeURIComponent(rewardId)}`,
      { method: 'DELETE' },
    );
    await onRefresh();
  };

  const handlePairDevice = async () => {
    setPairCopied(false);
    const res = await fetch('/api/auth/pair', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { pairUrl: string; expiresAt: string };
    setPairUrl(data.pairUrl);
    setPairExpiresAt(data.expiresAt);
  };

  const handleCopyPairUrl = async () => {
    if (!pairUrl) return;
    try {
      await navigator.clipboard.writeText(pairUrl);
      setPairCopied(true);
    } catch {
      setPairCopied(false);
    }
  };

  const handleResetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinMsg(null);
    const res = await fetch(
      `/api/dashboard/students/${encodeURIComponent(studentId)}/pin`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: newPin }),
      },
    );
    if (!res.ok) {
      setPinMsg('PIN must be exactly 4 digits.');
      return;
    }
    setNewPin('');
    setPinMsg('4-digit PIN updated!');
  };

  const handleCreateInvite = async () => {
    const res = await fetch('/api/dashboard/invites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, role: inviteRole }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { code: string };
    setInviteCode(data.code);
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewStudentMsg(null);
    const res = await fetch('/api/dashboard/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: newStudentName, pin: newStudentPin }),
    });
    if (!res.ok) {
      setNewStudentMsg('Enter a name and a 4-digit PIN.');
      return;
    }
    const created = (await res.json()) as { studentId: string; studentCode: string };
    setNewStudentName('');
    setNewStudentPin('');
    setNewStudentMsg(`Created student profile! Code: ${created.studentCode}`);
    await onStudentCreated(created.studentId);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* 1. Focus Topics */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900">This Week&apos;s Focus Topics</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Pinned topics appear first inside {overview.student.displayName}&apos;s &ldquo;Today&apos;s
          Adventure&rdquo; daily quest.
        </p>

        <form onSubmit={(e) => void handleAddAssignment(e)} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <select
              aria-label="Focus topic category"
              value={topicType}
              onChange={(e) =>
                setTopicType(e.target.value as 'grammar' | 'vocab' | 'reading' | 'speaking')
              }
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            >
              <option value="grammar">Grammar</option>
              <option value="vocab">Vocabulary</option>
              <option value="reading">Reading</option>
              <option value="speaking">Speaking</option>
            </select>

            <select
              aria-label="Focus topic item"
              value={selectedTopicId}
              onChange={(e) => setTopicId(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            >
              {topicsForType.map((t) => (
                <option key={t.topicId} value={t.topicId}>
                  {t.titleEn}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={assignmentNote}
            onChange={(e) => setAssignmentNote(e.target.value)}
            placeholder="Optional note (e.g., Practice before Friday!)"
            className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-700">{assignmentMsg ?? ''}</span>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Pin Focus Topic
            </button>
          </div>
        </form>

        <ul className="mt-4 divide-y divide-slate-100">
          {overview.assignments.length === 0 ? (
            <li className="py-2 text-xs text-slate-500">No active Focus Topics pinned.</li>
          ) : (
            overview.assignments.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div>
                  <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-xs font-semibold text-indigo-700">
                    {a.topicType}
                  </span>{' '}
                  <span className="font-medium text-slate-900">{a.titleEn}</span>
                  {a.note && <p className="text-xs text-slate-500">{a.note}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeleteAssignment(a.id)}
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  Unpin
                </button>
              </li>
            ))
          )}
        </ul>
      </section>

      {/* 2. Real-Life Reward Milestones */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-base font-semibold text-slate-900">Real-Life Reward Milestones</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Total earned stars: <strong>{overview.student.totalStarsEarned} ⭐</strong>
        </p>

        <form onSubmit={(e) => void handleCreateReward(e)} className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              required
              value={rewardTitle}
              onChange={(e) => setRewardTitle(e.target.value)}
              placeholder="e.g., Ice cream trip"
              className="sm:col-span-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              type="number"
              min={1}
              max={100000}
              required
              value={targetStars}
              onChange={(e) => setTargetStars(Number(e.target.value))}
              aria-label="Target stars"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-700">{rewardMsg ?? ''}</span>
            <button
              type="submit"
              className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Add Milestone
            </button>
          </div>
        </form>

        <ul className="mt-4 divide-y divide-slate-100">
          {overview.rewardMilestones.length === 0 ? (
            <li className="py-2 text-xs text-slate-500">No real-life reward milestones yet.</li>
          ) : (
            overview.rewardMilestones.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                <div>
                  <div className="font-medium text-slate-900">{m.title}</div>
                  <div className="text-xs text-slate-500">
                    Goal: {m.targetStars} ⭐ ·{' '}
                    {m.claimedAt
                      ? `Claimed ${new Date(m.claimedAt).toLocaleDateString()}`
                      : m.canClaim
                        ? 'Ready to claim!'
                        : `${Math.max(0, m.targetStars - overview.student.totalStarsEarned)} ⭐ to go`}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {m.claimedAt === null && (
                    <button
                      type="button"
                      onClick={() => void handleClaimReward(m.id, !m.canClaim)}
                      className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-200"
                    >
                      Mark Claimed
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDeleteReward(m.id)}
                    className="text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      </section>

      {/* 3. Pair Child's Device & PIN Reset */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Pair Child&apos;s Device</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Generate a single-use 15-minute link that signs in{' '}
            <strong>{overview.student.displayName}</strong> directly on a tablet or laptop.
          </p>
          <button
            type="button"
            onClick={() => void handlePairDevice()}
            className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Pair Child&apos;s Device (15-Min Link)
          </button>

          {pairUrl && (
            <div className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50 p-3">
              <div className="break-all font-mono text-xs text-indigo-950">{pairUrl}</div>
              <div className="mt-2 flex items-center justify-between text-xs text-indigo-700">
                <span>
                  Expires:{' '}
                  {pairExpiresAt ? new Date(pairExpiresAt).toLocaleTimeString() : '15 min'}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyPairUrl()}
                  className="rounded bg-indigo-600 px-2.5 py-1 font-semibold text-white"
                >
                  {pairCopied ? 'Copied!' : 'Copy Link'}
                </button>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={(e) => void handleResetPin(e)} className="border-t border-slate-100 pt-4">
          <h4 className="text-sm font-semibold text-slate-900">
            Reset 4-Digit Student PIN (Code: {overview.student.studentCode})
          </h4>
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="New 4-digit PIN"
              aria-label="New 4-digit PIN"
              className="w-40 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-900"
            >
              Reset PIN
            </button>
          </div>
          {pinMsg && <p className="mt-1.5 text-xs font-medium text-emerald-700">{pinMsg}</p>}
        </form>
      </section>

      {/* 4. Reports, Invites & Add Student */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-5">
        <div>
          <h3 className="text-base font-semibold text-slate-900">Export &amp; Print Reports</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Download a formula-safe CSV spreadsheet or print a clean progress report.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={courseHref(`/api/dashboard/students/${encodeURIComponent(studentId)}/export.csv`, overview.courseId)}
              download
              className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Download CSV Report
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              Print Progress Report
            </button>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <h4 className="text-sm font-semibold text-slate-900">
            Invite Another Parent or Teacher (7-Day Code)
          </h4>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select
              aria-label="Invite role"
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as 'parent' | 'teacher')}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            >
              <option value="parent">Parent</option>
              <option value="teacher">Teacher</option>
            </select>
            <button
              type="button"
              onClick={() => void handleCreateInvite()}
              className="rounded-lg bg-slate-800 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-900"
            >
              Create Invite Code
            </button>
          </div>
          {inviteCode && (
            <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-slate-800">
              Single-use invite code: <strong>{inviteCode}</strong> (valid 7 days)
            </p>
          )}
        </div>

        <form
          onSubmit={(e) => void handleCreateStudent(e)}
          className="border-t border-slate-100 pt-4 space-y-2"
        >
          <h4 className="text-sm font-semibold text-slate-900">Add Another Student Profile</h4>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              required
              value={newStudentName}
              onChange={(e) => setNewStudentName(e.target.value)}
              placeholder="Student name"
              aria-label="New student name"
              className="flex-1 min-w-36 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              type="text"
              inputMode="numeric"
              required
              maxLength={4}
              value={newStudentPin}
              onChange={(e) => setNewStudentPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="4-digit PIN"
              aria-label="New student 4-digit PIN"
              className="w-28 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              Add Student
            </button>
          </div>
          {newStudentMsg && (
            <p className="text-xs font-medium text-emerald-700">{newStudentMsg}</p>
          )}
        </form>
      </section>
    </div>
  );
}
