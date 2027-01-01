// Skutečné hory: poslední krok nové skutečné mapy zvedne okolí vybraných vrcholů nad strop výšek v datech (14 hladin) a postaví, co na nich je.
// Města, cesty, podniky, hrady i voda zůstanou, kde jsou: pod nimi a těsně kolem se výška nemění. Podklady: NAVRH-hory-a-nadrazi.md.
import { N, NY, T, B, TREES_TO } from './config.js';
import { state } from './state.js';
import { tileAt, onCzechia } from './cesko.js';
import { placeSight, bareTile, midLevel, spanOf, terrace } from './sights.js';
import { inMap } from './world.js';
import { yearOf } from './eras.js';

// geo = skutečná poloha, top = hladina vrcholu, drop = o kolik hladin na pole klesá, k = stavba na vrcholu (sights.js)
export const PEAKS = [{ name: 'Sněžka', geo: [50.736, 15.74], top: 24, drop: 0.75, k: 'snezka' },
  { name: 'Praděd', geo: [50.083, 17.231], top: 21, drop: 0.7, k: 'praded' }, { name: 'Kleť', geo: [48.865, 14.284], top: 18, drop: 0.75, k: 'klet' }, { name: 'Libín', geo: [48.98, 14.0], top: 16, drop: 0.7, k: 'libin' }, { name: 'Štěpánka', geo: [50.7466, 15.3659], top: 16, drop: 0.7, k: 'stepanka' },
  { name: 'Děčínský Sněžník', geo: [50.793, 14.109], top: 12, drop: 0.8, k: 'sneznik' }, { name: 'Kraví hora', geo: [48.711, 14.731], top: 13, drop: 0.65, k: 'kravihora' }, { name: 'Diana', geo: [50.22, 12.87], top: 8, drop: 0.8, k: 'diana' },
];
const PAD = 3, WIDE = 5;   // kolik polí kolem staveb zůstane beze změny, ať se k nim dá dojet; u hradů a střediska víc, ať je místo na zastávku
function raise(p) {
  const [px, py] = tileAt(...p.geo); if (px < 8 || py < 8 || px > N - 9 || py > NY - 9) return null;
  const R = Math.ceil(p.top / p.drop) + 4, x0 = Math.max(0, px - R), y0 = Math.max(0, py - R), W = Math.min(N, px + R) - x0 + 1, H = Math.min(NY, py + R) - y0 + 1, h = new Int16Array(W * H), hold = new Uint8Array(W * H);
  const stop = (x, y, d) => { for (let b = y - d; b <= y + d + 1; b++) for (let a = x - d; a <= x + d + 1; a++) if (a >= x0 && b >= y0 && a < x0 + W && b < y0 + H) hold[(b - y0) * W + a - x0] = 1; };
  for (let y = y0 - WIDE; y < y0 + H + WIDE; y++) for (let x = x0 - WIDE; x < x0 + W + WIDE; x++) { if (!inMap(x, y)) continue; if (state.map[y][x] === T.WATER) stop(x, y, 0); else if (!bareTile(x, y)) stop(x, y, state.bld[y][x] === B.SIGHT ? WIDE : PAD); }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = x0 + i, y = y0 + j, k = j * W + i, was = state.hgt[y][x], e = Math.min(i, j, W - 1 - i, H - 1 - j) === 0, d = Math.max(0, Math.hypot(x - px - 1, y - py - 1) - 1.5), bump = Math.sin(x * 0.9 + y * 0.4) * 0.5 + Math.sin(y * 0.8 - x * 0.5) * 0.5; h[k] = hold[k] || e ? was : Math.max(was, Math.round(p.top - d * p.drop + (d > 2 ? bump : 0))); }
  for (let go = true; go;) {   // sousední rohy se smějí lišit nejvýš o 1: co je moc vysoko, klesne
    go = false; for (const s of [1, -1]) for (let n = 0; n < W * H; n++) { const k = s > 0 ? n : W * H - 1 - n, i = k % W, j = (k - i) / W; if (!i || !j || i === W - 1 || j === H - 1) continue; let m = h[k]; for (const q of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) m = Math.min(m, h[k + q] + 1); if (m < h[k] && !hold[k]) { h[k] = m; go = true; } }
  }
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) state.hgt[y0 + j][x0 + i] = h[j * W + i];
  for (let y = y0; y < y0 + H - 1; y++) for (let x = x0; x < x0 + W - 1; x++) if (state.map[y][x] === T.FOREST && state.hgt[y][x] > TREES_TO) { state.map[y][x] = T.GRASS; state.stock[y][x] = 0; }   // nad hranicí lesa je tráva a kámen
  return [px, py];
}
// Volá se na konci tvorby skutečné mapy, když už všechno ostatní stojí.
export function raisePeaks() {
  if (!onCzechia() || N < 1024) return;
  for (const p of PEAKS) {
    const at = raise(p); if (!at || !p.k) continue; const l = [];   // stavba na nejvyšší místo do 4 polí, vršek se pod ní srovná
    const [w, h] = spanOf(p.k, 1); for (let y = at[1] - 4; y <= at[1] + 4; y++) for (let x = at[0] - 4; x <= at[0] + 4; x++) l.push([x, y, midLevel(x, y, w, h) - Math.hypot(x - at[0], y - at[1]) * 0.1]);
    for (const [x, y] of l.sort((a, b) => b[2] - a[2])) { const run = terrace(x, y, w, h, midLevel(x, y, w, h)); if (!run) continue; run(); placeSight(p.k, x, y, 1); for (let b = y - 1; b <= y + h; b++) for (let a = x - 1; a <= x + w; a++) if (state.map[b][a] === T.FOREST) { state.map[b][a] = T.GRASS; state.stock[b][a] = 0; } break; }   // kolem věže mýtina
  }
}
// Lanovka na Sněžku: z dolní stanice v Peci přes Růžovou horu na vrchol. Dvousedačky 1949–2012, kabinky od roku 2014; mezitím stojí jen stožáry.
export const LIFT = { from: 1949, chairs: 2012, cabins: 2014, mid: 0.62 };
export function liftLine() { const a = state.sights.find(s => s.k === 'pec'), b = state.sights.find(s => s.k === 'snezka'); return a && b ? { a, b } : null; }
export const liftKind = y => y < LIFT.from ? null : y <= LIFT.chairs ? 'chair' : y < LIFT.cabins ? 'none' : 'cabin';
// Průsek v lese pod lanovkou: pás asi dvou polí podél lana, dokud lanovka stojí. cutSign = podpis pro výřez mapy, ať se stromy přestaví jen tam.
let cutAt = -1, cut = null, cutOf = null;
function cutLine() {
  if (cutAt === state.day && cutOf === state.sights) return cut; cutAt = state.day; cutOf = state.sights; const l = liftKind(yearOf(state.day, state.startYear)) && liftLine(); return cut = l ? [l.a.x + l.a.w / 2, l.a.y + l.a.h / 2, l.b.x + l.b.w / 2, l.b.y + l.b.h / 2] : null;
}
export function liftCut(x, y) {
  const c = cutLine(); if (!c) return false; const dx = c[2] - c[0], dy = c[3] - c[1], n = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((x + 0.5 - c[0]) * dx + (y + 0.5 - c[1]) * dy) / n)); return Math.hypot(x + 0.5 - c[0] - dx * t, y + 0.5 - c[1] - dy * t) < 0.95;
}
export function cutSign(x0, y0, x1, y1) { const c = cutLine(); return c && Math.min(c[0], c[2]) - 1 < x1 && Math.max(c[0], c[2]) + 1 > x0 && Math.min(c[1], c[3]) - 1 < y1 && Math.max(c[1], c[3]) + 1 > y0 ? Math.round(c[0] * 7 + c[1] * 131 + c[2] * 997 + c[3] * 7919) | 1 : 0; }
