const CACHE = "matbakhy-v36";
const ASSETS = ["./", "index.html", "style.css", "app.js", "cook.js", "mine.js", "plan.js", "tools.js", "data.js", "data-extra.js",
  "data-recipes-2.js", "data-recipes-3.js", "data-recipes-4.js", "data-recipes-5.js", "data-recipes-6.js", "data-recipes-7.js", "data-recipes-8.js", "data-recipes-9.js",
  "data-recipes-10.js", "data-recipes-11.js", "data-recipes-12.js", "data-methods-2.js", "data-images.js", "data-new-index.js", "data-new-6.js",
  "safety.js", "manifest.webmanifest", "about.html", "faq.html", "contact.html", "privacy.html", "pages.css",
  "cairo-arabic.woff2", "cairo-latin.woff2", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "favicon-32.png"];
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).catch(() => {}));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put("index.html", copy)).catch(() => {});
        return res;
      }).catch(() => caches.match("index.html").then((r) => r || caches.match("./")))
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => hit))
  );
});
