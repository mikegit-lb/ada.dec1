/* devcheck.js — on-device self check.
 * Open "🔎 Device check" in the footer to verify, on THIS device:
 * storage, recorded audio, offline cache, install (standalone) mode and network.
 * Copy the report to prove the app works on a real phone/tablet.
 */
(function () {
  function line(ok, label, detail) {
    return (ok === true ? '✅' : ok === false ? '❌' : '⚠️') + ' ' + label + (detail ? ' — ' + detail : '');
  }

  function manifests() {
    return (typeof window !== 'undefined' && window.AUDIO_MANIFESTS) ? window.AUDIO_MANIFESTS : {};
  }

  async function playTest() {
    try {
      const maps = manifests();
      const voices = Object.keys(maps);
      const phrase = voices.length ? Object.keys(maps[voices[0]])[0] : null;
      if (!phrase) return { ok: false, detail: 'no audio manifest' };
      const src = (typeof _lunaClipFor === 'function') ? _lunaClipFor(phrase) : maps[voices[0]][phrase];
      if (!src) return { ok: false, detail: 'no clip for the selected voice' };
      const audio = new Audio(src);
      const played = await new Promise(resolve => {
        let settled = false;
        const done = value => { if (!settled) { settled = true; resolve(value); } };
        audio.addEventListener('playing', () => done(true), { once: true });
        audio.addEventListener('error', () => done(false), { once: true });
        setTimeout(() => done(false), 5000);
        audio.play().catch(() => done(false));
      });
      return { ok: played, detail: played ? 'decoded "' + phrase + '"' : 'playback blocked or failed' };
    } catch (err) {
      return { ok: false, detail: String(err) };
    }
  }

  async function cacheTest() {
    try {
      if (!('caches' in window)) return { ok: null, detail: 'Cache API unavailable' };
      const names = await caches.keys();
      const name = names.find(n => n.startsWith('luna-a1'));
      if (!name) return { ok: false, detail: 'app not cached yet (visit online once)' };
      const cache = await caches.open(name);
      const keys = await cache.keys();
      return { ok: keys.length > 700, detail: keys.length + ' files in ' + name };
    } catch (err) {
      return { ok: null, detail: String(err) };
    }
  }

  async function swTest() {
    try {
      if (!('serviceWorker' in navigator)) return { ok: false, detail: 'no service worker support' };
      await Promise.race([navigator.serviceWorker.ready, new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 6000))]);
      return { ok: !!navigator.serviceWorker.controller, detail: navigator.serviceWorker.controller ? 'offline-ready' : 'registered, not yet controlling' };
    } catch (err) {
      return { ok: false, detail: String(err && err.message || err) };
    }
  }

  async function run() {
    const rows = [];
    const persistent = (typeof LunaStore !== 'undefined') && LunaStore.persistent;
    rows.push(line(persistent, 'Saving progress (localStorage)', persistent ? 'available' : 'blocked — progress kept in memory only'));

    const maps = manifests();
    const voices = Object.keys(maps);
    const clips = voices.length ? Object.keys(maps[voices[0]]).length : 0;
    rows.push(line(voices.length >= 2 && clips > 600, 'Recorded voice clips',
      clips + ' clips × ' + voices.length + ' voices (' + voices.join(', ') + ')'));

    const audio = await playTest();
    rows.push(line(audio.ok, 'Audio playback', audio.detail));

    const sw = await swTest();
    rows.push(line(sw.ok, 'Offline service worker', sw.detail));

    const cache = await cacheTest();
    rows.push(line(cache.ok, 'Offline cache', cache.detail));

    const installed = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    rows.push(line(installed, 'Installed app mode', installed ? 'standalone' : 'running in a browser tab'));

    rows.push(line(navigator.onLine, 'Network', navigator.onLine ? 'online' : 'offline (cached app still works)'));

    return { rows, installed, persistent, manifest: clips };
  }

  function report(rows) {
    return ['Luna\'s English Adventure — device check',
      'When: ' + new Date().toISOString(),
      'Device: ' + navigator.userAgent,
      'Screen: ' + screen.width + 'x' + screen.height + ' @' + (window.devicePixelRatio || 1) + 'x',
      ''].concat(rows).join('\n');
  }

  function show(results) {
    const text = report(results.rows);
    let modal = document.getElementById('devcheckModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'modal';
      modal.id = 'devcheckModal';
      document.body.appendChild(modal);
    }
    modal.innerHTML =
      '<div class="card" style="max-width:560px;text-align:left">' +
      '<h2 class="center">🔎 Device check</h2>' +
      '<p class="center muted">Run this on the device you use for lessons.</p>' +
      '<div id="devcheckRows" style="line-height:1.9;font-weight:700"></div>' +
      '<textarea id="devcheckText" class="write-box" style="margin-top:.8rem;height:7rem" readonly aria-label="Report text"></textarea>' +
      '<div class="row" style="justify-content:center;margin-top:.6rem">' +
      '<button class="btn" id="devcheckCopy" type="button">📋 Copy report</button>' +
      '<button class="btn ghost" id="devcheckClose" type="button">Close</button>' +
      '</div></div>';
    modal.classList.add('show');

    const container = modal.querySelector('#devcheckRows');
    results.rows.forEach(row => {
      const div = document.createElement('div');
      div.textContent = row;
      container.appendChild(div);
    });
    const box = modal.querySelector('#devcheckText');
    box.value = text;

    modal.querySelector('#devcheckClose').addEventListener('click', () => modal.classList.remove('show'));
    modal.querySelector('#devcheckCopy').addEventListener('click', async event => {
      const button = event.currentTarget;
      try {
        await navigator.clipboard.writeText(text);
        button.textContent = '✅ Copied!';
      } catch (err) {
        box.select();
        button.textContent = 'Select + copy the box above';
      }
      setTimeout(() => { button.textContent = '📋 Copy report'; }, 2500);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.getElementById('deviceCheckBtn');
    if (!button) return;
    button.addEventListener('click', async () => {
      button.disabled = true;
      button.textContent = '⏳ Checking…';
      try {
        show(await run());
      } finally {
        button.disabled = false;
        button.textContent = '🔎 Device check';
      }
    });
  });
})();
