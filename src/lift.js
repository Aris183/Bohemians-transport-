// Mosty nad plavební cestou: který most je vysoký (loď podjede), který zvedací (před lodí se otevře) a řízení zvedacího mostu. Simulace, nezná obrazovku.
//  - Dlouhý most (aspoň HIGH_LEN polí, nebo přes údolí aspoň o 2 hladiny hlubší) má uprostřed dost místa pro každou loď; lodě plují jen pod prostředními poli.
//  - Krátký nízký most přes vodu, po které jezdí lodě (je na ní přístav), je zvedací. Platí to i pro mosty postavené dřív než přístav a pro starší hry.
//  - Postup jako na přejezdu: loď se ohlásí, spadnou závory, most se vyprázdní, zvedne se, loď propluje, most se zavře. Nikdo na druhého nečeká donekonečna:
//    při hustém provozu lodí se most po OPEN_MAX krocích zavře a aspoň REST kroků zůstane dole, a po zavření závor na něj už nikdo nenajede, takže se vždy vyprázdní.
// Nic se neukládá: stav mostů se po načtení hry spočítá znovu z polohy lodí a vozidel.
import { SHIP, T, locoLen, wagonLen, vehGap } from './config.js';
import { state } from './state.js';
import { inMap, bridgeAxis, bridgeRun, bridgeBase, lowUnder } from './world.js';
import { lakeAt, portStation } from './ships.js';
import { trainPoints } from './traffic.js';
import { isTrain, isPlane, lenOf, locoOf, effWagons } from './trucks.js';
import { forces } from './motion.js';
import { cityBridge } from './praha.js';

export const HIGH_LEN = 5, RAMP_LEN = 2;     // od kolika polí je most vysoký a kolik polí má nájezd na každé straně
const ASK = 5, RAISE = 50, OPEN_MAX = 500, REST = 240, HALF = SHIP.hull / 2, STOP = 0.5 + HALF + 0.12, FOLLOW = 2.2, AFTER = 700;   // ASK: na kolik polí předem se loď ohlásí; STOP: jak daleko od středu mostu loď čeká; FOLLOW, AFTER: odstup vlaku za vlakem, který kvůli mostu stál
let lifts = new Map(), stood = new Map(), step = 0, order = 0, mapOf = null;   // stood: vlak, který stál kvůli mostu → { n: pořadí, go: kolik kroků už zase jede, f: jak dlouho čeká za jiným }; klíč mostu → { p: 0 dole až 1 nahoře, phase, users: lodě s povolením, late: vozidla, která už nestihnou zastavit, … }

// ---------- druh mostu ----------
// Most na poli (x, y): osa, začátek, délka, výška konců a klíč.
export function spanAt(x, y) {
  if (!inMap(x, y) || !state.bridge[y][x]) return null; const ax = bridgeAxis(x, y), dx = ax === 'x' ? 1 : 0, dy = 1 - dx, r = bridgeRun(x, y, dx, dy), x0 = x - dx * r.i, y0 = y - dy * r.i;
  return { ax, dx, dy, i: r.i, len: r.len, x0, y0, base: bridgeBase(x, y), low: lowUnder(x0, y0, dx, dy, r.len), key: ax + x0 + ',' + y0 };
}
// Je pod i-tým polem mostu dost výšky pro loď? (délka len, base = o kolik hladin jsou konce výš než voda)
export const clearAt = (i, len, base) => base >= 2 || (len >= HIGH_LEN && i >= RAMP_LEN && i < len - RAMP_LEN);
const isWet = (x, y) => inMap(x, y) && state.map[y][x] === T.WATER;
// Jezdí po téhle vodě lodě? (je na ní přístav nebo loď, které přístav zbourali)
export function shipping(x, y) {
  const l = lakeAt(x, y); if (!l) return false;
  return state.stations.some(s => s.port && lakeAt(s.dock.x, s.dock.y) === l) || state.trucks.some(k => k.ship && k.out && lakeAt(Math.round(k.x), Math.round(k.y)) === l);
}
// 'high' = loď podjede, 'lift' = zvedací, 'low' = nízký most, pod kterým lodě nejezdí. wet(i) = je pod i-tým polem voda s lodní dopravou?
export function kindFor(len, base, wet) {
  let any = false, seg = false, open = false, bad = false;
  for (let i = 0; i <= len; i++) { const w = i < len && wet(i); if (w) { any = seg = true; if (clearAt(i, len, base)) open = true; } else { if (seg && !open) bad = true; seg = open = false; } }
  return any && bad ? 'lift' : len >= HIGH_LEN || base >= 2 ? 'high' : 'low';
}
export function spanKind(s) {
  if (!s) return null; if (cityBridge(s.x0, s.y0)) return 'high';   // Karlův most se nezvedá
  const ship = new Map(), wet = i => { const x = s.x0 + s.dx * i, y = s.y0 + s.dy * i, l = lakeAt(x, y); if (!l) return false; if (!ship.has(l)) ship.set(l, shipping(x, y)); return ship.get(l); }; return kindFor(s.len, s.base - s.low, wet);
}
export const bridgeKind = (x, y) => spanKind(spanAt(x, y));
// Jaký most vznikne z plánu (planBridge): přes pole tiles, konce o base hladin nad vodou.
export const planKind = (tiles, base) => kindFor(tiles.length, base, i => isWet(tiles[i].x, tiles[i].y) && shipping(tiles[i].x, tiles[i].y));

// Co plánovaný most znamená pro lodě: krátký popis do okna s výběrem typu (2D i 3D).
export const kindNote = (kind, rail) => kind === 'lift' ? '<b>Zvedací:</b> před lodí se otevře a ' + (rail ? 'vlaky' : 'auta') + ' počkají. V ceně je i zvedací stroj. Od ' + HIGH_LEN + ' polí délky je most vysoký.' : kind === 'high' ? '<b>Vysoký:</b> lodě podjedou uprostřed.' : '<b>Nízký:</b> kdyby tu začaly jezdit lodě, zdarma se změní na zvedací.';

// ---------- plavba ----------
// Přirážka hledání cesty (ships.js) za krok z (x, y) do (a, b): pod mostem jen kolmo a jen tam, kde se loď vejde; šikmo těsně před mostem nerada.
export function boatToll(x, y, a, b) {
  let c = 0; const dx = a - x, dy = b - y;
  for (const [p, q] of [[x, y], [a, b]]) { if (!state.bridge[q][p]) continue; const s = spanAt(p, q); if ((dx && dy) || (dx ? s.dx : s.dy)) c += 400; if (p === a && q === b && !clearAt(s.i, s.len, s.base - s.low) && spanKind(s) === 'high') c += 1500; }
  if (dx && dy) for (const [p, q] of [[x, y], [a, b]]) if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => inMap(p + u, q + v) && state.bridge[q + v][p + u])) c += 30;
  return c;
}
// Vede uložená trasa (starší hra, nový most) pod mostem tam, kde se loď nevejde? Pak se má najít nová.
export const badWay = k => { let a = { x: Math.round(k.x), y: Math.round(k.y) }; for (let i = 0; i < k.path.length && i < 4; i++) { const g = k.path[i]; if (state.bridge[g.y][g.x] && boatToll(a.x, a.y, g.x, g.y) >= 400) return true; a = g; } return false; };
const sync = () => { if (mapOf !== state.map) { mapOf = state.map; resetLifts(); } };   // nová nebo načtená hra
const get = s => { let L = lifts.get(s.key); if (!L) lifts.set(s.key, L = { ...s, p: 0, phase: 'down', t: 0, rest: 0, users: new Set(), late: new Set(), reqs: new Map(), wait: -99, busy: 0 }); return L; };
// Zvedací mosty na trase lodi do vzdálenosti far: [{ L, s: vzdálenost po trase ke středu pole mostu }].
function ahead(k, far) {
  const out = []; let x = k.x, y = k.y, s = 0; for (const g of k.path) { s += Math.hypot(g.x - x, g.y - y); if (s > far) break; x = g.x; y = g.y; if (!state.bridge[g.y][g.x]) continue; const q = spanAt(g.x, g.y); if (spanKind(q) === 'lift' && !out.some(o => o.L.key === q.key)) out.push({ L: get(q), s }); } return out;
}
// Vzdálenost středu lodi od osy mostu napříč a její poloha podél mostu.
function rel(L, x, y) { return L.dx ? [Math.abs(y - L.y0), x - L.x0] : [Math.abs(x - L.x0), y - L.y0]; }
// Je loď trupem nad mostem? (i s malou rezervou)
export function hullOver(L, k) {
  const X = k.x + (k.ox || 0), Y = k.y + (k.oy || 0), c = Math.cos(k.hd || 0), s = Math.sin(k.hd || 0), across = Math.abs(L.dx ? s : c), side = Math.abs(L.dx ? c : s), [d, a] = rel(L, X, Y);
  return d < 0.5 + HALF * across + 0.2 * side && a > -0.5 - HALF * side - 0.2 && a < L.len - 0.5 + HALF * side + 0.2;
}
// Loď před zvedacím mostem: null = volno, jinak kolik polí smí ještě popojet (0 a méně = stát). full = u cílového mola není místo, loď by zůstala stát pod mostem.
export function boatHolds(k, full) {
  sync(); let free = Infinity, far = STOP + ASK; const l = ahead(k, ASK + 3);
  for (const { L, s } of l) {
    if (s > far) break; far = Math.max(far, s + 2 * STOP + 0.3);   // mosty blízko za sebou loď propluje najednou, aby nezůstala stát pod jedním a nečekala na druhý
    if (full && k.path.length <= 4 && s > STOP && !L.users.has(k) && (k.queue || 0) < SHIP.patience) { if (s - STOP <= 0.02) k.queue = (k.queue || 0) + 1; }
    else L.reqs.set(k, { s, near: l.filter(o => o.L !== L && Math.abs(o.s - s) < 2 * STOP + 0.3).map(o => o.L) });
    if (!L.users.has(k) || L.p < 1) free = Math.min(free, s - STOP);
  }
  for (const L of lifts.values()) if (L.p < 1 && hullOver(L, k)) free = Math.min(free, 0);   // načtená hra: loď už pod mostem je, počká, až se most vyprázdní a zvedne
  k.lift = free <= 0.02 ? 1 : 0; return free === Infinity ? null : free;
}

// ---------- vozidla ----------
// Kolik polí před středem vozidla (lokomotivy) je jeho čelo: u couvajícího vlaku jede vpředu poslední vagón.
function noseOf(k) { if (!isTrain(k)) return lenOf(k) / 2; const l = locoLen(locoOf(k)), n = effWagons(k).length; return k.rev ? l / 2 + n * (wagonLen + vehGap) : l / 2; }
function onDeck(L, k) {
  const hit = (x, y, e) => { const [d, a] = rel(L, x, y); return d < 0.45 && a > -0.5 - e && a < L.len - 0.5 + e; };
  if (!isTrain(k)) return hit(k.x, k.y, lenOf(k) / 2 - 0.02);
  if (Math.abs(k.x - L.x0) + Math.abs(k.y - L.y0) > L.len + 3 + effWagons(k).length * 1.4) return false;
  const p = trainPoints(k), l0 = locoLen(locoOf(k)) / 2 - 0.02; return p.some((q, i) => hit(q.x, q.y, i ? wagonLen / 2 - 0.02 : l0) || (i > 0 && hit((q.x + p[i - 1].x) / 2, (q.y + p[i - 1].y) / 2, 0.3)));
}
// Nejbližší zavřený most na trase vozidla: { L, d: kolik polí smí čelo ještě ujet }, nebo null.
function gateOf(k, reach) {
  const nose = noseOf(k); let x = k.x, y = k.y, s = 0;
  let px = x, py = y; for (const g of k.rev && k.ext ? [...k.path, ...k.ext] : k.path) {
    const e = Math.hypot(g.x - x, g.y - y); if (e > 1e-3) { px = x; py = y; } s += e; x = g.x; y = g.y; if (s - nose - 0.6 > reach) return null; if (!state.bridge[y][x]) continue;
    const q = spanAt(x, y), L = lifts.get(q.key); if (!L || L.phase === 'down' || L.late.has(k) || onDeck(L, k)) continue; const d = s - nose - 0.6; if (k.rev && d < -0.5) continue; return { L, d };
  }
  if (nose > 0.48 && !k.rev) {   // dlouhá lokomotiva, která má zastavit hned vedle mostu, by na něj přečnívala
    const nx = x + Math.sign(Math.round((x - px) * 2)), ny = y + Math.sign(Math.round((y - py) * 2)); if (inMap(nx, ny) && state.bridge[ny][nx] && (nx === x || ny === y)) { const L = lifts.get(spanAt(nx, ny).key); if (L && L.phase !== 'down' && !L.late.has(k) && !onDeck(L, k) && s + 1 - nose - 0.6 <= reach) return { L, d: s + 1 - nose - 0.6 }; }
  }
  return null;
}
// Vlak před vlakem, který stál před mostem (nebo se od něj rozjíždí): bez semaforů by do něj narazil. Vrací, kolik polí smí ještě ujet.
function follows(k, reach) {
  let best = null; const me = stood.get(k); for (const [t, q] of stood) {
    if (t === k || !t.out || (me && me.n < q.n)) continue;   // kdo stál dřív, jede první
    const pts = trainPoints(t), nose = noseOf(k); let x = k.x, y = k.y, s = 0; for (const g of k.path) { s += Math.hypot(g.x - x, g.y - y); x = g.x; y = g.y; if (s - nose > reach + FOLLOW) break; if (pts.some(p => Math.hypot(p.x - x, p.y - y) < 0.55)) { const d = s - nose - FOLLOW; if (best === null || d < best) best = d; break; } }
  }
  return best;
}
// Kolik polí smí vozidlo ještě ujet k závorám zvedacího mostu (Infinity = nic nebrání); podle toho brzdí (motion.js).
export function liftAhead(k, reach) {
  if ((!lifts.size && !stood.size) || k.ship) return Infinity; const g = gateOf(k, reach); let d = g ? g.d : Infinity; if (isTrain(k) && stood.size) { const f = follows(k, reach); if (f !== null && f > -0.8) d = Math.min(d, f); } return Math.max(0, d);
}
// Musí vozidlo stát před zvedacím mostem? Volá se před každým krokem.
export function liftHolds(k) {
  if ((!lifts.size && !stood.size) || !k.path.length) { if (k.lift) k.lift = 0; return false; }
  const g = gateOf(k, 0.05), mark = () => { let q = stood.get(k); if (!q) stood.set(k, q = { n: ++order, go: 0, f: 0 }); q.go = 0; return q; };
  if (g) { g.L.wait = step; k.lift = 1; if (isTrain(k)) mark(); return true; }
  if (isTrain(k) && stood.size) { const d = follows(k, 0.05); if (d !== null && d <= 0.05 && d > -0.8) { const q = mark(); if (++q.f < 1500) { k.lift = 1; return true; } } }
  k.lift = 0; return false;
}

// ---------- řízení mostů (po každém kroku vozidel) ----------
// Jak daleko vozidlo ujede, než zastaví: kdo by to před závorami nestihl, ještě projede.
const brakeDist = k => { const v = k.v || 0, f = forces(k, v); return v * v / 2 / f.b; };
export function liftStep() {
  sync(); step++; for (const [k, q] of stood) if (!k.out || !state.trucks.includes(k) || (!k.lift && ++q.go > AFTER)) stood.delete(k);
  const boats = state.trucks.filter(k => k.ship && k.out);
  for (const k of boats) {   // loď trupem nad mostem má povolení, i kdyby se hra právě načetla
    if (k.moor) continue; const c = Math.cos(k.hd || 0), s = Math.sin(k.hd || 0); for (const u of [-HALF, -HALF / 2, 0, HALF / 2, HALF]) { const x = Math.round(k.x + c * u), y = Math.round(k.y + s * u); if (inMap(x, y) && state.bridge[y][x]) { const q = spanAt(x, y); if (spanKind(q) === 'lift') { const L = get(q); if (hullOver(L, k)) L.users.add(k); } } }
  }
  if (!lifts.size) return; const cars = state.trucks.filter(k => k.out && !k.ship && !k.boat && !isPlane(k) && !k.heli);
  for (const [key, L] of lifts) {
    if (!state.bridge[L.y0][L.x0] || spanAt(L.x0, L.y0).key !== key) { lifts.delete(key); continue; }   // most zbořili nebo prodloužili
    for (const k of L.users) if (!boats.includes(k) || (!hullOver(L, k) && !(k.path && k.path.length && ahead(k, 3 * STOP + 1).some(o => o.L === L)))) L.users.delete(k);
    for (const k of L.reqs.keys()) if (!boats.includes(k)) L.reqs.delete(k);
    const busy = () => cars.some(k => onDeck(L, k)), waits = step - L.wait < 3, ask = L.reqs.size > 0; L.t++;
    if (L.rest > 0) L.rest--;
    if (L.phase === 'down' && ((ask && !L.rest) || L.users.size)) {
      L.phase = 'lock'; L.t = 0; L.late.clear(); if (step < 3 && L.users.size && !busy()) { L.p = 1; L.phase = 'up'; }
      else for (const k of cars) if (k.path && k.path.length && (k.v || 0) > 0) { const s = brakeDist(k), g = gateOf(k, s + 0.4); if (g && g.L === L && g.d < s + 0.05) L.late.add(k); }
    }
    if (L.phase === 'lock') {
      for (const k of L.late) { const q = k.path || [], on = onDeck(L, k); if (on) k.liftOn = key; if ((!on && k.liftOn === key) || !cars.includes(k) || (!on && (!q.length || !(k.v > 0) && ++L.busy > 60))) { L.late.delete(k); delete k.liftOn; } }
      if (!ask && !L.users.size) { L.phase = 'down'; L.rest = 20; } else if (!L.late.size && !busy()) { L.phase = 'raise'; L.busy = 0; }
    }
    if (L.phase === 'raise') { L.p = Math.min(1, L.p + 1 / RAISE); if (L.p >= 1) { L.phase = 'up'; L.t = 0; } }
    if (L.phase === 'up') {
      const open = L.t < OPEN_MAX || !waits; let come = false;
      if (open) for (const [k, r] of L.reqs) { const side = r.near.filter(o => !(o.phase === 'up' && (o.t < OPEN_MAX || o.users.has(k)))); if (!side.length) { if (r.s < STOP + 1.5) { L.users.add(k); r.near.forEach(o => o.users.add(k)); } come = true; } else if (L.t < OPEN_MAX / 2) come = true; }
      if (!L.users.size && !come) { L.phase = 'lower'; L.held = waits; }
    }
    if (L.phase === 'lower') { if (L.users.size) L.phase = 'raise'; else { L.p = Math.max(0, L.p - 1 / RAISE); if (!L.p) { L.phase = 'down'; L.rest = L.held ? REST : 30; L.late.clear(); } } }
    L.reqs.clear(); if (L.phase === 'down' && !L.rest && !L.users.size) lifts.delete(key);
  }
}
// ---------- pro kreslení a ruční řízení ----------
export const liftOf = (x, y) => { if (!lifts.size || !inMap(x, y) || !state.bridge[y][x]) return null; return lifts.get(spanAt(x, y).key) || null; };
export const liftUp = (x, y) => { const L = liftOf(x, y); return L ? L.p : 0; };            // 0 dole, 1 nahoře
export const liftShut = (x, y) => { const L = liftOf(x, y); return !!L && L.phase !== 'down'; };   // závory jsou dole
export const resetLifts = () => { lifts = new Map(); stood = new Map(); step = 0; };
// Dok hned vedle mostu: o kolik polí se loď u mola posune podél břehu od mostu, aby pod něj nezasahovala.
export function berthShift(st, ux, uy) {
  const d = st.dock, br = s => inMap(d.x + ux * s, d.y + uy * s) && !!state.bridge[d.y + uy * s][d.x + ux * s], a = br(1), b = br(-1); if (a === b) return 0;
  return a ? (isWet(d.x - ux, d.y - uy) ? -(HALF - 0.38) : 0) : isWet(d.x + ux, d.y + uy) ? HALF - 0.38 : 0;
}
export const nearBridge = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => [1, 2].some(i => inMap(x + dx * i, y + dy * i) && state.bridge[y + dy * i][x + dx * i]));
