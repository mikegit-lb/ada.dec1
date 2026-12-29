import Link from 'next/link';
import type { CourseManifest } from '@/content/courses/types';

export function CourseList({ courses, isDemo }: { courses: readonly CourseManifest[]; isDemo: boolean }) {
  return <main className="mx-auto max-w-4xl px-5 py-10">
    <h1 className="text-3xl font-bold">Your courses</h1>
    <p className="mt-2 text-slate-600">{isDemo ? 'Explore this course in demo mode.' : 'Choose a course to continue learning.'}</p>
    <div className="mt-6 grid gap-4 sm:grid-cols-2">{courses.map(course =>
      <Link key={course.id} href={`/courses/${encodeURIComponent(course.id)}`} className="rounded-2xl border bg-white p-5 shadow-sm hover:bg-indigo-50">
        <strong className="text-lg">{course.titleEn}</strong><span className="mt-1 block text-slate-600">{course.titleTr}</span>
      </Link>)}</div>
    {courses.length === 0 && <p className="mt-6">Ask your parent or teacher to enroll you in a course.</p>}
    <Link href="/" className="mt-6 inline-block text-indigo-700 underline">Home</Link>
  </main>;
}
