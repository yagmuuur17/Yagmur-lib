
const CACHE_NAME = 'yagmur-library-cache-v1';

const ASSETS = [
  '/Yagmur-lib/',
  '/Yagmur-lib/index.html',
  '/Yagmur-lib/products.html',
  '/Yagmur-lib/detail.html',
  '/Yagmur-lib/about.html',
  '/Yagmur-lib/contact.html',
  '/Yagmur-lib/offline.html',
  '/Yagmur-lib/css/style.css',
  '/Yagmur-lib/js/app.js',
  '/Yagmur-lib/manifest.json',
  'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS);
        })
    );
});

self.addEventListener('fetch', (event) => {
    event.respondWith(
        fetch(event.request).catch(() => {
            return caches.match(event.request).then((response) => {
                
                return response || caches.match('./offline.html');
            });
        })
    );
});
const FILES_TO_CACHE = [
    "/Yagmur-lib/",
    "/Yagmur-lib/index.html",
    "/Yagmur-lib/app.js",
    "/Yagmur-lib/books.json"
  ];