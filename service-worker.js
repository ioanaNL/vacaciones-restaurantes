const CACHE_NAME = 'vacaciones-v1';
const URLS_TO_CACHE = [
  './',
  './index.html',
  './styles.css',
  './script.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// INSTALACIÓN: cachea recursos básicos
self.addEventListener('install', event => {
  self.skipWaiting(); // que esta versión se active lo antes posible
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(URLS_TO_CACHE))
  );
});

// ACTIVACIÓN: borra caches viejas
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim(); // esta versión controla ya todas las pestañas
});

// FETCH: estrategia NETWORK FIRST para casi todo
self.addEventListener('fetch', event => {
  // solo GET, ignoramos POST, etc.
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then(response => {
        // si la respuesta es válida, la guardamos en caché para offline
        const responseClone = response.clone();
        caches.open(CACHE_NAME).then(cache => {
          cache.put(event.request, responseClone);
        });
        return response;
      })
      .catch(() => {
        // si falla la red, tiramos de caché
        return caches.match(event.request);
      })
  );
});

