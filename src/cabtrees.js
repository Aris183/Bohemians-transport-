// Stromy, keře a kameny v pohledu z kabiny. Každý druh a tvar se jednou předkreslí do malého skrytého plátna (sprite) a pak se jen zmenšuje, aby to telefon stíhal.
// Koruna vzniká z mnoha malých skvrn listí nebo jehličí ve více vrstvách: od stínu uvnitř a dole po osvětlené okraje na straně slunce.
import { SUN } from './cab3d.js';

const W0 = 144, H0 = 208, SHAPES = 3;               // velikost největšího obrázku a počet tvarů každého druhu
import { look, isBare } from './seasons.js';

const FOG = 'rgb(205,226,238)';
export const SPECIES = ['smrk', 'borovice', 'list', 'briza'];
let cache = new Map(), next = null, shownLook = '';   // next = obrázky pro nové roční období, předkreslují se po jednom za snímek
const rngOf = seed => { let s = seed * 7919 + 17; return () => (s = (s * 48271) % 2147483647) / 2147483647; };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// Odstín z palety [stín, střed, světlo] podle osvětlení 0 až 1.
const tone = (p, q) => { const t = Math.max(0, Math.min(1.999, q * 2)), i = t | 0, f = t - i; return 'rgb(' + [0, 1, 2].map(j => (p[i][j] + (p[i + 1][j] - p[i][j]) * f) | 0).join(',') + ')'; };
const PAL = {
  smrk: [[16, 36, 27], [36, 74, 45], [98, 136, 74]], borovice: [[26, 46, 34], [58, 92, 54], [132, 154, 88]], briza: [[52, 80, 34], [104, 142, 58], [182, 202, 104]],
  list: [[[24, 48, 24], [58, 102, 42], [138, 170, 76]], [[32, 52, 22], [76, 112, 42], [160, 178, 82]], [[20, 46, 30], [48, 94, 50], [118, 156, 80]]], keř: [[26, 50, 24], [62, 108, 46], [136, 166, 78]],
};
// Listí na podzim (tři odstíny); jaro o něco světlejší.
const FALL = {
  spring: [[[36, 74, 26], [92, 146, 52], [178, 212, 96]], [[44, 78, 26], [108, 154, 54], [192, 220, 104]], [[34, 68, 32], [80, 134, 54], [160, 200, 90]]],
  aut1: [[[44, 62, 26], [112, 122, 44], [190, 184, 88]], [[74, 66, 22], [150, 128, 44], [220, 198, 98]], [[34, 62, 28], [84, 116, 48], [156, 172, 84]]],
  aut2: [[[84, 40, 20], [172, 92, 38], [232, 172, 90]], [[92, 66, 20], [188, 144, 44], [240, 212, 118]], [[82, 30, 28], [164, 70, 44], [222, 144, 92]]],
  aut3: [[[70, 46, 28], [132, 92, 56], [188, 152, 108]], [[78, 60, 30], [146, 118, 62], [202, 180, 118]], [[66, 40, 28], [124, 78, 50], [180, 130, 94]]],
};
const leafPal = (own, shape) => FALL[look.leaf] ? FALL[look.leaf][shape % 3] : own, WHITE = [[150, 166, 190], [214, 224, 236], [252, 253, 255]];
// Holá koruna: větve, které se dělí na stále tenčí, v zimě se sněhem na horní straně.
function bareCrown(g, r, x, y, h, spread, col, n) {
  const snow = [], grow = (px, py, a, len, w, lv) => {
    const x1 = px + Math.cos(a) * len * spread, y1 = py - Math.sin(a) * len; g.strokeStyle = tone(col, 0.3 + r() * 0.5); g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, py); g.lineTo(x1, y1); g.stroke();
    if (Math.abs(Math.cos(a)) > 0.35) snow.push([px, py - w * 0.45, x1, y1 - w * 0.45, Math.max(0.8, w * 0.6)]);
    if (lv) for (const s of [-1, -0.3, 0.4, 1]) grow(x1, y1, Math.min(3, Math.max(0.14, a + s * (0.35 + r() * 0.35))), len * (0.55 + r() * 0.22), w * 0.6, lv - 1);
  };
  for (let i = 0; i < n; i++) grow(x, y - (i % 3) * h * 0.1, 0.4 + 2.35 * (i + 0.2 + r() * 0.6) / n, h * (0.34 + r() * 0.12), 4, 3);
  if (look.snow) { g.strokeStyle = 'rgba(240,245,250,' + (0.9 * look.snow).toFixed(2) + ')'; snow.forEach(([a, b, c, d, w]) => { g.lineWidth = w; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }); }
}
const cap = (g, r, x, y, rx, ry, lit, n, size) => { if (look.snow) { g.globalAlpha = 0.92; clump(g, r, x, y - ry * 0.42, rx * 0.9, ry * 0.6, WHITE, lit, n * look.snow, size, -0.22); g.globalAlpha = 1; } };   // sněhová čepice na chomáči
// Chomáč listí: n skvrn v elipse; lit = směr světla zleva (−1), zepředu (0) nebo zprava (1).
function clump(g, r, cx, cy, rx, ry, pal, lit, n, size, dark = 0) {
  for (let pass = 0; pass < 3; pass++) for (let i = 0; i < n / 3; i++) {   // vrstvy: nejdřív tmavý vnitřek, nakonec světlé okraje
    const a = r() * 6.283, q = Math.sqrt(r()) * (pass ? 1 : 1.05), nx = Math.cos(a) * q, ny = Math.sin(a) * q, l = 0.42 + nx * lit * 0.3 - ny * 0.38 + (r() - 0.5) * 0.3 - dark;
    if (pass === 2 && l < 0.5) continue;
    g.fillStyle = tone(pal, l * [0.55, 0.85, 1.05][pass]); g.beginPath(); g.ellipse(cx + nx * rx, cy + ny * ry, size * (0.7 + r() * 0.8), size * (0.45 + r() * 0.5), r() * 3.14, 0, 7); g.fill();
  }
}
function trunk(g, x, y0, y1, w0, w1, bend, cols, lit) {
  const gr = g.createLinearGradient(x - w0, 0, x + w0, 0), c = lit > 0 ? [...cols].reverse() : lit < 0 ? cols : [cols[1], cols[0], cols[1]]; c.forEach((q, i) => gr.addColorStop(i / (c.length - 1), q));
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - w0, y0); g.quadraticCurveTo(x - w0 * 0.6 + bend * 0.4, (y0 + y1) / 2, x + bend - w1, y1); g.lineTo(x + bend + w1, y1); g.quadraticCurveTo(x + w0 * 0.6 + bend * 0.4, (y0 + y1) / 2, x + w0, y0); g.fill();
}
const branch = (g, x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2, y0 + (y1 - y0) * 0.3, x1, y1); g.stroke(); };
function paint(kind, shape, lit) {
  const c = mk(W0, H0), g = c.getContext('2d'), r = rngOf(kind.length * 31 + kind.charCodeAt(0) + shape * 101), X = W0 / 2, G = H0 - 4;
  if (kind === 'smrk') {   // patra převislých větví, dole řidší a tmavší
    trunk(g, X, G, 60, 5, 2, 0, ['#7a614a', '#4a392b', '#2e241c'], lit); const wide = 42 + shape * 7, N = 21, top = 6 + shape * 6;
    for (let i = N; i >= 0; i--) {
      const t = i / N, y = top + (G - 24 - top) * t, w = wide * Math.pow(t, 0.82) * (0.86 + r() * 0.24) + 2, m = Math.ceil(5 + t * 15);
      for (let j = 0; j < m; j++) {
        const u = ((j + r() * 0.8) / m) * 2 - 1, x = X + u * w, y2 = y + Math.abs(u) * w * 0.3 + r() * 5, l = 0.36 + u * lit * 0.26 + (lit ? 0 : 0.08 - Math.abs(u) * 0.1) + (r() - 0.5) * 0.26 - t * 0.06, s = 3 + t * 4.5;
        for (let q = 0; q < 3; q++) { g.strokeStyle = tone(PAL.smrk, l * (0.6 + q * 0.42)); g.lineWidth = 2.9 - q * 0.6; g.beginPath(); g.moveTo(x - u * s, y2 - s * 0.7 - q * 1.8); g.lineTo(x + u * s * 0.9, y2 + s * (0.55 - q * 0.2) - q); g.stroke(); }
        if (look.snow && r() < 0.75 * look.snow) { g.strokeStyle = tone(WHITE, 0.45 + l * 0.8); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - u * s, y2 - s * 0.7 - 5); g.lineTo(x + u * s * 0.7, y2 + s * 0.05 - 4); g.stroke(); }
      }
    }
    g.strokeStyle = tone(PAL.smrk, 0.6); g.lineWidth = 2; g.beginPath(); g.moveTo(X, top + 6); g.lineTo(X, top - 5); g.stroke();
  } else if (kind === 'borovice') {   // dlouhý rezavý kmen, plochá nepravidelná koruna z několika chomáčů
    const b = (shape - 1) * 12; trunk(g, X, G, 48, 5, 2.4, b, ['#c98a58', '#9a5c38', '#5e3a28'], lit); for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(50,30,20,.35)'; g.fillRect(X - 3 + b * i / 26 + r() * 3, G - 8 - i * 8, 3, 1.3); }
    const cl = [[-26, 78, 18, 9], [25, 66, 20, 10], [-20, 52, 23, 12], [16, 42, 24, 12], [-4, 28, 24, 13], [30, 88, 12, 6]]; cl.forEach(([x, y]) => branch(g, X + b * 0.7, y + 22, X + b + x * 0.8, y + 2, 2.2, '#6e4530'));
    cl.forEach(([x, y, rx, ry], i) => clump(g, r, X + b + x + (r() - 0.5) * 9, y + (r() - 0.5) * 8 + shape * 2, rx, ry, PAL.borovice, lit, 150, 2.7, i < 2 ? 0.08 : 0)); cl.forEach(([x, y, rx, ry]) => cap(g, r, X + b + x, y + shape * 2, rx, ry, lit, 60, 2.7));
  } else if (kind === 'briza') {   // bílý kmen s černými znaky, řídká světlá koruna s převislými větvičkami
    const b = (shape - 1) * 8; trunk(g, X, G, 40, 4, 1.4, b, ['#f4f2ea', '#d9d6cb', '#a09d94'], lit); for (let i = 0; i < 22; i++) { const y = G - 6 - i * 7; g.fillStyle = '#33302c'; g.fillRect(X - 4 + r() * 5 + b * (G - y) / 170, y, 1.5 + r() * 3.5, 1.2 + r() * 1.4); }
    if (isBare()) { bareCrown(g, r, X + b * 0.6, 116, 118, 0.62, [[58, 48, 42], [104, 92, 82], [150, 140, 130]], 6); return c; }
    const pb = leafPal(PAL.briza, 1); [[-22, 92], [20, 82], [-16, 62], [14, 52]].forEach(([x, y]) => branch(g, X + b * 0.6, y + 24, X + b + x, y, 1.6, '#8d877c'));
    [[-20, 100, 15, 20], [21, 92, 15, 20], [-14, 68, 19, 20], [15, 60, 18, 20], [0, 36, 18, 22], [2, 84, 18, 18]].forEach(([x, y, rx, ry]) => clump(g, r, X + b + x + (r() - 0.5) * 7, y + (r() - 0.5) * 7, rx, ry, pb, lit, look.leaf === 'aut3' ? 45 : 105, 2.4));
    for (let i = 0; i < 20; i++) { const x = X + b + (r() - 0.5) * 66, y = 80 + r() * 28; g.strokeStyle = tone(pb, 0.32 + r() * 0.35); g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y + 14 + r() * 12); g.stroke(); }
  } else if (kind === 'list') {   // listnáč (dub, lípa, buk): silný kmen s větvemi a mohutná koruna z mnoha chomáčů
    const p = leafPal(PAL.list[shape], shape), thin = look.leaf === 'aut3'; trunk(g, X, G, 104, 7.5, 4, 0, ['#8a745c', '#5c4937', '#382c22'], lit); [[-30, 96], [30, 90], [-15, 72], [17, 66]].forEach(([x, y]) => branch(g, X, 142, X + x, y, 4, '#4e3e30'));
    if (isBare() || thin) bareCrown(g, r, X, 122, 122, 0.95, [[44, 34, 28], [84, 68, 56], [132, 114, 98]], 7); if (isBare()) return c;
    const cl = [[-38, 112, 21, 16], [37, 108, 21, 16], [0, 116, 24, 14], [-29, 82, 24, 20], [30, 78, 24, 20], [0, 88, 27, 20], [-17, 50, 24, 20], [19, 46, 22, 19], [1, 30, 20, 15]];
    cl.forEach(([x, y, rx, ry], i) => clump(g, r, X + x * (0.88 + shape * 0.1) + (r() - 0.5) * 9, y + (r() - 0.5) * 10, rx * (0.94 + r() * 0.2), ry * (0.94 + r() * 0.2), p, lit + x / 90, thin ? 70 : 200, 3, i < 3 ? 0.15 : i < 6 ? 0.04 : -0.03));
  } else if (kind === 'keř') {   // keř sedí u spodního okraje a zabírá celou šířku
    if (isBare()) { bareCrown(g, r, X, G, 92, 1.1, [[56, 42, 34], [100, 80, 64], [146, 126, 106]], 8); return c; }
    const p = leafPal(PAL.list[shape], shape); [[-34, 0, 27, 26], [33, 3, 28, 24], [-12, -22, 30, 28], [16, -18, 26, 26], [0, 4, 40, 24]].forEach(([x, y, rx, ry]) => clump(g, r, X + x + (r() - 0.5) * 9, G - 28 + y, rx, ry, p, lit, 150, 3.6, y > 0 ? 0.12 : 0));
  } else {   // kámen: hranatý balvan z plošek, dole tráva
    const n = 7, pt = Array.from({ length: n }, (_, i) => { const a = Math.PI + i / (n - 1) * Math.PI; return [X + Math.cos(a) * (50 + r() * 14), G + Math.sin(a) * (46 + r() * 26)]; }), m = [X + (r() - 0.5) * 24, G - 28 - r() * 16];
    for (let i = 0; i + 1 < n; i++) { const [a, b] = [pt[i], pt[i + 1]], l = 0.5 + ((a[0] + b[0]) / 2 - X) / 60 * lit * 0.3 + (i > 1 && i < 4 ? 0.22 : 0) + (r() - 0.5) * 0.12; g.fillStyle = g.strokeStyle = tone([[62, 62, 60], [124, 122, 116], [186, 184, 174]], l); g.lineWidth = 1; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...m); if (i === 2 || i === 3) g.lineTo(m[0], G); g.closePath(); g.fill(); g.stroke(); }
    g.fillStyle = tone([[62, 62, 60], [124, 122, 116], [186, 184, 174]], 0.36); g.beginPath(); g.moveTo(...pt[0]); g.lineTo(...m); g.lineTo(...pt[n - 1]); g.lineTo(X + 40, G); g.lineTo(X - 40, G); g.fill();
    for (let i = 0; i < 46; i++) { const x = X - 58 + r() * 116; g.strokeStyle = tone(PAL.keř, 0.4 + r() * 0.45); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, G + 2); g.lineTo(x + (r() - 0.5) * 6, G - 4 - r() * 10); g.stroke(); }
  }
  return c;
}
// Obrázek pro danou výšku v bodech: zmenšené kopie po polovinách (bez blikání v dálce) a několik stupňů mlhy.
function picture(kind, shape, lit, px, fog) {
  const lv = px > 120 ? 0 : px > 60 ? 1 : px > 28 ? 2 : 3, fg = Math.min(12, Math.round(fog * 14)), key = kind + shape + lit + '_' + lv + '_' + fg; let c = cache.get(key); if (c) return c;
  if (fg) { const s = picture(kind, shape, lit, px, 0); c = mk(s.width, s.height); const g = c.getContext('2d'); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = fg / 14; g.fillStyle = FOG; g.fillRect(0, 0, c.width, c.height); }
  else if (!lv) c = paint(kind, shape, lit);
  else { const s = picture(kind, shape, lit, [0, 121, 61, 29][lv], 0); c = mk(s.width >> 1, s.height >> 1); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, c.width, c.height); }
  cache.set(key, c); return c;
}
// Předkreslí všechny druhy pro daný směr pohledu (při otevření kabiny), ať to za jízdy neškube.
export const litSide = cam => { const s = cam.rx * SUN[0] + cam.ry * SUN[1]; return s > 0.35 ? 1 : s < -0.35 ? -1 : 0; };
// Nové roční období: stromy se předkreslí po jednom za snímek a pak se vymění všechny najednou.
export function seasonTrees(cam) {
  if (shownLook === look.key) { next = null; return; }
  if (!next || next.key !== look.key) next = { key: look.key, map: new Map(), todo: [...SPECIES, 'keř', 'kámen'].flatMap(k => Array.from({ length: SHAPES }, (_, i) => [k, i])) };
  const q = next.todo.pop(), old = cache; if (q) { cache = next.map; picture(q[0], q[1], litSide(cam), 29, 0); cache = old; } else { cache = next.map; shownLook = look.key; next = null; }
}
export function warmTrees(cam) { if (shownLook !== look.key) { cache = new Map(); next = null; shownLook = look.key; }
  const l = litSide(cam); [...SPECIES, 'keř', 'kámen'].forEach(k => { for (let i = 0; i < SHAPES; i++) picture(k, i, l, 29, 0); }); }
// Druh stromu na poli: v lese se drží skupiny téhož druhu, výš v kopcích převládají smrky a borovice. h, h2 = náhodná čísla pole, grove = náhodné číslo skupiny, lev = výška terénu.
export function speciesOf(h, h2, grove, lev) { const g = h2 < 0.62 ? grove : h, up = Math.min(0.3, lev * 0.05); return g < 0.38 + up ? 'smrk' : g < 0.55 + up ? 'borovice' : g < 0.86 + up * 0.4 ? 'list' : 'briza'; }
const TALL = { smrk: 1.12, borovice: 1.06, list: 0.98, briza: 0.96 };
// Nakreslí předmět: sx, base = pata na obrazovce, p = kolik bodů má jedno pole, sc = velikost (1 = běžná), look = směr světla.
export function drawTree(g, kind, h, lit, sx, base, p, sc, fog) {
  const small = kind === 'keř' || kind === 'kámen', hgt = small ? (kind === 'keř' ? 0.62 : 0.5) * p * sc * H0 / W0 : TALL[kind] * p * sc, w = hgt * W0 / H0, c = picture(kind, (h * 997 | 0) % SHAPES, lit, hgt, fog);
  g.drawImage(c, sx - w / 2, base - hgt * (H0 - 4) / H0, w, hgt);
}
// Stín na zemi: elipsa protažená od slunce, přikrčená podle výšky očí (el = výška očí nad zemí v polích).
export function drawShade(g, cam, d, s, h, r, len, alpha) {
  const pt = q => { const D = d - (SUN[0] * cam.fx + SUN[1] * cam.fy) * q, S = s - (SUN[0] * cam.rx + SUN[1] * cam.ry) * q; return D < 0.2 ? null : [cam.W / 2 + S / D * cam.FL, cam.HZ + (cam.eye - h) / D * cam.FL, cam.FL / D, D]; }, m = pt(len * 0.5); if (!m) return;
  const a = pt(-r * 0.3), b = pt(len + r * 0.6); if (!a || !b) return; const dx = b[0] - a[0], dy = b[1] - a[1], ry = r * m[2] * Math.min(1, Math.max(0.05, (cam.eye - h) / m[3]));
  g.fillStyle = 'rgba(14,30,18,' + alpha.toFixed(2) + ')'; g.beginPath(); g.ellipse(m[0], m[1], Math.max(r * m[2] * 0.8, Math.hypot(dx, dy) / 2), Math.max(1, ry), Math.atan2(dy, dx) * (Math.abs(dx) > r * m[2] ? 1 : 0), 0, 7); g.fill();
}
