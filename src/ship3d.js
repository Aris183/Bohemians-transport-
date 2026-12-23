// Prostorové tvary lodí a přístavu z jednoduchých dílů (cab3d.js). Používá je 3D krajina (lab/world3d) i pohled z kabiny (cabview.js). Rozměry lodí jsou stejné jako ve 2D (SHIPS v shipart.js).
import { TILE_M, CARGO } from './config.js';
import { block, loft, post, deco, mark } from './cab3d.js';
import { DOORS } from './world.js';
import { SHIPS } from './shipart.js';
import { modelOf, capOf } from './trucks.js';

const T = TILE_M, PX = 0.612, cache = new Map(), once = (key, fn) => { let m = cache.get(key); if (!m) cache.set(key, m = fn()); return m; };   // PX = metrů na bod výšky 2D kresby
const done = (parts, a, l, h, extra = {}) => ({ parts, ha: a / 2 / T, hl: l / 2 / T, H: h / T, shadow: [-a / 2 / T, a / 2 / T, -l / 2 / T, l / 2 / T], ...extra });

function boat(m, col, lvl) {
  const p = [], W = m.W * T / 2, H = m.L * T / 2, F = m.fb * PX, sec = (w, z0, z1) => [[-w, z0], [-w, z1], [w, z1], [w, z0]];
  const hull = (a0, a1, blunt, c) => {
    const cut = blunt ? [[a0, 0.82], [a0 + 0.08, 1], [a1 - 0.05, 1], [a1, 0.86]] : [[a0, 0.7], [a0 + 0.08, 1], [a1 - 0.36, 1], [a1 - 0.16, 0.72], [a1 - 0.04, 0.28], [a1, 0.04]];
    for (let i = 1; i < cut.length; i++) { const [x0, w0] = cut[i - 1], [x1, w1] = cut[i], a = x0 * T, b = x1 * T; p.push(loft(a, sec(w0 * W * 0.96, -1.4, 0.6), b, sec(w1 * W * 0.96, -1.4, 0.6), m.band), loft(a, sec(w0 * W, 0.6, F), b, sec(w1 * W, 0.6, F), c), loft(a, sec(w0 * W * 0.84, F, F + 0.08), b, sec(w1 * W * 0.84, F, F + 0.08), m.deck)); }
  };
  if (m.tug) { const [e, s] = m.tug; hull(-m.L / 2, e, true, m.tugHull); hull(e + 0.03, s, true, m.hull); hull(s + 0.03, m.L / 2, true, m.hull); } else hull(-m.L / 2, m.L / 2, false, m.hull);
  (m.holds || []).forEach(([a, b]) => { const w = W * 0.62, x0 = a * T, x1 = b * T; p.push(block(x0, x1, -w, w, F, F + 1, '#6d7276', { top: '#2c3033' })); if (col && lvl) p.push(block(x0 + 0.4, x1 - 0.4, -w * 0.86, w * 0.86, F + 1, F + 1.2 + lvl * 0.7, col, { ta: [x0 + 1.2, x1 - 1.2], tl: [-w * 0.35, w * 0.35] })); });
  m.house.forEach(([a, b, w, z, h, c, roof], i) => { const q = w * T / 2, z0 = F + z * PX, z1 = z0 + h * PX, o = block(a * T, b * T, -q, q, z0, z1, c), n = Math.max(1, Math.round((b - a) / (m.win ? 0.1 : 0.2))); for (const s of ['left', 'right']) for (let j = 0; j < n; j++) deco(o, s, (j + 0.2) / n, (j + 0.75) / n, 0.35, 0.8, '#42606f'); if (!m.win) for (const s of ['front', 'back']) deco(o, s, 0.12, 0.88, 0.42, 0.82, '#3c5a6a'); p.push(o, block(a * T - 0.2, b * T + 0.2, -q - 0.15, q + 0.15, z1, z1 + 0.15, roof)); });
  let chimney = null; if (m.fun) { const [fa, fh, fr, fc, fs] = m.fun, z = F + 1.8, h = fh * PX; chimney = [fa * T, 0, z + h]; p.push(post(fa * T, 0, F, z + h * 0.62, fr * T, fc), post(fa * T, 0, z + h * 0.62, z + h * 0.8, fr * T * 1.03, fs), post(fa * T, 0, z + h * 0.8, z + h, fr * T, fc, { top: '#17181a' })); }
  if (m.paddle) for (const s of [-1, 1]) { const l0 = s * W * 0.95, l1 = s * (W + 1.1), arc = l => Array.from({ length: 9 }, (_, i) => [Math.cos(Math.PI * i / 8) * 2.1, l, Math.sin(Math.PI * i / 8) * 4.2]), A = arc(1); for (let i = 1; i < 9; i++) { const x0 = A[i][0], x1 = A[i - 1][0], zt = Math.min(A[i][2], A[i - 1][2]); p.push(block(x0, x1, Math.min(l0, l1), Math.max(l0, l1), 0, Math.max(zt, 0.4), i % 2 ? '#eef0ed' : '#dfe3e0')); } }
  if (m.mast) p.push(post(m.mast * T, 0, F, F + 6, 0.12, '#6a6256'));
  if (m.flag) p.push(post(-H + 0.7, 0, F, F + 4.6, 0.08, '#7a7266'), block(-H - 1.1, -H + 0.6, -0.04, 0.04, F + 3.9, F + 4.5, '#f4f4f0'), block(-H - 1.1, -H + 0.6, -0.04, 0.04, F + 3.3, F + 3.9, '#d0332a'),
    ...[0.85, 0.57, 0.28].map((l, i) => block(-H + 0.6 - l, -H + 0.6, -0.07, 0.07, F + 3.9 - 0.2 * (i + 1), F + 3.9 + 0.2 * (i + 1), '#23468c')));   // modrý klín ze tří stupňů: čím blíž k žerdi, tím vyšší
  return done(p, m.L * T, m.W * T, F + 9, { len: m.L, deep: -lvl * F * 0.12, chimney });
}
// Tvar lodi k podle modelu, nákladu a naplnění (0 až 3); deep = o kolik metrů leží níž.
export function boatModel(k) { const v = modelOf(k), c = k.type === 'bus' ? null : CARGO[k.cargo], lvl = k.type === 'bus' ? 0 : Math.ceil(3 * Math.min(1, (k.load || 0) / (capOf(k) || 1))); return once(v.look + (c && lvl ? k.cargo + lvl : 0), () => boat(SHIPS[v.look], c && (c.top || c.color), lvl)); }

// Přístav 2×2: [podél břehu, od pevniny k vodě, tvar, plochý]. Osa a je podél břehu, l míří k vodě; rozmístění jako portArt ve 2D. Plochý = podlaha, pohled z kabiny ji vynechá.
const parts = () => once('port', () => {
  const ware = block(-7.2, 7.2, -4.8, 4.8, 0, 6.2, '#b0634a'), hut = block(-2.4, 2.4, -3.2, 3.2, 0, 4.3, '#e8dcb8'), S = ['left', 'right'];
  S.forEach(s => { [-4.6, 0, 4.6].forEach(x => mark(ware, s, x - 1.3, x + 1.3, 0, 4, '#4d3a2c')); deco(ware, s, 0, 1, 0.8, 0.87, '#e6dcc4'); mark(hut, s, -1.8, -0.4, 1.5, 3.2, '#5a7f92'); mark(hut, s, 0.6, 1.8, 0, 3, '#5a4030'); }); ['front', 'back'].forEach(s => { mark(hut, s, -2.2, -0.5, 1.5, 3.2, '#4a6b7c'); mark(hut, s, 0.5, 2.2, 1.5, 3.2, '#4a6b7c'); });
  const roof = block(-7.6, 7.6, -5.3, 5.3, 6.2, 10.6, '#5c626b', { end: '#a85c45', tl: [0, 0] }), Y = '#d8a42a', bolls = [-10.6, -3.6, 3.6, 10.6].map(a => post(a, 3.6, 0.9, 1.7, 0.35, '#2c2e31'));
  const legs = [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]].map(([a, l]) => block(a - 0.18, a + 0.18, l - 0.18, l + 0.18, 1.8, 10.5, Y, { ta: [a * 0.45 - 0.15, a * 0.45 + 0.15], tl: [l * 0.45 - 0.15, l * 0.45 + 0.15] }));
  const jib = loft(-2, [[-0.4, 12.4], [-0.4, 13], [0.4, 13], [0.4, 12.4]], 8, [[1.6, 17.4], [1.6, 17.8], [2, 17.8], [2, 17.4]], Y);   // rameno šikmo podél břehu a nad vodu
  return [[1, 0.6, done([block(-11.9, 11.9, -7.2, 7.2, -0.3, 0.14, '#aba38f')], 24, 14.4, 0.2), 1], [1, 1.6, done([block(-12, 12, -4.8, 4.8, -3.2, 0.9, '#8f8a7e', { top: '#c2bcae' }), ...bolls], 24, 9.6, 1.7), 1],
    [0.7, 0.52, done([ware, roof], 15, 10.6, 10.6)], [1.68, 0.47, done([hut, block(-2.9, 2.9, -3.7, 3.7, 4.3, 5.1, '#a85a44', { bottom: true })], 5.8, 7.4, 5.1)],
    [1.46, 1.5, done([block(-1.7, 1.7, -1.7, 1.7, 0.9, 1.9, '#6a7076'), ...legs, block(-1.3, 1.3, -1.1, 1.1, 10.4, 12.9, '#c23a2e'), jib, block(7.7, 7.8, 1.7, 1.8, 10, 17.4, '#3a3d40'), block(7.3, 8.2, 1.3, 2.2, 9.2, 10, '#3a3d40')], 10, 4, 17.8)],
    [0.42, 1.36, done([block(-1.5, 1.5, -1.4, 1.4, 0.9, 3.2, '#b0803f'), block(-1.1, 0.7, -0.9, 0.9, 3.2, 4.8, '#96683a')], 3, 2.8, 4.8)]];
});
// Díly přístavu st na mapě: [x, y (pole), natočení, tvar, plochý].
export function portParts(st) { const [dx, dy] = DOORS[st.face], ang = Math.atan2(dy, dx) - Math.PI / 2; return parts().map(([u, v, md, flat]) => { const w = dx + dy > 0 ? v : 2 - v; return [st.x + (dx ? w : u), st.y + (dx ? u : w), ang, md, !!flat]; }); }
