/* audio.js — real recorded-ish neural audio for the course.
 * Loaded after app.js so its speak() replaces the browser-voice version.
 * Falls back to speechSynthesis for any phrase not in AUDIO_MANIFEST.
 */

const _lunaAudioCache = new Map();
let _lunaCurrentAudio = null;
let _lunaRate = 1;

(function initSpeedControl() {
  const RATES = [1, 0.75, 0.5];
  const LABELS = { 1: '🐇 1×', 0.75: '🐢 0.75×', 0.5: '🐌 0.5×' };
  const saved = (typeof LunaStore !== 'undefined') ? LunaStore.get('lunaRate', 1) : 1;
  if (RATES.includes(saved)) _lunaRate = saved;

  function apply() {
    _lunaAudioCache.forEach(audio => { audio.playbackRate = _lunaRate; });
    const btn = document.getElementById('speedBtn');
    if (btn) btn.textContent = LABELS[_lunaRate] || '🐇 1×';
  }

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('speedBtn');
    apply();
    if (!btn) return;
    btn.addEventListener('click', () => {
      const next = RATES[(RATES.indexOf(_lunaRate) + 1) % RATES.length];
      _lunaRate = next;
      if (typeof LunaStore !== 'undefined') LunaStore.set('lunaRate', next);
      apply();
    });
  });
})();

function _lunaBrowserSpeak(text) {
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = 0.9 * _lunaRate;
    u.pitch = 1.1;
    speechSynthesis.speak(u);
  } catch (err) { /* no speech support */ }
}

function speak(text) {
  const phrase = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!phrase) return;

  const src = (typeof AUDIO_MANIFEST !== 'undefined' && AUDIO_MANIFEST)
    ? AUDIO_MANIFEST[phrase]
    : null;

  if (src) {
    try {
      if (_lunaCurrentAudio) {
        _lunaCurrentAudio.pause();
        try { _lunaCurrentAudio.currentTime = 0; } catch (e) { /* ignore */ }
      }
      let audio = _lunaAudioCache.get(src);
      if (!audio) {
        audio = new Audio(src);
        audio.preload = 'auto';
        _lunaAudioCache.set(src, audio);
      }
      audio.playbackRate = _lunaRate;
      _lunaCurrentAudio = audio;
      try { audio.currentTime = 0; } catch (e) { /* ignore */ }
      const played = audio.play();
      if (played && typeof played.catch === 'function') {
        played.catch(() => _lunaBrowserSpeak(phrase));
      }
      return;
    } catch (err) {
      /* fall through to the browser voice */
    }
  }
  _lunaBrowserSpeak(phrase);
}
