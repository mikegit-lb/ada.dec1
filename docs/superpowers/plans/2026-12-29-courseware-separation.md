# Versioned Courseware Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Package the existing curriculum as versioned courseware, add student enrollments and course selection, and keep learner records isolated by course.

**Architecture:** Course metadata and content stay in source-controlled manifests that reference the existing typed catalogs. Manifest version is metadata only in this release; enrollments and course-specific activity reference a course ID and resolve its current manifest. Postgres stores enrollments and course IDs on course-specific records; API and UI flows resolve content through a registry and carry courseId through learning routes and sync writes. Existing /learn URLs continue to select the initial course.

**Tech Stack:** Next.js 15 App Router, React 19, strict TypeScript, Zod, Drizzle ORM, Neon Postgres, Vitest, Testing Library.

**Spec:** docs/superpowers/specs/2026-12-29-courseware-separation.md

## Global Constraints

- The initial course package ID is luna-a1-a2 and its manifest version is 1.
- Manifest version is metadata only in this release; enrollments and course activity reference course ID and resolve the current registered manifest.
- Course manifests and lesson data remain source-controlled TypeScript packages; no runtime CMS, billing, or marketplace is added.
- Postgres stores student enrollments and course IDs on course-specific records; package manifests own course metadata and content.
- Parents and teachers enroll only students linked to their account; students can access only their own enrollments.
- Demo mode can preview the initial registered course and keep practice local, but cannot persist course activity to Postgres.
- Existing learner URLs without courseId resolve to luna-a1-a2.
- Existing course-specific data is backfilled to luna-a1-a2; student-wide stars, XP, unlocks, and reward milestones remain global.
- The application uses Next.js 15 App Router, React 19, strict TypeScript, and Tailwind CSS v4.

## Review Focus

1. Unknown course IDs or content IDs must fail closed instead of falling back to another course; cover in Tasks 1 and 3.
2. Students and unrelated adults must not read or write another student's course records, and demo practice must not reach course-write APIs; cover in Tasks 2–4.
3. Matching topic IDs across two courses must create isolated progress, SRS, reflections, recordings, and assignments; cover in Task 3.
4. Offline replay must retain courseId and remain idempotent within that course; cover in Task 3.
5. Existing student rows and new student profiles must both receive luna-a1-a2, with existing progress preserved; cover in Tasks 2 and 3.

---

### Task 1: Define course package contracts and register the current curriculum

**Files:**
- Create: src/content/courses/types.ts
- Create: src/content/courses/registry.ts
- Create: src/content/courses/luna-a1-a2/manifest.ts
- Create: tests/unit/courseware-registry.test.ts
- Reference: src/content/grammar/index.ts
- Reference: src/content/vocabulary/index.ts
- Reference: src/content/reading/index.ts
- Reference: src/content/speaking/index.ts
- Reference: src/content/storybooks/index.ts

**Interfaces:**
- Produces: CourseTopicType = grammar | vocab | reading | speaking | books; CourseModule with id, topicType, titleEn, titleTr, order, and topicIds; CourseManifest with id, version, titleEn, titleTr, levels, and ordered modules.
- Produces: DEFAULT_COURSE_ID = luna-a1-a2; listCourses(): readonly CourseManifest[]; getCourseById(courseId: string): CourseManifest | undefined; resolveCourseTopic(courseId: string, topicType: CourseTopicType, topicId: string): CourseTopicSummary | undefined.
- CourseTopicSummary contains courseId, topicType, topicId, titleEn, and titleTr.

- [ ] Step 1: Write registry tests named “registers luna-a1-a2 version 1 with all current catalog modules”, “resolves each declared topic by course and stable ID”, and “returns undefined for unknown course and undeclared topic IDs”. Assert module order, catalog counts, and localized titles.
- [ ] Step 2: Run npm test -- tests/unit/courseware-registry.test.ts. Expected: the course package modules are missing.
- [ ] Step 3: Add the course types, the luna-a1-a2 manifest, and registry functions. Reference existing catalogs instead of copying lesson records.
- [ ] Step 4: Run npm test -- tests/unit/courseware-registry.test.ts tests/unit/grammar-full.test.ts tests/unit/reading-catalog.test.ts tests/unit/vocabulary-500.test.ts. Expected: PASS.
- [ ] Step 5: Commit the task as register the initial course package.

### Task 2: Add course enrollments and backfill the initial course

**Files:**
- Modify: src/db/schema.ts
- Create: drizzle/0001_courseware_enrollments.sql
- Modify: drizzle/meta/_journal.json
- Modify: src/lib/dashboard-service.ts
- Modify: src/app/api/dashboard/students/route.ts
- Modify: src/db/seed.ts
- Create: src/lib/courseware-service.ts
- Create: src/app/api/student/courses/route.ts
- Create: src/app/api/dashboard/students/[studentId]/courses/route.ts
- Modify: tests/unit/db-schema.test.ts
- Create: tests/unit/courseware-service.test.ts

**Interfaces:**
- Consumes: Task 1 getCourseById and CourseManifest types; existing requireAdult, requireStudent, and assertCanAccessStudent helpers.
- Produces: StudentCourseEnrollment with studentId, courseId, enrolledByUserId, and enrolledAt; listStudentCourses(db: DbClient, studentId: string): Promise<StudentCourseEnrollment[]>; enrollStudentInCourse(db: DbClient, actor: AdultActor, studentId: string, courseId: string, now?: Date): Promise<StudentCourseEnrollment>.
- POST /api/dashboard/students/[studentId]/courses accepts { courseId }; GET returns that linked student's registered enrollments. GET /api/student/courses returns the authenticated student's enrollments.

- [ ] Step 1: Write tests named “lists only registered course packages for a student”, “allows an adult to enroll only a linked student”, “rejects an unknown course ID”, and “enrolls a newly created and seeded student in luna-a1-a2”. Update the schema test to assert the enrollment composite key.
- [ ] Step 2: Run npm test -- tests/unit/courseware-service.test.ts tests/unit/db-schema.test.ts. Expected: enrollment schema and service are missing.
- [ ] Step 3: Add student_course_enrollments with composite primary key (studentId, courseId), nullable enrolledByUserId, and enrolledAt timestamp. Add migration 0001 that creates the table, enrolls every existing student in luna-a1-a2, and records the migration in drizzle/meta/_journal.json.
- [ ] Step 4: Implement listStudentCourses and enrollStudentInCourse. Validate course IDs through the registry and require adult-to-student access before writes.
- [ ] Step 5: Enroll newly created student profiles in luna-a1-a2 inside the existing student-creation transaction, and enroll seeded student profiles in src/db/seed.ts. Add the two API handlers with actor and ownership checks.
- [ ] Step 6: Run npm test -- tests/unit/courseware-service.test.ts tests/unit/db-schema.test.ts tests/unit/dashboard-mutations.test.ts. Expected: PASS.
- [ ] Step 7: Commit the task as add student course enrollments.

### Task 3: Scope learner records and offline writes to course IDs

**Files:**
- Modify: src/db/schema.ts
- Create: drizzle/0002_course_scoped_activity.sql
- Modify: drizzle/meta/_journal.json
- Modify: src/lib/progress-service.ts
- Modify: src/lib/dashboard-service.ts
- Modify: src/lib/offline-queue.ts
- Modify: src/lib/recorder.ts
- Modify: src/app/api/student/attempts/route.ts
- Modify: src/app/api/student/vocab-review/route.ts
- Modify: src/app/api/student/reading-reflection/route.ts
- Modify: src/app/api/recordings/route.ts
- Modify: src/app/api/dashboard/students/[studentId]/assignments/route.ts
- Modify: tests/unit/progress-sync.test.ts
- Create: tests/unit/course-scoped-progress.test.ts

**Interfaces:**
- Consumes: Task 1 resolveCourseTopic and Task 2 enrollment checks.
- Produces: Every course-specific write input and response includes courseId. Progress and assignment resolvers accept courseId before topicType/topicId; server writes reject a course the student is not enrolled in.
- Add courseId to topic_progress, attempt_events, vocab_srs, reading_reflections, speaking_recordings, and assignments. Keep student_unlocks, stars, XP, and reward milestones student-wide.

- [ ] Step 1: Write tests named “separates identical topic IDs by course”, “deduplicates attempt events per student and course”, “rejects writes to an unenrolled course”, “rejects unauthenticated course writes”, and “backfills existing activity to luna-a1-a2”. Assert rows and dashboard summaries never mix course IDs.
- [ ] Step 2: Run npm test -- tests/unit/course-scoped-progress.test.ts tests/unit/progress-sync.test.ts. Expected: courseId fields and isolation behavior are missing.
- [ ] Step 3: Add non-null course_id columns with default luna-a1-a2 to the six activity tables and backfill existing records. Replace topic-progress, vocabulary-SRS, and attempt-event uniqueness keys with course-aware keys, then record migration 0002 in drizzle/meta/_journal.json.
- [ ] Step 4: Add courseId to progress and reflection schemas, assignment validation, recording form metadata, and offline outbox payloads. Preserve client event idempotency within each course.
- [ ] Step 5: Update progress-service and dashboard-service queries, summaries, topic lookups, certificates, and assignment resolution to filter and resolve by courseId.
- [ ] Step 6: Run npm test -- tests/unit/course-scoped-progress.test.ts tests/unit/progress-sync.test.ts tests/unit/dashboard-mutations.test.ts tests/unit/recorder.test.ts tests/unit/offline-queue.test.ts. Expected: PASS.
- [ ] Step 7: Commit the task as scope progress by course.

### Task 4: Add course selection and course-aware learner and adult views

**Files:**
- Create: src/app/courses/page.tsx
- Create: src/app/courses/[courseId]/page.tsx
- Modify: src/app/page.tsx
- Modify: src/components/student/HomeHub.tsx
- Modify: src/components/student/StudentTopBar.tsx
- Modify: src/app/learn/grammar/page.tsx
- Modify: src/app/learn/grammar/[slug]/page.tsx
- Modify: src/app/learn/vocab/page.tsx
- Modify: src/app/learn/vocab/[setId]/page.tsx
- Modify: src/app/learn/reading/page.tsx
- Modify: src/app/learn/reading/[slug]/page.tsx
- Modify: src/app/learn/speaking/page.tsx
- Modify: src/app/learn/speaking/[ladderId]/page.tsx
- Modify: src/app/learn/books/page.tsx
- Modify: src/app/learn/books/[slug]/page.tsx
- Modify: src/components/dashboard/DashboardClient.tsx
- Modify: src/components/dashboard/FocusRewardsTab.tsx
- Create: tests/unit/courseware-ui.test.tsx
- Modify: tests/unit/vocab-pages.test.tsx
- Modify: tests/unit/grammar-ui.test.tsx
- Modify: tests/unit/reading-ui.test.tsx
- Modify: tests/unit/speaking-ui.test.tsx

**Interfaces:**
- Consumes: Task 1 course registry, Task 2 enrollment APIs, and Task 3 course-aware activity APIs.
- Produces: /courses lists a student's enrollments and offers the initial registered package in demo mode; /courses/[courseId] lists that package's modules and requires enrollment except for demo preview. Demo practice stays local and makes no course-write API requests. Existing /learn pages accept optional searchParams.courseId, default to luna-a1-a2, and pass courseId through lesson links and writes.
- Adult dashboard course selection and assignments are scoped to the selected student and course.

- [ ] Step 1: Write UI tests named “shows only the student's enrolled courses”, “previews the initial course locally in demo mode without course-write requests”, “defaults legacy /learn pages to luna-a1-a2”, and “filters adult overview and assignments to the selected course”.
- [ ] Step 2: Run npm test -- tests/unit/courseware-ui.test.tsx. Expected: course selection screens are missing.
- [ ] Step 3: Add student course list and course landing pages. Keep module content as existing typed catalog data reached through the selected manifest; let demo mode preview the initial package with existing local-only practice behavior.
- [ ] Step 4: Update existing learn pages and internal links to read and preserve courseId. When it is absent, resolve DEFAULT_COURSE_ID.
- [ ] Step 5: Add course selection and course assignment controls to the student and adult views. Ensure all authenticated lesson, SRS, reflection, recording, and assignment requests carry the selected courseId; demo practice does not call course-write APIs.
- [ ] Step 6: Run npm test -- tests/unit/courseware-ui.test.tsx tests/unit/vocab-pages.test.tsx tests/unit/grammar-ui.test.tsx tests/unit/reading-ui.test.tsx tests/unit/speaking-ui.test.tsx tests/unit/dashboard-ui.test.tsx. Expected: PASS.
- [ ] Step 7: Commit the task as add course selection to learner and adult views.

### Task 5: Document course packages and complete project verification

**Files:**
- Modify: README.md
- Modify: docs/DEPLOY-VERCEL-NEON.md
- Test: tests/unit/courseware-registry.test.ts
- Test: tests/unit/courseware-service.test.ts
- Test: tests/unit/course-scoped-progress.test.ts

**Interfaces:**
- Consumes: Tasks 1 through 4.
- Produces: documented course package conventions, enrollment behavior, default-course migration, and course-scoped activity semantics.

- [ ] Step 1: Document how to add a manifest under src/content/courses, declare modules and stable IDs, and validate the package. Explain that manifest version is metadata in this release and activity is not pinned to historical versions.
- [ ] Step 2: Document student enrollment, legacy URL behavior, and the default luna-a1-a2 backfill.
- [ ] Step 3: Run npm run check:all. Expected: content validation, typecheck, the complete Vitest suite, and production build all pass.
- [ ] Step 4: Review migration and API diffs for old-row preservation, course ownership checks, and rejection of unknown course IDs.
- [ ] Step 5: Commit the task as document versioned courseware.

