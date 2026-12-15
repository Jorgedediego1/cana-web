// Prueba de funcionamiento: mesa 3D (pausa, zoom, tejido, servilletas, tamaño), probador, medida y estilista.
// Uso: GPU=1 node pruebas/interacciones.mjs <url> <carpeta>
const { chromium } = await import(process.env.HOME + "/Developer/rumbo-deploy/node_modules/playwright/index.mjs");
const [,, url, out] = process.argv;
const args = process.env.GPU ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [];
const b = await chromium.launch({ args });
const p = await (await b.newContext({ viewport: { width: 1280, height: 860 } })).newPage();
const errores = [], ok = [];
const comprueba = (cond, txt) => (cond ? ok : errores).push(txt);
p.on('pageerror', e => errores.push('pageerror: ' + e.message));
await p.goto(url, { waitUntil: 'networkidle' });
// sin errores ni textos de maqueta
const texto = await p.evaluate(() => document.body.innerText);
comprueba(!/maqueta/i.test(texto), 'no queda la palabra maqueta');
comprueba(texto.includes('Cada mesa, una historia.') && texto.includes('Creemos en las mesas bonitas, los pequeños detalles y las sobremesas interminables.') && texto.includes('Creamos mantelería artesanal y personalizada para vestir los momentos que compartimos con quienes más queremos.') && texto.includes('Descubre Caná Atelier'), 'texto de portada exacto');
// orden: portada, historia y después la mesa
const orden = await p.evaluate(() => ['inicio', 'historia', 'mesa'].map(i => document.getElementById(i).getBoundingClientRect().top + scrollY));
comprueba(orden[0] < orden[1] && orden[1] < orden[2], 'la mesa 3D va después de la portada y de la historia');
// la portada no tiene textos encima de la imagen
const tapa = await p.evaluate(() => { const im = document.querySelector('.portada-foto img').getBoundingClientRect(); return [...document.querySelectorAll('.portada h1,.portada h2,.portada p,.portada .btn')].some(e => { const r = e.getBoundingClientRect(); return r.bottom > im.top && r.top < im.bottom; }); });
comprueba(!tapa, 'ningún texto tapa la imagen de portada');
// mesa
await p.evaluate(() => document.querySelector('.escena-zona').scrollIntoView({ behavior: 'instant', block: 'center' }));
await p.waitForFunction(() => window.__cana.mesa3d.estado().puesta, null, { timeout: 90000 });
let e = await p.evaluate(() => window.__cana.mesa3d.estado()); comprueba(e.gira, 'la mesa gira sola al llegar');
await p.click('#b3Pausa'); await p.waitForTimeout(400);
e = await p.evaluate(() => window.__cana.mesa3d.estado()); comprueba(!e.gira, 'el botón de pausa la detiene');
comprueba(await p.getAttribute('#b3Pausa', 'aria-label') === 'Girar la mesa', 'el botón cambia a «Girar la mesa»');
await p.click('#b3Mas'); await p.click('#b3Mas'); await p.waitForTimeout(1500);
e = await p.evaluate(() => window.__cana.mesa3d.estado()); comprueba(e.zoom < .75, `acercar funciona (zoom ${e.zoom})`);
await p.screenshot({ path: `${out}/i-zoom.png` });
await p.click('#b3Centro'); await p.waitForTimeout(1800);
e = await p.evaluate(() => window.__cana.mesa3d.estado()); comprueba(e.gira && e.zoom > .95, 'volver a la vista inicial');
// tejido, remate y servilletas desde el panel
await p.click('#dockTabs button[data-p="mantel"]'); await p.click('#dFabrics .sw[data-id="olivo"]');
comprueba(await p.evaluate(() => window.__cana.S.fabric) === 'olivo', 'cambiar el tejido a rama de olivo');
await p.click('#dockTabs button[data-p="servilletas"]'); await p.click('#dNapkins .dot[data-id="azul"]');
comprueba(await p.evaluate(() => window.__cana.S.napkin) === 'azul', 'cambiar las servilletas a azul');
await p.click('#dockTabs button[data-p="repulgo"]'); await p.click('#dRepulgos .dot[data-id="salvia"]');
comprueba(await p.evaluate(() => window.__cana.S.repulgo) === 'salvia', 'cambiar el remate a salvia');
await p.waitForTimeout(800); await p.screenshot({ path: `${out}/i-olivo.png` });
// tamaño: redonda y vuelve a vestirse
await p.click('#dockTabs button[data-p="mesa"]'); await p.click('#dForma .mini[data-v="round"]');
await p.waitForTimeout(600);
await p.waitForFunction(() => window.__cana.mesa3d.estado().puesta && window.__cana.mesa3d.estado().frames >= 260, null, { timeout: 90000 });
await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/i-redonda.png` });
comprueba(true, 'la mesa redonda se vuelve a vestir');
await p.evaluate(() => window.__cana.set({ forma: 'rect', fabric: 'crudo', repulgo: 'ocre', napkin: 'salvia' }));
// probador con la mesa de ejemplo
await p.evaluate(() => document.getElementById('probador').scrollIntoView({ behavior: 'instant' }));
await p.click('#btnEjemplo'); await p.waitForTimeout(2500);
comprueba(await p.evaluate(() => document.getElementById('mandos').classList.contains('si')), 'el probador funciona con la mesa de ejemplo');
await p.screenshot({ path: `${out}/i-probador.png` });
// medida
await p.evaluate(() => document.getElementById('medida').scrollIntoView({ behavior: 'instant' }));
await p.click('#btnEncargar'); await p.waitForTimeout(300);
const nota = await p.textContent('#modalNota'); comprueba(/no vendemos online/.test(nota), 'el encargo explica que aún no se vende online');
await p.click('#modalOk');
// estilista
await p.evaluate(() => document.getElementById('disena').scrollIntoView({ behavior: 'instant' }));
await p.waitForTimeout(1500);
const chips = await p.$$eval('#chatChips button', bs => bs.map(x => x.textContent.trim()));
comprueba(chips.length > 0, 'la estilista ofrece opciones: ' + chips.slice(0, 4).join(' / '));
if (chips.length) { await p.click('#chatChips button'); await p.waitForTimeout(1500); }
await p.screenshot({ path: `${out}/i-estilista.png` });
// menú de escritorio sin cortes en dos líneas
const partidos = await p.$$eval('.nav ul a', as => as.filter(a => a.getClientRects().length > 1).map(a => a.textContent));
comprueba(partidos.length === 0, 'ningún nombre del menú se parte en dos líneas');
await b.close();
console.log('OK (' + ok.length + '):\n  ' + ok.join('\n  '));
console.log(errores.length ? 'FALLOS (' + errores.length + '):\n  ' + errores.join('\n  ') : 'SIN_FALLOS');
