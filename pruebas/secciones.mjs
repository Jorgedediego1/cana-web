// Captura cada sección de la web (escritorio o móvil) para revisarla a ojo.
// Uso: node pruebas/secciones.mjs <url> <carpeta> [movil]
const { chromium } = await import(process.env.HOME + "/Developer/rumbo-deploy/node_modules/playwright/index.mjs");
const [,, url, out, modo] = process.argv;
const movil = modo === 'movil';
const b = await chromium.launch();
const ctx = await b.newContext(movil ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 } });
const p = await ctx.newPage(); const errores = [];
p.on('pageerror', e => errores.push(e.message));
await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(800);
// que se vea todo lo que aparece al bajar
await p.addStyleTag({ content: '.rev{opacity:1!important;transform:none!important}' });
for (const id of ['disena', 'colecciones', 'probador', 'medida', 'taller', 'packaging', 'key-biscayne', 'profesional', 'instagram']) {
  await p.evaluate(i => document.getElementById(i).scrollIntoView({ behavior: 'instant' }), id);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `${out}/${movil ? 'm' : 'e'}-${id}.png` });
}
await p.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' })); await p.waitForTimeout(400);
await p.screenshot({ path: `${out}/${movil ? 'm' : 'e'}-pie.png` });
if (movil) { await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' })); await p.click('#burger'); await p.waitForTimeout(300); await p.screenshot({ path: `${out}/m-menu.png` }); }
await b.close();
console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'SIN_ERRORES');
