/* Service worker: rende il Compendio utilizzabile senza internet */
const CACHE = 'compendio-ec8527e99e';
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
"citta-fortificata.json",
"citta-murata-base.json",
"classes.json",
"dungeon.js",
"feats.json",
"fonts.css",
"forgia.html",
"html2canvas.min.js",
"icon-192.png",
"icon-512.png",
"icon-maskable-512.png",
"immagini.js",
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
"style.css",
"traduttore.js"
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return; // modelli e risorse esterne: li gestisce il browser
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(res => {
    if (res.ok && !url.pathname.endsWith('elenco.json') && /\.(wasm|mjs|js|json|jpg|jpeg|png|webp)$/.test(url.pathname)) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match('./index.html'))));
});
