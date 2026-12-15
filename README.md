# Caná Atelier · ateliercana.com

Web de Caná Atelier («El arte de compartir»), en varias páginas, sin dependencias de compilación.

- **Se edita en `fuente/`**: `plantilla.html` (cabecera, menú, pie), `partes/` (piezas reutilizables) y `paginas/` (una por página: cabecera «clave: valor», `---` y el contenido).
- **Se genera con `python3 -I construir.py`**: escribe `index.html` y `<página>/index.html`. `python3 -I construir.py --comprobar` falla si algo generado no está al día.
- Lo común: `css/cana.css`, `js/cana.js` (cada parte se activa solo si su página la tiene) e `img/`.
- Páginas: `/`, `/historia/`, `/disena/`, `/tejidos/`, `/a-medida/`, `/key-biscayne/`, `/profesionales/`.
- GitHub Pages publica la raíz de `main` en https://ateliercana.com (`CNAME`). `_config.yml` deja fuera `fuente/`, `pruebas/`, este README y el generador.
- Prueba: sirve la carpeta con `python3 -I -m http.server <puerto> --bind 127.0.0.1` y lanza `GPU=1 node pruebas/paginas.mjs http://127.0.0.1:<puerto> <carpeta>`.
- Las fotos de los dosieres son referencias internas y no se publican. La única foto publicada es la portada aprobada (`img/portada*`).
