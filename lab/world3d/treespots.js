// Kde a jaké stromy stojí: les, mladé stromky, zahrady, solitéry, aleje, remízky, keře na mezích, lípy u božích muk. Místo i druh závisí jen na poli, při kácení se zbylé stromy nehnou.
import { wallAt } from '../../src/zones.js';
import { pitTrees } from './sandpit3d.js';
import { liftCut } from '../../src/hory.js';
import { N, T, B, REGROW_DAYS, TREES_TO } from '../../src/config.js';
import { state } from '../../src/state.js';
import { landAt, alleyAt, shrineAt, shrineCorner, townDist } from '../../src/countryside.js';
import { arcEdge } from '../../src/curves.js';
import { bendAt, bendOver } from '../../src/roadbend.js';
import { pitAt } from '../../src/raids.js';
import { squareSide } from '../../src/squares.js';
import { sightTrees, squareTrees } from './sights3d.js';
import { nadAt } from '../../src/nadrazi.js';
import { lawnAt } from '../../src/estates.js';
import { lawnTrees } from './panels3d.js';
import { gardenAt, gardenTrees } from './yard3d.js';
import { M, inM, hash, noise, groundY } from './land.js';

const SPRUCE = 0, PINE = 1, BIRCH = 2, OAK = 3, LIME = 4, POPLAR = 5, FRUIT = 6, BUSH = 7;   // pořadí jako SPECIES v trees.js
const SPOT = [[0.25, 0.28], [0.74, 0.68], [0.76, 0.2], [0.24, 0.78], [0.5, 0.49]], KEEP = [0, 1, 1, 2, 2, 3];   // KEEP = kolik stromů stojí na poli podle zásoby dřeva (po čtyřech kusech)
let regrowOf = null, regrowN = -1; const young = new Map();
function syncYoung() { if (regrowOf === state.regrow && regrowN === state.regrow.length) return; regrowOf = state.regrow; regrowN = regrowOf.length; young.clear(); regrowOf.forEach(r => young.set(r.y * N + r.x, r)); }
export function youngStage(x, y) { syncYoung(); const r = young.size && young.get(y * N + x); return !r || state.map[y][x] !== T.GRASS || busy(x, y) ? -1 : Math.max(0, Math.min(2, 2 - Math.floor((r.t - 1) * 3 / REGROW_DAYS))); }
const busy = (x, y) => state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.bridge[y][x] || state.tunnel[y][x];
// Druh lesního stromu: skupiny podle šumu, ať vznikají smrčiny, bory a doubravy, ne směs všeho.
function species(x, y, j) {
  const h = hash(x * 7 + j, y * 3 + j), g = hash(x * 5 + j * 3, y * 9 + 1); if (h > 0.1 + 0.8 * noise(x / 6 + 9, y / 6 + 4)) return noise(x / 9 + 70, y / 9 + 20) * 0.8 + g * 0.2 > 0.56 ? PINE : SPRUCE;
  const q = noise(x / 5 + 31, y / 5 + 60) * 0.75 + g * 0.25; return q < 0.42 ? OAK : q < 0.66 ? BIRCH : LIME;
}
export const ITEM = 7;   // čísel na strom: x, y, z, měřítko, natočení, odstín, druh
export function treeSpots(out, x0, y0, x1, y1) {
  out.length = 0; const add = (fx, fy, size, kind, a, b) => out.push(fx * M, groundY(fx, fy) - 0.12, fy * M, size, a * 40, b, kind);
  const put = (x, y, j, kind, size) => { const u = SPOT[j][0] + (hash(x * 19 + j, y * 23 + j * 3) - 0.5) * 0.34, v = SPOT[j][1] + (hash(x * 29 + j * 13, y * 31 + 7) - 0.5) * 0.34, h = hash(x * 3 + j * 11, y * 5 + j * 7); add(x + u, y + v, size * (0.8 + h * 0.46), kind, h, hash(x * 41 + j, y * 13 + j)); };
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const t = state.map[y][x], bl = state.bld[y][x], h = hash(x * 3 + 1, y * 5 + 2); if (liftCut(x, y)) { if (h < 0.35 && state.hgt[y][x] <= TREES_TO && !bl) put(x, y, 4, BUSH, 0.9); continue; }
    if (t === T.FOREST && !bl && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x]) {
      const n = KEEP[Math.max(1, Math.min(5, Math.ceil(state.stock[y][x] / 4)))]; if (pitAt(x, y)) { for (let j = 0; j < n; j++) add(x + (j & 1 ? 0.94 : 0.06), y + (j & 2 ? 0.94 : 0.06), 0.95 + hash(x + j, y) * 0.3, species(x, y, j), hash(x + j * 5, y), h); continue; }   // kolem kráteru stojí stromy jen v rozích pole
      for (let j = 0; j < n; j++) put(x, y, j, species(x, y, j), 1.08); if (h < 0.3) put(x, y, 3 + (h < 0.15), BUSH, 1.1); continue;
    }
    if (state.road[y][x]) { if (!wallAt(x, y)) roadside(add, x, y); continue; } if (t !== T.GRASS || wallAt(x, y)) continue; const s = youngStage(x, y); if (s >= 0) { for (let j = 0; j < 4; j++) put(x, y, j, species(x, y, j), [0.24, 0.38, 0.55][s]); continue; }
    if (bl === B.HOUSE) { if (state.house[y][x] % 8 < 4 && h < 0.6 && squareSide(x, y) < 0) { const c = Math.floor(h * 1000) % 4; add(x + (c & 1 ? 0.9 : 0.1), y + (c & 2 ? 0.9 : 0.1), h < 0.42 ? 0.8 + h * 0.6 : 0.3 + h * 0.4, h < 0.42 ? FRUIT : h < 0.5 ? LIME : BIRCH, h, h * 1.6 % 1); } continue; }
    if (bl === B.SANDPIT) { pitTrees(x, y, (u, v, z, q) => add(u, v, z, PINE, q, q)); continue; }
    if (bl === B.PLAZA) { squareTrees(x, y, (u, v, z) => add(u, v, z * (0.85 + h * 0.3), LIME, h, h)); continue; }
    if (bl === B.SIGHT) { sightTrees(x, y, (u, v, z) => add(u, v, z, LIME, h, h)); continue; }
    if (busy(x, y) || state.pline[y][x] || arcEdge(x, y) || bendOver(x, y) || nadAt(x, y) || state.hgt[y][x] > TREES_TO) continue; if (lawnAt(x, y)) { lawnTrees(x, y, (u, v, z, k) => add(x + u, y + v, z, k, h * 7 % 1, hash(x + u * 9, y))); continue; }
    if (gardenAt(x, y)) { gardenTrees(x, y, (u, v, z, k) => add(x + u, y + v, z, k, h * 7 % 1, hash(x + u * 9, y))); continue; } const f = landAt(x, y);
    if (f && f.copse) { for (let j = 0; j < 4; j++) put(x, y, j, [OAK, BIRCH, LIME, FRUIT][Math.floor(hash(x + j * 3, y - j) * 4)], j ? 0.72 : 0.9); put(x, y, 4, BUSH, 1.5); add(x + 0.05, y + 0.5, 1.3, BUSH, h, h); add(x + 0.95, y + 0.55, 1.2, BUSH, h * 0.7, 1 - h); continue; }
    if (f && f.past) { if (!f.farm && h < 0.12) put(x, y, 0, h < 0.05 ? OAK : LIME, 0.7); continue; }
    if (f) { if (!f.big && h < 0.13) { const e = hash(x * 9, y * 7), w = 0.04; f.ax ? add(x + w, y + e, 0.7 + h * 3, h < 0.022 ? FRUIT : BUSH, h * 7 % 1, e) : add(x + e, y + w, 0.7 + h * 3, h < 0.022 ? FRUIT : BUSH, h * 7 % 1, e); } continue; }   // keře a hrušně na mezích
    if (h < 0.045) { const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => inM(x + a, y + b) && state.map[y + b][x + a] === T.WATER), k = hash(x * 11, y * 2 + 5); put(x, y, Math.floor(h * 1000) % 5, near ? (k < 0.5 ? POPLAR : BUSH) : k < 0.3 ? BUSH : k < 0.45 ? OAK : k < 0.6 ? BIRCH : k < 0.75 ? LIME : k < 0.88 ? FRUIT : PINE, 0.75 + h * 6); }
  }
}
// Alej: ovocné stromy (kousky z topolů a lip) po obou stranách rovné silnice; u božích muk stojí lípa.
function roadside(add, x, y) {
  if (bendAt(x, y)) return;   // u velkého oblouku by stromy stály ve vozovce
  const a = alleyAt(x, y); if (a > 3) {
    const dx = a & 1, dy = 1 - dx, lane = dx ? y : x, seg = Math.floor(((dx ? x : y) + lane * 3) / 14), q = hash(lane * 3 + 8, seg), kind = q < 0.68 ? FRUIT : q < 0.85 ? LIME : POPLAR, size = kind === FRUIT ? 1.02 : kind === LIME ? 0.62 : 0.7;
    for (const s of [-1, 1]) { if (!(a & (s < 0 ? 4 : 8))) continue; for (const t of kind === FRUIT ? [0.25, 0.75] : [0.5]) { const h = hash(x * 17 + t * 8, y * 13 + s); if (h < 0.06) continue; const c = 0.5 + s * 0.435; add(x + (dx ? t : c), y + (dx ? c : t), size * (0.86 + h * 0.28), kind, h, hash(x + t * 40, y * 3 + s)); } }
  }
  if (shrineAt(x, y)) { const [i, j] = shrineCorner(x, y), h = hash(x, y); add(x + 0.5 + i * 0.82, y + 0.5 + j * 0.62, 0.8, LIME, h, h); }
}
