// Lodě a přístavy: voda, místo přístavu, hledání cesty po vodě a pohyb lodi. Simulace, nezná obrazovku (kresba je v shipart.js).
// Přístav = společná zastávka (zboží i lidé) a zároveň loděnice: 2×2 pole na rovném břehu. st.face = kterým směrem je voda (DOORS), st.dock = pole vody, kde loď stojí.
// Loď je „auto“ nebo „autobus“ s příznakem ship (k.ship): příkazy, náklad i výdělek má stejné (trucks.js), jen pluje po vodních polích. Pod mosty: lift.js.
import { N, NY, T, NEAR, SHIP } from './config.js';
import { state } from './state.js';
import { inMap, freeArea, tileCorners, DOORS, rectDist, stW, stH } from './world.js';
import { noFlood } from './buildings.js';
import { planBank } from './terraform.js';
import { driveSpeed } from './motion.js';
import { waterStep, syncLocks, laneAt, isLock, lockHolds, inChamber } from './locks.js';
import { yards, hullPace } from './lodenice.js';
import { pruneBuoys, seaRoute } from './bojky.js';
import { boatToll, boatHolds, badWay, berthShift, nearBridge } from './lift.js';

export const isShip = k => !!k.ship;
export const isWater = (x, y) => inMap(x, y) && state.map[y][x] === T.WATER;
// Kanál: vykopané pole vody v jakékoli výšce. Pozná se podle state.stock = 1 (na vodě se jinak nepoužívá; 2 = komora zdymadla, locks.js), hladinu určují jeho čtyři stejně vysoké rohy.
// Sousední pole sdílejí rohy, takže voda ve dvou různých výškách se nikdy nedotkne a spojí ji jen zdymadlo. Kudy se smí z pole na pole, říká waterStep.
export const isCanal = (x, y) => isWater(x, y) && state.stock[y][x] === 1;
export const waterLevel = (x, y) => isWater(x, y) ? state.hgt[y][x] : 0;

// ---- souvislé vodní plochy ----
// Každé pole vody má číslo své plochy; stejné číslo = dá se tam doplout. Spočítá se znovu po nové mapě nebo po waterChanged() (zasypání vody).
let lakes = null, lakesOf = null, sizes = [], rev = 0;
export const waterChanged = () => { lakes = null; rev++; pruneBuoys(); };
export const waterRev = () => rev;   // zvýší se po každé změně vody (kreslení hladiny kanálů)
function label() {
  if (lakes && lakesOf === state.map) return;
  syncLocks(); lakes = new Int32Array(N * NY); lakesOf = state.map; sizes = [0];
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) {
    if (lakes[y * N + x] || !isWater(x, y)) continue;
    const id = sizes.length, q = [y * N + x]; lakes[q[0]] = id;
    for (let i = 0; i < q.length; i++) { const a = q[i] % N, b = (q[i] - a) / N; for (const [dx, dy] of DOORS) { const k = (b + dy) * N + a + dx; if (isWater(a + dx, b + dy) && !lakes[k] && waterStep(a, b, a + dx, b + dy)) { lakes[k] = id; q.push(k); } } }
    sizes.push(q.length);
  }
}
export const lakeAt = (x, y) => { label(); return isWater(x, y) ? lakes[y * N + x] : 0; };
export const lakeSize = (x, y) => { const l = lakeAt(x, y); return l ? sizes[l] : 0; };

// ---- přístav ----
export const portStation = o => state.stations.find(s => s.port && s.x === o.x && s.y === o.y);
const isDock = (x, y) => !!dockOf(x, y);
export const dockOf = (x, y) => state.stations.find(s => s.port && s.dock.x === x && s.dock.y === y) || yards().find(d => d.dock.x === x && d.dock.y === y);   // i dok loděnice
// Možné doky přístavu s levým horním polem (x, y): na každé straně nejvýš jeden, nejlepší (největší voda) první.
export function docksFor(x, y) {
  const out = [];
  DOORS.forEach(([dx, dy], face) => {
    let best = null;
    for (let i = 1; i >= 0; i--) {
      const a = dx ? x + (dx > 0 ? 2 : -1) : x + i, b = dy ? y + (dy > 0 ? 2 : -1) : y + i;
      if (!isWater(a, b) || state.bridge[b][a] || laneAt(a, b) || isDock(a, b) || lakeSize(a, b) < SHIP.minWater) continue;
      const room = DOORS.filter(([p, q]) => isWater(a + p, b + q)).length; if (!best || room > best.room) best = { x: a, y: b, face, room, size: lakeSize(a, b) };
    }
    if (best) out.push(best);
  });
  return out.sort((p, q) => q.size - p.size || p.face - q.face);
}
// Volný břeh řeky nejvýš o jednu výšku nad hladinou?
function bankFree(x, y, L) {
  for (let b = y; b < y + 2; b++) for (let a = x; a < x + 2; a++) if (!inMap(a, b) || noFlood({ x: a, y: b }) || state.road[b][a] || state.rail[b][a] || Math.max(...tileCorners(a, b)) > L + 1) return false; return true;
}
// Kde přesně přístav bude: { dock } nebo { msg } (proč to nejde). face = strana zvolená tlačítkem ↻.
export function portSpot(x, y, face) {
  let terra = null; if (!freeArea(x, y, 2)) { const no = { msg: 'Přístav potřebuje <b>volnou trávu 2×2 pole u vody</b> (bez cest a budov), ne prudký svah.' }; const D = docksFor(x, y)[0], L = D ? waterLevel(D.x, D.y) : 0; if (!D || !bankFree(x, y, L)) return no; terra = planBank(x, y, L); if (!terra.ok) return terra.cost > state.money ? { msg: terra.msg } : no; }   // břeh nad řekou si přístav srovná
  const l = docksFor(x, y); if (!l.length) return { msg: 'Přístav musí stát <b>hned u vody</b>, na které je kam plout (aspoň ' + SHIP.minWater + ' spojených polí, ne pod mostem a ne u doku jiného přístavu).' };
  return { dock: l.find(d => d.face === face) || l[0], all: l, terra };
}
// Klepnutí do vody nebo na kraj břehu: nejbližší místo do 3 polí, kde se přístav dá postavit.
export function snapPort(t, ok) {
  if (ok(t.x, t.y)) return t;
  let best = null, bd = 99; for (let y = t.y - 4; y <= t.y + 3; y++) for (let x = t.x - 4; x <= t.x + 3; x++) { const d = Math.hypot(x + 0.5 - t.x, y + 0.5 - t.y); if (d < bd && ok(x, y)) { bd = d; best = { x, y }; } } return best || t;
}
const gapOf = (a, b) => Math.max(a.x - (b.x + stW(b) - 1), b.x - (a.x + stW(a) - 1), a.y - (b.y + stH(b) - 1), b.y - (a.y + stH(a) - 1), 0);   // mezera dvou zastávek v polích (1 = vedle sebe)
// Zastávky aut a nádraží do 3 polí od přístavu (a naopak): mají s ním společný sklad překládky, takže auto složí náklad a loď ho odveze.
export const portLinks = st => st.air ? [] : state.stations.filter(s => s !== st && !s.air && !!s.port !== !!st.port && s.kind !== 'pax' && st.kind !== 'pax' && gapOf(st, s) <= NEAR);
export const nearPort = (x, y) => state.stations.some(s => s.port && rectDist(s.x, s.y, 2, x, y, 1) <= NEAR);
// Přístavy, kam se z přístavu st dá doplout.
export const portsReachable = st => state.stations.filter(s => s.port && s !== st && lakeAt(s.dock.x, s.dock.y) === lakeAt(st.dock.x, st.dock.y));

// ---- cesta po vodě ----
// Nejkratší plavba z pole (sx, sy) do (gx, gy) osmi směry; šikmo jen tam, kde je voda i po stranách. U břehu je pole „dražší“, takže se loď drží uprostřed. Vrací pole bez výchozího, nebo null.
const DIR8 = [[1, 0, 10], [0, 1, 10], [-1, 0, 10], [0, -1, 10], [1, 1, 14], [1, -1, 14], [-1, 1, 14], [-1, -1, 14]];
export function waterPath(sx, sy, gx, gy) {
  if (sx === gx && sy === gy) return [];
  if (!isWater(sx, sy) || !isWater(gx, gy) || lakeAt(sx, sy) !== lakeAt(gx, gy)) return null;
  const best = new Int32Array(N * NY).fill(-1), from = new Int32Array(N * NY).fill(-1), heap = [], goal = gy * N + gx;
  const guess = (x, y) => { const a = Math.abs(x - gx), b = Math.abs(y - gy); return 10 * Math.max(a, b) + 4 * Math.min(a, b); };
  const push = (f, k) => { let i = heap.length; heap.push([f, k]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; for (let i = 0; ;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t[1]; };
  const done = new Uint8Array(N * NY); best[sy * N + sx] = 0; push(guess(sx, sy), sy * N + sx);
  while (heap.length) {
    const k = pop(); if (done[k]) continue; done[k] = 1;
    if (k === goal) { const out = []; for (let q = k; q !== sy * N + sx; q = from[q]) out.push({ x: q % N, y: Math.floor(q / N) }); return out.reverse(); }
    const x = k % N, y = (k - x) / N;
    for (const [dx, dy, c] of DIR8) {
      const a = x + dx, b = y + dy, n = b * N + a; if (!isWater(a, b) || done[n] || (dx && dy && (!isWater(a, y) || !isWater(x, b))) || !waterStep(x, y, a, b)) continue;
      const g = best[k] + c + (DOORS.every(([p, q]) => isWater(a + p, b + q)) ? 0 : 4) + (state.bridge[b][a] || state.bridge[y][x] || (dx && dy) ? boatToll(x, y, a, b) : 0) + (isLock(a, b) ? 80 : 0); if (best[n] < 0 || g < best[n]) { best[n] = g; from[n] = k; push(g + guess(a, b), n); }
    }
  }
  return null;
}

// ---- pohyb ----
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), near0 = (v, w, s) => Math.abs(w - v) <= s ? w : v + Math.sign(w - v) * s;
// Směr lodi stojící u mola: podél břehu, ten bližší k současnému směru.
const alongQuay = (st, hd) => { const a = Math.atan2(DOORS[st.face][1], DOORS[st.face][0]) + Math.PI / 2; return Math.cos(hd - a) >= 0 ? a : a + Math.PI; };
// Poloha u mola: první loď těsně u nábřeží, druhá vedle ní.
const berth = (st, slot) => { const [dx, dy] = DOORS[st.face], s = -(0.27 - 0.4 * slot), u = berthShift(st, dx ? 0 : 1, dx ? 1 : 0); return [dx * s + (dx ? 0 : u), dy * s + (dx ? u : 0)]; };   // u: posun podél břehu, když je hned vedle mola most
function settle(k, st) {   // natočení a posun (k.ox, k.oy = odchylka od středu pole) se mění plynule; cestou se lodě drží vpravo, takže se v úzké řece minou
  const hd = st ? alongQuay(st, k.hd) : null; if (hd !== null) k.hd += Math.max(-0.05, Math.min(0.05, wrap(hd - k.hd)));
  const [ox, oy] = st ? berth(st, k.slot || 0) : [-Math.sin(k.hd) * SHIP.lane, Math.cos(k.hd) * SHIP.lane].map(v => inChamber(k) ? v * 0.4 : v);
  const s = st ? 0.012 : Math.min(0.012, (k.v || 0) * 0.8);   // stojící loď se do strany neposouvá
  k.ox = near0(k.ox || 0, ox, s); k.oy = near0(k.oy || 0, oy, s);
}
const moored = (st, me) => state.trucks.filter(v => v !== me && v.ship && v.out && v.moor === st.id);
// Loď před lodí k (stejný směr, na stejné dráze): vrací mezeru a rychlost, aby k včas přibrzdila. Stojící u mola se nepočítají, ty se objíždějí.
export function shipAhead(k) {
  const cx = Math.cos(k.hd), cy = Math.sin(k.hd); let see = null;
  for (const v of state.trucks) {
    if (v === k || !v.out || v.moor || !(v.sink || v.ship && cx * Math.cos(v.hd) + cy * Math.sin(v.hd) >= 0.5)) continue;   // i auto, které se právě potápí (drive.js)
    const rx = v.x - k.x, ry = v.y - k.y, a = rx * cx + ry * cy, l = Math.abs(ry * cx - rx * cy);
    if (a > 4 || l > 0.4 || !(a > 0.05 || (a > -0.05 && v.id < k.id))) continue;
    const gap = a - SHIP.hull - 0.1; if (!see || gap < see.gap) see = { gap, v: v.sink ? 0 : v.v || 0, lift: !!v.lift && !v.v };
  }
  return see;
}
// Připraví loď k vyplutí ze svého přístavu st.
export function launchShip(k, st) { k.x = st.dock.x; k.y = st.dock.y; k.hd = alongQuay(st, k.hd || 0); k.slot = moored(st, k).some(v => !v.slot) ? 1 : 0; k.moor = st.id; [k.ox, k.oy] = berth(st, k.slot); }
export function moorShip(k, st) { if (k.moor !== st.id) { k.moor = st.id; k.slot = moored(st, k).some(v => !v.slot) ? 1 : 0; } k.queue = 0; k.anchor = false; }
export const settleShip = (k, st) => settle(k, st);
const checked = new WeakMap();   // u kolika zbývajících polí trasy se naposledy ověřilo, že vede pod mosty správně
// Jeden krok plavby po k.path k přístavu st. Čeká, když jsou u mola už dvě lodě nebo když pluje těsně před ní jiná; nejdéle však SHIP.patience kroků, pak propluje, aby se lodě nikdy navzájem nezablokovaly natrvalo.
export function sail(k, m, st) {
  if (checked.get(k) !== k.path.length && badWay(k)) { const e = k.path[k.path.length - 1], p = seaRoute(k, e); if (p && p.length) k.path = p; } checked.set(k, k.path.length);   // pod mostem jen tam, kde se vejde (lift.js)
  const g = k.path[0], dx = g.x - k.x, dy = g.y - k.y, d = Math.hypot(dx, dy), last = k.path.length === 1 && st && g.x === st.dock.x && g.y === st.dock.y;
  const full = st && k.path.length <= 2 && k.path[k.path.length - 1].x === st.dock.x && moored(st, k).length >= SHIP.berths; let see = shipAhead(k);
  const berthed = !k.v && k.moor && dockOf(k.x, k.y); k.anchor = !!full; k.moor = null;
  let lift = boatHolds(k, st && moored(st, k).length >= SHIP.berths); const lock = lockHolds(k); if (lock !== null && (lift === null || lock < lift)) { lift = lock; if (lock <= 0.02) k.lift = 2; }   // zvedací most nebo zdymadlo: počká, až se otevře
  const idle = () => { k.v = 0; if (berthed) k.moor = berthed.id; else settle(k, null); };   // stojí; loď u mola u něj zůstane přivázaná
  if (lift !== null && lift <= 0.02) return idle();
  if (lift !== null && (!see || lift < see.gap)) see = see && see.gap <= 0 ? see : { gap: lift, v: 0 };
  if (see && see.gap <= 0 && see.lift) { k.lift = 1; return idle(); }   // loď před ní čeká na most
  if ((full || (see && see.gap <= 0)) && (k.queue || 0) < SHIP.patience) { k.queue = (k.queue || 0) + 1; return idle(); }
  if (!full && !(see && see.gap <= 0)) k.queue = 0;
  let turn = 0;
  if (d > 1e-3 && !last) { let ax = dx, ay = dy; const n = k.path[1]; if (n && d < 0.6) { const e = Math.hypot(n.x - g.x, n.y - g.y) || 1, f = (0.6 - d) / e; ax += (n.x - g.x) * f; ay += (n.y - g.y) * f; }   // zatáčí s předstihem, míří na bod kousek před přídí
    turn = wrap(Math.atan2(ay, ax) - k.hd); k.hd += Math.max(-SHIP.turn, Math.min(SHIP.turn, turn)); }
  if (last) k.slot = moored(st, k).some(v => !v.slot) ? 1 : 0;
  settle(k, last ? st : null);
  const sp = k.v = driveSpeed(k, m.speed * hullPace(k) * (1 - 0.6 * Math.min(1, Math.max(0, Math.abs(turn) - 0.4) / 1.2)), d, see && see.gap > 0 ? see : null);   // v ostré zatáčce zpomalí
  if (d <= sp) { k.x = g.x; k.y = g.y; k.path.shift(); k.odo = (k.odo || 0) + 1; k.driven = (k.driven || 0) + 1; }
  else { k.x += dx / d * sp; k.y += dy / d * sp; }
}
// Místo, kde zakotví loď bez trasy: volné pole u břehu 2 až 9 polí od doku, ne pod mostem, ne u jiného doku ani u jiné kotvící lodi. null = zůstane u mola.
export function anchorSpot(k) {
  const x0 = Math.round(k.x), y0 = Math.round(k.y), seen = new Set([y0 * N + x0]), q = [[x0, y0, 0]], near = (l, x, y, r) => l.some(o => Math.abs(o.x - x) <= r && Math.abs(o.y - y) <= r); let any = null;
  const docks = [...state.stations.filter(s => s.port), ...yards()].map(s => s.dock), held = state.trucks.filter(v => v !== k && v.ship && v.berth).map(v => v.berth);
  for (let i = 0; i < q.length; i++) {
    const [x, y, d] = q[i];
    if (d > 1 && !state.bridge[y][x] && !nearBridge(x, y) && !DOORS.some(([p, r]) => laneAt(x + p, y + r) || laneAt(x + 2 * p, y + 2 * r)) && !near(docks, x, y, 1) && !near(held, x, y, 1)) { const land = DOORS.find(([p, r]) => inMap(x + p, y + r) && !isWater(x + p, y + r)); if (land) return { x, y, land }; any = any || { x, y, land: [0, 0] }; }
    if (d < 9) for (const [p, r] of DOORS) { const a = x + p, b = y + r, n = b * N + a; if (isWater(a, b) && !laneAt(a, b) && !seen.has(n)) { seen.add(n); q.push([a, b, d + 1]); } }
  }
  return any;
}
// Proč loď nemůže na trasu st (seznam přístavů), nebo null.
export function shipProblem(list) {
  if (list.length < 2 || new Set(list).size < 2) return 'Loď potřebuje aspoň dva různé přístavy na stejné vodě.';
  const a = list[0], bad = list.find(s => lakeAt(s.dock.x, s.dock.y) !== lakeAt(a.dock.x, a.dock.y));
  return bad ? '<b>' + bad.name + '</b> a <b>' + a.name + '</b> nespojuje voda, loď tam nedopluje. Změň trasu.' : null;
}
