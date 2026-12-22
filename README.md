# Monitos

App web instalable (PWA), estilo Windows 95, para descubrir changos, gatos y perros con fotos libres de Wikimedia Commons.

- **Explorar:** fotos al azar con nombre y dato curioso.
- **Jugar, Adivina:** la foto empieza pixelada; antes aciertas, más puntos.
- **Reto del día:** cinco fotos de dominio público, iguales para todos según la fecha (`dailyPlan` en `js/photos.js`).
- **Jugar, Memorama:** tres niveles; sin internet usa dibujos.
- **Álbum:** fotos guardadas y colección de especies.
- **Buscar (lupa en Explorar):** búsqueda libre en Commons.

## Probar en local

No hay dependencias ni compilación:

```sh
python3 -m http.server 8000
```

Abre `http://localhost:8000`. Para publicar, sube la carpeta tal cual a cualquier hosting estático con HTTPS.

## Dónde cambiar cosas

| Qué | Archivo |
| --- | --- |
| Especies, datos curiosos y categoría de Commons | `js/species.js` |
| Origen de las fotos y filtro de licencia | `js/photos.js` |
| Fotos revisadas a mano (juegos, reto y respaldo) | `catalog.json` |
| Catálogo viejo, solo para recuperar favoritos antiguos | `catalogo-anterior.json` |
| Recordatorio diario (aviso y calendario) | `js/reminder.js`, `service-worker.js`, `recordatorios/` |
| Archivos disponibles sin conexión | `service-worker.js` (sube `VERSION` si cambia la lista) |

La fuente VT323 se incluye con su licencia en `fonts/`.
