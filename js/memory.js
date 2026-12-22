// Memorama: encuentra las parejas. Con fotos si hay red; con dibujos si no.
import { getSpecies } from "./species.js";
import * as store from "./store.js";
import * as photos from "./photos.js";
import { $, el, party, sound, status, credit } from "./ui.js";

const LEVELS = [{ pairs: 6, name: "Fácil" }, { pairs: 8, name: "Medio" }, { pairs: 10, name: "Difícil" }];
const PHOTO_WAIT = 9000;
const EMOJIS = [["🐒", "Mono"], ["🦍", "Gorila"], ["🦧", "Orangután"], ["🐵", "Cara de mono"], ["🐱", "Gato"], ["🐶", "Perro"], ["🐩", "Caniche"], ["🦁", "León"], ["🐯", "Tigre"], ["🦊", "Zorro"], ["🐼", "Panda"], ["🍌", "Plátano"], ["🥥", "Coco"], ["🌴", "Palmera"]];

let hooks = {};
let game = null;

export function init(callbacks) { hooks = callbacks; renderStart(); }
export const active = () => !!game;
const screen = (...nodes) => $("memoryBody").replaceChildren(...nodes);
const recordKey = (pairs) => `memo-${pairs}`;

function stop() { clearTimeout(game?.timer); game = null; hooks.playing?.(false); }

export function renderStart() {
  stop();
  screen(el("div", { class: "panel" },
    el("div", { class: "big-emoji", "aria-hidden": "true" }, "🃏"),
    el("h2", {}, "Memorama"),
    el("p", {}, "Voltea dos cartas y encuentra las parejas en el menor número de turnos. Funciona sin internet."),
    el("div", { class: "levels" }, ...LEVELS.map(({ pairs, name }) => {
      const best = store.getRecord(recordKey(pairs));
      return el("button", { class: "btn primary big", type: "button", onclick: () => start(pairs) },
        el("span", {}, name), el("small", {}, `${pairs} parejas`), el("small", {}, best === null ? "Sin récord" : `Récord: ${best} turnos`));
    }))));
}

/** Reúne fotos de especies distintas; lo que no llegue a tiempo va con dibujo. */
async function gather(pairs) {
  const group = store.getSetting("animal");
  const found = [];
  const deadline = Date.now() + PHOTO_WAIT;
  const taken = new Set();
  let failed = false;
  const worker = async () => {
    while (!failed && found.length < pairs && Date.now() < deadline) {
      try {
        const { item } = await photos.nextPhoto(group, { avoid: [...taken], needSpecies: true });
        if (taken.has(item.sp)) continue;
        taken.add(item.sp);
        found.push({ key: item.sp, name: getSpecies(item.sp).name, item });
      } catch { failed = true; }
    }
  };
  await Promise.race([
    Promise.all([worker(), worker(), worker()]),
    new Promise((r) => setTimeout(r, PHOTO_WAIT))
  ]);
  failed = true; // detiene a los rezagados
  const deck = found.slice(0, pairs);
  for (const [emoji, name] of photos.shuffle(EMOJIS)) {
    if (deck.length >= pairs) break;
    deck.push({ key: emoji, name, emoji });
  }
  return deck;
}

async function start(pairs) {
  const g = game = { pairs, open: [], found: 0, turns: 0, busy: false, timer: 0 };
  hooks.playing(true);
  screen(el("div", { class: "panel" }, el("div", { class: "hourglass", "aria-hidden": "true" }, "⏳"), el("p", { role: "status" }, "Barajando las cartas…")));
  const deck = await gather(pairs);
  if (game !== g) return;
  g.deck = deck;
  const cards = photos.shuffle([...deck, ...deck]);
  screen(
    el("div", { class: "scorebar" },
      el("span", { id: "memoTurns" }), el("span", { id: "memoPairs" }),
      el("button", { class: "btn small", type: "button", onclick: renderStart }, "Salir")),
    el("div", { class: `memo-grid memo-${pairs}` }, ...cards.map(makeCard)),
    el("p", { id: "memoSay", class: "memo-say", role: "status" }, "¡Voltea la primera carta!"));
  updateBar();
  status("Encuentra las parejas.");
}

function makeCard(card, i) {
  const face = card.item
    ? el("img", { crossOrigin: "anonymous", alt: "", draggable: false, src: card.item.url })
    : el("span", { class: "memo-emoji" }, card.emoji);
  const button = el("button", { class: "memo-card", type: "button", "aria-label": `Carta ${i + 1}, boca abajo` },
    el("span", { class: "memo-inner", "aria-hidden": "true" },
      el("span", { class: "memo-back" }), el("span", { class: "memo-face" }, face, el("span", { class: "memo-name" }, card.name))));
  button.addEventListener("click", () => flip(button, card, i));
  return button;
}

function updateBar() {
  $("memoTurns").textContent = `Turnos: ${game.turns}`;
  $("memoPairs").textContent = `Parejas: ${game.found}/${game.pairs}`;
}

function closeOpen(g) {
  clearTimeout(g.timer);
  for (const o of g.open) {
    o.button.classList.remove("up", "miss");
    o.button.setAttribute("aria-label", `Carta ${o.i + 1}, boca abajo`);
  }
  g.open = [];
}

function flip(button, card, i) {
  const g = game;
  if (!g || button.classList.contains("up")) return;
  if (g.open.length === 2) closeOpen(g); // no hace falta esperar: tocar otra carta las cierra
  sound("flip");
  button.classList.add("up");
  button.setAttribute("aria-label", `Carta ${i + 1}: ${card.name}`);
  g.open.push({ button, card, i });
  if (g.open.length < 2) return void ($("memoSay").textContent = `${card.name}… ¿dónde está su pareja?`);

  g.turns++;
  const [a, b] = g.open;
  if (a.card.key === b.card.key) {
    g.found++;
    for (const o of g.open) { o.button.classList.add("match"); o.button.setAttribute("aria-label", `Pareja encontrada: ${card.name}`); }
    g.open = [];
    $("memoSay").textContent = `¡Pareja! ${card.name}.`;
    sound("good");
    if (card.item) {
      store.addRecent(card.item);
      if (store.markSeen(card.key)) hooks.collected();
    }
    updateBar();
    if (g.found === g.pairs) g.timer = setTimeout(() => finish(g), 900);
  } else {
    $("memoSay").textContent = `${a.card.name} y ${b.card.name}: no son pareja.`;
    a.button.classList.add("miss");
    b.button.classList.add("miss");
    updateBar();
    g.timer = setTimeout(() => closeOpen(g), 1300);
  }
}

function finish(g) {
  if (game !== g) return;
  const isRecord = store.saveRecord(recordKey(g.pairs), g.turns, true);
  const best = store.getRecord(recordKey(g.pairs));
  const credits = g.deck.filter((c) => c.item);
  stop();
  party();
  sound("win");
  screen(el("div", { class: "panel" },
    el("div", { class: "big-emoji", "aria-hidden": "true" }, "🏆"),
    el("h2", {}, "¡Encontraste todas!"),
    el("p", { class: "final" }, `${g.turns} turnos`),
    el("p", {}, isRecord ? "¡Nuevo récord!" : `Tu récord: ${best} turnos.`),
    el("div", { class: "row center" },
      el("button", { class: "btn primary big", type: "button", onclick: () => start(g.pairs) }, "Jugar otra vez"),
      el("button", { class: "btn big", type: "button", onclick: renderStart }, "Cambiar nivel")),
    credits.length ? el("details", { class: "credits" }, el("summary", {}, "Créditos de las fotos"),
      ...credits.map((c) => el("div", {}, el("strong", {}, c.name), credit(c.item)))) : null));
  $("memoryBody").querySelector("button").focus({ preventScroll: true });
}
