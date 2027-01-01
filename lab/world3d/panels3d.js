// Pět druhů paneláků (pravidla a jména: src/estates.js) a to, co je mezi nimi: trávník, hřiště, klepadla, parkoviště a řadové garáže. Souřadnice jako v shapes.js.
// v = barva 0–5, od 3 zateplený (po roce 1996). Balkony, stříšky a obrubníky jen zblízka (fine).
import { state } from '../../src/state.js';
import { yearOf } from '../../src/eras.js';
import { BASE, FINE } from './buf.js';
import { LAY } from './tex.js';
import { M, DIRS, hash, inM, groundY } from './land.js';

const WALL = ['#b9b5ab', '#aeb1b0', '#c2b8a4', '#ecd993', '#b3d2ae', '#efc39c'], MARK = ['#c39a45', '#5f7f9a', '#9a5a44', '#f6f1e4', '#5f8f6a', '#c9694f'], ROOF = '#6d6a64', BOX = '#a5a299', F = 2.8, pan = LAY.pan;
const pick = (l, v) => l[v % l.length];
// Deska nl–nr s n patry; g = barva a okna přízemí
function slab(s, v, l0, l1, n, o = {}) {
  const w = pick(WALL, v), a0 = o.a0 ?? -4.6, a1 = o.a1 ?? 4.2, H = (n + 1) * F, b = o.bays || Math.round((l1 - l0) / 3), sd = { s: [pan, 2, n], ...(o.s2 ? { s2: o.s2 } : {}) };
  s.walls(a0, a1, l0, l1, 0, F, o.base || '#99958b', { f: o.shop ? [LAY.shop, b, 1] : [pan, b, 1], b: [pan, b, 1], t: 0 }); s.walls(a0, a1, l0, l1, F, H, w, { f: [pan, b, n], b: [pan, b, n], ...(o.side ? sd : {}), top: ROOF, t: 0 });
  s.fine(() => { for (const [p, q, r, u] of [[a0, a1, l0, l0 + 0.2], [a0, a1, l1 - 0.2, l1], [a0, a0 + 0.2, l0, l1], [a1 - 0.2, a1, l0, l1]]) s.box(p, q, r, u, H, H + 0.45, '#8d8a83'); }); return H;
}
const lift = (s, a, l, H) => s.box(a - 1.5, a + 1.5, l - 1.7, l + 1.7, H, H + 2.3, BOX);
// Vchod se stříškou a schodem
const entry = (s, l, a, c) => { s.door(l, a, 1.7, 2.3, '#4f5a5c'); s.fine(() => { s.box(a, a + 1.5, l - 1.2, l + 1.2, 2.5, 2.7, c); s.box(a, a + 1.1, l - 1.1, l + 1.1, 0, 0.16, '#a8a59c'); }); };
// Zábradlí je vidět zvenku i zevnitř (plocha se kreslí jen z jedné strany, proto dvě).
const loggia = (s, a, l0, l1, n, c, d = 1) => s.fine(() => { for (let i = 0; i < n; i++) { const y = F * (i + 1), f = a + d - 0.12; s.box(a, a + d, l0, l1, y - 0.05, y + 0.1, '#c9c6bd', { bottom: true }); s.rect('f', l0, l1, y + 0.1, y + 1.05, a + d - 0.05, c); s.face([[f, y + 0.1, l0], [f, y + 0.1, l1], [f, y + 1.05, l1], [f, y + 1.05, l0]], [-1, 0, 0], c); for (const l of [l0, l1]) for (const g of [1, -1]) s.face([[a, y + 0.1, l], [a + d, y + 0.1, l], [a + d, y + 1.05, l], [a, y + 1.05, l]], [0, 0, g], c); const r = hash(Math.round(l0 * 10) + i * 7 + 40, Math.round(a * 10) + n * 13); if (r < 0.45) rack(s, a + d, l0 + 0.25, l1 - 0.25, y, Math.floor(r * 900)); } });
// Sušák zavěšený přes okraj balkonu: dvě ramena trčí ven před zábradlí, mezi nimi šňůry a prádlo visí dolů před balkonem.
const rack = (s, a, l0, l1, y, seed) => {
  const t = y + 1.12, A = a + 0.55, W = '#c8cacb'; for (const l of [l0, l1]) { s.b.beam(a - 0.2, y + 0.8, l, a - 0.2, t, l, 0.05, W); s.b.beam(a - 0.2, t, l, A, t, l, 0.05, W); s.b.beam(A, t, l, a, y + 0.55, l, 0.04, W); } for (const q of [a + 0.2, A]) s.b.beam(q, t, l0, q, t, l1, 0.03, '#d8d4c8');
  for (let l = l0 + 0.1, k = 0; l < l1 - 0.35; k++) { const r = hash(seed + k * 11, k + 3), w = 0.3 + r * 0.45, h = 0.45 + hash(seed, k + 9) * 0.5, e = Math.min(l1 - 0.08, l + w), c = CLOTH[Math.floor(r * 97) % CLOTH.length]; for (const g of [1, -1]) s.face([[A, t - h, l], [A, t - h, e], [A, t, e], [A, t, l]], [g, 0, 0], c); l = e + 0.12; }
};
export const PANELS = {
  nizky(s, v) { const c = pick(MARK, v), H = slab(s, v, -6, 6, 3); for (const l of [-3, 3]) entry(s, l, 4.2, c); loggia(s, 4.2, -1.4, 1.4, 3, c); s.fine(() => { for (const l of [-3, 3]) s.box(-1, 0.4, l - 0.7, l + 0.7, H, H + 0.9, BOX); }); return 3; },
  dlouhy(s, v) { const c = pick(MARK, v), H = slab(s, v, -6, 6, 7); for (const l of [-3, 3]) { s.rect('f', l - 0.75, l + 0.75, F, H, 4.2, c); entry(s, l, 4.2, c); } loggia(s, 4.2, -1.45, 1.45, 7, c); s.fine(() => loggiaBack(s, c)); lift(s, -0.6, 0, H); return 3; },
  vezak12(s, v) {
    const c = pick(MARK, v), w = pick(WALL, v), H = 12 * F, L = 4.7; s.walls(-4.7, 4.5, -L, L, 0, F, '#99958b', { f: [pan, 3, 1], b: [pan, 3, 1], s: [pan, 3, 1], t: 0 }); s.walls(-4.7, 4.5, -L, L, F, H, w, { f: [pan, 3, 11], b: [pan, 3, 11], s: [pan, 3, 11], top: ROOF, t: 0 });
    s.rect('f', -1.5, 1.5, F, H, 4.5, c); s.rect('r', -1.5, 1.5, F, H, L, c); s.rect('q', -1.5, 1.5, F, H, -L, c); s.box(-2.6, 1.8, -2.4, 2.4, H, H + 2.8, BOX); entry(s, 0, 4.5, c); for (const l of [-4.6, 1.8]) loggia(s, 4.5, l, l + 2.8, 11, c); s.fine(() => { s.b.beam(-1, H + 2.8, 1, -1, H + 7, 1, 0.12, '#c8cacb'); for (const y of [4.4, 5.6]) s.b.beam(-1.9, H + y, 1, -0.1, H + y, 1, 0.07, '#c8cacb'); }); return 0;
  },
  stupne(s, v) {
    const c = pick(MARK, v), w = pick(WALL, v), H = [5, 7, 9].map((n, i) => slab(s, v, -6 + i * 4, -2 + i * 4, n, { bays: 2 }));
    s.fine(() => { for (const [i, l] of [[0, -4], [1, 0]]) { s.box(1.4, 1.6, l - 1.9, l + 1.9, H[i], H[i] + 1, c); s.rect('q', -3, -1.4, H[i] + 0.2, H[i] + 2.2, l + 2, '#5d7280'); } }); s.rect('q', -0.9, 0.9, H[1] + 0.8, H[2] - 0.6, 2, c); lift(s, -1.6, 4, H[2]); entry(s, 0, 4.2, c); [5, 7, 9].forEach((n, i) => loggia(s, 4.2, -5.7 + i * 4, -3.2 + i * 4, n, i % 2 ? w : c)); return 0;
  },
  obchody(s, v) {
    const c = pick(MARK, v), H = slab(s, v, -6, 6, 5, { shop: true, base: '#8f9a9c' }); s.box(4.2, 5.9, -6, 6, 2.7, 3, '#d8d4c8', { bottom: true }); for (const l of [-3, 3]) s.rect('f', l - 0.7, l + 0.7, F + 0.3, H, 4.2, c); loggia(s, 4.2, -1.4, 1.4, 5, c);
    s.fine(() => { s.rect('f', -5.4, -1.2, 3.05, 3.8, 5.75, ['#b03a2e', '#2f5f8a', '#3d6a44'][v % 3]); s.rect('f', 1.2, 5.4, 3.05, 3.8, 5.75, ['#2f5f8a', '#c9812a', '#b03a2e'][v % 3]); for (const l of [-5.7, 0, 5.7]) s.box(5.6, 5.8, l - 0.1, l + 0.1, 0, 2.7, '#b9b5a9'); }); lift(s, -0.6, 0, H); return 3;
  },
};
const loggiaBack = (s, c) => { for (const l of [-4.5, 1.5]) for (let i = 0; i < 7; i++) s.box(-5.4, -4.6, l, l + 2.6, F * (i + 1), F * (i + 1) + 1, c); };

// ---------- mezi domy ----------
// 0 hřiště, 1 klepadla a šňůry, 2 parkoviště, 3 garáže; bez ulice vedle nebo ve svahu jen 0–1
const flatAt = (x, y) => { const a = state.hgt[y], c = state.hgt[y + 1]; return a[x] === a[x + 1] && a[x] === c[x] && a[x] === c[x + 1]; };
const roadBy = (x, y) => DIRS.find(([dx, dy]) => inM(x + dx, y + dy) && state.road[y + dy][x + dx] && !state.bridge[y + dy][x + dx]);
export function lawnKind(x, y) { const h = Math.floor(hash(x * 5 + 2, y * 3 + 9) * 6), d = flatAt(x, y) && roadBy(x, y); return h < 2 ? 0 : h === 2 ? 1 : !d ? h % 2 : h < 5 ? 2 : 3; }
export const lawnTrees = (x, y, put) => { const k = lawnKind(x, y), h = hash(x + 3, y * 7); if (k < 2) { put(0.12, 0.14, 0.75 + h * 0.2, h < 0.5 ? 4 : 2); put(0.9, 0.86, 0.7 + h * 0.25, h < 0.3 ? 4 : 2); put(0.88, 0.12, 1.1, 7); } else put(0.06, 0.06, 0.6 + h * 0.2, 2); };   // druhy podle trees.js: 4 lípa, 2 bříza, 7 keř
const CAR = ['#b8352c', '#d9d4c4', '#4f7f9a', '#d8b04a', '#5f8f6a', '#7a4a36'];
export function lawn(b, x, y) {
  const k = lawnKind(x, y), d = roadBy(x, y) || [1, 0], g = groundY(x + 0.5, y + 0.5), X = (x + 0.5) * M, Z = (y + 0.5) * M, h = hash(x, y + 77), now = yearOf(state.day, state.startYear);
  // a = směrem k ulici, l = napříč
  const P = (a, l) => [X + a * d[0] - l * d[1], Z + a * d[1] + l * d[0]], box = (a0, a1, l0, l1, y0, y1, c, o) => { const p = P(a0, l0), q = P(a1, l1); b.box(Math.min(p[0], q[0]), Math.max(p[0], q[0]), g + y0, g + y1, Math.min(p[1], q[1]), Math.max(p[1], q[1]), c, o); }, flat = (a0, a1, l0, l1, u, c, lay) => b.poly([P(a0, l0), P(a1, l0), P(a1, l1), P(a0, l1)].map(p => [p[0], g + u, p[1]]), [0, 1, 0], c, lay), beam = (a0, l0, y0, a1, l1, y1, w, c, thin) => { const p = P(a0, l0), q = P(a1, l1); b.beam(p[0], g + y0, p[1], q[0], g + y1, q[1], w, c, thin); };
  b.sec = BASE;
  if (k === 2) {
    flat(-3.4, 6, -5.2, 5.2, 0.05, '#77787a', LAY.asphalt); b.sec = FINE; for (let i = 0; i <= 4; i++) flat(-3.2, 1.6, -5.05 + i * 2.5, -4.95 + i * 2.5, 0.07, '#e4e2d8'); b.sec = BASE; const n = now < 1965 ? 1 : now < 1980 ? 2 : 3;
    for (let i = 0; i < 4; i++) { if (hash(x * 4 + i, y * 9 + 1) * 4 > n) continue; const l = -3.75 + i * 2.5, c = CAR[Math.floor(hash(x + i * 7, y * 3) * 6)]; box(-2.8, 1.1, l - 0.78, l + 0.78, 0.3, 0.9, c); box(-2.1, 0.1, l - 0.68, l + 0.68, 0.9, 1.4, '#46535c', { top: c }); b.sec = FINE; for (const a of [-2.1, 0.4]) box(a - 0.28, a + 0.28, l - 0.8, l + 0.8, 0.05, 0.55, '#26282a'); b.sec = BASE; }
  } else if (k === 3) {
    flat(-1, 6, -5.6, 5.6, 0.05, '#a39f92', LAY.concrete); box(-5.2, -0.4, -5.5, 5.5, 0, 2.3, '#c4bca8', { top: '#6b6760', lay: LAY.plaster, topLay: LAY.gravel }); b.sec = FINE; for (let i = 0; i < 4; i++) box(-0.4, -0.32, -5.2 + i * 2.75, -3 + i * 2.75, 0, 2, ['#7a4a36', '#5f6f62', '#8a8d8e', '#6a5a48'][(i + Math.floor(h * 4)) % 4]);
  } else if (k === 1) {   // klepadlo na koberce a sušáky s prádlem
    b.sec = FINE; flat(-1, 4, -4.5, 4.5, 0.05, '#b7b2a4', LAY.concrete); for (const a of [0.2, 2.8]) { for (const l of [-3.6, 3.6]) beam(a, l, 0, a, l, 2, 0.1, '#6f7a72'); beam(a, -3.6, 2, a, 3.6, 2, 0.08, '#6f7a72'); }
    if (h < 0.75) linen(b, P(1.5, -3.4), P(1.5, 3.4), g + 1.9, x * 31 + y); for (const l of [-2.6, -1]) beam(-3.2, l, 0, -3.2, l, 1.5, 0.1, '#7a4a36'); beam(-3.2, -2.6, 1.5, -3.2, -1, 1.5, 0.1, '#7a4a36'); box(-3.9, -3.4, 1.2, 3.2, 0.35, 0.5, '#8a6a48', { bottom: true });
  } else {   // hřiště: pískoviště, houpačky, klouzačka, prolézačka, lavička
    b.sec = FINE; box(0.6, 3.6, -3.8, -0.8, 0, 0.3, '#b9a37a', { top: '#e2d3a2', topLay: LAY.sand }); for (const l of [0.6, 4.2]) { beam(1, l, 0, 2, l, 2.4, 0.09, '#a83a2e'); beam(3, l, 0, 2, l, 2.4, 0.09, '#a83a2e'); } beam(2, 0.6, 2.4, 2, 4.2, 2.4, 0.09, '#a83a2e');
    for (const l of [1.6, 3.2]) { for (const q of [-0.22, 0.22]) beam(2, l + q, 2.4, 2, l + q, 0.55, 0.04, '#55585a', true); box(1.85, 2.15, l - 0.28, l + 0.28, 0.48, 0.55, '#6a4a34', { bottom: true }); }
    beam(-3.8, 1.4, 0, -3.8, 1.4, 1.8, 0.1, '#3f6f8a'); beam(-3.8, 2.2, 0, -3.8, 2.2, 1.8, 0.1, '#3f6f8a'); b.poly([[...P(-3.6, 1.4), 1.8], [...P(-3.6, 2.2), 1.8], [...P(-1, 2.2), 0.2], [...P(-1, 1.4), 0.2]].map(p => [p[0], g + p[2], p[1]]), [d[0] * 0.5, 0.8, d[1] * 0.5], '#d0d4d6'); beam(-4.6, 1.8, 0, -3.8, 1.8, 1.8, 0.3, '#3f6f8a');
    for (const [p, q] of [[-4.2, -3.8], [-4.2, -2.2], [-2.6, -3.8], [-2.6, -2.2]]) beam(p, q, 0, -3.4, -3, 1.9, 0.07, '#d8a02c'); box(4.4, 4.9, -2.6, -0.6, 0.35, 0.5, '#8a6a48', { bottom: true });
  }
  b.sec = BASE;
}
// Prádlo na šňůře mezi dvěma body [x, z] ve výšce y; v zimě nevisí (řídí volající).
const CLOTH = ['#f4f2ea', '#dfe7ee', '#c9d6e2', '#e6b0a4', '#f1e2b4', '#9fb4c9', '#f4f2ea', '#b9cbb0'];
export function linen(b, p, q, y, seed) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L; b.beam(p[0], y, p[1], q[0], y, q[1], 0.03, '#d8d4c8', true);
  for (let s = 0.25, i = 0; s < L - 0.6; i++) { const r = hash(seed + i * 13, i * 7 + 1), w = 0.35 + r * 0.75, h = 0.45 + hash(seed, i + 5) * 0.55, c = CLOTH[Math.floor(r * 97) % CLOTH.length], sw = (r - 0.5) * 0.16, a = [p[0] + ux * s, p[1] + uz * s], e = [a[0] + ux * w, a[1] + uz * w]; if (r > 0.12) for (const n of [1, -1]) b.poly([[a[0], y, a[1]], [e[0], y, e[1]], [e[0] - uz * sw, y - h, e[1] + ux * sw], [a[0] - uz * sw, y - h * (0.9 + r * 0.1), a[1] + ux * sw]], [-uz * n, 0, ux * n], c); s += w + 0.14; }
}
