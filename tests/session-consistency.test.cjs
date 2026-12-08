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

test('audio player uses the natural voice and keeps a fallback', () => {
  assert.ok(audio.includes('function speak('), 'audio.js must define speak()');
  assert.ok(audio.includes('AUDIO_MANIFESTS'), 'audio.js should consult the voice manifest');
  assert.ok(audio.includes('speechSynthesis'), 'audio.js needs a browser-voice fallback');
  assert.ok(audio.includes('new Audio('), 'audio.js should play recorded files');
  assert.ok(audio.includes('en-US-AvaNeural'), 'the natural voice must be selected');
});

test('every spoken phrase has natural audio in both voices', () => {
  const manifestPath = path.join(ROOT, 'assets', 'audio', 'manifest.json');
  assert.ok(fs.existsSync(manifestPath), 'assets/audio/manifest.json missing — run npm run audio:build');
  const manifests = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const block = audio.match(/const LUNA_VOICES = \{([^}]+)\}/);
  assert.ok(block, 'LUNA_VOICES missing from audio.js');
  const voices = [...block[1].matchAll(/(?:'?)([A-Za-z]+)(?:'?)\s*:\s*'([^']+)'/g)].map(m => m[2]);
  assert.equal(voices.length, 2, 'expected a female and a male natural voice');
  const dataSay = [...html.matchAll(/data-say="([^"]+)"/g)].map(m => m[1]);
  voices.forEach(voice => {
    assert.ok(manifests[voice], `no audio rendered for ${voice}`);
    const phrases = Object.keys(manifests[voice]);
    assert.ok(phrases.length >= 800, `${voice}: expected 800+ phrases, found ${phrases.length}`);
    const missing = phrases.filter(p => !fs.existsSync(path.join(ROOT, manifests[voice][p])));
    assert.equal(missing.length, 0, `${voice} missing clips: ${missing.slice(0, 3).join(', ')}`);
    const noClip = dataSay.filter(p => !manifests[voice][p]);
    assert.equal(noClip.length, 0, `${voice} data-say phrases without audio: ${noClip.slice(0, 2).join(' | ')}`);
  });
});

test('navigation shows one topic at a time', () => {
  const router = read('assets/js/router.js');
  assert.ok(router.includes('is-active'), 'router should toggle an active section');
  assert.ok(router.includes('topicNav'), 'router should render the topic stepper');
  assert.ok(/index\.html|\/\*/.test(html), 'sanity');
  assert.ok(html.includes('id="topicNav"'), 'topic nav element missing');
  assert.ok(!/main>section:not\(\.hero\)\{content-visibility/.test(read('assets/css/styles.css')),
    'stale long-page content-visibility rule should be gone');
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
