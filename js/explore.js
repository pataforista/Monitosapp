// Explorar: una foto a la vez, con anterior, guardar y compartir.
import { GROUPS, getSpecies } from "./species.js";
import * as store from "./store.js";
import * as photos from "./photos.js";
import { $, credit, sound, status, toast } from "./ui.js";

const history = [];
let pos = -1;
let ahead = null;   // foto que se va cargando mientras miras la actual
let ticket = 0;     // descarta respuestas de toques anteriores
let hooks = {};
let loading = null; // { ticket, key } de la búsqueda en curso
let stale = false;  // el filtro cambió mientras se veía otra pestaña

const current = () => history[pos] || null;
const context = () => `${store.getSetting("animal")}|${store.getSetting("onlyPD")}`;

export function init(callbacks) {
  hooks = callbacks;
  $("btnNext").addEventListener("click", next);
  $("btnPrev").addEventListener("click", prev);
  $("btnFav").addEventListener("click", toggleFav);
  $("btnShare").addEventListener("click", share);
  $("btnRetry").addEventListener("click", () => { photos.retryNow(); next(); });
  $("btnAllowCC").addEventListener("click", () => hooks.allowAll());
  setupSwipe($("frame"));
  renderLabels();
}

export function renderLabels() {
  const g = GROUPS[store.getSetting("animal")];
  $("btnNext").textContent = `${g.next} ${g.emoji}`;
}

/** Al abrir la pestaña: carga una foto si no hay ninguna o si cambió el filtro. */
export function enter() { if (stale || !current()) { stale = false; next(); } }

/** Cambió el animal o el filtro: lo precargado ya no sirve. */
export function reset(visible) {
  ahead = null;
  history.length = pos + 1;
  renderLabels();
  stale = !visible;
  if (visible) next();
}

function prepare() {
  const last = current()?.item.sp;
  ahead = { key: context(), promise: photos.nextPhoto(store.getSetting("animal"), { avoid: last ? [last] : [] }) };
  ahead.promise.catch(() => { });
}

export async function next() {
  if (pos < history.length - 1) { pos++; return render(); }
  // Tocar muchas veces seguidas no debe reiniciar la espera.
  if (loading?.ticket === ticket && loading.key === context()) return;
  const mine = ++ticket;
  loading = { ticket: mine, key: context() };
  setBusy(true);
  if (ahead?.key !== context()) prepare();
  const { promise } = ahead;
  ahead = null;
  try {
    const photo = await promise;
    if (mine !== ticket) return;
    show(photo.item);
    prepare();
  } catch (err) {
    if (mine !== ticket) return;
    loading = null;
    showError(err.message);
  }
}

function prev() {
  if (pos <= 0) return;
  ticket++;
  pos--;
  render();
}

/** Muestra una foto concreta (desde el álbum o el buscador). */
export function show(item) {
  stale = false;
  history.length = pos + 1;
  history.push({ item });
  if (history.length > 60) history.shift();
  pos = history.length - 1;
  render();
}

function setBusy(busy) {
  $("frame").classList.toggle("busy", busy);
  $("frame").setAttribute("aria-busy", String(busy));
  if (busy) { $("photoError").hidden = true; status("Buscando foto…"); }
}

async function render() {
  const mine = ++ticket;
  const { item } = current();
  const sp = getSpecies(item.sp);
  const name = photos.displayName(item);
  setBusy(true);
  try { await photos.preload(item.url); }
  catch {
    if (mine === ticket) showError("no-load");
    return;
  }
  if (mine !== ticket) return;

  const img = $("photo");
  img.src = item.url;
  img.alt = sp ? `Foto de ${sp.name}` : item.title;
  img.hidden = $("photoBack").hidden = false;
  $("photoBack").src = item.url;
  $("photoName").textContent = name;
  $("photoFact").textContent = sp ? sp.fact : "";
  $("photoFact").hidden = !sp;
  $("photoCredit").replaceChildren(credit(item));
  $("btnShare").disabled = $("btnFav").disabled = false;
  renderNav();
  setBusy(false);

  store.addRecent(item);
  const isNew = store.markSeen(item.sp);
  $("photoNew").hidden = !isNew;
  if (isNew) hooks.collected();
  status(navigator.onLine ? "Listo." : "Sin conexión: usando fotos guardadas.");
}

function renderNav() {
  $("btnPrev").disabled = pos <= 0;
  const fav = store.inAlbum(current()?.item);
  $("btnFav").textContent = fav ? "★ Guardada" : "☆ Guardar";
  $("btnFav").setAttribute("aria-pressed", String(fav));
}
export const refresh = () => { if (current()) renderNav(); };

function showError(reason) {
  setBusy(false);
  sound("bad");
  const filtered = reason === "no-photos" && store.getSetting("onlyPD") && navigator.onLine;
  $("photoError").hidden = false;
  $("btnAllowCC").hidden = !filtered;
  $("errorText").textContent = !navigator.onLine
    ? "No hay internet y no queda ninguna foto guardada de este grupo. El memorama sí funciona sin conexión."
    : filtered
      ? "No encontré fotos de dominio público. Puedes reintentar o incluir también las Creative Commons."
      : "Wikimedia no respondió. Espera unos segundos y reintenta.";
  status("No se pudo cargar la foto.");
}

function toggleFav() {
  const item = current()?.item;
  if (item) hooks.toggleAlbum(item);
}

async function share() {
  const item = current()?.item;
  if (!item) return;
  const data = { title: photos.displayName(item), text: `Mira: ${photos.displayName(item)} ${photos.emojiFor(item)}`, url: item.page || item.url };
  try {
    if (navigator.share) await navigator.share(data);
    else { await navigator.clipboard.writeText(data.url); toast("Enlace copiado."); }
  } catch (err) {
    if (err.name !== "AbortError") toast("No se pudo compartir en este navegador.");
  }
}

export function onKey(e) {
  if (e.key === "ArrowRight") next();
  else if (e.key === "ArrowLeft") prev();
  else if (e.key.toLowerCase() === "g") toggleFav();
  else return false;
  return true;
}

function setupSwipe(node) {
  let start = null;
  node.addEventListener("pointerdown", (e) => { start = e.isPrimary && e.pointerType !== "mouse" ? [e.clientX, e.clientY] : null; });
  node.addEventListener("pointerup", (e) => {
    if (!start) return;
    const dx = e.clientX - start[0], dy = e.clientY - start[1];
    start = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) next(); else prev();
  });
  node.addEventListener("pointercancel", () => { start = null; });
}
