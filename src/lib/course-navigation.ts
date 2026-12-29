export const DEFAULT_COURSE_ID = 'luna-a1-a2';
export function courseHref(path: string, courseId: string): string {
  if (courseId === DEFAULT_COURSE_ID) return path;
  return `${path}${path.includes('?') ? '&' : '?'}courseId=${encodeURIComponent(courseId)}`;
}
export function courseStorageKey(key: string, courseId: string, studentId?: string): string {
  if (studentId) return `${key}:${courseId}:student:${studentId}`;
  return courseId === DEFAULT_COURSE_ID ? key : `${key}:${courseId}`;
}
