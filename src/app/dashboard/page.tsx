import { redirect } from 'next/navigation';
import { getDb } from '@/db';
import { getCurrentActor } from '@/lib/auth/session';
import {
  getStudentDashboardOverview,
  getStudentMistakes,
  listGuardianStudents,
} from '@/lib/dashboard-service';
import { DashboardClient } from '@/components/dashboard/DashboardClient';
import { listCourses } from '@/content/courses/registry';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const db = getDb();
  const actor = await getCurrentActor(db);

  if (actor === null) {
    redirect('/login');
  }
  if (actor.kind === 'student') {
    redirect('/');
  }

  const studentsList = await listGuardianStudents(db, actor.userId);
  const firstStudent = studentsList[0];

  const [initialOverview, initialMistakes] = firstStudent
    ? await Promise.all([
        getStudentDashboardOverview(db, firstStudent.id),
        getStudentMistakes(db, firstStudent.id, { limit: 50 }),
      ])
    : [null, []];

  return (
    <DashboardClient
      adult={{
        userId: actor.userId,
        displayName: actor.displayName,
        email: actor.email,
        role: actor.role,
      }}
      initialStudents={studentsList}
      initialOverview={initialOverview}
      initialMistakes={initialMistakes}
      availableCourses={listCourses().map(course => ({ id: course.id, titleEn: course.titleEn }))}
    />
  );
}
