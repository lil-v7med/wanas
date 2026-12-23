/* ونس — service worker: offline shell + content cache (network-first للكود والصفحة) */
const VERSION = 'wanas-v6';
const SHELL = [
  './',
  'index.html',
  'app.css',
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
  'amiri-amiri-400.woff2',
  'amiri-amiri-700.woff2',
  'amiri-amiri-quran-400.woff2',
  'quran.json',
  'azkar.json',
  'hadith.json',
  'duas.json',
  'names.json',
  'nawawi.json',
];

/* الملفات التي يجب أن تُقرأ من الشبكة أولًا حتى يصل أي تحديث فورًا */
const NETWORK_FIRST = /(\.html$|\.css$|\.js$|\/$|^\.\/$)/;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function networkFirst(req, timeoutMs) {
  return new Promise((resolve) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      caches.match(req, { ignoreSearch: true }).then((hit) => resolve(hit || fetch(req)));
    }, timeoutMs);
    fetch(req).then((res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
      }
      resolve(res);
    }).catch(() => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      caches.match(req, { ignoreSearch: true }).then((hit) => resolve(hit || Response.error()));
    });
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // التلاوات تُبثّ من الشبكة دائمًا
  if (url.hostname.endsWith('everyayah.com')) return;
  if (url.origin !== location.origin) return;

  const path = url.pathname;

  if (req.mode === 'navigate' || NETWORK_FIRST.test(path)) {
    // الصفحة والكود: الشبكة أولًا، والكاش احتياطًا عند انقطاع الإنترنت
    event.respondWith(networkFirst(req, 2500).then((res) => {
      if (res && res.status) return res;
      return caches.match('index.html');
    }));
    return;
  }

  // البيانات والصور والخطوط: الكاش أولًا مع تحديث في الخلفية
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => hit || Response.error());
      return hit || network;
    })
  );
});
