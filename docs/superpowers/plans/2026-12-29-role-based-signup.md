# Role-Based Signup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Add distinct parent, teacher-invite, and student-activation entry paths while retaining the current adult and student session model.

**Architecture:** Keep adult users and student profiles in their existing tables. Add a public parent-registration service and a teacher-registration service that validates a teacher invite server-side; student access continues through the existing code/PIN and pairing endpoints. Role-specific pages call those services through separate API routes.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Zod, Drizzle ORM, Neon Postgres, Vitest, Testing Library.

**Spec:** docs/superpowers/specs/2026-12-29-role-based-signup.md

## Global Constraints

- The application uses Next.js 15 App Router, React 19, strict TypeScript, and Tailwind CSS v4.
- Adult passwords use the existing scrypt hash; session tokens use SHA-256 hashes in Postgres; adult cookies are HttpOnly, Secure, and SameSite=Lax.
- Adult passwords are 8 to 128 characters; student PINs are exactly four numeric digits.
- Teacher invites are single-use and expire after seven days; student pairing links expire after 15 minutes.
- Teacher registration takes its role from a matching teacher invite; request payloads cannot select the assigned role.
- Student accounts remain email-free and adult-provisioned.
- Parent signup uses the current email/password account model and adds no email-delivery provider.

## Review Focus

1. Normalized duplicate parent emails must return 409 without creating a second user or session; cover in Task 1.
2. A submitted role value must not elevate a parent registration to teacher; cover in Task 1.
3. Expired, used, and parent-role invites must fail teacher registration without consuming a valid invite or creating a session; cover in Task 1.
4. Malformed signup payloads must not mutate accounts, public signup remains rate-limited, and student sessions must not access adult dashboard routes; cover in Tasks 1 and 2.
5. A newly registered parent with no students must still be able to create the first student from the dashboard; cover in Task 2.

---

### Task 1: Add role-specific registration services and API routes

**Files:**
- Modify: src/lib/auth/pairing-service.ts
- Create: src/app/api/auth/parent/register/route.ts
- Create: src/app/api/auth/teacher/register/route.ts
- Keep compatible: src/app/api/auth/register/route.ts
- Modify: tests/unit/auth-routes.test.ts
- Create: tests/unit/role-registration.test.ts

**Interfaces:**
- Consumes: DbClient, createAdultSession, setSessionCookie, current rate-limit helpers, and inviteCodes/studentGuardians schema.
- Produces: AdultRegistrationResult with user { id, email, role, displayName }, rawToken, and expiresAt; registerParentAccount(db: DbClient, rawInput: unknown, now?: Date): Promise<AdultRegistrationResult>; registerTeacherFromInvite(db: DbClient, rawInput: unknown, now?: Date): Promise<AdultRegistrationResult>.
- Parent input contains displayName, email, and password only. Teacher input contains displayName, email, password, and inviteCode only.

- [ ] Step 1: Write service tests named “creates a normalized parent account with a server-assigned parent role”, “rejects a duplicate parent email with 409”, “creates a teacher only from a matching single-use invite”, and “rejects a parent invite without consuming it”. Assert account role, normalized email, guardian link, invite use time, and session result.
- [ ] Step 2: Run npm test -- tests/unit/role-registration.test.ts. Expected: the new service imports or behaviors are missing.
- [ ] Step 3: Implement registerParentAccount and registerTeacherFromInvite in src/lib/auth/pairing-service.ts. Share password hashing and session creation with the existing adult flow; in one database transaction, accept only an unused, unexpired teacher invite, consume it, and insert the user/link. Reject a parent-role invite without consuming it.
- [ ] Step 4: Add POST handlers for the parent and teacher endpoints. Apply the existing request validation, rate limiting, error response, and session-cookie patterns. Keep the existing bootstrap endpoint behavior.
- [ ] Step 5: Add route tests for malformed input, 429 throttling, wrong-role/expired/reused teacher invites, and ensuring student sessions cannot access adult dashboard routes.
- [ ] Step 6: Run npm test -- tests/unit/role-registration.test.ts tests/unit/auth-routes.test.ts. Expected: PASS.
- [ ] Step 7: Commit the task as add role-specific signup services.

### Task 2: Add the three signup paths to the UI

**Files:**
- Create: src/app/signup/page.tsx
- Create: src/app/signup/parent/page.tsx
- Create: src/app/signup/teacher/page.tsx
- Create: src/app/signup/student/page.tsx
- Modify: src/app/login/page.tsx
- Modify: src/app/play-login/page.tsx
- Modify: tests/unit/dashboard-ui.test.tsx
- Create: tests/unit/signup-pages.test.tsx

**Interfaces:**
- Consumes: Task 1 registration endpoints; existing /play-login and /pair/[token] student access; existing DashboardClient first-student onboarding.
- Produces: a role chooser with links to parent registration, teacher invite registration, and student activation; successful adult registration redirects to /dashboard.

- [ ] Step 1: Write UI tests named “shows parent, teacher, and student paths”, “posts parent fields to the parent registration endpoint”, “requires a teacher invite and posts to the teacher endpoint”, and “routes student activation to code/PIN login and pairing help”. Assert form validation, error display, and successful navigation.
- [ ] Step 2: Run npm test -- tests/unit/signup-pages.test.tsx. Expected: the signup pages and links are missing.
- [ ] Step 3: Build the role chooser and parent/teacher forms. Do not put a role selector in either form; the endpoint owns the role decision.
- [ ] Step 4: Add a student activation page that explains adult-created student profiles and links to the existing code/PIN and pairing flows. Keep the student email-free.
- [ ] Step 5: Link adult login and student login pages back to the role chooser. Add a dashboard regression test proving a parent with zero linked students can create the first student and see its Student Code.
- [ ] Step 6: Run npm test -- tests/unit/signup-pages.test.tsx tests/unit/dashboard-ui.test.tsx. Expected: PASS.
- [ ] Step 7: Commit the task as add role-based signup screens.

### Task 3: Update onboarding documentation and run auth regression checks

**Files:**
- Modify: README.md
- Modify: docs/DEPLOY-VERCEL-NEON.md

- Test: tests/unit/auth-routes.test.ts
- Test: tests/unit/auth-rbac.test.ts

**Interfaces:**
- Consumes: Tasks 1 and 2 routes and screens.
- Produces: setup instructions that distinguish public parent signup, teacher invite signup, student activation, and the retained bootstrap path.

- [ ] Step 1: Update local and deployment instructions with the three signup paths, teacher invite requirements, and adult-provisioned student activation. Keep bootstrap-secret setup documented for initial administration.
- [ ] Step 2: Run npm test -- tests/unit/role-registration.test.ts tests/unit/signup-pages.test.tsx tests/unit/auth-routes.test.ts tests/unit/auth-rbac.test.ts tests/unit/dashboard-ui.test.tsx. Expected: PASS.
- [ ] Step 3: Run npm run typecheck and npm run build. Expected: both exit successfully.
- [ ] Step 4: Review the diff to confirm no email-delivery configuration, student email field, or public teacher role assignment was introduced.
- [ ] Step 5: Commit the task as document account onboarding.

