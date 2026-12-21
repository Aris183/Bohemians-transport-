// Provoz vlaků: semafory (blokové zabezpečení) a srážky. Simulace, nezná obrazovku.
// Semafor stojí na rovné koleji a dělí trať na úseky (bloky). Vlak smí vjet za semafor, jen když v úseku za ním není jiný vlak.
// Kde semafor není, nebo když rychlejší vlak dojede pomalejší, vlaky se srazí a oba se zničí (pokuta, vrak).
import { state } from './state.js';
import { N, B, COST, wagonLen, vehGap, locoLen } from './config.js';
import { isRailPassable, dgLinks, railLaneAxis } from './world.js';
import { effWagons, locoOf, isTrain, vehName } from './trucks.js';
import { book } from './finance.js';

const CRASH_DIST = 0.6;      // vzdálenost středů vozů (v polích), pod kterou se vlaky srazí
const WRECK_DAYS = 30;       // jak dlouho vrak hoří
const STUCK_STEPS = 900;     // po tolika krocích čekání (~45 s při ×1) vlak couvne do depa, aby se uvolnila trať

export const signalAt = (x, y) => state.signals.some(s => s.x === x && s.y === y);

// Polohy lokomotivy a vagónů jako v kreslení (po stopě lokomotivy), jen bez natočení.
export function trainPoints(k) {
  const pts = [{ x: k.x, y: k.y }], h = k.hist || [];
  let cur = { x: k.x, y: k.y }, j = h.length - 1;
  const nW = effWagons(k).length;
  for (let i = 1; i <= nW; i++) {
    let need = (i === 1 ? locoLen(locoOf(k)) : wagonLen) / 2 + wagonLen / 2 + vehGap;
    while (j >= 0) {
      const p = h[j], dd = Math.hypot(p.x - cur.x, p.y - cur.y);
      if (dd >= need) { const t = need / dd; cur = { x: cur.x + (p.x - cur.x) * t, y: cur.y + (p.y - cur.y) * t }; need = 0; break; }
      need -= dd; cur = { x: p.x, y: p.y }; j--;
    }
    pts.push(cur);
  }
  return pts;
}

// ---- bloky: souvislé úseky kolejí mezi semafory ----
let blocks = null;   // číslo bloku pro každé pole (Map "x,y" → číslo); semafor sám v žádném bloku není
export function trafficFrame() { blocks = null; }   // volá se jednou za průchod herní smyčky: koleje se mohly změnit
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
  return state.trucks.find(t => t !== k && t.out && isTrain(t) && trainPoints(t).some(p => { const key = tileKey(p); return key === tile || (blockId !== undefined && bm.get(key) === blockId); }));
}

// Vlak stojí těsně před semaforem (ve středu pole) a za semaforem je obsazený úsek → musí počkat.
export function signalHolds(k) {
  if (!state.signals.length || !k.path || k.path.length < 2) return false;
  if (Math.abs(k.x - Math.round(k.x)) > 1e-6 || Math.abs(k.y - Math.round(k.y)) > 1e-6) return false;   // jen na hranici polí
  const g = k.path[0], n = k.path[1];
  if (!signalAt(g.x, g.y) || (Math.round(k.x) === g.x && Math.round(k.y) === g.y)) return false;
  const key = n.x + ',' + n.y;
  const blocker = occupant(blockMap().get(key), key, k);
  if (!blocker) { k.sigWait = 0; return false; }
  k.sigWait = (k.sigWait || 0) + 1;
  if (k.sigWait > STUCK_STEPS && blocker.sigWait > 0) {   // uváznutí (oba vlaky čekají jeden na druhého, např. protijedoucí na jedné koleji): tenhle vlak couvne do depa
    k.sigWait = 0; k.returning = true; k.service = false; k.path = []; state.hudDirty = true;
    state.pops.push({ x: k.x, y: k.y, t: 0, text: '↩ couvá (uváznutí)', color: '#ffd37a' });
  }
  return true;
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
  if (signalAt(x, y)) return { ok: true, remove: true, cost: 0 };
  if (state.rail[y][x] !== 1 || state.bld[y][x] || state.bridge[y][x] || state.tunnel[y][x] || state.dg[y][x] || state.road[y][x]) return { ok: false, msg: 'Semafor jde jen na obyčejnou kolej (ne na nádraží, depo, most, tunel ani šikmou kolej).' };
  const ax = (isRailPassable(x - 1, y) || isRailPassable(x + 1, y)), ay = (isRailPassable(x, y - 1) || isRailPassable(x, y + 1));
  if (ax === ay) return { ok: false, msg: 'Semafor jde jen na rovnou kolej, ne do zatáčky, odbočky ani na konec koleje.' };
  if (state.money < COST.signal) return { ok: false, msg: 'Na semafor chybí peníze (' + COST.signal + ' Kč).' };
  return { ok: true, cost: COST.signal };
}
export function toggleSignal(t) {
  const p = planSignal(t); if (!p.ok) return p.msg;
  if (p.remove) { state.signals = state.signals.filter(s => !(s.x === t.x && s.y === t.y)); state.redraw = true; blocks = null; return 'Semafor odstraněn.'; }
  state.signals.push({ x: t.x, y: t.y }); blocks = null;
  state.money -= p.cost; book('build', -p.cost); state.pops.push({ x: t.x, y: t.y, t: 0, text: '-' + p.cost + ' Kč', color: '#ff8d8d' });
  state.hudDirty = true; state.redraw = true;
  return '<b>Semafor</b> postaven za ' + p.cost + ' Kč. Vlak za něj nevjede, dokud je úsek za ním obsazený. Klepnutím na něj ho odstraníš.';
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
