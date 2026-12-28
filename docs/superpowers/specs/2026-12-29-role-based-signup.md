# Role-Based Signup and Student Activation

**Date:** 2026-12-29  
**Status:** Plan basis  
**Repository:** C:/Users/MIKE/Documents/ADA/DEC 1

## Goal

Give parents, teachers, and students distinct entry paths while preserving the current adult session model and adult-provisioned student accounts.

## Product decisions

- Parents can create a parent account with name, email, and password. A new parent signs in and uses the existing empty-dashboard flow to create the first student profile.
- Teacher registration requires an unused, unexpired teacher invite. The invite determines the role and links the teacher to its student; the registration request cannot choose the role. A wrong-role invite is rejected without consuming it. Teachers can continue to create additional student profiles using the existing dashboard flow.
- Student access remains child-friendly and email-free. A parent or teacher provisions the student profile; the student enters the existing Student Code and four-digit PIN or opens a 15-minute pairing link.
- The signup chooser has three clear paths. The student path explains activation and links to the existing student login and pairing flow.
- Parent registration is public. Teacher registration remains invitation-controlled. No email-delivery integration or school/class management system is added in this scope.
- Keep the existing bootstrap registration endpoint for initial setup and compatibility; new signup screens use the role-specific endpoints.

## Global constraints

- The application uses Next.js 15 App Router, React 19, strict TypeScript, and Tailwind CSS v4.
- Adult passwords use the existing scrypt hash; session tokens use SHA-256 hashes in Postgres; adult cookies are HttpOnly, Secure, and SameSite=Lax.
- Adult passwords are 8 to 128 characters; student PINs are exactly four numeric digits.
- Teacher invites are single-use and expire after seven days; student pairing links expire after 15 minutes.
- Teacher registration takes its role from a matching teacher invite; request payloads cannot select the assigned role.
- Parent signup uses the current email/password account model and adds no email-delivery provider.
- Student accounts remain email-free and adult-provisioned.

## Acceptance criteria

1. A parent can register with a normalized unique email, receive the existing adult session cookie, and reach the dashboard.
2. A teacher can register only with a valid teacher invite; the server sets the role from the invite and preserves the invited student relationship.
3. Expired, used, or wrong-role invites do not create an account or session.
4. The student path does not create an adult user or collect a student email. Existing code/PIN and pairing paths continue to work.
5. The parent dashboard can create the first student after registration, and the student can sign in with the resulting credentials.
6. Login pages link to the role chooser. Existing bootstrap and invite flows remain functional.

## Out of scope

- Public teacher registration without an invite or approval workflow.
- Student email/password accounts or unmediated student profile creation.
- School organizations, class rosters, billing, email verification, or a new authentication provider.

