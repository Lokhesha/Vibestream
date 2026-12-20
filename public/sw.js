const CACHE_NAME = "vibestream-static-v2";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;
  const isProtectedNetworkRequest =
    !isSameOrigin ||
    request.mode === "navigate" ||
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/api/") ||
    url.hostname.endsWith(".supabase.co") ||
    url.hostname === "youtube.com" ||
    url.hostname.endsWith(".youtube.com") ||
    url.hostname.endsWith(".youtube-nocookie.com") ||
    url.hostname.endsWith(".googlevideo.com") ||
    request.destination === "audio" ||
    request.destination === "video";

  // HTML, Next static chunks, auth, Supabase, YouTube, artwork, API routes,
  // and media streams always stay on the network. Only other same-origin
  // static shell assets are cached.
  if (isProtectedNetworkRequest) return;
  if (!["script", "style", "font"].includes(request.destination)) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request)),
  );
});
