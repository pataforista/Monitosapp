// functions/_acceso.js — puerta de la suscripción: solo pasa quien trae un pase firmado por el portal.
// Se enciende al definir PORTAL_URL (https://ejemplo.mx) y PASE_PUBLICA (contenido de publica.json).
// Sin ninguna de las dos está apagada y la app abre como siempre; con una sola se cierra, por seguridad.
// Aquí vive únicamente la llave pública: sirve para comprobar pases, no para hacerlos.
const txt = new TextEncoder();
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export async function leerPase(cookie, publica, ahora = Date.now()) {
  try {
    const pase = (cookie || '').split(/;\s*/).find((c) => c.startsWith('pase='))?.slice(5);
    const [cuerpo, firma] = pase.split('.');
    const llave = await crypto.subtle.importKey('jwk', JSON.parse(publica), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, llave, bytes(firma), txt.encode(cuerpo))) return null;
    const datos = JSON.parse(new TextDecoder().decode(bytes(cuerpo)));
    return datos.hasta > ahora ? datos : null;
  } catch { return null; }
}

/** Devuelve la respuesta que cierra el paso, o null si la petición puede seguir. */
export async function puerta({ request, env }) {
  const portal = env?.PORTAL_URL, publica = env?.PASE_PUBLICA;
  if (!portal && !publica) return null;
  const nada = { 'cache-control': 'no-store' };
  if (!portal || !publica) return new Response('Falta configurar la puerta.', { status: 503, headers: nada });
  const url = new URL(request.url);
  const pase = await leerPase(request.headers.get('cookie'), publica);
  if (url.pathname === '/_pase') return Response.json(pase ? { vence: pase.vence } : { portal }, { status: pase ? 200 : 401, headers: nada });
  if (pase) return null;
  if (request.headers.get('sec-fetch-mode') === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
    return new Response(null, { status: 302, headers: { ...nada, location: `${portal}/pase?volver=${encodeURIComponent(url.href)}` } });
  }
  return new Response('Sin acceso', { status: 401, headers: nada });
}
