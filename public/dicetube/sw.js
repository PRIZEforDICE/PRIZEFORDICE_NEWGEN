/* DICETUBE scoped service worker (/dicetube/) — static shell only, never caches video streams */
const CACHE_NAME = 'dicetube-shell-v1';
const STATIC_ASSETS = [
  '/dicetube/offline.html',
  '/dicetube/manifest.webmanifest',
  '/dicetube/pwa-192x192.png',
  '/dicetube/pwa-512x512.png',
  '/dicetube/pwa-maskable-512x512.png',
  '/dicetube/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith('dicetube-') && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith('/dicetube')) return;

  // Never cache API, SSE stream, or video/media payloads
  if (
    url.pathname.startsWith('/dicetube/api/') ||
    /\.(mp4|webm|m3u8|ts|mp3|wav)$/i.test(url.pathname)
  ) {
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(async () => {
        const cached = await caches.match('/dicetube/offline.html');
        return cached || Response.error();
      })
    );
    return;
  }

  if (STATIC_ASSETS.includes(url.pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req))
    );
  }
});
