'use client';

import { useEffect, useState } from 'react';
import { StudentTopBar } from '@/components/student/StudentTopBar';
import { CertificatesView } from '@/components/student/CertificatesView';
import type { StudentProgressSnapshot } from '@/lib/gamification';

interface CertificatesProgressResponse {
  studentName?: string;
  starsBalance?: number;
  streakDays?: number;
  streakFreezeAvailable?: boolean;
  snapshot?: Partial<StudentProgressSnapshot>;
}

const EMPTY_SNAPSHOT: StudentProgressSnapshot = {
  grammarA1Completed: 0,
  grammarA2Completed: 0,
  grammarCompletedWorlds: [],
  grammarTotalCrowns: 0,
  vocabA1Mastered: 0,
  vocabTotalMastered: 0,
  vocabSetsStarted: 0,
  readingA1Completed: 0,
  readingA2Completed: 0,
  readingCompletedThemes: [],
  speakingRungsSaved: 0,
  speakingLaddersWithRecordings: 0,
  streakDays: 0,
  totalStarsEarned: 0,
  xp: 0,
};

export default function CertificatesPage() {
  const [isDemo, setIsDemo] = useState(true);
  const [studentName, setStudentName] = useState('Luna Explorer');
  const [stars, setStars] = useState(0);
  const [streakDays, setStreakDays] = useState(0);
  const [streakFreezeAvailable, setStreakFreezeAvailable] = useState(true);
  const [snapshot, setSnapshot] = useState<StudentProgressSnapshot>(EMPTY_SNAPSHOT);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/student/progress')
      .then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as CertificatesProgressResponse;
      })
      .then((data) => {
        if (cancelled || !data) return;
        setIsDemo(false);
        if (data.studentName) setStudentName(data.studentName);
        if (typeof data.starsBalance === 'number') setStars(data.starsBalance);
        if (typeof data.streakDays === 'number') setStreakDays(data.streakDays);
        if (typeof data.streakFreezeAvailable === 'boolean') {
          setStreakFreezeAvailable(data.streakFreezeAvailable);
        }
        if (data.snapshot) {
          setSnapshot({
            ...EMPTY_SNAPSHOT,
            ...data.snapshot,
          });
        }
      })
      .catch(() => {
        // Stay gracefully in demo mode
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#fffaf5] via-[#fdf4ff] to-[#f0f9ff] print:bg-white">
      <div className="print:hidden">
        <StudentTopBar
          studentName={isDemo ? undefined : studentName}
          stars={stars}
          streakDays={streakDays}
          streakFreezeAvailable={streakFreezeAvailable}
          isDemo={isDemo}
        />
      </div>
      <CertificatesView
        studentName={studentName}
        snapshot={snapshot}
        isDemo={isDemo}
      />
    </div>
  );
}
