# Caná Atelier · ateliercana.com

Web de Caná Atelier («El arte de compartir»), en varias páginas, sin dependencias de compilación.

- **Se edita en `fuente/`**: `plantilla.html` (cabecera, menú, pie), `partes/` (piezas reutilizables) y `paginas/` (una por página: cabecera «clave: valor», `---` y el contenido).
- **Se genera con `python3 -I construir.py`**: escribe `index.html` y `<página>/index.html`. `python3 -I construir.py --comprobar` falla si algo generado no está al día.
- Lo común: `css/cana.css`, `js/cana.js` (cada parte se activa solo si su página la tiene) e `img/`.
- Páginas: `/`, `/historia/`, `/disena/`, `/tejidos/`, `/a-medida/`, `/key-biscayne/`, `/profesionales/`.
- GitHub Pages publica la raíz de `main` en https://ateliercana.com (`CNAME`). `_config.yml` deja fuera `fuente/`, `pruebas/`, este README y el generador.
- Prueba: sirve la carpeta con `python3 -I -m http.server <puerto> --bind 127.0.0.1` y lanza `GPU=1 node pruebas/paginas.mjs http://127.0.0.1:<puerto> <carpeta>`.
- Fotos (V3, 16-dic-2026): la portada aprobada (`img/portada*`) y las del paquete V3 de Caná en `img/v3/` (WebP, recortadas sin botones de ChatGPT, fichas de imprenta ni la firma de la tarjeta). Los productos aún no confeccionados llevan «Propuesta de diseño», y las personalizaciones para establecimientos, «no es una colaboración». El taller ilustrado se presenta como ilustración.
- Las 11 fotos sin marca Caná se publican desde el 16-dic por decisión de Jorge. Si llega otra foto con derechos por confirmar, se pone entre `<!--pendiente-->` y `<!--/pendiente-->`, con su sustituta entre `<!--reserva-->` y `<!--/reserva-->`. `construir.py` publica la sustituta, y `--con-pendientes` publica la pendiente.
- Fotos (V4, 23-dic-2026): 14 fotos hechas con las telas de la primera colección, en `img/v4/` con la receta `fuente/fotos-v4.sh` (las originales, en iCloud `RUMBO/Negocio_mama/v4-2026-12-23/`). Se añaden sin quitar ninguna: manteles, individuales y servilletas en A tu medida; la mesa de la isla y «Frente al mar» en Key Biscayne; «Mesas frente al mar» en Historia. Los recortes quitan el logo rojo que traían (la web lo usa en ocre) y el montaje de los cinco manteles se parte en cinco, con los nombres como texto. Todas son propuestas visuales y lo dicen.
- Contacto: hola@ateliercana.com, reenviado en Porkbun desde el 16-dic.
- `img/v3/mesa-3d.webp` es una captura de la propia mesa 3D de la web.
