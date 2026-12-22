// De dónde salen las fotos: Wikimedia Commons en vivo y, si falla,
// lo que ya está guardado en el dispositivo o el catálogo incluido.
import { SPECIES, speciesOf, getSpecies, findSpecies, GROUPS } from "./species.js";
import * as store from "./store.js";

const API = "https://commons.wikimedia.org/w/api.php";
const API_TIMEOUT = 9000;
const IMG_TIMEOUT = 15000;
const RETRY_AFTER = 20000;
export const CACHE_VIEWED = "monitos-fotos-v1";
export const CACHE_ALBUM = "monitos-album-v1";

// Restos que se cuelan en las categorías y no son el animal vivo.
const NOISE = /skull|\bskin\b|\bpelt|\bfur\b|footprint|\bwound|jaw|mandible|bestanddeelnr|anefo|lccn|\b(1[6-8]\d\d|19[0-7]\d)\b|skelet|squelette|taxiderm|stuffed|specimen|museum|drawing|sketch|illustrat|engraving|painting|\bart\b|\bmap\b|\brange\b|stamp|statue|statuette|sculpt|figur|toy|logo|diagram|dissect|anatom|corpse|dead|\bbones?\b|\bplate\b|poster|book|\bsigns?\b|hybrid|mixed|\bmix\b|\bhands?\b|\bfoot\b|tooth|teeth|dent|enclosure|house|exhibit|cage|postcard|carte|histor|president|soldier|\barmy\b|military|\bcar\b|comic|arcade|\bpcb\b|costume|tattoo|x-?ray|\becg\b|chromosom|\bcells?\b|\bwith (a )?(man|woman|girl|boy|owner)/i;
const PD = /\bcc0\b|public domain|dominio público|^pd\b|no restrictions/i;

let catalog = [];
let apiDownUntil = 0;
const stock = new Map(); // "especie|pd" → fotos listas para usar
const shown = new Set(); // ids ya mostrados en esta sesión

export const isPD = (item) => PD.test(item.license || "");
export const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export async function loadCatalog() {
  const res = await fetch("./catalog.json");
  if (!res.ok) throw new Error("catalog.json no disponible");
  catalog = (await res.json()).items || [];
  return catalog;
}

// ── API de Commons ──
const plain = (html) =>
  (new DOMParser().parseFromString(html || "", "text/html").body.textContent || "").replace(/\s+/g, " ").trim();
const httpsUrl = (value) => {
  try {
    const u = new URL(value, "https://commons.wikimedia.org");
    return u.protocol === "https:" || u.protocol === "http:" ? u.href.replace(/^http:/, "https:") : "";
  } catch { return ""; }
};

async function query(params) {
  const qs = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", origin: "*",
    prop: "imageinfo", iiprop: "url|mime|extmetadata", iiurlwidth: "960",
    iiextmetadatafilter: "Artist|LicenseShortName|LicenseUrl|ObjectName",
    ...params
  });
  const res = await fetch(`${API}?${qs}`, { signal: AbortSignal.timeout(API_TIMEOUT) });
  if (!res.ok) throw new Error(`Commons respondió ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error.info || data.error.code);
  return data.query?.pages || [];
}

function toItem(page, sp = null) {
  const info = page.imageinfo?.[0];
  if (!info?.thumburl) return null;
  const meta = info.extmetadata || {};
  const fileName = page.title.replace(/^[^:]+:/, "").replace(/\.\w+$/, "").replace(/_/g, " ");
  return {
    id: `wm-${page.pageid}`,
    sp: sp?.id || null,
    group: sp?.group || null,
    title: plain(meta.ObjectName?.value) || fileName,
    url: httpsUrl(info.thumburl).split("?")[0], // sin parámetros de rastreo
    original: httpsUrl(info.url).split("?")[0],
    page: httpsUrl(info.descriptionurl),
    author: plain(meta.Artist?.value).slice(0, 120),
    license: plain(meta.LicenseShortName?.value),
    licenseUrl: meta.LicenseUrl?.value ? httpsUrl(meta.LicenseUrl.value) : ""
  };
}

const licenseTerm = () => (store.getSetting("onlyPD") ? " haslicense:unrestricted" : "");
const allowed = (item) => !store.getSetting("onlyPD") || isPD(item);

async function searchFiles(search, limit, sp, extra = {}) {
  const pages = await query({
    generator: "search", gsrsearch: search + licenseTerm(),
    gsrnamespace: "6", gsrlimit: String(limit), ...extra
  });
  return pages
    .sort((a, b) => (a.index || 0) - (b.index || 0))
    .map((p) => toItem(p, sp))
    .filter((i) => i && allowed(i));
}

async function fetchSpecies(sp) {
  const items = await searchFiles(`filemime:image/jpeg deepcat:"${sp.cat}"`, 50, sp, { gsrsort: "random" });
  return items.filter((i) => {
    const file = decodeURIComponent(i.page.split("/").pop()).replace(/_/g, " ");
    return sp.words.test(file) && !NOISE.test(`${file} ${i.title}`);
  });
}

/** Búsqueda libre. Si el texto es una especie conocida, usa su categoría. */
export async function search(text) {
  const sp = findSpecies(text);
  if (sp) {
    const items = await fetchSpecies(sp);
    if (items.length) return items;
  }
  const clean = text.replace(/[":|]/g, " ").trim();
  return searchFiles(`filetype:bitmap ${clean}`, 30, null);
}

// ── Carga de la imagen ──
export function preload(url, timeout = IMG_TIMEOUT) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const timer = setTimeout(() => { img.src = ""; reject(new Error("tiempo agotado")); }, timeout);
    img.crossOrigin = "anonymous"; // permite que el service worker guarde la foto
    img.onload = () => { clearTimeout(timer); resolve(img); };
    img.onerror = () => { clearTimeout(timer); reject(new Error("no cargó")); };
    img.src = url;
  });
}

/** Versión pequeña para miniaturas (330 px es un tamaño estándar de Commons). */
export const thumbUrl = (item) => item.url.replace(/\/960px-/, "/330px-");

// ── Fotos guardadas en el dispositivo ──
async function cachedUrls() {
  if (!("caches" in window)) return new Set();
  const lists = await Promise.all([CACHE_VIEWED, CACHE_ALBUM].map(async (n) => (await caches.open(n)).keys()));
  return new Set(lists.flat().map((r) => r.url));
}
export async function countCached() {
  if (!("caches" in window)) return 0;
  return (await cachedUrls()).size;
}
export const clearViewed = () => caches.delete(CACHE_VIEWED);

export async function keepOffline(item) {
  if (!("caches" in window)) return;
  try {
    const cache = await caches.open(CACHE_ALBUM);
    for (const url of new Set([item.url, thumbUrl(item)])) {
      const res = await fetch(url, { mode: "cors", credentials: "omit" });
      if (res.ok) await cache.put(url, res);
    }
  } catch { /* sin red: se guardará al volver a verla */ }
}
export async function dropOffline(item) {
  if (!("caches" in window)) return;
  const cache = await caches.open(CACHE_ALBUM);
  await Promise.all([cache.delete(item.url), cache.delete(thumbUrl(item))]);
}

async function fallbackItems(match) {
  const known = new Map();
  for (const i of [...store.getAlbum(), ...store.getRecents(), ...catalog]) {
    if (!known.has(i.id) && match(i) && allowed(i)) known.set(i.id, i);
  }
  const cached = await cachedUrls();
  const fresh = (list) => [...shuffle(list.filter((i) => !shown.has(i.id))), ...shuffle(list.filter((i) => shown.has(i.id)))];
  const all = [...known.values()];
  const saved = fresh(all.filter((i) => cached.has(new URL(i.url).href)));
  const remote = navigator.onLine ? fresh(all.filter((i) => !saved.includes(i))).slice(0, 6) : [];
  return [...saved, ...remote];
}

// ── Elegir la siguiente foto ──
function pickSpecies(group, avoid) {
  const real = group === "all" ? shuffle(["monkey", "cat", "dog"])[0] : group;
  const list = speciesOf(real).filter((s) => !avoid.has(s.id));
  return shuffle(list)[0] || null;
}

/** Foto del catálogo aún no vista, repartiendo por especie y no por cantidad. */
function pickCatalog(group, avoid, needSpecies) {
  const items = catalog.filter((i) => allowed(i) && !shown.has(i.id) && !avoid.has(i.sp)
    && (i.sp || !needSpecies) && (group === "all" || i.group === group));
  const real = group === "all" ? shuffle([...new Set(items.map((i) => i.group))])[0] : group;
  const sp = shuffle([...new Set(items.filter((i) => i.group === real).map((i) => i.sp))])[0];
  return shuffle(items.filter((i) => i.sp === sp))[0] || null;
}

async function takeLive(sp) {
  const key = `${sp.id}|${store.getSetting("onlyPD")}`;
  if (!stock.has(key)) stock.set(key, fetchSpecies(sp));
  let items;
  try { items = await stock.get(key); }
  catch (err) { stock.delete(key); throw err; }
  const fresh = items.findIndex((i) => !shown.has(i.id));
  if (fresh >= 0) return items.splice(fresh, 1)[0];
  if (items.length) stock.delete(key); // todo repetido: la próxima vez, pedir más
  return items.shift() || null;
}

/**
 * Devuelve { item, img } con la foto ya descargada.
 * @param {string} group  monkey | cat | dog | all
 * @param {object} opts   avoid: especies a evitar · game: exige especie conocida
 *                        y usa primero el catálogo, para no saturar la API
 */
export async function nextPhoto(group, { avoid = [], game = false } = {}) {
  const skip = new Set(avoid);
  const settle = loadItem;

  // Commons limita las peticiones seguidas: el catálogo cubre los juegos
  // y la mitad de Explorar mientras le queden fotos sin ver.
  if (navigator.onLine && (game || Math.random() < 0.5)) {
    const failed = new Set();
    while (failed.size < 3) {
      const item = pickCatalog(group, new Set([...skip, ...failed]), game);
      if (!item) break;
      try { return await settle(item); } catch { failed.add(item.sp); }
    }
  }

  if (navigator.onLine && Date.now() > apiDownUntil) {
    for (let tries = 0; tries < 6; tries++) {
      const sp = pickSpecies(group, skip);
      if (!sp) break;
      let item;
      try { item = await takeLive(sp); }
      catch (err) {
        console.warn("Commons no disponible:", err);
        apiDownUntil = Date.now() + RETRY_AFTER;
        break;
      }
      if (!item) { skip.add(sp.id); continue; }
      try { return await settle(item); } catch { /* foto rota: probar otra */ }
    }
  }

  const banned = new Set(avoid);
  const options = await fallbackItems((i) =>
    (group === "all" || i.group === group) && !(i.sp && banned.has(i.sp)) && (!game || i.sp));
  for (const item of options.slice(0, 8)) {
    try { return await settle(item); } catch { /* siguiente */ }
  }
  throw new Error(options.length ? "no-load" : "no-photos");
}
/** Descarga una foto concreta y devuelve { item, img }. */
export async function loadItem(item) {
  const img = await preload(item.url);
  shown.add(item.id);
  return { item, img };
}

/**
 * Reto del día: las mismas fotos y opciones para todo el mundo. Sale del
 * catálogo y siempre de dominio público, sin depender de los ajustes.
 * @param {string} date AAAA-MM-DD
 */
export function dailyPlan(date) {
  const items = catalog.filter((i) => i.sp && isPD(i)).sort((a, b) => (a.id < b.id ? -1 : 1));
  let seed = 2166136261;
  for (const ch of `monitos-${date}`) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  const random = () => { // mulberry32
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const mix = (list) => list.map((v) => [random(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const plan = [];
  for (const [group, count] of [["monkey", 3], ["cat", 1], ["dog", 1]]) {
    const species = mix(speciesOf(group).filter((s) => items.some((i) => i.sp === s.id)));
    if (species.length < count) return null;
    for (const s of species.slice(0, count)) {
      plan.push({
        photos: mix(items.filter((i) => i.sp === s.id)), // la primera que cargue
        options: mix([s, ...mix(speciesOf(group).filter((o) => o.id !== s.id)).slice(0, 3)])
      });
    }
  }
  return mix(plan);
}
export const retryNow = () => { apiDownUntil = 0; };

/** Recupera los favoritos de la versión anterior, que solo guardaban el id. */
export async function recoverPending() {
  const ids = store.getPending();
  if (!ids.length || !navigator.onLine) return 0;
  const batch = ids.slice(0, 50);
  const pages = await query({ pageids: batch.join("|") });
  let n = 0;
  for (const p of pages) {
    const item = toItem(p);
    if (item && store.addToAlbum(item)) { n++; keepOffline(item); }
  }
  store.setPending(ids.slice(50));
  return n;
}

export const displayName = (item) => getSpecies(item.sp)?.name || item.title;
export const emojiFor = (item) => GROUPS[item.group]?.emoji || "🖼️";
export const TOTAL_SPECIES = SPECIES.length;
