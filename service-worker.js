// Sube VERSION cuando cambie la lista de archivos.
const VERSION = "v10";
const APP = `monitos-app-${VERSION}`;
const VIEWED = "monitos-fotos-v1";
const ALBUM = "monitos-album-v1";
const STATE = "monitos-estado-v1";
const MAX_VIEWED = 150;
const PHOTO_HOSTS = ["upload.wikimedia.org", "thumb.wikimedia.org"];

const FILES = [
  "./", "./index.html", "./styles.css", "./app.js", "./catalog.json", "./manifest.webmanifest",
  "./js/species.js", "./js/store.js", "./js/photos.js", "./js/ui.js",
  "./js/explore.js", "./js/quiz.js", "./js/memory.js", "./js/gallery.js", "./js/reminder.js", "./js/acceso.js",
  "./fonts/vt323.woff2", "./favicon.ico", "./icons/icon-192.png", "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(APP);
    await cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      // Solo cachés de esta app: el dominio puede alojar otras.
      const ours = /^(monitos-|app-shell-|monkey-images-)/.test(name);
      if (ours && ![APP, VIEWED, ALBUM, STATE].includes(name)) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

// ── Recordatorio del reto diario (ver js/reminder.js) ──
self.addEventListener("periodicsync", (event) => {
  if (event.tag === "reto-diario") event.waitUntil(remind());
});

async function remind() {
  const cache = await caches.open(STATE);
  const saved = await cache.match("./estado");
  if (!saved) return;
  const state = await saved.json();
  const d = new Date();
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const sleeping = d.getHours() < 9 || d.getHours() >= 21;
  // Tras tres avisos sin respuesta se calla hasta que la persona vuelva a abrir la app.
  if (!state.ready || state.done === day || state.notified === day || state.ignored >= 3 || sleeping) return;
  await self.registration.showNotification("Hay reto nuevo 🐒", {
    body: "Cinco fotos pixeladas. ¿Quién es?", tag: "reto-diario", lang: "es",
    icon: "./icons/icon-192.png", badge: "./icons/icon-192.png"
  });
  await self.navigator.setAppBadge?.();
  await cache.put("./estado", new Response(JSON.stringify({ ...state, notified: day, ignored: state.ignored + 1 })));
}

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = new URL("./#jugar", self.registration.scope).href;
    const [open] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (!open) return self.clients.openWindow(target);
    await open.focus();
    return open.navigate(target).catch(() => { });
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.pathname.endsWith("/_pase")) return; // la suscripción siempre se pregunta al servidor
  if (url.origin === location.origin) event.respondWith(appFile(event));
  // Solo peticiones CORS: una respuesta opaca no se puede comprobar ni reutilizar bien.
  else if (PHOTO_HOSTS.includes(url.hostname) && request.mode === "cors" && request.destination === "image") {
    event.respondWith(photo(event));
  }
});

// Archivos de la app: red primero (siempre al día) y caché si tarda o no hay red.
async function appFile(event) {
  const { request } = event;
  const cache = await caches.open(APP);
  const cached = await cache.match(request, { ignoreSearch: request.mode === "navigate" })
    || (request.mode === "navigate" ? await cache.match("./index.html") : undefined);
  const network = fetch(request, { cache: "no-cache" }).then(async (res) => {
    if (res.ok) await cache.put(request, res.clone());
    return res;
  });
  if (!cached) return network;
  event.waitUntil(network.catch(() => { }));
  const slow = new Promise((resolve) => setTimeout(resolve, 2500, cached));
  return Promise.race([network.then((res) => (res.ok ? res : cached), () => cached), slow]);
}

// Fotos: caché primero; se conservan las últimas MAX_VIEWED además del álbum.
async function photo(event) {
  const { request } = event;
  const saved = await (await caches.open(ALBUM)).match(request.url);
  if (saved) return saved;
  const cache = await caches.open(VIEWED);
  const hit = await cache.match(request.url);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok) {
    const copy = res.clone();
    event.waitUntil((async () => {
      await cache.put(request.url, copy);
      const keys = await cache.keys();
      await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_VIEWED)).map((k) => cache.delete(k)));
    })().catch(() => { }));
  }
  return res;
}
