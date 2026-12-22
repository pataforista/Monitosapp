// Adivina: la foto empieza pixelada y se aclara; antes aciertas, más puntos.
import { getSpecies, speciesOf } from "./species.js";
import * as store from "./store.js";
import * as photos from "./photos.js";
import { $, canInstall, credit, el, install, party, shareText, sound, status } from "./ui.js";

const ROUNDS = 8;
const STEPS = [{ px: 9, pts: 100 }, { px: 14, pts: 85 }, { px: 22, pts: 70 }, { px: 36, pts: 55 }, { px: 64, pts: 40 }, { px: 0, pts: 25 }];
const STEP_MS = 2200;

let hooks = {};
let game = null;
let timer;

export function init(callbacks) { hooks = callbacks; renderStart(); }
export const active = () => !!game;

const screen = (...nodes) => { $("quizBody").replaceChildren(...nodes); hooks.layout(); };
const recordKey = () => `quiz-${store.getSetting("animal")}`;

const shortDate = () => new Date().toLocaleDateString("es-MX", { day: "numeric", month: "long" });
const appUrl = () => `${location.origin}${location.pathname}#jugar`;
export const dailyReady = () => !!photos.dailyPlan(store.today());

export function renderStart() {
  stop();
  const best = store.getRecord(recordKey());
  screen();
  $("dailyBox").hidden = !dailyReady();
  if (dailyReady()) $("dailyBox").replaceChildren(...dailyCard().filter(Boolean));
  $("quizCard").replaceChildren(
    el("h3", {}, "🔎 Adivina quién es"),
    el("p", {}, `${ROUNDS} fotos pixeladas que se van aclarando.${best === null ? "" : ` Récord: ${best} puntos.`}`),
    el("button", { class: "btn big", type: "button", id: "quizStart", onclick: start }, "Jugar"));
}

function dailyCard() {
  if (store.dailyDone()) return dailyResult();
  const days = store.dailyDays();
  return [
    el("h2", {}, `📅 Reto del ${shortDate()}`),
    el("p", {}, `Cinco fotos pixeladas, las mismas para todos.${days ? ` Llevas ${days} ${days === 1 ? "día" : "días seguidos"}.` : ""}`),
    el("button", { class: "btn primary big", type: "button", id: "quizDaily", onclick: startDaily }, "Jugar el reto")
  ];
}

function dailyResult() {
  const { score, marks, days } = store.getDaily();
  const hits = [...marks].filter((m) => m !== "❌").length;
  return [
    el("p", {}, `Tu reto del ${shortDate()}`),
    el("p", { class: "marks", role: "img", "aria-label": `${hits} aciertos de ${[...marks].length}` }, marks),
    el("p", {}, `${score} puntos${days > 1 ? ` · 🔥 ${days} días seguidos` : ""}. Mañana hay otro.`),
    el("button", {
      class: "btn primary big", type: "button",
      onclick: () => shareText(`Monitos 🐒 reto del ${shortDate()}\n${marks} ${score} puntos\n¿Me ganas?`, appUrl())
    }, "Retar a alguien"),
    store.getSetting("reminder") ? null : el("button", { class: "btn", type: "button", onclick: () => hooks.remind() }, "🔔 Recordármelo mañana"),
    canInstall() ? el("button", { class: "btn", type: "button", onclick: install }, "📲 Tenerla en mi pantalla de inicio") : null
  ];
}

function stop() {
  clearTimeout(timer);
  game = null;
}

export function startDaily() {
  const plan = photos.dailyPlan(store.today());
  if (!plan || store.dailyDone()) return renderStart();
  begin({ total: plan.length, daily: plan, date: store.today(), marks: "" });
}
const start = () => begin({ total: ROUNDS });

function begin(kind) {
  game = { ...kind, round: 0, score: 0, hits: 0, streak: 0, used: [], group: store.getSetting("animal") };
  queueNext(game);
  round();
}

async function loadDaily({ photos: list }) {
  for (let lap = 0; lap < 2; lap++) {
    for (const item of list.slice(0, 4)) {
      try { return await photos.loadItem(item); } catch { /* la siguiente de la misma especie */ }
    }
    if (!lap) await new Promise((r) => setTimeout(r, 3000)); // Commons pudo estar saturado
  }
  throw new Error("no-load");
}

function queueNext(g) {
  if (g.daily) {
    g.upcoming = loadDaily(g.daily[g.round]);
    g.upcoming.catch(() => { });
    return;
  }
  g.upcoming = photos.nextPhoto(g.group, { avoid: g.used, game: true });
  g.upcoming.catch(() => { });
}

async function round() {
  const g = game;
  clearTimeout(timer);
  screen(el("div", { class: "panel" }, el("div", { class: "hourglass", "aria-hidden": "true" }, "⏳"), el("p", { role: "status" }, "Escondiendo al animal…")));
  let photo;
  try { photo = await g.upcoming; }
  catch {
    if (game !== g) return;
    if (g.daily) { // el avance se conserva
      sound("bad");
      return screen(el("div", { class: "panel" },
        el("h2", {}, "La foto no llegó"),
        el("p", {}, `${navigator.onLine ? "Wikimedia no respondió." : "No hay internet."} Tu avance sigue aquí: vas en la ${g.round + 1} de ${g.total}.`),
        el("button", { class: "btn primary big", type: "button", id: "quizRetry", onclick: () => { queueNext(g); round(); } }, "Reintentar"),
        el("button", { class: "btn", type: "button", onclick: renderStart }, "Salir")));
    }
    if (g.round > 0) return finish(true);
    stop();
    sound("bad");
    return screen(el("div", { class: "panel" },
      el("h2", {}, "No hay fotos para jugar"),
      el("p", {}, navigator.onLine ? "Wikimedia no respondió. Prueba otra vez en unos segundos." : "Este juego necesita internet o fotos guardadas. El memorama sí funciona sin conexión."),
      el("button", { class: "btn primary big", type: "button", onclick: () => { photos.retryNow(); start(); } }, "Reintentar"),
      el("button", { class: "btn", type: "button", onclick: renderStart }, "◀ Otros juegos")));
  }
  if (game !== g) return;

  const answer = getSpecies(photo.item.sp);
  g.round++;
  g.used.push(answer.id);
  g.photo = photo;
  g.answer = answer;
  g.step = 0;
  g.done = false;
  if (g.round < g.total) queueNext(g);

  const wrong = photos.shuffle(speciesOf(answer.group).filter((s) => s.id !== answer.id)).slice(0, 3);
  g.options = g.daily ? g.daily[g.round - 1].options : photos.shuffle([answer, ...wrong]);

  const ratio = photo.img.naturalWidth / photo.img.naturalHeight;
  const canvas = el("canvas", { id: "quizCanvas", role: "img", "aria-label": "Foto misteriosa pixelada" });
  canvas.width = 720;
  canvas.height = Math.round(720 / Math.min(Math.max(ratio, 0.75), 2));

  screen(
    el("div", { class: "scorebar" },
      el("span", {}, `${g.daily ? "📅 " : "Foto "}${g.round}/${g.total}`),
      el("span", { id: "quizPts" }),
      el("span", { id: "quizScore" }, scoreText(g)),
      el("button", { class: "btn small", type: "button", onclick: renderStart }, "Salir")),
    el("div", { class: "quiz-stage" }, canvas),
    el("div", { class: "options", role: "group", "aria-label": "¿Qué animal es?" },
      ...g.options.map((s, i) => el("button", { class: "btn option", type: "button", onclick: () => choose(i) },
        el("span", { class: "key", "aria-hidden": "true" }, String(i + 1)), s.name))),
    el("div", { id: "quizResult", class: "result", role: "status" }));
  draw();
  timer = setTimeout(tick, STEP_MS);
  status("¿Quién es?");
}

const scoreText = (g) => `${g.score} pts${g.streak > 1 ? ` · 🔥${g.streak}` : ""}`;

function tick() {
  if (!game || game.done) return;
  if (!document.hidden) { game.step++; draw(); }
  if (game.step < STEPS.length - 1) timer = setTimeout(tick, STEP_MS);
}

function draw(clear = false) {
  const canvas = $("quizCanvas");
  const { img } = game.photo;
  const { px, pts } = STEPS[game.step];
  const c = canvas.getContext("2d");
  const { width: W, height: H } = canvas;
  // Encaja la foto completa sin deformarla.
  const scale = Math.min(W / img.naturalWidth, H / img.naturalHeight);
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
  const x = (W - w) / 2, y = (H - h) / 2;
  c.fillStyle = "#000";
  c.fillRect(0, 0, W, H);
  if (clear || !px) {
    c.imageSmoothingEnabled = true;
    c.drawImage(img, x, y, w, h);
  } else {
    // Reducir por mitades promedia los colores y evita ruido.
    const tw = px, th = Math.max(1, Math.round(px * h / w));
    let src = img, sw = img.naturalWidth, sh = img.naturalHeight;
    while (sw / 2 > tw) {
      const half = document.createElement("canvas");
      half.width = Math.max(tw, Math.round(sw / 2));
      half.height = Math.max(th, Math.round(sh / 2));
      half.getContext("2d").drawImage(src, 0, 0, half.width, half.height);
      src = half; sw = half.width; sh = half.height;
    }
    const tiny = document.createElement("canvas");
    tiny.width = tw; tiny.height = th;
    tiny.getContext("2d").drawImage(src, 0, 0, tw, th);
    c.imageSmoothingEnabled = false;
    c.drawImage(tiny, x, y, w, h);
  }
  if (!clear) $("quizPts").textContent = `Vale ${pts}`;
}

function choose(i) {
  const g = game;
  if (!g || g.done || !g.options[i]) return;
  g.done = true;
  clearTimeout(timer);
  const ok = g.options[i].id === g.answer.id;
  let won = 0;
  if (ok) {
    g.hits++;
    g.streak++;
    won = STEPS[g.step].pts + Math.min(g.streak - 1, 5) * 10;
    g.score += won;
  } else g.streak = 0;
  if (g.daily) g.marks += !ok ? "❌" : g.step < 2 ? "🟩" : g.step < 4 ? "🟨" : "🟧";
  sound(ok ? "good" : "bad");
  draw(true);
  $("quizScore").textContent = scoreText(g);
  $("quizPts").textContent = ok ? `+${won}` : "+0";
  $("quizCanvas").setAttribute("aria-label", `Foto de ${g.answer.name}`);
  document.querySelectorAll(".option").forEach((b, n) => {
    b.disabled = true;
    if (g.options[n].id === g.answer.id) { b.classList.add("right"); b.append(" ✔"); }
    else if (n === i) { b.classList.add("wrong"); b.append(" ✘"); }
  });
  store.addRecent(g.photo.item);
  if (store.markSeen(g.answer.id)) hooks.collected();
  const last = g.round >= g.total;
  const go = el("button", { class: "btn primary big", type: "button", onclick: () => (last ? finish() : round()) }, last ? "Ver resultado" : "Siguiente");
  $("quizResult").replaceChildren(
    el("p", { class: "verdict" }, ok ? `¡Sí! Es ${g.answer.name}.` : `Era ${g.answer.name}.`),
    el("p", {}, g.answer.fact), go, credit(g.photo.item));
  go.focus({ preventScroll: true });
  go.scrollIntoView({ block: "nearest" });
}

function finish(cut = false) {
  const g = game;
  const total = cut ? g.used.length : g.total;
  if (g.daily) {
    store.saveDaily(g.date, g.score, g.marks);
    hooks.dailyDone();
    stop();
    status("Listo.");
    if (g.hits >= 3) { party(); sound("win"); }
    renderStart();
    return $("dailyBox").querySelector("button").focus({ preventScroll: true });
  }
  const isRecord = g.score > 0 && store.saveRecord(recordKey(), g.score);
  const good = g.hits / total;
  const title = good === 1 ? "¡Perfecto! Primatólogo honorario" : good >= 0.7 ? "¡Qué buen ojo!" : good >= 0.4 ? "¡Nada mal!" : "La selva es difícil";
  stop();
  status("Listo.");
  if (good === 1 || (isRecord && good >= 0.5)) { party(); sound("win"); }
  screen(el("div", { class: "panel" },
    el("div", { class: "big-emoji", "aria-hidden": "true" }, good >= 0.7 ? "🏆" : good >= 0.4 ? "🍌" : "🙈"),
    el("h2", {}, title),
    el("p", { class: "final" }, `${g.score} puntos`),
    el("p", {}, `Acertaste ${g.hits} de ${total}.${isRecord ? " ¡Nuevo récord!" : ` Tu récord: ${store.getRecord(recordKey()) ?? 0}.`}`),
    cut ? el("p", {}, "La partida terminó antes porque se acabaron las fotos disponibles.") : null,
    el("div", { class: "row center" },
      el("button", { class: "btn primary big", type: "button", onclick: start }, "Jugar otra vez"),
      el("button", { class: "btn big", type: "button", onclick: () => shareText(`Hice ${g.score} puntos en Monitos 🐒 (${g.hits} de ${total}). ¿Me ganas?`, appUrl()) }, "Compartir")),
    el("button", { class: "btn", type: "button", onclick: renderStart }, "◀ Otros juegos")));
  $("quizBody").querySelector("button").focus({ preventScroll: true });
}

export function onKey(e) {
  if (!game || game.done || !/^[1-4]$/.test(e.key)) return false;
  if (!document.querySelector(".option")) return false;
  choose(Number(e.key) - 1);
  return true;
}
