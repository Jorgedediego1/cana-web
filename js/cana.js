(() => {
'use strict';
/* ---------- utilidades ---------- */
const DPR = Math.min(window.devicePixelRatio || 1, 2);
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const TAU = Math.PI * 2;
function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }
function cv(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function shade(h, a) { const [r, g, b] = hexRgb(h); const t = a < 0 ? 0 : 255, p = Math.abs(a); return `rgb(${Math.round(r + (t - r) * p)},${Math.round(g + (t - g) * p)},${Math.round(b + (t - b) * p)})`; }
function rgba(h, a) { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; }

/* ---------- catálogo ---------- */
const COLS = [
  { id: 'esencia', nombre: 'Esencia', desc: 'Lino en marfil y en su color natural, con remates finos de colores.' },
  { id: 'natural', nombre: 'Natural', desc: 'Lino lavado en los colores de Caná: verde salvia, azul empolvado, amarillo mantequilla y terracota suave.' },
  { id: 'mediterranea', nombre: 'Mediterránea', desc: 'Rayas y cuadros suaves para las comidas largas.' },
  { id: 'jardin', nombre: 'Jardín', desc: 'Estampados botánicos: ramas de olivo y flores pequeñas.' },
];
/* remates: colores corporativos de Caná Atelier */
const REPULGOS = [
  { id: 'ocre', nombre: 'Ocre', color: '#BE9A58' },
  { id: 'salvia', nombre: 'Verde salvia', color: '#929D80' },
  { id: 'azul', nombre: 'Azul empolvado', color: '#91A6B1' },
  { id: 'terracota', nombre: 'Terracota suave', color: '#B88F80' },
  { id: 'mostaza', nombre: 'Mantequilla', color: '#E1CC8E' },
  { id: 'crudo', nombre: 'Marfil', color: '#F2EBDD' },
];
const SERVILLETAS = [
  { id: 'salvia', nombre: 'Verde salvia', color: '#A3AC8F' },
  { id: 'crudo', nombre: 'Marfil', color: '#EEE6D6' },
  { id: 'azul', nombre: 'Azul empolvado', color: '#A9BAC3' },
  { id: 'mostaza', nombre: 'Mantequilla', color: '#E8D8A8' },
  { id: 'terracota', nombre: 'Terracota suave', color: '#CDAA9C' },
];
const K = { cr: '#EEE6D6', cr2: '#F3EDE1', az: '#A3B6C0', te: '#C9A090', sa: '#A2AB8F', am: '#E6D5A0', ro: '#D9B8AC', ve: '#7F8A6A', oc: '#C8A76A' };

const TEX = 512, TILE_CM = 40, PXCM = TEX / TILE_CM;
function linen(c, seed, amt = 1) {
  const S = TEX, img = c.getImageData(0, 0, S, S), d = img.data, r = rng(seed);
  const row = new Float32Array(S), col = new Float32Array(S);
  for (let i = 0; i < S; i++) {
    row[i] = (r() - .5) * 5 + (r() < .05 ? (r() - .5) * 12 : 0);
    col[i] = (r() - .5) * 5 + (r() < .05 ? (r() - .5) * 12 : 0);
  }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4;
    const n = ((r() - .5) * 13 + row[y] + col[x] + ((((x >> 1) + (y >> 1)) & 1) ? 2 : -2)) * amt;
    d[i] += n; d[i + 1] += n; d[i + 2] += n * .9;
  }
  c.putImageData(img, 0, 0);
}
function bands(c, list) {
  const tot = list.reduce((a, b) => a + b[1], 0); let y = 0;
  for (const [col, u] of list) { const h = u / tot * TEX; c.fillStyle = col; c.fillRect(0, Math.floor(y), TEX, Math.ceil(h) + 1); y += h; }
}
function rep(list, n) { let o = []; for (let i = 0; i < n; i++) o = o.concat(list); return o; }
function wrap(x, y, rad, fn) { for (const dx of [-TEX, 0, TEX]) for (const dy of [-TEX, 0, TEX]) { if (x + dx + rad < 0 || x + dx - rad > TEX || y + dy + rad < 0 || y + dy - rad > TEX) continue; fn(x + dx, y + dy); } }
function leafShape(c, x, y, len, wid, rot, col) { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * .5, -wid, len, 0); c.quadraticCurveTo(len * .5, wid, 0, 0); c.fill(); c.restore(); }
function blockFlower(c, x, y, R, petal, ring, center, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.fillStyle = petal;
  for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * TAU / 8); c.beginPath(); c.ellipse(0, -R * .6, R * .25, R * .42, 0, 0, TAU); c.fill(); c.restore(); }
  c.fillStyle = ring; c.beginPath(); c.arc(0, 0, R * .36, 0, TAU); c.fill();
  c.fillStyle = petal; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; c.beginPath(); c.arc(Math.cos(a) * R * .27, Math.sin(a) * R * .27, R * .04, 0, TAU); c.fill(); }
  c.fillStyle = center; c.beginPath(); c.arc(0, 0, R * .16, 0, TAU); c.fill();
  c.restore();
}
function tinyFlower(c, x, y, R, col, rot) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = col;
  for (let i = 0; i < 5; i++) { c.save(); c.rotate(i * TAU / 5); c.beginPath(); c.ellipse(0, -R * .55, R * .32, R * .5, 0, 0, TAU); c.fill(); c.restore(); }
  c.fillStyle = '#E8C45A'; c.beginPath(); c.arc(0, 0, R * .25, 0, TAU); c.fill(); c.restore();
}
function sprig(c, x, y, len, rot, stem, leaf) {
  c.save(); c.translate(x, y); c.rotate(rot);
  c.strokeStyle = stem; c.lineWidth = 2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * .5, -len * .06, len, 0); c.stroke();
  for (let i = 0; i < 5; i++) { const t = .2 + i * .17, s = i % 2 ? 1 : -1; leafShape(c, len * t, -len * .03 * t, len * .26, len * .06, s * .55, leaf); }
  leafShape(c, len, 0, len * .24, len * .055, 0, leaf);
  c.restore();
}
const FABRICS = [
  { id: 'crudo', nombre: 'Lino marfil', col: 'esencia', rep: 'ocre', draw(c) { c.fillStyle = '#EEE6D6'; c.fillRect(0, 0, TEX, TEX); linen(c, 11, 1.1); } },
  { id: 'arena', nombre: 'Lino natural', col: 'esencia', rep: 'crudo', draw(c) { c.fillStyle = '#DDCFB6'; c.fillRect(0, 0, TEX, TEX); linen(c, 22, 1.3); } },
  { id: 'salvia', nombre: 'Verde salvia', col: 'natural', rep: 'crudo', draw(c) { c.fillStyle = '#A9B199'; c.fillRect(0, 0, TEX, TEX); linen(c, 20, 1.2); } },
  { id: 'azul', nombre: 'Azul empolvado', col: 'natural', rep: 'crudo', draw(c) { c.fillStyle = '#AEBEC6'; c.fillRect(0, 0, TEX, TEX); linen(c, 23, 1.2); } },
  { id: 'mostaza', nombre: 'Amarillo mantequilla', col: 'natural', rep: 'ocre', draw(c) { c.fillStyle = '#EADCAF'; c.fillRect(0, 0, TEX, TEX); linen(c, 19, 1.15); } },
  { id: 'terracota', nombre: 'Terracota suave', col: 'natural', rep: 'crudo', draw(c) { c.fillStyle = '#D2B2A6'; c.fillRect(0, 0, TEX, TEX); linen(c, 12, 1.15); } },
  { id: 'mediterranea', nombre: 'Rayas Mediterránea', col: 'mediterranea', rep: 'azul', draw(c) { bands(c, [[K.cr, 40], [K.az, 46], [K.cr, 12], [K.am, 7], [K.cr, 12], [K.az, 46], [K.cr, 40], [K.sa, 16], [K.cr, 9], [K.sa, 16]]); linen(c, 13, 1); } },
  { id: 'brisa', nombre: 'Rayas Key Biscayne', col: 'mediterranea', rep: 'azul', draw(c) { bands(c, rep([[K.az, 1], [K.cr, 1]], 4)); linen(c, 15, 1); } },
  { id: 'oliva', nombre: 'Rayas salvia', col: 'mediterranea', rep: 'salvia', draw(c) { bands(c, rep([[K.cr, 22], [K.sa, 7]], 16)); linen(c, 14, 1); } },
  { id: 'vichy', nombre: 'Cuadros salvia', col: 'mediterranea', rep: 'salvia', draw(c) { c.fillStyle = K.cr2; c.fillRect(0, 0, TEX, TEX); c.fillStyle = 'rgba(146,157,128,.42)'; for (let k = 0; k < 8; k++) { c.fillRect(0, k * 64, TEX, 32); c.fillRect(k * 64, 0, 32, TEX); } linen(c, 16, 1); } },
  { id: 'olivo', nombre: 'Rama de olivo', col: 'jardin', rep: 'ocre', draw(c) {
      c.fillStyle = '#F1EADC'; c.fillRect(0, 0, TEX, TEX);
      const pts = [[70, 90, -.5], [300, 60, .4], [190, 230, -.2], [420, 270, .7], [60, 380, .3], [300, 440, -.6]];
      pts.forEach(([x, y, a], i) => wrap(x, y, 110, (X, Y) => sprig(c, X, Y, 96, a, i % 2 ? '#B49A68' : '#8E9878', i % 2 ? '#C8AE78' : '#9AA486')));
      linen(c, 24, .8);
    } },
  { id: 'florecillas', nombre: 'Pequeñas flores', col: 'jardin', rep: 'salvia', draw(c) {
      c.fillStyle = '#F2ECE0'; c.fillRect(0, 0, TEX, TEX);
      const r = rng(91), cols = [K.ro, K.az, K.am, '#D7C3B5', '#C9B8CF'];
      for (let i = 0; i < 44; i++) {
        const x = r() * TEX, y = r() * TEX, R = 8 + r() * 4, col = cols[i % cols.length], rot = r() * TAU;
        wrap(x, y, 30, (X, Y) => { leafShape(c, X, Y, 22, 6, rot + 2, '#9AA486'); leafShape(c, X, Y, 18, 5, rot + 3.4, '#9AA486'); tinyFlower(c, X, Y, R, col, rot); });
      }
      linen(c, 18, .8);
    } },
  { id: 'jardin', nombre: 'Jardín', col: 'jardin', rep: 'terracota', draw(c) {
      c.fillStyle = '#F1EADC'; c.fillRect(0, 0, TEX, TEX);
      const big = [[128, 128, K.te, K.am], [384, 384, K.az, K.am]], sm = [[384, 128, K.ro], [128, 384, K.am]];
      for (const [x, y] of big) wrap(x, y, 150, (X, Y) => { for (let i = 0; i < 6; i++) leafShape(c, X, Y, 104, 26, i * TAU / 6 + .5, i % 2 ? K.ve : '#9AA486'); });
      for (const [x, y] of sm) wrap(x, y, 90, (X, Y) => { for (let i = 0; i < 4; i++) leafShape(c, X, Y, 66, 16, i * TAU / 4 + .2, '#9AA486'); });
      for (const [x, y, p, r] of big) wrap(x, y, 80, (X, Y) => blockFlower(c, X, Y, 70, p, r, '#A88458', .2));
      for (const [x, y, p] of sm) wrap(x, y, 50, (X, Y) => blockFlower(c, X, Y, 40, p, '#F4EEE2', '#A88458', .5));
      const r = rng(77); c.fillStyle = 'rgba(168,132,88,.45)';
      for (let i = 0; i < 70; i++) { const x = r() * TEX, y = r() * TEX; wrap(x, y, 4, (X, Y) => { c.beginPath(); c.arc(X, Y, 2.4, 0, TAU); c.fill(); }); }
      linen(c, 17, .8);
    } },
];
const FAB = Object.fromEntries(FABRICS.map(f => [f.id, f]));
const REP = Object.fromEntries(REPULGOS.map(f => [f.id, f]));
const NAP = Object.fromEntries(SERVILLETAS.map(f => [f.id, f]));
const texCache = {};
function tex(id) { if (!texCache[id]) { const c = cv(TEX, TEX), x = c.getContext('2d', { willReadFrequently: true }); FAB[id].draw(x); texCache[id] = c; } return texCache[id]; }
const patCache = new WeakMap();
function pat(ctx, id) { let m = patCache.get(ctx); if (!m) { m = {}; patCache.set(ctx, m); } if (!m[id]) m[id] = ctx.createPattern(tex(id), 'repeat'); return m[id]; }

/* ---------- estado compartido ---------- */
const S = { fabric: 'crudo', repulgo: 'ocre', napkin: 'salvia', forma: 'rect', largo: 200, ancho: 100, diam: 120, caida: 25, pieza: 'mantel', ocasion: '', cantidad: 6, motivo: null };
const subs = [];
// lo que eliges viaja contigo entre páginas mientras dura la visita
const GUARDA = 'cana.diseno.v1', GUARDABLES = ['fabric', 'repulgo', 'napkin', 'forma', 'largo', 'ancho', 'diam', 'caida', 'pieza', 'ocasion', 'cantidad'];
try {
  const g = JSON.parse(sessionStorage.getItem(GUARDA) || 'null') || {};
  const vale = { fabric: v => v in FAB, repulgo: v => v in REP, napkin: v => v in NAP, forma: v => ['rect', 'cuad', 'round'].includes(v), pieza: v => typeof v === 'string', ocasion: v => typeof v === 'string' };
  for (const k of GUARDABLES) if (k in g && (vale[k] ? vale[k](g[k]) : Number.isFinite(g[k]))) S[k] = g[k];
} catch (e) { }
function guarda() { try { sessionStorage.setItem(GUARDA, JSON.stringify(Object.fromEntries(GUARDABLES.map(k => [k, S[k]])))); } catch (e) { } }
function set(patch, from) { Object.assign(S, patch); subs.forEach(fn => fn(patch, from)); guarda(); }
function on(fn) { subs.push(fn); }

/* ---------- muestras (botones de tela y color) ---------- */
function swatch(id, size = 76) {
  const c = cv(size, size), x = c.getContext('2d');
  x.save(); x.scale(.32, .32); x.fillStyle = pat(x, id); x.rotate(-.35); x.fillRect(-size * 4, -size * 4, size * 10, size * 10); x.restore();
  const g = x.createRadialGradient(size * .35, size * .3, 2, size * .5, size * .5, size * .7);
  g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(0,0,0,.12)'); x.fillStyle = g; x.fillRect(0, 0, size, size);
  return c;
}
function fabricChips(el, key = 'fabric', list = FABRICS, nameEl) {
  if (!el) return;
  el.innerHTML = '';
  for (const f of list) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.title = f.nombre; b.setAttribute('aria-label', f.nombre); b.dataset.id = f.id;
    b.appendChild(swatch(f.id)); b.onclick = () => { set({ fabric: f.id, repulgo: f.rep }, el); stopAuto(); };
    el.appendChild(b);
  }
  const upd = () => { $$('.sw', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === S.fabric)); if (nameEl) nameEl.textContent = FAB[S.fabric].nombre; };
  on(upd); upd();
}
function dotChips(el, key, list, nameEl) {
  if (!el) return;
  el.innerHTML = '';
  for (const f of list) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; b.style.background = f.color; b.title = f.nombre; b.setAttribute('aria-label', f.nombre); b.dataset.id = f.id;
    b.onclick = () => { set({ [key]: f.id }, el); stopAuto(); };
    el.appendChild(b);
  }
  const upd = () => { $$('.dot', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === S[key])); if (nameEl) nameEl.textContent = list.find(f => f.id === S[key]).nombre; };
  on(upd); upd();
}
function segmented(el, key, opts, onPick) {
  if (!el) return () => { };
  el.innerHTML = '';
  for (const [val, label] of opts) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.v = val;
    b.onclick = () => { if (onPick) onPick(val); else set({ [key]: val }, el); };
    el.appendChild(b);
  }
  const upd = () => $$('button', el).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v) === String(S[key])));
  on(upd); upd();
  return upd;
}

/* ---------- repulgo (dibujo del remate) ---------- */
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
function strokePts(c, pts, closed) { c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); if (closed) c.closePath(); c.stroke(); }
function drawRepulgo(c, pts, color, w, closed = false, upto = 1) {
  if (pts.length < 2) return;
  const P = closed ? pts.concat([pts[0]]) : pts;
  const total = polyLen(P) * upto;
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
  // cordón base hasta 'upto'
  const part = []; let acc = 0; part.push(P[0]);
  for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (acc + l >= total) { const t = (total - acc) / (l || 1); part.push([lerp(P[i - 1][0], P[i][0], t), lerp(P[i - 1][1], P[i][1], t)]); break; } part.push(P[i]); acc += l; }
  if (part.length < 2) { c.restore(); return; }
  c.strokeStyle = 'rgba(30,18,10,.28)'; c.lineWidth = w * 1.25; c.translate(0, w * .18); strokePts(c, part); c.translate(0, -w * .18);
  c.strokeStyle = shade(color, -.18); c.lineWidth = w; strokePts(c, part);
  c.strokeStyle = color; c.lineWidth = w * .72; strokePts(c, part);
  // puntadas
  const step = Math.max(w * .36, 1.2); c.lineWidth = Math.max(w * .13, .6); c.strokeStyle = shade(color, -.38);
  let d = 0, seg = 1, segStart = 0, segLen = Math.hypot(part[1][0] - part[0][0], part[1][1] - part[0][1]);
  c.beginPath();
  while (seg < part.length) {
    while (seg < part.length && d > segStart + segLen) { segStart += segLen; seg++; if (seg < part.length) segLen = Math.hypot(part[seg][0] - part[seg - 1][0], part[seg][1] - part[seg - 1][1]); }
    if (seg >= part.length) break;
    const a = part[seg - 1], b = part[seg], t = segLen ? (d - segStart) / segLen : 0;
    const x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), tx = (b[0] - a[0]) / (segLen || 1), ty = (b[1] - a[1]) / (segLen || 1), nx = -ty, ny = tx;
    c.moveTo(x - nx * w * .42 + tx * w * .2, y - ny * w * .42 + ty * w * .2); c.lineTo(x + nx * w * .42 - tx * w * .2, y + ny * w * .42 - ty * w * .2);
    d += step;
  }
  c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = Math.max(w * .12, .5); c.translate(0, -w * .2); strokePts(c, part);
  c.restore();
}

/* ---------- PORTADA: mesa vista desde arriba ---------- */
const hero = $('#mesaCanvas') && (() => {
  const canvas = $('#mesaCanvas'), ctx = canvas.getContext('2d');
  let W = 0, H = 0, k = 1, floor, cloth, prevCloth, objs, leaves, flames = [], trans = null, visible = true, raf = 0, t0 = performance.now();
  const ROT = -6 * Math.PI / 180, HX = 600, HY = 290, EDGE = 16;
  function sceneT(c) { c.setTransform(DPR, 0, 0, DPR, 0, 0); c.translate(W / 2, H / 2); c.rotate(ROT); c.scale(k, k); }
  function shadow(c, blur, ox, oy, a) { c.shadowColor = `rgba(70,42,22,${a})`; c.shadowBlur = blur * k * DPR; c.shadowOffsetX = ox * k * DPR; c.shadowOffsetY = oy * k * DPR; }
  function noShadow(c) { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0; }
  function resize() {
    const r = canvas.getBoundingClientRect(); if (!r.width) return;
    W = r.width; H = r.height; k = W / 1120;
    for (const c of [canvas]) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); }
    floor = cv(W * DPR, H * DPR); cloth = cv(W * DPR, H * DPR); prevCloth = cv(W * DPR, H * DPR); objs = cv(W * DPR, H * DPR);
    leaves = cv(W * DPR * 1.3, H * DPR * 1.3);
    drawFloor(); drawCloth(cloth); drawObjects(); drawLeaves(); frame();
  }
  function drawFloor() {
    const c = floor.getContext('2d'); sceneT(c);
    const r = rng(5);
    c.fillStyle = '#D9CDBB'; c.fillRect(-1400, -1400, 2800, 2800);
    for (let row = -8; row < 8; row++) for (let col = -8; col < 8; col++) {
      const w = 260, h = 130, x = col * w + (row % 2 ? w / 2 : 0), y = row * h;
      const l = 78 + r() * 7; c.fillStyle = `hsl(${32 + r() * 8},${16 + r() * 8}%,${l}%)`; c.fillRect(x + 2, y + 2, w - 4, h - 4);
      for (let i = 0; i < 6; i++) { c.fillStyle = `rgba(120,95,70,${.04 + r() * .05})`; c.beginPath(); c.arc(x + r() * w, y + r() * h, 1 + r() * 3, 0, TAU); c.fill(); }
    }
    // sombra de la mesa
    c.save(); shadow(c, 70, 18, 34, .45); c.fillStyle = '#B9A88F'; c.fillRect(-HX - EDGE, -HY - EDGE, (HX + EDGE) * 2, (HY + EDGE) * 2); c.restore();
  }
  function clothRect(c, id) {
    const s = 175 / TEX; c.save(); c.translate(-HX - EDGE, -HY - EDGE); c.scale(s, s); c.fillStyle = pat(c, id); c.fillRect(0, 0, (HX + EDGE) * 2 / s, (HY + EDGE) * 2 / s); c.restore();
  }
  function drawCloth(target) {
    const c = target.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, target.width, target.height); sceneT(c);
    clothRect(c, S.fabric);
    // pliegue del borde
    const g = (x0, y0, x1, y1) => { const gr = c.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(40,22,10,0)'); gr.addColorStop(1, 'rgba(40,22,10,.22)'); return gr; };
    c.fillStyle = g(0, HY, 0, HY + EDGE); c.fillRect(-HX - EDGE, HY, (HX + EDGE) * 2, EDGE);
    c.fillStyle = g(0, -HY, 0, -HY - EDGE); c.fillRect(-HX - EDGE, -HY - EDGE, (HX + EDGE) * 2, EDGE);
    c.fillStyle = g(HX, 0, HX + EDGE, 0); c.fillRect(HX, -HY - EDGE, EDGE, (HY + EDGE) * 2);
    c.fillStyle = g(-HX, 0, -HX - EDGE, 0); c.fillRect(-HX - EDGE, -HY - EDGE, EDGE, (HY + EDGE) * 2);
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 2; c.strokeRect(-HX, -HY, HX * 2, HY * 2);
    // arrugas suaves del lino
    const r = rng(3);
    for (let i = 0; i < 16; i++) {
      const x = -HX + r() * HX * 2, y = -HY + r() * HY * 2, a = r() * Math.PI, L = 120 + r() * 260;
      const dx = Math.cos(a) * L / 2, dy = Math.sin(a) * L / 2, bx = (r() - .5) * 60, by = (r() - .5) * 60;
      c.lineCap = 'round';
      c.strokeStyle = 'rgba(60,35,15,.05)'; c.lineWidth = 12; c.beginPath(); c.moveTo(x - dx, y - dy); c.quadraticCurveTo(x + bx, y + by, x + dx, y + dy); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 6; c.beginPath(); c.moveTo(x - dx + 6, y - dy - 6); c.quadraticCurveTo(x + bx + 6, y + by - 6, x + dx + 6, y + dy - 6); c.stroke();
    }
    // repulgo en todo el contorno
    const e = EDGE - 3, rr = 10, pts = [];
    const corners = [[-HX - e, -HY - e], [HX + e, -HY - e], [HX + e, HY + e], [-HX - e, HY + e]];
    for (let i = 0; i < 4; i++) { const a = corners[i], b = corners[(i + 1) % 4]; for (let j = 0; j < 30; j++) pts.push([lerp(a[0], b[0], j / 30), lerp(a[1], b[1], j / 30)]); }
    drawRepulgo(c, pts, REP[S.repulgo].color, 9, true);
    void rr;
  }
  function plate(c, x, y) {
    c.save(); c.translate(x, y);
    // bajoplato de fibra
    shadow(c, 16, 3, 8, .3); c.fillStyle = '#CFB38A'; c.beginPath(); c.arc(0, 0, 100, 0, TAU); c.fill(); noShadow(c);
    for (let rr = 98; rr > 78; rr -= 4) { c.strokeStyle = rr % 8 ? 'rgba(120,85,45,.22)' : 'rgba(255,240,210,.25)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, rr, 0, TAU); c.stroke(); }
    c.strokeStyle = 'rgba(120,85,45,.18)'; c.lineWidth = 1.4;
    for (let a = 0; a < TAU; a += TAU / 90) { c.beginPath(); c.moveTo(Math.cos(a) * 80, Math.sin(a) * 80); c.lineTo(Math.cos(a) * 99, Math.sin(a) * 99); c.stroke(); }
    // plato
    shadow(c, 10, 2, 5, .28);
    const g = c.createRadialGradient(-20, -24, 10, 0, 0, 82); g.addColorStop(0, '#FBF7F0'); g.addColorStop(.75, '#F0E8DB'); g.addColorStop(1, '#DCD0BD');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 80, 0, TAU); c.fill(); noShadow(c);
    const g2 = c.createRadialGradient(8, 10, 4, 0, 0, 58); g2.addColorStop(0, '#F6F0E6'); g2.addColorStop(.85, '#EFE6D8'); g2.addColorStop(1, '#E2D7C5');
    c.fillStyle = g2; c.beginPath(); c.arc(0, 0, 57, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 70, Math.PI * 1.08, Math.PI * 1.42); c.stroke();
    c.restore();
  }
  function napkin(c, x, y, rot, col, rcol) {
    c.save(); c.translate(x, y); c.rotate(rot);
    shadow(c, 8, 2, 4, .25);
    c.fillStyle = col; c.beginPath(); c.roundRect ? c.roundRect(-34, -54, 68, 108, 4) : c.rect(-34, -54, 68, 108); c.fill(); noShadow(c);
    const g = c.createLinearGradient(-34, 0, 34, 0); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(.48, 'rgba(255,255,255,0)'); g.addColorStop(.52, 'rgba(0,0,0,.1)'); g.addColorStop(1, 'rgba(0,0,0,.04)');
    c.fillStyle = g; c.fillRect(-34, -54, 68, 108);
    drawRepulgo(c, [[-31, -51], [31, -51], [31, 51], [-31, 51]], rcol, 3.2, true);
    // ramita de romero
    c.strokeStyle = '#5B6B40'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-6, 44); c.quadraticCurveTo(4, 0, -2, -46); c.stroke();
    for (let i = 0; i < 16; i++) { const t = i / 16, yy = lerp(40, -42, t), xx = lerp(-5, -1, t) + Math.sin(t * 3) * 3; leafShape(c, xx, yy, 16 - t * 6, 2.6, (i % 2 ? -1 : 1) * 1.1 - 1.57, i % 3 ? '#55663C' : '#6E7F52'); }
    c.restore();
  }
  function cutlery(c, x, y) {
    const gold = (x0) => { const g = c.createLinearGradient(x0 - 6, 0, x0 + 6, 0); g.addColorStop(0, '#B98E4E'); g.addColorStop(.5, '#EBD59E'); g.addColorStop(1, '#A87D40'); return g; };
    c.save(); c.translate(x, y); shadow(c, 4, 2, 3, .3);
    // tenedor (izquierda)
    c.fillStyle = gold(-118); c.beginPath(); c.roundRect ? c.roundRect(-124, -10, 12, 92, 6) : c.rect(-124, -10, 12, 92); c.fill();
    c.beginPath(); c.roundRect ? c.roundRect(-127, -54, 18, 46, 5) : c.rect(-127, -54, 18, 46); c.fill();
    noShadow(c); c.fillStyle = '#E3D2B8'; for (let i = 0; i < 3; i++) c.fillRect(-123 + i * 4.6, -56, 2, 26);
    // cuchillo (derecha)
    shadow(c, 4, 2, 3, .3); c.fillStyle = gold(118); c.beginPath(); c.roundRect ? c.roundRect(112, -2, 12, 84, 6) : c.rect(112, -2, 12, 84); c.fill();
    c.beginPath(); c.moveTo(112, -2); c.lineTo(112, -66); c.quadraticCurveTo(126, -60, 124, -2); c.closePath(); c.fill();
    c.restore();
  }
  function glass(c, x, y, liquid) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(80,50,25,.12)'; c.beginPath(); c.ellipse(10, 14, 32, 30, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,226,170,.35)'; c.beginPath(); c.ellipse(16, 22, 20, 14, .5, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.fill();
    if (liquid) { c.fillStyle = liquid; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, 30, 0, TAU); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 24, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
    c.restore();
  }
  function lemon(c, x, y, rot, s = 1) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    shadow(c, 8, 3, 6, .3);
    const g = c.createRadialGradient(-6, -7, 2, 0, 0, 26); g.addColorStop(0, '#FBE68A'); g.addColorStop(.6, '#F0CC45'); g.addColorStop(1, '#D5A72A');
    c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 25, 19, 0, 0, TAU); c.fill(); noShadow(c);
    c.fillStyle = '#D9AE2E'; c.beginPath(); c.ellipse(25, 0, 4, 3, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-8, -8, 8, 4, -.5, 0, TAU); c.fill();
    leafShape(c, -22, -4, 30, 8, -2.6, '#5E7140');
    c.restore();
  }
  function candle(c, x, y) {
    c.save(); c.translate(x, y); shadow(c, 6, 2, 4, .25);
    c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.fill(); noShadow(c);
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.stroke();
    const g = c.createRadialGradient(0, 0, 2, 0, 0, 16); g.addColorStop(0, '#FFF3D6'); g.addColorStop(1, '#EADBC0'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.fill();
    c.fillStyle = '#3A2C24'; c.beginPath(); c.arc(0, 0, 1.6, 0, TAU); c.fill();
    c.restore();
  }
  function daisies(c, x, y) {
    c.save(); c.translate(x, y);
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.stroke();
    const r = rng(x * 7 + 3);
    for (let i = 0; i < 9; i++) leafShape(c, 0, 0, 40 + r() * 24, 9, r() * TAU, i % 2 ? '#6C7D4E' : '#87976A');
    const pos = [[0, 0], [-22, -14], [20, -18], [18, 18], [-20, 16], [2, -30], [-4, 30]];
    for (const [px, py] of pos) {
      shadow(c, 5, 1, 3, .25);
      c.fillStyle = '#FFFDF7'; for (let p = 0; p < 12; p++) { c.save(); c.translate(px, py); c.rotate(p * TAU / 12 + px); c.beginPath(); c.ellipse(0, -8, 2.6, 7, 0, 0, TAU); c.fill(); c.restore(); }
      noShadow(c); c.fillStyle = '#E9B83B'; c.beginPath(); c.arc(px, py, 4.2, 0, TAU); c.fill();
    }
    c.restore();
  }
  function olives(c, x, y) {
    c.save(); c.translate(x, y); shadow(c, 12, 3, 7, .3);
    const g = c.createRadialGradient(-10, -12, 6, 0, 0, 52); g.addColorStop(0, '#FBF7EF'); g.addColorStop(1, '#DCD2C1');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 50, 0, TAU); c.fill(); noShadow(c);
    c.fillStyle = '#E6DDCD'; c.beginPath(); c.arc(0, 0, 38, 0, TAU); c.fill();
    const r = rng(9);
    for (let i = 0; i < 22; i++) { const a = r() * TAU, d = r() * 28; const ox = Math.cos(a) * d, oy = Math.sin(a) * d; const g2 = c.createRadialGradient(ox - 2, oy - 2, 1, ox, oy, 9); g2.addColorStop(0, '#A2A867'); g2.addColorStop(1, '#5E6531'); c.fillStyle = g2; c.beginPath(); c.ellipse(ox, oy, 8, 6, a, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(255,230,200,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 46, Math.PI * 1.1, Math.PI * 1.5); c.stroke();
    c.restore();
  }
  function branch(c) {
    c.save(); c.lineCap = 'round';
    const r = rng(12);
    c.strokeStyle = '#6B6A4A'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-640, 10); for (let x = -640; x <= 640; x += 40) c.lineTo(x, Math.sin(x / 90) * 16); c.stroke();
    for (let x = -630; x <= 630; x += 13) {
      const y = Math.sin(x / 90) * 16; const s = r() < .5 ? -1 : 1;
      leafShape(c, x, y, 30 + r() * 16, 6, s * (1.0 + r() * .5) + (r() - .5) * .3, r() < .5 ? '#8E9A7B' : '#727F5E');
    }
    c.restore();
  }
  function drawObjects() {
    const c = objs.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, objs.width, objs.height); sceneT(c);
    branch(c);
    const nap = NAP[S.napkin].color, rcol = REP[S.repulgo].color;
    for (const x of [-410, 0, 410]) for (const side of [-1, 1]) {
      c.save(); c.translate(x, side * 172); if (side < 0) c.rotate(Math.PI);
      plate(c, 0, 0); cutlery(c, 0, 0); napkin(c, 4, 2, .12, nap, rcol); glass(c, 112, -112, 'rgba(242,190,135,.55)');
      c.restore();
    }
    olives(c, 0, 0);
    lemon(c, -520, -14, .4); lemon(c, -488, 22, -.3, .92); lemon(c, 220, 30, 1.2); lemon(c, 252, -6, -.9, .9); lemon(c, 560, 12, .2);
    daisies(c, -250, 8); daisies(c, 400, -6);
    flames = [];
    for (const [x, y] of [[-140, 22], [130, -26], [-390, -26], [530, -40]]) { candle(c, x, y); flames.push([x, y]); }
  }
  function drawLeaves() {
    const c = leaves.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, leaves.width, leaves.height);
    const r = rng(44), LW = leaves.width, LH = leaves.height, OFF = LW + 400;
    c.shadowColor = 'rgba(38,48,24,.2)'; c.shadowBlur = 16 * DPR; c.shadowOffsetX = OFF;
    const cluster = (cx, cy, n, sc) => {
      for (let i = 0; i < n; i++) {
        const a = r() * TAU, d = r() * 160 * sc * DPR; const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        c.save(); c.translate(x - OFF, y); c.rotate(r() * TAU); const L = (60 + r() * 90) * sc * DPR, Wd = L * .32;
        c.fillStyle = '#000'; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(L * .5, -Wd, L, 0); c.quadraticCurveTo(L * .5, Wd, 0, 0); c.fill(); c.restore();
      }
    };
    cluster(LW * .06, LH * .08, 34, W / 700); cluster(LW * .95, LH * .9, 26, W / 700); cluster(LW * .82, LH * .02, 12, W / 800);
  }
  function frame(now = performance.now()) {
    if (!W) return;
    const t = (now - t0) / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.drawImage(floor, 0, 0);
    if (trans) {
      const p = clamp((now - trans.start) / trans.dur, 0, 1), e = ease(p);
      ctx.drawImage(prevCloth, 0, 0);
      const CW = canvas.width, CH = canvas.height, X = -CH * .5 + e * (CW + CH);
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(X, 0); ctx.lineTo(X - CH * .5, CH); ctx.lineTo(0, CH); ctx.closePath(); ctx.clip(); ctx.drawImage(cloth, 0, 0); ctx.restore();
      if (p < 1) { const g = ctx.createLinearGradient(X - CH * .25 - 40 * DPR, 0, X - CH * .25 + 30 * DPR, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.6, 'rgba(255,250,240,.35)'); g.addColorStop(1, 'rgba(60,30,10,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(X - 40 * DPR, 0); ctx.lineTo(X + 30 * DPR, 0); ctx.lineTo(X - CH * .5 + 30 * DPR, CH); ctx.lineTo(X - CH * .5 - 40 * DPR, CH); ctx.fill(); }
      if (p >= 1) trans = null;
    } else ctx.drawImage(cloth, 0, 0);
    ctx.drawImage(objs, 0, 0);
    // velas
    ctx.save(); sceneT(ctx); ctx.globalCompositeOperation = 'screen';
    flames.forEach(([x, y], i) => { const f = 1 + (RM ? 0 : .08 * Math.sin(t * 7 + i * 2) + .05 * Math.sin(t * 13 + i)); const g = ctx.createRadialGradient(x, y, 1, x, y, 34 * f); g.addColorStop(0, 'rgba(255,214,140,.85)'); g.addColorStop(.25, 'rgba(255,170,90,.35)'); g.addColorStop(1, 'rgba(255,150,80,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 34 * f, 0, TAU); ctx.fill(); });
    ctx.restore();
    // sombras de hojas
    ctx.save(); ctx.globalCompositeOperation = 'multiply';
    const sx = RM ? 0 : Math.sin(t * .5) * 10 * DPR + Math.sin(t * 1.3) * 3 * DPR, sy = RM ? 0 : Math.cos(t * .4) * 6 * DPR;
    ctx.drawImage(leaves, -canvas.width * .15 + sx, -canvas.height * .15 + sy); ctx.restore();
    // luz cálida
    const g = ctx.createRadialGradient(canvas.width * .2, canvas.height * .1, 0, canvas.width * .2, canvas.height * .1, canvas.width * .9);
    g.addColorStop(0, 'rgba(255,236,205,.20)'); g.addColorStop(1, 'rgba(70,40,20,.14)'); ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  function loop(now) { frame(now); raf = (visible && !RM) || trans ? requestAnimationFrame(loop) : 0; }
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }
  function changeCloth() {
    if (!W) return;
    const p = prevCloth.getContext('2d'); p.setTransform(1, 0, 0, 1, 0, 0); p.clearRect(0, 0, prevCloth.width, prevCloth.height); p.drawImage(cloth, 0, 0);
    drawCloth(cloth); trans = { start: performance.now(), dur: RM ? 1 : 1150 }; kick();
  }
  on((patch) => {
    if ('fabric' in patch) { changeCloth(); if ('repulgo' in patch) drawObjects(); }
    else if ('repulgo' in patch) { drawCloth(cloth); drawObjects(); frame(); }
    if ('napkin' in patch) { drawObjects(); frame(); }
  });
  new ResizeObserver(() => resize()).observe(canvas);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(canvas);
  return { resize };
})();

/* paseo automático de telas en la portada hasta que alguien toca */
let autoT = null;
const autoList = [];
function startAuto() { return; if (RM || autoT) return; let i = autoList.indexOf(S.fabric); autoT = setInterval(() => { if (document.hidden || scrollY > innerHeight * .6) return; i = (i + 1) % autoList.length; const f = FAB[autoList[i]]; set({ fabric: f.id, repulgo: f.rep }, 'auto'); }, 9000); }
function stopAuto() { if (autoT) { clearInterval(autoT); autoT = null; } }

/* ---------- CAPÍTULO I: la lista de colecciones ---------- */
function buildCols() {
  const box = $('#cols'); if (!box) return; box.innerHTML = '';
  COLS.forEach((col, n) => {
    const fabs = FABRICS.filter(f => f.col === col.id);
    const el = document.createElement('article'); el.className = 'tela rev';
    el.innerHTML = '<span class="tela-n">' + String(n + 1).padStart(2, '0') + '</span><div><h3>' + col.nombre + '</h3><p>' + col.desc + '</p><div class="chips"></div><button class="enlace" type="button">Verla en la mesa 3D →</button></div>';
    box.appendChild(el);
    const chips = $('.chips', el);
    for (const f of fabs) { const b = document.createElement('button'); b.type = 'button'; b.className = 'sw'; b.title = f.nombre; b.setAttribute('aria-label', f.nombre); b.dataset.id = f.id; b.appendChild(swatch(f.id, 64)); b.onclick = e => { e.stopPropagation(); set({ fabric: f.id, repulgo: f.rep }, 'col'); stopAuto(); }; chips.appendChild(b); }
    el.addEventListener('click', () => { if (!fabs.some(f => f.id === S.fabric)) { set({ fabric: fabs[0].id, repulgo: fabs[0].rep }, 'col'); stopAuto(); } });
    $('.enlace', el).onclick = e => { e.stopPropagation(); if (!fabs.some(f => f.id === S.fabric)) set({ fabric: fabs[0].id, repulgo: fabs[0].rep }, 'col'); stopAuto(); location.href = '/disena/'; };
    const upd = () => { $$('.sw', chips).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === S.fabric)); el.classList.toggle('activa', fabs.some(f => f.id === S.fabric)); };
    on(upd); upd();
  });
}

/* piezas: manteles, individuales, servilletas */
function drawPieza(canvas, kind) {
  const r = canvas.getBoundingClientRect(); const W = r.width || 360, H = r.height || 270;
  canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
  const c = canvas.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
  const bg = { manteles: '#E3D7C3', individuales: '#DCCFB9', servilletas: '#E8DFCF' }[kind];
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  const r2 = rng(kind.length * 31); for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(80,50,25,${.04 + r2() * .05})`; c.lineWidth = 1 + r2() * 2; const y = r2() * H; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y + (r2() - .5) * 10, W * .6, y + (r2() - .5) * 10, W, y + (r2() - .5) * 6); c.stroke(); }
  const fab = S.fabric, rc = REP[S.repulgo].color;
  const fill = (path, sc = .3) => { c.save(); path(); c.clip(); c.scale(sc, sc); c.fillStyle = pat(c, fab); c.fillRect(0, 0, W / sc, H / sc); c.restore(); };
  c.save(); c.shadowColor = 'rgba(50,28,14,.35)'; c.shadowBlur = 22; c.shadowOffsetY = 10;
  if (kind === 'manteles') {
    const p = () => { c.beginPath(); c.moveTo(-10, H * .12); c.lineTo(W * .78, H * .05); c.quadraticCurveTo(W * .86, H * .5, W * .8, H * 1.1); c.lineTo(-10, H * 1.1); c.closePath(); };
    c.fillStyle = '#000'; p(); c.fill(); c.restore(); fill(p, .26);
    const g = c.createLinearGradient(W * .6, 0, W * .84, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(40,20,10,.25)'); c.fillStyle = g; p(); c.fill();
    const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push([lerp(W * .78, W * .8, t) + Math.sin(t * 9) * 4 + (t < .5 ? W * .08 * Math.sin(t * Math.PI * 2) * .4 : 0), lerp(H * .05, H * 1.1, t)]); }
    drawRepulgo(c, pts, rc, 6);
  } else if (kind === 'individuales') {
    const ond = (cx, cy, rw, rh, rot) => () => { c.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU; const w = 1 + .035 * Math.sin(a * 5); const x = cx + Math.cos(a) * rw * w, y = cy + Math.sin(a) * rh * w; const xr = cx + (x - cx) * Math.cos(rot) - (y - cy) * Math.sin(rot), yr = cy + (x - cx) * Math.sin(rot) + (y - cy) * Math.cos(rot); i ? c.lineTo(xr, yr) : c.moveTo(xr, yr); } c.closePath(); };
    const p1 = ond(W * .36, H * .5, W * .3, H * .36, -.1);
    c.fillStyle = '#000'; p1(); c.fill(); c.restore(); fill(p1, .22);
    const pts = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, w = 1 + .035 * Math.sin(a * 5); const x = W * .36 + Math.cos(a) * W * .3 * w, y = H * .5 + Math.sin(a) * H * .36 * w; const rot = -.1; pts.push([W * .36 + (x - W * .36) * Math.cos(rot) - (y - H * .5) * Math.sin(rot), H * .5 + (x - W * .36) * Math.sin(rot) + (y - H * .5) * Math.cos(rot)]); }
    drawRepulgo(c, pts, rc, 5);
    // plato encima
    c.save(); c.shadowColor = 'rgba(50,28,14,.3)'; c.shadowBlur = 14; c.shadowOffsetY = 6; const g = c.createRadialGradient(W * .34, H * .46, 4, W * .36, H * .5, H * .26); g.addColorStop(0, '#FBF7F0'); g.addColorStop(1, '#E3D8C6'); c.fillStyle = g; c.beginPath(); c.arc(W * .36, H * .5, H * .24, 0, TAU); c.fill(); c.restore();
    c.fillStyle = 'rgba(230,220,205,.9)'; c.beginPath(); c.arc(W * .36, H * .5, H * .17, 0, TAU); c.fill();
    // individual rectangular detrás a la derecha
    c.save(); c.shadowColor = 'rgba(50,28,14,.3)'; c.shadowBlur = 16; c.shadowOffsetY = 8; const p2 = () => { c.beginPath(); c.roundRect ? c.roundRect(W * .7, H * .18, W * .5, H * .64, 14) : c.rect(W * .7, H * .18, W * .5, H * .64); }; c.fillStyle = '#000'; p2(); c.fill(); c.restore(); fill(p2, .22);
    drawRepulgo(c, [[W * .72, H * .2], [W * 1.2, H * .2], [W * 1.2, H * .8], [W * .72, H * .8]], rc, 4.5, true);
  } else {
    c.restore();
    for (let i = 0; i < 3; i++) {
      const x = W * (.22 + i * .2), y = H * (.62 - i * .12), w = W * .42, h = H * .3;
      c.save(); c.translate(x, y); c.rotate(-.18 + i * .1);
      const p = () => { c.beginPath(); c.rect(-w / 2, -h / 2, w, h); };
      c.save(); c.shadowColor = 'rgba(50,28,14,.3)'; c.shadowBlur = 16; c.shadowOffsetY = 8; c.fillStyle = '#000'; p(); c.fill(); c.restore();
      c.save(); p(); c.clip(); c.scale(.22, .22); c.fillStyle = i === 1 ? pat(c, fab) : pat(c, i ? 'crudo' : 'salvia'); c.fillRect(-w * 3, -h * 3, w * 6 / .22, h * 6 / .22); c.restore();
      const g = c.createLinearGradient(-w / 2, 0, w / 2, 0); g.addColorStop(0, 'rgba(255,255,255,.1)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(.52, 'rgba(0,0,0,.12)'); g.addColorStop(1, 'rgba(0,0,0,.02)'); c.fillStyle = g; p(); c.fill();
      drawRepulgo(c, [[-w / 2 + 3, -h / 2 + 3], [w / 2 - 3, -h / 2 + 3], [w / 2 - 3, h / 2 - 3], [-w / 2 + 3, h / 2 - 3]], rc, 3.6, true);
      c.restore();
    }
  }
  const v = c.createLinearGradient(0, H * .5, 0, H); v.addColorStop(0, 'rgba(30,16,8,0)'); v.addColorStop(1, 'rgba(30,16,8,.42)'); c.fillStyle = v; c.fillRect(0, 0, W, H);
}
function buildPiezas() {
  const box = $('#piezas'); if (!box) return; box.innerHTML = '';
  const data = [['manteles', 'Manteles', 'A la medida exacta de tu mesa.'], ['individuales', 'Individuales', 'Rectos o redondeados, con remallado fino o bordado personalizado.'], ['servilletas', 'Servilletas', 'Para combinar colores y estampados.']];
  for (const [k, t, d] of data) {
    const el = document.createElement('div'); el.className = 'pieza rev'; el.innerHTML = `<canvas aria-hidden="true"></canvas><div><h3>${t}</h3><p>${d}</p></div>`; box.appendChild(el);
    const canvas = $('canvas', el); requestAnimationFrame(() => drawPieza(canvas, k));
    new ResizeObserver(() => drawPieza(canvas, k)).observe(canvas);
    on(p => { if ('fabric' in p || 'repulgo' in p) drawPieza(canvas, k); });
  }
}

/* ---------- PROBADOR ---------- */
const probador = $('#stage') && (() => {
  const stage = $('#stage'), ctx = stage.getContext('2d');
  const layer = cv(1, 1), lctx = layer.getContext('2d'), mask = cv(1, 1), mctx = mask.getContext('2d'), prev = cv(1, 1), pctx = prev.getContext('2d');
  const T = { photo: null, pw: 0, ph: 0, quad: null, shape: 'rect', edit: false, before: false, drop: null, alpha: 1, fade: null, lum: null, scan: null, demo: false, tap: null, loupe: null };
  let SW = 0, SH = 0, drag = -1, busy = false;

  /* homografía cuadrado unidad → cuadrilátero */
  function homog(P) {
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = P;
    const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
    let a, b, c, d, e, f, g, h;
    if (Math.abs(sx) < 1e-9 && Math.abs(sy) < 1e-9) { a = x1 - x0; b = x3 - x0; c = x0; d = y1 - y0; e = y3 - y0; f = y0; g = 0; h = 0; }
    else {
      const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1 || 1e-9;
      g = (sx * dy2 - dx2 * sy) / den; h = (dx1 * sy - sx * dy1) / den;
      a = x1 - x0 + g * x1; b = x3 - x0 + h * x3; c = x0; d = y1 - y0 + g * y1; e = y3 - y0 + h * y3; f = y0;
    }
    return (u, v) => { const w = g * u + h * v + 1; return [(a * u + b * v + c) / w, (d * u + e * v + f) / w]; };
  }
  function tri(c, s0, t0, x0, y0, s1, t1, x1, y1, s2, t2, x2, y2, grow) {
    const ds1 = s1 - s0, dt1 = t1 - t0, ds2 = s2 - s0, dt2 = t2 - t0, det = ds1 * dt2 - ds2 * dt1;
    if (Math.abs(det) < 1e-9) return;
    const dx1 = x1 - x0, dy1 = y1 - y0, dx2 = x2 - x0, dy2 = y2 - y0;
    const a = (dx1 * dt2 - dx2 * dt1) / det, cc = (dx2 * ds1 - dx1 * ds2) / det, b = (dy1 * dt2 - dy2 * dt1) / det, d = (dy2 * ds1 - dy1 * ds2) / det;
    const e = x0 - a * s0 - cc * t0, f = y0 - b * s0 - d * t0;
    const cs = (s0 + s1 + s2) / 3, ct = (t0 + t1 + t2) / 3, g = 1 + grow;
    c.setTransform(a, b, cc, d, e, f);
    c.beginPath(); c.moveTo(cs + (s0 - cs) * g, ct + (t0 - ct) * g); c.lineTo(cs + (s1 - cs) * g, ct + (t1 - ct) * g); c.lineTo(cs + (s2 - cs) * g, ct + (t2 - ct) * g); c.closePath(); c.fill();
  }
  function quadCell(c, A, B, C, D, grow) { // cada punto: [s,t,x,y]
    tri(c, A[0], A[1], A[2], A[3], B[0], B[1], B[2], B[3], C[0], C[1], C[2], C[3], grow);
    tri(c, A[0], A[1], A[2], A[3], C[0], C[1], C[2], C[3], D[0], D[1], D[2], D[3], grow);
  }
  function dims() { return T.shape === 'round' ? { L: S.diam, W: S.diam } : { L: S.forma === 'cuad' ? S.largo : S.largo, W: S.forma === 'cuad' ? S.largo : S.ancho }; }

  function geometry(fast) {
    const P = T.quad.map(p => [p[0] * SW, p[1] * SH]);
    const map = homog(P), { L, W } = dims(), kx = PXCM, drop = T.drop == null ? S.caida : T.drop;
    const scaleAt = v => Math.hypot(...[0, 1].map(i => map(1, v)[i] - map(0, v)[i])) / L; // px por cm a esa profundidad
    const strips = [];
    if (T.shape === 'rect') {
      const M = fast ? 14 : 36;
      const edges = [
        { pt: s => [s, 0], st: (s, d) => [s * L * kx, -d * kx] },
        { pt: s => [1, s], st: (s, d) => [(L + d) * kx, s * W * kx] },
        { pt: s => [1 - s, 1], st: (s, d) => [(1 - s) * L * kx, (W + d) * kx] },
        { pt: s => [0, 1 - s], st: (s, d) => [-d * kx, (1 - s) * W * kx] },
      ];
      const edgeLen = [L, W, L, W];
      edges.forEach((E, ei) => {
        const top = [], bot = [], dpx = [];
        const folds = Math.max(2, Math.round(edgeLen[ei] / 22));
        for (let i = 0; i <= M; i++) {
          const s = i / M, [u, v] = E.pt(s), p = map(u, v), sc = scaleAt(v);
          const corner = Math.exp(-Math.pow(s / .07, 2)) + Math.exp(-Math.pow((1 - s) / .07, 2));
          const dd = drop * sc * (1 + .16 * corner + .035 * Math.sin(s * folds * TAU + ei));
          top.push(p); bot.push([p[0], p[1] + dd]); dpx.push(dd);
        }
        strips.push({ E, top, bot, dpx, folds, ei, y: top.reduce((a, p) => a + p[1], 0) / top.length, s: i => i / M });
      });
    } else {
      const M = fast ? 32 : 96, R = L / 2, folds = Math.max(8, Math.round(Math.PI * L / 26));
      const top = [], bot = [], dpx = [];
      for (let i = 0; i <= M; i++) {
        const th = i / M * TAU, u = .5 + .5 * Math.cos(th), v = .5 + .5 * Math.sin(th), p = map(u, v), sc = scaleAt(v);
        const dd = drop * sc * (1 + .07 * Math.sin(th * folds));
        top.push(p); bot.push([p[0], p[1] + dd]); dpx.push(dd);
      }
      strips.push({ round: true, top, bot, dpx, folds, R, M });
    }
    return { map, P, L, W, drop, strips, kx };
  }

  function paintCloth(c, G, fast) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, SW, SH);
    const pt = pat(c, S.fabric), rc = REP[S.repulgo].color, grow = fast ? .06 : .03, { map, L, W, kx } = G;
    // faldones: por tramos, del más lejano al más cercano
    const parts = [];
    for (const st of G.strips) {
      const n = st.top.length - 1;
      if (st.round) { parts.push({ st, from: n / 2, to: n }); parts.push({ st, from: 0, to: n / 2 }); }
      else parts.push({ st, from: 0, to: n });
    }
    for (const pr of parts) { let y = 0; for (let i = pr.from; i <= pr.to; i++) y += pr.st.top[i][1]; pr.y = y / (pr.to - pr.from + 1); }
    parts.sort((a, b) => a.y - b.y);
    for (const pr of parts) {
      const st = pr.st, n = st.top.length - 1;
      c.fillStyle = pt;
      for (let i = pr.from; i < pr.to; i++) {
        let A, B, C, D;
        if (st.round) {
          const th0 = i / st.M * TAU, th1 = (i + 1) / st.M * TAU, R = st.R, D0 = G.drop;
          const tx = (th, d) => [(L / 2 + (R + d) * Math.cos(th)) * kx, (W / 2 + (R + d) * Math.sin(th)) * kx];
          A = [...tx(th0, 0), ...st.top[i]]; B = [...tx(th1, 0), ...st.top[i + 1]]; C = [...tx(th1, D0), ...st.bot[i + 1]]; D = [...tx(th0, D0), ...st.bot[i]];
        } else {
          const s0 = i / n, s1 = (i + 1) / n;
          A = [...st.E.st(s0, 0), ...st.top[i]]; B = [...st.E.st(s1, 0), ...st.top[i + 1]]; C = [...st.E.st(s1, G.drop), ...st.bot[i + 1]]; D = [...st.E.st(s0, G.drop), ...st.bot[i]];
        }
        quadCell(c, A, B, C, D, grow);
      }
      c.setTransform(1, 0, 0, 1, 0, 0);
      const path = () => { c.beginPath(); for (let i = pr.from; i <= pr.to; i++) i === pr.from ? c.moveTo(st.top[i][0], st.top[i][1]) : c.lineTo(st.top[i][0], st.top[i][1]); for (let i = pr.to; i >= pr.from; i--) c.lineTo(st.bot[i][0], st.bot[i][1]); c.closePath(); };
      // pliegues: degradado a lo largo del borde
      const p0 = st.top[pr.from], p1 = st.top[pr.to], dx = p1[0] - p0[0], dy = p1[1] - p0[1], len2 = dx * dx + dy * dy;
      if (len2 > 4) {
        const g = c.createLinearGradient(p0[0], p0[1], p1[0], p1[1]); let last = -1;
        for (let i = pr.from; i <= pr.to; i++) {
          const q = st.top[i], t = clamp(((q[0] - p0[0]) * dx + (q[1] - p0[1]) * dy) / len2, 0, 1); if (t < last) continue; last = t;
          const ph = (st.round ? i / n : i / n + st.ei / 10) * st.folds * TAU;
          g.addColorStop(t, `rgba(35,20,10,${(.07 + .13 * (.5 + .5 * Math.sin(ph))).toFixed(3)})`);
        }
        c.fillStyle = g; path(); c.fill();
      }
      let yt = 0, yb = 0; for (let i = pr.from; i <= pr.to; i++) { yt += st.top[i][1]; yb += st.bot[i][1]; } const cnt = pr.to - pr.from + 1;
      const gv = c.createLinearGradient(0, yt / cnt, 0, yb / cnt); gv.addColorStop(0, 'rgba(35,20,10,.08)'); gv.addColorStop(1, 'rgba(35,20,10,.2)');
      c.fillStyle = gv; path(); c.fill();
      let avg = 0; for (let i = pr.from; i <= pr.to; i++) avg += st.dpx[i]; avg /= cnt;
      drawRepulgo(c, st.bot.slice(pr.from, pr.to + 1), rc, clamp(avg * .075, 1.6 * DPR, 12 * DPR));
    }
    // tablero
    const N = fast ? 10 : 22;
    c.save();
    if (T.shape === 'round') { c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); for (let i = 0; i <= 96; i++) { const th = i / 96 * TAU, p = map(.5 + .5 * Math.cos(th), .5 + .5 * Math.sin(th)); i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.closePath(); c.clip(); }
    c.fillStyle = pt;
    const grid = [];
    for (let j = 0; j <= N; j++) { grid.push([]); for (let i = 0; i <= N; i++) { const u = i / N, v = j / N, p = map(u, v); grid[j].push([u * L * kx, v * W * kx, p[0], p[1]]); } }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) quadCell(c, grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i], grow);
    c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0);
    // brillo en la arista
    c.save(); c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 1.4 * DPR; c.lineJoin = 'round';
    if (T.shape === 'round') { c.beginPath(); for (let i = 0; i <= 96; i++) { const th = i / 96 * TAU; if (Math.sin(th) < -.05) continue; const p = map(.5 + .5 * Math.cos(th), .5 + .5 * Math.sin(th)); c.lineTo(p[0], p[1]); } c.stroke(); }
    else { const a = map(0, 1), b = map(1, 1); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    c.restore();
  }

  function light(c) {
    if (!T.lum) return;
    mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, SW, SH); mctx.drawImage(layer, 0, 0);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'soft-light'; c.globalAlpha = .85; c.imageSmoothingQuality = 'high'; c.drawImage(T.lum, 0, 0, SW, SH);
    c.globalAlpha = 1; c.globalCompositeOperation = 'destination-in'; c.drawImage(mask, 0, 0); c.restore();
  }
  function buildLum() {
    if (!T.photo || !T.quad) { T.lum = null; return; }
    const w = 40, h = Math.max(6, Math.round(40 * T.ph / T.pw)), c = cv(w, h), x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(T.photo, 0, 0, w, h); const img = x.getImageData(0, 0, w, h), d = img.data;
    const P = T.quad.map(p => [p[0] * w, p[1] * h]);
    const inside = (px, py) => { let s = 0; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; const cr = (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]); if (cr !== 0) { if (s === 0) s = Math.sign(cr); else if (Math.sign(cr) !== s) return false; } } return true; };
    let sum = 0, n = 0; const L = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) { const i = (y * w + xx) * 4; const l = .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]; L[y * w + xx] = l; if (inside(xx + .5, y + .5)) { sum += l; n++; } }
    const mean = n ? sum / n : 128;
    for (let p = 0; p < w * h; p++) { const v = clamp(128 + (L[p] - mean) * .3, 95, 170); d[p * 4] = d[p * 4 + 1] = d[p * 4 + 2] = v; d[p * 4 + 3] = 255; }
    x.putImageData(img, 0, 0); T.lum = c;
  }

  function hemShadow(G) {
    // sombra suave bajo los faldones que miran a la cámara
    const OFF = SW + 2000, cy = G.P.reduce((a, p) => a + p[1], 0) / 4;
    const runs = [];
    for (const st of G.strips) {
      if (st.round) { let run = []; st.top.forEach((p, i) => { const th = i / st.M * TAU; if (Math.sin(th) > 0) run.push(i); else if (run.length) { runs.push([st, run]); run = []; } }); if (run.length) runs.push([st, run]); }
      else if (st.y > cy) runs.push([st, st.top.map((_, i) => i)]);
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const [st, idx] of runs) {
      if (idx.length < 2) continue;
      const avg = idx.reduce((a, i) => a + st.dpx[i], 0) / idx.length; if (avg < 2) continue;
      ctx.shadowColor = 'rgba(20,12,6,.42)'; ctx.shadowBlur = clamp(avg * .35, 6, 60); ctx.shadowOffsetX = OFF; ctx.shadowOffsetY = avg * .06;
      ctx.fillStyle = '#000'; ctx.beginPath();
      idx.forEach((i, k) => k ? ctx.lineTo(st.top[i][0] - OFF, st.top[i][1]) : ctx.moveTo(st.top[i][0] - OFF, st.top[i][1]));
      for (let k = idx.length - 1; k >= 0; k--) { const i = idx[k]; ctx.lineTo(st.bot[i][0] - OFF, st.bot[i][1] + st.dpx[i] * .05); }
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  function render(fast = false) {
    if (!T.photo || !SW) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, SW, SH); ctx.drawImage(T.photo, 0, 0, SW, SH);
    if (T.scan) { drawScan(); return; }
    if (T.tap) { drawTap(); return; }
    if (!T.quad) return;
    if (!T.before) {
      const G = geometry(fast);
      if (T.alpha > .02) { ctx.save(); ctx.globalAlpha = T.alpha; hemShadow(G); ctx.restore(); }
      paintCloth(lctx, G, fast); light(lctx);
      if (T.fade) { const p = clamp((performance.now() - T.fade) / 380, 0, 1); ctx.globalAlpha = 1 - p; ctx.drawImage(prev, 0, 0); ctx.globalAlpha = p * T.alpha; ctx.drawImage(layer, 0, 0); ctx.globalAlpha = 1; if (p >= 1) T.fade = null; else requestAnimationFrame(() => render()); }
      else { ctx.globalAlpha = T.alpha; ctx.drawImage(layer, 0, 0); ctx.globalAlpha = 1; }
    }
    if (T.edit) handles();
    if (T.loupe) loupe();
  }
  function handles() {
    const P = T.quad.map(p => [p[0] * SW, p[1] * SH]);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.5 * DPR; ctx.setLineDash([6 * DPR, 5 * DPR]);
    ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    P.forEach((p, i) => { ctx.fillStyle = i === drag ? '#E7D6A4' : '#FFFFFF'; ctx.strokeStyle = '#7F6435'; ctx.lineWidth = 3 * DPR; ctx.beginPath(); ctx.arc(p[0], p[1], 11 * DPR, 0, TAU); ctx.fill(); ctx.stroke(); });
    ctx.restore();
  }

  /* marcar las esquinas con el dedo */
  const NOMBRES = ['la de atrás a la izquierda', 'la de atrás a la derecha', 'la de delante a la derecha', 'la de delante a la izquierda'];
  function drawTap() {
    ctx.fillStyle = 'rgba(30,18,10,.18)'; ctx.fillRect(0, 0, SW, SH);
    const P = T.tap.map(p => [p[0] * SW, p[1] * SH]);
    if (P.length > 1) { ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2 * DPR; ctx.setLineDash([7 * DPR, 6 * DPR]); ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); if (P.length === 4) ctx.closePath(); ctx.stroke(); ctx.restore(); }
    P.forEach((p, i) => { ctx.fillStyle = '#7F6435'; ctx.strokeStyle = '#FFF8F0'; ctx.lineWidth = 3 * DPR; ctx.beginPath(); ctx.arc(p[0], p[1], 13 * DPR, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FFF8F0'; ctx.font = `600 ${13 * DPR}px Jost, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), p[0], p[1] + DPR); });
    if (T.loupe) loupe();
  }
  function loupe() {
    const [lx, ly] = T.loupe, x = lx * SW, y = ly * SH, R = 58 * DPR, Z = 2.6;
    let cy = y - R - 34 * DPR; if (cy - R < 0) cy = y + R + 34 * DPR;
    let cx = clamp(x, R + 6, SW - R - 6);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.closePath();
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 18 * DPR; ctx.fillStyle = '#000'; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.clip();
    const sx = T.pw / SW, sy = T.ph / SH, sw = (2 * R / Z), sh = (2 * R / Z);
    ctx.drawImage(T.photo, (x - sw / 2) * sx, (y - sh / 2) * sy, sw * sx, sh * sy, cx - R, cy - R, 2 * R, 2 * R);
    ctx.strokeStyle = '#FFF8F0'; ctx.lineWidth = 1.5 * DPR; ctx.beginPath(); ctx.moveTo(cx - 14 * DPR, cy); ctx.lineTo(cx + 14 * DPR, cy); ctx.moveTo(cx, cy - 14 * DPR); ctx.lineTo(cx, cy + 14 * DPR); ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.strokeStyle = '#FFF8F0'; ctx.lineWidth = 3 * DPR; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke(); ctx.restore();
  }
  function guia() {
    const g = $('#guia');
    if (!T.tap) { g.classList.remove('si'); return; }
    const n = T.tap.length;
    g.classList.add('si');
    $('#guiaTxt').innerHTML = n < 4 ? `Toca la esquina <b>${n + 1} de 4</b>: ${NOMBRES[n]}` : 'Listo';
    $$('#guiaMesa circle').forEach((c, i) => c.setAttribute('class', i < n ? 'hecha' : i === n ? 'toca' : ''));
    $('#btnDeshacer').hidden = n === 0;
  }
  function startTap(msg) {
    T.tap = []; T.quad = null; T.edit = false; $('#btnAjustar').setAttribute('aria-pressed', 'false');
    stage.classList.add('editando'); $('#mandos').classList.remove('si');
    guia(); render();
    estilista('Marca tu mesa', (msg ? msg + ' ' : '') + 'Toca las cuatro esquinas del tablero, empezando por la de atrás a la izquierda. Mientras tocas verás una lupa para afinar.', false);
  }
  function finishTap() {
    const Q = order(T.tap);
    if (!okQuad(Q)) { T.tap = []; guia(); render(); estilista('Vuelve a marcarla', 'Las esquinas se cruzan. Prueba otra vez siguiendo el orden: atrás izquierda, atrás derecha, delante derecha y delante izquierda.', false); return; }
    T.tap = null; guia(); stage.classList.remove('editando');
    T.quad = Q; buildLum(); dropCloth();
    $('#mandos').classList.add('si');
    estilista('¡Mesa vestida!', 'Cambia de tela, de repulgo o de caída. Si una esquina no encaja, toca «Ajustar esquinas» y muévela con el dedo.', false);
  }
  function dropCloth() {
    const d0 = performance.now(), dur = RM ? 1 : 1300;
    const fall = now => { const p = clamp((now - d0) / dur, 0, 1); T.alpha = clamp(p * 3, 0, 1); T.drop = S.caida * easeOut(p); render(p < 1); if (p < 1) requestAnimationFrame(fall); else { T.drop = null; T.alpha = 1; render(); } };
    requestAnimationFrame(fall);
  }

  /* escaneo */
  function drawScan() {
    const t = (performance.now() - T.scan.start) / 1000;
    ctx.fillStyle = 'rgba(30,18,10,.32)'; ctx.fillRect(0, 0, SW, SH);
    const y = ((t % 1.8) / 1.8) * SH;
    const g = ctx.createLinearGradient(0, y - 80 * DPR, 0, y + 4 * DPR); g.addColorStop(0, 'rgba(240,179,146,0)'); g.addColorStop(1, 'rgba(240,179,146,.45)');
    ctx.fillStyle = g; ctx.fillRect(0, y - 80 * DPR, SW, 84 * DPR);
    ctx.fillStyle = 'rgba(255,235,220,.95)'; ctx.fillRect(0, y, SW, 2 * DPR);
    const nx = 16, ny = Math.round(16 * SH / SW);
    for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const px = i / nx * SW, py = j / ny * SH, dd = Math.abs(py - y) / SH; const a = clamp(.9 - dd * 5, 0, .9); if (a <= 0) continue; ctx.fillStyle = `rgba(255,235,220,${a})`; ctx.beginPath(); ctx.arc(px, py, 1.6 * DPR, 0, TAU); ctx.fill(); }
    if (T.scan.guess) { const P = T.scan.guess.map(p => [p[0] * SW, p[1] * SH]); ctx.strokeStyle = `rgba(240,179,146,${.35 + .3 * Math.sin(t * 4)})`; ctx.lineWidth = 2 * DPR; ctx.setLineDash([8 * DPR, 6 * DPR]); ctx.beginPath(); P.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]); }
  }
  function scanLoop() { if (!T.scan) return; render(); requestAnimationFrame(scanLoop); }

  /* tamaño del lienzo */
  function size() {
    if (!T.photo) return;
    const box = $('#lienzo').getBoundingClientRect();
    const maxH = Math.min(window.innerHeight * .74, 780); let w = box.width, h = w * T.ph / T.pw;
    if (h > maxH) { h = maxH; w = h * T.pw / T.ph; }
    stage.style.width = w + 'px'; stage.style.height = h + 'px';
    SW = Math.round(w * DPR); SH = Math.round(h * DPR);
    for (const c of [stage, layer, mask, prev]) { c.width = SW; c.height = SH; }
    render();
  }

  function area(Q) { let a = 0; for (let i = 0; i < 4; i++) { const p = Q[i], r = Q[(i + 1) % 4]; a += p[0] * r[1] - r[0] * p[1]; } return a / 2; }
  function okQuad(Q) {
    if (!Q || Q.length !== 4) return false;
    if (Math.abs(area(Q)) < .03) return false;
    let s = 0; for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4], c = Q[(i + 2) % 4]; const cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (s === 0) s = Math.sign(cr); else if (Math.sign(cr) !== s) return false; }
    return true;
  }
  function order(Q) {
    const cx = Q.reduce((a, p) => a + p[0], 0) / 4, cy = Q.reduce((a, p) => a + p[1], 0) / 4;
    const s = Q.slice().sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
    let k = 0, best = 1e9; s.forEach((p, i) => { if (p[0] + p[1] < best) { best = p[0] + p[1]; k = i; } });
    return s.slice(k).concat(s.slice(0, k));
  }

  /* la estilista (Claude, si el visor lo permite) */
  let sampleP = null;
  function getSample() {
    if (!sampleP) sampleP = (async () => {
      try {
        if (!window.claude || typeof window.claude.use !== 'function') return null;
        const s = await window.claude.use('sample'); if (!s) return null;
        const lim = s.limits ? await s.limits().catch(() => null) : null;
        return { s, images: !!(lim && lim.images) };
      } catch (e) { return null; }
    })();
    return sampleP;
  }
  function race(p, ms) { return Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]); }
  function prompt() {
    const lista = FABRICS.map(f => `- ${f.id}: ${f.nombre} (colección ${COLS.find(c => c.id === f.col).nombre})`).join('\n');
    const reps = REPULGOS.map(r => r.id).join(', ');
    return `Eres la estilista de Caná, una marca española de mantelería de autor: manteles hechos a medida y rematados con repulgo (un cordoncillo cosido en el borde). Te paso la foto que una clienta ha hecho de su mesa de comedor.

Responde SOLO con un objeto JSON con esta forma exacta:
{"mesa": true, "forma": "rectangular", "esquinas": [[x,y],[x,y],[x,y],[x,y]], "tejido": "id", "repulgo": "id", "consejo": "texto"}

- esquinas: las 4 esquinas del TABLERO (la superficie de arriba de la mesa, sin las patas) en coordenadas de la imagen de 0 a 1000 (x de izquierda a derecha, y de arriba abajo), en este orden: fondo-izquierda, fondo-derecha, delante-derecha, delante-izquierda. Si una esquina queda fuera de la foto, estímala con valores por debajo de 0 o por encima de 1000. Si la mesa es redonda u ovalada, da las 4 esquinas del cuadrado en perspectiva que la envuelve.
- forma: "rectangular" o "redonda".
- tejido: el id de la tela de esta lista que mejor le iría a esa estancia:
${lista}
- repulgo: el color del remate, uno de: ${reps}.
- consejo: una o dos frases cálidas, en español de España y tuteando, que digan por qué ese mantel queda bien ahí. Menciona algo concreto que se vea en la foto (la madera, la luz, las sillas, el color de la pared, las plantas). Sin emojis ni comillas. Máximo 220 caracteres.
Si en la foto no hay ninguna mesa, responde {"mesa": false, "consejo": "qué foto debería hacer, en una frase"}.`;
  }
  function blobOf(src) {
    const max = 1280, sc = Math.min(1, max / Math.max(src.width, src.height)), c = cv(src.width * sc, src.height * sc);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return new Promise(r => c.toBlob(b => r(b), 'image/jpeg', .86));
  }
  const ERR = { not_granted: 'No has dado permiso para que la estilista mire la foto.', rate_limited: 'La estilista tiene mucho trabajo ahora mismo.' };

  /* cargar foto */
  async function fromFile(file) {
    if (!file) return;
    let src = null;
    try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { try { src = await createImageBitmap(file); } catch (e2) { src = null; } }
    if (!src) src = await new Promise(res => { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = fr.result; }; fr.onerror = () => res(null); fr.readAsDataURL(file); });
    if (!src) { toastEst('No he podido abrir esa foto. Prueba con otra, en JPG o PNG.', false); return; }
    const max = 1600, sc = Math.min(1, max / Math.max(src.width, src.height)), c = cv(src.width * sc, src.height * sc);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    start(c, false);
  }
  function start(photo, demo, knownQuad) {
    stopAuto();
    T.photo = photo; T.pw = photo.width; T.ph = photo.height; T.quad = null; T.demo = demo; T.edit = false; T.before = false; T.lum = null; T.tap = null; T.loupe = null; guia();
    $('#btnAjustar').setAttribute('aria-pressed', 'false'); stage.classList.remove('editando');
    $('#vacio').style.display = 'none'; $('#lienzo').classList.add('lleno'); $('#mandos').classList.remove('si'); $('#estilista').classList.remove('si');
    size(); analyze(knownQuad);
  }
  async function analyze(knownQuad) {
    if (busy) return; busy = true;
    try {
      if (knownQuad) { T.shape = 'rect'; updForma(); T.quad = knownQuad; buildLum(); dropCloth(); $('#mandos').classList.add('si'); estilista('Mesa de ejemplo', 'Así funciona el probador. Haz una foto de tu mesa y marca sus cuatro esquinas: el mantel caerá sobre ella.', false); return; }
      const av = await race(getSample(), 3000);
      if (!(av && av.images)) { startTap(); return; }
      const esc = $('#escaneo'), txt = $('#escTxt'); esc.classList.add('si');
      const t0 = performance.now(); T.scan = { start: t0, guess: null }; scanLoop();
      const msgs = ['Buscando el tablero…', 'Midiendo la perspectiva…', 'Mirando la luz de tu comedor…', 'Pensando qué tela le va…'];
      let mi = 0; txt.textContent = msgs[0]; const mt = setInterval(() => { mi = Math.min(mi + 1, msgs.length - 1); txt.textContent = msgs[mi]; }, 1700);
      let quad = null, shape = 'rect', consejo = null, note = null, sinMesa = false;
      try {
        const blob = await blobOf(T.photo);
        const res = await av.s.json(prompt(), { images: blob, modelTier: 'default', effort: 'low' });
        if (res && res.mesa === false) { sinMesa = true; consejo = String(res.consejo || '').slice(0, 260); }
        else if (res && Array.isArray(res.esquinas) && res.esquinas.length === 4) {
          const Q = res.esquinas.map(p => Array.isArray(p) ? [Number(p[0]) / 1000, Number(p[1]) / 1000] : [NaN, NaN]);
          if (Q.every(p => isFinite(p[0]) && isFinite(p[1]) && p[0] > -.6 && p[0] < 1.6 && p[1] > -.6 && p[1] < 1.6)) { const O = order(Q); if (okQuad(O)) quad = O; }
          if (/redond|oval/i.test(String(res.forma || ''))) shape = 'round';
          if (FAB[res.tejido]) set({ fabric: res.tejido, repulgo: REP[res.repulgo] ? res.repulgo : FAB[res.tejido].rep }, 'ia');
          else if (REP[res.repulgo]) set({ repulgo: res.repulgo }, 'ia');
          if (res.consejo) consejo = String(res.consejo).slice(0, 260);
        }
      } catch (e) { note = ERR[e && e.code] || null; }
      clearInterval(mt); T.scan = null; esc.classList.remove('si');
      if (!quad) { startTap(sinMesa ? consejo : note); return; }
      T.shape = shape; updForma(); T.quad = quad; buildLum(); dropCloth(); $('#mandos').classList.add('si');
      estilista('Tu estilista Caná', (consejo ? consejo + ' ' : '') + 'Si alguna esquina no encaja, toca «Ajustar esquinas».', true);
    } finally { busy = false; }
  }
  function estilista(tit, txt, ia) {
    $('#estTit').textContent = tit; $('#estBadge').style.display = ia ? '' : 'none';
    const p = $('#estTxt'); $('#estilista').classList.add('si');
    if (RM) { p.textContent = txt; return; }
    p.textContent = ''; let i = 0; const tick = () => { i += 2; p.textContent = txt.slice(0, i); if (i < txt.length) setTimeout(tick, 18); }; tick();
  }
  function toastEst(txt) { estilista('Vaya', txt, false); }

  /* mesa de ejemplo: un comedor dibujado aquí mismo */
  function demoRoom() {
    const W = 1200, H = 900, c = cv(W, H), x = c.getContext('2d');
    const wall = x.createLinearGradient(0, 0, 0, 520); wall.addColorStop(0, '#EDE3D5'); wall.addColorStop(1, '#E2D4C1'); x.fillStyle = wall; x.fillRect(0, 0, W, 520);
    // ventana de luz
    x.save(); x.shadowColor = 'rgba(255,248,232,.9)'; x.shadowBlur = 60; x.fillStyle = 'rgba(255,250,238,.55)'; x.beginPath(); x.moveTo(760, 60); x.lineTo(1010, 40); x.lineTo(1030, 330); x.lineTo(780, 350); x.closePath(); x.fill(); x.restore();
    x.strokeStyle = 'rgba(200,185,165,.35)'; x.lineWidth = 10; x.beginPath(); x.moveTo(895, 50); x.lineTo(905, 340); x.moveTo(770, 205); x.lineTo(1020, 185); x.stroke();
    // suelo de madera
    const fl = x.createLinearGradient(0, 520, 0, H); fl.addColorStop(0, '#D8C29E'); fl.addColorStop(1, '#C7A982'); x.fillStyle = fl; x.fillRect(0, 520, W, H - 520);
    x.strokeStyle = 'rgba(70,45,25,.22)'; x.lineWidth = 2; for (let i = -14; i <= 14; i++) { x.beginPath(); x.moveTo(600 + i * 26, 520); x.lineTo(600 + i * 150, H); x.stroke(); }
    x.fillStyle = '#F2EADF'; x.fillRect(0, 508, W, 14); x.fillStyle = 'rgba(80,55,30,.25)'; x.fillRect(0, 521, W, 3);
    // lámpara
    x.strokeStyle = '#A08E78'; x.lineWidth = 2; x.beginPath(); x.moveTo(600, 0); x.lineTo(600, 150); x.stroke();
    const lg = x.createLinearGradient(520, 150, 680, 230); lg.addColorStop(0, '#DCC59C'); lg.addColorStop(1, '#C9AC80'); x.fillStyle = lg; x.beginPath(); x.moveTo(540, 230); x.quadraticCurveTo(600, 120, 660, 230); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(80,55,25,.35)'; x.lineWidth = 1.5; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(548 + i * 13.5, 230); x.quadraticCurveTo(600, 150, 600, 160); x.stroke(); }
    x.save(); x.globalCompositeOperation = 'screen'; const lgl = x.createRadialGradient(600, 240, 4, 600, 260, 260); lgl.addColorStop(0, 'rgba(255,225,170,.55)'); lgl.addColorStop(1, 'rgba(255,225,170,0)'); x.fillStyle = lgl; x.fillRect(300, 200, 600, 400); x.restore();
    // sillas al fondo
    const chair = (cx) => { x.fillStyle = '#BE9F76'; for (const dx of [-62, 62]) x.fillRect(cx + dx - 6, 330, 12, 150); x.fillRect(cx - 66, 330, 132, 14); x.fillRect(cx - 66, 380, 132, 9); for (let i = -2; i <= 2; i++) x.fillRect(cx + i * 22 - 3, 344, 6, 120); };
    chair(450); chair(750);
    // mesa
    const Q = [[330, 470], [870, 470], [1010, 640], [190, 640]];
    x.save(); x.shadowColor = 'rgba(40,22,10,.45)'; x.shadowBlur = 50; x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(600, 860, 470, 40, 0, 0, TAU); x.fill(); x.restore();
    const wood = (x0, y0, w0, h0, c1, c2) => { const g = x.createLinearGradient(x0, 0, x0 + w0, 0); g.addColorStop(0, c1); g.addColorStop(.5, c2); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(x0, y0, w0, h0); };
    wood(345, 486, 22, 170, '#A98758', '#C8A77C'); wood(833, 486, 22, 170, '#A98758', '#C8A77C');
    // tablero con veta
    const wtex = cv(512, 512), wx = wtex.getContext('2d'); wx.fillStyle = '#D6BC93'; wx.fillRect(0, 0, 512, 512);
    const r = rng(8); for (let i = 0; i < 140; i++) { const y0 = r() * 512, a = 2 + r() * 6, f = 1 + Math.floor(r() * 3); wx.strokeStyle = `rgba(${r() < .5 ? '90,55,28' : '200,155,105'},${.08 + r() * .14})`; wx.lineWidth = .8 + r() * 2.2; wx.beginPath(); for (let xx = 0; xx <= 512; xx += 8) { const yy = y0 + Math.sin(xx / 512 * TAU * f + i) * a; xx ? wx.lineTo(xx, yy) : wx.moveTo(xx, yy); } wx.stroke(); }
    const wp = x.createPattern(wtex, 'repeat'); const map = homog(Q);
    x.fillStyle = wp; const N = 16;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const pt = (u, v) => { const p = map(u, v); return [u * 1100, v * 520, p[0], p[1]]; };
      quadCell(x, pt(i / N, j / N), pt((i + 1) / N, j / N), pt((i + 1) / N, (j + 1) / N), pt(i / N, (j + 1) / N), .03);
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
    const sh = x.createLinearGradient(0, 470, 0, 640); sh.addColorStop(0, 'rgba(255,230,190,.12)'); sh.addColorStop(1, 'rgba(60,30,10,.12)'); x.fillStyle = sh; x.beginPath(); Q.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill();
    // canto y faldón
    x.fillStyle = '#B08F64'; x.beginPath(); x.moveTo(190, 640); x.lineTo(1010, 640); x.lineTo(1010, 664); x.lineTo(190, 664); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,220,170,.25)'; x.fillRect(190, 640, 820, 2);
    x.fillStyle = '#9C7C52'; x.fillRect(214, 664, 772, 26);
    wood(208, 664, 30, 196, '#9A7A4E', '#C09F74'); wood(962, 664, 30, 196, '#9A7A4E', '#C09F74');
    // planta
    x.fillStyle = '#DDCDB4'; x.beginPath(); x.moveTo(1080, 700); x.lineTo(1170, 700); x.lineTo(1155, 820); x.lineTo(1095, 820); x.closePath(); x.fill();
    const r3 = rng(4); for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (r3() - .5) * 2.2; leafShape(x, 1125, 705, 90 + r3() * 90, 18, a, r3() < .5 ? '#6E7F52' : '#556640'); }
    return { canvas: c, quad: Q.map(p => [p[0] / W, p[1] / H]) };
  }

  /* interacción */
  function pos(ev) { const r = stage.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height]; }
  stage.addEventListener('pointerdown', ev => {
    if (T.tap) { if (T.tap.length >= 4) return; T.loupe = pos(ev); stage.setPointerCapture(ev.pointerId); ev.preventDefault(); render(); return; }
    if (!T.edit || !T.quad) return;
    const [x, y] = pos(ev), r = stage.getBoundingClientRect();
    let best = -1, bd = 1e9; T.quad.forEach((p, i) => { const d = Math.hypot((p[0] - x) * r.width, (p[1] - y) * r.height); if (d < bd) { bd = d; best = i; } });
    if (bd < 44) { drag = best; T.loupe = T.quad[best].slice(); stage.setPointerCapture(ev.pointerId); ev.preventDefault(); render(true); }
  });
  stage.addEventListener('pointermove', ev => {
    if (T.tap && T.loupe) { const [x, y] = pos(ev); T.loupe = [clamp(x, 0, 1), clamp(y, 0, 1)]; render(); return; }
    if (drag < 0) return; const [x, y] = pos(ev); T.quad[drag] = [clamp(x, -.2, 1.2), clamp(y, -.2, 1.2)]; T.loupe = [clamp(x, 0, 1), clamp(y, 0, 1)]; render(true);
  });
  const endDrag = () => {
    if (T.tap && T.loupe) { T.tap.push(T.loupe); T.loupe = null; guia(); render(); if (T.tap.length === 4) setTimeout(finishTap, 250); return; }
    if (drag < 0) return; drag = -1; T.loupe = null; buildLum(); render();
  };
  stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', () => { T.loupe = null; drag = -1; render(); });
  $('#btnDeshacer').addEventListener('click', () => { if (T.tap && T.tap.length) { T.tap.pop(); guia(); render(); } });

  $('#fotoCam').addEventListener('change', e => { fromFile(e.target.files[0]); e.target.value = ''; });
  $('#fotoSubir').addEventListener('change', e => { fromFile(e.target.files[0]); e.target.value = ''; });
  $('#btnEjemplo').addEventListener('click', () => { const d = demoRoom(); start(d.canvas, true, d.quad); });
  $('#btnOtra').addEventListener('click', () => { T.photo = null; T.quad = null; T.tap = null; T.loupe = null; guia(); SW = 0; stage.style.width = '0px'; stage.style.height = '0px'; stage.width = 1; stage.height = 1; $('#vacio').style.display = ''; $('#lienzo').classList.remove('lleno'); $('#mandos').classList.remove('si'); $('#estilista').classList.remove('si'); });
  $('#btnAjustar').addEventListener('click', e => { if (T.tap || !T.quad) return; T.edit = !T.edit; e.currentTarget.setAttribute('aria-pressed', String(T.edit)); stage.classList.toggle('editando', T.edit); render(); });
  const antes = $('#btnAntes');
  const down = e => { e.preventDefault(); T.before = true; render(); }, up = () => { if (!T.before) return; T.before = false; render(); };
  antes.addEventListener('pointerdown', down); antes.addEventListener('pointerup', up); antes.addEventListener('pointerleave', up); antes.addEventListener('pointercancel', up);
  antes.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); T.before = true; render(); } });
  antes.addEventListener('keyup', up);
  antes.addEventListener('contextmenu', e => e.preventDefault());

  const caidas = [[20, 'Corta'], [25, 'Clásica'], [35, 'Elegante'], [72, 'Al suelo']];
  segmented($('#pCaida'), 'caida', caidas);
  const pForma = $('#pForma');
  function updForma() { $$('button', pForma).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === T.shape))); }
  for (const [v, l] of [['rect', 'Rectangular'], ['round', 'Redonda']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.dataset.v = v; b.onclick = () => { T.shape = v; updForma(); render(); }; pForma.appendChild(b); }
  updForma();

  on((patch) => {
    if (!T.photo || !T.quad || T.scan) return;
    if ('fabric' in patch || 'repulgo' in patch) { pctx.setTransform(1, 0, 0, 1, 0, 0); pctx.clearRect(0, 0, SW, SH); pctx.drawImage(layer, 0, 0); T.fade = performance.now(); render(); }
    else if ('caida' in patch || 'largo' in patch || 'ancho' in patch || 'diam' in patch || 'forma' in patch) render();
  });
  new ResizeObserver(() => { if (T.photo) size(); }).observe($('#lienzo'));
  // ¿hay estilista con IA en este visor?
  getSample().then(av => { const pill = $('#iaPill'); if (av && av.images) { pill.classList.remove('off'); $('#iaTxt').textContent = 'Estilista con IA disponible'; } });
  return { T };
})();

/* ---------- A MEDIDA ---------- */
const plano = $('#planoCanvas') && (() => {
  const canvas = $('#planoCanvas');
  function draw() {
    const r = canvas.getBoundingClientRect(); const W = r.width || 500, H = r.height || 340;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    const c = canvas.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.fillStyle = '#EDE3D5'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(58,44,36,.06)'; c.lineWidth = 1; for (let x = 0; x < W; x += 20) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 20) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    const round = S.forma === 'round', L = round ? S.diam : S.largo, A = round ? S.diam : (S.forma === 'cuad' ? S.largo : S.ancho), cd = S.caida;
    const CL = L + 2 * cd, CA = A + 2 * cd, sc = Math.min((W - 110) / CL, (H - 90) / CA), cx = W / 2, cy = H / 2 + 6;
    const cw = CL * sc, ch = CA * sc, tw = L * sc, th = A * sc;
    c.save(); c.shadowColor = 'rgba(60,35,18,.3)'; c.shadowBlur = 22; c.shadowOffsetY = 10;
    const clothPath = () => { c.beginPath(); if (round) c.arc(cx, cy, cw / 2, 0, TAU); else c.rect(cx - cw / 2, cy - ch / 2, cw, ch); };
    c.fillStyle = '#000'; clothPath(); c.fill(); c.restore();
    c.save(); clothPath(); c.clip(); c.translate(cx - cw / 2, cy - ch / 2); c.scale(.28, .28); c.fillStyle = pat(c, S.fabric); c.fillRect(0, 0, cw / .28, ch / .28); c.restore();
    const pts = []; if (round) for (let i = 0; i < 120; i++) { const a = i / 120 * TAU; pts.push([cx + Math.cos(a) * (cw / 2 - 3), cy + Math.sin(a) * (cw / 2 - 3)]); } else for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pts.push([cx + a * (cw / 2 - 3), cy + b * (ch / 2 - 3)]);
    drawRepulgo(c, pts, REP[S.repulgo].color, 5, true);
    c.save(); c.strokeStyle = 'rgba(58,44,36,.75)'; c.lineWidth = 1.6; c.setLineDash([6, 5]); c.beginPath(); if (round) c.arc(cx, cy, tw / 2, 0, TAU); else c.rect(cx - tw / 2, cy - th / 2, tw, th); c.stroke(); c.restore();
    c.fillStyle = 'rgba(251,247,241,.92)'; const lab = round ? `Mesa ⌀ ${L} cm` : `Mesa ${L} × ${A} cm`; c.font = '500 13px Jost, system-ui, sans-serif'; const tw2 = c.measureText(lab).width + 20; c.beginPath(); c.roundRect ? c.roundRect(cx - tw2 / 2, cy - 14, tw2, 28, 14) : c.rect(cx - tw2 / 2, cy - 14, tw2, 28); c.fill();
    c.fillStyle = '#3A2C24'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lab, cx, cy + 1);
    // cotas
    c.strokeStyle = '#7F6435'; c.fillStyle = '#7F6435'; c.lineWidth = 1.3; c.font = '500 13px Jost, system-ui, sans-serif';
    const y0 = cy - (round ? cw : ch) / 2 - 22; c.beginPath(); c.moveTo(cx - cw / 2, y0); c.lineTo(cx + cw / 2, y0); c.moveTo(cx - cw / 2, y0 - 6); c.lineTo(cx - cw / 2, y0 + 6); c.moveTo(cx + cw / 2, y0 - 6); c.lineTo(cx + cw / 2, y0 + 6); c.stroke();
    c.fillStyle = '#EEE7DA'; c.fillRect(cx - 36, y0 - 9, 72, 18); c.fillStyle = '#7F6435'; c.fillText(`${CL} cm`, cx, y0);
    if (!round) { const x0 = cx + cw / 2 + 24; c.beginPath(); c.moveTo(x0, cy - ch / 2); c.lineTo(x0, cy + ch / 2); c.moveTo(x0 - 6, cy - ch / 2); c.lineTo(x0 + 6, cy - ch / 2); c.moveTo(x0 - 6, cy + ch / 2); c.lineTo(x0 + 6, cy + ch / 2); c.stroke(); c.save(); c.translate(x0, cy); c.rotate(-Math.PI / 2); c.fillStyle = '#EDE3D5'; c.fillRect(-36, -9, 72, 18); c.fillStyle = '#7F6435'; c.fillText(`${CA} cm`, 0, 0); c.restore(); }
  }
  function nums() {
    const round = S.forma === 'round', L = round ? S.diam : S.largo, A = round ? S.diam : (S.forma === 'cuad' ? S.largo : S.ancho), cd = S.caida;
    $('#rMedida').textContent = round ? `⌀ ${L + 2 * cd} cm` : `${L + 2 * cd} × ${A + 2 * cd} cm`;
    let com; if (round) com = Math.max(2, Math.floor(Math.PI * L / 60)); else if (S.forma === 'cuad') com = Math.max(4, 4 * Math.max(1, Math.floor(L / 60))); else com = 2 * Math.max(1, Math.floor(L / 60)) + (A >= 80 ? 2 : 0);
    $('#rCom').textContent = com; $('#rServ').textContent = com; $('#rInd').textContent = com;
    $('#vLargo').textContent = S.largo; $('#vAncho').textContent = S.ancho; $('#vDiam').textContent = S.diam;
    $('#cAncho').hidden = S.forma !== 'rect'; $('#cDiam').hidden = !round; $('#cLargo').hidden = round;
    $('#cLargo label').firstChild.textContent = S.forma === 'cuad' ? 'Lado ' : 'Largo ';
    for (const [id, key] of [['mLargo', 'largo'], ['mAncho', 'ancho'], ['mDiam', 'diam']]) { const el = $('#' + id); if (Number(el.value) !== S[key]) el.value = S[key]; el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); }
  }
  const sl = [['mLargo', 'largo'], ['mAncho', 'ancho'], ['mDiam', 'diam']];
  for (const [id, key] of sl) { const el = $('#' + id); el.value = S[key]; el.addEventListener('input', () => set({ [key]: Number(el.value) }, 'medida')); }
  segmented($('#mForma'), 'forma', [['rect', 'Rectangular'], ['cuad', 'Cuadrada'], ['round', 'Redonda']]);
  segmented($('#mCaida'), 'caida', [[20, 'Corta · 20'], [25, 'Clásica · 25'], [35, 'Elegante · 35'], [72, 'Al suelo']]);
  on(p => { if (['forma', 'largo', 'ancho', 'diam', 'caida', 'fabric', 'repulgo'].some(k => k in p)) { nums(); draw(); } });
  new ResizeObserver(draw).observe(canvas);
  nums();
  return { draw };
})();

/* ---------- TALLER: el repulgo se cose solo ---------- */
const taller = $('#tallerCanvas') && (() => {
  const canvas = $('#tallerCanvas'); let grosor = 'fino', col = 'ocre', p = 0, anim = 0, seen = false;
  function draw() {
    const r = canvas.getBoundingClientRect(); const W = r.width || 500, H = r.height || 500;
    if (canvas.width !== Math.round(W * DPR)) { canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR); }
    const c = canvas.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
    c.fillStyle = '#D9C6AE'; c.fillRect(0, 0, W, H);
    const r2 = rng(2); for (let i = 0; i < 90; i++) { c.strokeStyle = `rgba(90,60,35,${.03 + r2() * .05})`; c.lineWidth = 1 + r2() * 2.5; const y = r2() * H; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(W * .3, y + (r2() - .5) * 14, W * .7, y + (r2() - .5) * 14, W, y + (r2() - .5) * 8); c.stroke(); }
    // esquina de tela
    const x0 = -W * .1, y0 = -H * .1, x1 = W * .82, y1 = H * .78, rr = W * .06;
    const path = () => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1 - rr, y0); c.lineTo(x1 - rr, y0); c.lineTo(x1, y0); c.lineTo(x1, y1 - rr); c.quadraticCurveTo(x1, y1, x1 - rr, y1); c.lineTo(x0, y1); c.closePath(); };
    c.save(); c.shadowColor = 'rgba(50,28,14,.4)'; c.shadowBlur = 40; c.shadowOffsetX = 10; c.shadowOffsetY = 18; c.fillStyle = '#000'; path(); c.fill(); c.restore();
    c.save(); path(); c.clip(); c.scale(.85, .85); c.fillStyle = pat(c, 'crudo'); c.rotate(.0); c.fillRect(-200, -200, W / .85 + 400, H / .85 + 400); c.restore();
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(40,20,10,.12)'); c.fillStyle = g; path(); c.fill();
    // remate
    const w = grosor === 'grueso' ? W * .036 : W * .018, ins = w * .55;
    const pts = [[x0, y1 - ins]]; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 - i / 12 * Math.PI / 2; pts.push([x1 - rr + Math.cos(a) * (rr - ins), y1 - rr + Math.sin(a) * (rr - ins)]); } pts.push([x1 - ins, y0]);
    pts.splice(0, 1, [x0, y1 - ins], [x1 - rr, y1 - ins]);
    drawRepulgo(c, pts, REP[col].color, w, false, p);
    // aguja
    if (p > 0 && p < 1) {
      const L = polyLen(pts) * p; let acc = 0, q = pts[0];
      for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc + l >= L) { const t = (L - acc) / l; q = [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)]; break; } acc += l; }
      c.save(); c.translate(q[0], q[1]); c.rotate(-.6); c.strokeStyle = '#B9B9B9'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(46, -46); c.stroke(); c.strokeStyle = REP[col].color; c.lineWidth = 1.5; c.beginPath(); c.moveTo(46, -46); c.quadraticCurveTo(90, -60, 120, -20); c.stroke(); c.restore();
    }
    // etiqueta
    c.save(); c.translate(W * .52, H * .58); c.rotate(-.06);
    c.shadowColor = 'rgba(50,28,14,.35)'; c.shadowBlur = 10; c.shadowOffsetY = 4; c.fillStyle = '#F3EBDD'; c.fillRect(-W * .17, -H * .07, W * .34, H * .14); c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(58,44,36,.4)'; c.setLineDash([3, 3]); c.strokeRect(-W * .155, -H * .056, W * .31, H * .112); c.setLineDash([]);
    c.fillStyle = '#B08A48'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `400 ${Math.round(W * .062)}px 'Libre Caslon Text', 'Times New Roman', serif`; c.fillText('Caná', 0, -H * .012);
    c.font = `500 ${Math.max(7, Math.round(W * .015))}px Jost, system-ui, sans-serif`; c.fillText('EL ARTE DE COMPARTIR', 0, H * .035);
    c.restore();
  }
  function sew() { cancelAnimationFrame(anim); if (RM) { p = 1; draw(); return; } const s = performance.now(); const f = now => { p = clamp((now - s) / 2600, 0, 1); draw(); if (p < 1) anim = requestAnimationFrame(f); }; anim = requestAnimationFrame(f); }
  const g = $('#tGrosor');
  for (const [v, l] of [['fino', 'Repulgo fino'], ['grueso', 'Repulgo grueso']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = l; b.dataset.v = v; b.onclick = () => { grosor = v; upd(); sew(); }; g.appendChild(b); }
  const cs = $('#tColores');
  for (const f of REPULGOS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'dot'; b.style.background = f.color; b.title = f.nombre; b.setAttribute('aria-label', 'Repulgo ' + f.nombre); b.dataset.id = f.id; b.onclick = () => { col = f.id; upd(); sew(); }; cs.appendChild(b); }
  function upd() { $$('button', g).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === grosor))); $$('.dot', cs).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === col))); }
  upd();
  new IntersectionObserver(es => { if (es[0].isIntersecting && !seen) { seen = true; sew(); } }, { threshold: .35 }).observe(canvas);
  new ResizeObserver(draw).observe(canvas);
  return { draw };
})();

/* ---------- CAPÍTULO I: diseña tu mantel hablando ---------- */
/* motivos: fotos, dibujos, logos o iniciales que la clienta quiere en su mantel */
function prepImagen(src) {
  const max = 520, sc = Math.min(1, max / Math.max(src.width, src.height)), w = Math.max(1, Math.round(src.width * sc)), h = Math.max(1, Math.round(src.height * sc));
  const c = cv(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, 0, 0, w, h);
  const img = x.getImageData(0, 0, w, h), d = img.data;
  // ¿fondo claro? (logos y dibujos sobre papel) → se quita
  let s = 0, n = 0; const lum = i => .2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2];
  for (let X = 0; X < w; X++) { s += lum(X * 4) + lum(((h - 1) * w + X) * 4); n += 2; }
  for (let Y = 0; Y < h; Y++) { s += lum(Y * w * 4) + lum((Y * w + w - 1) * 4); n += 2; }
  const recorta = s / n > 222;
  if (recorta) for (let i = 0; i < d.length; i += 4) { const l = lum(i); if (l > 232) d[i + 3] = 0; else if (l > 205) d[i + 3] = Math.round(255 * (232 - l) / 27); }
  x.putImageData(img, 0, 0);
  return { est: c, bor: bordado(c), w, h, recorta };
}
function bordado(c) {
  const w = c.width, h = c.height, o = cv(w, h), x = o.getContext('2d', { willReadFrequently: true });
  x.drawImage(c, 0, 0); const img = x.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) d[i + k] = Math.round(d[i + k] / 51) * 51; // pocos colores, como hilos
  x.putImageData(img, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.lineWidth = Math.max(1, w / 260);
  for (let k = -h; k < w; k += Math.max(2.5, w / 150)) { x.strokeStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.moveTo(k, 0); x.lineTo(k + h * .6, h); x.stroke(); x.strokeStyle = 'rgba(0,0,0,.14)'; x.beginPath(); x.moveTo(k + 1.2, 0); x.lineTo(k + 1.2 + h * .6, h); x.stroke(); }
  return o;
}
function hiloIniciales() { return S.repulgo === 'crudo' ? '#7F6435' : shade(REP[S.repulgo].color, -.42); }
function prepIniciales(texto, color) {
  const c = cv(520, 300), x = c.getContext('2d');
  x.fillStyle = color; x.font = '400 230px "Libre Caslon Text", "Times New Roman", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(texto, 260, 160);
  return { est: c, bor: bordado(c), w: 520, h: 300, recorta: true };
}
function pinta(x, m, cx, cy, size, rot) {
  const M = m.M, src = m.tecnica === 'estampado' ? M.est : M.bor, k = size / Math.max(M.w, M.h), w = M.w * k, h = M.h * k;
  x.save(); x.translate(cx, cy); x.rotate(rot || 0);
  if (m.tecnica === 'estampado') { x.globalCompositeOperation = 'multiply'; x.globalAlpha = .94; x.drawImage(src, -w / 2, -h / 2, w, h); }
  else { x.shadowColor = 'rgba(30,15,5,.45)'; x.shadowBlur = Math.max(1, size / 90); x.shadowOffsetY = Math.max(.5, size / 160); x.drawImage(src, -w / 2, -h / 2, w, h); }
  x.restore();
}
/* dónde va el motivo, en metros sobre la tela (origen: centro de la mesa) */
function pintaMotivos(x, cx, cy, ppm, d, drop) {
  const m = S.motivo; if (!m || !m.M || m.lugar === 'servilletas') return;
  const L = d.round ? d.D : d.L, W = d.round ? d.D : d.W;
  if (m.lugar === 'centro') { pinta(x, m, cx, cy, Math.min(L, W) * .4 * ppm, 0); return; }
  if (m.lugar === 'esquinas') {
    const sz = .24 * ppm;
    if (d.round) { for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, r = (d.D / 2 - .17) * ppm; pinta(x, m, cx + Math.cos(a) * r, cy + Math.sin(a) * r, sz, 0); } }
    else for (const sx of [-1, 1]) for (const sy of [-1, 1]) pinta(x, m, cx + sx * (L / 2 - .15) * ppm, cy + sy * (W / 2 - .15) * ppm, sz, 0);
    return;
  }
  if (m.lugar === 'borde') {
    const sz = Math.min(.12, drop * .62) * ppm, off = drop * .5;
    if (d.round) { const R = (d.D / 2 + off) * ppm, n = Math.max(8, Math.round(Math.PI * d.D / .34)); for (let k = 0; k < n; k++) { const a = k / n * TAU; pinta(x, m, cx + Math.cos(a) * R, cy + Math.sin(a) * R, sz, a - Math.PI / 2); } return; }
    const fila = (len, f) => { const n = Math.max(2, Math.round(len / .38)); for (let k = 0; k < n; k++) f(-len / 2 + (k + .5) * len / n); };
    fila(L, t => { pinta(x, m, cx + t * ppm, cy + (W / 2 + off) * ppm, sz, 0); pinta(x, m, cx + t * ppm, cy - (W / 2 + off) * ppm, sz, Math.PI); });
    fila(W, t => { pinta(x, m, cx - (L / 2 + off) * ppm, cy + t * ppm, sz, Math.PI / 2); pinta(x, m, cx + (L / 2 + off) * ppm, cy + t * ppm, sz, -Math.PI / 2); });
  }
}
/* la tela entera del mantel 3D, con el motivo pintado donde toca */
function telaCompleta(d, drop) {
  const CL = d.round ? d.D + 2 * drop : d.L + 2 * drop, CW = d.round ? CL : d.W + 2 * drop;
  const ppm = Math.min(760, 2048 / Math.max(CL, CW)), W = Math.round(CL * ppm), H = Math.round(CW * ppm), c = cv(W, H), x = c.getContext('2d');
  const s = (TILE_CM / 100 * ppm) / TEX; x.save(); x.scale(s, s); x.fillStyle = x.createPattern(tex(S.fabric), 'repeat'); x.fillRect(0, 0, W / s + 2, H / s + 2); x.restore();
  // el lino de verdad no es liso: hilos algo más claros u oscuros, a lo largo y a lo ancho
  const r = rng(77); x.save(); x.lineCap = 'round';
  for (let i = 0, n = Math.round(W * H / 900); i < n; i++) {
    const hor = r() < .5, a = r() * (hor ? H : W), b0 = r() * (hor ? W : H), len = (.015 + r() * .07) * ppm;
    x.strokeStyle = r() < .55 ? `rgba(255,252,244,${.07 + r() * .09})` : `rgba(80,62,40,${.035 + r() * .05})`; x.lineWidth = .7 + r() * 1.1; x.beginPath();
    if (hor) { x.moveTo(b0, a); x.lineTo(b0 + len, a); } else { x.moveTo(a, b0); x.lineTo(a, b0 + len); } x.stroke();
  }
  x.restore();
  // dobladillo: una banda doble de 1,2 cm junto al borde, con su pespunte
  const b = .012 * ppm; x.save();
  const borde = (ins, ancho, col) => { x.lineWidth = ancho; x.strokeStyle = col; x.beginPath(); if (d.round) x.arc(W / 2, H / 2, W / 2 - ins, 0, TAU); else x.rect(ins, ins, W - 2 * ins, H - 2 * ins); x.stroke(); };
  borde(b / 2, b, 'rgba(70,52,30,.05)');
  borde(b, 1.1, 'rgba(70,52,30,.16)');
  borde(b + 1.2, .8, 'rgba(255,252,244,.35)');
  x.restore();
  pintaMotivos(x, W / 2, H / 2, ppm, d, drop);
  // bordado habitual: solo «Caná», discreto, en la caída delantera
  if (drop >= .18) {
    const fs = Math.round(.058 * ppm), y = H - drop * ppm * .52;
    x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `400 ${fs}px 'Libre Caslon Text', 'Times New Roman', serif`;
    x.fillStyle = 'rgba(90,70,30,.28)'; x.fillText('Caná', W / 2 + fs * .03, y + fs * .04);
    x.fillStyle = '#BE9A58'; x.fillText('Caná', W / 2, y); x.restore();
  }
  return c;
}

/* ficha y dibujo de «Tu diseño» */
const PIEZAS = { mantel: 'Mantel', servilletas: 'Servilletas', individuales: 'Individuales', conjunto: 'Mantel y servilletas' };
const LUGARES = { centro: 'en el centro', esquinas: 'en las esquinas', borde: 'por el borde', servilletas: 'en las servilletas' };
function medidaMantel() { const r = S.forma === 'round', L = r ? S.diam : S.largo, A = r ? S.diam : (S.forma === 'cuad' ? S.largo : S.ancho), c = S.caida; return r ? `⌀ ${L + 2 * c} cm` : `${L + 2 * c} × ${A + 2 * c} cm`; }
function textoMotivo() { const m = S.motivo; if (!m || !m.M) return 'Sin personalizar'; const pl = m.tipo === 'iniciales'; const que = pl ? `Iniciales «${m.texto}»` : 'Tu imagen'; const tec = m.tecnica === 'estampado' ? (pl ? 'estampadas' : 'estampada') : (pl ? 'bordadas' : 'bordada'); return `${que} ${tec} ${LUGARES[m.lugar] || ''}`.trim(); }
function fichaDiseno() {
  const filas = [['Pieza', PIEZAS[S.pieza]]];
  if (S.pieza !== 'servilletas' && S.pieza !== 'individuales') filas.push(['Tela', FAB[S.fabric].nombre], ['Medida', medidaMantel()], ['Caída', S.caida + ' cm']);
  else filas.push(['Tela', S.pieza === 'servilletas' ? NAP[S.napkin].nombre : FAB[S.fabric].nombre], ['Cantidad', String(S.cantidad)]);
  filas.push(['Repulgo', REP[S.repulgo].nombre], ['Personalización', textoMotivo()]);
  if (S.pieza === 'conjunto') filas.push(['Servilletas', `${S.cantidad} en ${NAP[S.napkin].nombre.toLowerCase()}`]);
  if (S.ocasion) filas.push(['Para', S.ocasion]);
  return filas;
}
function drawDiseno() {
  const cnv = $('#disenoCanvas'); if (!cnv) return;
  const r = cnv.getBoundingClientRect(), W = r.width || 520, H = r.height || 420;
  cnv.width = Math.round(W * DPR); cnv.height = Math.round(H * DPR);
  const x = cnv.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#EFE5D6'); g.addColorStop(1, '#E4D6C3'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = 'rgba(58,44,36,.05)'; x.lineWidth = 1; for (let i = 0; i < W; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let i = 0; i < H; i += 22) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
  const conMantel = S.pieza === 'mantel' || S.pieza === 'conjunto';
  const servis = S.pieza === 'servilletas' ? 4 : S.pieza === 'conjunto' ? 2 : 0, indiv = S.pieza === 'individuales';
  const rc = REP[S.repulgo].color;
  const sombra = (f) => { const OFF = W + 800; x.save(); x.shadowColor = 'rgba(60,35,18,.32)'; x.shadowBlur = 22 * DPR; x.shadowOffsetX = OFF * DPR; x.shadowOffsetY = 10 * DPR; x.fillStyle = '#000'; x.translate(-OFF, 0); f(); x.fill(); x.restore(); };
  if (conMantel) {
    const d = S.forma === 'round' ? { round: true, D: S.diam / 100 } : { round: false, L: S.largo / 100, W: (S.forma === 'cuad' ? S.largo : S.ancho) / 100 }, drop = S.caida / 100;
    const CL = d.round ? d.D + 2 * drop : d.L + 2 * drop, CW = d.round ? CL : d.W + 2 * drop;
    const areaW = servis ? W * .66 : W * .9, ppm = Math.min((areaW - 30) / CL, (H - 70) / CW), cx = (servis ? W * .36 : W / 2), cy = H / 2 + 8;
    const w = CL * ppm, h = CW * ppm;
    const forma = () => { x.beginPath(); if (d.round) x.arc(cx, cy, w / 2, 0, TAU); else x.rect(cx - w / 2, cy - h / 2, w, h); };
    sombra(forma);
    x.save(); forma(); x.clip();
    const s = (TILE_CM / 100 * ppm) / TEX; x.save(); x.translate(cx - w / 2, cy - h / 2); x.scale(s, s); x.fillStyle = pat(x, S.fabric); x.fillRect(0, 0, w / s + 2, h / s + 2); x.restore();
    pintaMotivos(x, cx, cy, ppm, d, drop);
    x.restore();
    const pts = []; if (d.round) for (let i = 0; i < 120; i++) { const a = i / 120 * TAU; pts.push([cx + Math.cos(a) * (w / 2 - 2), cy + Math.sin(a) * (w / 2 - 2)]); } else for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pts.push([cx + a * (w / 2 - 2), cy + b * (h / 2 - 2)]);
    drawRepulgo(x, pts, rc, 4, true);
    x.save(); x.strokeStyle = 'rgba(58,44,36,.45)'; x.setLineDash([5, 5]); x.lineWidth = 1.2; x.beginPath(); if (d.round) x.arc(cx, cy, d.D / 2 * ppm, 0, TAU); else x.rect(cx - d.L / 2 * ppm, cy - d.W / 2 * ppm, d.L * ppm, d.W * ppm); x.stroke(); x.restore();
    x.fillStyle = '#7F6435'; x.font = '500 12px Jost, system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(medidaMantel(), cx, cy - h / 2 - 12);
  }
  const servilleta = (sx, sy, sz, rot, conMotivo) => {
    x.save(); x.translate(sx, sy); x.rotate(rot);
    const f = () => { x.beginPath(); x.rect(-sz / 2, -sz / 2, sz, sz); };
    sombra(() => { x.beginPath(); x.rect(sx - sz / 2, sy - sz / 2, sz, sz); });
    x.fillStyle = NAP[S.napkin].color; f(); x.fill();
    const gg = x.createLinearGradient(-sz / 2, 0, sz / 2, 0); gg.addColorStop(0, 'rgba(255,255,255,.12)'); gg.addColorStop(.5, 'rgba(0,0,0,0)'); gg.addColorStop(.52, 'rgba(0,0,0,.08)'); gg.addColorStop(1, 'rgba(0,0,0,.02)'); x.fillStyle = gg; f(); x.fill();
    drawRepulgo(x, [[-sz / 2 + 2, -sz / 2 + 2], [sz / 2 - 2, -sz / 2 + 2], [sz / 2 - 2, sz / 2 - 2], [-sz / 2 + 2, sz / 2 - 2]], rc, 3, true);
    if (conMotivo && S.motivo && S.motivo.M) pinta(x, S.motivo, sz * .26, sz * .26, sz * .3, 0);
    x.restore();
  };
  const enServ = S.motivo && S.motivo.M && (S.motivo.lugar === 'servilletas' || !conMantel);
  if (servis === 2) { const sz = Math.min(W * .22, H * .3); servilleta(W * .83, H * .34, sz, -.08, enServ); servilleta(W * .83, H * .68, sz, .06, enServ); }
  if (servis === 4) { const sz = Math.min(W * .3, H * .36); [[.3, .3], [.7, .3], [.3, .72], [.7, .72]].forEach(([a, b], i) => servilleta(W * a, H * b, sz, (i % 2 ? .05 : -.05), enServ)); }
  if (indiv) {
    const iw = W * .38, ih = iw * 33 / 45;
    [[.28, .5, -.05], [.72, .5, .05]].forEach(([a, b, rt]) => {
      x.save(); x.translate(W * a, H * b); x.rotate(rt);
      sombra(() => { x.beginPath(); x.rect(W * a - iw / 2, H * b - ih / 2, iw, ih); });
      x.save(); x.beginPath(); x.rect(-iw / 2, -ih / 2, iw, ih); x.clip(); const s = .3; x.scale(s, s); x.fillStyle = pat(x, S.fabric); x.fillRect(-iw / s, -ih / s, iw * 2 / s, ih * 2 / s); x.restore();
      drawRepulgo(x, [[-iw / 2 + 2, -ih / 2 + 2], [iw / 2 - 2, -ih / 2 + 2], [iw / 2 - 2, ih / 2 - 2], [-iw / 2 + 2, ih / 2 - 2]], rc, 3.5, true);
      if (S.motivo && S.motivo.M) pinta(x, S.motivo, iw * .32, ih * .26, ih * .32, 0);
      x.restore();
    });
  }
  const dl = $('#ficha'); if (dl) dl.innerHTML = fichaDiseno().map(([a, b]) => `<dt>${a}</dt><dd>${b.replace(/</g, '&lt;')}</dd>`).join('');
}

/* ideas de uso y combinaciones */
const COMBINA = {
  crudo: ['Servilletas terracota o salvia', 'Vajilla blanca o de barro', 'Ramas de olivo y lavanda'],
  terracota: ['Servilletas crudo o salvia', 'Vajilla blanca', 'Ramas secas y naranjas'],
  mediterranea: ['Servilletas azul pastel o crudo', 'Vajilla blanca y cristal', 'Limones y flores blancas'],
  oliva: ['Servilletas crudo', 'Vajilla de barro', 'Ramas de olivo'],
  brisa: ['Servilletas crudo o azul', 'Vajilla blanca con detalles azules', 'Flores blancas'],
  vichy: ['Servilletas crudo o terracota', 'Vajilla blanca sencilla', 'Cestas de mimbre y fruta'],
  jardin: ['Servilletas salvia o terracota', 'Vajilla blanca', 'Flores del campo'],
  florecillas: ['Servilletas rosa empolvado o crudo', 'Vajilla en tonos pastel', 'Flores pequeñas en jarritas'],
  mostaza: ['Servilletas crudo o salvia', 'Vajilla blanca', 'Girasoles y limones'],
  salvia: ['Servilletas crudo o terracota', 'Vajilla de barro', 'Eucalipto'],
  rosa: ['Servilletas crudo o terracota', 'Vajilla blanca', 'Peonías y rosas'],
};
const NAP_SUG = { crudo: ['salvia', 'azul'], arena: ['crudo', 'salvia'], salvia: ['crudo', 'mostaza'], azul: ['crudo', 'mostaza'], mostaza: ['crudo', 'salvia'], terracota: ['crudo', 'salvia'], mediterranea: ['azul', 'crudo'], brisa: ['crudo', 'azul'], oliva: ['crudo', 'salvia'], vichy: ['crudo', 'salvia'], olivo: ['salvia', 'crudo'], florecillas: ['crudo', 'mostaza'], jardin: ['salvia', 'terracota'] };
const USOS_BASE = [
  { id: 'diario', titulo: 'Para cada día', idea: 'Desayunos y comidas de diario, con vajilla sencilla y pan recién hecho.' },
  { id: 'cena', titulo: 'Una cena especial', idea: 'Velas, cristal y servilletas a juego: la mesa ya es el plan.' },
  { id: 'jardin', titulo: 'En el jardín', idea: 'En la terraza o bajo un árbol, con limones, flores del campo y jarras de agua.' },
  { id: 'regalo', titulo: 'Para regalar', idea: 'En su caja Caná con cinta coordinada, listo para dar.' },
];
function drawUso(cnv, id) {
  const r = cnv.getBoundingClientRect(), W = r.width || 260, H = r.height || 200;
  cnv.width = Math.round(W * DPR); cnv.height = Math.round(H * DPR);
  const x = cnv.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0);
  const s = .3; x.save(); x.rotate(-.05); x.scale(s, s); x.fillStyle = pat(x, S.fabric); x.fillRect(-60, -60, (W + 120) / s, (H + 120) / s); x.restore();
  if (S.motivo && S.motivo.M && S.motivo.lugar !== 'servilletas') pinta(x, S.motivo, W * .5, H * .5, Math.min(W, H) * .32, 0);
  const plato = (px, py, rr) => { x.save(); x.shadowColor = 'rgba(60,35,18,.3)'; x.shadowBlur = 10; x.shadowOffsetY = 4; const g = x.createRadialGradient(px - rr * .3, py - rr * .3, 2, px, py, rr); g.addColorStop(0, '#FBF7F0'); g.addColorStop(1, '#E2D6C4'); x.fillStyle = g; x.beginPath(); x.arc(px, py, rr, 0, TAU); x.fill(); x.restore(); x.fillStyle = 'rgba(230,220,205,.9)'; x.beginPath(); x.arc(px, py, rr * .68, 0, TAU); x.fill(); };
  const serv = (px, py, sz, rt) => { x.save(); x.translate(px, py); x.rotate(rt); x.shadowColor = 'rgba(60,35,18,.25)'; x.shadowBlur = 6; x.fillStyle = NAP[S.napkin].color; x.fillRect(-sz / 3, -sz / 2, sz * .66, sz); x.restore(); };
  const vela = (px, py) => { x.fillStyle = '#F4EBDD'; x.beginPath(); x.arc(px, py, 7, 0, TAU); x.fill(); const g = x.createRadialGradient(px, py, 1, px, py, 26); g.addColorStop(0, 'rgba(255,214,140,.9)'); g.addColorStop(1, 'rgba(255,170,90,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, 26, 0, TAU); x.fill(); };
  const limon = (px, py) => { x.save(); x.shadowColor = 'rgba(60,35,18,.3)'; x.shadowBlur = 5; x.shadowOffsetY = 2; x.fillStyle = '#EBC640'; x.beginPath(); x.ellipse(px, py, 11, 8.5, .4, 0, TAU); x.fill(); x.restore(); leafShape(x, px - 9, py - 3, 14, 4, -2.6, '#5E7140'); };
  if (id === 'diario') { plato(W * .26, H * .56, H * .19); plato(W * .74, H * .44, H * .19); serv(W * .26 + H * .27, H * .56, H * .28, .1); serv(W * .74 - H * .27, H * .44, H * .28, -.1); }
  if (id === 'cena') { plato(W * .5, H * .55, H * .26); serv(W * .5, H * .55, H * .28, .5); vela(W * .2, H * .3); vela(W * .82, H * .28); vela(W * .78, H * .78); const g = x.createRadialGradient(W / 2, H / 2, H * .2, W / 2, H / 2, W * .7); g.addColorStop(0, 'rgba(40,20,10,0)'); g.addColorStop(1, 'rgba(40,20,10,.45)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  if (id === 'jardin') { limon(W * .3, H * .4); limon(W * .38, H * .52); limon(W * .7, H * .62); x.save(); x.globalCompositeOperation = 'multiply'; const rr = rng(3); x.fillStyle = 'rgba(40,55,25,.22)'; for (let i = 0; i < 14; i++) { x.save(); x.translate(W * rr(), H * rr() * .5); x.rotate(rr() * TAU); x.beginPath(); x.ellipse(0, 0, 26, 8, 0, 0, TAU); x.fill(); x.restore(); } x.restore(); }
  if (id === 'regalo') { x.fillStyle = 'rgba(239,229,214,.9)'; x.fillRect(0, 0, W, H); x.save(); x.shadowColor = 'rgba(60,35,18,.35)'; x.shadowBlur = 16; x.shadowOffsetY = 8; x.fillStyle = '#F3EADB'; x.fillRect(W * .18, H * .18, W * .64, H * .64); x.restore(); x.save(); x.beginPath(); x.rect(W * .22, H * .22, W * .56, H * .56); x.clip(); x.scale(.3, .3); x.fillStyle = pat(x, S.fabric); x.fillRect(0, 0, W / .3, H / .3); x.restore(); x.fillStyle = '#8A9A78'; x.fillRect(W * .18, H * .46, W * .64, 10); x.fillRect(W * .56, H * .18, 10, H * .64); x.fillStyle = '#F4ECDF'; x.fillRect(W * .62, H * .62, 46, 22); x.fillStyle = '#3F4A2E'; x.font = '13px "Libre Caslon Text", "Times New Roman", serif'; x.textAlign = 'center'; x.fillText('Caná', W * .62 + 23, H * .62 + 15); }
}
function mostrarUsos(usos, combina) {
  const box = $('#aplic'); box.hidden = false;
  const lista = (usos && usos.length ? usos : USOS_BASE).slice(0, 4).map((u, i) => ({ id: USOS_BASE[i % 4].id, titulo: String(u.titulo || USOS_BASE[i % 4].titulo).slice(0, 40), idea: String(u.idea || USOS_BASE[i % 4].idea).slice(0, 160) }));
  $('#aplicGrid').innerHTML = lista.map(u => `<figure class="uso"><canvas data-uso="${u.id}" aria-hidden="true"></canvas><figcaption><b></b><span></span></figcaption></figure>`).join('');
  $$('#aplicGrid figure').forEach((f, i) => { $('b', f).textContent = lista[i].titulo; $('span', f).textContent = lista[i].idea; });
  const comb = (combina && combina.length ? combina : COMBINA[S.fabric] || []).slice(0, 5).map(t => String(t).slice(0, 70));
  $('#combina').innerHTML = '<b>Combina con</b>' + comb.map(() => '<span class="tag"></span>').join('');
  $$('#combina .tag').forEach((t, i) => { t.textContent = comb[i]; });
  requestAnimationFrame(() => $$('#aplicGrid canvas').forEach(c => drawUso(c, c.dataset.uso)));
}

/* el chat */
const chat = $('#chatLog') && (() => {
  const log = $('#chatLog'), chipsBox = $('#chatChips'), form = $('#chatForm'), txt = $('#chatTxt'), foto = $('#chatFoto');
  let modo = 'guiado', espera = null, ocupado = false, ia = null, turnos = [], fotoPend = null, empezado = false;
  const baja = () => { log.scrollTop = log.scrollHeight; };
  function burbuja(rol) { const el = document.createElement('div'); el.className = 'msg ' + rol; log.appendChild(el); baja(); return el; }
  function escribiendo() { const el = burbuja('ella'); el.innerHTML = '<span class="puntos"><i></i><i></i><i></i></span>'; return el; }
  function di(texto) {
    return new Promise(res => {
      const el = escribiendo();
      setTimeout(() => { el.textContent = ''; if (RM) { el.textContent = texto; baja(); res(el); return; } let i = 0; const t = setInterval(() => { i += 3; el.textContent = texto.slice(0, i); baja(); if (i >= texto.length) { clearInterval(t); res(el); } }, 14); }, RM ? 0 : 450);
    });
  }
  function tuMensaje(texto, img) {
    const el = burbuja('tu');
    if (img) { const c = cv(img.width, img.height), k = 160 / Math.max(img.width, img.height); c.width = Math.round(img.width * k * DPR); c.height = Math.round(img.height * k * DPR); c.style.width = Math.round(img.width * k) + 'px'; c.style.height = Math.round(img.height * k) + 'px'; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); el.appendChild(c); }
    if (texto) { const p = document.createElement('p'); p.textContent = texto; el.appendChild(p); }
    baja();
  }
  function chips(lista) {
    chipsBox.innerHTML = '';
    for (const it of lista) {
      const o = typeof it === 'string' ? { label: it, value: it } : it;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chipc';
      if (o.fab) b.appendChild(swatch(o.fab, 40)); if (o.color) { const d = document.createElement('i'); d.style.background = o.color; b.appendChild(d); }
      b.append(o.label); b.onclick = () => entrada({ texto: o.label, valor: o.value, chip: true }); chipsBox.appendChild(b);
    }
  }
  function entrada(e) {
    if (ocupado) return;
    stopAuto();
    if (!e.chip || e.texto) tuMensaje(e.texto, e.img);
    chipsBox.innerHTML = '';
    if (modo === 'ia') return turnoIA(e);
    if (espera) { const f = espera; espera = null; f(e); } else cola.push(e);
  }
  form.addEventListener('submit', ev => { ev.preventDefault(); const t = txt.value.trim(); if (!t) return; txt.value = ''; entrada({ texto: t }); });
  foto.addEventListener('change', async ev => {
    const f = ev.target.files[0]; ev.target.value = ''; if (!f) return;
    let src = null; try { src = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch (x) { try { src = await createImageBitmap(f); } catch (y) { src = null; } }
    if (!src) { di('No he podido abrir esa imagen. Prueba con una foto en JPG o PNG.'); return; }
    const c = cv(src.width, src.height); c.getContext('2d').drawImage(src, 0, 0);
    fotoPend = { canvas: c, M: prepImagen(c) };
    entrada({ texto: '', img: c, foto: fotoPend });
  });
  const cola = [];
  const pedir = () => cola.length ? Promise.resolve(cola.shift()) : new Promise(res => { espera = res; });
  /* entender lo que escribe */
  const sinAcentos = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function busca(t, mapa) { const s = sinAcentos(t); for (const [k, ws] of Object.entries(mapa)) if (ws.some(w => s.includes(w))) return k; return null; }
  const P_PIEZA = { conjunto: ['conjunto', 'los dos', 'ambos', 'y servilletas', 'todo'], servilletas: ['servillet'], individuales: ['individual', 'mantelito'], mantel: ['mantel'] };
  const P_OCASION = { 'Cada día': ['diario', 'cada dia', 'dia a dia', 'casa', 'normal'], 'Celebraciones': ['celebra', 'navidad', 'cumple', 'boda', 'cena', 'fiesta', 'especial'], 'Jardín y terraza': ['jardin', 'terraza', 'campo', 'exterior', 'fuera', 'picnic'], 'Para regalar': ['regal'] };
  const P_FORMA = { round: ['redond', 'circul'], cuad: ['cuadrad'], rect: ['rectang', 'alarg', 'larga'] };
  const P_LUGAR = { centro: ['centro', 'medio'], esquinas: ['esquina'], borde: ['borde', 'alrededor', 'filo', 'caida'], servilletas: ['servillet'] };
  const P_TEC = { bordado: ['bord', 'hilo'], estampado: ['estamp', 'impres', 'print'] };
  const colorDe = t => busca(t, { ocre: ['ocre', 'dorado', 'oro', 'mostaza'], terracota: ['terracota', 'teja', 'rosa', 'coral'], salvia: ['salvia', 'verde', 'oliva'], azul: ['azul', 'celeste'], mostaza: ['mantequilla', 'amarill', 'vainilla'], crudo: ['crudo', 'blanco', 'beige', 'natural', 'marfil'] });
  const telaDe = t => { const s = sinAcentos(t); const f = FABRICS.find(f => s.includes(sinAcentos(f.nombre)) || s.includes(f.id)); if (f) return f.id; return busca(t, { vichy: ['cuadro', 'vichy'], brisa: ['key biscayne', 'playa', 'mar'], mediterranea: ['raya'], olivo: ['olivo', 'oliva', 'rama', 'botanic'], jardin: ['flor', 'estampad'], arena: ['natural', 'arena', 'lino crudo'], crudo: ['marfil', 'crudo', 'lino', 'liso', 'blanco'], terracota: ['terracota', 'rosa'], mostaza: ['amarill', 'mantequilla', 'mostaza'], salvia: ['verde', 'salvia'], azul: ['azul'] }); };
  const medidas = t => { const m = sinAcentos(t).replace(',', '.').match(/(\d+(?:\.\d+)?)\s*(m|cm)?\s*(?:x|por|\*)\s*(\d+(?:\.\d+)?)\s*(m|cm)?/); if (m) { let a = +m[1], b = +m[3]; if (a < 10) a *= 100; if (b < 10) b *= 100; return [Math.round(a), Math.round(b)]; } const u = sinAcentos(t).replace(',', '.').match(/(\d+(?:\.\d+)?)\s*(m|cm|metros?)?/); if (u) { let a = +u[1]; if (a < 10) a *= 100; return [Math.round(a)]; } return null; };
  async function elige(pregunta, opciones, parse, ayuda) {
    if (pregunta) await di(pregunta);
    for (; ;) {
      chips(opciones); const e = await pedir();
      if (e.foto) { const r = parse(e); if (r != null) return r; await di('¡Me la guardo para luego! Primero cuéntame esto.'); continue; }
      const r = parse(e); if (r != null) return r;
      await di(ayuda || 'No te he entendido del todo. Elige una de las opciones o dímelo con otras palabras.');
    }
  }
  const SUG_TELA = { 'Cada día': ['crudo', 'oliva', 'vichy'], 'Celebraciones': ['crudo', 'olivo', 'azul'], 'Jardín y terraza': ['vichy', 'mediterranea', 'florecillas'], 'Para regalar': ['crudo', 'brisa', 'salvia'] };
  async function guiado() {
    const pieza = await elige(null, [{ label: 'Un mantel', value: 'mantel' }, { label: 'Servilletas', value: 'servilletas' }, { label: 'Individuales', value: 'individuales' }, { label: 'Mantel y servilletas', value: 'conjunto' }], e => e.valor || busca(e.texto || '', P_PIEZA));
    set({ pieza }, 'chat');
    const ocasion = await elige('¡Qué ilusión! ¿Para qué lo quieres sobre todo?', ['Cada día', 'Celebraciones', 'Jardín y terraza', 'Para regalar'], e => e.valor || busca(e.texto || '', P_OCASION));
    set({ ocasion }, 'chat');
    if (pieza === 'mantel' || pieza === 'conjunto') {
      const forma = await elige('Hablemos de tu mesa. ¿Qué forma tiene?', [{ label: 'Rectangular', value: 'rect' }, { label: 'Redonda', value: 'round' }, { label: 'Cuadrada', value: 'cuad' }], e => e.valor || busca(e.texto || '', P_FORMA));
      set({ forma }, 'chat');
      const pide = forma === 'round' ? '¿Cuánto mide de diámetro? Escríbelo (por ejemplo, 120 cm) o dime para cuántas personas es.' : forma === 'cuad' ? '¿Cuánto mide de lado? Escríbelo (por ejemplo, 90 cm) o dime para cuántas personas es.' : '¿Cuánto mide? Escribe el largo por el ancho (por ejemplo, 200 x 100) o dime para cuántas personas es.';
      const TAM = { rect: { 4: { largo: 140, ancho: 80 }, 6: { largo: 180, ancho: 90 }, 8: { largo: 220, ancho: 100 } }, cuad: { 4: { largo: 90 }, 6: { largo: 120 }, 8: { largo: 150 } }, round: { 4: { diam: 100 }, 6: { diam: 130 }, 8: { diam: 160 } } };
      const med = await elige(pide, ['Para 4', 'Para 6', 'Para 8'], e => {
        const t = e.texto || ''; const p = sinAcentos(t).match(/para\s*(\d+)/) || (/^\s*(4|6|8)\s*(personas)?\s*$/.test(t) ? [0, t.trim()[0]] : null);
        if (p && TAM[forma][p[1]]) return TAM[forma][p[1]];
        const m = medidas(t); if (!m) return null;
        if (forma === 'round') return { diam: clamp(m[0], 60, 180) };
        if (forma === 'cuad') return { largo: clamp(m[0], 70, 180) };
        return m.length > 1 ? { largo: clamp(Math.max(...m), 70, 320), ancho: clamp(Math.min(...m), 60, 140) } : null;
      }, 'Escríbeme las medidas con números, por ejemplo «200 x 100», o elige para cuántas personas.');
      set(med, 'chat');
      const caida = await elige(`Perfecto: tu mantel medirá ${medidaMantel()} con una caída clásica. ¿Cuánto quieres que caiga por los lados?`, [{ label: 'Corta · 20 cm', value: 20 }, { label: 'Clásica · 25 cm', value: 25 }, { label: 'Elegante · 35 cm', value: 35 }, { label: 'Hasta el suelo', value: 72 }], e => e.valor != null ? e.valor : (() => { const s = sinAcentos(e.texto || ''); if (s.includes('suelo')) return 72; if (s.includes('elegante')) return 35; if (s.includes('corta')) return 20; if (s.includes('clasic')) return 25; const m = medidas(s); return m ? clamp(m[0], 10, 80) : null; })());
      set({ caida }, 'chat');
    } else {
      const n = await elige('¿Cuántas necesitas?', ['4', '6', '8', '12'], e => { const m = (e.texto || '').match(/\d+/); return m ? clamp(+m[0], 1, 48) : null; });
      set({ cantidad: n }, 'chat');
    }
    const sug = SUG_TELA[ocasion] || ['crudo', 'mediterranea', 'jardin'];
    const tela = await elige(`Para ${ocasion.toLowerCase()} te propongo estas tres telas. Toca una y la verás en tu diseño.`, sug.map(id => ({ label: FAB[id].nombre, value: id, fab: id })).concat([{ label: 'Ver todas', value: '_todas' }]), e => {
      if (e.valor === '_todas') return '_todas'; return e.valor || telaDe(e.texto || '');
    });
    let telaId = tela;
    if (tela === '_todas') telaId = await elige('Estas son todas las telas de Caná:', FABRICS.map(f => ({ label: f.nombre, value: f.id, fab: f.id })), e => e.valor || telaDe(e.texto || ''));
    set({ fabric: telaId, repulgo: FAB[telaId].rep }, 'chat');
    const col = COLS.find(c => c.id === FAB[telaId].col);
    const rep = await elige(`${FAB[telaId].nombre}, de la colección ${col.nombre}: ${col.desc.charAt(0).toLowerCase() + col.desc.slice(1)} ¿De qué color quieres el repulgo, el remate del borde? Te recomiendo ${REP[FAB[telaId].rep].nombre.toLowerCase()}.`, REPULGOS.map(r => ({ label: r.nombre, value: r.id, color: r.color })), e => e.valor || colorDe(e.texto || ''));
    set({ repulgo: rep }, 'chat');
    const pers = await elige('¿Quieres que lleve algo tuyo? Puedo añadir una foto, un dibujo o un logo, o tus iniciales.', [{ label: 'Subir una foto o dibujo', value: 'foto' }, { label: 'Mis iniciales', value: 'iniciales' }, { label: 'Sin personalizar', value: 'no' }], e => e.foto ? 'foto' : (e.valor || busca(e.texto || '', { foto: ['foto', 'dibujo', 'logo', 'imagen'], iniciales: ['inicial', 'letra', 'nombre'], no: ['no', 'sin', 'nada'] })));
    if (pers === 'foto') {
      let f = fotoPend;
      if (!f) { await di('Tócame el clip, abajo a la izquierda, y elige la foto o el dibujo. Si es un logo o un dibujo sobre fondo blanco, quito el fondo yo.'); chips([]); for (; ;) { const e = await pedir(); if (e.foto) { f = e.foto; break; } await di('Cuando quieras, súbela con el clip.'); } }
      fotoPend = null;
      await di(f.M.recorta ? '¡Qué bonito! Le he quitado el fondo para que quede limpio sobre la tela.' : '¡Qué bonita! La pondré tal cual sobre la tela.');
      const lugar = await elige('¿Dónde la ponemos?', (pieza === 'servilletas' || pieza === 'individuales') ? [{ label: 'En una esquina', value: 'servilletas' }] : [{ label: 'En el centro', value: 'centro' }, { label: 'En las esquinas', value: 'esquinas' }, { label: 'Por el borde', value: 'borde' }].concat(pieza === 'conjunto' ? [{ label: 'En las servilletas', value: 'servilletas' }] : []), e => e.valor || busca(e.texto || '', P_LUGAR));
      const tecnica = await elige('¿Bordada o estampada? Bordada queda en relieve, con hilo; estampada se ve como un dibujo impreso en la tela.', [{ label: 'Bordada', value: 'bordado' }, { label: 'Estampada', value: 'estampado' }], e => e.valor || busca(e.texto || '', P_TEC));
      set({ motivo: { tipo: 'foto', M: f.M, lugar, tecnica } }, 'chat');
    } else if (pers === 'iniciales') {
      const ini = await elige('Escríbeme las iniciales (hasta tres letras).', [], e => { const t = (e.texto || '').replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ&]/g, '').slice(0, 3).toUpperCase(); return t || null; });
      const lugar = await elige(`«${ini}», precioso. ¿Dónde las bordamos?`, (pieza === 'servilletas' || pieza === 'individuales') ? [{ label: 'En una esquina', value: 'servilletas' }] : [{ label: 'En el centro', value: 'centro' }, { label: 'En las esquinas', value: 'esquinas' }, { label: 'Por el borde', value: 'borde' }].concat(pieza === 'conjunto' ? [{ label: 'En las servilletas', value: 'servilletas' }] : []), e => e.valor || busca(e.texto || '', P_LUGAR));
      set({ motivo: { tipo: 'iniciales', texto: ini, M: prepIniciales(ini, hiloIniciales()), lugar, tecnica: 'bordado' } }, 'chat');
    } else set({ motivo: null }, 'chat');
    if (pieza === 'mantel' || pieza === 'conjunto') {
      const sug2 = NAP_SUG[telaId] || ['crudo', 'salvia'];
      const nap = await elige(pieza === 'conjunto' ? '¿De qué color hacemos las servilletas?' : '¿Le añadimos servilletas a juego? Con esta tela quedan muy bien así:', sug2.map(id => ({ label: NAP[id].nombre, value: id, color: NAP[id].color })).concat(pieza === 'conjunto' ? [] : [{ label: 'No, gracias', value: 'no' }]), e => e.valor || (() => { const s = sinAcentos(e.texto || ''); if (/^no\b/.test(s)) return 'no'; const c = colorDe(s); return c && NAP[c] ? c : (c === 'granate' ? 'terracota' : null); })());
      if (nap !== 'no') { set({ napkin: nap, pieza: pieza === 'mantel' ? 'conjunto' : pieza }, 'chat'); }
    } else if (pieza === 'servilletas') {
      const nap = await elige('¿De qué color las quieres?', SERVILLETAS.map(n => ({ label: n.nombre, value: n.id, color: n.color })), e => e.valor || (() => { const c = colorDe(e.texto || ''); return c && NAP[c] ? c : null; })());
      set({ napkin: nap }, 'chat');
    }
    await di('¡Listo! Aquí tienes tu diseño, cómo puedes usarlo y con qué combina. Puedes verlo también en la mesa 3D de arriba.');
    mostrarUsos(null, null);
    chips([{ label: 'Verlo en la mesa 3D', value: '3d' }, { label: 'Me interesa este diseño', value: 'encargar' }, { label: 'Empezar otro diseño', value: 'otro' }]);
    for (; ;) { const e = await pedir(); if (e.valor === '3d') { $('#mesa').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); } else if (e.valor === 'encargar') $('#btnEncargarD').click(); else if (e.valor === 'otro') { set({ motivo: null }, 'chat'); $('#aplic').hidden = true; await di('¡Vamos con otro! ¿Qué quieres crear esta vez?'); return guiado(); } else await di('Si quieres cambiar algo, empieza otro diseño o toca las telas en la mesa 3D.'); chips([{ label: 'Verlo en la mesa 3D', value: '3d' }, { label: 'Me interesa este diseño', value: 'encargar' }, { label: 'Empezar otro diseño', value: 'otro' }]); }
  }

  /* con la IA de Claude (dentro del visor de Claude) */
  function estado() { return { pieza: S.pieza, ocasion: S.ocasion, forma: S.forma, largo: S.largo, ancho: S.ancho, diametro: S.diam, caida: S.caida, mantel_resultante: medidaMantel(), tela: S.fabric, repulgo: S.repulgo, servilletas: S.napkin, cantidad: S.cantidad, personalizacion: textoMotivo() }; }
  function reglas() {
    return `Eres la estilista de mesas de Caná Atelier («El arte de compartir»), una marca de mantelería artesanal y personalizada: manteles, servilletas e individuales hechos a medida y rematados con repulgos finos, dobladillos estrechos o remallados de colores. Hablas con una clienta en la web para diseñar su pieza. Recomiendas tejidos, colores, estampados y combinaciones según sus gustos, su vajilla, la decoración, las medidas de su mesa, la celebración y la época del año, con un lenguaje cercano, elegante y natural. La web dibuja el diseño en directo a la derecha del chat, y también en una mesa 3D.

Cómo hablas: en español de España, tuteando, cálida y breve (máximo 60 palabras por mensaje), una sola pregunta cada vez y con ejemplos concretos. No prometas plazos, precios ni lavados, y recuerda que todavía no se vende online: Caná Atelier está preparando sus primeras piezas.

Lo que tienes que averiguar, más o menos en este orden: qué quiere (mantel, servilletas, individuales o mantel y servilletas), para qué ocasión, la forma y medidas de la mesa (o para cuántas personas), la caída, la tela, el color del repulgo, si quiere personalizarlo con una foto, un dibujo, un logo o sus iniciales (dónde y si bordado o estampado) y las servilletas a juego. En cuanto sepas algo, guárdalo con la herramienta configurar: así la clienta ve el cambio al momento. Cuando el diseño esté completo, llama a mostrar_resultado con 4 usos (titulo e idea) y 3 a 5 combinaciones (servilletas, vajilla, flores…) pensadas para su diseño, y despídete invitándola a verlo en la mesa 3D.

Telas (id: nombre, colección): ${FABRICS.map(f => `${f.id}: ${f.nombre}, ${COLS.find(c => c.id === f.col).nombre}`).join('; ')}.
Repulgos: ${REPULGOS.map(r => r.id).join(', ')}. Servilletas (colores lisos): ${SERVILLETAS.map(n => n.id).join(', ')}.
Medidas de mesa: rectangular largo 70-320 cm y ancho 60-140; cuadrada lado 70-180; redonda diámetro 60-180. Caída habitual: 20 corta, 25 clásica, 35 elegante, 72 hasta el suelo. Para 4 personas una mesa suele medir 140 x 80, para 6 unos 180 x 90 y para 8 unos 220 x 100.

Si la clienta sube una imagen, la web ya la ha guardado: comenta lo que ves en ella en una frase y usa personalizar con tipo «foto» para colocarla. Las iniciales también se colocan con personalizar.

Termina SIEMPRE tu mensaje con una última línea que empiece por «Opciones:» y lleve de 2 a 4 respuestas cortas que la clienta pueda tocar, separadas por « | ». Ejemplo: Opciones: Rectangular | Redonda | Cuadrada`;
  }
  const herramientas = () => [
    { name: 'configurar', description: 'Guarda lo que ya sabes del diseño y lo dibuja en la web al momento. Pasa solo los campos que cambian. Devuelve el diseño completo tal como queda.', inputSchema: { type: 'object', properties: { pieza: { type: 'string', enum: ['mantel', 'servilletas', 'individuales', 'conjunto'] }, ocasion: { type: 'string' }, forma: { type: 'string', enum: ['rect', 'cuad', 'round'] }, largo: { type: 'number', description: 'cm' }, ancho: { type: 'number', description: 'cm' }, diametro: { type: 'number', description: 'cm' }, caida: { type: 'number', description: 'cm' }, tela: { type: 'string' }, repulgo: { type: 'string' }, servilletas: { type: 'string' }, cantidad: { type: 'number' } } }, execute: inp => { aplica(inp); return estado(); } },
    { name: 'personalizar', description: 'Coloca en el diseño la última imagen que subió la clienta (tipo foto) o sus iniciales (tipo iniciales, hasta 3 letras), o quita la personalización (tipo ninguno). Devuelve el diseño.', inputSchema: { type: 'object', properties: { tipo: { type: 'string', enum: ['foto', 'iniciales', 'ninguno'] }, texto: { type: 'string' }, lugar: { type: 'string', enum: ['centro', 'esquinas', 'borde', 'servilletas'] }, tecnica: { type: 'string', enum: ['bordado', 'estampado'] } }, required: ['tipo'] }, execute: inp => { personaliza(inp); return estado(); } },
    { name: 'mostrar_resultado', description: 'Cuando el diseño está completo: enseña bajo el chat 4 formas de usarlo y con qué combina. Devuelve «ok».', inputSchema: { type: 'object', properties: { usos: { type: 'array', items: { type: 'object', properties: { titulo: { type: 'string' }, idea: { type: 'string' } } } }, combina: { type: 'array', items: { type: 'string' } } }, required: ['usos', 'combina'] }, execute: inp => { mostrarUsos(Array.isArray(inp.usos) ? inp.usos : null, Array.isArray(inp.combina) ? inp.combina : null); return 'ok'; } },
  ];
  let ultimaFoto = null;
  function aplica(inp) {
    const p = {};
    if (PIEZAS[inp.pieza]) p.pieza = inp.pieza;
    if (inp.ocasion) p.ocasion = String(inp.ocasion).slice(0, 40);
    if (['rect', 'cuad', 'round'].includes(inp.forma)) p.forma = inp.forma;
    if (isFinite(+inp.largo) && +inp.largo > 0) p.largo = clamp(Math.round(+inp.largo), 70, 320);
    if (isFinite(+inp.ancho) && +inp.ancho > 0) p.ancho = clamp(Math.round(+inp.ancho), 60, 140);
    if (isFinite(+inp.diametro) && +inp.diametro > 0) p.diam = clamp(Math.round(+inp.diametro), 60, 180);
    if (isFinite(+inp.caida) && +inp.caida > 0) p.caida = clamp(Math.round(+inp.caida), 10, 80);
    if (FAB[inp.tela]) { p.fabric = inp.tela; if (!REP[inp.repulgo]) p.repulgo = FAB[inp.tela].rep; }
    if (REP[inp.repulgo]) p.repulgo = inp.repulgo;
    if (NAP[inp.servilletas]) p.napkin = inp.servilletas;
    if (isFinite(+inp.cantidad) && +inp.cantidad > 0) p.cantidad = clamp(Math.round(+inp.cantidad), 1, 48);
    if (Object.keys(p).length) set(p, 'chat');
  }
  function personaliza(inp) {
    const lugar = LUGARES[inp.lugar] ? inp.lugar : 'centro', tecnica = inp.tecnica === 'estampado' ? 'estampado' : 'bordado';
    if (inp.tipo === 'ninguno') { set({ motivo: null }, 'chat'); return; }
    if (inp.tipo === 'iniciales') { const t = String(inp.texto || '').replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ&]/g, '').slice(0, 3).toUpperCase(); if (!t) throw new Error('Faltan las iniciales'); set({ motivo: { tipo: 'iniciales', texto: t, M: prepIniciales(t, hiloIniciales()), lugar, tecnica } }, 'chat'); return; }
    if (!ultimaFoto) throw new Error('La clienta todavía no ha subido ninguna imagen');
    set({ motivo: { tipo: 'foto', M: ultimaFoto.M, lugar, tecnica } }, 'chat');
  }
  async function turnoIA(e) {
    if (e.foto) { ultimaFoto = e.foto; fotoPend = null; }
    const contenido = (e.texto || '') + (e.foto ? '\n(La clienta ha subido esta imagen para su diseño. La web ya la tiene guardada.)' : '');
    turnos.push({ role: 'user', content: `${contenido.trim() || '(imagen)'}\n\n[Diseño actual: ${JSON.stringify(estado())}]` });
    ocupado = true; form.classList.add('ocupado');
    const el = escribiendo(); let visto = false;
    const ctl = new AbortController();
    try {
      const opts = { modelTier: 'quick', tools: herramientas(), signal: ctl.signal, onText: ({ text }) => { visto = true; el.textContent = text.replace(/\n?Opciones:[^\n]*$/i, '').trim(); baja(); } };
      if (e.foto && ia.images) opts.images = await new Promise(r => { const c = e.foto.canvas, k = Math.min(1, 1024 / Math.max(c.width, c.height)), o = cv(c.width * k, c.height * k); o.getContext('2d').drawImage(c, 0, 0, o.width, o.height); o.toBlob(b => r(b), 'image/jpeg', .85); });
      const { text } = await ia.s([{ role: 'user', content: reglas() }, ...turnos.slice(-16)], opts);
      const m = text.match(/Opciones:\s*([^\n]+)\s*$/i);
      const limpio = text.replace(/\n?Opciones:[^\n]*$/i, '').trim();
      el.textContent = limpio || '¡Hecho! Mira cómo queda a la derecha.';
      turnos.push({ role: 'assistant', content: text });
      chips(m ? m[1].split('|').map(s => s.trim()).filter(Boolean).slice(0, 4) : []);
    } catch (err) {
      if (!visto) el.remove();
      turnos.pop();
      modo = 'guiado'; $('#chatBadge').hidden = true; $('#chatModo').textContent = 'Te guía paso a paso';
      await di(err && err.code === 'not_granted' ? 'Sin permiso para usar la IA, seguimos paso a paso. ¿Qué quieres crear?' : 'Ahora mismo no puedo pensar con la IA, así que seguimos paso a paso. ¿Qué quieres crear?');
      ocupado = false; form.classList.remove('ocupado'); guiado(); return;
    }
    ocupado = false; form.classList.remove('ocupado'); baja();
  }
  async function empezar() {
    if (empezado) return; empezado = true;
    const av = await (async () => { try { if (!window.claude || typeof window.claude.use !== 'function') return null; const s = await Promise.race([window.claude.use('sample'), new Promise(r => setTimeout(() => r(null), 3000))]); if (!s) return null; const lim = s.limits ? await s.limits().catch(() => null) : null; return lim && lim.tools ? { s, images: !!lim.images } : null; } catch (x) { return null; } })();
    if (av) { ia = av; modo = 'ia'; $('#chatBadge').hidden = false; $('#chatModo').textContent = 'Con inteligencia artificial'; }
    await di('¡Hola! Soy la asistente de Caná. Vamos a diseñar juntas tu mantelería: te enseño ejemplos y tú eliges. ¿Qué te gustaría crear?');
    if (modo === 'ia') chips(['Un mantel', 'Servilletas', 'Individuales', 'Mantel y servilletas']);
    else guiado();
  }
  new IntersectionObserver(es => { if (es[0].isIntersecting) empezar(); }, { threshold: .25 }).observe(log);
  on(p => { if (['fabric', 'repulgo', 'napkin', 'forma', 'largo', 'ancho', 'diam', 'caida', 'motivo', 'pieza', 'cantidad', 'ocasion'].some(k => k in p)) { drawDiseno(); if (!$('#aplic').hidden) $$('#aplicGrid canvas').forEach(c => drawUso(c, c.dataset.uso)); } });
  new ResizeObserver(() => drawDiseno()).observe($('#disenoCanvas'));
  $('#btnVer3D').onclick = () => $('#mesa').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
  $('#btnEncargarD').onclick = () => modal('Tu diseño', 'Me interesa este diseño', '<dl>' + fichaDiseno().map(([a, b]) => `<dt>${a}</dt><dd>${b.replace(/</g, '&lt;')}</dd>`).join('') + '</dl>', 'Todavía no vendemos online: estamos eligiendo tejidos y preparando las primeras piezas. Muy pronto podrás encargarlo aquí.');
  return { empezar, estado: () => ({ modo, mensajes: log.children.length }) };
})();

/* ---------- LA MESA EN 3D (después de la presentación de la marca) ---------- */
const mesa3d = $('#c3d') && (() => {
  const host = $('#escena3d'), canvas = $('#c3d');
  // tela: BEND es la rigidez al doblarse (lino suelto) y COMP cuánto se resiste a arrugarse
  const TOPY = .76, SETTLE = 300, VEL = .075, BEND = .1, COMP = .3, RC = .03, HEMG = 3;
  let THREE = null, R = null, scene, cam, tableG = null, clothMesh = null, clothMat = null, clothTex = null, bumpTex = null, hemMesh = null, hemMat = null, setG = null, napMat = null, contact = null, woodMat = null;
  let C = null, visible = false, raf = 0, setAnim = null, pend = null, ready = false, empezado = false, last = 0, hemTick = 0, primera = true;
  const V = { th: .62, ph: 1.2, r: 5, tTh: .62, tPh: 1.2, zoom: 1, tZoom: 1, base: 4, ty: .58, vel: 0, auto: !RM, pausa: RM, idle: 0, foco: 0, ext: 1 };
  const isMobile = () => host.clientWidth < 700;
  const PROF = { step: 0, cloth: 0, hem: 0, render: 0, n: 0 };

  async function load() {
    for (const u of ['https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js', 'https://unpkg.com/three@0.160.0/build/three.module.js']) {
      try { return await import(u); } catch (e) { }
    }
    return null;
  }
  function falla(msg) { const el = $('#cargando3d'); el.innerHTML = ''; el.textContent = msg; el.style.display = 'flex'; $('#gira').classList.add('fuera'); }

  /* ---- texturas propias, dibujadas en código ---- */
  function woodCanvas() {
    const c = cv(512, 512), x = c.getContext('2d'); x.fillStyle = '#C8A57D'; x.fillRect(0, 0, 512, 512);
    const r = rng(8);
    for (let i = 0; i < 150; i++) { const y0 = r() * 512, a = 2 + r() * 6, f = 1 + Math.floor(r() * 3); x.strokeStyle = `rgba(${r() < .5 ? '120,86,52' : '232,205,170'},${.07 + r() * .12})`; x.lineWidth = .8 + r() * 2.2; x.beginPath(); for (let xx = 0; xx <= 512; xx += 8) { const yy = y0 + Math.sin(xx / 512 * TAU * f + i) * a; xx ? x.lineTo(xx, yy) : x.moveTo(xx, yy); } x.stroke(); }
    return c;
  }
  function cordCanvas(relieve) {
    // remallado: puntadas apretadas en diagonal que envuelven el canto, cada una con su sombra y su brillo
    const W = 128, H = 32, c = cv(W, H), x = c.getContext('2d');
    x.fillStyle = relieve ? '#2A2A2A' : '#9C9C9C'; x.fillRect(0, 0, W, H);
    x.lineCap = 'round';
    for (let k = -2; k < 6; k++) {
      const x0 = k * 32 + 6, raya = (w, col, dx) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(x0 + dx, -6); x.lineTo(x0 + dx + 22, H + 6); x.stroke(); };
      raya(25, relieve ? '#5A5A5A' : '#C4C4C4', 0);
      raya(19, relieve ? '#B4B4B4' : '#EDEDED', -1);
      raya(7, relieve ? '#FFFFFF' : '#FFFFFF', -4);
    }
    return c;
  }
  function weaveCanvas() {
    // trama de lino para el relieve: hilos irregulares en las dos direcciones, con nudos (slubs) de hilo más grueso
    const S = 512, c = cv(S, S), x = c.getContext('2d'), img = x.createImageData(S, S), d = img.data, r = rng(31);
    const row = new Float32Array(S), col = new Float32Array(S);
    for (let i = 0; i < S; i++) { row[i] = (r() - .5) * 40 + (r() < .07 ? (r() - .5) * 70 : 0); col[i] = (r() - .5) * 40 + (r() < .07 ? (r() - .5) * 70 : 0); }
    for (let y = 0; y < S; y++) for (let X = 0; X < S; X++) {
      const k = (y * S + X) * 4, cell = ((X >> 1) + (y >> 1)) & 1;
      const v = 128 + (cell ? row[y] : col[X]) * .8 + (cell ? 18 : -18) + (r() - .5) * 26;
      d[k] = d[k + 1] = d[k + 2] = clamp(v, 0, 255); d[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    for (let i = 0; i < 90; i++) {
      const hor = r() < .5, a = Math.floor(r() * S / 2) * 2 + 1, b0 = r() * S, len = 14 + r() * 60, w = 1.6 + r() * 1.6;
      x.strokeStyle = `rgba(255,255,255,${.25 + r() * .3})`; x.lineWidth = w; x.lineCap = 'round'; x.beginPath();
      if (hor) { x.moveTo(b0, a); x.lineTo(b0 + len, a); } else { x.moveTo(a, b0); x.lineTo(a, b0 + len); } x.stroke();
    }
    return c;
  }
  function rattanCanvas() {
    // bajoplato de fibra trenzada: anillos con puntadas radiales
    const S = 512, c = cv(S, S), x = c.getContext('2d'), r = rng(12);
    x.fillStyle = '#C9A877'; x.fillRect(0, 0, S, S);
    for (let k = 0; k < 34; k++) {
      const R0 = 8 + k * 7.4, n = Math.round(R0 * .9) + 8;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + (k & 1) * Math.PI / n;
        x.save(); x.translate(S / 2 + Math.cos(a) * R0, S / 2 + Math.sin(a) * R0); x.rotate(a + Math.PI / 2 + .5);
        x.fillStyle = `rgb(${200 + r() * 30 | 0},${165 + r() * 28 | 0},${112 + r() * 24 | 0})`;
        x.beginPath(); x.ellipse(0, 0, 4.6, 2.2, 0, 0, TAU); x.fill();
        x.fillStyle = 'rgba(110,80,40,.28)'; x.beginPath(); x.ellipse(1.6, 1, 3.4, .8, 0, 0, TAU); x.fill();
        x.restore();
      }
    }
    return c;
  }
  function napkinCanvas() {
    // servilleta del color elegido, con «Caná» bordado en ocre (solo Caná, como los bordados habituales)
    const W = 256, H = 352, c = cv(W, H), x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = NAP[S.napkin].color; x.fillRect(0, 0, W, H);
    const img = x.getImageData(0, 0, W, H), d = img.data, r = rng(4);
    for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) { const k = (y * W + X) * 4, n = (r() - .5) * 12 + ((((X >> 1) + (y >> 1)) & 1) ? 2 : -2); d[k] += n; d[k + 1] += n; d[k + 2] += n * .9; }
    x.putImageData(img, 0, 0);
    x.strokeStyle = 'rgba(80,70,50,.18)'; x.lineWidth = 2; x.strokeRect(9, 9, W - 18, H - 18);
    x.save(); x.translate(W / 2, H * .74); x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `400 46px 'Libre Caslon Text', 'Times New Roman', serif`;
    x.fillStyle = 'rgba(70,50,20,.35)'; x.fillText('Caná', 1, 1.5);
    x.fillStyle = S.napkin === 'mostaza' ? '#9C7B3E' : '#BE9A58'; x.fillText('Caná', 0, 0);
    x.restore();
    return c;
  }
  function canvasTex(c, rep, srgb = true) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = R.capabilities.getMaxAnisotropy(); if (rep) t.repeat.set(rep[0], rep[1]); return t; }

  /* luz natural: una habitación clara con un ventanal, para reflejos suaves */
  function entorno() {
    const pm = new THREE.PMREMGenerator(R), sc = new THREE.Scene();
    const caja = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xE9E1D4).multiplyScalar(.75), side: THREE.BackSide }));
    caja.position.y = 2.5; sc.add(caja);
    const panel = (w, h, x, y, z, ry, k, col = 0xFFF4E2) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; sc.add(m); };
    panel(4.5, 3, 5.9, 2.2, -.5, -Math.PI / 2, 6);
    panel(3, 1.6, -5.9, 2.4, 1, Math.PI / 2, 1.6, 0xE6EEF5);
    panel(6, 6, 0, 5.4, 0, 0, 0);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xFFF8EE).multiplyScalar(2) })); top.rotation.x = Math.PI / 2; top.position.y = 5.4; sc.add(top);
    const t = pm.fromScene(sc, .04).texture; pm.dispose(); return t;
  }

  /* ---- mesa ---- */
  function dimsM() { if (S.forma === 'round') return { round: true, D: S.diam / 100 }; return { round: false, L: S.largo / 100, W: (S.forma === 'cuad' ? S.largo : S.ancho) / 100 }; }
  function sombra(o) { o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; }
  function buildTable(d) {
    if (tableG) { scene.remove(tableG); tableG.traverse(m => m.geometry && m.geometry.dispose()); }
    tableG = new THREE.Group();
    if (d.round) {
      // el tablero queda un poco por dentro del mantel para que su canto nunca asome por la tela
      const top = new THREE.Mesh(new THREE.CylinderGeometry(d.D / 2 - .015, d.D / 2 - .015, .04, 72), woodMat); top.position.y = TOPY - .02;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(.05, .07, TOPY - .07, 24), woodMat); col.position.y = (TOPY - .07) / 2 + .035;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(.26, .3, .03, 48), woodMat); base.position.y = .015;
      tableG.add(top, col, base);
    } else {
      const top = new THREE.Mesh(new THREE.BoxGeometry(d.L - .03, .04, d.W - .03), woodMat); top.position.y = TOPY - .02; tableG.add(top);
      const h = TOPY - .04, lx = d.L / 2 - .08, lz = d.W / 2 - .08;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(.026, .018, h, 16), woodMat); leg.position.set(sx * lx, h / 2, sz * lz); tableG.add(leg); }
    }
    scene.add(sombra(tableG));
  }

  /* ---- el mantel: una tela simulada que cae con naturalidad ---- */
  function makeCloth(d, drop) {
    const P = [], UV = [], K = [], I = [], hem = [], y0 = TOPY + .09, r = rng(5); let CLx = 0, CWx = 0;
    const con = (a, b, w) => K.push(a, b, w);
    if (!d.round) {
      const CL = d.L + 2 * drop, CW = d.W + 2 * drop;
      const NX = Math.round(clamp(CL / .042, 30, 66)), NZ = Math.round(clamp(CW / .042, 20, 56));
      const id = (i, j) => j * (NX + 1) + i;
      for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = -CL / 2 + i * CL / NX, z = -CW / 2 + j * CW / NZ; P.push(x, y0 + (r() - .5) * .003, z); UV.push((x + CL / 2) / CL, (z + CW / 2) / CW); }
      for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
        if (i < NX) con(id(i, j), id(i + 1, j), 1);
        if (j < NZ) con(id(i, j), id(i, j + 1), 1);
        if (i < NX && j < NZ) { con(id(i, j), id(i + 1, j + 1), .85); con(id(i + 1, j), id(i, j + 1), .85); I.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1)); }
        if (i < NX - 1) con(id(i, j), id(i + 2, j), BEND);
        if (j < NZ - 1) con(id(i, j), id(i, j + 2), BEND);
      }
      for (let i = 0; i <= NX; i++) hem.push(id(i, 0));
      for (let j = 1; j <= NZ; j++) hem.push(id(NX, j));
      for (let i = NX - 1; i >= 0; i--) hem.push(id(i, NZ));
      for (let j = NZ - 1; j >= 1; j--) hem.push(id(0, j));
      CLx = CL; CWx = CW;
    } else {
      const Rc = d.D / 2 + drop, NR = Math.round(clamp(Rc / .038, 14, 28)), NS = 96;
      const id = (k, s) => k === 0 ? 0 : 1 + (k - 1) * NS + ((s % NS) + NS) % NS;
      P.push(0, y0, 0); UV.push(.5, .5);
      for (let k = 1; k <= NR; k++) for (let s = 0; s < NS; s++) { const rr = k / NR * Rc, a = s / NS * TAU, x = Math.cos(a) * rr, z = Math.sin(a) * rr; P.push(x, y0 + (r() - .5) * .003, z); UV.push((x + Rc) / (2 * Rc), (z + Rc) / (2 * Rc)); }
      for (let s = 0; s < NS; s++) { con(0, id(1, s), 1); I.push(0, id(1, s + 1), id(1, s)); }
      for (let k = 1; k <= NR; k++) for (let s = 0; s < NS; s++) {
        con(id(k, s), id(k, s + 1), 1);
        if (k < NR) { con(id(k, s), id(k + 1, s), 1); con(id(k, s), id(k + 1, s + 1), .85); con(id(k, s + 1), id(k + 1, s), .85); I.push(id(k, s), id(k, s + 1), id(k + 1, s), id(k + 1, s), id(k, s + 1), id(k + 1, s + 1)); }
        if (k < NR - 1) con(id(k, s), id(k + 2, s), BEND);
        con(id(k, s), id(k, s + 2), BEND);
      }
      for (let s = 0; s < NS; s++) hem.push(id(NR, s));
      CLx = CWx = 2 * Rc;
    }
    const pos = new Float32Array(P), n = pos.length / 3, cons = new Float32Array(K), rest = new Float32Array(cons.length / 3);
    for (let k = 0; k < rest.length; k++) { const a = cons[k * 3] * 3, b = cons[k * 3 + 1] * 3; rest[k] = Math.hypot(pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]); }
    return { d, drop, n, pos, prev: pos.slice(), init: pos.slice(), uv: new Float32Array(UV), idx: new Uint32Array(I), cons, rest, hem, f: 0, CL: CLx, CW: CWx };
  }
  function relax(c) {
    const p = c.pos, k3 = c.cons, r = c.rest, m = r.length;
    for (let k = 0; k < m; k++) {
      const a = k3[k * 3] * 3, b = k3[k * 3 + 1] * 3, w = k3[k * 3 + 2];
      const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
      let f = (d - r[k]) / d * .5 * w; if (d < r[k]) f *= COMP;
      p[a] += dx * f; p[a + 1] += dy * f; p[a + 2] += dz * f;
      p[b] -= dx * f; p[b + 1] -= dy * f; p[b + 2] -= dz * f;
    }
  }
  function collide(c) {
    const p = c.pos, q = c.prev, d = c.d, top = TOPY + .004, mg = .01;
    for (let i = 0; i < c.n * 3; i += 3) {
      if (p[i + 1] < .006) p[i + 1] = .006;
      const x = p[i], y = p[i + 1], z = p[i + 2];
      if (y > top + .002) continue;
      if (d.round) {
        const Rr = d.D / 2 + mg, rr = Math.hypot(x, z); if (rr >= Rr) continue;
        if (y > TOPY - .04) { p[i + 1] = top; q[i] += (x - q[i]) * .8; q[i + 2] += (z - q[i + 2]) * .8; }
        else { const k = Rr / (rr || 1e-6); p[i] = x * k; p[i + 2] = z * k; }
      } else {
        const hx = d.L / 2 + mg, hz = d.W / 2 + mg; if (Math.abs(x) >= hx || Math.abs(z) >= hz) continue;
        // esquinas redondeadas: la tela resbala por la esquina en vez de engancharse en ella
        const ex = Math.abs(x) - (hx - RC), ez = Math.abs(z) - (hz - RC);
        if (ex > 0 && ez > 0) { const e = Math.hypot(ex, ez); if (e >= RC) continue; if (y > TOPY - .04) { p[i + 1] = top; q[i] += (x - q[i]) * .8; q[i + 2] += (z - q[i + 2]) * .8; continue; } const k = RC / (e || 1e-6); p[i] = Math.sign(x) * (hx - RC + ex * k); p[i + 2] = Math.sign(z) * (hz - RC + ez * k); continue; }
        if (y > TOPY - .04) { p[i + 1] = top; q[i] += (x - q[i]) * .8; q[i + 2] += (z - q[i + 2]) * .8; }
        else if (hx - Math.abs(x) < hz - Math.abs(z)) p[i] = Math.sign(x) * hx; else p[i + 2] = Math.sign(z) * hz;
      }
    }
  }
  function step(c) {
    const p = c.pos, q = c.prev, N = c.n * 3, sub = 2, g = 9.8 * Math.pow(1 / 60 / sub, 2);
    for (let s = 0; s < sub; s++) {
      for (let i = 0; i < N; i += 3) {
        const x = p[i], y = p[i + 1], z = p[i + 2];
        p[i] += (x - q[i]) * .975; p[i + 1] += (y - q[i + 1]) * .975 - g; p[i + 2] += (z - q[i + 2]) * .975;
        q[i] = x; q[i + 1] = y; q[i + 2] = z;
      }
      // el dobladillo pesa más que la tela: tira del borde y la caída queda recta
      for (const h of c.hem) p[h * 3 + 1] -= g * HEMG;
      for (let it = 0; it < 6; it++) { relax(c); if (it & 1) collide(c); }
      collide(c);
    }
  }
  function updateCloth() { const g = clothMesh.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); }
  function updateHem() {
    const pts = C.hem.map(i => new THREE.Vector3(C.pos[i * 3], C.pos[i * 3 + 1], C.pos[i * 3 + 2]));
    const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    const geo = new THREE.TubeGeometry(curve, Math.min(900, pts.length * 4), .0034, 8, true);
    if (hemMesh) { hemMesh.geometry.dispose(); hemMesh.geometry = geo; } else { hemMesh = new THREE.Mesh(geo, hemMat); hemMesh.castShadow = true; hemMesh.frustumCulled = false; scene.add(hemMesh); }
    const rep = Math.max(1, curve.getLength() / .005); hemMat.map.repeat.set(rep, 1); hemMat.bumpMap.repeat.set(rep, 1);
  }

  /* ---- la mesa puesta, como en la portada ---- */
  function V2(a) { return a.map(([x, y]) => new THREE.Vector2(x, y)); }
  let MAT = null;
  function materiales() {
    if (MAT) return MAT;
    MAT = {
      porcelana: new THREE.MeshPhysicalMaterial({ color: 0xFBF8F1, roughness: .22, clearcoat: .6, clearcoatRoughness: .2 }),
      oro: new THREE.MeshStandardMaterial({ color: 0xD2AE62, metalness: 1, roughness: .28 }),
      vidrio: new THREE.MeshPhysicalMaterial({ color: 0xFFFFFF, roughness: .03, metalness: 0, transparent: true, opacity: .2, clearcoat: 1, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false }),
      fibra: new THREE.MeshStandardMaterial({ map: canvasTex(rattanCanvas()), roughness: .85 }),
      fibraBorde: new THREE.MeshStandardMaterial({ color: 0xB89566, roughness: .8 }),
      ceramica: new THREE.MeshStandardMaterial({ color: 0xE8DFCF, roughness: .7 }),
      hoja: new THREE.MeshStandardMaterial({ color: 0x7F8E66, roughness: .55, side: THREE.DoubleSide }),
      tallo: new THREE.MeshStandardMaterial({ color: 0x7A7656, roughness: .7 }),
      flor: new THREE.MeshStandardMaterial({ color: 0xF6F2E6, roughness: .75 }),
      limon: new THREE.MeshStandardMaterial({ color: 0xE6C64A, roughness: .42 }),
      cera: new THREE.MeshStandardMaterial({ color: 0xF6F0E4, roughness: .55 }),
      llama: new THREE.MeshBasicMaterial({ color: 0xFFD99A }),
    };
    return MAT;
  }
  function buildSet(d) {
    const M = materiales(), g = new THREE.Group(), y0 = TOPY + .006;
    const plateG = new THREE.LatheGeometry(V2([[0, 0], [.088, 0], [.118, .014], [.123, .017], [.118, .0175], [.085, .006], [0, .006]]), 56);
    const rimG = new THREE.TorusGeometry(.1205, .0016, 6, 72);
    const chargerG = new THREE.CylinderGeometry(.162, .162, .006, 64);
    const chargerRim = new THREE.TorusGeometry(.162, .005, 8, 64);
    const wineG = new THREE.LatheGeometry(V2([[0, 0], [.032, 0], [.032, .002], [.005, .006], [.004, .085], [.012, .095], [.033, .13], [.036, .16], [.033, .19], [.031, .19], [.034, .16], [.031, .13], [.011, .097], [0, .094]]), 40);
    const vasoG = new THREE.CylinderGeometry(.031, .027, .088, 18, 1, false);
    const napG = new THREE.BoxGeometry(.1, .012, .145, 10, 1, 12);
    { const pa = napG.attributes.position; for (let i = 0; i < pa.count; i++) { const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i), u = x / .05, v = z / .0725; const bombeo = (1 - u * u) * (1 - .4 * v * v); pa.setY(i, y > 0 ? y + .006 * bombeo : y); pa.setX(i, x * (1 - .06 * (1 - v * v))); } napG.computeVertexNormals(); }
    const tenedorG = new THREE.BoxGeometry(.011, .003, .15), cabezaG = new THREE.BoxGeometry(.021, .003, .045), cuchilloG = new THREE.BoxGeometry(.013, .003, .2);
    const put = (m, x, y, z, ry, delay) => { m.position.set(x, y, z); m.rotation.y = ry; m.userData = { y, delay }; g.add(m); return m; };
    const rot = (lx, lz, ry) => [lx * Math.cos(ry) + lz * Math.sin(ry), -lx * Math.sin(ry) + lz * Math.cos(ry)];
    const seats = [];
    if (d.round) { const n = Math.max(2, Math.floor(Math.PI * d.D / .66)), rr = d.D / 2 - .2; for (let k = 0; k < n; k++) { const a = k / n * TAU; seats.push([Math.cos(a) * rr, Math.sin(a) * rr, Math.PI / 2 - a]); } }
    else { const n = Math.max(1, Math.floor(d.L / .62)), zz = d.W / 2 - .2; for (let k = 0; k < n; k++) { const x = -d.L / 2 + (k + .5) * d.L / n; seats.push([x, zz, 0], [x, -zz, Math.PI]); } }
    seats.forEach(([x, z, ry], k) => {
      const dl = k * 60;
      put(new THREE.Mesh(chargerG, M.fibra), x, y0 + .003, z, ry, dl);
      const cr = put(new THREE.Mesh(chargerRim, M.fibraBorde), x, y0 + .004, z, 0, dl); cr.rotation.x = Math.PI / 2;
      put(new THREE.Mesh(plateG, M.porcelana), x, y0 + .007, z, ry, dl + 60);
      const rim = put(new THREE.Mesh(rimG, M.oro), x, y0 + .007 + .0172, z, 0, dl + 60); rim.rotation.x = Math.PI / 2;
      put(new THREE.Mesh(napG, napMat), x, y0 + .007 + .01, z, ry + .12, dl + 120);
      const [fx, fz] = rot(-.2, .01, ry), [hx, hz] = rot(-.2, -.075, ry), [kx, kz] = rot(.2, 0, ry);
      put(new THREE.Mesh(tenedorG, M.oro), x + fx, y0 + .002, z + fz, ry, dl + 160);
      put(new THREE.Mesh(cabezaG, M.oro), x + hx, y0 + .002, z + hz, ry, dl + 160);
      put(new THREE.Mesh(cuchilloG, M.oro), x + kx, y0 + .002, z + kz, ry, dl + 160);
      const [gx, gz] = rot(.17, -.17, ry), [vx, vz] = rot(.08, -.21, ry);
      put(new THREE.Mesh(wineG, M.vidrio), x + gx, y0, z + gz, 0, dl + 200);
      const vaso = put(new THREE.Mesh(vasoG, M.vidrio), x + vx, y0 + .044, z + vz, 0, dl + 220); vaso.userData.y = y0 + .044;
    });
    // centros: jarrón de cerámica con olivo y hortensias blancas, limones y velas
    const jarronG = new THREE.LatheGeometry(V2([[0, 0], [.045, 0], [.068, .05], [.07, .1], [.052, .16], [.04, .19], [.046, .205], [.04, .205], [.034, .19], [0, .19]]), 48);
    const hojaG = new THREE.SphereGeometry(1, 8, 6);
    const floretG = new THREE.IcosahedronGeometry(.0125, 0);
    const centro = (cx, cz, k, conJarron) => {
      const rr = rng(7 + k), base = 380 + k * 80;
      if (conJarron) {
        put(new THREE.Mesh(jarronG, M.ceramica), cx, y0, cz, 0, base);
        const ramo = new THREE.Group();
        // olivo: tallos finos con hojas alargadas
        const nh = 150, hojas = new THREE.InstancedMesh(hojaG, M.hoja, nh), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sv = new THREE.Vector3(), pv = new THREE.Vector3();
        let hi = 0;
        for (let t = 0; t < 9; t++) {
          const ang = t / 9 * TAU + rr(), incl = .45 + rr() * .6, len = .16 + rr() * .14;
          const dir = new THREE.Vector3(Math.cos(ang) * Math.sin(incl), Math.cos(incl), Math.sin(ang) * Math.sin(incl));
          const tallo = new THREE.Mesh(new THREE.CylinderGeometry(.0018, .0028, len, 5), M.tallo);
          tallo.position.copy(dir.clone().multiplyScalar(len / 2)); tallo.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); ramo.add(tallo);
          for (let j = 0; j < 16 && hi < nh; j++, hi++) {
            const tt = .15 + j / 16 * .85; pv.copy(dir).multiplyScalar(len * tt);
            e.set(rr() * TAU, rr() * TAU, rr() * TAU); q.setFromEuler(e); sv.set(.0075, .0022, .032);
            m4.compose(pv, q, sv); hojas.setMatrixAt(hi, m4);
          }
        }
        hojas.count = hi; ramo.add(hojas);
        // hortensias: bolas de florecillas blancas
        for (let b = 0; b < 3; b++) {
          const nf = 190, flores = new THREE.InstancedMesh(floretG, M.flor, nf), cxx = (b - 1) * .07 + (rr() - .5) * .02, cyy = .05 + rr() * .03, czz = (rr() - .5) * .06, Rb = .066 + rr() * .012;
          const colr = new THREE.Color();
          for (let i = 0; i < nf; i++) {
            const u = rr() * 2 - 1, a = rr() * TAU, s = Math.sqrt(1 - u * u), rad = Rb * (.85 + rr() * .2);
            pv.set(cxx + Math.cos(a) * s * rad, cyy + Math.abs(u) * rad * .9, czz + Math.sin(a) * s * rad);
            e.set(rr() * TAU, rr() * TAU, rr() * TAU); q.setFromEuler(e); sv.setScalar(.8 + rr() * .5);
            m4.compose(pv, q, sv); flores.setMatrixAt(i, m4); colr.setRGB(.96 + rr() * .04, .95 + rr() * .04, .88 + rr() * .06); flores.setColorAt(i, colr);
          }
          ramo.add(flores);
        }
        put(ramo, cx, y0 + .19, cz, 0, base + 80);
      }
      for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(.032, 20, 14), M.limon); l.scale.set(1.18, .86, .86); const a = i * 2.1 + k; put(l, cx + Math.cos(a) * .17 + (conJarron ? 0 : .02), y0 + .028, cz + Math.sin(a) * .09, a, base + 140 + i * 40); }
    };
    const portaG = new THREE.LatheGeometry(V2([[0, 0], [.03, 0], [.03, .006], [.008, .016], [.006, .06], [.016, .07], [.016, .076], [0, .076]]), 28);
    const velaG = new THREE.CylinderGeometry(.0095, .011, .24, 18);
    const vela = (vx, vz, k) => {
      put(new THREE.Mesh(portaG, M.oro), vx, y0, vz, 0, 520 + k * 50);
      put(new THREE.Mesh(velaG, M.cera), vx, y0 + .076 + .12, vz, 0, 560 + k * 50);
      const f = new THREE.Mesh(new THREE.SphereGeometry(.0075, 10, 8), M.llama); f.scale.set(1, 2.1, 1); f.castShadow = false; put(f, vx, y0 + .076 + .245, vz, 0, 620 + k * 50);
    };
    if (d.round) { centro(0, 0, 0, true); vela(.11, .08, 0); vela(-.1, -.09, 1); }
    else {
      centro(0, 0, 0, true);
      if (d.L >= 1.6) { centro(-d.L * .3, 0, 1, true); centro(d.L * .3, 0, 2, false); }
      vela(-d.L * .15, .035, 0); vela(d.L * .15, -.035, 1);
      if (d.L >= 1.6) { vela(-d.L * .42, -.03, 2); vela(d.L * .42, .03, 3); }
    }
    sombra(g);
    g.traverse(m => { if (m.material === M.vidrio || m.material === M.llama) { m.castShadow = false; m.receiveShadow = false; } });
    return g;
  }
  function showSet(now, anim) {
    if (setG) scene.remove(setG);
    setG = buildSet(C.d); scene.add(setG);
    if (!anim) { setAnim = null; return; }
    setG.children.forEach(m => { m.userData.bs = m.scale.clone(); m.scale.multiplyScalar(.001); });
    setAnim = { t0: now };
  }
  function hideSet() { if (setG) { scene.remove(setG); setG = null; } setAnim = null; }
  function animSet(now) {
    let done = true;
    setG.children.forEach(m => {
      const t = clamp((now - setAnim.t0 - m.userData.delay) / 600, 0, 1), e = easeOut(t);
      if (t < 1) done = false;
      m.scale.copy(m.userData.bs).multiplyScalar(Math.max(.001, e));
      m.position.y = m.userData.y + (1 - e) * .04;
    });
    if (done) setAnim = null;
  }

  /* ---- reconstruir y dejar caer la tela ---- */
  function viewR() {
    // distancia para que la mesa llene el encuadre: alto de 1,5 m y, en pantallas estrechas, casi todo el mantel a lo ancho
    const a = host.clientWidth / Math.max(1, host.clientHeight), tv = Math.tan(15 * Math.PI / 180);
    const diag = C ? Math.hypot(C.CL, C.CW) : 2.8, rv = .78 / tv, rh = (diag / 2) / (tv * a);
    return Math.max(rv, Math.min(rh, rv * 1.7)) * V.zoom;
  }
  function rebuild() {
    const d = dimsM();
    buildTable(d);
    C = makeCloth(d, S.caida / 100); setFabric();
    if (clothMesh) { scene.remove(clothMesh); clothMesh.geometry.dispose(); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(C.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('uv', new THREE.BufferAttribute(C.uv, 2));
    geo.setIndex(new THREE.BufferAttribute(C.idx, 1));
    geo.computeVertexNormals();
    clothMesh = new THREE.Mesh(geo, clothMat); clothMesh.castShadow = true; clothMesh.receiveShadow = true; clothMesh.frustumCulled = false; scene.add(clothMesh);
    bumpTex.repeat.set(C.CL / .06, C.CW / .06);
    hideSet(); updateHem();
    const sx = (d.round ? d.D : d.L) + .9, sz = (d.round ? d.D : d.W) + .9; contact.scale.set(sx, sz, 1);
    V.ext = d.round ? d.D / 2 + S.caida / 100 : 0;
    if (RM) settleNow();
  }
  function settleNow() { while (C.f < SETTLE) { step(C); C.f++; } updateCloth(); updateHem(); showSet(performance.now(), false); lista(); }
  function lista() { if (!primera) return; primera = false; host.classList.add('lista'); $('#cargando3d').style.display = 'none'; kick(); }

  /* ---- cámara y movimiento: giro lento, se puede parar, girar a mano y acercarse ---- */
  const VISTAS = { inicio: [.62, 1.2, 1], frente: [0, 1.16, 1], lado: [Math.PI / 2, 1.16, 1], arriba: [.2, .34, 1.05], sentado: [.1, 1.32, .8], detalle: [.35, 1.22, .42] };
  function extension(th) {
    // distancia del centro al borde del mantel en la dirección de la cámara
    if (!C) return 1; const d = C.d, drop = C.drop;
    if (d.round) return d.D / 2 + drop * .4;
    const sx = Math.abs(Math.sin(th)), sz = Math.abs(Math.cos(th));
    return Math.min(sx > 1e-3 ? (d.L / 2 + drop * .4) / sx : 99, sz > 1e-3 ? (d.W / 2 + drop * .4) / sz : 99);
  }
  function vista(k) {
    if (k === 'girar') { V.pausa = false; V.auto = true; syncPausa(); kick(); return; }
    const [th, ph, z] = VISTAS[k], base = Math.round((V.tTh - th) / TAU) * TAU;
    V.tTh = th + base; V.tPh = ph; V.tZoom = z;
    if (k === 'inicio') { V.pausa = RM; V.auto = !RM; } else { V.auto = false; V.idle = performance.now() + 8000; }
    syncPausa(); kick();
  }
  function zoom(f) { V.tZoom = clamp(V.tZoom * f, .32, 1.5); toque(true); kick(); }
  function pausar(p) { V.pausa = p; V.auto = !p; if (!p) V.idle = 0; syncPausa(); kick(); }
  function syncPausa() {
    const b = $('#b3Pausa'); if (!b) return; const parado = V.pausa || !V.auto;
    b.setAttribute('aria-pressed', String(V.pausa)); b.setAttribute('aria-label', parado ? 'Girar la mesa' : 'Detener el giro'); b.title = b.getAttribute('aria-label');
    b.innerHTML = parado ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5.5" width="3.2" height="13" rx="1"/><rect x="13.8" y="5.5" width="3.2" height="13" rx="1"/></svg>';
  }
  function kick() { if (!raf && ready) raf = requestAnimationFrame(loop); }
  function camara(dt) {
    const ahora = performance.now();
    if (!V.pausa && !V.auto && V.idle && ahora - V.idle > 7000) { V.auto = true; syncPausa(); }
    V.vel += ((V.auto && !V.pausa ? VEL : 0) - V.vel) * Math.min(1, dt * 1.6);
    V.tTh += V.vel * dt;
    const k = 1 - Math.pow(.0009, dt);
    V.th += (V.tTh - V.th) * k; V.ph += (V.tPh - V.ph) * k; V.zoom += (V.tZoom - V.zoom) * k;
    const foco = clamp((1 - V.zoom) / .62, 0, 1), f2 = foco * foco * (3 - 2 * foco);
    const ext = extension(V.th) * .9 * f2;
    const tx = Math.sin(V.th) * ext, tz = Math.cos(V.th) * ext, ty = lerp(V.ty, TOPY - .06, f2);
    const r = viewR(), sp = Math.sin(V.ph);
    cam.position.set(tx + r * sp * Math.sin(V.th), ty + r * Math.cos(V.ph), tz + r * sp * Math.cos(V.th)); cam.lookAt(tx, ty, tz);
    return (!V.pausa && !V.auto) || Math.abs(V.vel) > 1e-4 || Math.abs(V.tTh - V.th) > 1e-4 || Math.abs(V.tPh - V.ph) > 1e-4 || Math.abs(V.tZoom - V.zoom) > 1e-4;
  }
  function loop(now) {
    raf = 0;
    const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    let ocupado = false;
    // la primera vez la mesa se prepara sin verse y aparece ya vestida
    const mostrar = visible && !primera;
    if (C && C.f < SETTLE) {
      const t1 = performance.now(); let k = 0;
      while (C.f < SETTLE && (k === 0 || performance.now() - t1 < (mostrar ? 9 : 14))) { step(C); C.f++; k++; }
      PROF.step += performance.now() - t1;
      if (mostrar || C.f >= SETTLE) { const t2 = performance.now(); updateCloth(); PROF.cloth += performance.now() - t2; if (C.f >= SETTLE || (++hemTick & 1)) { const t3 = performance.now(); updateHem(); PROF.hem += performance.now() - t3; } }
      if (C.f >= SETTLE) { showSet(now, mostrar && !RM); lista(); }
      ocupado = true;
    }
    if (setAnim && setG) { animSet(now); ocupado = true; }
    if (visible && !primera) { const mov = camara(dt); const t4 = performance.now(); R.render(scene, cam); PROF.render += performance.now() - t4; PROF.n++; ocupado = ocupado || mov; }
    if (ocupado) raf = requestAnimationFrame(loop); else last = 0;
  }
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!R || !w || !h) return;
    R.setSize(w, h, false); cam.aspect = w / h;
    if (w >= 760) cam.setViewOffset(w, h, 0, h * .075, w, h); else cam.clearViewOffset();
    cam.updateProjectionMatrix(); kick();
  }
  function toque(sinOcultar) { V.auto = false; V.idle = performance.now(); if (!sinOcultar) $('#gira').classList.add('fuera'); syncPausa(); }
  function bindControls() {
    const ptr = new Map(); let pinch = 0;
    canvas.addEventListener('pointerdown', e => { ptr.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch (x) { } if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); } toque(); kick(); });
    canvas.addEventListener('pointermove', e => {
      const p = ptr.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptr.size >= 2) { const [a, b] = [...ptr.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) V.tZoom = clamp(V.tZoom * pinch / dd, .32, 1.5); pinch = dd; }
      else { V.tTh -= dx * .0068; if (e.pointerType !== 'touch') V.tPh = clamp(V.tPh - dy * .005, .3, 1.48); }
      V.idle = performance.now(); kick();
    });
    const up = e => { ptr.delete(e.pointerId); if (ptr.size < 2) pinch = 0; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); V.tZoom = clamp(V.tZoom * (1 + e.deltaY * .01), .32, 1.5); toque(); kick(); }, { passive: false });
    canvas.addEventListener('keydown', e => {
      const k = { ArrowLeft: [.25, 0], ArrowRight: [-.25, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key];
      if (e.key === '+' || e.key === '=') { e.preventDefault(); zoom(.82); return; }
      if (e.key === '-') { e.preventDefault(); zoom(1 / .82); return; }
      if (e.key === ' ') { e.preventDefault(); pausar(!(V.pausa || !V.auto) ); return; }
      if (!k) return; e.preventDefault(); V.tTh += k[0]; V.tPh = clamp(V.tPh + k[1], .3, 1.48); toque(); kick();
    });
    $('#b3Pausa').onclick = () => pausar(!(V.pausa || !V.auto));
    $('#b3Mas').onclick = () => zoom(.78);
    $('#b3Menos').onclick = () => zoom(1 / .78);
    $('#b3Centro').onclick = () => vista('inicio');
    if (matchMedia('(pointer: coarse)').matches) $('#giraTxt').textContent = 'Desliza para girarla · pellizca para acercarte';
    else $('#giraTxt').textContent = 'Arrastra para girarla · usa + y − para acercarte';
    syncPausa();
  }

  async function init() {
    if (empezado) return; empezado = true;
    THREE = await load();
    if (!THREE) { falla('No se ha podido cargar la mesa en 3D. Prueba a recargar la página.'); return; }
    try { R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
    catch (e) { falla('Este navegador no puede mostrar la mesa en 3D.'); return; }
    R.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile() ? 1.75 : 2));
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.16;
    scene = new THREE.Scene();
    scene.environment = entorno();
    cam = new THREE.PerspectiveCamera(30, 1, .05, 60);
    scene.add(new THREE.HemisphereLight(0xFFF4E4, 0xDCCDB4, .7));
    const sol = new THREE.DirectionalLight(0xFFE7C8, 2.3); sol.position.set(3.2, 4.6, 1.6); sol.castShadow = true;
    const sm = isMobile() ? 1024 : 2048; sol.shadow.mapSize.set(sm, sm); sol.shadow.radius = 4;
    Object.assign(sol.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 14 });
    sol.shadow.bias = -.0004; sol.shadow.normalBias = .025; scene.add(sol);
    const relleno = new THREE.DirectionalLight(0xE8EEF6, .35); relleno.position.set(-3, 2.4, -2.2); scene.add(relleno);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .14 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
    const cc = cv(256, 256), cx = cc.getContext('2d'), gr = cx.createRadialGradient(128, 128, 8, 128, 128, 128);
    gr.addColorStop(0, 'rgba(90,70,40,.38)'); gr.addColorStop(.6, 'rgba(90,70,40,.12)'); gr.addColorStop(1, 'rgba(90,70,40,0)'); cx.fillStyle = gr; cx.fillRect(0, 0, 256, 256);
    const ct = new THREE.CanvasTexture(cc); ct.colorSpace = THREE.SRGBColorSpace;
    contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ct, transparent: true, depthWrite: false })); contact.rotation.x = -Math.PI / 2; contact.position.y = .002; scene.add(contact);
    woodMat = new THREE.MeshStandardMaterial({ map: canvasTex(woodCanvas(), [1, 1]), roughness: .58 });
    bumpTex = canvasTex(weaveCanvas(), [20, 20], false);
    clothMat = new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, roughness: .93, metalness: 0, sheen: .6, sheenRoughness: .75, sheenColor: new THREE.Color(0xFFF6EA), bumpMap: bumpTex, bumpScale: 1.35, envMapIntensity: .55 });
    hemMat = new THREE.MeshStandardMaterial({ color: REP[S.repulgo].color, roughness: .55, map: canvasTex(cordCanvas()), bumpMap: canvasTex(cordCanvas(true), null, false), bumpScale: 2.2 });
    napMat = new THREE.MeshStandardMaterial({ map: canvasTex(napkinCanvas()), roughness: .92 });
    rebuild();
    resize(); new ResizeObserver(resize).observe(host);
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }, { threshold: .02 }).observe(host);
    bindControls();
    ready = true; kick();
  }
  function setFabric() {
    if (!C) return;
    if (clothTex) clothTex.dispose();
    clothTex = new THREE.CanvasTexture(telaCompleta(C.d, C.drop)); clothTex.flipY = false; clothTex.colorSpace = THREE.SRGBColorSpace; clothTex.anisotropy = R.capabilities.getMaxAnisotropy();
    clothMat.map = clothTex; clothMat.needsUpdate = true;
  }
  function setNapkin() { if (!napMat) return; if (napMat.map) napMat.map.dispose(); napMat.map = canvasTex(napkinCanvas()); napMat.needsUpdate = true; }
  on(patch => {
    if (!ready) return;
    if ('fabric' in patch || 'motivo' in patch) setFabric();
    if ('repulgo' in patch) hemMat.color.set(REP[S.repulgo].color);
    if ('napkin' in patch) setNapkin();
    if (['forma', 'largo', 'ancho', 'diam', 'caida'].some(k => k in patch)) { clearTimeout(pend); pend = setTimeout(() => { rebuild(); kick(); }, 220); }
    kick();
  });
  // se prepara antes de llegar a la sección, para que la mesa ya esté vestida
  function vigilar() {
    if (!('IntersectionObserver' in window)) { init(); return; }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); init(); } }, { rootMargin: '900px 0px' });
    io.observe(host);
  }
  return { init: vigilar, vista, pausar, estado: () => ({ listo: ready, frames: C ? C.f : -1, puesta: !!setG, gira: V.auto && !V.pausa, zoom: +V.zoom.toFixed(2), ms: Object.fromEntries(Object.entries(PROF).map(([k, v]) => [k, k === 'n' ? v : +(v / Math.max(1, PROF.n)).toFixed(2)])) }) };
})();

/* el panel de la portada: mantel, repulgo, mesa, caída y vista */
function buildDock() {
  const tabs = $('#dockTabs'), panels = $('#dockPanels');
  const secciones = [['mantel', 'Tejido'], ['repulgo', 'Remate'], ['servilletas', 'Servilletas'], ['mesa', 'Mesa'], ['caida', 'Caída'], ['vista', 'Vista']];
  const abrir = id => { $$('button', tabs).forEach(b => b.setAttribute('aria-selected', String(b.dataset.p === id))); $$('.dock-p', panels).forEach(p => p.classList.toggle('si', p.dataset.p === id)); };
  for (const [id, label] of secciones) {
    const b = document.createElement('button'); b.type = 'button'; b.role = 'tab'; b.setAttribute('role', 'tab'); b.dataset.p = id; b.textContent = label; b.onclick = () => abrir(id); tabs.appendChild(b);
    const p = document.createElement('div'); p.className = 'dock-p'; p.dataset.p = id; p.setAttribute('role', 'tabpanel'); panels.appendChild(p);
  }
  const P = id => $(`.dock-p[data-p="${id}"]`, panels);
  P('mantel').innerHTML = '<div class="chips" id="dFabrics" role="group" aria-label="Elige el mantel"></div>';
  fabricChips($('#dFabrics'), 'fabric', FABRICS);
  P('repulgo').innerHTML = '<div class="chips" id="dRepulgos" role="group" aria-label="Elige el color del repulgo"></div><span class="nombre" id="dRepName"></span>';
  dotChips($('#dRepulgos'), 'repulgo', REPULGOS, $('#dRepName'));
  P('servilletas').innerHTML = '<div class="chips" id="dNapkins" role="group" aria-label="Elige el color de las servilletas"></div><span class="nombre" id="dNapName"></span>';
  dotChips($('#dNapkins'), 'napkin', SERVILLETAS, $('#dNapName'));
  const mini = (cont, items, isOn, onClick) => {
    for (const [v, l] of items) { const b = document.createElement('button'); b.type = 'button'; b.className = 'mini'; b.textContent = l; b.dataset.v = v; b.onclick = () => { onClick(v); stopAuto(); }; cont.appendChild(b); }
    const upd = () => $$('.mini', cont).forEach(b => b.setAttribute('aria-pressed', String(isOn(b.dataset.v)))); on(upd); upd(); return upd;
  };
  const mesa = P('mesa'); mesa.innerHTML = '<div class="fila-mini" id="dForma"></div><div class="fila-mini" id="dPara"></div>';
  mini($('#dForma'), [['rect', 'Rectangular'], ['cuad', 'Cuadrada'], ['round', 'Redonda']], v => S.forma === v, v => set({ forma: v }, 'dock'));
  const TAM = { rect: { 4: { largo: 140, ancho: 80 }, 6: { largo: 180, ancho: 90 }, 8: { largo: 220, ancho: 100 } }, cuad: { 4: { largo: 90 }, 6: { largo: 120 }, 8: { largo: 150 } }, round: { 4: { diam: 100 }, 6: { diam: 130 }, 8: { diam: 160 } } };
  const para = n => { const t = TAM[S.forma][n]; return Object.keys(t).every(k => S[k] === t[k]); };
  mini($('#dPara'), [['4', 'Para 4'], ['6', 'Para 6'], ['8', 'Para 8']], para, n => set(TAM[S.forma][n], 'dock'));
  mesa.style.flexDirection = 'column'; mesa.style.alignItems = 'flex-start'; mesa.style.gap = '8px';
  mini(P('caida'), [[20, 'Corta'], [25, 'Clásica'], [35, 'Elegante'], [72, 'Al suelo']], v => String(S.caida) === String(v), v => set({ caida: Number(v) }, 'dock'));
  P('caida').classList.add('fila-mini');
  let vistaAct = 'girar';
  mini(P('vista'), [['girar', 'Girar sola'], ['frente', 'Frente'], ['lado', 'Lado'], ['arriba', 'Desde arriba'], ['sentado', 'Sentado'], ['detalle', 'Detalle del remate']], v => v === vistaAct, v => { vistaAct = v; mesa3d.vista(v); set({}, 'vista'); });
  P('vista').classList.add('fila-mini');
  abrir('mantel');
}

/* ---------- arranque ---------- */
function grano() { const c = cv(140, 140), x = c.getContext('2d'), img = x.createImageData(140, 140), r = rng(99); for (let i = 0; i < img.data.length; i += 4) { const v = 200 + r() * 55; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 40; } x.putImageData(img, 0, 0); try { document.body.style.setProperty('--grano', `url(${c.toDataURL()})`); } catch (e) { } }
function linoFondo() { const c = cv(TEX, TEX), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#EFE7D8'; x.fillRect(0, 0, TEX, TEX); linen(x, 41, .9); try { document.body.style.setProperty('--linoTex', `url(${c.toDataURL('image/jpeg', .82)})`); } catch (e) { } }
function menuMovil() {
  const b = $('#burger'), m = $('#menuMovil');
  const cerrar = () => { m.hidden = true; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Abrir el menú'); document.body.style.overflow = ''; };
  b.onclick = () => { const abre = m.hidden; m.hidden = !abre; b.setAttribute('aria-expanded', String(abre)); b.setAttribute('aria-label', abre ? 'Cerrar el menú' : 'Abrir el menú'); document.body.style.overflow = abre ? 'hidden' : ''; };
  $$('a', m).forEach(a => a.addEventListener('click', cerrar));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) { cerrar(); b.focus(); } });
  addEventListener('resize', () => { if (innerWidth > 1060 && !m.hidden) cerrar(); });
}
function reveal() { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' }); $$('.rev').forEach(el => io.observe(el)); }
function navScroll() {
  const nav = $('#nav'), marca = $('.portada-marca');
  // en el inicio, el logotipo de la barra aparece cuando el de la portada sale de la vista
  if (marca) new IntersectionObserver(es => nav.classList.toggle('sin-marca', es[0].isIntersecting), { rootMargin: `-${parseInt(getComputedStyle(document.documentElement).getPropertyValue('--navH')) || 74}px 0px 0px 0px` }).observe(marca);
  else nav.classList.remove('sin-marca');
  const f = () => nav.classList.toggle('solida', scrollY > 30);
  addEventListener('scroll', f, { passive: true }); f();
}
function cajas() { $$('canvas.relleno').forEach(c => { const draw = () => { const r = c.getBoundingClientRect(); const W = r.width || 230, H = r.height || 130; c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); const x = c.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0); x.save(); x.scale(.3, .3); x.fillStyle = pat(x, c.dataset.fab); x.fillRect(0, 0, W / .3, H / .3); x.restore(); const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(0,0,0,.2)'); x.fillStyle = g; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(i * W / 4, 0); x.quadraticCurveTo(i * W / 4 + 30, H / 2, i * W / 4 - 10, H); x.lineTo(i * W / 4 + 8, H); x.quadraticCurveTo(i * W / 4 + 38, H / 2, i * W / 4 + 8, 0); x.fill(); } }; draw(); new ResizeObserver(draw).observe(c); }); }
function modal(eye, tit, body, nota) { $('#modalEye').textContent = eye; $('#modalTit').textContent = tit; $('#modalBody').innerHTML = body; $('#modalNota').textContent = nota; $('#modal').classList.add('si'); $('#modalOk').focus(); }
$('#modalOk').onclick = () => $('#modal').classList.remove('si');
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') $('#modal').classList.remove('si'); });
addEventListener('keydown', e => { if (e.key === 'Escape') $('#modal').classList.remove('si'); });
if ($('#btnEncargar')) $('#btnEncargar').onclick = () => {
  const round = S.forma === 'round', L = round ? S.diam : S.largo, A = round ? S.diam : (S.forma === 'cuad' ? S.largo : S.ancho), cd = S.caida;
  const med = round ? `⌀ ${L + 2 * cd} cm` : `${L + 2 * cd} × ${A + 2 * cd} cm`;
  modal('Tu encargo', 'Mantel a medida', `<dl><dt>Tela</dt><dd>${FAB[S.fabric].nombre}</dd><dt>Medida</dt><dd>${med}</dd><dt>Caída</dt><dd>${cd} cm</dd><dt>Repulgo</dt><dd>${REP[S.repulgo].nombre}</dd><dt>Servilletas</dt><dd>${$('#rServ').textContent}, en ${NAP[S.napkin].nombre.toLowerCase()}</dd></dl>`, 'Todavía no vendemos online: estamos eligiendo tejidos y preparando las primeras piezas. Muy pronto podrás encargarlo aquí.');
};
if ($('#btnPro')) $('#btnPro').onclick = () => modal('Caná Atelier profesional', 'Hablemos', '<p style="color:var(--tinta2)">Preparamos propuestas personalizadas para hoteles, restaurantes, clubes, interioristas y eventos: tejidos, colores, medidas y tu marca bordada.</p>', 'Muy pronto podrás escribirnos desde aquí: estamos preparando el formulario de contacto.');

fabricChips($('#hFabrics'), 'fabric', FABRICS, $('#hFabName'));
dotChips($('#hRepulgos'), 'repulgo', REPULGOS, $('#hRepName'));
dotChips($('#hNapkins'), 'napkin', SERVILLETAS, $('#hNapName'));
fabricChips($('#pFabrics'), 'fabric', FABRICS, $('#pFabName'));
dotChips($('#pRepulgos'), 'repulgo', REPULGOS, $('#pRepName'));
grano(); linoFondo(); menuMovil(); if ($('#dockTabs')) buildDock(); buildCols(); buildPiezas(); cajas(); reveal(); navScroll();
if (mesa3d) mesa3d.init();
const fontsReady = (document.fonts && document.fonts.ready) ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
fontsReady.then(() => { if (hero) hero.resize(); if (taller) taller.draw(); if (plano) plano.draw(); });
window.__cana = { S, set, probador, mesa3d, chat };
})();
