// Badminton-Runde: Seite lädt auch ohne Empfang (Netzwerk zuerst, sonst Zwischenspeicher)
const CACHE = 'badminton-v1';
const FILES = ['./', 'style.css', 'logik.js', 'app.js', 'manifest.webmanifest', 'icon.svg', 'icon-192.png',
  'fonts/figtree-latin-wght-normal.woff2', 'fonts/barlow-condensed-latin-600-normal.woff2', 'fonts/barlow-condensed-latin-700-normal.woff2', 'fonts/saira-extra-condensed-latin-700-normal.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('badminton-') && k !== CACHE).map(k => caches.delete(k))))); // WuzlkingZ-Cache nicht anfassen
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; // Cloud-Anfragen nie zwischenspeichern
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./'))));
});
