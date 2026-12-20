const CACHE = 'barones-shell-v1';
const APP_ROOT = new URL(self.registration.scope);
const APP_SHELL = [
  APP_ROOT.href,
  new URL('manifest.webmanifest', APP_ROOT).href,
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(APP_SHELL))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('barones-shell-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method !== 'GET' ||
    url.origin !== APP_ROOT.origin ||
    !url.pathname.startsWith(APP_ROOT.pathname)
  ) {
    return;
  }

  event.respondWith((async () => {
    let response;

    try {
      response = await fetch(request);
    } catch {
      const cached = await caches.match(request);
      if (cached) return cached;

      if (request.mode === 'navigate') {
        const appShell = await caches.match(APP_ROOT.href);
        if (appShell) return appShell;
      }

      return new Response('Çevrimdışısınız.', {
        status: 503,
        statusText: 'Service Unavailable',
      });
    }

    if (response.ok && response.type === 'basic') {
      try {
        const cache = await caches.open(CACHE);
        await cache.put(request, response.clone());
      } catch (error) {
        console.warn('Önbellek güncellenemedi:', error);
      }
    }

    return response;
  })());
});
