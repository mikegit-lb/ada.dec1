import { redirect } from 'next/navigation';
import { getDb } from '@/db';
import { getCurrentActor } from '@/lib/auth/session';
import { listStudentCourses } from '@/lib/courseware-service';
import { DEFAULT_COURSE_ID, listCourses } from '@/content/courses/registry';
import { CourseList } from '@/components/courses/CourseList';

export const dynamic = 'force-dynamic';
export default async function CoursesPage() {
  const actor = await getCurrentActor();
  if (actor?.kind === 'adult') redirect('/dashboard');
  const ids = actor ? new Set((await listStudentCourses(getDb(), actor.studentId)).map(row => row.courseId)) : new Set([DEFAULT_COURSE_ID]);
  return <CourseList courses={listCourses().filter(course => ids.has(course.id))} isDemo={!actor} />;
}
