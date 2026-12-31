const CACHE_NAME = 'ruang-shell-v7';
// Path relatif supaya jalan di root domain maupun subfolder (mis. GitHub Pages).
const APP_SHELL = [
  './',
  './index.html',
  './src/main.js?v=7',
  './src/styles.css?v=7',
  './src/firebase-config.js?v=7',
  './src/lib/cloud.js?v=7',
  './src/lib/records.js?v=7',
  './src/lib/format.js?v=7',
  './src/lib/storage.js?v=7',
  './src/lib/transactions.js?v=7',
  './manifest.webmanifest',
  './icon.svg',
  './icons/icon-192.png',
  './icons/apple-touch-180.png',
];
const SDK_PREFIX = 'https://www.gstatic.com/firebasejs/';
const SDK_FILES = ['app', 'auth', 'firestore'].map((name) => `${SDK_PREFIX}13.5.1/firebase-${name}.js`);

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then(async (cache) => {
    await cache.addAll(APP_SHELL);
    await cache.addAll(SDK_FILES).catch(() => {}); // aplikasi tetap terpasang bila CDN gagal
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('ruang-shell-') && key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

async function fetchAndStore(request) {
  const response = await fetch(request);
  if (response.ok) (await caches.open(CACHE_NAME)).put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  // File SDK punya nomor versi di alamatnya: ambil dari cache dulu.
  if (request.url.startsWith(SDK_PREFIX)) {
    event.respondWith(caches.match(request).then((cached) => cached || fetchAndStore(request)));
    return;
  }
  if (new URL(request.url).origin !== self.location.origin) return;
  // File aplikasi: ambil yang terbaru dulu, pakai cache saat offline.
  event.respondWith((async () => {
    try {
      return await fetchAndStore(request);
    } catch {
      const cached = await caches.match(request);
      if (cached) return cached;
      if (request.mode === 'navigate') return caches.match('./');
      return new Response('Tidak tersedia saat offline.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    }
  })());
});
