import { GROUPS } from "./js/species.js";
import * as store from "./js/store.js";
import * as photos from "./js/photos.js";
import * as explore from "./js/explore.js";
import * as quiz from "./js/quiz.js";
import * as memory from "./js/memory.js";
import * as reminder from "./js/reminder.js";
import * as gallery from "./js/gallery.js";
import { comprobarAcceso } from "./js/acceso.js";
import { $, canInstall, el, install, sound, status, toast } from "./js/ui.js";

const VIEWS = ["explorar", "jugar", "album", "buscar"];
// Direcciones de versiones anteriores (enlaces compartidos, calendario, avisos).
const ALIAS = { adivina: "jugar", memorama: "jugar" };
let view = "";

// ── Pestañas (la dirección cambia, así que «atrás» funciona) ──
function route() {
  const hash = location.hash.slice(1);
  const asked = ALIAS[hash] || hash;
  const name = VIEWS.includes(asked) ? asked : "explorar";
  if (name === view) return;
  if (view === "jugar") closeGames();
  view = name;
  setMinimized(false);
  for (const v of VIEWS) {
    $(`view-${v}`).hidden = v !== name;
    const tab = document.querySelector(`.tab[href="#${v}"]`);
    if (!tab) continue; // Buscar vive dentro de Explorar
    if (v === (name === "buscar" ? "explorar" : name)) tab.setAttribute("aria-current", "page"); else tab.removeAttribute("aria-current");
  }
  renderFilters();
  scrollTo(0, 0);
  if (name === "explorar") { explore.refresh(); explore.enter(); }
  if (name === "album") gallery.renderAlbum();
  if (name === "buscar") gallery.refreshTiles();
  if (name !== "explorar") status("Listo.");
}

/** Vuelve a la lista de juegos. */
function closeGames() { quiz.renderStart(); memory.renderStart(); }

// ── Filtros compartidos ──
function renderFilters() {
  $("hub").hidden = !!($("quizBody").childElementCount || $("memoryBody").childElementCount);
  $("filters").hidden = view === "jugar" || view === "album";
  $(view === "jugar" ? "playSlot" : "exploreSlot").append($("animals"));
  $("animals").hidden = $("goSearch").hidden = view === "buscar";
  $("goBack").hidden = view !== "buscar";
  $("pdCheck").hidden = view !== "buscar";
  renderDaily();
  for (const b of $("animals").querySelectorAll("button")) {
    b.setAttribute("aria-pressed", String(b.dataset.animal === store.getSetting("animal")));
  }
  $("onlyPD").checked = store.getSetting("onlyPD");
}

/** Invita al reto mientras no se haya jugado hoy. */
function renderDaily() {
  const open = quiz.dailyReady() && !store.dailyDone();
  $("dailyBanner").hidden = !open || view !== "explorar";
  $("dailyDot").hidden = !open;
  const days = store.dailyDays();
  $("dailyDays").textContent = days > 1 ? ` · 🔥 ${days} días` : "";
}

function setAnimal(animal) {
  if (animal === store.getSetting("animal")) return;
  store.setSetting("animal", animal);
  renderFilters();
  quiz.renderStart();
  explore.reset(view === "explorar");
}

function setOnlyPD(value) {
  store.setSetting("onlyPD", value);
  renderFilters();
  if (view === "buscar") gallery.refreshSearch();
  explore.reset(view === "explorar");
}

// ── Álbum ──
function toggleAlbum(item) {
  if (store.inAlbum(item)) {
    const index = store.removeFromAlbum(item.id);
    photos.dropOffline(item);
    toast("Foto quitada del álbum.", { label: "Deshacer", run: () => { store.addToAlbum(item, index); photos.keepOffline(item); refreshAlbumViews(); } });
  } else if (store.addToAlbum(item)) {
    photos.keepOffline(item);
    sound("good");
    toast("★ Guardada en tu álbum.");
  } else toast("No hay espacio para guardar más fotos.");
  refreshAlbumViews();
}
function refreshAlbumViews() {
  explore.refresh();
  if (view === "album") gallery.renderAlbum();
  if (view === "buscar") gallery.refreshTiles();
}
const renderCollected = () => { $("collected").textContent = `Especies ${store.seenSpecies().size}/${photos.TOTAL_SPECIES}`; };

// ── Escritorio: ventana, reloj y menú Inicio ──
function setMinimized(min) {
  $("window").hidden = min;
  $("taskApp").classList.toggle("pressed", !min);
  $("taskApp").setAttribute("aria-pressed", String(!min));
}

function setupDesktop() {
  $("btnMin").addEventListener("click", () => { setMinimized(true); $("taskApp").focus(); });
  $("btnMax").addEventListener("click", () => $("window").classList.toggle("maximized"));
  $("btnClose").addEventListener("click", () => { setMinimized(true); $("taskApp").focus(); toast("Los changos siguen aquí abajo, en la barra. 🐒"); });
  $("taskApp").addEventListener("click", () => setMinimized(!$("window").hidden));

  const tickClock = () => { $("clock").textContent = new Date().toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hour12: false }); };
  tickClock();
  setInterval(tickClock, 10000);

  const menu = $("startMenu"), start = $("startBtn");
  const toggleMenu = async (open) => {
    menu.hidden = !open;
    start.setAttribute("aria-expanded", String(open));
    if (!open) return;
    renderSound();
    $("menuInstall").hidden = !canInstall();
    $("menuPD").textContent = store.getSetting("onlyPD") ? "☑ Solo dominio público" : "☐ Solo dominio público";
    menu.querySelector("button:not([hidden])").focus();
    $("cachedCount").textContent = `(${await photos.countCached()})`;
  };
  start.addEventListener("click", () => toggleMenu(menu.hidden));
  document.addEventListener("click", (e) => {
    if (!menu.hidden && !menu.contains(e.target) && !start.contains(e.target)) toggleMenu(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.hidden) { toggleMenu(false); start.focus(); }
  });

  const renderSound = () => {
    const on = store.getSetting("sound");
    $("menuSound").textContent = on ? "🔊 Sonido: sí" : "🔇 Sonido: no";
    $("trayIcon").textContent = on ? "🔊" : "🔇";
    $("trayIcon").setAttribute("aria-label", on ? "Silenciar sonido" : "Activar sonido");
  };
  const flipSound = () => { store.setSetting("sound", !store.getSetting("sound")); renderSound(); sound("good"); };
  renderSound();
  $("menuSound").addEventListener("click", flipSound);
  $("trayIcon").addEventListener("click", flipSound);

  const item = (id, run) => $(id).addEventListener("click", () => { toggleMenu(false); run(); });
  item("menuHelp", () => $("help").showModal());
  item("menuClear", async () => {
    await photos.clearViewed();
    toast("Fotos vistas borradas. Las de tu álbum siguen guardadas.");
  });
  item("menuOff", () => $("shutdown").showModal());
  $("shutdown").addEventListener("click", () => $("shutdown").close());

  item("menuInstall", install);
  item("menuRemind", reminder.open);
  reminder.init(quiz.dailyReady);
  item("menuPD", () => {
    const only = !store.getSetting("onlyPD");
    setOnlyPD(only);
    toast(only ? "Solo fotos de dominio público." : "También fotos Creative Commons, con su crédito.");
  });
}

function setupKeys() {
  document.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.target.matches("input, textarea") || document.querySelector("dialog[open]") || !$("startMenu").hidden || $("window").hidden) return;
    const handled = view === "explorar" ? explore.onKey(e) : view === "jugar" ? quiz.onKey(e) : false;
    if (handled) e.preventDefault();
  });
}

async function init() {
  comprobarAcceso();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js").catch((err) => console.warn("Sin modo offline:", err));
  }

  $("animals").append(...Object.entries(GROUPS).map(([id, g]) =>
    el("button", { class: "btn chip", type: "button", "data-animal": id, onclick: () => setAnimal(id) }, el("span", { "aria-hidden": "true" }, g.emoji), g.label)));
  $("onlyPD").addEventListener("change", (e) => setOnlyPD(e.target.checked));
  document.addEventListener("click", (e) => { if (e.target.closest(".btn:not(.option), .tab")) sound("click"); });

  const collected = renderCollected;
  explore.init({ toggleAlbum, collected, allowAll: () => setOnlyPD(false) });
  quiz.init({ collected, layout: renderFilters, remind: reminder.open, dailyDone: () => reminder.sync(true) });
  memory.init({ collected, layout: renderFilters });
  document.querySelector('.tab[href="#jugar"]').addEventListener("click", () => { if (view === "jugar") closeGames(); });
  gallery.init({ toggleAlbum, open: (item) => { explore.show(item); location.hash = "explorar"; } });
  $("dailyPlay").addEventListener("click", () => { location.hash = "jugar"; route(); quiz.startDaily(); });
  setupDesktop();
  setupKeys();
  renderCollected();

  try {
    await photos.loadCatalog();
    if (store.hasOldData()) {
      const res = await fetch("./catalogo-anterior.json");
      if (res.ok) store.migrateOldData((await res.json()).items);
    }
  } catch (err) { console.warn(err); }

  quiz.renderStart();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { renderDaily(); reminder.sync(quiz.dailyReady()); } }); // pudo cambiar el día
  addEventListener("hashchange", route);
  addEventListener("online", () => { photos.retryNow(); status("De vuelta en línea."); });
  addEventListener("offline", () => status("Sin conexión: usando fotos guardadas."));
  route();
  reminder.sync(quiz.dailyReady()).catch((err) => console.warn(err));

  photos.recoverPending()
    .then((n) => { if (n) { toast(`Recuperé ${n} de tus favoritos anteriores en el álbum.`); refreshAlbumViews(); } })
    .catch((err) => console.warn("Favoritos anteriores pendientes:", err));
}

init().catch((err) => { console.error(err); status("Algo falló al iniciar. Recarga la página."); });
