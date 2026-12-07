'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const app = read('assets/js/app.js');
const html = read('index.html');
const dataSource = read('assets/js/data.js');
const registrySource = read('assets/js/registry.js');
const context = vm.createContext({});
vm.runInContext(dataSource, context);
vm.runInContext(registrySource, context);
const topics = vm.runInContext('TOPICS', context);
const worksheets = vm.runInContext('WORKSHEET_TOPICS', context);

test('pending topics have vocabulary and quiz renderers', () => {
  for (const fragment of [
    "vocabGrid('pastVerbVocab',PAST_VERBS)", "quiz('pastQuiz',PAST_Q.concat(PAST_BE_Q)",
    "vocabGrid('healthVocab',HEALTH)", "quiz('healthQuiz',HEALTH_Q",
    "vocabGrid('ordinalVocab',ORDINALS)", "quiz('ordinalQuiz',ORDINALS_Q",
    "quiz('g20Quiz',G20_Q", "quiz('g21Quiz',G21_Q", "quiz('g22Quiz',G22_Q"
  ]) assert.ok(app.includes(fragment), `Missing renderer: ${fragment}`);
});

test('new pools feed hero aggregates and worksheets', () => {
  for (const name of ['PAST_VERBS', 'HEALTH', 'ORDINALS', 'PAST_Q', 'PAST_BE_Q', 'HEALTH_Q', 'ORDINALS_Q', 'G20_Q', 'G21_Q', 'G22_Q']) {
    const aggregate = name.endsWith('_Q') || name === 'PAST_Q' ? 'Q_SETS' : 'VOCAB_SETS';
    const match = app.match(new RegExp(`const ${aggregate}=\\[([^;]+)\\];`));
    assert.ok(match && match[1].split(',').includes(name), `${name} missing from ${aggregate}`);
  }
  for (const id of ['past', 'health', 'ordinals', 'g20', 'g21', 'g22']) {
    assert.ok(worksheets[id] && Array.isArray(worksheets[id].pool), `Missing worksheet ${id}`);
  }
});

test('section order follows the topic registry', () => {
  const structural = new Set(['welcome', 'coursemap', 'outline', 'module-m1', 'module-m2', 'module-m3', 'module-m4', 'module-m5', 'module-m6', 'module-m7']);
  const actual = [...html.matchAll(/<section id="([^"]+)"/g)].map(m => m[1])
    .filter(id => !structural.has(id));
  assert.deepEqual(actual, [...topics.map(t => t.id)]);
});

test('each registered topic has a completion path', () => {
  const completed = new Set([...app.matchAll(/markDone\('([^']+)'\)/g)].map(m => m[1]));
  const missing = topics.filter(t => !completed.has(t.id)).map(t => t.id);
  assert.deepEqual(Array.from(missing), []);
});

test('progress report and header renderer have separate names', () => {
  assert.equal((app.match(/function renderProgress\(/g) || []).length, 1);
  assert.ok(app.includes('function renderProgressReport('));
});

test('navigation scripts load as classic scripts', () => {
  for (const file of ['map-view.js', 'router.js', 'sidebar.js']) {
    assert.ok(html.includes(`<script src="assets/js/${file}"></script>`), `Missing script tag: ${file}`);
  }
  assert.ok(!/^\s*import\s/m.test(app), 'app.js must not use ESM imports in a classic script');
  assert.ok(html.indexOf('assets/js/router.js') < html.indexOf('assets/js/app.js'), 'router.js must load before app.js');
});
