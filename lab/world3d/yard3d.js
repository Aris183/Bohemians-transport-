// Zahrady a drobnosti u domů: plůtky, záhony, kůlny, skleníky, prádlo na šňůře, antény a paraboly podle doby. Vše jen zblízka (oddíl FINE), nic se nekreslí zvlášť.
import { T } from '../../src/config.js';
import { state } from '../../src/state.js';
import { yearOf } from '../../src/eras.js';
import { landAt } from '../../src/countryside.js';
import { arcEdge } from '../../src/curves.js';
import { bendOver } from '../../src/roadbend.js';
import { nadAt } from '../../src/nadrazi.js';
import { lawnAt } from '../../src/estates.js';
import { BASE, FINE } from './buf.js';
import { LAY } from './tex.js';
import { M, DIRS, hash, inM, groundY } from './land.js';
import { linen } from './panels3d.js';

const now = () => yearOf(state.day, state.startYear), small = (x, y) => inM(x, y) && state.house[y][x] && [1, 2].includes(state.house[y][x] % 8);
// Zahrada na volné trávě za domkem: jen ozdoba, stavět se tam dá dál. Vrací směr od domku k zahradě, nebo null.
export function gardenAt(x, y) {
  if (state.map[y][x] !== T.GRASS || state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.bridge[y][x] || state.tunnel[y][x] || state.pline[y][x] || hash(x * 5 + 9, y * 11 + 4) > 0.62) return null;
  const d = DIRS.find(([i, j]) => small(x - i, y - j)); return !d || lawnAt(x, y) || nadAt(x, y) || arcEdge(x, y) || bendOver(x, y) || landAt(x, y) ? null : d;
}
const glass = () => now() >= 1972, PICKET = ['#e9e4d4', '#8a6a48', '#6f8a5a', '#7a4a36'];
// Do otisku bloku: co se mění s rokem.
export const gardenSig = (x, y) => gardenAt(x, y) ? 5501 + (glass() ? 7 : 0) : 0;
export const gardenTrees = (x, y, put) => { const h = hash(x + 5, y * 3), d = gardenAt(x, y), at = (a, l, z, k) => put(0.5 - (a * d[0] + l * d[1]) / M, 0.5 - (a * d[1] - l * d[0]) / M, z, k); at(0, 4.3, 0.8 + h * 0.35, 6); at(4.3, 4.6, 0.75 + h * 0.3, 6); if (h > 0.5) at(-4.7, 1, 1, 7); };   // ovocné stromy a keř
// Laťkový plot z bodu do bodu [x, z]: latě jako pilovitý pás ze dvou stran, dvě příčky v textuře dřeva.
function fence(b, p, q, c, h = 0.95) {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 3)), nx = -(q[1] - p[1]) / L, nz = (q[0] - p[0]) / L; let a = p, g = groundY(p[0] / M, p[1] / M);
  for (let i = 1; i <= n; i++) { const e = [p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n], k = groundY(e[0] / M, e[1] / M); for (const s of [1, -1]) b.poly([[a[0], g + 0.12, a[1]], [e[0], k + 0.12, e[1]], [e[0], k + h, e[1]], [a[0], g + h, a[1]]], [nx * s, 0.2, nz * s], c, LAY.wood); b.box(e[0] - 0.06, e[0] + 0.06, k - 0.1, k + h + 0.12, e[1] - 0.06, e[1] + 0.06, c, { noTop: true }); a = e; g = k; }
}
const PLANT = ['#5f8f3e', '#7da04a', '#4f7f44', '#9aa850', '#6f9a58'], BLOOM = ['#d8505a', '#f0c84a', '#e8e2da', '#c879b8', '#e88a3c'];
// Záhon a0–a1 × l0–l1 (v souřadnicích at): hlína a řádky zeleniny nebo květin
function bed(b, at, a0, a1, l0, l1, seed, fl) {
  b.poly([at(a0, l0, 0.06), at(a1, l0, 0.06), at(a1, l1, 0.06), at(a0, l1, 0.06)], [0, 1, 0], '#6b5238', LAY.field); const n = Math.max(1, Math.round((a1 - a0) / 0.75)), d = (a1 - a0) / n;
  for (let i = 0; i < n; i++) { const a = a0 + d * (i + 0.5), c = fl ? BLOOM[(seed + i) % 5] : PLANT[(seed + i * 3) % 5], h = 0.22 + hash(seed, i) * 0.3, P = [[a - 0.2, 0.06], [a, h], [a + 0.2, 0.06]]; for (const k of [0, 1]) b.poly([at(P[k][0], l0 + 0.15, P[k][1]), at(P[k][0], l1 - 0.15, P[k][1]), at(P[k + 1][0], l1 - 0.15, P[k + 1][1]), at(P[k + 1][0], l0 + 0.15, P[k + 1][1])], [0, 1, 0], k ? c : PLANT[(seed + i) % 5], LAY.corn); }
}
function shed(b, at, a0, a1, l0, l1, c, r) {
  const f = (P, n) => b.poly(P, n, c, LAY.wood), o = at(0, 0, 0), A = at(1, 0, 0), L = at(0, 1, 0), da = [A[0] - o[0], 0, A[2] - o[2]], dl = [L[0] - o[0], 0, L[2] - o[2]], neg = v => v.map(q => -q);
  f([at(a1, l0, 0), at(a1, l1, 0), at(a1, l1, 2.3), at(a1, l0, 2.3)], da); f([at(a0, l0, 0), at(a0, l1, 0), at(a0, l1, 1.8), at(a0, l0, 1.8)], neg(da)); f([at(a0, l1, 0), at(a1, l1, 0), at(a1, l1, 2.3), at(a0, l1, 1.8)], dl); f([at(a0, l0, 0), at(a1, l0, 0), at(a1, l0, 2.3), at(a0, l0, 1.8)], neg(dl));
  b.poly([at(a0 - 0.2, l0 - 0.2, 1.8), at(a1 + 0.25, l0 - 0.2, 2.36), at(a1 + 0.25, l1 + 0.2, 2.36), at(a0 - 0.2, l1 + 0.2, 1.8)], [0, 1, 0], r, LAY.sheet); const m = (l0 + l1) / 2; b.poly([at(a1 + 0.03, m - 0.4, 0.1), at(a1 + 0.03, m + 0.4, 0.1), at(a1 + 0.03, m + 0.4, 1.9), at(a1 + 0.03, m - 0.4, 1.9)], da, '#4a3626');
}
// Zahrada na vlastním poli; d = směr od domku
export function garden(b, x, y) {
  const d = gardenAt(x, y); if (!d) return; const h = hash(x * 7 + 1, y * 5 + 8), X = (x + 0.5) * M, Z = (y + 0.5) * M, seed = Math.floor(h * 1000), at = (a, l, u) => { const px = X - a * d[0] - l * d[1], pz = Z - a * d[1] + l * d[0]; return [px, groundY(px / M, pz / M) + u, pz]; }, W = (a, l) => { const p = at(a, l, 0); return [p[0], p[2]]; }, c = PICKET[seed % 4], E = 5.75;
  b.sec = FINE; const open = (i, j) => !gardenAt(x + i, y + j); fence(b, W(-E, -E), W(-E, E), c); if (open(-d[1], d[0])) fence(b, W(-E, E), W(E, E), c); if (open(d[1], -d[0])) fence(b, W(-E, -E), W(E, -E), c);
  bed(b, at, -0.6, 4.4, -4.8, -0.9, seed, false); bed(b, at, 1.6, 4.4, 0.4, 3.2, seed + 3, seed % 3 === 0); b.poly([at(-4, -0.6, 0.05), at(5.8, -0.6, 0.05), at(5.8, 0.1, 0.05), at(-4, 0.1, 0.05)], [0, 1, 0], '#b8a888', LAY.sand);
  if (h < 0.55) shed(b, at, -5, -2.9, 2.9, 5.2, ['#8a6a48', '#6d5a46', '#7d7a62'][seed % 3], ['#7a746a', '#8a4a38'][seed % 2]);
  if (h > 0.4 && glass()) { const P = [[-0.9, 0], [-0.9, 1.5], [0, 2.2], [0.9, 1.5], [0.9, 0]].map(([l, u]) => [l - 3.6, u]); for (let i = 0; i < 4; i++) b.poly([at(-4.9, P[i][0], P[i][1]), at(-1.8, P[i][0], P[i][1]), at(-1.8, P[i + 1][0], P[i + 1][1]), at(-4.9, P[i + 1][0], P[i + 1][1])], [d[1] * (1.5 - i), i === 1 || i === 2 ? 1 : 0.1, d[0] * (i - 1.5)], '#a9c4c6', LAY.sheet); for (const [a, s] of [[-4.9, -1], [-1.8, 1]]) b.poly(P.map(q => at(a, ...q)), [-d[0] * s, 0, -d[1] * s], '#b9d0d0'); }
  else if (h > 0.55) { const p = W(-2, -4.6), q = W(-2, 1.6), g = groundY(p[0] / M, p[1] / M); for (const e of [p, q]) b.box(e[0] - 0.06, e[0] + 0.06, g - 0.1, g + 2, e[1] - 0.06, e[1] + 0.06, '#6f5438'); linen(b, p, q, g + 1.85, seed); }
  b.sec = BASE;
}
// Kolem domku na jeho vlastním poli: záhony, kůlna a prádlo tam, kde model domu nechá dost místa. q = [a0, a1, l0, l1] obrys přízemí.
export function yard(b, x, y, at, q, door, v) {
  const h = hash(x * 3 + 7, y * 13 + 2), seed = v * 7 + 1, back = q[0] + 5.7, front = 5.7 - q[1]; b.sec = FINE;
  if (back > 1.6) { if (h < 0.6) bed(b, at, -5.4, q[0] - 0.4, -4.6, 0.8, seed, false); if (h > 0.35) shed(b, at, -5.4, Math.min(-3.7, q[0] - 0.3), 2.6, 5, ['#8a6a48', '#6d5a46', '#7d7a62'][v % 3], '#7a746a'); }
  const s = door > 0 ? -1 : 1, l0 = s > 0 ? Math.max(door + 1.3, 0.2) : -5, l1 = s > 0 ? 5 : Math.min(door - 1.3, -0.2); if (front > 1 && l1 - l0 > 1.5) {
    bed(b, at, q[1] + 0.25, q[1] + 0.9, Math.max(l0, q[2] + 0.4), Math.min(l1, q[3] - 0.4), seed + 2, true); if (h > 0.72 && front > 1.8) { const p = at(5, l0, 0), e = at(5, l1, 0), g = Math.max(p[1], e[1]); for (const k of [p, e]) b.box(k[0] - 0.06, k[0] + 0.06, k[1] - 0.1, g + 2, k[2] - 0.06, k[2] + 0.06, '#6f5438'); linen(b, [p[0], p[2]], [e[0], e[2]], g + 1.85, seed); }
  }
  b.sec = BASE;
}

// ---------- antény ----------
// 0 nic, 1 televizní anténa u komínu (přibývají 1955–1975, mizí po roce 2006), 2 parabola (od roku 1991), 3 obojí
export function antAt(x, y) { const t = now(), h = hash(x * 23 + 1, y * 29 + 6), g = hash(x * 31 + 2, y * 19 + 8), tv = t >= 1955 + h * 20 && t < 2006 + g * 18 && h < 0.85, dish = t >= 1991 + g * 20 && h > 0.55; return (tv ? 1 : 0) + (dish ? 2 : 0); }
export function antenna(b, kind, at, chim, v) {
  const [a, l, top] = chim, S = '#8d9295'; b.sec = FINE; if (kind & 1) {
    const h = top + 1.7 + v % 3 * 0.4, L = (p, q, w) => b.beam(...at(...p), ...at(...q), w, S, true); b.beam(...at(a + 0.3, l, top - 1), ...at(a + 0.3, l, h), 0.07, S); L([a - 0.6, l, h - 0.1], [a + 1.2, l, h - 0.1], 0.05); for (let i = 0; i < 5; i++) { const w = 0.75 - i * 0.09, e = a - 0.55 + i * 0.42; L([e, l - w, h - 0.1], [e, l + w, h - 0.1], 0.04); }
  }
  if (kind & 2) { const c = [a + 0.55, l, top - 0.5], R = 0.45, n = 8; b.poly(Array.from({ length: n }, (_, i) => { const t = i / n * 6.2832; return at(c[0] + Math.sin(t) * 0.12, c[1] + Math.cos(t) * R, c[2] + Math.sin(t) * R); }), (([p, q]) => [q[0] - p[0], 0.35, q[2] - p[2]])([at(0, 0, 0), at(1, 0, 0)]), '#d9dcdc'); b.beam(...at(c[0], c[1], c[2]), ...at(c[0] + 0.5, c[1], c[2] - 0.1), 0.04, S); }
  b.sec = BASE;
}
