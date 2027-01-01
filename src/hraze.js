// Přehradní hráze na skutečné mapě. Řeka nad každou z nich leží o 1 až 3 výšky výš než pod ní, i s krajinou kolem, a to už od začátku hry: kde hráz teprve bude, tečou peřeje.
// Dva roky před dokončením začne růst zeď (damStage), pak se údolí napustí (dams.js).
// Pouští se jednou při zakládání mapy (generation.js), po terénu a před městy. Simulace, nezná obrazovku; model je v lab/world3d/dam3d.js.
// state.walls = [{ name, year: rok dokončení, x, y, ax, d, n, w0, w1, lo, hi }]: zeď leží na n polích v řadě od (x, y) napříč tokem, ax = osa toku ('x' nebo 'y'), d = směr po proudu (1 nebo −1),
// w0 a w1 = první a poslední pole řady, kudy tekla řeka, lo a hi = dolní a horní hladina.
import { N, NY, T } from './config.js';
import { state } from './state.js';
import { tilesOf } from './zones.js';

// Kde hráz stojí a o kolik výšek vodu zvedne (poloha z map, výška podle toho, jak je vysoká ve skutečnosti: Orlík a Dalešice nejvíc, nížinné zdrže nejmíň).
const SITES = { 'Slapy': [49.823, 14.434, 2], 'Orlík': [49.607, 14.181, 3], 'Lipno': [48.633, 14.237, 2], 'Nechranice': [50.355, 13.43, 2], 'Švihov': [49.72, 15.09, 2], 'Vranov': [48.905, 15.81, 2], 'Dalešice': [49.125, 16.13, 3], 'Nové Mlýny': [48.86, 16.72, 1], 'Slezská Harta': [49.89, 17.58, 3], 'Orava': [49.372, 19.553, 2], 'Liptovská Mara': [49.10, 19.49, 2], 'Domaša': [49.02, 21.70, 2], 'Nosice': [49.13, 18.36, 1], 'Sĺňava': [48.54, 17.81, 1], 'Kráľová': [48.19, 17.83, 1], 'Hrušov': [47.98, 17.36, 1] };
const APRON = 2, FLAT = 8, FALL = 4;   // kolik polí za zdí zabere patka a vývar; do kolika polí od zvednuté vody je krajina zvednutá celá a po kolika polích pak o jednu výšku klesne

// Hladina, ke které patří krajina v rohu (x, y), dokud se mapa zakládá (jinak 0). Nahrazuje dřívější „řeka má výšku 0“.
let base = null; export const floorAt = (x, y) => base ? base[y * (N + 1) + x] : 0; export function resetBase() { base = null; state.walls = null; }

// Pole, která zeď zabírá: řada zdi a patka pod ní.
export function wallTiles(w, apron = APRON) { const out = []; for (let i = 0; i < w.n; i++) for (let a = 0; a <= apron; a++) out.push(w.ax === 'x' ? { x: w.x + a * w.d, y: w.y + i } : { x: w.x + i, y: w.y + a * w.d }); return out; }

// Mola u hotové hráze, jedno nad ní a jedno pod ní (lodka.js, dam3d.js): { x, y: pole vody, dx, dy: směr z břehu na vodu, up: nad hrází }. Stojí u břehu blízko zdi, horní o pole dál, ať je mimo věž hráze.
export const PIER = { len: 0.44, half: 0.085 };   // délka od hrany břehu a půlka šířky (pole)
export function piersOf(w) {
  if (damStage(w) <= BUILD) return []; const out = [], wet = (x, y) => wetAt(x, y) && !state.bridge[y][x] && !state.road[y][x] && state.stock[y][x] !== 2, [p, q] = w.ax === 'x' ? [0, 1] : [1, 0];
  for (const up of [true, false]) { let best = null; for (let k = 0; k < 6; k++) for (let s = -4; s < w.n + 4; s++) for (const d of [1, -1]) {
    const [x, y] = at(w, up ? -1 - k : APRON + 1 + k, s), a = x - p * d, b = y - q * d; if (!wet(x, y) || !wet(x + p * d, y + q * d) || a < 0 || b < 0 || a >= N || b >= NY || state.map[b][a] === T.WATER || state.bld[b][a] || state.rail[b][a] || state.road[b][a] || state.bridge[b][a] || state.hgt[y][x] !== (up ? w.hi : w.lo)) continue;
    const c = (up && !k ? 5 : k * 3) + Math.min(Math.abs(s - w.w0), Math.abs(s - w.w1)); if (!best || c < best.c) best = { x, y, dx: p * d, dy: q * d, up, c }; } if (best) out.push(best); }
  return out;
}

// Silnice po koruně hotové hráze: ulice (nestojí údržbu a nejde zbourat) na rovném základu o úroveň výš než nádrž, stejně jako okolní země, v celé délce zdi. Na koncích na ni hráč naváže svou silnicí. Vrací true, když ji položila.
export function layCrown(w) {
  const row = wallTiles(w, 0); if (row.every(t => state.road[t.y][t.x])) return false;
  for (const { x, y } of row) { state.map[y][x] = T.GRASS; state.stock[y][x] = 0; state.road[y][x] = 2; state.fnd[y][x] = w.hi + 2; } state.redraw = true; return true;
}
export function layCrowns() { for (const w of state.walls || []) if (damStage(w) > BUILD) layCrown(w); }

// Jak je hráz daleko: 0 = peřeje, 1 až BUILD = zeď roste, BUILD + 1 = hotová přehrada.
export const BUILD = 4, YARD = 720;
export function damStage(w) {
  const d = (state.dams || []).find(q => q.name === w.name); if (d && d.st >= 2) return BUILD + 1; const left = (d ? d.due : (w.year - state.startYear) * 360) - state.day;
  return left <= 0 ? BUILD + 1 : left > YARD && !(d && d.site) ? 0 : 1 + Math.min(BUILD - 1, Math.floor(damPart(w) * BUILD));
}
// Jaká část zdi už stojí (0–1): poslední dva roky roste sama, staveniště (staveniste.js) ji postaví dřív podle dovezeného materiálu.
export function damPart(w) {
  const d = (state.dams || []).find(q => q.name === w.name), left = (d ? d.due : (w.year - state.startYear) * 360) - state.day, t = Math.max(0, Math.min(1, 1 - left / YARD)), s = d && d.site; if (!s) return t; if (s.full !== undefined) return 1;
  let n = 0, of = 0; for (const c in s.need) { n += Math.min(s.need[c], s.got[c] || 0); of += s.need[c]; } return Math.max(t, n / of);
}

// ---------- kde bude zeď ----------
const wetAt = (x, y) => x >= 0 && y >= 0 && x < N && y < NY && state.map[y][x] === T.WATER;
const at = (w, a, s) => w.ax === 'x' ? [w.x + a * w.d, w.y + s] : [w.x + s, w.y + a * w.d];   // a = po proudu, s = podél zdi
// Místa poblíž (X, Y), kde rovná zeď přehradí celý tok: nejdřív blízká a úzká.
function spots(X, Y, L) {
  const R = Math.round(N / 90), out = [];
  for (let y = Y - R; y <= Y + R; y++) for (let x = X - R; x <= X + R; x++) if (wetAt(x, y)) for (const ax of ['x', 'y']) {
    const p = ax === 'x' ? [0, 1] : [1, 0]; if (wetAt(x - p[0], y - p[1])) continue; let n = 1; while (n < 13 && wetAt(x + p[0] * n, y + p[1] * n)) n++; if (n > 12) continue;
    const e = L + 2, w = { x: x - p[0] * e, y: y - p[1] * e, ax, d: 1, n: n + 2 * e, w0: e, w1: e + n - 1 }; let ok = true;
    for (let i = -1; i <= w.n && ok; i++) for (let a = -1; a <= 1; a++) { const [u, v] = at(w, a, i); if (u < 3 || v < 3 || u > N - 4 || v > NY - 4 || (!a && (i < e || i >= e + n) && wetAt(u, v))) ok = false; }
    if (ok) for (const d of [1, -1]) out.push({ ...w, d, s: Math.hypot(x + p[0] * n / 2 - X, y + p[1] * n / 2 - Y) + n * 1.2 });
  }
  return out.sort((a, b) => a.s - b.s);
}
// Všechna voda proti proudu od zdi, nebo null: zeď tok nepřehradí, nebo řeka přitéká z okraje mapy (tam by hladina nenavazovala).
// gates = pole řeky pod zdmi postavenými dřív: tok jimi pro tohle hledání pokračuje.
function upstream(w, gates) {
  const row = new Set(), out = new Set(), q = []; for (let i = 0; i < w.n; i++) { const [x, y] = at(w, 0, i); row.add(y * N + x); }
  const add = (x, y) => { const k = y * N + x; if ((wetAt(x, y) || gates.has(k)) && !row.has(k) && !out.has(k)) { out.add(k); q.push(k); } };
  for (let i = w.w0; i <= w.w1; i++) add(...at(w, -1, i)); if (!q.length) return null; const below = new Set(); for (let i = w.w0; i <= w.w1; i++) { const [x, y] = at(w, 1, i); if (wetAt(x, y)) below.add(y * N + x); } if (!below.size) return null;
  for (let i = 0; i < q.length; i++) { const x = q[i] % N, y = Math.floor(q[i] / N); if (below.has(q[i]) || !x || !y || x === N - 1 || y === NY - 1) return null; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) add(x + a, y + b); }
  return out;
}

// ---------- krajina ----------
// Vzdálenosti po rozích mapy osmi směry. Skrz zeď se nechodí: dvojice rohů na jejích dvou stranách spolu nesousedí.
function sides(walls) {
  const m = new Map(); walls.forEach((w, id) => { for (let i = 0; i <= w.n; i++) for (const s of [0, 1]) { const x = w.ax === 'x' ? w.x + s : w.x + i, y = w.ax === 'x' ? w.y + i : w.y + s; m.set(y * (N + 1) + x, id * 2 + s + 1); } }); return m;
}
const cutBy = (m, a, b) => { const p = m.get(a), q = p && m.get(b); return !!q && p !== q && (p - 1) >> 1 === (q - 1) >> 1; };
function around(k, fn) { const W = N + 1, x = k % W, y = Math.floor(k / W); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ((a || b) && x + a >= 0 && y + b >= 0 && x + a <= N && y + b <= NY) fn(k + b * W + a); }
// Pro každý roh nejmenší hodnota z (hladina vody + vzdálenost − 1): výš tam země být nesmí, aby břeh nebyl srázný.
function ceiling(level, cut, top) {
  const W = N + 1, c = new Int16Array(W * (NY + 1)).fill(top), q = Array.from({ length: top + 1 }, () => []), put = (k, v) => { if (v < c[k]) { c[k] = v; q[v].push(k); } };
  level.forEach((v, k) => { if (v >= 0) c[k] = v; }); const ring = []; level.forEach((v, k) => { if (v >= 0) around(k, n => { if (level[n] < 0 && !cutBy(cut, k, n)) ring.push([n, v]); }); }); ring.forEach(([n, v]) => put(n, v));   // první roh od vody smí být ve výšce hladiny
  for (let v = 0; v < top; v++) for (let i = 0; i < q[v].length; i++) { const k = q[v][i]; if (c[k] === v) around(k, n => { if (level[n] < 0 && !cutBy(cut, k, n)) put(n, v + 1); }); }
  return c;
}
// Jak vysoko krajinu zvednout: kolem zvednuté vody naplno, dál pozvolna klesá.
function lift(level, cut, top) {
  const len = (N + 1) * (NY + 1), out = new Int16Array(len), q = Array.from({ length: top * FALL + 1 }, () => []), pot = new Int16Array(len);
  for (let v = top; v > 0; v--) { let edge = []; const seen = new Uint8Array(len); level.forEach((l, k) => { if (l === v) { edge.push(k); seen[k] = 1; } }); for (let d = 0; d <= FLAT && edge.length; d++) { const next = []; for (const k of edge) { if (v * FALL > pot[k]) { pot[k] = v * FALL; q[v * FALL].push(k); } around(k, n => { if (!seen[n] && !cutBy(cut, k, n)) { seen[n] = 1; next.push(n); } }); } edge = next; } }
  for (let p = top * FALL; p > 1; p--) for (let i = 0; i < q[p].length; i++) { const k = q[p][i]; if (pot[k] === p) around(k, n => { if (pot[n] < p - 1 && !cutBy(cut, k, n)) { pot[n] = p - 1; q[p - 1].push(n); } }); }
  for (let k = 0; k < len; k++) out[k] = Math.ceil(pot[k] / FALL); return out;
}
const levelOf = tiles => { const W = N + 1, l = new Int16Array(W * (NY + 1)).fill(-1); for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) if (state.map[y][x] === T.WATER) { const v = tiles[y * N + x]; for (const k of [y * W + x, y * W + x + 1, (y + 1) * W + x, (y + 1) * W + x + 1]) l[k] = Math.max(l[k], v); } return l; };
// Dvě vody v různé výšce moc blízko u sebe, terén by se mezi ně nevešel: vrátí roh té nižší, −1 = všechno v pořádku.
function clash(level, cut) {
  const X = level.length, c = new Int16Array(X).fill(-1); let edge = [], hit = -1;
  for (let k = 0; k < X && hit < 0; k++) if (level[k] >= 0) { let near = false; around(k, n => { if (level[n] < 0) near = true; else if (level[n] > level[k] && !cutBy(cut, k, n)) hit = k; }); if (near) { edge.push([k, level[k], k]); c[k] = level[k]; } }
  for (let d = 1; d <= 12 && edge.length && hit < 0; d++) { const next = []; for (const [k, v, o] of edge) around(k, n => { if (hit >= 0 || cutBy(cut, k, n)) return; if (level[n] >= 0) { if (level[n] - v > d - 1 && n !== o) hit = o; } else if (c[n] < 0 || c[n] > v) { c[n] = v; next.push([n, v, o]); } }); edge = next; }
  return hit;
}
// Rybník u rohu k, který s řekou pod přehradou nesouvisí a neleží na okraji mapy (zvedne se s okolím), jinak null.
function pond(k) {
  const W = N + 1, X = k % W, Y = Math.floor(k / W), s = [[X, Y], [X - 1, Y], [X, Y - 1], [X - 1, Y - 1]].find(([x, y]) => wetAt(x, y)); if (!s) return null; const out = new Set([s[1] * N + s[0]]), q = [...out];
  for (let i = 0; i < q.length; i++) { const x = q[i] % N, y = Math.floor(q[i] / N); if (!x || !y || x === N - 1 || y === NY - 1 || q.length > 600) return null; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const n = (y + b) * N + x + a; if (wetAt(x + a, y + b) && !out.has(n)) { out.add(n); q.push(n); } } }
  return out;
}
// Přisype zemi do výšky h v rohu k a kolem ní svah, kde by jinak vznikl sráz. Vodu nechá být.
function heap(k, h, level, cut) { const W = N + 1, q = [[k, h]]; while (q.length) { const [c, v] = q.shift(), y = Math.floor(c / W), x = c % W; if (level[c] >= 0 || state.hgt[y][x] >= v) continue; state.hgt[y][x] = v; around(c, n => { if (!cutBy(cut, c, n)) q.push([n, v - 1]); }); } }
// Úsek řeky u hráze rybník není. Samostatné rybníky v krajině, která se kvůli hrázím zvedla, se zvednou s ní (třeba Svět u Třeboně), jinak by z nich byly krátery.
function raisePonds(tiles, cut, walls) {
  const top = tiles.reduce((m, v) => Math.max(m, v), 0), W = N + 1, land = lift(levelOf(tiles), cut, top), seen = new Set(), dam = new Set(walls.flatMap(w => wallTiles(w).flatMap(t => [-2, -1, 0, 1, 2].flatMap(b => [-2, -1, 0, 1, 2].map(a => (t.y + b) * N + t.x + a)))));
  for (let y = 1; y < NY - 1; y++) for (let x = 1; x < N - 1; x++) {
    const k = y * N + x; if (!wetAt(x, y) || tiles[k] || seen.has(k)) continue; if (!land[y * W + x]) continue; const p = pond(y * W + x); if (!p) { seen.add(k); continue; } p.forEach(t => seen.add(t)); if ([...p].some(t => tiles[t] || dam.has(t))) continue;
    let h = top; p.forEach(t => { h = Math.min(h, land[Math.floor(t / N) * W + t % N]); });
    for (; h > 0; h--) { p.forEach(t => { tiles[t] = h; }); if (clash(levelOf(tiles), cut) < 0) break; p.forEach(t => { tiles[t] = 0; }); }
  }
}
// Najde místa hrází pro přehrady z lakes (data mapy) a zvedne řeky nad nimi. tileAt(šířka, délka) → pole mapy.
export function raiseDams(lakes, tileAt) {
  const tiles = new Int8Array(N * NY), walls = [], gates = new Set(), lost = [];
  for (const [name, year, run] of lakes) {
    if (!SITES[name]) continue; const [la, lo, L0] = SITES[name], [X, Y] = tileAt(la, lo); const lake = tilesOf({ run }); let done = false;
    for (let L = L0; L > 0 && !done; L--) { let tries = 0; for (const w of spots(X, Y, L)) {
      if (tries++ > 40) break; const up = upstream(w, gates); if (!up || lake.length > 20 && lake.filter(k => up.has(k)).length < lake.length * 0.6) continue;
      const row = []; for (let i = w.w0; i <= w.w1; i++) row.push(at(w, 0, i)); const was = new Set(up); if (walls.some(q => wallTiles(q).some(t => wallTiles(w).some(u => Math.abs(t.x - u.x) < 3 && Math.abs(t.y - u.y) < 3)))) continue;
      const lo = tiles[row[0][1] * N + row[0][0]]; row.forEach(([x, y]) => { state.map[y][x] = T.GRASS; }); was.forEach(k => { tiles[k] += L; }); const e = { name, year, x: w.x, y: w.y, ax: w.ax, d: w.d, n: w.n, w0: w.w0, w1: w.w1, lo, hi: lo + L }, cut = sides([...walls, e]);
      let bad = clash(levelOf(tiles), cut); for (let i = 0; i < 9 && bad >= 0; i++) { const p = pond(bad); if (!p || [...p].some(k => was.has(k))) break; p.forEach(k => { was.add(k); tiles[k] += L; }); bad = clash(levelOf(tiles), cut); }
      if (bad < 0) { walls.push(e); row.forEach(([x, y]) => gates.add(y * N + x)); done = true; break; }
      row.forEach(([x, y]) => { state.map[y][x] = T.WATER; }); was.forEach(k => { tiles[k] -= L; });
    } }
    if (!done) lost.push(name);
  }
  if (!walls.length) return lost; raisePonds(tiles, sides(walls), walls); const level = levelOf(tiles);   // spodní hladina u dřív postavených zdí se mohla zvednout s přehradou pod nimi
  for (const w of walls) { const lv = a => { for (let i = w.w0; i <= w.w1; i++) { const [x, y] = at(w, a, i); if (wetAt(x, y)) return tiles[y * N + x]; } return 0; }; w.lo = lv(1); w.hi = lv(-1); }
  const cut = sides(walls), W = N + 1, H = state.hgt, top = Math.max(...walls.map(w => w.hi)), roof = ceiling(level, cut, 40), up = lift(level, cut, top); base = up;
  for (let k = 0; k < up.length; k++) up[k] = level[k] >= 0 ? level[k] : Math.min(up[k], roof[k]);
  let q = []; const get = k => H[Math.floor(k / W)][k % W], set = (k, v) => { H[Math.floor(k / W)][k % W] = v; };
  for (let k = 0; k < up.length; k++) { if (up[k]) set(k, level[k] >= 0 ? level[k] : Math.min(roof[k], up[k] + get(k))); q.push(k); }
  // Konce zdi: na obou koncích je země přesně ve výšce koruny (o úroveň výš než nádrž), aby na ni šla napojit silnice. Kde je vyšší, prokope se zářez, kde je pod hrází nižší, přisype se.
  for (const w of walls) for (let i = 0; i <= w.n; i++) for (const s of [0, 1]) { const x = w.ax === 'x' ? w.x + s : w.x + i, y = w.ax === 'x' ? w.y + i : w.y + s, k = y * W + x, h = w.hi + 1; if (level[k] < 0 && (H[y][x] > h || !i || i === w.n)) { if (H[y][x] < h) heap(k, h, level, cut); H[y][x] = h; } }
  while (q.length) { const next = new Set(); for (const k of q) { const v = get(k); around(k, n => { if (get(n) > v + 1 && !cutBy(cut, k, n)) { set(n, v + 1); next.add(n); } }); } q = [...next]; }   // srázy se srovnají dolů, jen u zdi zůstane skok
  for (const w of walls) for (const t of wallTiles(w)) if (state.map[t.y][t.x] !== T.WATER) { state.map[t.y][t.x] = T.GRASS; state.stock[t.y][t.x] = 0; }
  state.walls = walls; return lost;
}
