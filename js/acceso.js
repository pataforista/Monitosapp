// Comprueba la suscripción cuando la app abre desde lo guardado en el aparato, sin pasar por la puerta.
// Sin internet deja jugar hasta 30 días desde la última comprobación, y nunca después del vencimiento.
const CLAVE = "monitos.acceso";
const GRACIA = 30 * 86400000;
const leer = () => { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch { return null; } };

export async function comprobarAcceso(ahora = Date.now()) {
  let res;
  try { res = await fetch("./_pase", { cache: "no-store", signal: AbortSignal.timeout(8000) }); }
  catch {
    const a = leer();
    if (a && (ahora > a.vence || ahora - a.visto > GRACIA)) cerrar(ahora > a.vence);
    return;
  }
  if (res.status === 401) {
    const { portal } = await res.json().catch(() => ({}));
    if (portal) location.replace(`${portal}/pase?volver=${encodeURIComponent(location.href)}`);
    return;
  }
  // 404: la copia pública de GitHub Pages no tiene puerta; se apaga aparte.
  if (!res.ok || !res.headers.get("content-type")?.includes("json")) return;
  const { vence } = await res.json();
  try { localStorage.setItem(CLAVE, JSON.stringify({ vence, visto: ahora })); } catch { /* sin espacio */ }
}

// El álbum y los récords se quedan guardados: al renovar siguen ahí.
function cerrar(vencio) {
  document.querySelectorAll("dialog[open]").forEach((d) => d.close());
  const caja = document.createElement("dialog");
  caja.className = "shutdown";
  caja.setAttribute("aria-label", "Acceso en pausa");
  const p = document.createElement("p");
  p.textContent = vencio ? "Tu año terminó. Conéctate a internet para renovarlo." : "Conéctate a internet un momento para seguir jugando.";
  const b = document.createElement("button");
  b.textContent = "Volver a intentar";
  b.onclick = () => location.reload();
  caja.append(p, b);
  caja.addEventListener("cancel", (e) => e.preventDefault());
  document.body.append(caja);
  caja.showModal();
}
