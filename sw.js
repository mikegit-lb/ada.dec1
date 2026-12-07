/* Service worker — makes Luna's English Adventure installable and offline-first.
 * Cache-first for app assets and audio, network fallback for anything else.
 */
const VERSION = 'luna-a1-v4';
importScripts('./assets/audio/files.js');
const AUDIO = (typeof self.LUNA_AUDIO_FILES === 'string') ? JSON.parse(self.LUNA_AUDIO_FILES) : (self.LUNA_AUDIO_FILES || []);
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/css/styles.css',
  './assets/js/data.js',
  './assets/js/registry.js',
  './assets/js/course-state.js',
  './assets/js/map-view.js',
  './assets/js/router.js',
  './assets/js/sidebar.js',
  './assets/js/storage.js',
  './assets/js/app.js',
  './assets/js/audio.js',
  './assets/js/profile.js',
  './assets/js/devcheck.js',
  './assets/audio/manifest.js',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png'
];

const PRECACHE = CORE.concat(AUDIO);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(VERSION).then(cache =>
      // addAll fails the whole install if one file is missing; add individually.
      Promise.all(PRECACHE.map(url => cache.add(url).catch(() => null)))
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(key => key !== VERSION).map(key => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (!response || response.status !== 200) return response;
        const copy = response.clone();
        caches.open(VERSION).then(cache => cache.put(request, copy));
        return response;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
