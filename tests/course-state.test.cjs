'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(ROOT, 'assets/js/course-state.js'), 'utf8');
const context = vm.createContext({});
vm.runInContext(source, context);
const S = vm.runInContext('CourseState', context);
const topics = ['a', 'b', 'c', 'd', 'e', 'f'].map(id => ({ id }));

test('normalizeCompleted removes unknown, duplicate and non-string values', () => {
  assert.deepEqual(Array.from(S.normalizeCompleted(['b', 'ghost', 'b', 4, 'a'], topics)), ['b', 'a']);
  assert.deepEqual(Array.from(S.normalizeCompleted(null, topics)), []);
});

test('getProgress uses only registered topics and handles an empty registry', () => {
  assert.deepEqual({ ...S.getProgress(['a', 'b', 'ghost'], topics) }, { done: 2, total: 6, pct: 33 });
  assert.deepEqual({ ...S.getProgress(['a'], []) }, { done: 0, total: 0, pct: 0 });
});

test('buildDaily selects three fresh and two review topics when available', () => {
  const d = S.buildDaily({ date: 'today', doneIds: ['e', 'f'], topics, random: () => 0 });
  assert.deepEqual(Array.from(d.tasks), ['a', 'b', 'c', 'f', 'e']);
  assert.deepEqual(Array.from(d.status), [false, false, false, false, false]);
});

test('buildDaily backfills shortages and supports review-only days', () => {
  const partial = S.buildDaily({ date: 'today', doneIds: ['a'], topics, random: () => 0 });
  assert.equal(partial.tasks.length, 5);
  assert.equal(new Set(partial.tasks).size, 5);
  const all = S.buildDaily({ date: 'today', doneIds: topics.map(t => t.id), topics, random: () => 0 });
  assert.equal(all.tasks.length, 5);
  assert.equal(all.status.length, 5);
});

test('buildDaily handles tiny and empty courses without infinite loops', () => {
  const one = S.buildDaily({ date: 'today', doneIds: [], topics: topics.slice(0, 1), random: () => 0 });
  assert.deepEqual(Array.from(one.tasks), ['a']);
  assert.deepEqual(Array.from(one.status), [false]);
  assert.equal(S.buildDaily({ date: 'today', doneIds: [], topics: [] }).tasks.length, 0);
});

test('applyDailyActivity accepts legacy statuses and completes a repeated review task', () => {
  const daily = { date: 'today', tasks: ['a', 'b'], status: [1, 0], celebrated: false };
  const result = S.applyDailyActivity(daily, 'b');
  assert.equal(result.justCompleted, true);
  assert.equal(result.daily.celebrated, true);
  const repeat = S.applyDailyActivity(result.daily, 'b');
  assert.equal(repeat.justCompleted, false);
  assert.equal(repeat.daily.status[1], true);
});

test('getNextStreak preserves, increments and resets appropriately', () => {
  const started = { ...S.getNextStreak(null, 'today', 'yesterday') };
  assert.deepEqual(started, { count: 1, lastDate: 'today' });
  assert.deepEqual({ ...S.getNextStreak(started, 'today', 'yesterday') }, started);
  assert.deepEqual({ ...S.getNextStreak(started, 'tomorrow', 'today') }, { count: 2, lastDate: 'tomorrow' });
  assert.deepEqual({ ...S.getNextStreak({ count: 8, lastDate: 'old' }, 'today', 'yesterday') }, started);
});

test('createAdvanceGuard allows one pending advance and resets between items', () => {
  const gate = S.createAdvanceGuard();
  assert.equal(gate.tryStart(), true);
  assert.equal(gate.tryStart(), false);
  gate.reset();
  assert.equal(gate.tryStart(), true);
});

test('reset keys cover every progress store but not sound preferences', () => {
  for (const key of ['lunaStars', 'lunaDone', 'lunaStreak', 'lunaDaily', 'lunaMistakes', 'lunaWriting', 'lunaSyncQueue']) {
    assert.ok(S.RESET_KEYS.includes(key));
  }
  assert.equal(S.RESET_KEYS.includes('lunaSound'), false);
});
