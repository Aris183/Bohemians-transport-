// Prostorové modely lodí: trup s přídí a zádí, paluba, zábradlí, kormidelna, komín, světla, záchranné kruhy, kotva a náklad podle zboží. Pro 3D krajinu, náhled v depu i pohled z kabiny.
// Souřadnice v metrech: a dopředu, l vpravo, z nad hladinou prázdné lodi (cab3d.js). Loď se skládá z dílů (boatParts), které se ve 3D krajině pohybují zvlášť:
// čluny tlačné soupravy se v zatáčce ohýbají v kloubech, vysoký komín se před mostem sklápí dozadu a kolesa parníku se točí.
import { TILE_M, CARGO } from './config.js';
import { block, loft, post, deco, part, tube } from './cab3d.js';
import { modelOf, capOf } from './trucks.js';

const T = TILE_M, cache = new Map(), once = (key, fn) => { let m = cache.get(key); if (!m) cache.set(key, m = fn()); return m; };
const F = 1.6, WL = 0.4, GLASS = '#3d5b6b', ROPE = '#c8b078';   // výška boku nad vodou, čára ponoru

// ---------- díly ----------
// Trup z řezů st = [[a, šířka paluby, zdvih boku, a dole, šířka na vodě], …] od zádi k přídi. c = { hull, band, deck, line, rim }
function hull(p, st, c) {
  const top = q => F + (q[2] || 0), side = [], band = [], lid = [], deck = [], n = st.length, W = q => q[4] ?? q[1] * 0.94, A = q => q[3] ?? q[0];
  const mid = q => { const t = (top(q) - WL) / (top(q) + 1.1); return A(q) + (q[0] - A(q)) * (1 - t) * 0.6; };   // kde řez protíná čáru ponoru
  for (let i = 0; i + 1 < n; i++) {
    const q = st[i], r = st[i + 1]; for (const s of [-1, 1]) {
      side.push({ name: s < 0 ? 'left' : 'right', c: c.hull, v: [[mid(q), s * W(q), WL], [mid(r), s * W(r), WL], [r[0], s * r[1], top(r)], [q[0], s * q[1], top(q)]] });
      band.push({ c: c.band, v: [[A(q), s * W(q) * 0.9, -1.1], [A(r), s * W(r) * 0.9, -1.1], [mid(r), s * W(r), WL], [mid(q), s * W(q), WL]] });
    }
    lid.push({ c: c.rim || c.hull, v: [[q[0], -q[1], top(q)], [r[0], -r[1], top(r)], [r[0], r[1], top(r)], [q[0], q[1], top(q)]] });
    const d = x => Math.max(0.02, x[1] - 0.17), e = (x, end) => x[0] + (end === 0 ? 0.17 : end === n - 1 ? -0.3 : 0); deck.push({ c: c.deck, v: [[e(q, i), -d(q), top(q) + 0.03], [e(r, i + 1), -d(r), top(r) + 0.03], [e(r, i + 1), d(r), top(r) + 0.03], [e(q, i), d(q), top(q) + 0.03]] });
  }
  for (const [q, k] of [[st[0], 0], [st[n - 1], 1]]) if (q[1] > 0.2) { side.push({ name: k ? 'front' : 'back', c: c.hull, v: [[mid(q), -W(q), WL], [mid(q), W(q), WL], [q[0], q[1], top(q)], [q[0], -q[1], top(q)]] }); band.push({ c: c.band, v: [[A(q), -W(q) * 0.9, -1.1], [A(q), W(q) * 0.9, -1.1], [mid(q), W(q), WL], [mid(q), -W(q), WL]] }); }
  const S = part(side); if (c.line) S.faces.forEach(f => f.dec.push({ v: [0, 1, 1, 0].map((u, i) => { const v = i < 2 ? 0.74 : 0.84; return [0, 1, 2].map(k => (f.v[0][k] * (1 - u) + f.v[1][k] * u) * (1 - v) + (f.v[3][k] * (1 - u) + f.v[2][k] * u) * v); }), c: [1, 3, 5].map(i => parseInt(c.line.slice(i, i + 2), 16)), fine: false, glow: false, lift: 0 }));
  p.push(part(band), S, part(lid, { up: 1 }), part(deck, { up: 1 })); p.hull = S;
}
const bar = (a0, a1, l0, l1, z0, z1, c, o = {}) => block(a0, a1, l0, l1, z0, z1, c, { fine: true, ...o });
// Zábradlí podél boku (l = vzdálenost od osy) mezi a0 a a1, na obou stranách; o.back / o.front = i napříč.
function rail(p, a0, a1, l, z, o = {}) {
  const c = o.c || '#eef0ee', h = o.h || 0.95, n = Math.max(1, Math.round((a1 - a0) / 1.5)), w = 0.035;
  for (const s of [-1, 1]) { for (const q of [0.5, 1]) p.push(bar(a0, a1, s * l - w, s * l + w, z + h * q - w, z + h * q + w, c)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push(bar(a - w, a + w, s * l - w, s * l + w, z, z + h, c)); } }
  for (const a of [o.back && a0, o.front && a1]) if (a !== undefined && a !== false && a !== null) for (const q of [0.5, 1]) p.push(bar(a - w, a + w, -l, l, z + h * q - w, z + h * q + w, c));
}
// Kruh na stěně dílu: oranžový s bílým středem.
function ringOn(b, side, u, v, r) { const d = b.dim, W = d.a1 - d.a0, H = d.z1 - d.z0, k = (q, c, lift) => deco(b, side, u - q / W, u + q / W, v - q / H, v + q / H, c, { round: 1, fine: 1, lift }); k(r, '#e4571f', 0.02); k(r * 0.52, '#f1f0ea', 0.04); }
// Nástavba s okny a střechou s přesahem. o: n = počet oken na boku, v = [spodek, vršek okna], front = čelní okna, door, ring (na kterém místě), over = přesah střechy
function house(p, a0, a1, w, z0, h, col, roof, o = {}) {
  const b = block(a0, a1, -w, w, z0, z0 + h, col), n = o.n ?? Math.max(1, Math.round((a1 - a0) / 1.4)), [v0, v1] = o.v || [0.42, 0.8], ov = o.over ?? 0.18, g = o.glass || GLASS;
  for (const s of ['left', 'right']) { for (let i = 0; i < n; i++) if (i !== o.door) deco(b, s, (i + (o.round ? 0.3 : 0.14)) / n, (i + (o.round ? 0.3 + 0.4 * n * h * (v1 - v0) / (a1 - a0) : 0.86)) / n, v0, v1, g, o.round ? { round: 1 } : {}); if (o.door !== undefined) deco(b, s, (o.door + 0.22) / n, (o.door + 0.78) / n, 0, 0.86, o.doorCol || '#7a5a3a'); if (o.ring !== undefined) ringOn(b, s, o.ring, 0.42, 0.33); }
  if (o.front !== 0) { const m = o.front || 3; for (let i = 0; i < m; i++) deco(b, 'front', (i + 0.1) / m, (i + 0.9) / m, v0, v1, g); } if (o.back) deco(b, 'back', 0.36, 0.64, 0, 0.86, o.doorCol || '#7a5a3a'); else if (o.back !== 0) deco(b, 'back', 0.15, 0.85, v0, v1, g);
  p.push(b, block(a0 - ov, a1 + ov * (o.visor || 1), -w - ov, w + ov, z0 + h, z0 + h + 0.13, roof, { bottom: true })); return b;
}
// Komín stojící v počátku dílu (sklápí se kolem paty).
const stack = (h, r, c, band, o = {}) => { const p = [post(0, 0, 0, h * 0.66, r, c, { n: 10 }), post(0, 0, h * 0.66, h * 0.82, r * 1.02, band, { n: 10 }), post(0, 0, h * 0.82, h, r, c, { n: 10, top: '#141517' }), post(0, 0, h - 0.14, h, r * 1.16, o.cap || '#1b1c1e', { n: 10, fine: true })]; if (o.whistle) p.push(bar(r, r + 0.09, -0.05, 0.05, 0, h * 0.72, '#c8a24a')); return p; };
const lamp = (p, a, l, z, c) => p.push(bar(a - 0.1, a + 0.1, l - 0.09, l + 0.09, z, z + 0.24, c));
// Poziční světla na bocích kormidelny (vlevo červené, vpravo zelené).
const lights = (p, a, w, z) => { for (const s of [-1, 1]) { p.push(bar(a - 0.3, a + 0.16, s * w - 0.04, s * w + 0.04, z - 0.1, z + 0.34, '#2a2d30')); lamp(p, a, s * (w + 0.12), z, s < 0 ? '#e8291f' : '#18b04a'); } };
function mast(p, a, z0, h, c = '#5f574b', o = {}) { p.push(post(a, 0, z0, z0 + h, 0.09, c, { n: 6, r1: 0.05 }), bar(a - 0.04, a + 0.04, -0.7, 0.7, z0 + h * 0.78, z0 + h * 0.78 + 0.07, c)); lamp(p, a + 0.14, 0, z0 + h * 0.86, '#fff6d8'); if (o.boom) p.push(loft(a + 0.1, [[-0.07, z0 + 0.7], [-0.07, z0 + 0.84], [0.07, z0 + 0.84], [0.07, z0 + 0.7]], a - o.boom, [[-0.05, z0 + h * 0.62], [-0.05, z0 + h * 0.62 + 0.1], [0.05, z0 + h * 0.62 + 0.1], [0.05, z0 + h * 0.62]], c)); }
// Kotva na boku přídě, vrátek a pachata (dvojice sloupků na lana).
function bowGear(p, a, w, z, col = '#25272a') { for (const s of [-1, 1]) { const l = s * (w - 0.1); p.push(bar(a - 0.06, a + 0.06, l - 0.06, l + 0.06, z - 1.05, z - 0.3, col), bar(a - 0.3, a + 0.3, l - 0.07, l + 0.07, z - 1.12, z - 0.98, col)); } }
const winch = (p, a, z) => p.push(tube(a - 0.24, a + 0.24, 0, z + 0.3, 0.24, '#5c6268', { n: 8, fine: true }), bar(a - 0.3, a + 0.3, -0.42, -0.3, z, z + 0.5, '#33373b'), bar(a - 0.3, a + 0.3, 0.3, 0.42, z, z + 0.5, '#33373b'));
const bollards = (p, list, l, z) => { for (const a of list) for (const s of [-1, 1]) p.push(bar(a - 0.24, a - 0.08, s * l - 0.08, s * l + 0.08, z, z + 0.36, '#2a2c2f'), bar(a + 0.08, a + 0.24, s * l - 0.08, s * l + 0.08, z, z + 0.36, '#2a2c2f')); };
const fenders = (p, list, w) => { for (const a of list) for (const s of [-1, 1]) p.push(tube(a - 0.3, a + 0.3, s * (w + 0.1), 0.95, 0.15, '#1c1d1f', { n: 6, fine: true })); };
function flag(p, a, z) { p.push(bar(a - 0.03, a + 0.03, -0.03, 0.03, z, z + 2.1, '#8a8274'), bar(a - 1.15, a - 0.03, -0.02, 0.02, z + 1.7, z + 2.05, '#f4f4f0'), bar(a - 1.15, a - 0.03, -0.02, 0.02, z + 1.35, z + 1.7, '#d0332a'), ...[0.55, 0.36, 0.18].map((l, i) => bar(a - 0.03 - l, a - 0.03, -0.035, 0.035, z + 1.7 - 0.115 * (i + 1), z + 1.7 + 0.115 * (i + 1), '#23468c'))); }

// ---------- náklad ----------
const HEAP = ['coal', 'stone', 'sand', 'grain', 'ore', 'hops'], TANK = ['water', 'beer', 'wine', 'fuel'];
// Nákladový prostor s obrubou; lvl 0 až 3 = jak je plný.
function hold(p, a0, a1, w, id, lvl) {
  const z = F + 0.03, H = 0.62, c = id && CARGO[id], body = block(a0, a1, -w, w, z, z + H, '#5d646a', { top: '#3b4147' }); deco(body, 'top', 0.03, 0.97, 0.06, 0.94, lvl ? '#24282c' : '#2a2f33'); for (const s of ['left', 'right']) { const n = Math.round((a1 - a0) / 1.2); for (let i = 1; i < n; i++) deco(body, s, i / n - 0.012, i / n + 0.012, 0, 1, '#464c52', { fine: 1 }); } p.push(body); if (!c || !lvl) return;
  const top = z + H, L = a1 - a0 - 0.5, b0 = a0 + 0.25, l = w * 0.9;
  if (HEAP.includes(id)) { const n = Math.max(1, Math.round(L / 2.7)), s = L / n, h = 0.25 + lvl * 0.42, dark = c.color; for (let i = 0; i < n; i++) { const x = b0 + i * s, e = 0.86 + (i * 37 % 10) / 50; p.push(block(x, x + s, -l, l, top - 0.05, top + h * 0.45, dark, { ta: [x + (i ? 0.02 : 0.35), x + s - (i < n - 1 ? 0.02 : 0.35)], tl: [-l * 0.74, l * 0.74], top: c.top }), block(x + 0.1, x + s - 0.1, -l * 0.72, l * 0.72, top + h * 0.4, top + h * e, c.top, { ta: [x + s * 0.36, x + s * 0.64], tl: [-l * 0.16, l * 0.16], side: dark })); } }
  else if (id === 'wood') { const n = Math.max(1, Math.floor(L / 4.4)), s = L / n; for (let i = 0; i < n; i++) for (let r = 0; r < lvl; r++) { const m = 5 - r, q = l / 5.2; for (let j = 0; j < m; j++) p.push(tube(b0 + i * s + 0.12 + (j % 2) * 0.12, b0 + i * s + s - 0.16 - (j % 3) * 0.08, (j - (m - 1) / 2) * q * 2, top + q * (0.85 + r * 1.7), q * 0.96, (i + j + r) % 2 ? '#7d5230' : '#8b5e38', { n: 6, end: '#d8b27c' })); } }
  else if (TANK.includes(id)) {
    if (id === 'water' || id === 'fuel') { const n = Math.max(1, Math.round(L / 3.4)), s = L / n; for (let i = 0; i < n; i++) if (i < Math.ceil(n * lvl / 3)) { const x = b0 + i * s; p.push(tube(x + 0.12, x + s - 0.12, 0, top + l * 0.5, l * 0.62, id === 'fuel' ? '#d5dade' : '#4d8fc4', { n: 10, end: id === 'fuel' ? '#e6c33a' : '#77b3de' }), bar(x + s / 2 - 0.2, x + s / 2 + 0.2, -0.2, 0.2, top + l * 1.1, top + l * 1.25, '#5a6066')); } }
    else { const n = Math.max(1, Math.floor(L / 0.85)), s = L / n; for (let i = 0; i < n; i++) for (const j of lvl > 1 ? [-1, 0, 1] : [i % 2 ? -1 : 1]) p.push(post(b0 + (i + 0.5) * s, j * l * 0.62, top - 0.1, top + 0.75, 0.33, (i + j) % 2 ? c.color : c.top, { n: 7, top: c.top })); }
  } else { const n = Math.max(1, Math.round(L / 1.7)), s = L / n, tall = id === 'steel' ? 0.3 : 0.55; for (let i = 0; i < n; i++) for (const j of [-1, 1]) for (let r = 0; r < lvl; r++) { if (r === lvl - 1 && (i * 7 + (j > 0 ? 3 : 0)) % 5 === 0 && lvl < 3) continue; const x = b0 + i * s, t = (i + j + r) % 2; p.push(block(x + 0.06, x + s - 0.06, j < 0 ? -l : 0.05, j < 0 ? -0.05 : l, top + r * tall, top + (r + 1) * tall - 0.04, t ? c.color : c.top, { top: t ? c.top : c.color })); } }
}

// ---------- lodě ----------
// Každá loď vrací díly { parts, at: [a, z] místo na trupu, role: body | stack | wheel, joint: [kloub na trupu, kloub v dílu, strana] }.
const ship = {
  // Nákladní parník z Labe: černý trup, kormidelna za komínem uprostřed, stěžeň s ráhnem nad prostorem.
  parni(id, lvl) {
    const p = [], c = { hull: '#2b2e33', band: '#8f3226', deck: '#9a7a52', line: '#e8e2d0', rim: '#3a3e44' };
    hull(p, [[-10.2, 0.75, 0.35, -8.9, 0.25], [-9.6, 1.35, 0.25, -8.8, 1.1], [-8, 1.8, 0.05], [4.5, 1.8, 0], [7.3, 1.62, 0.12, 7.1, 1.4], [9.2, 0.95, 0.42, 8.7, 0.6], [10.2, 0.06, 0.7, 9.2, 0.04]], c);
    hold(p, 1, 8, 1.2, id, lvl);
    house(p, -8.2, -5.4, 1.3, F, 1.9, '#c9b48a', '#6a4a30', { n: 3, round: 1, door: 1, front: 0, back: 1 }); const e = block(-5.3, -2.7, -1.15, 1.15, F, F + 1.1, '#7c6a4e', { top: '#5a4a38' }); deco(e, 'top', 0.2, 0.8, 0.2, 0.8, '#39434b', { fine: 1 }); p.push(e, post(-3.1, 0.72, F + 1.1, F + 1.9, 0.16, '#b98a3a', { n: 6, fine: true }));
    house(p, -2.6, -0.6, 1.2, F, 1.4, '#e6e0cf', '#b9a078', { n: 2, round: 1, front: 0, back: 0, over: 0.3 }); house(p, -2.4, -0.9, 1.02, F + 1.53, 1.75, '#e6e0cf', '#5a4030', { n: 2, front: 3, ring: 0.24, v: [0.45, 0.84], over: 0.28 }); lights(p, -1.15, 1.1, F + 2.1);
    p.push(post(-4.3, 0, F + 1.05, F + 2.65, 0.52, '#232528', { n: 10 })); mast(p, 0.4, F, 4.4, '#7a5c3c', { boom: -4.6 }); rail(p, -9.6, -5.3, 1.5, F + 0.1, { c: '#d8d2c2', back: 1 }); bowGear(p, 8.7, 1.12, F + 0.4); winch(p, 8.7, F + 0.3); bollards(p, [-8.9], 1.05, F + 0.2); fenders(p, [-4, 2, 6], 1.72); flag(p, -9.7, F + 0.35);
    return [{ parts: p, role: 'body' }, { parts: stack(4, 0.48, '#232528', '#b8372a', { whistle: 1 }), at: [-4.3, F + 2.65], role: 'stack', tall: 1 }];
  },
  // Motorová nákladní loď z 50. let: obytná nástavba a kormidelna na zádi, dlouhé jícny, sklopný stěžeň na přídi.
  motor(id, lvl) {
    const p = [], c = { hull: '#28506e', band: '#a8382c', deck: '#7f8488', line: '#e9ecec' };
    hull(p, [[-10.8, 1.25, 0.25, -9.7, 0.7], [-10.2, 1.72, 0.18, -9.5, 1.5], [-9, 1.92, 0.05], [6.6, 1.92, 0], [8.9, 1.6, 0.2, 8.6, 1.35], [10.2, 0.8, 0.5, 9.7, 0.5], [10.8, 0.08, 0.7, 10, 0.05]], c);
    hold(p, -4.2, 1.5, 1.45, id, lvl); hold(p, 2.1, 7.6, 1.45, id, lvl);
    house(p, -9.8, -5, 1.5, F, 1.9, '#eceae2', '#d4d2c8', { n: 5, round: 1, door: 3, doorCol: '#8a5a38', front: 2, ring: 0.5, over: 0.24 }); house(p, -7.6, -5.4, 1.28, F + 2.03, 1.9, '#eceae2', '#3f6a86', { n: 2, v: [0.42, 0.88], over: 0.3, visor: 1.6 }); lights(p, -6, 1.4, F + 2.7);
    rail(p, -10, -7.8, 1.6, F + 2.03, { back: 1 }); rail(p, 7.8, 8.7, 1.42, F + 0.12); p.push(post(-6.2, 0, F + 4.06, F + 4.6, 0.05, '#8a9096', { n: 4, fine: true }), bar(-6.5, -5.9, -0.5, 0.5, F + 4.42, F + 4.52, '#c9ced2')); mast(p, 8.2, F + 0.1, 3.4, '#d9d5c8'); bowGear(p, 9.5, 1.32, F + 0.5); winch(p, 9.3, F + 0.4); bollards(p, [-10, 7.9], 1.4, F + 0.2); fenders(p, [-7, -1, 5], 1.86); flag(p, -10.4, F + 0.25);
    p.push(loft(-9.6, [[-0.4, F + 2.35], [-0.4, F + 2.7], [0.4, F + 2.7], [0.4, F + 2.35]], -8.2, [[-0.55, F + 2.35], [-0.55, F + 2.9], [0.55, F + 2.9], [0.55, F + 2.35]], '#c8cdd0', { fine: true }));   // záchranný člun na kolébce
    return [{ parts: p, role: 'body' }, { parts: stack(1.7, 0.42, '#28506e', '#e0b030'), at: [-8.6, F + 2.1], role: 'stack', fix: 1 }];
  },
  // Tlačná souprava: tlačný remorkér s vysokou kormidelnou a dva čluny, mezi nimi lana. Střední člun drží směr lodi, krajní díly se ohýbají v kloubech.
  tlacny(id, lvl) {
    const c = { hull: '#3f5142', band: '#24272a', deck: '#7d8285', line: '#aeb8a8' }, box = (L, bow) => { const h = L / 2, p = []; hull(p, bow ? [[-h, 2.05, 0], [h - 2.6, 2.1, 0, h - 3], [h - 0.7, 1.85, 0.2, h - 2.6, 1.75], [h, 1.45, 0.34, h - 2.1, 1.35]] : [[-h, 2, 0, -h + 0.5], [h, 2.05, 0]], c); hold(p, -h + 0.7, h - (bow ? 2 : 0.7), 1.72, id, lvl); bollards(p, [-h + 0.35, h - (bow ? 1.4 : 0.35)], 1.7, F + 0.05); return p; };
    const A = box(8.7), B = box(8.2, true); winch(B, 3.2, F + 0.3); bowGear(B, 3.35, 1.92, F + 0.3); lamp(B, 3.8, 0, F + 0.4, '#fff6d8'); B.push(bar(3.78, 3.86, -0.04, 0.04, F + 0.3, F + 1.5, '#d9d5c8')); lamp(B, 3.82, 0, F + 1.5, '#fff6d8');
    const p = [], t = { hull: '#1f4f8a', band: '#8f3226', deck: '#6f7478', line: '#f0f0ec' }; hull(p, [[-2.85, 1.5, 0.12, -2.2, 1], [-2.3, 1.95, 0.06, -2, 1.7], [2.5, 1.95, 0], [2.75, 1.8, 0]], t);
    for (const s of [-1, 1]) p.push(block(2.65, 3, s * 1.1 - 0.28, s * 1.1 + 0.28, 0.3, F + 1, '#23272b'));   // tlačné opěry
    house(p, -2.1, 1.7, 1.55, F, 1.85, '#f0f0ec', '#d2d3cc', { n: 4, round: 1, door: 2, doorCol: '#1f4f8a', front: 3, ring: 0.36, over: 0.2 }); house(p, -0.5, 1.5, 1.3, F + 1.98, 1.95, '#f0f0ec', '#c23a2e', { n: 2, v: [0.4, 0.88], over: 0.3, visor: 1.5 }); lights(p, 0.8, 1.42, F + 2.7);
    rail(p, -2.2, -0.6, 1.6, F + 1.98, { back: 1 }); bollards(p, [2.2], 1.65, F + 0.05); fenders(p, [-1, 1.2], 1.9); p.push(bar(0.4, 0.5, -0.05, 0.05, F + 4, F + 4.4, '#8a9096'), bar(0.2, 0.7, -0.6, 0.6, F + 4.3, F + 4.4, '#d5d9dc')); lamp(p, 0.45, 0, F + 4.4, '#fff6d8'); flag(p, -2.5, F + 0.15);
    for (const s of [-1, 1]) for (const [a0, l0, z0, a1, l1] of [[2.2, 1.66, F + 0.34, 3.6, 1.66], [2.2, 1.66, F + 0.28, 3.75, 0.7]]) p.push(rope(a0, s * l0, z0, a1, s * l1, F + 0.3));   // lana od remorkéru k člunu
    for (const s of [-1, 1]) B.push(rope(-3.75, s * 1.7, F + 0.36, -4.95, s * 1.7, F + 0.36), rope(-3.75, s * 1.7, F + 0.28, -4.95, -s * 0.6, F + 0.3));   // a mezi čluny
    return [{ parts: A, role: 'body', shift: -1.25 }, { parts: B, role: 'front', at: [3.28, 0], own: -4.3 }, { parts: p, role: 'tail', at: [-5.72, 0], own: 3.1 }, { parts: stack(1.9, 0.34, '#1f4f8a', '#e0b030'), at: [-1.4, F + 1.95], role: 'stack', on: 2, fix: 1 }];
  },
  // Kolesový parník: bílý trup, dlouhý salón, dřevěná horní paluba s kapitánským můstkem, kolesníky a vysoký sklopný komín.
  kolesovy() {
    const p = [], c = { hull: '#f0f2ef', band: '#a8382c', deck: '#c79a62', line: '#b5402e' };
    hull(p, [[-10.8, 0.5, 0.35, -9.6, 0.15], [-10, 1.1, 0.22, -9.2, 0.85], [-7.6, 1.56, 0.04], [6, 1.56, 0], [8.8, 1.05, 0.2, 8.5, 0.8], [10.2, 0.4, 0.5, 9.8, 0.24], [10.8, 0.05, 0.75, 10.4, 0.03]], c);
    house(p, -7.6, 6, 1.28, F, 1.75, '#f4f2ea', '#c99f68', { n: 14, v: [0.36, 0.84], door: 7, doorCol: '#8a5a30', front: 2, over: 0.26 });
    const D = F + 1.88; rail(p, -7.7, 6.1, 1.5, D, { c: '#f4f2ea', back: 1, front: 1 }); house(p, -2.6, -0.9, 0.95, D, 1.75, '#b98a52', '#efe9da', { n: 2, over: 0.2 }); house(p, 2.2, 3.8, 1, D, 1.95, '#c2955c', '#efe9da', { n: 2, v: [0.44, 0.88], ring: 0.24, over: 0.28, visor: 1.5 }); lights(p, 3.5, 1.1, D + 0.8);
    for (let i = 0; i < 5; i++) { const a = -7 + i * 0.86; p.push(bar(a - 0.18, a + 0.18, -1, -0.2, D, D + 0.42, '#a8743c'), bar(a - 0.18, a + 0.18, 0.2, 1, D, D + 0.42, '#a8743c')); }   // lavice
    const zA = D + 2.05; p.push(block(-7.4, -3.2, -1.42, 1.42, zA, zA + 0.08, '#f3ead2', { bottom: '#d9cfb4', tl: [-1.3, 1.3] })); for (const a of [-7.3, -5.3, -3.3]) for (const s of [-1, 1]) p.push(bar(a - 0.04, a + 0.04, s * 1.36 - 0.04, s * 1.36 + 0.04, D, zA, '#e8e2d2'));   // plachta nad zádí
    p.push(post(0.5, 0, D, D + 2.3, 0.5, '#e9dfb8', { n: 10 })); mast(p, 7.4, F, 4.4, '#a87a48'); bowGear(p, 9.1, 0.98, F + 0.5); winch(p, 8.6, F + 0.2); bollards(p, [-8.6, 7.4], 1, F + 0.15); flag(p, -10.2, F + 0.3);
    for (const s of [-1, 1]) {   // kolesník: půlkruhová skříň s vějířem a zdobeným nápisem
      const l0 = s * 1.5, l1 = s * 2.62, n = 10, R = 2.15, z0 = 0.55, arc = (r, l) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(Math.PI * i / n) * r, l, z0 + Math.sin(Math.PI * i / n) * r]), o = arc(R, l1), q = arc(R, l0), f = [{ name: 'out', c: '#f0f2ef', v: o }]; for (let i = 0; i < n; i++) f.push({ c: '#e2e5e1', v: [q[i], q[i + 1], o[i + 1], o[i]] }); const box = part(f), face = box.faces[0], add = (v, col, lift, fine = true) => face.dec.push({ v: v.map(x => x.map(y => y / T)), c: [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)), fine, glow: false, lift });
      for (let i = 1; i < 8; i++) { const t = Math.PI * i / 8, u = Math.cos(t), v = Math.sin(t), w = 0.09; add([[u * 0.62 - v * w * 0.5, l1, z0 + v * 0.62 + u * w * 0.5], [u * 1.8 - v * w, l1, z0 + v * 1.8 + u * w], [u * 1.8 + v * w, l1, z0 + v * 1.8 - u * w], [u * 0.62 + v * w * 0.5, l1, z0 + v * 0.62 - u * w * 0.5]], '#b5402e', 0.01, false); }
      add(arc(0.5, l1), '#c8a24a', 0.015, false); add([[-0.8, l1, z0 - 0.02], [0.8, l1, z0 - 0.02], [0.8, l1, z0 + 0.22], [-0.8, l1, z0 + 0.22]], '#23468c', 0.03); p.push(box, block(-3.1, 3.1, Math.min(l0, l1), Math.max(l0, l1), F - 0.14, F, '#c79a62', { bottom: true }));
    }
    const wheel = []; for (const s of [-1, 1]) { const l0 = s * 1.62, l1 = s * 2.5; for (let i = 0; i < 8; i++) { const t = Math.PI / 4 * i + 0.2, u = Math.cos(t), v = Math.sin(t), P = (r, w) => [u * r - v * w, v * r + u * w]; const [a, b, d, e] = [P(1.12, -0.06), P(1.8, -0.06), P(1.8, 0.06), P(1.12, 0.06)]; wheel.push(part([[l0, 'x'], [l1, 'y']].map(([l]) => ({ c: '#8a2c22', v: [a, b, d, e].map(q => [q[0], l, q[1]]) })).concat([[a, b], [b, d], [d, e], [e, a]].map(([q, r]) => ({ c: '#b5402e', v: [[q[0], l0, q[1]], [r[0], l0, r[1]], [r[0], l1, r[1]], [q[0], l1, q[1]]] })))), bar(-0.06 * 1, 0.06, l0, l0 + s * 0.06, 0, 0.12, '#444')); } }
    return [{ parts: p, role: 'body' }, { parts: stack(4.3, 0.46, '#e9dfb8', '#26272a', { whistle: 1 }), at: [0.5, D + 2.3], role: 'stack', tall: 1 }, { parts: wheel.filter(q => !q.fine), at: [0, 0.45], role: 'wheel' }];
  },
  // Osobní motorová loď: prosklený salón, krytá a otevřená horní paluba, kormidelna vpředu.
  vyletni() {
    const p = [], c = { hull: '#f4f6f7', band: '#2a62a8', deck: '#c9b48a', line: '#2a62a8' };
    hull(p, [[-10.2, 1.5, 0.1, -9.4, 1], [-9.6, 1.82, 0.05, -9.2, 1.6], [5.4, 1.92, 0], [8, 1.5, 0.15, 7.7, 1.25], [9.6, 0.72, 0.45, 9.1, 0.45], [10.2, 0.06, 0.65, 9.6, 0.04]], c);
    house(p, -8.4, 5.2, 1.6, F, 1.95, '#f4f6f7', '#dfe4e6', { n: 9, v: [0.3, 0.88], door: 2, doorCol: '#2a62a8', front: 3, over: 0.2, glass: '#35586c' });
    const D = F + 2.08; house(p, 1.7, 3.9, 1.25, D, 1.85, '#f4f6f7', '#2a62a8', { n: 2, v: [0.38, 0.88], ring: 0.24, over: 0.28, visor: 1.6 }); lights(p, 3.6, 1.36, D + 0.7); rail(p, -8.4, 1.5, 1.66, D, { back: 1 }); const zA = D + 2.05;
    p.push(block(-7.4, -0.4, -1.6, 1.6, zA, zA + 0.1, '#eef1f2', { bottom: '#cfd6d9', ta: [-7.2, -0.6], tl: [-1.45, 1.45] })); for (const a of [-7.2, -5, -2.8, -0.6]) for (const s of [-1, 1]) p.push(bar(a - 0.045, a + 0.045, s * 1.5 - 0.045, s * 1.5 + 0.045, D, zA, '#dfe3e5'));
    for (let i = 0; i < 6; i++) { const a = -6.8 + i * 1.1; for (const s of [-1, 1]) p.push(bar(a - 0.17, a + 0.17, s * 0.8 - 0.42, s * 0.8 + 0.42, D, D + 0.42, i % 2 ? '#d9862e' : '#2f77b8'), bar(a - 0.22, a - 0.14, s * 0.8 - 0.42, s * 0.8 + 0.42, D + 0.42, D + 0.85, i % 2 ? '#d9862e' : '#2f77b8')); }   // sedadla
    rail(p, 5.5, 7, 1.48, F + 0.08); p.push(post(2.2, 0, D + 1.98, D + 2.45, 0.05, '#8a9096', { n: 4, fine: true }), bar(1.95, 2.45, -0.5, 0.5, D + 2.28, D + 2.38, '#c9ced2')); lamp(p, 2.2, 0, D + 2.45, '#fff6d8'); bowGear(p, 8.7, 1.22, F + 0.45); winch(p, 8.6, F + 0.35); bollards(p, [-9.2, 7], 1.45, F + 0.1); fenders(p, [-6, 0, 4], 1.88); flag(p, -9.8, F + 0.1);
    return [{ parts: p, role: 'body' }];
  },
};
function rope(a0, l0, z0, a1, l1, z1) { const w = 0.045, s = [[-w, -w], [-w, w], [w, w], [w, -w]], q = (l, z) => s.map(([i, j]) => [l + i, z + j]); return a0 < a1 ? loft(a0, q(l0, z0), a1, q(l1, z1), ROPE, { fine: true }) : loft(a1, q(l1, z1), a0, q(l0, z0), ROPE, { fine: true }); }

// ---------- výstup ----------
const move = (q, da, dz) => ({ ...q, bb: q.bb.map((v, i) => v + (i < 2 ? da / T : i > 3 ? dz / T : 0)), faces: q.faces.map(f => ({ ...f, v: f.v.map(v => [v[0] + da / T, v[1], v[2] + dz / T]), dec: f.dec.map(d => ({ ...d, v: d.v.map(v => [v[0] + da / T, v[1], v[2] + dz / T]) })) })) });
function model(parts, len) { const bb = [0, 2, 4].flatMap(i => [Math.min(...parts.map(p => p.bb[i])), Math.max(...parts.map(p => p.bb[i + 1]))]), hl = Math.max(-bb[2], bb[3]); return { parts, ha: Math.max(-bb[0], bb[1]), hl, H: bb[5], shadow: [bb[0], bb[1], -hl, hl], len }; }
const LEN = { parni: 1.7, motor: 1.8, tlacny: 1.95, kolesovy: 1.8, vyletni: 1.7 };
function build(look, id, lvl) {
  const list = ship[look](id, lvl), u = list.map(q => ({ role: q.role, tall: !!q.tall, on: q.on || 0, own: q.own || 0, at: q.at || [0, 0], parts: q.parts })); if (list[0].shift) u[0].parts = u[0].parts.map(q => move(q, list[0].shift, 0));
  const place = q => { const h = u[q.on]; return q.role === 'body' ? [0, 0] : [q.at[0] - q.own + (q.on ? h.at[0] - h.own : 0), q.at[1]]; };   // kde leží počátek dílu na rovně stojící lodi
  const all = []; u.forEach(q => { const [a, z] = place(q); q.rest = [a, z]; all.push(...(a || z ? q.parts.map(w => move(w, a, z)) : q.parts)); q.md = model(q.parts, LEN[look]); });
  const s = u.find(q => q.role === 'stack'), top = s && Math.max(...s.parts.map(w => w.bb[5])) * T, m = model(all, LEN[look]); m.units = u; m.deep = -lvl * 0.17; m.chimney = s ? [s.rest[0], 0, s.rest[1] + top] : null; m.funnel = top || 0; m.tall = !!(s && s.tall); return m;
}
// Celá loď k podle modelu, nákladu a naplnění (0 až 3); deep = o kolik metrů leží níž, units = pohyblivé díly { role, at, own, md }.
export function boatModel(k) { const v = modelOf(k), id = k.type === 'bus' ? null : k.cargo, lvl = id && CARGO[id] ? Math.ceil(3 * Math.min(1, (k.load || 0) / (capOf(k) || 1))) : 0, look = ship[v.look] ? v.look : 'parni'; return once(look + (lvl ? id + lvl : 0), () => build(look, id, lvl)); }
