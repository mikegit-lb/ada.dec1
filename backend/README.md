# Luna's English Adventure — Neon backend (optional)

Parent/teacher **tracking backend** + dashboard. The course site itself works fully
offline; this backend only *receives* synced answers/progress so a parent or the
teacher/admin can watch simultaneously.

> ⚠️ This is an optional development scaffold and is **not production-ready** — it needs
> your Neon credentials + variables (below). Nothing here is wired into the static
> site by default (`SYNC_URL` in `app.js` is `null`).

---

## 1. Create the Neon database (free)

1. Go to https://neon.tech → **Create project** (free tier is fine).
2. From the dashboard copy the **connection string**:
   `postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require`
3. Create the tables and seed the current course topics:
   ```bash
   psql "YOUR_CONNECTION_STRING" -f schema.sql
   ```

## 2. Run the API

```bash
cd backend
npm install           # install pg and create a local lockfile
$env:DATABASE_URL = "YOUR_CONNECTION_STRING"   # PowerShell
# or: export DATABASE_URL="..."                 # bash
$env:ADMIN_KEY = "pick-a-long-random-secret"
node server.mjs
```

API base: `http://localhost:8787`
- `GET  /api/health`
- `POST /api/sync`  — body: `{ student, answers: [{event_id,topic,question,correct,chosen,was_correct}], topicsDone: [...], stars }`
- `GET  /api/students` — list students (requires `x-admin-key`)
- `GET  /api/student/:id/summary` — progress + mistakes summary (requires `x-admin-key`)
- `GET  /api/student/:id/mistakes?limit=50` — recent wrong answers (requires `x-admin-key`)

At startup the API seeds/updates its `topics` table from `assets/js/registry.js`.
`/api/sync` uses bounded input validation, a transaction, bulk inserts and stable answer
event IDs so retries do not duplicate answer events. Star totals use the largest
observed value to avoid one older device lowering a newer total.

Do **not** expose this API publicly yet. Ingestion currently trusts the client-supplied
student name and progress; a random caller could forge records or impersonate a student.
Before public deployment add authenticated per-student identities/tokens, rate limiting,
origin policy, and appropriate retention controls. The admin key protects dashboard
read routes only; it is never embedded in the student course.

## 3. Open the dashboard

Open `dashboard.html` in a browser. By default it points at
`http://localhost:8787`; change `API_BASE` at the top of the file for production.
Enter the admin key (the same `ADMIN_KEY` you set on the server). The dashboard
shows: student list → progress per topic → recent mistakes (question, chosen,
correct, when).

## 4. Privacy notes

- Only a **parent or the teacher/admin** should hold `ADMIN_KEY`. ADA's course page
  has no tracking UI and never displays it.
- The dashboard is a plain static file; for real use put it behind the same API and
  protect it with the admin key (or add login).
- Data is stored per student; never put the admin key in the static site.
- Set a long random `ADMIN_KEY`; the service refuses to start without it.
- The API binds to `127.0.0.1` by default. Changing `HOST` to a public interface is
  not a substitute for securing ingestion.

## 5. Local-first sync model

- ADA works offline → wrong answers/progress are recorded in the browser
  (`localStorage`) immediately.
- Pending answer events live in `lunaSyncQueue` and stay there if the request fails.
- On successful sync the browser removes only the events included in that response;
  retrying an event is safe because `(student_id,event_id)` is unique.
- `SYNC_URL` remains `null` in `assets/js/app.js` until the owner configures a service.
