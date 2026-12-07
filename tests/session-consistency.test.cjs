'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
const html = read('index.html');
const app = read('assets/js/app.js');
const storage = read('assets/js/storage.js');
const audio = read('assets/js/audio.js');

test('storage helper defines a memory fallback', () => {
  assert.ok(storage.includes('const LunaStore'), 'LunaStore missing');
  assert.ok(/catch\s*\(/.test(storage), 'storage needs a try/catch fallback');
  assert.ok(app.includes('LunaStore'), 'app.js should use LunaStore when present');
});

test('scripts load in dependency order', () => {
  const order = [
    'assets/js/storage.js',
    'assets/js/app.js',
    'assets/audio/manifest.js',
    'assets/js/audio.js'
  ];
  const positions = order.map(file => html.indexOf(`<script src="${file}"></script>`));
  positions.forEach((pos, i) => assert.ok(pos >= 0, `missing script tag: ${order[i]}`));
  for (let i = 1; i < positions.length; i++) {
    assert.ok(positions[i - 1] < positions[i], `${order[i - 1]} must load before ${order[i]}`);
  }
});

test('audio player uses recorded audio and keeps a fallback', () => {
  assert.ok(audio.includes('function speak('), 'audio.js must define speak()');
  assert.ok(audio.includes('AUDIO_MANIFEST'), 'audio.js should consult the manifest');
  assert.ok(audio.includes('speechSynthesis'), 'audio.js needs a browser-voice fallback');
  assert.ok(audio.includes('new Audio('), 'audio.js should play recorded files');
});

test('reset clears every progress store', () => {
  assert.ok(app.includes('RESET_KEYS'), 'reset should use CourseState.RESET_KEYS');
  assert.ok(!/RESET_KEYS\.forEach\(k=>localStorage\.removeItem\(k\)\)/.test(app),
    'reset must not touch localStorage directly (breaks the memory fallback)');
});

test('PWA manifest and service worker are wired up', () => {
  assert.ok(html.includes('rel="manifest"'), 'manifest link missing');
  assert.ok(html.includes('serviceWorker'), 'service worker registration missing');
  assert.ok(fs.existsSync(path.join(ROOT, 'manifest.webmanifest')), 'manifest.webmanifest missing');
  assert.ok(fs.existsSync(path.join(ROOT, 'sw.js')), 'sw.js missing');
});

test('learner profile and certificate personalization are wired', () => {
  assert.ok(html.includes('assets/js/profile.js'), 'profile script missing');
  assert.ok(html.includes('data-learner-name'), 'welcome should greet the learner by name');
  assert.ok(html.includes('id="namePill"'), 'name editor button missing');
  assert.ok(app.includes("LunaStore.get('lunaName'"), 'certificate should reuse the saved name');
});

test('device self-check and content approval flow are wired', () => {
  assert.ok(html.includes('id="deviceCheckBtn"'), 'device check button missing');
  assert.ok(html.includes('assets/js/devcheck.js'), 'devcheck script missing');
  assert.ok(fs.existsSync(path.join(ROOT, 'docs', 'content-approval.json')), 'approval file missing');
  assert.ok(fs.existsSync(path.join(ROOT, 'docs', 'content-review.md')), 'review sheet missing');
});

test('recorded audio covers the full course', () => {
  const manifestPath = path.join(ROOT, 'assets', 'audio', 'manifest.js');
  assert.ok(fs.existsSync(manifestPath), 'assets/audio/manifest.js missing — run npm run audio:build');
  const source = fs.readFileSync(manifestPath, 'utf8');
  const match = source.match(/const AUDIO_MANIFEST\s*=\s*(\{[\s\S]*\});/);
  assert.ok(match, 'AUDIO_MANIFEST object missing');
  const manifest = JSON.parse(match[1]);
  const entries = Object.entries(manifest);
  assert.ok(entries.length >= 600, `expected at least 600 recorded phrases, found ${entries.length}`);
  const missing = entries.filter(([, rel]) => !fs.existsSync(path.join(ROOT, rel)));
  assert.equal(missing.length, 0, `missing audio files: ${missing.slice(0, 5).map(([p]) => p).join(', ')}`);

  // Offline audio: the service worker must precache every clip.
  const sw = read('sw.js');
  assert.ok(sw.includes('assets/audio/files.js'), 'sw.js should import the audio file list');
  const filesSource = read('assets/audio/files.js');
  const filesMatch = filesSource.match(/self\.LUNA_AUDIO_FILES\s*=\s*(\[[\s\S]*\]);/);
  assert.ok(filesMatch, 'assets/audio/files.js missing LUNA_AUDIO_FILES');
  const files = JSON.parse(filesMatch[1]);
  assert.equal(files.length, entries.length, 'audio file list should match the manifest');
});
