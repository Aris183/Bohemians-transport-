// Zdymadla: loď překoná jednu výšku. Simulace, nezná obrazovku (kresba je v lab/world3d/locks3d.js).
//  - Zdymadlo leží na 3 polích v řadě: dolní zhlaví (rovné pole kanálu), komora na svahu a horní zhlaví. Komora je pole vody se state.stock = 2, směr nahoru určují její rohy. Nic dalšího se neukládá.
//  - Všemi třemi poli se pluje jen rovně po ose, proto vedle nich nesmí být jiná voda, přístav ani most.
//  - Proplutí: loď si zdymadlo zamluví, voda v komoře se srovná s její hladinou, otevřou se vrata, loď vpluje doprostřed, vrata se zavřou, voda stoupne nebo klesne a otevře se druhá strana.
//  - Zdymadla blízko za sebou (do NEAR polí) se zamlouvají najednou a loď do nich smí, jen když má za nimi volno. Proto na sebe lodě nikdy nečekají v kruhu.
// Stav vrat a vody se po načtení hry spočítá znovu z polohy lodí.
import { SHIP } from './config.js';
import { state } from './state.js';
import { inMap, tileCorners } from './world.js';
import { isWater, waterRev } from './ships.js';

export const GATE = 1.1;                                                   // vzdálenost vrat od středu komory (pole)
const HALF = SHIP.hull / 2, STOP = 2.5, OUT = GATE + HALF + 0.1, NEAR = 6, ASK = 9, GATE_T = 30, FILL_T = 90, PATIENCE = 2400, MID = 0.05;   // STOP: kde loď čeká; OUT: kde už komoru opustila; GATE_T, FILL_T: kroky na otevření vrat a na změnu hladiny o jednu výšku
let locks = [], groups = [], lanes = new Map(), rev = -1, mapOf = null, step = 0;
const key = (x, y) => y * 4096 + x;

export const isLock = (x, y) => isWater(x, y) && state.stock[y][x] === 2;
// Rovný svah pole (x, y) o jednu výšku: { dx, dy: směr nahoru, L: dolní hladina }, jinak null.
export function rise(x, y) {
  const [a, b, c, d] = tileCorners(x, y), L = Math.min(a, b, c, d); if (Math.max(a, b, c, d) !== L + 1) return null;
  const q = a === d && b === c ? [Math.sign(b - a), 0] : a === b && c === d ? [0, Math.sign(c - a)] : null; return q && { dx: q[0], dy: q[1], L };
}
function sync() {
  if (rev === waterRev() && mapOf === state.map) return; const old = mapOf === state.map ? new Map(locks.map(q => [key(q.x, q.y), q])) : new Map(), was = groups; rev = waterRev(); mapOf = state.map; locks = []; lanes = new Map(); groups = [];
  for (let y = 0; y < state.map.length; y++) { const s = state.stock[y], m = state.map[y]; for (let x = 0; x < s.length; x++) if (s[x] === 2 && m[x] === 2) { const r = rise(x, y); if (r) locks.push(old.get(key(x, y)) || { x, y, ...r, lv: 0, gate: [0, 0], fresh: true }); } }
  for (const q of locks) for (const i of [-1, 0, 1]) lanes.set(key(q.x + q.dx * i, q.y + q.dy * i), { q, i });
  // skupiny: zdymadla v jedné přímce blízko za sebou
  const left = new Set(locks); while (left.size) { const g = []; const add = q => { left.delete(q); g.push(q); for (const p of [...left]) if ((p.dx !== 0) === (q.dx !== 0) && (q.dx ? p.y === q.y : p.x === q.x) && Math.abs(p.x - q.x) + Math.abs(p.y - q.y) < NEAR) add(p); }; add([...left][0]); const G = { list: g, user: null, reqs: new Map() }, u = was.find(w => w.user && w.list.some(q => g.includes(q))); if (u) G.user = u.user; g.forEach(q => { q.g = G; }); groups.push(G); }
}
export const lockList = () => { sync(); return locks; };
// Pole zdymadla: { q: zdymadlo, i: −1 dolní zhlaví, 0 komora, 1 horní zhlaví }, jinak undefined.
export const laneAt = (x, y) => { sync(); return lanes.size ? lanes.get(key(x, y)) : undefined; };
// Smí loď z pole (x, y) na sousední (a, b)? Zdymadlem jen po jeho ose.
export function waterStep(x, y, a, b) {
  if (!lanes.size) return true; for (const l of [lanes.get(key(x, y)), lanes.get(key(a, b))]) if (l && (l.q.dx ? y !== b : x !== a)) return false; return true;
}
export const syncLocks = sync;
// Je pole hned vedle zdymadla z boku? Tam voda být nesmí.
export const besideLock = (x, y) => { sync(); if (!lanes.size) return false; for (const [p, r] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const l = lanes.get(key(x + p, y + r)); if (l && (l.q.dx ? r : p)) return true; } return false; };
// Leží na ose mostu (px, py = směr plavby pod ním) zdymadlo blíž než 4 pole?
export const lockNear = (x, y, px, py) => { sync(); if (!lanes.size) return false; for (let i = -3; i <= 3; i++) if (lanes.has(key(x + px * i, y + py * i)) && lanes.get(key(x + px * i, y + py * i)).i === 0) return true; return !!lanes.get(key(x, y)); };

// ---------- loď a zdymadlo ----------
const along = (q, x, y) => (x - q.x) * q.dx + (y - q.y) * q.dy, aside = (q, x, y) => Math.abs((x - q.x) * q.dy) + Math.abs((y - q.y) * q.dx);
const inside = (q, k) => Math.abs(along(q, k.x, k.y)) < OUT && aside(q, k.x, k.y) < 0.6;
// Zdymadla, která loď čekají nebo ve kterých právě je: [{ q, s: kolik polí zbývá do středu komory, dir: 1 nahoru, −1 dolů, p: poloha ve směru plavby (záporná = před středem) }].
function plan(k, far) {
  const out = []; if (!locks.length || !k.path) return out; let x = k.x, y = k.y, s = 0;
  for (let i = 0; i < k.path.length; i++) {
    const g = k.path[i]; s += Math.hypot(g.x - x, g.y - y); if (s > far) break; x = g.x; y = g.y; const l = lanes.get(key(x, y)); if (!l || l.i) continue;
    const n = k.path[i + 1], b = i ? k.path[i - 1] : k, d = n ? Math.sign(along(l.q, n.x, n.y)) : -Math.sign(along(l.q, b.x, b.y)) || 1; out.push({ q: l.q, s, dir: d, p: inside(l.q, k) ? along(l.q, k.x, k.y) * d : -s });
  }
  for (const q of locks) if (inside(q, k) && !out.some(o => o.q === q)) { const g = k.path[0], d = g ? Math.sign(along(q, g.x, g.y) - along(q, k.x, k.y)) || 1 : 1; out.unshift({ q, s: 0, dir: d, p: along(q, k.x, k.y) * d }); }
  return out;
}
const entry = o => o.dir > 0 ? 0 : 1, open = (q, side) => q.lv === side && q.gate[side] === 1;
// Loď, která už ve zdymadle je a nikdo ji tam nevede (načtená hra), si ho vezme a voda i vrata se nastaví podle ní.
function claim(o, k) { const q = o.q; q.g.user = k; if (!q.fresh) return; q.fresh = false; q.lv = Math.abs(o.p) <= MID ? entry(o) : (o.p < 0 ? entry(o) : 1 - entry(o)); q.gate = [0, 0]; if (Math.abs(o.p) > MID) q.gate[q.lv] = 1; }
// Kolik polí smí loď ještě plout: null = nic nebrání, 0 a méně = stát.
export function lockHolds(k) {
  sync(); if (!locks.length) return null; let free = Infinity;
  for (const o of plan(k, ASK)) {
    const { q, s, p } = o, G = q.g; if (inside(q, k) && !G.user) claim(o, k); if (p > MID) continue;
    if (G.user !== k) { if (!G.reqs.has(k)) G.reqs.set(k, { t: step, dir: o.dir }); const r = G.reqs.get(k); r.seen = step; r.dir = o.dir; free = Math.min(free, s - STOP); break; }
    if (p < -MID) { free = Math.min(free, open(q, entry(o)) ? s : s - STOP); break; }
    if (!open(q, 1 - entry(o))) { free = 0; break; }
  }
  return free === Infinity ? null : free;
}
// Má loď za skupinou zdymadel (ve směru dir) kam vyplout? Vadí každá loď u výjezdu, která sama do zdymadla nemíří.
function clear(G, k, dir) {
  const e = G.list.reduce((a, b) => (along(a, b.x, b.y) * dir > 0 ? b : a)), ux = e.dx * dir, uy = e.dy * dir, X = e.x + ux * OUT, Y = e.y + uy * OUT;
  return !state.trucks.some(v => v !== k && v.ship && v.out && !v.moor && Math.hypot(v.x - X, v.y - Y) < 2.3 && !plan(v, ASK).some(o => o.q.g === G && o.p < 0));
}
// Jeden krok všech zdymadel, po pohybu lodí.
export function lockStep() {
  sync(); if (!locks.length) return; step++;
  for (const G of groups) {
    const u = G.user; let o = u && state.trucks.includes(u) && u.out ? plan(u, ASK).filter(q => q.q.g === G) : []; if (u && !o.length) { G.user = null; o = []; }
    if (u && o.length && !o.some(q => q.p <= OUT)) { G.user = null; o = []; }
    for (const [k, r] of G.reqs) if (r.seen < step - 2) G.reqs.delete(k);
    if (!G.user) { const l = [...G.reqs].sort((a, b) => a[1].t - b[1].t); for (const [k, r] of l) if (clear(G, k, r.dir) || step - r.t > PATIENCE) { G.user = k; G.reqs.delete(k); o = plan(k, ASK).filter(q => q.q.g === G); break; } }
    for (const q of G.list) {
      const w = o.find(p => p.q === q); q.fresh = false; let side = -1; if (w) side = w.p < -MID ? entry(w) : 1 - entry(w);
      if (side < 0) { if (!state.trucks.some(k => k.ship && k.out && inside(q, k))) for (const i of [0, 1]) q.gate[i] = Math.max(0, q.gate[i] - 1 / GATE_T); continue; }
      if (q.gate[1 - side] > 0) { q.gate[1 - side] = near0(q.gate[1 - side], 0, 1 / GATE_T); continue; }
      if (q.lv !== side) { q.gate[side] = 0; q.lv = near0(q.lv, side, 1 / FILL_T); } else q.gate[side] = near0(q.gate[side], 1, 1 / GATE_T);
    }
  }
}
const near0 = (v, w, s) => Math.abs(w - v) <= s + 1e-9 ? w : v + Math.sign(w - v) * s;
// ---------- pro kreslení ----------
// Hladina (ve výškách), na které loď k pluje: v komoře podle vody, jinak podle pole.
export function boatLevel(k) {
  sync(); if (locks.length) for (const q of locks) if (Math.abs(along(q, k.x, k.y)) <= GATE && aside(q, k.x, k.y) < 0.6) return q.L + q.lv;
  const x = Math.round(k.x), y = Math.round(k.y); return inMap(x, y) && isWater(x, y) ? state.hgt[y][x] : 0;
}
// Je loď v komoře nebo ve vratech? (drží se tam blíž středu)
export const inChamber = k => locks.length > 0 && locks.some(q => Math.abs(along(q, k.x, k.y)) < 0.9 && aside(q, k.x, k.y) < 0.6);
export const lockBusy = k => locks.length > 0 && locks.some(q => inside(q, k));
