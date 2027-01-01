const PREFIX = 'imanometre-';
// Dosyalar değişince güncellenir; doğru değeri `npm test` söyler.
const VERSION = 'e434692e9d';
const CACHE = PREFIX + VERSION;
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

// Yeni sürüm ancak bütün dosyaları inince kurulur ve uygulama kapanıp açılınca devreye girer.
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' })))));
});

// Aynı github.io adresindeki başka uygulamaların önbelleğine dokunmaz.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Önce önbellek: bütün dosyalar hep aynı sürümden gelir, sunucu hatası uygulamayı bozmaz.
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE)
    .then(c => c.match(request, { ignoreSearch: true }))
    .then(hit => hit ?? fetch(request)));
});
