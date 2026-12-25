// Půdorysy českých měst na nových mapách: náves, čtvercové a protáhlé náměstí, horní a dolní město. Volá je buildTown v towns.js.
// t.sq = [{ x, y, w, h, ax, plan }]: první je hlavní náměstí, případně druhé dolní. Pole náměstí mají B.PLAZA, kolem vede ulice města (hodnota 2).
// Hlavní ulice vycházejí z rohů okružní ulice („větrník“), nikdy nevedou přes náměstí.
import { B, N, T } from './config.js';
import { state } from './state.js';
import { DOORS, inMap, isFlat, roadSlopeOk } from './world.js';
import { bareTile, behind, levelled, placeSight, sightDef } from './sights.js';

// 1 náves, 2 ulicovka (bez náměstí), 3 čtvercové, 4 protáhlé, 5 horní a dolní město
const FIXED = { 'Telč': 4, 'Litomyšl': 4, 'České Budějovice': 3, 'Tábor': 5, 'Kutná Hora': 5, 'Český Krumlov': 5, 'Olomouc': 3, 'Cheb': 4 };
export function planOf(kind, name, rng) {
  const r = rng(); if (kind >= 2 && FIXED[name]) return FIXED[name];
  return kind === 0 ? (r < 0.6 ? 1 : 2) : kind === 1 ? 4 : kind === 2 ? (r < 0.5 ? 3 : r < 0.8 ? 4 : 5) : r < 0.6 ? 3 : 5;
}
const dims = (plan, kind) => plan === 1 ? [4, 2] : plan === 4 ? (kind < 2 ? [5, 2] : [7, 2]) : plan === 3 && kind === 3 ? [4, 4] : [3, 3];
const clear = (x, y) => { if (state.map[y][x] === T.FOREST) { state.map[y][x] = T.GRASS; state.stock[y][x] = 0; } };

function paint(sq, roads) {   // pole náměstí a okružní ulice
  for (let y = sq.y - 1; y <= sq.y + sq.h; y++) for (let x = sq.x - 1; x <= sq.x + sq.w; x++) {
    clear(x, y); if (x >= sq.x && x < sq.x + sq.w && y >= sq.y && y < sq.y + sq.h) { state.bld[y][x] = B.PLAZA; state.org[y][x] = { x, y }; } else { state.road[y][x] = 2; roads.push({ x, y }); }
  }
}
const OFFS = []; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) OFFS.push([i, j]); OFFS.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
const up = (cx, cy, [i, j]) => ((state.hgt[cy + j] || [])[cx + i] || 0) - Math.hypot(i, j) * 0.1;
// Najde a postaví náměstí u bodu (cx, cy). Když se nevejde, zkusí druhou osu a menší vzor; jinak null (město pak má dnešní kříž ulic).
export function laySquare(plan, kind, cx, cy, rng, roads, size) {
  if (plan === 1 && !size && (cx * 7 + cy * 13) % 10 < 3) { const sq = laySquare(plan, kind, cx, cy, rng, roads, [3, 3]); if (sq) return sq; }   // některé vesnice mají náves čtvercovou
  const flip = rng() < 0.5; let [a, b] = size || dims(plan, kind);
  for (let n = 0; n < 3; n++) {
    for (const e of [2, 1]) for (const f of a === b ? [false] : [flip, !flip]) { const w = f ? b : a, h = f ? a : b;   // e = 2: rovina i pod domy kolem ulice, 1 = jen pod náměstím a ulicí
      const offs = plan === 5 ? OFFS.slice().sort((p, q) => up(cx, cy, q) - up(cx, cy, p)) : OFFS;   // horní město stojí nahoře
      for (const [i, j] of offs) { const x = cx + i - (w >> 1), y = cy + j - (h >> 1), run = levelled(x - e, y - e, w + 2 * e, h + 2 * e, 180); if (!run) continue; run(); const sq = { x, y, w, h, ax: w >= h ? 'x' : 'y', plan }; paint(sq, roads); return sq; } }
    if (Math.max(a, b) <= 3) return null; if (a > b + 1) a -= 2; else { a--; b--; }
  }
  return null;
}
// Začátky hlavních ulic: [x, y, dx, dy]. Vesnice má jen jednu ulici skrz (ze dvou protějších rohů po delší ose).
export function mains(sq, kind) {
  const E = [sq.x + sq.w, sq.y - 1, 1, 0], S = [sq.x + sq.w, sq.y + sq.h, 0, 1], W = [sq.x - 1, sq.y + sq.h, -1, 0], U = [sq.x - 1, sq.y - 1, 0, -1];
  return kind ? [E, S, W, U] : sq.ax === 'x' ? [E, W] : [S, U];
}
// Cesta po volných polích od silnice města k cíli (do šířky): zatáčka jen na rovině, do svahu jen rovně. goal(x, y, d) = konec. Vrací pole cesty, nebo null.
export function wayTo(starts, goal, max = 260) {
  const seen = new Set(), queue = []; for (const s of starts) if (isFlat(s.x, s.y)) for (let d = 0; d < 4; d++) queue.push({ x: s.x, y: s.y, d, from: null, n: 0 });
  for (let i = 0; i < queue.length && i < max * 8; i++) {
    const q = queue[i], turn = q.from && !isFlat(q.x, q.y);
    for (let d = 0; d < 4; d++) {
      if (d !== q.d && (turn || !q.from)) continue; if ((d + 2) % 4 === q.d) continue;
      const x = q.x + DOORS[d][0], y = q.y + DOORS[d][1], k = (y * N + x) * 4 + d; if (seen.has(k) || !bareTile(x, y) || !roadSlopeOk(x, y, DOORS[d][0] ? 'x' : 'y')) continue; seen.add(k);
      const p = { x, y, d, from: q, n: q.n + 1 }; if (goal(x, y, d)) { const out = []; for (let a = p; a.from; a = a.from) out.push({ x: a.x, y: a.y }); return out.reverse(); }
      if (p.n < 24) queue.push(p);
    }
  }
  return null;
}
export const pave = (way, roads) => way.forEach(p => { clear(p.x, p.y); state.road[p.y][p.x] = 2; roads.push(p); });
// Dolní město (vzor 5): druhé náměstí 2 × 3 aspoň o 2 hladiny níž do 9 polí, spojené klikatou ulicí.
export function lowerTown(sq, r, roads) {
  const cx = sq.x + 1, cy = sq.y + 1, L = state.hgt[sq.y][sq.x], list = [];
  for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const d = Math.max(Math.abs(i), Math.abs(j)); if (d < 6 || Math.hypot(i, j) > r) continue; const x = cx + i, y = cy + j; if (inMap(x, y) && inMap(x + 5, y + 5) && x > 1 && y > 1 && state.hgt[y][x] <= L - 2) list.push([x, y, d]); }
  list.sort((a, b) => a[2] - b[2]);
  for (const [x, y] of list.slice(0, 60)) for (const [w, h] of [[2, 3], [3, 2]]) {
    const run = levelled(x - 1, y - 1, w + 2, h + 2, 60); if (!run) continue; const old = state.hgt.map(q => q.slice()); run(); if (state.hgt[y][x] > L - 2) { state.hgt = old; continue; }
    const mark = roads.length, low = { x, y, w, h, ax: w > h ? 'x' : 'y', plan: 5 }, up = roads.slice(); paint(low, roads); const ring = roads.slice(mark), onRing = new Set(ring.map(q => q.y * N + q.x));
    const way = wayTo(up, (a, b, d) => { const e = a + DOORS[d][0], f = b + DOORS[d][1]; return onRing.has(f * N + e); });
    if (way) { pave(way, roads); return low; }
    for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) { state.bld[b][a] = 0; state.org[b][a] = null; } ring.forEach(q => { state.road[q.y][q.x] = 0; }); roads.length = mark; state.hgt = old;
  }
  sq.plan = 3; return null;
}
// Pole u okružní ulice (vně náměstí): { x, y, d } s průčelím k náměstí; mid = u středu strany, end = u rohu.
export function fronts(sq) {
  const out = [], add = (x, y, d, i, n) => { if (inMap(x, y)) out.push({ x, y, d, mid: Math.abs(i - (n - 1) / 2), end: Math.min(i, n - 1 - i) }); };
  for (let i = 0; i < sq.h; i++) { add(sq.x - 2, sq.y + i, 0, i, sq.h); add(sq.x + sq.w + 1, sq.y + i, 2, i, sq.h); }
  for (let i = 0; i < sq.w; i++) { add(sq.x + i, sq.y - 2, 1, i, sq.w); add(sq.x + i, sq.y + sq.h + 1, 3, i, sq.w); }
  return out;
}
export const fits = (k, p) => { const r = behind(k, p.x, p.y, p.d); for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (!bareTile(x, y)) return null; return r; };
// Postaví stavbu k k jednomu z míst (nejdřív to s nejmenší známkou). Vrací pole u ulice, nebo null.
export function putAt(k, list, mark, id) {
  for (const p of list.slice().sort((a, b) => mark(a) - mark(b))) { const r = fits(k, p); if (!r) continue; const run = levelled(r.x, r.y, r.w, r.h, 12); if (!run) continue; run(); placeSight(k, r.x, r.y, p.d, id); return p; }
  return null;
}
// Veřejné stavby kolem náměstí. Vrací, zda už město kostel má.
export function dress(t, kind, rng) {
  const sq = t.sq[0], f = fronts(sq), h = p => ((p.x * 7 + p.y * 13) % 10) / 100;
  if (kind === 0) { putAt('hospoda', f, p => p.end + h(p), t.id); return false; }
  if (!state.sights.some(q => q.town === t.id && q.k === 'hlaska')) putAt(kind > 1 ? 'radnice' : 'radnicka', f, p => p.mid + (sq.w === sq.h || (sq.ax === 'x') === (p.d % 2 === 1) ? 0 : 5) + h(p), t.id);
  const own = hasChurch(t);   // Hradec má kostel už u Bílé věže
  return (kind > 1 && rng() < 0.55 && !own && !!putAt('gotika', f, p => p.end + h(p) + ((sq.ax === 'x') === (p.d % 2 === 0) ? 0 : 0.5), t.id)) || own;
}
export const hasChurch = t => (state.sights || []).some(s => s.town === t.id && (sightDef(s) || {}).church);

// ---------- pravidla růstu ----------
// Stojí pole u náměstí? Vrací směr k okružní ulici, nebo −1. Takové domy se stavějí řadové a město je nepřestavuje na činžáky.
export function squareSide(x, y) {
  for (let d = 0; d < 4; d++) { const a = x + DOORS[d][0], b = y + DOORS[d][1]; if (!inMap(a, b) || !state.road[b][a]) continue; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (inMap(a + i, b + j) && state.bld[b + j][a + i] === B.PLAZA) return d; } return -1;
}
// Smí město přestavět dům h na vyšší? U náměstí jen každý čtvrtý a nikdy na činžák; paneláky (1957–1991) nepatří do středu.
export function mayRise(t, h, year) {
  if (!t.sq) return true; if (squareSide(h.x, h.y) >= 0) return h.type < 3 && (h.x * 3 + h.y * 5) % 4 === 0;
  return !(h.type === 3 && year >= 1957 && year < 1992 && h.d < 0.6 * t.r);
}
export const newType = (t, s, type, year) => t.sq && type === 4 && (squareSide(s.x, s.y) >= 0 || (year >= 1957 && year < 1992 && s.d < 0.6 * t.r)) ? 3 : type;
// Hasičárna (od 8 domů) a sokolovna (od 14 domů, 1905–1938): město si je postaví samo na volném poli u ulice.
export function civic(t, year, houses, spots) {
  if (!t.plan || t.kind > 1 || !spots.length) return false; const has = k => state.sights.some(s => s.town === t.id && s.k === k), k = houses >= 8 && year >= 1880 && !has('hasici') ? 'hasici' : houses >= 14 && year >= 1905 && year <= 1938 && !has('sokolovna') ? 'sokolovna' : null; if (!k) return false;
  for (const s of spots) { if (squareSide(s.x, s.y) >= 0 || !isFlat(s.x, s.y)) continue; const d = DOORS.findIndex(([dx, dy]) => inMap(s.x + dx, s.y + dy) && state.road[s.y + dy][s.x + dx]); if (d < 0) continue; placeSight(k, s.x, s.y, d, t.id); return true; }
  return false;
}
