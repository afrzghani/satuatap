const cacheName = __SHELL_CACHE__;
const files = __SHELL_FILES__;

self.addEventListener("push", event => {
  if (!event.data) return;
  const { title, body } = event.data.json();
  event.waitUntil(self.registration.showNotification(title, { body, icon: "/icon-192.png", tag: "satu-atap-" + title }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/?topik=letusan#pantau"));
});

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files.map(
    path => new Request(path, { cache: "reload" })
  ))));
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("sigap-shell-") && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate" && ["/", "/index.html"].includes(url.pathname)) {
    event.respondWith(fetch(request).catch(async () =>
      (await caches.open(cacheName)).match("/index.html")));
  } else if (files.includes(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return await cache.match(url.pathname) || fetch(request);
    })());
  }
});
