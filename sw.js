
const CACHE = 'visit-v7';

const FILES = [
  './',
  './index.html',
  './manifest.json',
  './logo.png',
  './icon-192.png',
  './icon-512.png',

  './style.css?v=7',
  './theme.css?v=7',
  './anim.css?v=7',

  './ui.js?v=7',
  './db.js?v=7',
  './products.js?v=7',
  './cart.js?v=7',
  './customers.js?v=7',
  './catalog.js?v=7',
  './order.js?v=7',
  './invoice.js?v=7',
  './crm.js?v=7',
  './home.js?v=7',
  './fx.js?v=7',
  './categories.js?v=7',
  './inventory.js?v=7',
  './safety.js?v=7',
  './app.js?v=7'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('visit-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);

        if (response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put('./index.html', response.clone());
        }

        return response;
      } catch (error) {
        return await caches.match('./index.html', {
          cacheName: CACHE
        }) || new Response(
          'برنامه در حالت آفلاین در دسترس نیست.',
          { status: 503 }
        );
      }
    })());

    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(request, {
      cacheName: CACHE,
      ignoreSearch: true
    });

    if (cached) return cached;

    try {
      const response = await fetch(request);

      if (response.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(request, response.clone());
      }

      return response;
    } catch (error) {
      return new Response(
        'این فایل در حالت آفلاین در دسترس نیست.',
        {
          status: 503,
          headers: {
            'Content-Type': 'text/plain; charset=utf-8'
          }
        }
      );
    }
  })());
});
