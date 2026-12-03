// Luna's English Adventure — optional parent/teacher tracking API.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_BODY_BYTES = 1024 * 1024;
const MAX_BATCH_ITEMS = 200;
const TOPIC_ID = /^[a-z0-9][a-z0-9_-]{0,63}$/;

export async function readRegistryTopics() {
  const [source, registrySource] = await Promise.all([
    readFile(path.join(ROOT, 'assets/js/registry.js'), 'utf8'),
    import('node:vm')
  ]);
  const context = registrySource.default.createContext({});
  registrySource.default.runInContext(source, context);
  return registrySource.default.runInContext('TOPICS.map(t => ({id:t.id,title:t.title,module_no:t.mod,icon:t.icon}))', context);
}

export async function seedTopics(pool, topics) {
  topics ||= await readRegistryTopics();
  if (!Array.isArray(topics) || !topics.length) throw new Error('No course topics found');
  await pool.query(
    `INSERT INTO topics(id,title,module_no,icon)
     SELECT * FROM unnest($1::text[],$2::text[],$3::int[],$4::text[])
     ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,module_no=EXCLUDED.module_no,icon=EXCLUDED.icon`,
    [topics.map(t => t.id), topics.map(t => t.title), topics.map(t => t.module_no), topics.map(t => t.icon)]
  );
  return topics;
}

function json(res, code, data) {
  if (res.writableEnded) return;
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  });
  res.end(JSON.stringify(data));
}

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, 'request too large');
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    if (!value || Array.isArray(value) || typeof value !== 'object') throw new Error('object required');
    return value;
  } catch {
    throw new HttpError(400, 'invalid JSON');
  }
}

function validateSync(payload, topicIds) {
  const student = typeof payload.student === 'string' ? payload.student.trim() : 'ADA';
  if (!student || student.length > 80) throw new HttpError(400, 'invalid student');
  const answers = payload.answers === undefined ? [] : payload.answers;
  const topicsDone = payload.topicsDone === undefined ? [] : payload.topicsDone;
  if (!Array.isArray(answers) || answers.length > MAX_BATCH_ITEMS) throw new HttpError(400, 'invalid answers batch');
  if (!Array.isArray(topicsDone) || topicsDone.length > MAX_BATCH_ITEMS) throw new HttpError(400, 'invalid topicsDone batch');
  if (payload.stars !== undefined && (!Number.isSafeInteger(payload.stars) || payload.stars < 0)) throw new HttpError(400, 'invalid stars');

  const seen = new Set();
  const normalizedAnswers = answers.map(a => {
    if (!a || typeof a !== 'object' || typeof a.event_id !== 'string' || !a.event_id.trim() || a.event_id.length > 100 ||
        typeof a.topic !== 'string' || !TOPIC_ID.test(a.topic) || !topicIds.has(a.topic) ||
        typeof a.question !== 'string' || !a.question.trim() || a.question.length > 2000 ||
        typeof a.correct !== 'string' || a.correct.length > 500 ||
        (a.chosen !== null && a.chosen !== undefined && (typeof a.chosen !== 'string' || a.chosen.length > 500)) ||
        typeof a.was_correct !== 'boolean') throw new HttpError(400, 'invalid answer event');
    if (seen.has(a.event_id)) throw new HttpError(400, 'duplicate event id in batch');
    seen.add(a.event_id);
    return a;
  });
  if (topicsDone.some(id => typeof id !== 'string' || !TOPIC_ID.test(id) || !topicIds.has(id))) throw new HttpError(400, 'unknown completed topic');
  return { student, answers: normalizedAnswers, topicsDone: [...new Set(topicsDone)], stars: payload.stars };
}

async function inTransaction(pool, work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (rollbackError) { console.error('Rollback failed', rollbackError); }
    throw error;
  } finally {
    client.release();
  }
}

export function createApi({ pool, adminKey, topicIds, allowedOrigin = '*' }) {
  if (!pool || typeof pool.connect !== 'function') throw new TypeError('pool.connect is required');
  if (!adminKey) throw new TypeError('adminKey is required');
  const knownTopics = topicIds instanceof Set ? topicIds : new Set(topicIds || []);

  return http.createServer(async (req, res) => {
    const pathname = new URL(req.url || '/', 'http://localhost').pathname;
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
    if (req.method === 'OPTIONS') {
      res.writeHead(204, { 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type,x-admin-key' });
      return res.end();
    }
    try {
      if (pathname === '/api/health') {
        if (req.method !== 'GET') throw new HttpError(405, 'method not allowed');
        return json(res, 200, { ok: true, service: 'luna-api' });
      }
      if (pathname === '/api/sync') {
        if (req.method !== 'POST') throw new HttpError(405, 'method not allowed');
        const payload = validateSync(await readJson(req), knownTopics);
        const studentId = await inTransaction(pool, async client => {
          const { rows: [student] } = await client.query(
            `INSERT INTO students(name) VALUES($1) ON CONFLICT(name) DO UPDATE SET name=EXCLUDED.name RETURNING id`,
            [payload.student]
          );
          const sid = student.id;
          if (payload.answers.length) {
            const a = payload.answers;
            await client.query(
              `INSERT INTO answers(student_id,event_id,topic_id,question,correct,chosen,was_correct)
               SELECT $1,u.* FROM unnest($2::text[],$3::text[],$4::text[],$5::text[],$6::text[],$7::boolean[])
                 AS u(event_id,topic_id,question,correct,chosen,was_correct)
               ON CONFLICT(student_id,event_id) DO NOTHING`,
              [sid, a.map(x => x.event_id), a.map(x => x.topic), a.map(x => x.question), a.map(x => x.correct), a.map(x => x.chosen ?? null), a.map(x => x.was_correct)]
            );
          }
          if (payload.topicsDone.length) {
            await client.query(
              `INSERT INTO progress(student_id,topic_id,completed)
               SELECT $1,t.topic_id,TRUE FROM unnest($2::text[]) AS t(topic_id)
               ON CONFLICT(student_id,topic_id) DO UPDATE SET completed=TRUE,updated_at=now()`,
              [sid, payload.topicsDone]
            );
          }
          if (payload.stars !== undefined) {
            await client.query(
              `INSERT INTO stars(student_id,total) VALUES($1,$2)
               ON CONFLICT(student_id) DO UPDATE SET total=GREATEST(stars.total,EXCLUDED.total)`,
              [sid, payload.stars]
            );
          }
          await client.query(
            `INSERT INTO sync_meta(student_id,last_sync) VALUES($1,now())
             ON CONFLICT(student_id) DO UPDATE SET last_sync=now()`, [sid]
          );
          return sid;
        });
        return json(res, 200, { ok: true, student_id: studentId });
      }

      if (!['GET'].includes(req.method)) throw new HttpError(405, 'method not allowed');
      if (req.headers['x-admin-key'] !== adminKey) return json(res, 401, { error: 'unauthorized' });
      if (pathname === '/api/students') {
        const { rows } = await pool.query(
          `SELECT s.id,s.name,COALESCE(st.total,0) AS stars,
             (SELECT COUNT(*) FROM progress p WHERE p.student_id=s.id AND p.completed) AS topics_done
           FROM students s LEFT JOIN stars st ON st.student_id=s.id ORDER BY s.id`
        );
        return json(res, 200, { students: rows });
      }
      const m = pathname.match(/^\/api\/student\/(\d+)\/(summary|mistakes)$/);
      if (!m) return json(res, 404, { error: 'not found' });
      const [, idText, kind] = m, id = Number(idText);
      if (kind === 'summary') {
        const { rows: [summary] } = await pool.query(
          `SELECT s.name,COALESCE(st.total,0) AS stars,
             COUNT(*) FILTER (WHERE p.completed) AS topics_done,
             (SELECT COUNT(*) FROM topics) AS topics_total
           FROM students s LEFT JOIN stars st ON st.student_id=s.id
           LEFT JOIN progress p ON p.student_id=s.id
           WHERE s.id=$1 GROUP BY s.id,st.total`, [id]
        );
        if (!summary) return json(res, 404, { error: 'no student' });
        return json(res, 200, summary);
      }
      const query = new URL(req.url || '/', 'http://localhost').searchParams;
      const rawLimit = query.get('limit');
      const limit = rawLimit === null ? 50 : Number(rawLimit);
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new HttpError(400, 'limit must be an integer from 1 to 100');
      const { rows: [exists] } = await pool.query('SELECT id FROM students WHERE id=$1', [id]);
      if (!exists) return json(res, 404, { error: 'no student' });
      const { rows } = await pool.query(
        `SELECT id,topic_id,question,correct,chosen,was_correct,answered_at
         FROM answers WHERE student_id=$1 AND was_correct=FALSE
         ORDER BY answered_at DESC LIMIT $2`, [id, limit]
      );
      return json(res, 200, { mistakes: rows });
    } catch (error) {
      if (error instanceof HttpError) return json(res, error.status, { error: error.message });
      console.error('API request failed:', error);
      return json(res, 500, { error: 'internal server error' });
    }
  });
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is not set. See backend/README.md.');
  const adminKey = process.env.ADMIN_KEY;
  const host = process.env.HOST || '127.0.0.1';
  if (!adminKey) throw new Error('ADMIN_KEY is required to start the tracking API.');
  const { Pool } = await import('pg');
  const pool = new Pool({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
  const topics = await readRegistryTopics();
  await seedTopics(pool, topics);
  const server = createApi({ pool, adminKey, topicIds: topics.map(t => t.id) });
  const port = Number(process.env.PORT || 8787);
  server.listen(port, host, () => console.log(`Luna API listening on http://${host}:${port}`));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error('FATAL:', error.message); process.exitCode = 1; });
}