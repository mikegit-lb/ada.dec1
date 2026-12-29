import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { CourseList } from '@/components/courses/CourseList';
import { CourseModules } from '@/components/courses/CourseModules';
import { getCourseById } from '@/content/courses/registry';
import { courseHref, courseStorageKey } from '@/components/courses/CourseContext';

afterEach(cleanup);

describe('course selection', () => {
  it('shows only the student courses supplied by enrollment', () => {
    const course = getCourseById('luna-a1-a2')!;
    render(<CourseList courses={[course]} isDemo={false} />);
    expect(screen.getByRole('link', { name: /Luna’s English Adventure/i })).toHaveAttribute('href', '/courses/luna-a1-a2');
    expect(screen.queryByText('Unenrolled course')).not.toBeInTheDocument();
  });
  it('previews the initial course and links its modules with the selected course', () => {
    const course = getCourseById('luna-a1-a2')!;
    render(<CourseModules course={course} isDemo={true} />);
    expect(screen.getByText(/demo/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /grammar/i })).toHaveAttribute('href', '/learn/grammar?courseId=luna-a1-a2');
  });
  it('defaults legacy learner links to the initial course and preserves other course IDs', () => {
    expect(courseHref('/learn/grammar', 'luna-a1-a2')).toBe('/learn/grammar');
    expect(courseHref('/learn/grammar', 'course-two')).toBe('/learn/grammar?courseId=course-two');
  });
  it('keeps local lesson progress separate for students sharing a device', () => {
    expect(courseStorageKey('progress', 'luna-a1-a2', 'student-one')).not.toBe(courseStorageKey('progress', 'luna-a1-a2', 'student-two'));
    expect(courseStorageKey('progress', 'luna-a1-a2', 'student-one')).not.toBe(courseStorageKey('progress', 'luna-a1-a2'));
  });
});
