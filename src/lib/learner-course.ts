import { getDb } from '@/db';
import { getCurrentActor } from '@/lib/auth/session';
import { AuthError } from '@/lib/auth/rbac';
import { assertStudentEnrolled } from '@/lib/courseware-service';
import { DEFAULT_COURSE_ID, getCoursePackage } from '@/content/courses/registry';
import { notFound } from 'next/navigation';

export async function getLearnerCourse(courseId: string = DEFAULT_COURSE_ID) {
  const course = getCoursePackage(courseId);
  if (!course) throw new AuthError(404, 'Course not found');
  const actor = await getCurrentActor();
  if (!actor) {
    if (courseId !== DEFAULT_COURSE_ID) throw new AuthError(403, 'Course requires enrollment');
    return { course, isDemo: true, studentId: undefined };
  }
  if (actor.kind !== 'student') throw new AuthError(403, 'Student account required');
  await assertStudentEnrolled(getDb(), actor.studentId, courseId);
  return { course, isDemo: false, studentId: actor.studentId };
}

export async function getCourseForPage(courseId?: string) {
  try { return await getLearnerCourse(courseId); }
  catch (error) {
    if (error instanceof AuthError && (error.status === 403 || error.status === 404)) notFound();
    throw error;
  }
}
