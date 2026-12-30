// Puerta de la suscripción (Cloudflare Pages). Solo pasa quien trae un pase firmado por el portal.
// Aquí vive únicamente la llave pública: sirve para comprobar pases, no para hacerlos.
// Variables: PASE_PUBLICA (contenido de publica.json) y PORTAL_URL (por ejemplo https://ejemplo.mx).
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

export async function onRequest({ request, env, next }) {
  const nada = { 'cache-control': 'no-store' };
  // Sin configurar se queda cerrada: un olvido no debe regalar la app.
  if (!env.PASE_PUBLICA || !env.PORTAL_URL) return new Response('Falta configurar la puerta.', { status: 503, headers: nada });
  const url = new URL(request.url);
  const pase = await leerPase(request.headers.get('cookie'), env.PASE_PUBLICA);
  if (url.pathname === '/_pase') return Response.json(pase ? { vence: pase.vence } : { portal: env.PORTAL_URL }, { status: pase ? 200 : 401, headers: nada });
  if (pase) return next();
  if (request.headers.get('sec-fetch-mode') === 'navigate' || (request.headers.get('accept') || '').includes('text/html')) {
    return new Response(null, { status: 302, headers: { ...nada, location: `${env.PORTAL_URL}/pase?volver=${encodeURIComponent(url.href)}` } });
  }
  return new Response('Sin acceso', { status: 401, headers: nada });
}
