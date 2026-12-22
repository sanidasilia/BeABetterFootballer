const VERSION = '__BUILD_VERSION__';
const PRECACHE = /* __PRECACHE__ */ [];

const SCOPE = self.registration.scope;
const PREFIX = `beabetterfootballer-${SCOPE}-`;
const CACHE = `${PREFIX}${VERSION}`;

const indexUrl = new URL('index.html', SCOPE).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);

    await cache.addAll(
      PRECACHE.map(path =>
        new Request(new URL(path, SCOPE), {
          cache: 'reload'
        })
      )
    );

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();

    await Promise.all(
      keys.filter(key =>
        key.startsWith(PREFIX) && key !== CACHE
      ).map(key => caches.delete(key))
    );

    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;
  if (!request.url.startsWith(SCOPE)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);

      try {
        const response = await fetch(request);
        if (response.ok) return response;
      } catch {}

      return await cache.match(indexUrl) || Response.error();
    })());

    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    const cached = await cache.match(request);
    if (cached) return cached;

    return fetch(request);
  })());
});
self.addEventListener('notificationclick', event => {
  event.notification.close();

  const path = event.notification.data?.path;
  const target = new URL(SCOPE);

  target.hash = typeof path === 'string' && path.startsWith('/')
    ? path
    : '/notifications';

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    });

    const client = windows.find(w => w.url.startsWith(SCOPE));

    if (client) {
      await client.navigate(target.href);
      return client.focus();
    }

    return self.clients.openWindow(target.href);
  })());
});

