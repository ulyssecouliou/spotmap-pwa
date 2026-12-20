const version = "13f7d85e145d36";
const publicFiles = ["apple-touch-icon.png","assets/Geography-CmXIJLhu.js","assets/PositionAdjuster-DLi99fyY.js","assets/archive.worker-BbOX3vQW.js","assets/dm-sans-latin-400-normal-BwCSEQnW.woff","assets/dm-sans-latin-400-normal-CW0RaeGs.woff2","assets/dm-sans-latin-500-normal-B9HHJjqV.woff2","assets/dm-sans-latin-500-normal-Dr3UlScf.woff","assets/dm-sans-latin-600-normal-Aqo67rzb.woff2","assets/dm-sans-latin-600-normal-BmdmIIQ2.woff","assets/dm-sans-latin-700-normal-CUSSCpQX.woff","assets/dm-sans-latin-700-normal-DvUfVpUG.woff2","assets/index-DUU4g_YX.css","assets/index-wxfG6qVz.js","assets/maplibre-gl-worker-Q4qRJNbH.js","assets/playfair-display-latin-500-normal-BScSeVwi.woff","assets/playfair-display-latin-500-normal-DIxvyhka.woff2","assets/streets-CIGW-MKW.css","assets/streets-ao8a7LYQ.js","assets/vectorBasemap-BmtcVpjS.js","assets/vectorBasemap-wJOOwdpZ.css","atlas.svg","icon-192.png","icon-512.png","icon.svg","images/cafe.webp","images/italie.webp","images/japon.webp","images/paris.webp","index.html","manifest.webmanifest","third-party-notices.txt","world.json"];
/* global version, publicFiles */
/* Build data and public asset manifest are injected by service-worker.mjs. */
const base = new URL(self.registration.scope);
const prefix = 'spotmap:' + base.href + ':';
const cache = prefix + version;
const index = new URL('index.html', base);
const assets = new Set(publicFiles.map((path) => new URL(path, base).href));

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const storage = await caches.open(cache);
      try {
        await storage.addAll(
          [...assets].map(
            (url) =>
              new Request(url, {
                cache: 'reload',
                credentials: 'same-origin',
                redirect: 'error',
              }),
          ),
        );
      } catch (error) {
        await caches.delete(cache);
        throw error;
      }
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (
    event.data?.type === 'SPOTMAP_ACTIVATE' &&
    event.source?.url &&
    new URL(event.source.url).href.startsWith(base.href)
  ) {
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // The previous release serves its fingerprinted chunks to tabs still using it.
      const retired = (await caches.keys()).filter(
        (name) => name.startsWith(prefix) && name !== cache,
      );
      await Promise.all(retired.slice(0, -1).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(base.href)) return;
  const url = new URL(request.url);
  const entry =
    request.mode === 'navigate' &&
    (url.pathname === base.pathname || url.pathname === index.pathname);
  const key = entry ? index.href : url.href;
  if (!assets.has(key)) {
    // Only old Vite chunks/fonts may resolve from an already prepared release.
    if (
      !url.search &&
      url.pathname.startsWith(base.pathname + 'assets/') &&
      /-[\w-]{8}\.(?:m?js|css|woff2?)$/.test(url.pathname)
    ) {
      event.respondWith(
        (async () => {
          for (const name of (await caches.keys())
            .filter((n) => n.startsWith(prefix))
            .reverse()) {
            const saved = await (await caches.open(name)).match(key);
            if (saved) return saved;
          }
          return fetch(request);
        })(),
      );
    }
    return;
  }
  event.respondWith(
    (async () => {
      const saved = await (await caches.open(cache)).match(key);
      return saved ?? fetch(entry ? index.href : request);
    })(),
  );
});
