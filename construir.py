#!/usr/bin/env python3
"""Genera las páginas de ateliercana.com a partir de fuente/.

- fuente/plantilla.html: cabecera, menú, pie y scripts comunes.
- fuente/partes/*.html: piezas reutilizables ({{parte:nombre}}).
- fuente/paginas/*.html: una cabecera «clave: valor», una línea «---» y el contenido.

Uso: python3 -I construir.py      (escribe index.html y <ruta>/index.html)
     python3 -I construir.py --comprobar   (falla si algo generado no está al día)
     python3 -I construir.py --con-pendientes   (incluye las fotos con derechos por confirmar)

Fotos con derechos por confirmar: van entre <!--pendiente--> y <!--/pendiente-->, y lo que
las sustituye mientras tanto entre <!--reserva--> y <!--/reserva-->. Por defecto se publican
las reservas; con --con-pendientes, las pendientes. Sus archivos no se suben (.gitignore).
"""
import hashlib, pathlib, re, sys

RAIZ = pathlib.Path(__file__).resolve().parent
FUENTE = RAIZ / 'fuente'
CON_PENDIENTES = '--con-pendientes' in sys.argv
ORDEN = ['inicio', 'historia', 'disena', 'tejidos', 'a-medida', 'key-biscayne', 'profesionales']


def leer(p):
    return p.read_text(encoding='utf-8')


def parte(nombre):
    return leer(FUENTE / 'partes' / f'{nombre}.html').rstrip('\n')


def pagina(id_):
    texto = leer(FUENTE / 'paginas' / f'{id_}.html')
    cab, cuerpo = texto.split('\n---\n', 1)
    datos = dict(l.split(': ', 1) for l in cab.strip().splitlines())
    datos['id'] = id_
    datos['contenido'] = cuerpo.strip('\n')
    return datos


def filtra(html):
    quita, deja = ('reserva', 'pendiente') if CON_PENDIENTES else ('pendiente', 'reserva')
    html = re.sub(r'[ \t]*<!--%s-->.*?<!--/%s-->[ \t]*\n?' % (quita, quita), '', html, flags=re.S)
    return re.sub(r'<!--/?%s-->' % deja, '', html)


def version():
    h = hashlib.sha1()
    for f in ['css/cana.css', 'js/cana.js']:
        h.update((RAIZ / f).read_bytes())
    return h.hexdigest()[:10]


def generar():
    plantilla, v, salida = leer(FUENTE / 'plantilla.html'), version(), {}
    paginas = [pagina(i) for i in ORDEN]
    for n, d in enumerate(paginas):
        html = plantilla
        inicio = d['ruta'] == '/'
        sig = paginas[n + 1] if 0 < n < len(paginas) - 1 else None
        contenido = d['contenido']
        if sig:
            contenido += ('\n\n<nav class="sigue" aria-label="Sigue">\n  <a class="wrap" href="%s"><span>Sigue con</span><b>%s</b>'
                          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>\n</nav>') % (sig['ruta'], sig['menu'])
        valores = {
            'contenido': contenido,
            'titulo': d['titulo'], 'descripcion': d['descripcion'], 'ruta': d['ruta'], 'id': d['id'],
            'version': v,
            'clase_main': 'inicio' if inicio else 'sub',
            'precarga': ('<link rel="preload" as="image" href="/img/portada.webp" type="image/webp" media="(min-width: 701px)">\n'
                         '<link rel="preload" as="image" href="/img/portada-1000.webp" type="image/webp" media="(max-width: 700px)">\n') if inicio else '',
        }
        # primero las partes (pueden traer {{clase_nav}}), luego los valores
        for _ in range(3):
            html = re.sub(r'\{\{parte:([a-z0-9-]+)\}\}', lambda m: parte(m.group(1)), html)
            html = html.replace('{{contenido}}', valores['contenido'])
        html = html.replace('{{clase_nav}}', ' sin-marca' if inicio else '')
        for k, val in valores.items():
            html = html.replace('{{%s}}' % k, val)
        # el menú marca la página en la que estás
        if not inicio:
            html = re.sub(r'<a ((?:(?!>)[^h]|h(?!ref=))*)href="%s"' % re.escape(d['ruta']), r'<a \1aria-current="page" href="%s"' % d['ruta'], html)
        html = filtra(html)
        assert '{{' not in html, f'{d["id"]}: queda una marca sin rellenar'
        assert 'pendiente-->' not in html and 'reserva-->' not in html, f'{d["id"]}: bloque de fotos sin cerrar'
        destino = RAIZ / ('index.html' if inicio else d['ruta'].strip('/') + '/index.html')
        salida[destino] = html
    return salida


def main():
    salida = generar()
    if '--comprobar' in sys.argv:
        viejas = [p for p, h in salida.items() if not p.exists() or leer(p) != h]
        if viejas:
            print('Sin generar:', ', '.join(str(p.relative_to(RAIZ)) for p in viejas)); sys.exit(1)
        print('Al día:', len(salida), 'páginas'); return
    for p, h in salida.items():
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(h, encoding='utf-8')
        print('escrita', p.relative_to(RAIZ))


if __name__ == '__main__':
    main()
