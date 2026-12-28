# Versioned Courseware and Enrollment

**Date:** 2026-12-29  
**Status:** Plan basis  
**Repository:** C:/Users/MIKE/Documents/ADA/DEC 1

## Goal

Separate course definitions from the learner application and let a student or adult work with more than one independently enrolled course without mixing progress.

## Product decisions

- Course content remains source-controlled TypeScript packages. There is no in-app content authoring CMS, billing, or public course marketplace in this scope.
- The first package is course ID luna-a1-a2, version 1, wrapping the existing grammar, vocabulary, reading, speaking, storybook, and related catalog data.
- Manifest version is metadata only in this release; enrollments and course activity reference course ID and resolve the currently registered manifest.
- A course manifest declares its localized metadata, ordered modules, and stable content IDs. A registry validates and resolves these package references.
- Postgres stores student-course enrollments and the course ID on course-specific progress and activity rows. The package manifest remains the source of course metadata and content.
- Existing students are enrolled in luna-a1-a2 by migration. Newly created students receive that enrollment by default.
- Parents and teachers assign courses only to students linked to their adult account. Students can read only their own enrollments. Unauthenticated demo mode can preview the initial course package and keep practice local, but cannot persist course activity to Postgres.
- Course-specific records include topic progress, attempt events, vocabulary SRS, reading reflections, speaking recordings, and assignments. Student unlocks, stars, and reward milestones stay student-wide.
- Course selection uses /courses and courseId query parameters on existing /learn routes. Legacy /learn URLs without courseId continue to use luna-a1-a2.

## Global constraints

- The application uses Next.js 15 App Router, React 19, strict TypeScript, and Tailwind CSS v4.
- The initial course package ID is luna-a1-a2 and its manifest version is 1.
- Course manifests and lesson data remain source-controlled TypeScript packages; no runtime CMS, billing, or marketplace is added.
- Postgres stores student enrollments and course IDs on course-specific records; package manifests own course metadata and content.
- Existing course-specific data is backfilled to luna-a1-a2; student-wide stars, XP, unlocks, and reward milestones remain global.
- Parents and teachers enroll only students linked to their account; students can access only their own enrollments.
- Demo mode can preview the initial registered course and keep practice local, but cannot persist course activity to Postgres.

## Acceptance criteria

1. The existing curriculum resolves as a registered luna-a1-a2 version 1 course package.
2. A parent or teacher can enroll a linked student in any registered course package; students can list only their own enrolled courses.
3. A student can open an enrolled course and its modules; an unknown or unenrolled course cannot be opened or used for server writes. Demo mode can preview the initial course and keep practice local.
4. Course-specific progress, SRS, reflections, recordings, and assignments are isolated by course ID.
5. Existing records are backfilled to luna-a1-a2 without losing progress, activity, or assignment data.
6. New student profiles receive luna-a1-a2 automatically.
7. Existing routes and offline retries continue working with luna-a1-a2 as the default course.

## Out of scope

- Editing course content in the browser or database.
- School organization/class roster models, marketplace, billing, or course purchases.
- Moving global gamification balances or rewards into per-course storage.
- Pinning enrollments or activity to historical manifest versions.

