// Vice Gym: Seite lädt auch ohne Empfang (Netzwerk zuerst, sonst Zwischenspeicher)
const CACHE = 'vicegym-v1';
const FILES = ['./', 'style.css', 'logik.js', 'konto.js', 'szene.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png',
  'fonts/figtree-latin-wght-normal.woff2', 'fonts/big-shoulders-display-latin-wght-normal.woff2', 'fonts/yellowtail-latin-400-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('vicegym-') && k !== CACHE).map(k => caches.delete(k))))); // Caches der anderen Apps nicht anfassen
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; // Cloud-Anfragen nie zwischenspeichern
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return r; })
    .catch(() => caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || (e.request.mode === 'navigate' ? caches.open(CACHE).then(c => c.match('./')) : Response.error()))));
});
