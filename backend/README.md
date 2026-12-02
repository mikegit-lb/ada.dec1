# Luna's English Adventure — Neon backend (optional)

Parent/teacher **tracking backend** + dashboard. The course site itself works fully
offline; this backend only *receives* synced answers/progress so a parent or the
teacher/admin can watch simultaneously.

> ⚠️ This is a scaffold, ready to deploy. It is **not deployed yet** — it needs
> your Neon credentials + variables (below). Nothing here is wired into the static
> site by default (`SYNC_URL` in `app.js` is `null`).

---

## 1. Create the Neon database (free)

1. Go to https://neon.tech → **Create project** (free tier is fine).
2. From the dashboard copy the **connection string**:
   `postgresql://user:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require`
3. Create the tables:
   ```bash
   psql "YOUR_CONNECTION_STRING" -f schema.sql
   ```

## 2. Run the API

```bash
cd backend
npm install pg        # the only runtime dependency
$env:DATABASE_URL = "YOUR_CONNECTION_STRING"   # PowerShell
# or: export DATABASE_URL="..."                 # bash
$env:ADMIN_KEY = "pick-a-long-random-secret"
node server.mjs
```

API base: `http://localhost:8787`
- `GET  /api/health`
- `POST /api/sync`  — body: `{ student, answers: [...], topicsDone: [...], stars }`
- `GET  /api/students` — list students (requires `x-admin-key`)
- `GET  /api/student/:id/summary` — progress + mistakes summary (requires `x-admin-key`)
- `GET  /api/student/:id/mistakes?limit=50` — recent wrong answers (requires `x-admin-key`)

For **production**, deploy `server.mjs` to any Node host (Render, Railway, Fly.io)
or adapt it to a serverless function. Set the same env vars.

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

## 5. Local-first sync model

- ADA works offline → wrong answers/progress are recorded in the browser
  (`localStorage`) immediately.
- When a connection exists, the site can POST a batch to `/api/sync`
  (see the `SYNC_URL` hook in `assets/js/app.js`).
- Server resolves concurrent writes **last-write-wins** per answer event, so a
  tablet at home and the parent's phone both converge.
