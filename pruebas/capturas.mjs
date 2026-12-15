// Capturas de la web de Caná: escritorio y móvil, portada, historia y mesa 3D.
// Uso: node pruebas/capturas.mjs <url> <carpeta-salida>
const { chromium } = await import(process.env.HOME + "/Developer/rumbo-deploy/node_modules/playwright/index.mjs");
const [,, url, out] = process.argv;
const args = process.env.GPU ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [];
const b = await chromium.launch({ args });
const errores = [];
async function ronda(nombre, vp, movil) {
  const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: movil ? 2 : 1, isMobile: !!movil, hasTouch: !!movil });
  const p = await ctx.newPage();
  p.on('pageerror', e => errores.push(`${nombre}: ${e.message}`));
  p.on('console', m => { if (m.type() === 'error') errores.push(`${nombre} consola: ${m.text()}`); });
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/${nombre}-1-portada.png` });
  await p.evaluate(() => document.querySelector('#historia').scrollIntoView({behavior:'instant'}));
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${out}/${nombre}-2-historia.png` });
  await p.evaluate(() => document.querySelector('#mesa').scrollIntoView({behavior:'instant'}));
  const t0 = Date.now();
  await p.waitForFunction(() => { const e = window.__cana && window.__cana.mesa3d.estado(); return e && e.listo && e.puesta; }, null, { timeout: 90000 }).catch(e => errores.push(`${nombre}: la mesa no terminó de ponerse (${e.message.split('\n')[0]})`));
  await p.waitForTimeout(1500);
  const est = await p.evaluate(() => window.__cana.mesa3d.estado());
  console.log(nombre, 'mesa lista en', Date.now() - t0, 'ms', JSON.stringify(est));
  await p.evaluate(() => document.querySelector('.escena-zona').scrollIntoView({ behavior: 'instant', block: 'center' }));
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/${nombre}-3-mesa.png` });
  await p.evaluate(() => window.__cana.mesa3d.vista('detalle'));
  await p.waitForTimeout(2500);
  await p.screenshot({ path: `${out}/${nombre}-4-detalle.png` });
  await ctx.close();
}
await ronda('escritorio', { width: 1440, height: 900 });
await ronda('movil', { width: 390, height: 844 }, true);
await b.close();
console.log(errores.length ? 'ERRORES:\n' + errores.join('\n') : 'SIN_ERRORES');
