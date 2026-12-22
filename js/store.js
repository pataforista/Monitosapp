// Todo lo que se recuerda entre visitas vive aquí (localStorage).
const read = (key, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch { return fallback; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; } // modo privado o almacenamiento lleno
};

const K = {
  settings: "monitos_settings_v1",
  album: "monitos_album_v1",
  pending: "monitos_album_pending_v1",
  recents: "monitos_recents_v1",
  seen: "monitos_seen_v1",
  records: "monitos_records_v1"
};
const OLD_FAVS = "monkey_favs_v1";
const OLD_EXTRAS = "monkey_extra_catalog_v1";
const MAX_RECENTS = 120;

// ── Ajustes ──
const settings = { animal: "monkey", onlyPD: true, sound: true, ...read(K.settings, {}) };
export const getSetting = (k) => settings[k];
export function setSetting(k, v) { settings[k] = v; write(K.settings, settings); }

// ── Álbum (fotos guardadas) ──
let album = read(K.album, []);
if (!Array.isArray(album)) album = [];
export const getAlbum = () => album;
export const inAlbum = (item) => !!item && album.some((i) => i.id === item.id);
export function addToAlbum(item, index = 0) {
  if (inAlbum(item)) return true;
  const next = [...album];
  next.splice(index, 0, item);
  if (!write(K.album, next)) return false;
  album = next;
  return true;
}
export function removeFromAlbum(id) {
  const index = album.findIndex((i) => i.id === id);
  if (index < 0) return -1;
  album = album.filter((i) => i.id !== id);
  write(K.album, album);
  return index;
}

// ── Vistas recientemente (sirve para el modo sin conexión) ──
let recents = read(K.recents, []);
if (!Array.isArray(recents)) recents = [];
export const getRecents = () => recents;
export function addRecent(item) {
  recents = [item, ...recents.filter((i) => i.id !== item.id)].slice(0, MAX_RECENTS);
  write(K.recents, recents);
}

// ── Colección de especies ──
const seen = new Set(read(K.seen, []));
export const seenSpecies = () => seen;
/** Devuelve true si la especie es nueva en la colección. */
export function markSeen(sp) {
  if (!sp || seen.has(sp)) return false;
  seen.add(sp);
  write(K.seen, [...seen]);
  return true;
}

// ── Récords ──
const records = read(K.records, {});
export const getRecord = (name) => records[name] ?? null;
/** Guarda el valor si supera al anterior; `lower` indica que menos es mejor. */
export function saveRecord(name, value, lower = false) {
  const prev = getRecord(name);
  if (prev !== null && (lower ? value >= prev : value <= prev)) return false;
  records[name] = value;
  write(K.records, records);
  return true;
}

// ── Reto del día ──
const DAILY = "monitos_daily_v1";
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const today = () => dayKey(new Date());
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dayKey(d); };
export const getDaily = () => read(DAILY, null);
export const dailyDone = () => getDaily()?.date === today();
/** Días seguidos, o 0 si la racha ya se cortó. */
export const dailyDays = () => {
  const d = getDaily();
  return d && (d.date === today() || d.date === yesterday()) ? d.days : 0;
};
export function saveDaily(date, score, marks) {
  if (getDaily()?.date === date) return;
  write(DAILY, { date, score, marks, days: dailyDays() + 1 });
}

// ── Migración desde la versión anterior ──
// Antes los favoritos guardaban solo el id, sin forma de verlos. Los del
// catálogo se recuperan aquí; los de Wikimedia, con su número de página
// (ver recoverPending en photos.js).
export const hasOldData = () => !!(read(OLD_FAVS, null) || read(OLD_EXTRAS, null));
export function migrateOldData(catalog) {
  const favs = read(OLD_FAVS, null);
  const extras = read(OLD_EXTRAS, null);
  if (!favs && !extras) return;

  const byId = new Map(catalog.map((i) => [i.id, i]));
  const pending = new Set(read(K.pending, []));
  for (const id of Array.isArray(favs) ? favs : []) {
    const pageid = /^wm-(?:live-|cat-)?(\d+)$/.exec(id)?.[1];
    if (byId.has(id)) addToAlbum(byId.get(id));
    else if (pageid) pending.add(pageid);
  }
  for (const it of Array.isArray(extras) ? extras : []) {
    const pageid = /^wm-(?:live-|cat-)?(\d+)$/.exec(it?.id)?.[1];
    if (pageid) pending.add(pageid);
  }
  if (!write(K.pending, [...pending])) return;
  localStorage.removeItem(OLD_FAVS);
  localStorage.removeItem(OLD_EXTRAS);
}
export const getPending = () => read(K.pending, []);
export const setPending = (ids) => write(K.pending, ids);
