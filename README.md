# Caná Atelier · web

Web de Caná Atelier («El arte de compartir»). Una sola página, sin dependencias de compilación.

- `docs/` es lo que se publica (GitHub Pages sirve `main:/docs`): `index.html` y `img/`.
- `pruebas/` son guiones de Playwright para revisar la web en local; no se publican.
  - `GPU=1 node pruebas/capturas.mjs <url> <carpeta>`: portada, historia y mesa 3D en escritorio y móvil.
  - `GPU=1 node pruebas/interacciones.mjs <url> <carpeta>`: mesa 3D, probador, medida, estilista y menú.
  - `node pruebas/secciones.mjs <url> <carpeta> [movil]`: una captura por sección.
  - Sirve `docs/` con `python3 -I -m http.server <puerto> --bind 127.0.0.1` y abre `http://127.0.0.1:<puerto>/index.html?v=N`.
- Las fotos de los dosieres son referencias internas y no se publican. La única foto publicada es la portada aprobada (`docs/img/portada*`).
