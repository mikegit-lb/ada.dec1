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
    'assets/js/audio.js',
    'assets/js/devcheck.js',
    'assets/js/parent-report.js'
  ];
  const positions = order.map(file => html.indexOf(`<script src="${file}"></script>`));
  positions.forEach((pos, i) => assert.ok(pos >= 0, `missing script tag: ${order[i]}`));
  for (let i = 1; i < positions.length; i++) {
    assert.ok(positions[i - 1] < positions[i], `${order[i - 1]} must load before ${order[i]}`);
  }
});

test('audio player supports two voices and keeps a fallback', () => {
  assert.ok(audio.includes('function speak('), 'audio.js must define speak()');
  assert.ok(audio.includes('AUDIO_MANIFESTS'), 'audio.js should consult the voice manifests');
  assert.ok(audio.includes('speechSynthesis'), 'audio.js needs a browser-voice fallback');
  assert.ok(audio.includes('new Audio('), 'audio.js should play recorded files');
  assert.ok(html.includes('id="voiceBtn"'), 'voice switch button missing');
  assert.ok(/en_US-amy-medium/.test(audio) && /en_US-ryan-medium/.test(audio), 'both voices must be mapped');
});

test('every spoken phrase has audio in both voices', () => {
  const manifestPath = path.join(ROOT, 'assets', 'audio', 'manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'assets/audio/manifest.json missing — run npm run audio:build');
  const manifests = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const expectedVoices = ['en_US-amy-medium', 'en_US-ryan-medium'];
  expectedVoices.forEach(voice => assert.ok(manifests[voice], `missing voice map: ${voice}`));
  const phrases = Object.keys(manifests[expectedVoices[0]]).sort();
  expectedVoices.forEach(voice => {
    const got = Object.keys(manifests[voice]).sort();
    assert.deepEqual(got, phrases, `voice ${voice} phrase set differs`);
    const missing = phrases.filter(p => !fs.existsSync(path.join(ROOT, manifests[voice][p])));
    assert.equal(missing.length, 0, `missing ${voice} clips: ${missing.slice(0, 3).join(', ')}`);
  });
  const dataSay = [...html.matchAll(/data-say="([^"]+)"/g)].map(m => m[1]);
  const noClip = dataSay.filter(p => !manifests[expectedVoices[0]][p]);
  assert.equal(noClip.length, 0, `data-say phrases without audio: ${noClip.slice(0, 2).join(' | ')}`);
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

test('service worker precaches every audio clip', () => {
  const manifests = JSON.parse(read('assets/audio/manifest.json'));
  const allClips = new Set();
  Object.values(manifests).forEach(map => Object.values(map).forEach(rel => allClips.add(rel)));
  const sw = read('sw.js');
  assert.ok(sw.includes('assets/audio/files.js'), 'sw.js should import the audio file list');
  const filesSource = read('assets/audio/files.js');
  const filesMatch = filesSource.match(/self\.LUNA_AUDIO_FILES\s*=\s*(\[[\s\S]*\]);/);
  assert.ok(filesMatch, 'assets/audio/files.js missing LUNA_AUDIO_FILES');
  const files = new Set(JSON.parse(filesMatch[1]));
  assert.equal(files.size, allClips.size, 'precache list should match all audio files');
  [...allClips].forEach(rel => assert.ok(files.has(rel), 'not precached: ' + rel));
});
