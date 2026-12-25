const VERSION = 'oneflow-v1.0';
const ROOT = self.registration.scope;
const CACHE = 'DLC-OneFlow-' + VERSION + '-' + ROOT;
const INDEX = new URL('index.html', ROOT).href;

const ASSETS = [
  'index.html',
  'manifest.json',
  'oneflow-icon-192.png',
  'oneflow-icon-512.png'
].map(file => new URL(file, ROOT).href);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);

    await Promise.allSettled(
      ASSETS.map(url =>
        cache.add(new Request(url, {
          cache: 'reload'
        }))
      )
    );

    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (
    request.method !== 'GET' ||
    !request.url.startsWith(ROOT)
  ) return;

  const url = new URL(request.url);

  const isIndex =
    request.mode === 'navigate' &&
    [
      new URL(ROOT).pathname,
      new URL(INDEX).pathname
    ].includes(url.pathname);

  const isAsset = ASSETS.includes(url.href);

  if (!isIndex && !isAsset) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    try {
      const response = await fetch(request, {
        cache: 'no-store'
      });

      if (response.ok) {
        try {
          await cache.put(
            isIndex ? INDEX : request,
            response.clone()
          );
        } catch (_) {}

        return response;
      }
    } catch (_) {}

    return await cache.match(
      isIndex ? INDEX : request
    ) || Response.error();
  })());
});
