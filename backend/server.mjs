// ============================================================
// Luna's English Adventure — tracking API (Node + pg)
// Endpoints (all JSON, all require x-admin-key except /health and /sync):
//   GET  /api/health
//   POST /api/sync                      { student, answers[], topicsDone[], stars }
//   GET  /api/students
//   GET  /api/student/:id/summary
//   GET  /api/student/:id/mistakes?limit=50
// ============================================================
import http from 'node:http';
import { Pool } from 'pg';

const PORT = process.env.PORT || 8787;
const DATABASE_URL = process.env.DATABASE_URL;
const ADMIN_KEY = process.env.ADMIN_KEY || 'dev-key-change-me';

if (!DATABASE_URL) {
  console.error('FATAL: DATABASE_URL is not set. See backend/README.md.');
  process.exit(1);
}

const pool = new Pool({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } });

function json(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data));
}
function body(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', c => { raw += c; if (raw.length > 2e6) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch { reject(new Error('bad json')); } });
    req.on('error', reject);
  });
}
function pathId(url) {
  const m = url.match(/^\/api\/student\/(\d+)\/(summary|mistakes)$/);
  return m ? { id: Number(m[1]), kind: m[2] } : null;
}

const server = http.createServer(async (req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,x-admin-key' }); return res.end(); }

  try {
    if (url === '/api/health') return json(res, 200, { ok: true, service: 'luna-api' });

    if (url === '/api/sync' && req.method === 'POST') {
      const b = await body(req);
      const student = String(b.student || 'ADA');
      // upsert student
      const { rows: [st] } = await pool.query(
        'INSERT INTO students (name) VALUES ($1) ON CONFLICT DO NOTHING RETURNING id', [student]);
      const sid = st ? st.id : (await pool.query('SELECT id FROM students WHERE name=$1', [student])).rows[0].id;

      // answers
      if (Array.isArray(b.answers) && b.answers.length) {
        for (const a of b.answers) {
          await pool.query(
            'INSERT INTO answers (student_id, topic_id, question, correct, chosen, was_correct) VALUES ($1,$2,$3,$4,$5,$6)',
            [sid, a.topic || 'review', a.question, a.correct || '', a.chosen || null, !!(a.was_correct)]);
        }
      }
      // topics completed
      if (Array.isArray(b.topicsDone)) {
        for (const t of b.topicsDone) {
          await pool.query(
            `INSERT INTO progress (student_id, topic_id, completed) VALUES ($1,$2,TRUE)
             ON CONFLICT (student_id, topic_id) DO UPDATE SET completed=TRUE, updated_at=now()`,
            [sid, t]);
        }
      }
      // stars
      if (typeof b.stars === 'number') {
        await pool.query(
          `INSERT INTO stars (student_id, total) VALUES ($1,$2)
           ON CONFLICT (student_id) DO UPDATE SET total=EXCLUDED.total`, [sid, b.stars]);
      }
      await pool.query(`INSERT INTO sync_meta (student_id, last_sync) VALUES ($1, now())
                        ON CONFLICT (student_id) DO UPDATE SET last_sync=now()`, [sid]);
      return json(res, 200, { ok: true, student_id: sid });
    }

    // admin-guarded routes
    if (req.headers['x-admin-key'] !== ADMIN_KEY) {
      return json(res, 401, { error: 'unauthorized' });
    }
    if (url === '/api/students') {
      const { rows } = await pool.query(
        'SELECT s.id, s.name, COALESCE(st.total,0) AS stars, (SELECT COUNT(*) FROM progress p WHERE p.student_id=s.id AND p.completed) AS topics_done FROM students s LEFT JOIN stars st ON st.student_id=s.id ORDER BY s.id');
      return json(res, 200, { students: rows });
    }
    const pid = pathId(url);
    if (!pid) return json(res, 404, { error: 'not found' });
    if (pid.kind === 'summary') {
      const { rows: [st] } = await pool.query(
        `SELECT s.name, COALESCE(st.total,0) AS stars,
                COUNT(*) FILTER (WHERE p.completed) AS topics_done,
                COUNT(*) AS topics_total
           FROM students s
           LEFT JOIN stars st ON st.student_id = s.id
           LEFT JOIN progress p ON p.student_id = s.id
           WHERE s.id=$1 GROUP BY s.id, st.total`, [pid.id]);
      return json(res, 200, st || { error: 'no student' });
    }
    if (pid.kind === 'mistakes') {
      const { rows } = await pool.query(
        `SELECT id, topic_id, question, correct, chosen, was_correct, answered_at
           FROM answers WHERE student_id=$1 AND was_correct=FALSE
           ORDER BY answered_at DESC LIMIT 50`, [pid.id]);
      return json(res, 200, { mistakes: rows });
    }
    return json(res, 404, { error: 'not found' });
  } catch (e) {
    console.error(e);
    return json(res, 500, { error: e.message });
  }
});

server.listen(PORT, () => console.log(`Luna API listening on http://localhost:${PORT}`));
