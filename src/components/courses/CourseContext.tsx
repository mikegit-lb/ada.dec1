'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { DEFAULT_COURSE_ID } from '@/lib/course-navigation';
export { courseHref, courseStorageKey, DEFAULT_COURSE_ID } from '@/lib/course-navigation';

type CourseContextValue = { courseId: string; isDemo: boolean; studentId?: string };
const CourseContext = createContext<CourseContextValue>({ courseId: DEFAULT_COURSE_ID, isDemo: false });

export function CourseProvider({ courseId, isDemo, studentId, children }: CourseContextValue & { children: ReactNode }) {
  return <CourseContext.Provider value={{ courseId, isDemo, studentId }}>{children}</CourseContext.Provider>;
}
export function useCourse() { return useContext(CourseContext); }
