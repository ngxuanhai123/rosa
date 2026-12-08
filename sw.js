// Laterano Daily Holy Rosary - Service Worker (Offline Cache)
const CACHE_NAME = 'hihi-rosa-v2.10-sanctuary';
const CACHE_PREFIX = 'hihi-rosa-';
const STATIC_ASSETS = [
  './',
  './hihi-monitor.js',
  './index.html',
  './laterano-pwa.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  'https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Lora:ital,wght@0,600;0,700;1,500&display=swap'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        STATIC_ASSETS.map((asset) => {
          const req = asset.startsWith('http') ? asset : new Request(asset, { cache: 'no-cache' });
          return cache.add(req);
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => (key.startsWith(CACHE_PREFIX) || key.startsWith('hihi-study-')) && key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Let browser media engine handle audio streams & HTTP Range requests natively (206 Partial Content)
  if (
    event.request.headers.has('range') ||
    url.pathname.endsWith('.mp3') ||
    url.pathname.endsWith('.m4a')
  ) {
    return;
  }

  // 1. Cache fonts, icons and JSON files with CacheFirst strategy
  if (
    url.hostname.includes('fonts.') ||
    url.hostname.includes('cdnjs.') ||
    url.pathname.endsWith('.json') ||
    url.pathname.endsWith('.webmanifest') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.webp') ||
    url.pathname.endsWith('.svg')
  ) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        }).catch(() => cached || new Response('', { status: 504, statusText: 'Offline' }));
      })
    );
    return;
  }

  // 2. HTML & Scripts: Network-first (no HTTP cache on same-origin) with Cache fallback
  const netReq = url.origin === self.location.origin
    ? new Request(event.request, { cache: 'no-cache' })
    : event.request;
  event.respondWith(
    fetch(netReq)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});
