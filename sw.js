/*
 * Lets the installed game open without internet. Every file the game loads from its own site, and
 * its pixel font, is saved as it loads. Online, the newest copy is always fetched first, so updates
 * show up right away; offline, the saved copy is used. Food search, the barcode lookup, and
 * accounts go to other sites and are left alone (accounts keep their own offline copy).
 */
const CACHE = "bulk-baby-v1";
const FONT_HOSTS = ["fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const ours = url.origin === self.location.origin || FONT_HOSTS.includes(url.hostname);
  if (request.method !== "GET" || !ours) {
    return;
  }
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() =>
        caches
          .match(request, { ignoreSearch: request.mode === "navigate" })
          .then((saved) => saved ?? Response.error()),
      ),
  );
});
