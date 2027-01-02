/* The deployment workflow replaces this token with the checked-out commit SHA. */
const DEPLOYMENT_VERSION = "__DEPLOYMENT_VERSION__";
const CACHE_PREFIX = "network-tycoon-shell-";
const CACHE_NAME = CACHE_PREFIX + DEPLOYMENT_VERSION;
// Offline manifest written by scripts/build-precache.py: { group: [[url, fingerprint], ...] }.
// "core" is the picker, offline page and shared files; every other group is one game.
const PRECACHE = /* __PRECACHE_MANIFEST__ */ {};
const META_URL = "/__precache-meta.json";
const NETWORK_TIMEOUT_MS = 3000;
const FETCH_CONCURRENCY = 6;

// The cache from the release this worker replaces, with the fingerprints it holds.
async function previousRelease() {
  const keys = (await caches.keys()).filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME);
  for (const key of keys.reverse()) {
    const cache = await caches.open(key);
    const meta = await readMeta(cache);
    return { cache, meta, legacy: !meta.groups };
  }
  return null;
}
async function readMeta(cache) {
  try { return (await (await cache.match(META_URL))?.json()) || {}; } catch (_) { return {}; }
}
let metaWrite = Promise.resolve();
function writeMeta(cache, update) {
  metaWrite = metaWrite.then(async () => {
    const meta = await readMeta(cache);
    const next = { hashes: { ...(meta.hashes || {}), ...update.hashes }, groups: [...new Set([...(meta.groups || []), ...update.groups])] };
    await cache.put(META_URL, new Response(JSON.stringify(next), { headers: { "Content-Type": "application/json" } }));
  });
  return metaWrite;
}
// Cache every file in the given groups. A file whose fingerprint matches the copy in
// `source` (this cache or the previous release's) is copied instead of downloaded.
async function cacheGroups(cache, names, sources) {
  names = names.filter(name => PRECACHE[name]);
  const entries = names.flatMap(name => PRECACHE[name]);
  const hashes = {};
  let next = 0;
  async function worker() {
    while (next < entries.length) {
      const [url, hash] = entries[next++];
      let response = null;
      for (const source of sources) {
        if (source && source.meta.hashes?.[url] === hash) {
          response = await source.cache.match(url);
          if (response) break;
        }
      }
      if (!response) {
        response = await fetch(url, { cache: "no-cache" });
        if (!response.ok) throw new Error("Precache failed for " + url);
      }
      await cache.put(url, response);
      hashes[url] = hash;
    }
  }
  await Promise.all(Array.from({ length: Math.min(FETCH_CONCURRENCY, entries.length) }, worker));
  await writeMeta(cache, { hashes, groups: names });
}
function groupsForPath(pathname) {
  const first = pathname.split("/").filter(Boolean)[0] || "";
  if (first === "daily") return ["match", "tinker2", "paws", "flow", "rescue", "tangle", "starlight"];
  return first !== "core" && PRECACHE[first] ? [first] : [];
}
async function openGames() {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  return windows.flatMap(client => groupsForPath(new URL(client.url).pathname));
}
// Add groups this release does not hold yet (a game just opened, or the rest of the portfolio).
let filling = Promise.resolve();
function ensureGroups(names) {
  filling = filling.then(async () => {
    const cache = await caches.open(CACHE_NAME);
    const meta = await readMeta(cache);
    const missing = names.filter(name => PRECACHE[name] && !(meta.groups || []).includes(name));
    if (missing.length) await cacheGroups(cache, missing, [{ cache, meta }]);
  }).catch(() => {});
  return filling;
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    const previous = await previousRelease();
    // Core, any game open right now, and every game the previous release already held
    // (a player who had the whole portfolio offline keeps it after an update).
    const held = previous ? (previous.legacy ? Object.keys(PRECACHE) : previous.meta.groups || []) : [];
    const names = [...new Set(["core", ...(await openGames()), ...held])];
    await cacheGroups(cache, names, [previous]);
  })().catch(error => {
    // A temporary network failure should leave an older active worker intact.
    return caches.delete(CACHE_NAME).then(() => { throw error; });
  }));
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
  } else if (message.type === "PORTFOLIO_CACHE_GAME") {
    const groups = groupsForPath("/" + String(message.game || "") + "/");
    if (groups.length) event.waitUntil(ensureGroups(["core", ...groups]));
  } else if (message.type === "PORTFOLIO_CACHE_ALL") {
    event.waitUntil(ensureGroups(Object.keys(PRECACHE)));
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
  // Content-hashed code (name.v-<hash>.js, scripts/hash_assets.py) never changes under its name.
  const isImmutable = /\.v-[0-9a-f]{10}\.(?:js|mjs|css)$/.test(url.pathname);
  if (isVersion) {
    // The version endpoint must reflect the current deployment while online.
    event.respondWith(fetch(request, { cache: "no-store" }));
    return;
  }
  if (isImmutable) event.respondWith(cacheOnlyFirst(request));
  else if (isPage || isCode) event.respondWith(networkFirst(event, request, isPage));
  else if (isMedia) event.respondWith(cacheFirst(event, request));
});

async function saveResponse(cache, request, response) {
  if (response.ok && response.type === "basic") await cache.put(request, response.clone()).catch(() => {});
  return response;
}

// The optional daily reminder (workers/reminders/ sends an empty push; public/daily/reminder.mjs has the switch). Every push
// must show a notification, or iPhones stop delivering them.
const REMINDERS = ["Mack and Pooch saved you a puzzle.", "One puzzle keeps your streak going.", "Got a minute? Pooch picked a good one."];
self.addEventListener("push", event => {
  event.waitUntil(self.registration.showNotification("Today’s puzzles are ready", {
    body: REMINDERS[new Date().getDate() % REMINDERS.length], icon: "/icons/network-tycoon-192-v8.png", tag: "daily-reminder", data: { url: "/daily/?from=reminder" }
  }));
});
// A tap opens the pack: in a window already on the home or pack page if there is one (never over a game in play).
self.addEventListener("notificationclick", event => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/daily/", self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: "window" });
    const idle = windows.find(client => ["/", "/daily/"].includes(new URL(client.url).pathname));
    if (idle) {
      try { await idle.focus(); await idle.navigate(url); return; } catch (_) { /* open a new window instead */ }
    }
    await self.clients.openWindow(url);
  })());
});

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

// Content-hashed code: the cached copy is always right, so the network is asked only when it is missing.
async function cacheOnlyFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  const response = await fetch(request);
  // A page still open from the previous release can ask for a hashed file this release no longer has:
  // fall back to the unhashed original, which every release keeps.
  if (response.status === 404) return fetch(request.url.replace(/\.v-[0-9a-f]{10}(?=\.(?:js|mjs|css)(?:\?|$))/, ""));
  return saveResponse(cache, request, response);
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
