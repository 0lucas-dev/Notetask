const CACHE_NAME = 'notetask-v2';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './icon.svg',
  './manifest.json',
  './css/tokens.css',
  './css/layout.css',
  './css/tasks.css',
  './css/blocks.css',
  './css/overlays.css',
  './css/responsive.css',
  './css/enhancements.css',
  './js/constants.js',
  './js/dates.js',
  './js/sanitize.js',
  './js/markdown.js',
  './js/icons.js',
  './js/storage.js',
  './js/state.js',
  './js/blocks.js',
  './js/toolbar.js',
  './js/calendar.js',
  './js/commandPalette.js',
  './js/render.js',
  './js/events.js',
  './js/main.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    event.respondWith(
      fetch(req).catch(() => caches.match(req))
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req).then(cached => cached || caches.match('./index.html')))
  );
});
