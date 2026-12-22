// Provoz vlaků: semafory (blokové zabezpečení) a srážky. Simulace, nezná obrazovku.
// Semafor stojí na rovné koleji a dělí trať na úseky (bloky). Vlak smí vjet za semafor, jen když v úseku za ním není jiný vlak.
// Kde semafor není, nebo když rychlejší vlak dojede pomalejší, vlaky se srazí a oba se zničí (pokuta, vrak).
import { state } from './state.js';
import { N, B, COST, wagonLen, vehGap, locoLen } from './config.js';
import { bfs } from './pathfinding.js';
import { isRailPassable, dgLinks, railLaneAxis } from './world.js';
import { effWagons, locoOf, isTrain, vehName } from './trucks.js';
import { book } from './finance.js';

const CRASH_DIST = 0.6;      // vzdálenost středů vozů (v polích), pod kterou se vlaky srazí
const WRECK_DAYS = 30 / 2;   // (den trvá 2 s; vrak hoří jako dřív asi 30 s při ×1)       // jak dlouho vrak hoří
const STUCK_STEPS = 900;     // po tolika krocích čekání (~45 s při ×1) vlak couvne do depa, aby se uvolnila trať

export const signalAt = (x, y) => state.signals.some(s => s.x === x && s.y === y);

// Polohy lokomotivy a vagónů jako v kreslení (po stopě lokomotivy), jen bez natočení.
// Stopa vlaku od lokomotivy dozadu (nejbližší bod první). Při couvání (k.rev) jedou vagóny PŘED lokomotivou po trase, kterou teprve pojede (k.path a k.ext).
export function consistTrail(k) {
  if (k.rev) return [{ x: k.x, y: k.y }, ...(k.path || []), ...(k.ext || [])];
  const h = k.hist || [], r = new Array(h.length);
  for (let i = 0; i < h.length; i++) r[i] = h[h.length - 1 - i];
  return r;
}
export function trainPoints(k) {
  const pts = [{ x: k.x, y: k.y }], h = consistTrail(k);
  let cur = { x: k.x, y: k.y }, j = 0;
  const nW = effWagons(k).length;
  for (let i = 1; i <= nW; i++) {
    let need = (i === 1 ? locoLen(locoOf(k)) : wagonLen) / 2 + wagonLen / 2 + vehGap;
    while (j < h.length) {
      const p = h[j], dd = Math.hypot(p.x - cur.x, p.y - cur.y);
      if (dd >= need) { const t = need / dd; cur = { x: cur.x + (p.x - cur.x) * t, y: cur.y + (p.y - cur.y) * t }; need = 0; break; }
      need -= dd; cur = { x: p.x, y: p.y }; j++;
    }
    pts.push(cur);
  }
  return pts;
}

// ---- bloky: souvislé úseky kolejí mezi semafory ----
let blocks = null;   // číslo bloku pro každé pole (Map "x,y" → číslo); semafor sám v žádném bloku není
export function trafficFrame() { blocks = null; trafficStep(); }
// Po každém kroku vozidel: uhýbající vlaky a vlaky vjíždějící do úseku.
export function trafficStep() {
  updateYields();
  for (const k of state.trucks) if (k.enter !== undefined && k.enter !== null) { const bm = blockMap(); if (!k.out || trainPoints(k).some(p => bm.get(tileKey(p)) === k.enter)) k.enter = null; }   // vlak už je v úseku, který zabral
}   // volá se jednou za průchod herní smyčky: koleje se mohly změnit
function blockMap() {
  if (blocks) return blocks;
  blocks = new Map(); let id = 0;
  const sig = new Set(state.signals.map(s => s.x + ',' + s.y));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const key = x + ',' + y;
    if (blocks.has(key) || sig.has(key) || !isRailPassable(x, y)) continue;
    const q = [[x, y]]; blocks.set(key, id);
    for (let i = 0; i < q.length; i++) {
      const [cx, cy] = q[i];
      for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1], ...dgLinks(cx, cy)]) {
        const nx = cx + d[0], ny = cy + d[1], nk = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N || blocks.has(nk) || sig.has(nk) || !isRailPassable(nx, ny)) continue;
        if (!(d[0] && d[1]) && (state.rail[ny][nx] === 2 || state.rail[cy][cx] === 2)) continue;
        if (!(d[0] && d[1])) { const ax = d[0] ? 'x' : 'y', la = railLaneAxis(cx, cy), lb = railLaneAxis(nx, ny); if ((la && la !== ax) || (lb && lb !== ax)) continue; }   // nádraží, most a tunel se spojují jen po své ose (koleje nádraží vedle sebe jsou samostatné)
        blocks.set(nk, id); q.push([nx, ny]);
      }
    }
    id++;
  }
  return blocks;
}
const tileKey = p => Math.round(p.x) + ',' + Math.round(p.y);
// Který jiný vlak než k stojí v bloku (nebo na poli tile)? (undefined = nikdo)
function occupant(blockId, tile, k) {
  const bm = blockMap();
  return state.trucks.find(t => t !== k && t.out && isTrain(t) && (t.yieldTo !== k.id || (t.path && t.path.length)) && ((blockId !== undefined && t.enter === blockId) || trainPoints(t).some(p => { const key = tileKey(p); return key === tile || (blockId !== undefined && bm.get(key) === blockId); })));   // t.enter: vlak právě vjíždí do úseku (je na semaforu), ještě v něm není celým tělem   // vlak, který uhnul do výhybny, nepočítá
}

// Vlak stojí těsně před semaforem (ve středu pole) a za semaforem je obsazený úsek → musí počkat.
export function signalHolds(k) {
  if (!state.signals.length || !k.path || k.path.length < 2) return false;
  if (Math.abs(k.x - Math.round(k.x)) > 1e-6 || Math.abs(k.y - Math.round(k.y)) > 1e-6) return false;   // jen na hranici polí
  const g = k.path[0], n = k.path[1];
  if (!signalAt(g.x, g.y) || (Math.round(k.x) === g.x && Math.round(k.y) === g.y)) return false;
  const sg = state.signals.find(q => q.x === g.x && q.y === g.y), mv = (n.x - g.x) + (n.y - g.y);
  if (sg && sg.dir && mv * sg.dir < 0) { k.sigWait = (k.sigWait || 0) + 1; if (k.sigWait > 2 * STUCK_STEPS) { k.sigWait = 0; k.returning = true; k.service = false; k.path = []; state.hudDirty = true; state.pops.push({ x: k.x, y: k.y, t: 0, text: '↩ jednosměrný semafor', color: '#ffd37a' }); } return true; }   // jednosměrný semafor v protisměru: trvale červená (po čase se vlak vrátí do depa)
  const key = n.x + ',' + n.y;
  const blocker = occupant(blockMap().get(key), key, k);
  if (!blocker) { k.sigWait = 0; k.enter = blockMap().get(key); return false; }   // vjíždí: úsek je od teď jeho
  k.sigWait = (k.sigWait || 0) + 1;
  if (k.sigWait > 15 && k.sigWait % 15 === 0 && blocker.sigWait > 0 && tryYield(k, blocker)) return true;   // protijedoucí vlaky: jeden uhne do výhybny (vedlejší koleje)
  if (k.sigWait > 2 * STUCK_STEPS && blocker.sigWait > 0) {   // uváznutí (oba vlaky čekají jeden na druhého, např. protijedoucí na jedné koleji): tenhle vlak couvne do depa
    k.sigWait = 0; k.returning = true; k.service = false; k.path = []; state.hudDirty = true;
    state.pops.push({ x: k.x, y: k.y, t: 0, text: '↩ couvá (uváznutí)', color: '#ffd37a' });
  }
  return true;
}
// ---- výhybna: vlak, který uvázl proti jinému vlaku, couvne na nejbližší kolej mimo trasu protijedoucího (vedlejší kolej výhybny) a počká, až ho minou ----
function tryYield(k, other) {
  const body = new Set(trainPoints(other).map(tileKey)), route = new Set((other.path || []).map(t => t.x + ',' + t.y));   // body = kde protijedoucí vlak stojí (tudy se nejede), route = kudy pojede (tam se nečeká)
  const sx = Math.round(k.x), sy = Math.round(k.y), mine = new Set(trainPoints(k).map(tileKey));
  const near = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (route.has((x + dx) + ',' + (y + dy)) || body.has((x + dx) + ',' + (y + dy))) return true; return false; };   // vedlejší kolej: aspoň o pole dál od trasy protijedoucího vlaku
  const p = bfs(sx, sy, (x, y) => !near(x, y) && !mine.has(x + ',' + y) && state.bld[y][x] !== B.RDEPOT, true, body, locoOf(k).kind === 'electric');
  if (!p || !p.length || (k.path && k.path[0] && p[0].x === k.path[0].x && p[0].y === k.path[0].y)) return false;   // jen couváním (výhybna je ZA vlakem); dopředu by vlak projel semaforem
  // dojede se dál do vedlejší koleje, aby celý vlak (i vagóny) stál mimo trasu protijedoucího
  const pts = trainPoints(k), len = Math.ceil(Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y)) + 1, seen = new Set(p.map(t => t.x + ',' + t.y)), ext = [];
  for (let i = 0; i < len; i++) {
    const l = p[p.length - 1], nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => ({ x: l.x + d[0], y: l.y + d[1] })).find(t => t.x >= 0 && t.y >= 0 && t.x < N && t.y < N && isRailPassable(t.x, t.y) && state.bld[t.y][t.x] !== B.RDEPOT && !seen.has(t.x + ',' + t.y) && !near(t.x, t.y) && !body.has(t.x + ',' + t.y));
    if (!nb) break; ext.push(nb); seen.add(nb.x + ',' + nb.y);
  }
  k.yieldTo = other.id; k.yieldN = 0; k.yieldSeen = false; k.path = p; k.ext = ext; k.rev = true; k.sigWait = 0; k.wait = 0; state.hudDirty = true;
  state.pops.push({ x: k.x, y: k.y, t: 0, text: '↩ uhýbá do výhybny', color: '#ffd37a' });
  return true;
}
// Vlak v odstavné koleji čeká, až protijedoucí vlak projede a vzdálí se; pak pokračuje v trase.
// Konec couvání: vlak stojí v odstavné koleji; vagóny jsou před ním, takže se otočí směr (lokomotiva pojede zpět k hlavní trati, vagóny za ní).
function endRev(k) {
  const here = { x: k.x, y: k.y };
  k.hist = [...(k.ext || []).slice().reverse(), here];
  k.rev = false; k.ext = null; k.face = ((k.face || 0) + 2) % 4;
}
function updateYields() {
  for (const k of state.trucks) {
    if (k.rev && (!k.out || !k.path || !k.path.length || k.yieldTo == null)) { if (k.out) endRev(k); else { k.rev = false; k.ext = null; } }
    if (k.yieldTo === undefined || k.yieldTo === null) continue;
    const o = state.trucks.find(t => t.id === k.yieldTo);
    if (!k.out || !o || !o.out || ++k.yieldN > 6000) { k.yieldTo = null; k.wait = 0; continue; }
    const d = Math.hypot(o.x - k.x, o.y - k.y);
    if (!k.path || !k.path.length) {   // už stojí v odstavné koleji: počká, až protijedoucí vlak přijede, projede a vzdálí se
      if (d < 3) k.yieldSeen = true; k.wait = Math.max(k.wait || 0, 5); if (k.yieldSeen && d >= 3.5 && !trainPoints(o).some(p => Math.hypot(p.x - k.x, p.y - k.y) < 3)) { k.yieldTo = null; k.wait = 0; } }
  }
}
// Vlak stojí v depu a těsně před vraty je jiný vlak (nebo jeho konec): počká, ať se nesrazí hned při výjezdu.
export function depotBlocked(k) {
  if (!k.path || !k.path.length || state.bld[Math.round(k.y)][Math.round(k.x)] !== B.RDEPOT) return false;
  const g = k.path[0];
  return state.trucks.some(t => t !== k && t.out && isTrain(t) && trainPoints(t).some(p => state.bld[Math.round(p.y)][Math.round(p.x)] !== B.RDEPOT && Math.hypot(p.x - g.x, p.y - g.y) < 1.3));   // vlaky, které ještě stojí v depu, nepočítají
}
// Barva světla semaforu: červená, když před ním některý vlak čeká (úsek za ním je obsazený) nebo na něm právě stojí; jinak zelená.
// (Dřív svítila červená, kdykoli byl vlak kdekoli v sousedním úseku – a ten je u dlouhé trati skoro vždy obsazený, takže zelená nikdy nesvítila.)
export function signalRed(s) {
  return state.trucks.some(t => t.out && isTrain(t) && ((t.sigWait > 0 && t.path && t.path.length && t.path[0].x === s.x && t.path[0].y === s.y) || trainPoints(t).some(p => Math.round(p.x) === s.x && Math.round(p.y) === s.y && Math.hypot(p.x - s.x, p.y - s.y) < 0.35)));
}

// ---- stavba semaforu ----
export function planSignal(t) {
  const { x, y } = t;
  const ex = state.signals.find(q => q.x === x && q.y === y);
  if (ex) return { ok: true, remove: !!ex.dir && ex.dir < 0, cycle: true, cost: 0 };   // klepnutí na existující: obousměrný → jednosměrný (+) → jednosměrný (−) → odstranit
  if (state.rail[y][x] !== 1 || state.bld[y][x] || state.bridge[y][x] || state.tunnel[y][x] || state.dg[y][x] || state.road[y][x]) return { ok: false, msg: 'Semafor jde jen na obyčejnou kolej (ne na nádraží, depo, most, tunel ani šikmou kolej).' };
  const ax = (isRailPassable(x - 1, y) || isRailPassable(x + 1, y)), ay = (isRailPassable(x, y - 1) || isRailPassable(x, y + 1));
  if (ax === ay) return { ok: false, msg: 'Semafor jde jen na rovnou kolej, ne do zatáčky, odbočky ani na konec koleje.' };
  if (state.money < COST.signal) return { ok: false, msg: 'Na semafor chybí peníze (' + COST.signal + ' Kč).' };
  return { ok: true, cost: COST.signal };
}
export function toggleSignal(t) {
  const p = planSignal(t); if (!p.ok) return p.msg;
  const ex = state.signals.find(q => q.x === t.x && q.y === t.y);
  if (ex && !p.remove) { ex.dir = ex.dir ? -1 : 1; state.redraw = true; blocks = null; return '<b>Jednosměrný semafor</b> (šipka ukazuje povolený směr). Vlak v protisměru za něj nesmí. Klepnutím ho otočíš a potom odstraníš.'; }
  if (p.remove) { state.signals = state.signals.filter(s => !(s.x === t.x && s.y === t.y)); state.redraw = true; blocks = null; return 'Semafor odstraněn.'; }
  state.signals.push({ x: t.x, y: t.y }); blocks = null;
  state.money -= p.cost; book('build', -p.cost); state.pops.push({ x: t.x, y: t.y, t: 0, text: '-' + p.cost + ' Kč', color: '#ff8d8d' });
  state.hudDirty = true; state.redraw = true;
  return '<b>Semafor</b> postaven za ' + p.cost + ' Kč. Vlak za něj nevjede, dokud je úsek za ním obsazený. Klepnutím na něj ho změníš na jednosměrný (šipka), dalšími klepnutími otočíš a odstraníš.';
}
export const removeSignalAt = (x, y) => { if (signalAt(x, y)) { state.signals = state.signals.filter(s => !(s.x === x && s.y === y)); blocks = null; } };

// ---- srážky ----
// Volá se po každém kroku vozidel: když se dva vlaky dotknou, oba zmizí, na místě zůstane vrak a hráč zaplatí pokutu.
export function checkCrashes() {
  const trains = state.trucks.filter(k => k.out && isTrain(k));
  if (trains.length < 2) return;
  const pts = trains.map(k => trainPoints(k).filter(p => state.bld[Math.round(p.y)][Math.round(p.x)] !== B.RDEPOT));   // v depu se vlaky nesrážejí
  for (let a = 0; a < trains.length; a++) for (let b = a + 1; b < trains.length; b++) {
    let hit = null;
    for (const p of pts[a]) { for (const q of pts[b]) if (Math.hypot(p.x - q.x, p.y - q.y) < CRASH_DIST) { hit = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; break; } if (hit) break; }
    if (!hit) continue;
    crash(trains[a], trains[b], hit); return;   // jedna srážka za krok (seznamy se změnily)
  }
}
function crash(a, b, at) {
  const x = Math.round(at.x), y = Math.round(at.y), fine = COST.crash;
  state.trucks = state.trucks.filter(k => k !== a && k !== b);
  if (state.truckSel === a || state.truckSel === b) state.truckSel = null;
  state.money -= fine; book('crash', -fine);
  state.wrecks.push({ x, y, day: state.day });
  state.pops.push({ x, y, t: 0, text: '💥 -' + fine + ' Kč', color: '#ff6b5c' });
  state.notice = '💥 <b>Srážka!</b> ' + vehName(a) + ' a ' + vehName(b) + ' se srazily (' + x + ', ' + y + '). Oba vlaky jsou zničené i s nákladem, pokuta ' + fine + ' Kč. Stav <b>semafory</b> (Železnice → Semafor), ať vlaky jezdí v odstupu.';
  (state.sfxQ || (state.sfxQ = [])).push('crash');
  state.hudDirty = true; state.redraw = true;
}
// Jednou za den: vraky dohoří.
export function dailyTraffic() {
  if (state.wrecks.length) { state.wrecks = state.wrecks.filter(w => state.day - w.day < WRECK_DAYS); state.redraw = true; }
}
