/* The store's service worker: makes it work like an app on a phone.
   - pictures and built files: kept on the phone after the first view (fast, and they still show offline)
   - pages: always fresh from the server; when there is no internet, a friendly offline page is shown instead
   - the admin console, account pages and every API call are never cached */
const VERSION = "v1";
const STATIC = `ls-static-${VERSION}`;
const IMAGES = `ls-images-${VERSION}`;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(STATIC).then((c) => c.add("/offline")).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => ![STATIC, IMAGES].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith("/api/images/")) {                      // pictures never change once saved
    e.respondWith(caches.open(IMAGES).then(async (c) => { const hit = await c.match(req); if (hit) return hit; const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res; }));
    return;
  }
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    e.respondWith(caches.open(STATIC).then(async (c) => { const hit = await c.match(req); if (hit) return hit; const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res; }));
    return;
  }
  if (req.mode === "navigate" && !url.pathname.startsWith("/admin") && !url.pathname.startsWith("/account") && !url.pathname.startsWith("/api")) {
    e.respondWith(fetch(req).catch(async () => (await caches.match("/offline")) || new Response("You are offline.", { status: 503 })));
  }
});
