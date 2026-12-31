// Cloudflare Pages: la app solo se entrega a suscriptores (functions/_acceso.js).
import { puerta } from './_acceso.js';

export async function onRequest(contexto) {
  return await puerta(contexto) || contexto.next();
}
