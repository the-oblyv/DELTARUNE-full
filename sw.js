const CACHE_NAME = "deltarune-app-shell-v1";
const APP_SHELL = [
  "./index.html",
  "./style.css",
  "./logo.png",
  "./favicon.ico",
  "./manifest.webmanifest"
];
const APP_ENTRY_URLS = [
  new URL("./", self.location).pathname,
  new URL("./index.html", self.location).pathname
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith("deltarune-app-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin ||
      request.mode !== "navigate") {
    return;
  }

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok && APP_ENTRY_URLS.includes(url.pathname)) {
          const copy = response.clone();
          return caches.open(CACHE_NAME)
            .then(cache => cache.put("./index.html", copy))
            .then(() => response)
            .catch(error => {
              console.error("Could not update the app shell cache:", error);
              return response;
            });
        }
        return response;
      })
      .catch(async () => {
        if (APP_ENTRY_URLS.includes(url.pathname)) {
          const cache = await caches.open(CACHE_NAME);
          const cachedEntry = await cache.match("./index.html");
          if (cachedEntry) return cachedEntry;
        }
        return Response.error();
      })
  );
});
