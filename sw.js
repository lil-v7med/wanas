/* ونس — service worker: offline shell + content cache */
const VERSION = 'wanas-v5';
const SHELL = [
  './',
  'index.html',
  'app.css',
  'amiri-amiri-400.woff2',
  'amiri-amiri-700.woff2',
  'amiri-amiri-quran-400.woff2',
  'core.js',
  'prayer.js',
  'quran.js',
  'azkar.js',
  'home.js',
  'prayer-view.js',
  'more.js',
  'analytics.js',
  'boot.js',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'apple-touch-icon.png',
  'quran.json',
  'azkar.json',
  'hadith.json',
  'duas.json',
  'names.json',
  'nawawi.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // never cache recitation audio; it is streamed on demand
  if (url.hostname.endsWith('everyayah.com')) return;

  if (url.origin === location.origin) {
    // app shell + local data: cache first, then network
    event.respondWith(
      caches.match(req, { ignoreSearch: true }).then((hit) => {
        if (hit) return hit;
        return fetch(req).then((res) => {
          if (res && res.ok && (url.pathname.endsWith('.json') || url.pathname.endsWith('.mp3') || url.pathname.endsWith('.woff2'))) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        }).catch(() => {
          if (req.mode === 'navigate') return caches.match('index.html');
          return Response.error();
        });
      })
    );
  }
});
