const CACHE_NAME = 'sakuin-shell-v10';
// Path relatif supaya jalan di root domain maupun subfolder (mis. GitHub Pages).
const APP_SHELL = [
  './',
  './index.html',
  './app/',
  './app/index.html',
  './privacy.html',
  './hapus-akun.html',
  './src/web.css?v=10',
  './src/main.js?v=10',
  './src/styles.css?v=10',
  './src/firebase-config.js?v=10',
  './src/lib/cloud.js?v=10',
  './src/lib/records.js?v=10',
  './src/lib/format.js?v=10',
  './src/lib/storage.js?v=10',
  './src/lib/transactions.js?v=10',
  './src/lib/insights.js?v=10',
  './fonts/plus-jakarta-sans.woff2',
  './fonts/doto-900.woff2',
  './fonts/ibm-plex-mono-500.woff2',
  './fonts/ibm-plex-mono-700.woff2',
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
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => /^(ruang|sakuin)-shell-/.test(key) && key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

async function fetchAndStore(request) {
  const response = await fetch(request);
  if (response.ok) (await caches.open(CACHE_NAME)).put(request, response.clone());
  return response;
}

// File aplikasi: ambil yang terbaru dulu; pakai cache saat offline atau jaringan lambat.
async function networkFirst(request) {
  const options = { ignoreSearch: request.mode === 'navigate' };
  const network = fetchAndStore(request);
  network.catch(() => {});
  try {
    const quick = await Promise.race([network, new Promise((resolve) => setTimeout(resolve, 4000))]);
    return quick || (await caches.match(request, options)) || await network;
  } catch {
    const cached = await caches.match(request, options);
    if (cached) return cached;
    if (request.mode === 'navigate') return caches.match(request.url.includes('/app') ? './app/index.html' : './index.html');
    return new Response('Tidak tersedia saat offline.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  // File SDK punya nomor versi di alamatnya: ambil dari cache dulu.
  if (request.url.startsWith(SDK_PREFIX)) {
    event.respondWith(caches.match(request).then((cached) => cached || fetchAndStore(request)));
    return;
  }
  if (new URL(request.url).origin === self.location.origin) event.respondWith(networkFirst(request));
});
