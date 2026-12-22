// Recordatorio del reto diario. Sin servidor hay dos caminos: el aviso
// periódico del sistema (Chrome o Edge con la app instalada) o el calendario.
import { getSetting, setSetting, dailyDone, today } from "./store.js";
import { $, toast } from "./ui.js";

const TAG = "reto-diario";
const STATE_CACHE = "monitos-estado-v1"; // el service worker no puede leer localStorage

const registration = () => navigator.serviceWorker?.getRegistration();

/** ¿Este dispositivo permite avisar sin servidor? */
async function deviceSupported() {
  const reg = await registration();
  if (!reg?.periodicSync || !("Notification" in window) || Notification.permission === "denied") return false;
  try { return (await navigator.permissions.query({ name: "periodic-background-sync" })).state === "granted"; }
  catch { return false; }
}

/** Deja al service worker lo que necesita saber y pone el globito en el icono. */
export async function sync(ready) {
  const pending = ready && !dailyDone();
  try {
    if (pending && getSetting("reminder")) await navigator.setAppBadge?.();
    else await navigator.clearAppBadge?.();
  } catch { /* sin globito */ }
  if (!("caches" in window) || !getSetting("reminder")) return;
  // Abrir la app cuenta como respuesta: `ignored` vuelve a cero.
  const state = { ready, done: dailyDone() ? today() : "", notified: today(), ignored: 0 };
  await (await caches.open(STATE_CACHE)).put("./estado", new Response(JSON.stringify(state)));
}

async function turnOn(ready) {
  if (await Notification.requestPermission() !== "granted") {
    return toast("Sin permiso no puedo avisarte. El calendario sí funciona.");
  }
  try {
    await (await registration()).periodicSync.register(TAG, { minInterval: 12 * 60 * 60 * 1000 });
    setSetting("reminder", true);
    await sync(ready);
    toast("🔔 Listo. Te aviso los días que no hayas jugado.");
  } catch (err) {
    console.warn(err);
    toast("El sistema no lo permitió. Prueba con el calendario.");
  }
  render();
}

async function turnOff() {
  setSetting("reminder", false);
  const reg = await registration();
  await reg?.periodicSync?.unregister(TAG);
  await navigator.clearAppBadge?.();
  await caches.delete(STATE_CACHE);
  toast("Recordatorio apagado.");
  render();
}

async function render() {
  const can = await deviceSupported();
  const on = !!getSetting("reminder");
  $("remindDevice").hidden = !can && !on;
  $("remindToggle").textContent = on ? "Apagar avisos" : "🔔 Avisarme";
  $("remindIOS").href = `./recordatorios/${$("remindHour").value}.ics`;
  const day = today().replaceAll("-", "");
  const h = $("remindHour").value;
  $("remindGoogle").href = "https://calendar.google.com/calendar/render?" + new URLSearchParams({
    action: "TEMPLATE", text: "🐒 Reto del día en Monitos", dates: `${day}T${h}0000/${day}T${h}0500`,
    recur: "RRULE:FREQ=DAILY", details: `${location.origin}${location.pathname}#adivina`
  });
}

export function init(isReady) {
  $("remindHour").addEventListener("change", render);
  $("remindToggle").addEventListener("click", () => (getSetting("reminder") ? turnOff() : turnOn(isReady())));
}
export async function open() {
  await render();
  $("reminder").showModal();
}
