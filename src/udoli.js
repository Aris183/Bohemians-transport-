// Hluboké údolí budoucí přehrady: řeka nad hrází teče od začátku hry ve výšce řeky pod ní, úzkým korytem mezi svahy a skalami. Když je hráz hotová, voda 180 dní stoupá a zničí, co v údolí zůstalo.
// Vyhloubí se jednou při zakládání nové mapy (generation.js, Testovací svět), pak už jen stoupá voda (dams.js). Simulace, nezná obrazovku; skály a hladinu kreslí lab/world3d/valley3d.js.
// Zeď s údolím má w.deep = 1, přehrada d.deep = 1 a d.run s přesným údolím; w.falls = pole peřejí na horních koncích (číslo pole = y·N + x).
import { N, NY, T, B } from './config.js';
import { state } from './state.js';
import { heightsChanged } from './world.js';
import { waterChanged } from './ships.js';
import { touchPower } from './power.js';
import { tilesOf, wallAt } from './zones.js';
import { wallTiles } from './hraze.js';
import { drownTile } from './buildings.js';
import { sellPrice, sellTruck, vehName } from './trucks.js';
import { trainPoints } from './traffic.js';

export const DEEP = ['Slapy', 'Orlík', 'Lipno'], DEEP_DAYS = 180;
const W = () => N + 1, near8 = () => [-1, 1, -N, N, -N - 1, -N + 1, N - 1, N + 1], near4 = () => [-1, 1, -N, N], X = k => k % N, Y = k => Math.floor(k / N);
const corners = k => { const x = X(k), y = Y(k), w = W(); return [y * w + x, y * w + x + 1, (y + 1) * w + x, (y + 1) * w + x + 1]; };
const h = c => state.hgt[Math.floor(c / W())][c % W()], put = (c, v) => { state.hgt[Math.floor(c / W())][c % W()] = v; }, wet = k => state.map[Y(k)][X(k)] === T.WATER;
const pack = l => { const s = [...l].sort((a, b) => a - b), out = []; for (let i = 0; i < s.length;) { let n = 1; while (s[i + n] === s[i] + n && X(s[i] + n)) n++; out.push(s[i] + '+' + n); i += n; } return out.join(','); };
export const wallOf = d => (state.walls || []).find(w => w.name === d.name);
export const valleyTiles = d => tilesOf(d).filter(k => !wallAt(X(k), Y(k)));
const inner = k => X(k) > 0 && Y(k) > 0 && X(k) < N - 1 && Y(k) < NY - 1;

// Vyhloubí údolí nad zdí w. Vrací true, nebo false (údolí je moc malé nebo nemá řeku) a krajinu pak nechá být.
export function carveValley(w, d) {
  const dam = new Set(wallTiles(w).map(t => t.y * N + t.x)), R = new Set(tilesOf(d).filter(k => !wallAt(X(k), Y(k)) && inner(k))), up = k => w.d * (w.ax === 'x' ? w.x - X(k) : w.y - Y(k)), nb = near8(), n4 = near4(); if (w.hi <= w.lo || R.size < 12) return false;
  for (let i = 0, e = [...R]; i < 2; i++) { const next = []; for (const k of e) for (const o of nb) { const q = k + o; if (!R.has(q) && inner(q) && wet(q) && !dam.has(q) && up(q) > 0 && h(corners(q)[0]) === w.hi) { R.add(q); next.push(q); } } e = next; }   // i kus řeky nad nádrží
  const out = k => !R.has(k) && inner(k) && wet(k) && !dam.has(k) && h(corners(k)[0]) === w.hi; for (const k of [...R]) for (const o of n4) if (out(k + o)) { const g = [k + o], seen = new Set(g); for (let i = 0; i < g.length && g.length < 40; i++) for (const p of nb) if (out(g[i] + p) && !seen.has(g[i] + p)) { seen.add(g[i] + p); g.push(g[i] + p); } if (g.length < 40) g.forEach(q => R.add(q)); }   // i tůně a zátoky, které by zbyly stranou
  const edge = new Map(), q = []; for (const k of R) if (nb.some(o => !R.has(k + o))) { edge.set(k, 1); q.push(k); } for (let i = 0; i < q.length; i++) for (const o of nb) { const n = q[i] + o; if (R.has(n) && !edge.has(n)) { edge.set(n, edge.get(q[i]) + 1); q.push(n); } }   // jak daleko je pole od břehu
  const mid = (w.ax === 'x' ? w.y : w.x) + (w.w0 + w.w1 + 1) / 2, off = k => Math.abs((w.ax === 'x' ? Y(k) : X(k)) + 0.5 - mid), src = [...R].filter(k => up(k) === 1).sort((a, b) => off(a) - off(b))[0]; if (src === undefined) return false;
  // nejlevnější cesta od zdi do všech polí, radši středem údolí; po ní povede řeka
  const cost = new Map([[src, 0]]), prev = new Map(), heap = [[0, src]], pop = () => { let m = 0; for (let i = 1; i < heap.length; i++) if (heap[i][0] < heap[m][0]) m = i; const r = heap[m], l = heap.pop(); if (m < heap.length) heap[m] = l; return r; };
  while (heap.length) { const [c, k] = pop(); if (c > cost.get(k)) continue; for (const o of nb) { const n = k + o; if (!R.has(n)) continue; const e = c + (Math.abs(o) === 1 || Math.abs(o) === N ? 1 : 1.42) * (1 + 8 / edge.get(n) ** 3); if (!cost.has(n) || e < cost.get(n) - 1e-9) { cost.set(n, e); prev.set(n, k); heap.push([e, n]); } } }
  // kudy do údolí přitéká voda: skupiny krajních polí vedle řeky, která leží výš
  const mouth = new Set([...R].filter(k => cost.has(k) && up(k) > 2 && n4.some(o => !R.has(k + o) && !dam.has(k + o) && wet(k + o)))), ends = []; while (mouth.size) { const g = [mouth.values().next().value]; mouth.delete(g[0]); for (let i = 0; i < g.length; i++) for (const o of nb) if (mouth.delete(g[i] + o)) g.push(g[i] + o); ends.push(g.sort((a, b) => up(b) - up(a))[g.length >> 1]); }
  if (!ends.length) ends.push([...cost.keys()].sort((a, b) => up(b) - up(a))[0]); ends.sort((a, b) => up(b) - up(a));
  const drop = w.hi - w.lo, river = new Set(), falls = new Set(), held = new Set();
  for (const k of R) for (const o of nb) { const n = k + o, x = X(n), y = Y(n); if (!R.has(n) && !dam.has(n) && (wet(n) || state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.bridge[y][x] || state.fnd[y][x])) for (const c of corners(n)) held.add(c); }   // rohy, které drží něco mimo údolí, zůstanou, jak jsou
  const stuck = k => corners(k).some(c => held.has(c)), wide = (k, set, n) => { for (const o of n ? [0, ...n4] : [0]) if (R.has(k + o) && (!o || set === falls || !stuck(k + o))) set.add(k + o); };
  ends.forEach((e, i) => { let k = e, s = 0; for (; k !== undefined && (s < drop || stuck(k)); s++, k = prev.get(k)) wide(k, falls, !i); for (; k !== undefined; k = prev.get(k)) wide(k, river, !i); }); river.forEach(k => falls.delete(k)); if (river.size < 6) return false;
  // výšky: řeka dole, kolem ní o výšku na pole výš, až po okraj; u rohů, které musí zůstat, vznikne skála
  const low = new Map(); let ring = []; for (const k of river) for (const c of corners(k)) if (!low.has(c)) { low.set(c, 0); ring.push(c); } for (let v = 1; v <= drop + 1; v++) { const next = [], w1 = W(); for (const c of ring) for (const o of [-1, 1, -w1, w1, -w1 - 1, -w1 + 1, w1 - 1, w1 + 1]) if (!low.has(c + o)) { low.set(c + o, v); next.push(c + o); } ring = next; }
  for (const k of river) for (const c of corners(k)) if (held.has(c)) return false;
  for (const k of R) for (const c of corners(k)) { const v = Math.min(w.hi, w.lo + (low.get(c) ?? drop + 1)); if (!held.has(c) && v < h(c)) put(c, v); }
  for (const k of R) { const x = X(k), y = Y(k); if (river.has(k)) { state.map[y][x] = T.WATER; state.stock[y][x] = 0; } else if (wet(k) || falls.has(k) || steep(x, y)) { state.map[y][x] = T.GRASS; state.stock[y][x] = 0; } state.fnd[y][x] = 0; }
  for (const k of R) for (const o of nb) { const x = X(k + o), y = Y(k + o); if (!wet(k + o) && steep(x, y)) { state.map[y][x] = T.GRASS; state.stock[y][x] = 0; } }   // na skále les neroste
  for (const k of dam) if (off(k) * 2 <= w.w1 - w.w0 + 1 && up(k) === 0) for (const c of corners(k)) if (h(c) > w.lo && h(c) <= w.hi) put(c, w.lo);   // koryto projde i místem, kde bude zeď
  w.deep = d.deep = 1; w.falls = [...falls]; d.run = pack(R); if (state.dams) state.dams = [...state.dams]; heightsChanged(); waterChanged(); return true;   // nový seznam přehrad: zones.js podle něj znovu spočítá, co je v údolí
}
// Nová skutečná mapa: údolí všech budoucích přehrad ze seznamu DEEP. Od horní po spodní, aby řeka mezi nimi navazovala.
export function carveValleys() { for (const name of DEEP) { const d = (state.dams || []).find(q => q.name === name && q.st === 0), w = d && wallOf(d); if (w) carveValley(w, d); } }
// Skála: pole, které klesá o dvě výšky a víc. Smí být jen v údolí a hned vedle něj.
export function steep(x, y) { const a = state.hgt[y], b = state.hgt[y + 1], p = a[x], q = a[x + 1], r = b[x], s = b[x + 1]; return Math.max(p, q, r, s) - Math.min(p, q, r, s) > 1; }

// Hladina přehrady teď (výška i s částí za tečkou), nebo null, když je údolí ještě suché. part = kolik z dnešního dne uteklo (0–1).
export function levelNow(d, part = 0) { const w = d.deep && wallOf(d); if (!w || d.st < 2) return null; return d.st === 3 ? w.hi : w.lo + (w.hi - w.lo) * Math.max(0, Math.min(1, (state.day + part - d.due) / DEEP_DAYS)); }

// ---------- zaplavení ----------
const onTiles = (v, set) => v.out && !v.air && !v.heli && !v.ship && (set.has(Math.round(v.y) * N + Math.round(v.x)) || v.path && v.path[0] && set.has(v.path[0].y * N + v.path[0].x) || v.type === 'train' && trainPoints(v).some(p => set.has(Math.round(p.y) * N + Math.round(p.x))));
// Vozidlo zmizí z cesty a stojí doma; co vezlo, je pryč.
function sendHome(k) { Object.assign(k, { out: false, returning: false, service: false, path: [], v: 0, load: 0, at: null, resv: null, x: k.home.x, y: k.home.y }); (k.wagons || []).forEach(w => { w.load = 0; }); delete k.side; delete k.pass; delete k.hop; }
// Depo pod vodou: vozidla dostanou nejbližší jiné stejného druhu, bez něj se prodají.
function newHome(o, sunk, out) {
  const d = state.depots.find(q => q.x === o.x && q.y === o.y); if (!d) return; const kind = q => [q.rail, q.air, q.heli, q.port, q.co || 0].map(v => +!!v || 0).join() + (q.co || ''), far = q => Math.abs(q.x - d.x) + Math.abs(q.y - d.y), to = state.depots.filter(q => q !== d && kind(q) === kind(d) && !sunk.has(q.y * N + q.x)).sort((a, b) => far(a) - far(b))[0];
  for (const k of state.trucks.filter(k => k.home && k.home.x === o.x && k.home.y === o.y)) { if (to) { k.home = { x: to.x, y: to.y }; if (!k.out) { k.x = to.x; k.y = to.y; } k.path = []; if (!k.co) out.moved++; } else { k.out = false; if (k.co) state.trucks = state.trucks.filter(t => t !== k); else { out.money += sellPrice(k); sellTruck(k); out.sold++; } } }
}
// Voda vystoupila na v: zboří všechno, co je pod ní, a nízká pole zalije. Vrací, co se stalo.
export function soak(d, v) {
  const all = valleyTiles(d), flat = Math.floor(v + 1e-6), out = { n: 0, moved: 0, sold: 0, money: 0, home: 0 }, w = state.walk, built = k => { const x = X(k), y = Y(k); return state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.pline[y][x] || state.tunnel[y][x] || state.bridge[y][x] && (state.fnd[y][x] ? state.fnd[y][x] - 1 : Math.min(...corners(k).map(h))) < v; };
  const sunk = new Set(all.filter(k => built(k) && (state.bridge[Y(k)][X(k)] || Math.min(...corners(k).map(h)) < v)));
  if (sunk.size) {
    for (const k of state.trucks) if (onTiles(k, sunk)) { sendHome(k); if (!k.co) out.home++; }
    for (const k of sunk) for (let i = 0; i < 6; i++) { const t = { x: X(k), y: Y(k) }, o = state.bld[t.y][t.x] && state.org[t.y][t.x]; if (o) newHome({ ...o }, sunk, out); if (!built(k) || !drownTile(t)) break; if (!i) out.n++; }
  }
  const safe = k => !(w && Math.abs(w.x - X(k)) < 1.5 && Math.abs(w.y - Y(k)) < 1.5) && !state.trucks.some(q => q.fun && q.out && Math.abs(q.x - X(k)) < 1.5 && Math.abs(q.y - Y(k)) < 1.5);   // chodec a auto z garáže
  let n = 0; for (const k of all) { const c = corners(k), x = X(k), y = Y(k); if (c.some(q => h(q) > flat) || built(k)) continue; if (!wet(k)) { if (!safe(k)) continue; state.map[y][x] = T.WATER; state.stock[y][x] = 0; state.fnd[y][x] = 0; state.hole[y][x] = 0; n++; } for (const q of c) if (h(q) < flat) { put(q, flat); n++; } }
  if (n || out.n) { const set = new Set(all); state.regrow = state.regrow.filter(r => !set.has(r.y * N + r.x) || !wet(r.y * N + r.x)); heightsChanged(); waterChanged(); touchPower(); state.redraw = true; }
  return out;
}
// Kolik polí v údolí by teď voda zničila.
export const inValley = d => { const w = wallOf(d); return valleyTiles(d).filter(k => { const x = X(k), y = Y(k); return state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.pline[y][x] || state.bridge[y][x] && state.fnd[y][x] && state.fnd[y][x] - 1 < w.hi; }).length; };
