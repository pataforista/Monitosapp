// Sube VERSION cuando cambie la lista de archivos.
const VERSION = "v5";
const APP = `monitos-app-${VERSION}`;
const VIEWED = "monitos-fotos-v1";
const ALBUM = "monitos-album-v1";
const MAX_VIEWED = 150;
const PHOTO_HOSTS = ["upload.wikimedia.org", "thumb.wikimedia.org"];

const FILES = [
  "./", "./index.html", "./styles.css", "./app.js", "./catalog.json", "./manifest.webmanifest",
  "./js/species.js", "./js/store.js", "./js/photos.js", "./js/ui.js",
  "./js/explore.js", "./js/quiz.js", "./js/memory.js", "./js/gallery.js",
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
      if (ours && ![APP, VIEWED, ALBUM].includes(name)) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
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
