
// سیستم آفلاین ویزیت
const CACHE = 'visit-v5';

const FILES = [
  './',
  './index.html',
  './manifest.json',

  './style.css?v=4',
  './theme.css?v=4',
  './anim.css?v=4',

  './ui.js?v=4',
  './db.js?v=4',
  './products.js?v=4',
  './cart.js?v=4',
  './customers.js?v=4',
  './catalog.js?v=4',
  './order.js?v=4',
  './invoice.js?v=4',
  './crm.js?v=4',
  './home.js?v=4',
  './fx.js?v=4',
  './app.js?v=4'
];

// نصب و ذخیره فایل‌های اصلی
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

// حذف کش نسخه‌های قبلی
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

// مدیریت درخواست‌ها
self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // منابع خارجی را مدیریت نمی‌کنیم
  if (url.origin !== self.location.origin) return;

  // صفحات: ابتدا اینترنت، در نبود اینترنت نسخه ذخیره‌شده
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then(cache =>
              cache.put('./index.html', copy)
            );
          }
          return response;
        })
        .catch(async () => {
          return await caches.match('./index.html') ||
                 await caches.match('./');
        })
    );
    return;
  }

  // فایل‌های برنامه: ابتدا حافظه، سپس اینترنت
  event.respondWith(
    caches.match(request).then(async cached => {
      if (cached) return cached;

      try {
        const response = await fetch(request);

        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then(cache =>
            cache.put(request, copy)
          );
        }

        return response;
      } catch (error) {
        return new Response('این فایل در حالت آفلاین در دسترس نیست.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    })
  );
});
