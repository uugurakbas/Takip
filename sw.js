const PREFIX = 'imanometre-';
const CACHE = `${PREFIX}v1`;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/app.js',
  './js/catalog.js',
  './js/config.js',
  './js/day-actions.js',
  './js/dom.js',
  './js/period.js',
  './js/score.js',
  './js/store.js',
  './js/view-settings.js',
  './js/view-status.js',
  './js/view-today.js',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' })))));
});

// Aynı github.io adresindeki başka uygulamaların önbelleğine dokunmaz.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Önce ağ; bağlantı yoksa veya 3 saniyede yanıt gelmezse önbellek.
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const cached = () => caches.match(request, { ignoreSearch: true });
  const network = fetch(request.url, { cache: 'no-cache' }).then(async res => {
    if (res.ok) await (await caches.open(CACHE)).put(request, res.clone());
    return res;
  });
  e.waitUntil(network.catch(() => {}));
  const slow = new Promise(resolve => setTimeout(resolve, 3000)).then(cached).then(r => r ?? network);
  e.respondWith(Promise.race([network, slow]).catch(async () => (await cached()) ?? Response.error()));
});
