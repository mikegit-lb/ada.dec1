import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApi, readRegistryTopics, seedTopics } from '../server.mjs';

const ADMIN = 'unit-test-secret';
const topics = [{ id: 'food', title: 'Food', module_no: 3, icon: '🍎' }, { id: 'g1', title: 'Grammar', module_no: 5, icon: '🔢' }];
const here = path.dirname(fileURLToPath(import.meta.url));

function makePool({ failAt } = {}) {
  const calls = [];
  let transaction = 0;
  const client = {
    async query(sql, params = []) {
      calls.push({ sql: sql.replace(/\s+/g, ' ').trim(), params });
      if (failAt && sql.includes(failAt)) throw new Error('simulated database failure');
      if (/INSERT INTO students/i.test(sql)) return { rows: [{ id: 12 }] };
      return { rows: [] };
    },
    release() { calls.push({ sql: 'RELEASE', params: [] }); }
  };
  return {
    calls,
    async connect() { return client; },
    async query(sql, params = []) {
      calls.push({ sql: sql.replace(/\s+/g, ' ').trim(), params });
      if (/SELECT s\.name/i.test(sql)) return { rows: [{ name: 'ADA', stars: 4, topics_done: 1, topics_total: 69 }] };
      if (/SELECT id FROM students/i.test(sql)) return { rows: [{ id: Number(params[0]) }] };
      if (/SELECT id,topic_id/i.test(sql)) return { rows: [] };
      if (/SELECT s\.id/i.test(sql)) return { rows: [] };
      return { rows: [] };
    },
    get transaction() { return transaction; },
    bump() { transaction++; }
  };
}

async function withApi(t, pool = makePool()) {
  const server = createApi({ pool, adminKey: ADMIN, topicIds: topics.map(t => t.id) });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  return { base: `http://127.0.0.1:${server.address().port}`, pool };
}

test('registry seeding reads all registered topics and uses an idempotent upsert', async () => {
  const registry = await readRegistryTopics();
  assert.equal(registry.length, 69);
  assert.ok(registry.some(t => t.id === 'past'));
  const calls = [];
  await seedTopics({ query: async (...args) => calls.push(args) }, registry);
  assert.equal(calls.length, 1);
  assert.match(calls[0][0], /ON CONFLICT\(id\) DO UPDATE/);
  assert.equal(calls[0][1][0].length, 69);
  assert.ok(calls[0][1][0].includes('health'));
});

test('dashboard renders database values with textContent and DOM nodes', async () => {
  const dashboard = await readFile(path.join(here, '..', 'dashboard.html'), 'utf8');
  assert.doesNotMatch(dashboard, /students\.map\(s\s*=>\s*`<tr/);
  assert.doesNotMatch(dashboard, /mistakes\.map\(m\s*=>\s*`<tr/);
  assert.match(dashboard, /td\.textContent\s*=/);
});

test('health route is public, reports JSON and rejects other methods', async t => {
  const { base } = await withApi(t);
  const response = await fetch(`${base}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, service: 'luna-api' });
  assert.equal((await fetch(`${base}/api/health`, { method: 'POST' })).status, 405);
});

test('sync creates/upserts one student, batches event IDs and commits atomically', async t => {
  const { base, pool } = await withApi(t);
  const payload = {
    student: 'ADA', stars: 8, topicsDone: ['food', 'g1'],
    answers: [{ event_id: 'event-a', topic: 'food', question: 'q', correct: 'a', chosen: 'b', was_correct: false }]
  };
  const response = await fetch(`${base}/api/sync`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, student_id: 12 });
  const sql = pool.calls.map(c => c.sql);
  assert.ok(sql[0] === 'BEGIN');
  assert.match(sql.find(s => /INSERT INTO students/.test(s)), /ON CONFLICT\(name\) DO UPDATE/);
  assert.match(sql.find(s => /INSERT INTO answers/.test(s)), /ON CONFLICT\(student_id,event_id\) DO NOTHING/);
  assert.match(sql.find(s => /INSERT INTO progress/.test(s)), /unnest\(\$2::text\[\]\)/);
  assert.ok(sql.includes('COMMIT'));
  assert.ok(!sql.includes('ROLLBACK'));
});

test('sync rolls back all writes on a database failure', async t => {
  const pool = makePool({ failAt: 'INSERT INTO progress' });
  const { base } = await withApi(t, pool);
  const response = await fetch(`${base}/api/sync`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ student: 'ADA', topicsDone: ['food'] }) });
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: 'internal server error' });
  const sql = pool.calls.map(c => c.sql);
  assert.ok(sql.includes('BEGIN'));
  assert.ok(sql.includes('ROLLBACK'));
  assert.ok(!sql.includes('COMMIT'));
});

test('sync rejects malformed JSON, unsupported methods and oversized requests', async t => {
  const { base } = await withApi(t);
  assert.equal((await fetch(`${base}/api/sync`, { method: 'GET' })).status, 405);
  assert.equal((await fetch(`${base}/api/sync`, { method: 'POST', body: '{' })).status, 400);
  assert.equal((await fetch(`${base}/api/sync`, { method: 'POST', body: 'x'.repeat(1024 * 1024 + 1) })).status, 413);
});

test('sync validates answer fields, known topics, bounded arrays, and stars', async t => {
  const { base } = await withApi(t);
  const cases = [
    { topicsDone: ['unknown'] }, { stars: -1 }, { stars: 1.2 },
    { answers: [{ event_id: 'x', topic: 'food', question: '', correct: '', chosen: null, was_correct: false }] },
    { answers: Array(201).fill({}) }
  ];
  for (const body of cases) {
    const response = await fetch(`${base}/api/sync`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    assert.equal(response.status, 400);
  }
});

test('duplicate event IDs in a batch are rejected before starting a transaction', async t => {
  const pool = makePool();
  const { base } = await withApi(t, pool);
  const answer = { event_id: 'repeat', topic: 'food', question: 'q', correct: 'a', chosen: 'b', was_correct: false };
  const response = await fetch(`${base}/api/sync`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ answers: [answer, answer] }) });
  assert.equal(response.status, 400);
  assert.equal(pool.calls.length, 0);
});

test('dashboard routes require the admin key and summary reports the course topic count', async t => {
  const { base, pool } = await withApi(t);
  assert.equal((await fetch(`${base}/api/students`)).status, 401);
  const response = await fetch(`${base}/api/student/12/summary`, { headers: { 'x-admin-key': ADMIN } });
  assert.equal(response.status, 200);
  const summary = await response.json();
  assert.equal(summary.topics_total, 69);
  assert.match(pool.calls.at(-1).sql, /SELECT COUNT\(\*\) FROM topics/);
});

test('mistake limits default to 50 and accept only integers 1 through 100', async t => {
  const { base, pool } = await withApi(t);
  const headers = { 'x-admin-key': ADMIN };
  assert.equal((await fetch(`${base}/api/student/12/mistakes`, { headers })).status, 200);
  assert.equal(pool.calls.at(-1).params[1], 50);
  assert.equal((await fetch(`${base}/api/student/12/mistakes?limit=1`, { headers })).status, 200);
  assert.equal(pool.calls.at(-1).params[1], 1);
  for (const limit of ['0', '101', '2.5', 'nope']) {
    assert.equal((await fetch(`${base}/api/student/12/mistakes?limit=${limit}`, { headers })).status, 400);
  }
});

test('missing students return 404 on summary and mistakes', async t => {
  const pool = makePool();
  pool.query = async (sql, params = []) => {
    pool.calls.push({ sql: sql.replace(/\s+/g, ' ').trim(), params });
    if (/SELECT s\.name/i.test(sql)) return { rows: [] };
    if (/SELECT id FROM students/i.test(sql)) return { rows: [] };
    return { rows: [] };
  };
  const { base } = await withApi(t, pool);
  const headers = { 'x-admin-key': ADMIN };
  assert.equal((await fetch(`${base}/api/student/999/summary`, { headers })).status, 404);
  assert.equal((await fetch(`${base}/api/student/999/mistakes`, { headers })).status, 404);
});