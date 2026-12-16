// Capturas de página entera, esperando a las fotos: node pruebas/capturas.mjs <base> <carpeta> [ancho] [rutas separadas por comas]
const { chromium } = await import(process.env.HOME + "/Developer/rumbo-deploy/node_modules/playwright/index.mjs");
const [,, base, out, ancho = '1440', rutasArg] = process.argv;
const rutas = (rutasArg || '/,/historia/,/disena/,/tejidos/,/a-medida/,/key-biscayne/,/profesionales/').split(',');
const w = +ancho, movil = w < 700;
const b = await chromium.launch({ args: process.env.GPU ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : [] });
const ctx = await b.newContext({ viewport: { width: w, height: movil ? 844 : 900 }, deviceScaleFactor: +(process.env.DPR || 1), isMobile: movil, hasTouch: movil });
for (const r of rutas) {
  const p = await ctx.newPage(); const err = [];
  p.on('pageerror', e => err.push(e.message));
  p.on('console', m => { if (m.type() === 'error') err.push(m.text()); });
  await p.goto(base + r + '?v=' + Date.now(), { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: '.rev{opacity:1!important;transform:none!important}' });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 150)); } });
  await p.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 20000 }).catch(() => console.log('  aviso: imágenes sin terminar'));
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(800);
  const alto = await p.evaluate(() => document.documentElement.scrollHeight);
  const rotas = await p.evaluate(() => [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src));
  const f = `${out}/${w}${r.replace(/\//g, '_')}.png`;
  await p.screenshot({ path: f, fullPage: true });
  console.log(r, 'alto', alto, 'errores', err.length ? err.join(' | ') : 0, 'imgs rotas', rotas.length ? rotas.join(',') : 0);
  await p.close();
}
await b.close();
