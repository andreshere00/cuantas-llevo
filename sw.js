// Funciona sin cobertura. Sube VERSION en cada despliegue para que los móviles reciban los cambios.
const VERSION = 'v1';
const CACHE = `cuantas-llevo-${VERSION}`;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/styles.css',
  'js/app.js', 'js/art.js', 'js/alcohol.js', 'js/catalog.js', 'js/charts.js', 'js/share.js', 'js/store.js',
  'fonts/montserrat-latin-wght-normal.woff2', 'fonts/montserrat-latin-ext-wght-normal.woff2', 'fonts/elsie-swash-caps-latin-900-normal.woff2',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('cuantas-llevo-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit ?? fetch(e.request)));
});
