// The cache version is replaced at build time (see vite.config.js). In dev mode
// the SW is not registered, so the literal placeholder never reaches a browser.
const PREFIX = "ruzenec-";
const CACHE = PREFIX + "__SW_VERSION__";

// What the app needs to work offline, listed at build time (the swVersion
// plugin in vite.config.ts fills in the comment): the page, every script and
// stylesheet, the Latin faces of the font, the start screen's pictures. Empty
// when unbuilt.
const PRECACHE = [/*__SW_PRECACHE__*/];

// Deliberately no skipWaiting() here: a new build stays in the "waiting" state
// until the user accepts the in-app "update available" prompt, which posts the
// SKIP_WAITING message below. (On a first-ever install there is no active
// worker, so activation happens immediately anyway.)
// Installing fetches the whole app at once. Kept only on use, a first visit
// would keep nothing: its page isn't this worker's yet, so what it loads
// passes the worker by, and the app would work offline only from the second
// visit. An update installs the same way, while waiting.
self.addEventListener("install", (event) => {
  event.waitUntil(precache());
});

// One file that fails doesn't fail the install: it is fetched (and kept) on
// use. `no-cache` revalidates, so a file the browser has just loaded comes
// back as a cheap 304. The page is kept only if it is this build's (every
// script it names is listed), or offline it would ask for assets never kept.
async function precache() {
  const cache = await caches.open(CACHE);
  const listed = new Set(PRECACHE);
  await Promise.all(PRECACHE.map(async (url) => {
    try {
      if (await cache.match(url, { ignoreVary: true })) return;
      const res = await fetch(url, { cache: "no-cache" });
      if (!res.ok) return;
      if ((res.headers.get("content-type") || "").includes("text/html")) {
        const html = await res.clone().text();
        const scripts = html.match(/[^"'\s]*\/assets\/[^"'\s]+\.js/g) || [];
        if (!scripts.every((s) => listed.has(new URL(s, self.registration.scope).pathname))) return;
      }
      await cache.put(url, res);
    } catch {}
  }));
}

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      // Other apps on the same domain share this cache storage: drop only our own old builds.
      caches.keys().then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))
      ),
      self.clients.claim(),
    ])
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  if (req.mode === "navigate") {
    event.respondWith(navigate(req));
    return;
  }

  // `ignoreVary`: a server's Vary (Origin, User-Agent) would hide a kept file
  // from a request that differs in it (a module script carries Origin, the
  // install's fetch didn't); every asset's name is its content's hash.
  event.respondWith(
    caches.match(req, { ignoreVary: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok && (res.type === "basic" || res.type === "cors")) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});

// Opening the app: the network first, so a new build's index.html (which
// registers the new sw.js?v=…, see CLAUDE.md) is seen at once — but for at
// most NAV_TIMEOUT_MS. On a weak signal (a church, a cellar) the request can
// hang for tens of seconds, and the app is kept here anyway: past the timeout
// the kept page is shown. A late answer is dropped, not cached, so the kept
// index.html always belongs to the assets kept with it (it would name another
// build's, not yet fetched, and fail offline). With no kept page, it waits on.
const NAV_TIMEOUT_MS = 3000;

async function keptPage(req) {
  const base = new URL(self.registration.scope).pathname;
  const o = { ignoreVary: true };
  return (await caches.match(req, o)) || (await caches.match(base + "index.html", o)) || (await caches.match(base, o));
}

async function navigate(req) {
  const network = fetch(req);
  network.catch(() => {});
  let timer;
  const timeout = new Promise((resolve) => { timer = setTimeout(() => resolve(null), NAV_TIMEOUT_MS); });
  try {
    const res = await Promise.race([network, timeout]);
    if (res) {
      clearTimeout(timer);
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }
    const kept = await keptPage(req);
    if (kept) return kept;
    const late = await network;
    if (late.ok) {
      const copy = late.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
    }
    return late;
  } catch {
    clearTimeout(timer);
    return (await keptPage(req)) || Response.error();
  }
}
