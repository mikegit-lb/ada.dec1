import { notFound } from 'next/navigation';
import { AuthError } from '@/lib/auth/rbac';
import { getLearnerCourse } from '@/lib/learner-course';
import { CourseModules } from '@/components/courses/CourseModules';

export default async function CoursePage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  try {
    const { course, isDemo } = await getLearnerCourse(courseId);
    return <CourseModules course={course.manifest} isDemo={isDemo} />;
  } catch (error) {
    if (error instanceof AuthError && (error.status === 403 || error.status === 404)) notFound();
    throw error;
  }
}
