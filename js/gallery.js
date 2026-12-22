// Álbum (fotos guardadas + colección de especies) y Buscador.
import { GROUPS, speciesOf } from "./species.js";
import * as store from "./store.js";
import * as photos from "./photos.js";
import { $, el, status } from "./ui.js";

let hooks = {};
let results = [];
let searchTicket = 0;

export function init(callbacks) {
  hooks = callbacks;
  $("searchForm").addEventListener("submit", (e) => { e.preventDefault(); runSearch($("searchQuery").value); });
  $("suggestions").append(...["Orangután", "Gato siamés", "Ajolote", "Xoloitzcuintle", "Capibara"].map((s) =>
    el("button", { class: "btn small", type: "button", onclick: () => { $("searchQuery").value = s; runSearch(s); } }, s)));
}

function card(item, { removable = false } = {}) {
  const name = photos.displayName(item);
  const img = el("img", { crossOrigin: "anonymous", alt: "", loading: "lazy", src: photos.thumbUrl(item) });
  img.addEventListener("error", () => { if (img.src !== item.url) img.src = item.url; }, { once: true });
  const saved = store.inAlbum(item);
  return el("li", { class: "tile" },
    el("button", { class: "tile-photo", type: "button", "aria-label": `Ver ${name}`, onclick: () => hooks.open(item) }, img),
    el("span", { class: "tile-name", title: name }, name),
    el("button", {
      class: "btn small", type: "button", "aria-label": `${removable ? "Quitar" : saved ? "Quitar del álbum" : "Guardar"}: ${name}`,
      onclick: (e) => { hooks.toggleAlbum(item); if (!removable) e.currentTarget.closest("li").replaceWith(card(item)); }
    }, removable ? "Quitar" : saved ? "★ Guardada" : "☆ Guardar"));
}

export function renderAlbum() {
  const album = store.getAlbum();
  $("albumCount").textContent = album.length ? `(${album.length})` : "";
  $("albumGrid").replaceChildren(...album.map((i) => card(i, { removable: true })));
  $("albumEmpty").hidden = album.length > 0;

  const seen = store.seenSpecies();
  $("collectionText").textContent = `Has descubierto ${seen.size} de ${photos.TOTAL_SPECIES}. Aparecen al explorar y al jugar.`;
  $("collectionBar").max = photos.TOTAL_SPECIES;
  $("collectionBar").value = seen.size;
  $("collection").replaceChildren(...["monkey", "cat", "dog"].map((g) => {
    const list = speciesOf(g);
    const n = list.filter((s) => seen.has(s.id)).length;
    return el("section", {}, el("h3", {}, `${GROUPS[g].emoji} ${GROUPS[g].label} ${n}/${list.length}`),
      el("ul", { class: "stamps" }, ...list.map((s) => seen.has(s.id)
        ? el("li", { class: "stamp got", title: s.fact }, s.name)
        : el("li", { class: "stamp" }, "¿?", el("span", { class: "sr-only" }, " por descubrir")))));
  }));
}

async function runSearch(raw) {
  const text = raw.trim();
  if (!text) return $("searchQuery").focus();
  const mine = ++searchTicket;
  const say = (msg) => { $("searchMsg").textContent = msg; $("searchMsg").hidden = !msg; };
  $("searchGrid").replaceChildren();
  say("Buscando en Wikimedia…");
  try {
    results = await photos.search(text);
    if (mine !== searchTicket) return;
    $("searchGrid").replaceChildren(...results.map((i) => card(i)));
    say(results.length ? "" : store.getSetting("onlyPD")
      ? "Nada de dominio público con esas palabras. Desmarca «Solo dominio público» o prueba en inglés."
      : "Sin resultados. Prueba con otra palabra o en inglés.");
    status(`${results.length} fotos encontradas.`);
  } catch (err) {
    if (mine !== searchTicket) return;
    console.warn(err);
    say(navigator.onLine ? "Wikimedia no respondió. Intenta otra vez en unos segundos." : "Buscar necesita internet.");
  }
}
/** Al cambiar el filtro de licencia, repite la búsqueda visible. */
export const refreshSearch = () => { if ($("searchQuery").value.trim()) runSearch($("searchQuery").value); };
export const refreshTiles = () => $("searchGrid").replaceChildren(...results.map((i) => card(i)));
