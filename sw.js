/* Ykp's Takip — çevrimdışı çalışma (service worker)
 * - Uygulama kabuğu (index.html, simgeler) ve CDN kütüphaneleri önbelleğe alınır.
 * - Sayfa: önce ağ, ağ yoksa önbellek (güncellemeler hemen gelir).
 * - Supabase istekleri ASLA önbelleğe alınmaz (veri ve oturum güvenliği).
 * - app.css / app-*.js dosyaları ?v=NN ile sürümlenir; her sürüm yeni adres olduğundan önbellekten hızlı gelir.
 * - Telefon bildirimleri (Web Push) burada gösterilir.
 * Yeni sürüm yayınlarken CACHE_VERSION değerini artırın.
 */
const CACHE_VERSION = "v10-2026-12-22b";
const SHELL_CACHE = "lgs-shell-" + CACHE_VERSION;
const CDN_CACHE = "lgs-cdn-" + CACHE_VERSION;
const SHELL_FILES = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./img/emblem-128.webp",
  "./img/emblem-400.webp"
];
const CDN_HOSTS = ["cdn.jsdelivr.net"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(SHELL_CACHE).then(c => c.addAll(SHELL_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith("lgs-") && k !== SHELL_CACHE && k !== CDN_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Supabase (veri, giriş, dosya) — dokunma.
  if (/\.supabase\.(co|in)$/.test(url.hostname)) return;

  // Sayfa açılışı: önce ağ, olmazsa önbellekteki uygulama.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then(c => c.put("./index.html", copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match("./index.html").then(r => r || caches.match("./")))
    );
    return;
  }

  // CDN kütüphaneleri: önbellekten ver, arkada güncelle.
  if (CDN_HOSTS.includes(url.hostname)) {
    event.respondWith(
      caches.open(CDN_CACHE).then(async cache => {
        const cached = await cache.match(req);
        const network = fetch(req).then(res => { if (res.ok || res.type === "opaque") cache.put(req, res.clone()); return res; }).catch(() => cached);
        return cached || network;
      })
    );
    return;
  }

  // Aynı sitedeki diğer dosyalar (uygulama kodu, simgeler, manifest): önbellek, yoksa ağ (ve önbelleğe yaz).
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then(r => r || fetch(req).then(res => {
        if (res.ok && (url.search.includes("v=") || /\.(png|webp|ico|webmanifest)$/.test(url.pathname))) {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then(c => c.put(req, copy)).catch(() => {});
        }
        return res;
      }))
    );
  }
});

// ---------- Telefon bildirimleri ----------
self.addEventListener("push", event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (_) { d = { title: "Öğrenci Takip", body: event.data ? event.data.text() : "" }; }
  const title = d.title || "Öğrenci Takip";
  event.waitUntil(self.registration.showNotification(title, {
    body: d.body || "",
    icon: "./icons/icon-192.png",
    badge: "./icons/icon-192.png",
    tag: d.tag || undefined,
    data: { url: d.url || "./" }
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || "./";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      for (const c of list) { if ("focus" in c) return c.focus(); }
      return self.clients.openWindow(target);
    })
  );
});
