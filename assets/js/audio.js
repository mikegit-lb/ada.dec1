/* audio.js — real recorded audio for the course, in two voices.
 * Loaded after app.js so its speak() replaces the browser-voice version.
 * Falls back to speechSynthesis for any phrase not in the manifest.
 */

const _lunaAudioCache = new Map();
let _lunaCurrentAudio = null;
let _lunaRate = 1;

const LUNA_VOICES = {
  female: 'en_US-amy-medium',
  male: 'en_US-ryan-medium'
};
let _lunaVoice = 'female';

function _lunaManifests() {
  return (typeof window !== 'undefined' && window.AUDIO_MANIFESTS) ? window.AUDIO_MANIFESTS : {};
}

function _lunaVoiceName() {
  return LUNA_VOICES[_lunaVoice] || LUNA_VOICES.female;
}

function _lunaClipFor(phrase) {
  const manifests = _lunaManifests();
  const preferred = manifests[_lunaVoiceName()];
  if (preferred && preferred[phrase]) return preferred[phrase];
  for (const voice of Object.values(LUNA_VOICES)) {
    if (manifests[voice] && manifests[voice][phrase]) return manifests[voice][phrase];
  }
  return null;
}

function _lunaBrowserSpeak(text) {
  if (!('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = 0.9 * _lunaRate;
    u.pitch = _lunaVoice === 'male' ? 0.9 : 1.1;
    speechSynthesis.speak(u);
  } catch (err) { /* no speech support */ }
}

function speak(text) {
  const phrase = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!phrase) return;

  const src = _lunaClipFor(phrase);
  if (!src) {
    _lunaBrowserSpeak(phrase);
    return;
  }
  try {
    if (_lunaCurrentAudio) {
      _lunaCurrentAudio.pause();
      try { _lunaCurrentAudio.currentTime = 0; } catch (e) { /* ignore */ }
    }
    const key = src;
    let audio = _lunaAudioCache.get(key);
    if (!audio) {
      audio = new Audio(src);
      audio.preload = 'auto';
      _lunaAudioCache.set(key, audio);
    }
    audio.playbackRate = _lunaRate;
    _lunaCurrentAudio = audio;
    try { audio.currentTime = 0; } catch (e) { /* ignore */ }
    const played = audio.play();
    if (played && typeof played.catch === 'function') {
      played.catch(() => _lunaBrowserSpeak(phrase));
    }
  } catch (err) {
    _lunaBrowserSpeak(phrase);
  }
}

function setVoice(voice) {
  if (voice === 'male' || voice === 'female') {
    _lunaVoice = voice;
    _lunaAudioCache.clear();
    if (typeof LunaStore !== 'undefined') LunaStore.set('lunaVoice', voice);
  }
}

function cycleVoice() {
  setVoice(_lunaVoice === 'female' ? 'male' : 'female');
  return _lunaVoice;
}

(function initAudioControls() {
  const RATES = [1, 0.75, 0.5];
  const RATE_LABELS = { 1: '🐇 1×', 0.75: '🐢 0.75×', 0.5: '🐌 0.5×' };
  const VOICE_LABELS = { female: '👧 Girl', male: '👦 Boy' };

  if (typeof LunaStore !== 'undefined') {
    const savedRate = LunaStore.get('lunaRate', 1);
    if (RATES.includes(savedRate)) _lunaRate = savedRate;
    const savedVoice = LunaStore.get('lunaVoice', 'female');
    if (savedVoice === 'male' || savedVoice === 'female') _lunaVoice = savedVoice;
  }

  function apply() {
    _lunaAudioCache.forEach(audio => { audio.playbackRate = _lunaRate; });
    const speedBtn = document.getElementById('speedBtn');
    if (speedBtn) speedBtn.textContent = RATE_LABELS[_lunaRate] || '🐇 1×';
    const voiceBtn = document.getElementById('voiceBtn');
    if (voiceBtn) voiceBtn.textContent = VOICE_LABELS[_lunaVoice] || '👧 Girl';
  }

  document.addEventListener('DOMContentLoaded', () => {
    apply();
    const speedBtn = document.getElementById('speedBtn');
    if (speedBtn) {
      speedBtn.addEventListener('click', () => {
        _lunaRate = RATES[(RATES.indexOf(_lunaRate) + 1) % RATES.length];
        if (typeof LunaStore !== 'undefined') LunaStore.set('lunaRate', _lunaRate);
        apply();
      });
    }
    const voiceBtn = document.getElementById('voiceBtn');
    if (voiceBtn) {
      voiceBtn.addEventListener('click', () => {
        cycleVoice();
        apply();
      });
    }
  });
})();
