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
  const actual = [...html.matchAll(/<section id="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(actual, ['welcome', 'coursemap', ...topics.map(t => t.id)]);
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
