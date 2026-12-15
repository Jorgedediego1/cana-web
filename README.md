# Caná Atelier · web

Web de Caná Atelier («El arte de compartir»). Una sola página, sin dependencias de compilación.

- Se publica la raíz de `main` con GitHub Pages: `index.html` e `img/`. `_config.yml` deja fuera `pruebas/` y este README.
- `pruebas/` son guiones de Playwright para revisar la web en local.
  - `GPU=1 node pruebas/capturas.mjs <url> <carpeta>`: portada, historia y mesa 3D en escritorio y móvil.
  - `GPU=1 node pruebas/interacciones.mjs <url> <carpeta>`: mesa 3D, probador, medida, estilista y menú.
  - `node pruebas/secciones.mjs <url> <carpeta> [movil]`: una captura por sección.
  - Sirve la carpeta del repositorio con `python3 -I -m http.server <puerto> --bind 127.0.0.1` y abre `http://127.0.0.1:<puerto>/index.html?v=N`.
- Las fotos de los dosieres son referencias internas y no se publican. La única foto publicada es la portada aprobada (`img/portada*`).
