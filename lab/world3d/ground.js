// Povrch krajiny: tráva, les, pole, dvory podniků, břehy a dno řek, zářezy u portálů tunelů, základy na svahu a okolí za hranicí mapy.
import { sandTile } from './sandpit3d.js';
import { crag, cascade } from './valley3d.js';
import { N, NY, T, B } from '../../src/config.js';
import { state } from '../../src/state.js';
import { isMouth, isWallRamp, rawCorners, landCorners, inTube, tunnelAxis } from '../../src/world.js';
import { panelAt } from '../../src/estates.js';
import { crownAt } from '../../src/zones.js';
import { isCanal } from '../../src/ships.js';
import { laneAt } from '../../src/locks.js';
import { DEEP, lockTile } from './locks3d.js';
import { landAt } from '../../src/countryside.js';
import { cropCode } from './crops.js';
import { Buf, FAR, BASE } from './buf.js';
import { LAY } from './tex.js';
import { padOf } from './roadera.js';
import { sightYard } from './sights3d.js';
import { TREES_TO, ROCK_FROM } from '../../src/config.js';
import { CUT, M, LEV, BED, inM, isWater, noise, hash, groundY, flip, floorLevel } from './land.js';

const mix = (c, r, g, b, t) => { c[0] += (r - c[0]) * t; c[1] += (g - c[1]) * t; c[2] += (b - c[2]) * t; };
const hgt = (x, y) => state.hgt[Math.max(0, Math.min(NY, y))][Math.max(0, Math.min(N, x))];
const wetOrOut = (x, y) => !inM(x, y) ? isWater(Math.max(0, Math.min(N - 1, x)), Math.max(0, Math.min(NY - 1, y))) : state.map[y][x] === T.WATER;
// Barva trávy v rohu (x, y) mapy: skvrny, tmavší v lese, písek u vody, výš sušší. Společná pro všechna čtyři pole kolem rohu, takže přechody nemají hrany.
export function cornerColor(x, y, c) {
  const n = noise(x / 7 + 3, y / 7) * 0.65 + noise(x / 2.4 + 50, y / 2.4) * 0.35; let w = 0, f = 0;
  for (let j = -1; j <= 0; j++) for (let i = -1; i <= 0; i++) { const a = Math.max(0, Math.min(N - 1, x + i)), b = Math.max(0, Math.min(NY - 1, y + j)), t = state.map[b][a]; if (t === T.WATER) { if (!state.stock[b][a]) w++; } else if (t === T.FOREST) f++; }
  c[0] = 98; c[1] = 144; c[2] = 62; mix(c, 138, 164, 82, n); const h = hgt(x, y); if (h > 1) mix(c, 140, 150, 96, Math.min(0.5, (h - 1) * 0.07)); if (h > TREES_TO) mix(c, 150, 146, 120, Math.min(0.75, (h - TREES_TO) * 0.2)); if (h >= ROCK_FROM) mix(c, 168, 164, 156, Math.min(0.85, (h - ROCK_FROM + 1) * 0.16 + n * 0.3));   // nad hranicí lesa suchá tráva a kamení

  if (f) mix(c, 66, 94, 46, f * 0.2); if (w === 4) { c[0] = 74; c[1] = 88; c[2] = 72; } else if (w) mix(c, 206, 190, 140, 0.45 + w * 0.12); return c;
}
export function cornerNormal(x, y, o) { const a = (hgt(x + 1, y) - hgt(x - 1, y)) * LEV / (2 * M), b = (hgt(x, y + 1) - hgt(x, y - 1)) * LEV / (2 * M), L = Math.hypot(a, 1, b); o[0] = -a / L; o[1] = 1 / L; o[2] = -b / L; return o; }

// Dvory a zpevněné plochy podle budovy: [vrstva, barva]
const YARD = {
  [B.SANDPIT]: ['sand', '#d9c795'],
  [B.COAL]: ['gravel', '#6e6860'], [B.IRON]: ['gravel', '#94705a'], [B.QUARRY]: ['gravel', '#b9b4a4'], [B.BRICK]: ['gravel', '#b08468'], [B.FARM]: ['sand', '#a99a6c'], [B.MILL]: ['gravel', '#b3a88e'], [B.LUMBER]: ['sand', '#9a8460'], [B.SAWMILL]: ['sand', '#b39c70'],
  [B.POWER]: ['gravel', '#8f8e88'], [B.SMELTER]: ['gravel', '#7f766e'], [B.FACTORY]: ['concrete', '#a5a297'], [B.HOPYARD]: ['field', '#a08058'], [B.BREWERY]: ['concrete', '#a39c8e'], [B.VINEYARD]: ['field', '#a58c60'], [B.NUCLEAR]: ['concrete', '#aeb0aa'], [B.HQ]: ['concrete', '#aba89c'], [B.BORDER]: ['gravel', '#a39d8d'], [B.SUBST]: ['gravel', '#a8a69c'], [B.EXPORT]: ['gravel', '#a8a69c'], [B.STORE]: ['gravel', '#b0aea2'],
  [B.DEPOT]: ['gravel', '#a09a8a'], [B.RDEPOT]: ['gravel', '#8f887b'], [B.SHED]: ['gravel', '#8f887b'], [B.RSTOP]: ['gravel', '#9c968a'],
};
const TOWN_GRASS = [124, 154, 80];

const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], NN = [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]], CX = [0, 1, 1, 0], CY = [0, 0, 1, 1];
// Vjezdy do tunelu na poli uvnitř kopce: směry, kterými je hned vedle volná trať.
export function portals(x, y) { if (!inTube(x, y)) return []; const ax = tunnelAxis(x, y); return (ax === 'x' ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]).filter(([dx, dy]) => inM(x + dx, y + dy) && !inTube(x + dx, y + dy)); }
export { CUT };

// Vjezd do tunelu: rovný zářez ve svahu. Po stranách pokračuje svah a drží ho kamenné zdi.
function mouth(b, x, y, lay) {
  const ax = state.tunnel[y][x] % 2 === 1, h = Math.min(...rawCorners(x, y)) * LEV, e = 1e-4, P = (u, s, y0) => ax ? [(x + u) * M, y0, (y + s) * M] : [(x + s) * M, y0, (y + u) * M], g = (u, s) => ax ? groundY(x + u * 0.9998 + e, y + s) : groundY(x + s, y + u * 0.9998 + e);
  const c = i => C[i], idx = (u, s) => ax ? (u ? (s ? 2 : 1) : s ? 3 : 0) : u ? (s ? 2 : 3) : s ? 1 : 0;
  for (const [p, q] of [[0, 0.5 - CUT], [0.5 + CUT, 1]]) { const i0 = b.n; for (const [u, s] of [[0, p], [1, p], [1, q], [0, q]]) { const o = idx(u, s > 0.5 ? 1 : 0); b.v(...P(u, s, g(u, s < 0.5 ? Math.max(0, s - e) : Math.min(1 - e, s + e))), ...NN[o], ...c(o), u, s, lay); } if (ax) { b.tri(i0, i0 + 2, i0 + 1); b.tri(i0, i0 + 3, i0 + 2); } else { b.tri(i0, i0 + 1, i0 + 2); b.tri(i0, i0 + 2, i0 + 3); } }
  b.poly([P(0, 0.5 - CUT, h - 0.02), P(1, 0.5 - CUT, h - 0.02), P(1, 0.5 + CUT, h - 0.02), P(0, 0.5 + CUT, h - 0.02)], [0, 1, 0], '#7d7a62', LAY.gravel);
  for (const k of [-1, 1]) { const s = 0.5 + k * CUT, a = g(0, s + k * e), d = g(1, s + k * e); if (Math.max(a, d) < h + 0.1) continue; b.poly([P(0, s, h - 0.3), P(1, s, h - 0.3), P(1, s, d + 0.12), P(0, s, a + 0.12)], ax ? [0, 0, -k] : [-k, 0, 0], '#b9ae98', LAY.stone); b.beam(...P(0, s, a + 0.15), ...P(1, s, d + 0.15), 0.42, '#cfc5ae'); }
}
// Rohy povrchu pole i se základem (v hladinách).
// Pod silnicí na koruně přehrady zůstává země, jaká je: zeď pod ní kreslí dam3d.js.
const floorOf = (x, y) => crownAt(x, y) ? -1 : floorLevel(x, y), cornersOf = (x, y) => crownAt(x, y) ? rawCorners(x, y) : landCorners(x, y);
const surface = (x, y) => { const f = floorOf(x, y); return f >= 0 ? [f, f, f, f] : cornersOf(x, y); };
function tile(b, x, y) {
  const bl = state.bld[y][x], f = floorOf(x, y), c = f >= 0 ? [f, f, f, f] : cornersOf(x, y), forest = state.map[y][x] === T.FOREST && !bl, flat = f >= 0, ramp = !flat && isWallRamp(x, y); let lay = forest ? LAY.forest : LAY.grass, own = null, turn = false, code = 255;
  for (let i = 0; i < 4; i++) { cornerColor(x + CX[i], y + CY[i], C[i]); if (flat) { NN[i][0] = 0; NN[i][1] = 1; NN[i][2] = 0; } else if (ramp) { const p = (c[0] - c[1]) * LEV / M, q = (c[0] - c[3]) * LEV / M, l = Math.hypot(p, 1, q); NN[i][0] = p / l; NN[i][1] = 1 / l; NN[i][2] = q / l; } else cornerNormal(x + CX[i], y + CY[i], NN[i]); }
  if (bl === B.SANDPIT && sandTile(b, x, y, cornerColor)) return;   // jáma pískovny má vlastní povrch
  const sy = bl === B.PLAZA || bl === B.SIGHT ? sightYard(x, y) : null; if (sy) { lay = LAY[sy[0]]; own = sy[1]; } else if (bl === B.LOAD || bl === B.UNLOAD || bl === B.PAX) { const [l, c] = padOf(x, y); lay = LAY[l]; own = c; } else if (bl && YARD[bl]) { lay = LAY[YARD[bl][0]]; own = YARD[bl][1]; } else if (bl === B.HOUSE) { if (state.house[y][x] % 8 === 4 && !panelAt(x, y, 4, state.hyr[y][x] + 1700) || state.house[y][x] % 8 === 5) { lay = LAY.concrete; own = '#a8a496'; } else for (let i = 0; i < 4; i++) mix(C[i], ...TOWN_GRASS, 0.5); }
  else if (!bl) { const f = landAt(x, y); if (f && f.past) for (let i = 0; i < 4; i++) mix(C[i], 158, 186, 88, 0.55); else if (f && !f.copse) { code = cropCode(f); turn = f.ax === 1; const s = 187 + hash(f.id, f.late) * 22 + hash(x, y) * 7; for (let i = 0; i < 4; i++) C[i][0] = C[i][1] = C[i][2] = s; } }   // barvu plodiny dodá tabulka (crops.js), tady je jen odstín pole
  if (own) { const q = parseInt(own.slice(1), 16), s = 0.95 + hash(x, y) * 0.08; for (let i = 0; i < 4; i++) { C[i][0] = (q >> 16) * s; C[i][1] = ((q >> 8) & 255) * s; C[i][2] = (q & 255) * s; } }
  const cut = inTube(x, y) && portals(x, y).length ? tunnelAxis(x, y) : null;
  if (isMouth(x, y)) return mouth(b, x, y, lay);
  if (cut) {   // zářez: uprostřed pole terén chybí, je tam tunel (ways.js)
    const X = cut === 'x', G = (u, s) => groundY(x + Math.max(1e-4, Math.min(0.9999, X ? u : s)), y + Math.max(1e-4, Math.min(0.9999, X ? s : u)));
    for (const [p, q] of [[0, 0.5 - CUT], [0.5 + CUT, 1]]) { let l = 0, m = 0; for (let i = 0; i <= 4; i++) { const u = i / 4, V = s => { const U = X ? u : s, W = X ? s : u, w = k => (CX[k] ? U : 1 - U) * (CY[k] ? W : 1 - W), sum = (A, z) => A.reduce((t, a, k) => t + a[z] * w(k), 0); return b.v((x + U) * M, G(u, s), (y + W) * M, sum(NN, 0), sum(NN, 1), sum(NN, 2), sum(C, 0), sum(C, 1), sum(C, 2), U, W, lay); }, a = V(p), c = V(q); if (i) { if (X) { b.tri(l, m, c); b.tri(l, c, a); } else { b.tri(l, c, m); b.tri(l, a, c); } } l = a; m = c; } }   // po kouscích, protože úhlopříčka pole láme i hranu zářezu
  } else {
  b.alpha = code; const i0 = b.n; for (let i = 0; i < 4; i++) { const u = CX[i], v = CY[i]; b.v((x + u) * M, c[i] * LEV, (y + v) * M, ...NN[i], ...C[i], turn ? v : u, turn ? u : v, lay); } b.alpha = 255;
  if (flip(c)) { b.tri(i0, i0 + 3, i0 + 1); b.tri(i0 + 1, i0 + 3, i0 + 2); } else { b.tri(i0, i0 + 2, i0 + 1); b.tri(i0, i0 + 3, i0 + 2); }
  }
  const open = cut && (flat || ramp) ? portals(x, y) : null;
  if (flat || ramp) for (let i = 0; i < 4; i++) {   // základ: kamenné stěny tam, kde plošina nebo šikmá silnice přečnívá terén
    const j = (i + 1) % 4, ax = x + CX[i], ay = y + CY[i], bx = x + CX[j], by = y + CY[j], ha = state.hgt[ay][ax], hb = state.hgt[by][bx], p = c[i], q = c[j]; if (ha >= p && hb >= q) continue;
    const nx = [0, 1, 0, -1][i], ny = [-1, 0, 1, 0][i]; const gap = open && open.some(d => d[0] === nx && d[1] === ny);   // tady je portál tunelu (ways.js), stěna jen po jeho stranách
    const o = inM(x + nx, y + ny) ? surface(x + nx, y + ny) : null; if (o && o[(i + 3) % 4] >= p && o[(i + 2) % 4] >= q) continue;   // soused, který stojí stejně vysoko, stěnu zakryje
    if (gap) { for (const [s, t] of [[0, 0.5 - CUT], [0.5 + CUT, 1]]) { const P = (k, g, z) => [(ax + (bx - ax) * k) * M, (g + (z - g) * k) * LEV, (ay + (by - ay) * k) * M]; b.poly([P(s, Math.min(ha, p) - 0.06, Math.min(hb, q) - 0.06), P(t, Math.min(ha, p) - 0.06, Math.min(hb, q) - 0.06), P(t, p, q), P(s, p, q)], [nx, 0, ny], '#b3a992', LAY.stone); } continue; }
    b.poly([[ax * M, Math.min(ha, p) * LEV - 0.3, ay * M], [bx * M, Math.min(hb, q) * LEV - 0.3, by * M], [bx * M, q * LEV, by * M], [ax * M, p * LEV, ay * M]], [nx, 0, ny], '#b3a992', LAY.stone);
    const k = 0.09, e = h => h * LEV - 0.45; b.poly([[ax * M + nx * k, e(p), ay * M + ny * k], [bx * M + nx * k, e(q), by * M + ny * k], [bx * M + nx * k, q * LEV, by * M + ny * k], [ax * M + nx * k, p * LEV, ay * M + ny * k]], [nx, 0, ny], '#d8cfb8', LAY.concrete);   // římsa: horní hrana je vidět i z dálky
  }
}
// Vodní pole: 3 × 3 body. Kde sousedí souš, je břeh, jinde dno; hladina je jedna velká plocha (water.js) a břeh vyjde sám tam, kde ji terén protne.
function bed(b, x, y) {
  const i0 = b.n, c = [0, 0, 0], H = state.hgt[y][x] * LEV;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    let deep = true; if (i !== 1 && j !== 1) { const a = x + (i ? 1 : -1), e = y + (j ? 1 : -1); deep = wetOrOut(a, y) && wetOrOut(x, e) && wetOrOut(a, e); } else if (i !== 1) deep = wetOrOut(x + (i ? 1 : -1), y); else if (j !== 1) deep = wetOrOut(x, y + (j ? 1 : -1));
    if (deep) { c[0] = 78; c[1] = 92; c[2] = 74; } else if (i !== 1 && j !== 1) cornerColor(x + i / 2, y + j / 2, c); else { cornerColor(x + (i === 2 ? 1 : 0), y + (j === 2 ? 1 : 0), c); const r = c[0], g = c[1], q = c[2]; cornerColor(x + (i ? 1 : 0), y + (j ? 1 : 0), c); mix(c, r, g, q, 0.5); mix(c, 206, 190, 140, 0.3); }
    b.v((x + i / 2) * M, H + (deep ? BED + (i === 1 && j === 1 ? 0 : 0.3) : 0), (y + j / 2) * M, 0, 1, 0, c[0], c[1], c[2], i / 2, j / 2, LAY.sand);
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const a = i0 + j * 3 + i; if ((i + j) % 2) { b.tri(a, a + 3, a + 1); b.tri(a + 1, a + 3, a + 4); } else { b.tri(a, a + 4, a + 1); b.tri(a, a + 3, a + 4); } }
}
// Pole kanálu: rovné dno a svislé kamenné zdi s římsou podél břehu. Kde navazuje na řeku, zakryje čelo šikmý břeh sousedního pole.
const EDGE = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function canal(b, x, y) {
  const lane = laneAt(x, y); if (lane) return lockTile(b, lane.q, lane.i); const L = state.hgt[y][x] * LEV, F = L - DEEP, P = (u, h, v) => [(x + u) * M, h, (y + v) * M]; b.poly([P(0, F, 0), P(1, F, 0), P(1, F, 1), P(0, F, 1)], [0, 1, 0], '#4e5c4a', LAY.sand);
  for (const [dx, dy] of EDGE) {
    const wet = wetOrOut(x + dx, y + dy), n = [-dx, 0, -dy], at = (s, h, i = 0) => dx ? P(dx > 0 ? 1 - i : i, h, s) : P(s, h, dy > 0 ? 1 - i : i);
    if (wet) { if (inM(x + dx, y + dy) && !isCanal(x + dx, y + dy)) for (const s of [0, 1]) { const cx = x + (dx ? +(dx > 0) : s), cy = y + (dx ? s : +(dy > 0)); if (!(wetOrOut(cx, cy) && wetOrOut(cx - 1, cy) && wetOrOut(cx, cy - 1) && wetOrOut(cx - 1, cy - 1))) b.poly([at(s, F), at(s, L), at(0.5, F)], n, '#8d8a72', LAY.sand); } continue; }
    b.poly([at(0, F), at(1, F), at(1, L + 0.16), at(0, L + 0.16)], n, '#a39d90', LAY.stone);
    b.poly([at(0, L + 0.16), at(1, L + 0.16), at(1, L + 0.16, 0.06), at(0, L + 0.16, 0.06)], [0, 1, 0], '#cdc5b2', LAY.concrete); b.poly([at(0, L - 0.3, 0.06), at(1, L - 0.3, 0.06), at(1, L + 0.16, 0.06), at(0, L + 0.16, 0.06)], n, '#bdb5a2', LAY.concrete); b.poly([at(0, L, 0), at(1, L, 0), at(1, L + 0.16, 0), at(0, L + 0.16, 0)], [dx, 0, dy], '#bdb5a2', LAY.concrete);
  }
}
export function ground(b, x0, y0, x1, y1) { b.sec = BASE; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (isCanal(x, y) || state.map[y][x] === T.WATER && laneAt(x, y)) canal(b, x, y); else if (state.map[y][x] === T.WATER) bed(b, x, y); else if (!crag(b, x, y)) { tile(b, x, y); cascade(b, x, y); } }

// Les z dálky: místo stromů zvlněný povrch korun (kreslí se, jen když jsou skutečné stromy vypnuté).
export function canopy(b, x, y) {
  const c = [], n = [0, 1, 0], open = (i, j) => { const a = x + i, e = y + j; return !inM(a, e) || (state.map[e][a] === T.FOREST && !state.bld[e][a]); }, i0 = b.n; b.sec = FAR;
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {   // okraj lesa klesá k zemi, uvnitř zůstává nahoře
    const di = i === 1 ? 0 : i ? 1 : -1, dj = j === 1 ? 0 : j ? 1 : -1, full = open(di, 0) && open(0, dj) && open(di, dj), h = hash(x * 2 + i, y * 2 + j), t = full ? 7.5 + 4.5 * h : 1.2 + 2.5 * h, k = 0.72 + 0.4 * h + (full ? 0.1 : -0.12), s = noise(x / 6 + 9, y / 6 + 4);
    const fx = x + i / 2 + (full ? 0 : -di * 0.08), fy = y + j / 2 + (full ? 0 : -dj * 0.08); n[0] = full ? (h - 0.5) * 0.5 : di * 0.6; n[2] = full ? (hash(x * 2 + i + 40, y * 2 + j) - 0.5) * 0.5 : dj * 0.6; const L = Math.hypot(n[0], 1, n[2]);
    b.v(fx * M, groundY(fx, fy) + t, fy * M, n[0] / L, 1 / L, n[2] / L, (58 + 34 * s) * k, (92 + 26 * s) * k, (48 + 6 * s) * k, i / 2, j / 2, LAY.forest);
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const a = i0 + j * 3 + i; if ((i + j) % 2) { b.tri(a, a + 3, a + 1); b.tri(a + 1, a + 3, a + 4); } else { b.tri(a, a + 4, a + 1); b.tri(a, a + 3, a + 4); } }
  b.sec = BASE;
}

// Okolí za hranicí mapy: prstence, které od okraje plynule klesají do roviny a mizí v mlze. Řeky pokračují rovně ven.
const RINGS = [0, 2, 6, 14, 30, 70, 260];
export function outside() {
  const b = new Buf(16384), c = [0, 0, 0];
  const at = (x, y, r) => {   // roh mapy (x, y) posunutý o r polí ven
    const w = (r < 14 || river(x, y)) && (wetOrOut(x - 1, y - 1) || wetOrOut(x, y - 1) || wetOrOut(x - 1, y) || wetOrOut(x, y)), k = Math.max(0, 1 - r / 22), h = hgt(x, y) * LEV; cornerColor(x, y, c); if (r && !w) mix(c, 119, 154, 73, Math.min(1, r / 14)); mix(c, 142, 160, 120, Math.min(0.35, r / 200)); return w && allWet(x, y) ? BED : h * k * k * (3 - 2 * k);
  };
  // Řeka (úzká voda na okraji) teče dál za obzor, jezero se za okrajem mapy uzavře.
  const river = (x, y) => { const side = !y || y === NY ? [1, 0] : [0, 1]; let n = 0; for (const s of [-1, 1]) for (let i = 0; i < 6 && wetOrOut(x + side[0] * (s > 0 ? i : -1 - i), y + side[1] * (s > 0 ? i : -1 - i)); i++) n++; return n < 5; };
  const allWet = (x, y) => wetOrOut(x - 1, y - 1) && wetOrOut(x, y - 1) && wetOrOut(x - 1, y) && wetOrOut(x, y);
  const sides = [[0, 0, 1, 0, 0, -1], [N, 0, 0, 1, 1, 0], [N, NY, -1, 0, 0, 1], [0, NY, 0, -1, -1, 0]];
  for (const [sx, sy, dx, dy, ox, oy] of sides) {
    const put = (i, r) => { const x = sx + dx * i, y = sy + dy * i, h = at(x, y, r); return b.v((x + ox * r) * M, h, (y + oy * r) * M, 0, 1, 0, c[0], c[1], c[2], (dx ? x : y), r, LAY.grass); };
    for (let q = 0; q + 1 < RINGS.length; q++) { let a = put(0, RINGS[q]), d = put(0, RINGS[q + 1]); for (let i = 1; i <= (dx ? N : NY); i++) { const e = put(i, RINGS[q]), f = put(i, RINGS[q + 1]); b.tri(a, e, f); b.tri(a, f, d); a = e; d = f; } }
    const cx = ox - dx, cy = oy - dy, grid = [];   // roh: stejné prstence do obou stran
    for (let j = 0; j < RINGS.length; j++) for (let i = 0; i < RINGS.length; i++) { const r = Math.max(RINGS[i], RINGS[j]), h = at(sx, sy, r); grid.push(b.v((sx + cx * RINGS[i]) * M, h, (sy + cy * RINGS[j]) * M, 0, 1, 0, c[0], c[1], c[2], RINGS[i], RINGS[j], LAY.grass)); }
    for (let j = 0; j + 1 < RINGS.length; j++) for (let i = 0; i + 1 < RINGS.length; i++) { const p = j * RINGS.length + i, up = cx * cy > 0; const q = [grid[p], grid[p + 1], grid[p + RINGS.length + 1], grid[p + RINGS.length]]; if (up) { b.tri(q[0], q[2], q[1]); b.tri(q[0], q[3], q[2]); } else { b.tri(q[0], q[1], q[2]); b.tri(q[0], q[2], q[3]); } }
  }
  return b.geometry();
}
