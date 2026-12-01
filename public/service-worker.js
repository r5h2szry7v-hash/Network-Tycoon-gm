/* The deployment workflow replaces this token with the checked-out commit SHA. */
const DEPLOYMENT_VERSION = "__DEPLOYMENT_VERSION__";
const CACHE_PREFIX = "network-tycoon-shell-";
const CACHE_NAME = CACHE_PREFIX + DEPLOYMENT_VERSION;
const CORE_FILES = [
  "/",
  "/tycoon/",
  "/match/",
  "/rescue/",
  "/starlight/",
  "/tinker/",
  "/paws/",
  "/flow/",
  "/offline.html",
  "/version.json",
  "/cloud-save.js",
  "/tycoon-companions.js",
  "/disable-text-selection.css",
  "/portfolio-shell.js",
  "/manifest.webmanifest?v=icons-5",
  "/favicon.svg",
  "/favicon-32-v5.png",
  "/icons/network-tycoon-192-v5.png",
  "/icons/network-tycoon-512-v5.png",
  "/icons/network-tycoon-maskable-512-v5.png",
  "/icons/apple-touch-icon-v5.png",
  "/images/dog-dark.webp",
  "/images/dog-tan.webp",
  "/paws/images/cat-black-sleek.webp",
  "/paws/images/cat-black-fluffy.webp",
  "/paws/images/cat-gray.webp",
  "/fonts/fonts.css",
  "/fonts/dm-sans-wght.woff2",
  "/fonts/outfit-wght.woff2",
  "/fonts/bubblegum-sans-400.woff2"
  /* __PRECACHE_ASSETS__ (scripts/build-precache.py adds every local file the games load) */
];
const NETWORK_TIMEOUT_MS = 3000;

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(CORE_FILES))
      .catch(error => {
        // A temporary network failure should leave an older active worker intact.
        return caches.delete(CACHE_NAME).then(() => { throw error; });
      })
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", event => {
  const message = event.data || {};
  if (message.type === "PORTFOLIO_SKIP_WAITING") {
    self.skipWaiting();
  } else if (message.type === "PORTFOLIO_GET_VERSION" && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: DEPLOYMENT_VERSION });
  }
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/__/")) return;

  const isVersion = url.pathname === "/version.json";
  const isPage = request.mode === "navigate";
  const isCode = /\.(?:html|css|js|mjs|json|webmanifest)$/i.test(url.pathname);
  const isMedia = /\.(?:svg|png|webp|jpe?g|gif|woff2?)$/i.test(url.pathname);
  if (isVersion) {
    // The version endpoint must reflect the current deployment while online.
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }
  if (isPage || isCode) event.respondWith(networkFirst(event, request, isPage));
  else if (isMedia) event.respondWith(cacheFirst(event, request));
});

async function saveResponse(cache, request, response) {
  if (response.ok && response.type === "basic") await cache.put(request, response.clone()).catch(() => {});
  return response;
}

// Pages and code: newest version when the network answers within 3 s; otherwise the
// cached copy now, while the network keeps going in the background to refresh the cache.
async function networkFirst(event, request, isPage) {
  const cache = await caches.open(CACHE_NAME);
  const network = fetch(request, { cache: "no-cache" }).then(response => saveResponse(cache, request, response));
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), NETWORK_TIMEOUT_MS));
  try {
    return await Promise.race([network, timeout]);
  } catch (_) {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) {
      event.waitUntil(network.catch(() => {}));
      return cached;
    }
    try {
      return await network;
    } catch (_) {
      if (isPage) return (await cache.match("/offline.html")) || Response.error();
      return Response.error();
    }
  }
}

// Images and fonts: serve the cached copy straight away and refresh it in the background.
// Each deployment starts a fresh cache, so changed art appears after the next update.
async function cacheFirst(event, request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true });
  const network = fetch(request).then(response => saveResponse(cache, request, response));
  if (cached) {
    event.waitUntil(network.catch(() => {}));
    return cached;
  }
  try {
    return await network;
  } catch (_) {
    return Response.error();
  }
}
