// Prueba de la web en varias páginas: carga, menú, inicio, mesa 3D, estilista, probador, medida
// y que lo elegido se mantenga al cambiar de página. Hace capturas de escritorio y móvil.
// Uso: GPU=1 node pruebas/paginas.mjs <url-base sin barra final> <carpeta>
const { chromium } = await import(process.env.HOME + "/Developer/rumbo-deploy/node_modules/playwright/index.mjs");
const [,, base, out] = process.argv;
const PAGINAS = [['/', 'Caná Atelier · El arte de compartir'], ['/historia/', 'Nuestra historia'], ['/disena/', 'Diseña tu mesa'], ['/tejidos/', 'Tejidos'], ['/a-medida/', 'A tu medida'], ['/key-biscayne/', 'Key Biscayne by Caná'], ['/profesionales/', 'Profesionales']];
const args = process.env.GPU ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [];
const b = await chromium.launch({ args });
const ok = [], fallos = [];
const comprueba = (c, t) => (c ? ok : fallos).push(t);
const url = (r, q = '') => base + r + (q ? '?' + q : '');

async function pagina(ctx, ruta) {
  const p = await ctx.newPage(); const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errores.push('consola: ' + m.text()); });
  const r = await p.goto(url(ruta, 'v=' + Date.now()), { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: '.rev{opacity:1!important;transform:none!important}' });
  return { p, errores, status: r.status() };
}

// 1. Escritorio: cada página
const esc = await b.newContext({ viewport: { width: 1440, height: 900 } });
for (const [ruta, nombre] of PAGINAS) {
  const { p, errores, status } = await pagina(esc, ruta);
  comprueba(status === 200, `${ruta}: responde 200 (${status})`);
  await p.waitForTimeout(700);
  comprueba(errores.length === 0, `${ruta}: sin errores` + (errores.length ? ' → ' + errores.join(' | ') : ''));
  const titulo = await p.title(); comprueba(titulo.startsWith(nombre), `${ruta}: título «${titulo}»`);
  if (ruta !== '/') comprueba(await p.$$eval('.nav ul a[aria-current="page"], .nav .btn[aria-current="page"]', a => a.length) >= 1, `${ruta}: el menú marca la página`);
  const partidos = await p.$$eval('.nav ul a', as => as.filter(a => a.getClientRects().length > 1).length); comprueba(partidos === 0, `${ruta}: menú sin cortes`);
  const alto = await p.evaluate(() => document.documentElement.scrollHeight); ok.push(`${ruta}: alto de la página ${alto}px`);
  await p.screenshot({ path: `${out}/e${ruta.replace(/\//g, '_') || '_'}.png` });
  await p.close();
}

// 2. Inicio: texto, imagen y accesos
{
  const { p } = await pagina(esc, '/');
  const t = await p.evaluate(() => document.body.innerText);
  comprueba(['Cada mesa, una historia.', 'Creemos en las mesas bonitas, los pequeños detalles y las sobremesas interminables.', 'Creamos mantelería artesanal y personalizada para vestir los momentos que compartimos con quienes más queremos.', 'Descubre Caná Atelier'].every(x => t.includes(x)), 'inicio: texto de portada exacto');
  const tapa = await p.evaluate(() => { const im = document.querySelector('.portada-foto img').getBoundingClientRect(); return [...document.querySelectorAll('.portada h1,.portada h2,.portada p,.portada .btn')].some(e => { const r = e.getBoundingClientRect(); return r.bottom > im.top && r.top < im.bottom; }); });
  comprueba(!tapa, 'inicio: ningún texto tapa la imagen');
  const puertas = await p.$$eval('.puerta', as => as.map(a => a.getAttribute('href')));
  comprueba(puertas.length === 6, `inicio: ${puertas.length} accesos`);
  for (const h of puertas) { const r = await p.request.get(url(h)); comprueba(r.status() === 200, `acceso ${h} → ${r.status()}`); }
  comprueba(await p.getAttribute('.portada .btn', 'href') === '/historia/', 'el botón «Descubre Caná Atelier» lleva a la historia');
  await p.close();
}

// 3. Diseña tu mesa: mesa 3D y estilista; lo elegido pasa a otra página
{
  const { p } = await pagina(esc, '/disena/');
  await p.evaluate(() => document.querySelector('.escena-zona').scrollIntoView({ behavior: 'instant', block: 'center' }));
  await p.waitForFunction(() => window.__cana.mesa3d && window.__cana.mesa3d.estado().puesta, null, { timeout: 90000 }).catch(() => {});
  let e = await p.evaluate(() => window.__cana.mesa3d.estado());
  comprueba(e.puesta && e.gira, 'disena: la mesa 3D se viste y gira');
  await p.click('#b3Pausa'); await p.waitForTimeout(300);
  comprueba(!(await p.evaluate(() => window.__cana.mesa3d.estado().gira)), 'disena: pausa');
  await p.click('#b3Mas'); await p.click('#b3Mas'); await p.waitForTimeout(1400);
  comprueba((await p.evaluate(() => window.__cana.mesa3d.estado().zoom)) < .75, 'disena: acercar');
  await p.click('#dockTabs button[data-p="mantel"]'); await p.click('#dFabrics .sw[data-id="olivo"]');
  await p.click('#dockTabs button[data-p="servilletas"]'); await p.click('#dNapkins .dot[data-id="azul"]');
  await p.waitForTimeout(900); await p.screenshot({ path: `${out}/e_disena_olivo.png` });
  await p.evaluate(() => document.getElementById('disena').scrollIntoView({ behavior: 'instant' }));
  await p.waitForFunction(() => document.querySelectorAll('#chatChips button').length > 0, null, { timeout: 15000 }).catch(() => {});
  const chips = await p.$$eval('#chatChips button', bs => bs.length); comprueba(chips > 0, 'disena: la estilista ofrece opciones');
  // misma pestaña, como navega una persona
  await p.goto(url('/tejidos/'), { waitUntil: 'networkidle' });
  const t = { p };
  const S = await t.p.evaluate(() => window.__cana.S);
  comprueba(S.fabric === 'olivo' && S.napkin === 'azul', `lo elegido se mantiene en otra página (${S.fabric}, ${S.napkin})`);
  await Promise.all([t.p.waitForURL('**/disena/**'), t.p.click('.tela .enlace')]);
  comprueba(/\/disena\/$/.test(new URL(t.p.url()).pathname), 'tejidos: «Verla en la mesa 3D» lleva a Diseña tu mesa');
  await t.p.close();
}

// 4. A tu medida: probador y encargo
{
  const { p } = await pagina(esc, '/a-medida/');
  await p.evaluate(() => document.getElementById('probador').scrollIntoView({ behavior: 'instant' }));
  await p.click('#btnEjemplo'); await p.waitForTimeout(2500);
  comprueba(await p.evaluate(() => document.getElementById('mandos').classList.contains('si')), 'a-medida: el probador funciona con la mesa de ejemplo');
  await p.evaluate(() => document.getElementById('medida').scrollIntoView({ behavior: 'instant' }));
  await p.click('#btnEncargar'); await p.waitForTimeout(300);
  comprueba(/no vendemos online/.test(await p.textContent('#modalNota')), 'a-medida: el encargo explica que aún no se vende online');
  await p.close();
}

// 5. Móvil: inicio, menú y una página interior
const mov = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
{
  const { p, errores } = await pagina(mov, '/');
  await p.waitForTimeout(600); await p.screenshot({ path: `${out}/m_inicio.png` });
  await p.evaluate(() => document.getElementById('descubre').scrollIntoView({ behavior: 'instant' })); await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}/m_inicio_accesos.png` });
  await p.evaluate(() => scrollTo(0, 0)); await p.click('#burger'); await p.waitForTimeout(300);
  await p.screenshot({ path: `${out}/m_menu.png` });
  await Promise.all([p.waitForURL('**/key-biscayne/**'), p.click('#menuMovil a[href="/key-biscayne/"]')]);
  comprueba(/key-biscayne/.test(p.url()), 'móvil: el menú lleva a otra página');
  await p.waitForTimeout(500); await p.screenshot({ path: `${out}/m_key-biscayne.png` });
  comprueba(errores.length === 0, 'móvil: sin errores' + (errores.length ? ' → ' + errores.join(' | ') : ''));
  await p.close();
}
await b.close();
console.log('OK (' + ok.length + '):\n  ' + ok.join('\n  '));
console.log(fallos.length ? 'FALLOS (' + fallos.length + '):\n  ' + fallos.join('\n  ') : 'SIN_FALLOS');
