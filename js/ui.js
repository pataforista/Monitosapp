// Piezas compartidas: aviso emergente, sonidos, crédito de la foto y fiesta.
import { getSetting } from "./store.js";

export const $ = (id) => document.getElementById(id);

/** Crea un elemento. El texto siempre entra como texto, nunca como HTML. */
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") node.className = v;
    else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
    else if (k in node && !k.startsWith("aria")) node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
}

// ── Aviso ──
let toastTimer;
export function toast(msg, action) {
  const box = $("toast");
  box.replaceChildren(el("span", {}, msg));
  if (action) {
    box.append(el("button", { class: "btn small", type: "button", onclick: () => { hide(); action.run(); } }, action.label));
  }
  const hide = () => box.classList.remove("show");
  box.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hide, action ? 6000 : 3000);
}

export const status = (msg) => { $("status").textContent = msg; };

// ── Crédito y licencia ──
export function credit(item) {
  const link = (href, text) => el("a", { href, target: "_blank", rel: "noopener noreferrer" }, text);
  const license = item.license || "Licencia en Commons";
  return el("p", { class: "credit" },
    `Foto: ${item.author || "autoría en Commons"} · `,
    item.licenseUrl || item.page ? link(item.licenseUrl || item.page, license) : license,
    item.page ? " · " : null,
    item.page ? link(item.page, "Wikimedia Commons") : null);
}

// ── Compartir ──
export async function shareText(text, url) {
  try {
    if (navigator.share) await navigator.share({ text, url });
    else { await navigator.clipboard.writeText(`${text}\n${url}`); toast("Copiado. Pégalo donde quieras."); }
  } catch (err) {
    if (err.name !== "AbortError") toast("No se pudo compartir en este navegador.");
  }
}

// ── Instalar ──
let installEvent = null;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvent = e; });
addEventListener("appinstalled", () => { installEvent = null; });
export const canInstall = () => !installed() && (!!installEvent || isIOS);
export function install() {
  if (installEvent) { installEvent.prompt(); installEvent = null; }
  else toast("Toca Compartir en el navegador y luego «Agregar a inicio».", { label: "Entendido", run() { } });
}

// ── Sonidos retro ──
let ctx;
const TUNES = {
  click: [[880, 0, 0.03, "square", 0.03], [660, 0.03, 0.04, "square", 0.02]],
  flip: [[520, 0, 0.04, "square", 0.025]],
  good: [[523, 0, 0.07, "triangle", 0.07], [659, 0.07, 0.07, "triangle", 0.07], [784, 0.14, 0.12, "triangle", 0.08]],
  bad: [[220, 0, 0.1, "sawtooth", 0.04], [155, 0.1, 0.16, "sawtooth", 0.04]],
  win: [[523, 0, 0.1, "square", 0.04], [659, 0.1, 0.1, "square", 0.04], [784, 0.2, 0.1, "square", 0.04], [1047, 0.3, 0.3, "square", 0.05]]
};
export function sound(name) {
  if (!getSetting("sound") || !navigator.userActivation?.hasBeenActive) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") ctx.resume();
    for (const [freq, delay, length, type, volume] of TUNES[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = ctx.currentTime + delay;
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + length);
    }
  } catch { /* sin audio: no pasa nada */ }
}

// ── Lluvia de plátanos ──
export function party(emojis = ["🍌", "🎉", "⭐"]) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = el("div", { class: "party", "aria-hidden": "true" });
  for (let i = 0; i < 24; i++) {
    const bit = el("span", {}, emojis[i % emojis.length]);
    bit.style.left = `${Math.random() * 100}%`;
    bit.style.animationDelay = `${Math.random() * 0.7}s`;
    bit.style.fontSize = `${22 + Math.random() * 22}px`;
    layer.append(bit);
  }
  document.body.append(layer);
  setTimeout(() => layer.remove(), 3500);
}
