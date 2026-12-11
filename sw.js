
const CACHE = "visit-v29";

const FILES = [
  "./",
  "./index.html",
  "./manifest.json",
  "./logo.png",
  "./icon-192.png",
  "./icon-512.png",
  "./invoice-pattern.png",

  "./buttons.css?v=2",
  "./style.css?v=8",
  "./theme.css?v=11",
  "./anim.css?v=11",
  "./visit-updates.css?v=1",
  "./upgrade.css?v=1",

  "./ui.js?v=8",
  "./db.js?v=8",
  "./products.js?v=8",
  "./cart.js?v=8",
  "./customers.js?v=9",
  "./catalog.js?v=11",
  "./order.js?v=8",
  "./invoice.js?v=8",
  "./invoice-pattern.js?v=1",
  "./crm.js?v=8",
  "./home.js?v=8",
  "./payments.js?v=4",
  "./fx.js?v=8",
  "./categories.js?v=8",
  "./inventory.js?v=8",
  "./safety.js?v=9",
  "./calendar.js?v=1",
  "./analytics.js?v=3",
  "./app.js?v=11",
  "./motion.js?v=9",
  "./upgrade.js?v=1"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key =>
            key.startsWith("visit-") && key !== CACHE
          )
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);

        if (response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put("./index.html", response.clone());
        }

        return response;

      } catch (error) {
        return await caches.match("./index.html", {
          cacheName: CACHE
        }) || new Response(
          "برنامه در حالت آفلاین در دسترس نیست.",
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
        "این فایل در حالت آفلاین در دسترس نیست.",
        {
          status: 503,
          headers: {
            "Content-Type": "text/plain; charset=utf-8"
          }
        }
      );
    }
  })());
});
