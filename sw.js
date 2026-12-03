/* Service worker: rende il Compendio utilizzabile senza internet */
const CACHE = 'compendio-b9e2051918';
const FILES = [
"./",
"alegreya-latin-500-normal.woff2",
"alegreya-latin-700-normal.woff2",
"alegreya-latin-800-normal.woff2",
"alegreya-sans-latin-400-italic.woff2",
"alegreya-sans-latin-400-normal.woff2",
"alegreya-sans-latin-500-normal.woff2",
"alegreya-sans-latin-700-normal.woff2",
"alegreya-sc-latin-500-normal.woff2",
"alegreya-sc-latin-700-normal.woff2",
"alegreya-sc-latin-800-normal.woff2",
"app.js",
"backgrounds.json",
"classes.json",
"dungeon.js",
"feats.json",
"fonts.css",
"forgia.html",
"html2canvas.min.js",
"icon-192.png",
"icon-512.png",
"icon-maskable-512.png",
"incontri.js",
"index.html",
"items.json",
"jspdf.umd.min.js",
"manifest.webmanifest",
"monsters.json",
"names.js",
"ordine.html",
"personali.js",
"pwa.js",
"races.json",
"scheda.css",
"scheda.js",
"spells.json",
"style.css"
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => caches.match('./index.html'))));
});
