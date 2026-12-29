// Funciona sin cobertura. Vite rellena versión y archivos al compilar.
const CACHE = 'cuantas-llevo-f702df818f';
const FILES = ["./","assets/Detail-DstYzPDp.js","assets/Stats-sRkNLdsR.js","assets/charts-Bt_H-0DF.js","assets/elsie-swash-caps-latin-900-normal-CkO2SaF2.woff2","assets/index-C0yFaMal.css","assets/index-DIT2eIDV.js","assets/montserrat-latin-ext-wght-normal-CKXsySEY.woff2","assets/montserrat-latin-wght-normal-B5d5yhrU.woff2","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon.svg","index.html","manifest.webmanifest"];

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
