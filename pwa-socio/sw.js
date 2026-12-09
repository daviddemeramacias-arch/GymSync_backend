const CACHE = 'gymsync-pwa-v40';
const ASSETS = [
  './',
  './index.html',
  './styles.css?v=39',
  './app.js?v=39',
  './manifest.json',
  './icon.svg',
  './logo-gymsync-dark.png',
  './vendor/icons.js',
  './vendor/qrcode.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // La API y recursos externos siempre van a la red.
  if (event.request.method !== 'GET' || url.origin !== location.origin) return;

  // Network-first para HTML/JS/CSS: evita quedar pegado a versiones viejas.
  event.respondWith(
    fetch(new Request(event.request, { cache: 'no-store' }))
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        return res;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});
