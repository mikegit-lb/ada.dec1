# Deploying Luna's English Adventure (v3) to Vercel + Neon Postgres

This guide walks through provisioning Neon Serverless Postgres, running Drizzle migrations, seeding the first parent/teacher and student accounts, configuring Vercel environment variables and daily recording cleanup cron, and cutting over cleanly from the archived v2 `gh-pages` site.

---

## 1. Prerequisites

- Node.js 20+ (LTS) and npm
- A free [Neon Postgres](https://neon.tech) account
- A free [Vercel](https://vercel.com) account connected to this Git repository

---

## 2. Create the Neon Postgres Database

1. Sign in to Neon and click **New Project**.
2. Choose **PostgreSQL 16+**, select the region closest to your learners (e.g., `eu-central-1` for Turkey/Europe), and name the project `lunas-english-v3`.
3. Copy the **Pooled connection string** (`DATABASE_URL`), which looks like:
   ```text
   postgresql://neondb_owner:<password>@ep-xxxx-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require
   ```

---

## 3. Run Drizzle Migrations & Seed Initial Accounts

From your local repository root (with `.env.local` configured or env vars exported):

```powershell
# PowerShell example
$env:DATABASE_URL="postgresql://neondb_owner:<password>@<host>/neondb?sslmode=require"
$env:DATABASE_DRIVER="neon"

# 1. Apply the 15-table Drizzle SQL schema migration
npx drizzle-kit migrate

# 2. Seed initial Teacher/Parent + Student (Ada) accounts idempotently
$env:SEED_ADULT_EMAIL="teacher@example.com"
$env:SEED_ADULT_PASSWORD="ChooseAStrongPassword123!"
$env:SEED_ADULT_ROLE="teacher"
$env:SEED_ADULT_NAME="Teacher"
$env:SEED_STUDENT_NAME="Ada"
$env:SEED_STUDENT_CODE="ADA-2026"
$env:SEED_STUDENT_PIN="1234"
npm run db:seed
```

> **Alternative bootstrap via API:** If you skip `npm run db:seed`, set `BOOTSTRAP_ADMIN_SECRET` on Vercel and send a single `POST /api/auth/register` request with `{ email, password, displayName, role, bootstrapSecret }` while the `users` table is empty. Use this before public parent signup creates the first adult; after that the legacy endpoint requires a single-use invite code.

Parents can register at `/signup/parent` and add their first student in the dashboard. Teachers register at `/signup/teacher` with a seven-day, single-use teacher invite created for a linked student in Focus & Rewards. Students use `/signup/student` for instructions and sign in with their adult-provided code and PIN or an adult-generated 15-minute pairing link.

---

## 4. Configure Vercel Project & Environment Variables

1. In Vercel, click **Add New → Project** and import this repository (framework preset: **Next.js**).
2. Add the following **Environment Variables** for **Production** (and Preview if desired):

| Variable | Required | Value / Notes |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Pooled Neon Postgres connection string (`?sslmode=require`) |
| `DATABASE_DRIVER` | Yes | `neon` |
| `BOOTSTRAP_ADMIN_SECRET` | Yes | Strong random 32+ char secret (only accepted when `users` table is empty) |
| `CRON_SECRET` | Yes | Strong random 32+ char secret; Vercel automatically sends `Authorization: Bearer $CRON_SECRET` to cron endpoints |
| `AUDIO_STORAGE_DRIVER` | Yes | `neon` (stores private speaking clips in `speaking_audio_blobs`) |

3. Deploy the project and verify health:
   ```bash
   curl https://<your-app>.vercel.app/api/health
   # Expected: {"ok":true,"service":"luna-v3","timestamp":"..."}
   ```

---

## 5. Verify the 10-Day Automatic Voice Recording Cleanup Cron

`vercel.json` schedules daily cleanup at **03:00 UTC**:

```json
{
  "crons": [
    {
      "path": "/api/cron/cleanup-recordings",
      "schedule": "0 3 * * *"
    }
  ]
}
```

To verify manually after deployment:

```bash
curl -X POST https://<your-app>.vercel.app/api/cron/cleanup-recordings \
  -H "Authorization: Bearer $CRON_SECRET"
# Expected: {"ok":true,"purgedCount":0,"ranAt":"..."}
```

- Unauthenticated requests to `/api/cron/cleanup-recordings` always return `401 Unauthorized`.
- Every recording also runs opportunistic expiry cleanup on upload/list, hard-deleting raw `speaking_audio_blobs` bytes past 10 days while preserving student stars, XP, rung progress, and parent/teacher sticker notes.

---

## 6. Switching from Legacy v2 (`gh-pages`)

- The legacy static v2 A1 PWA is preserved at Git tag `v2-static-archive` and remains untouched on the `gh-pages` branch.
- Once your Vercel deployment is verified:
  1. Sign in as a parent/teacher at `/login`, confirm `/dashboard` loads your student, and test generating a 15-minute Device Pairing Link (`/pair/<token>`) on the learner's tablet/laptop.
  2. Point your custom domain (or share the new `https://<your-app>.vercel.app` bookmark) to Vercel.
  3. Optionally disable GitHub Pages in repository settings once everyone has moved to v3.
