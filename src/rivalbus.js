// Autobusy a nákladní auta soupeřů na mapě. Jsou to obyčejná vozidla v state.trucks, jen mají k.co = číslo firmy: jezdí, stojí v koloně a kazí se jako hráčova, tržby jdou firmě (asFirm).
// Firma vede vozy linky v l.cars; c.id = číslo vozidla na mapě. Tady se jednou za den srovná, co má jezdit, s tím, co jezdí. Simulace, nezná obrazovku.
import { state } from './state.js';
import { asFirm } from './owner.js';
import { buyMinibus, buyEv, buyTrain, dispatchTruck, recallTruck, locoSold, isTrain, wagonOf } from './trucks.js';
import { vehicleById } from './eras.js';
import { truckMonthCost } from './economy.js';
import { waitingTotal } from './passengers.js';
import { lineDepot } from './rivalbuild.js';
import { isPassable, isRailPassable, stationAtTile } from './world.js';
import { LOCOS } from './config.js';
import { firmById } from './rivals.js';
import { isLoad, isTrainLine, stopKey, loadStock } from './rivalcargo.js';
import { locoModel, pickTrain } from './rivalrail.js';

const STILL = 12;   // po kolika dnech na místě se zaseklý autobus vrátí do depa, ať nedělá zácpu
const ID0 = 1000000;   // čísla soupeřových vozidel, ať hráči nevznikají díry v číslování
export const busesOf = f => state.trucks.filter(k => k.co === f.id);
export const lineBuses = l => { const ids = new Set(l.cars.map(c => c.id)); return state.trucks.filter(k => k.co && ids.has(k.id)); };
export const lineOfBus = k => { const f = firmById(k.co); return f && f.lines.find(l => l.cars.some(c => c.id === k.id)) || null; };
const lose = k => { state.trucks = state.trucks.filter(t => t !== k); if (state.truckSel === k) state.truckSel = null; };
const loading = k => { const o = (k.type === 'truck' || isTrain(k)) && k.orders[0], s = o && !k.oi && state.stations.find(q => q.id === o.id); return !!s && (isTrain(k) ? stationAtTile(Math.round(k.x), Math.round(k.y)) === s : s.x === k.x && s.y === k.y); };   // auto čeká u podniku na náklad
export const dropLine = l => lineBuses(l).forEach(lose);   // vlak zrušené linky zmizí i s tratí
export const dropBuses = f => busesOf(f).forEach(lose);
const park = k => { k.out = k.returning = k.service = false; k.path = []; k.v = 0; k.load = 0; k.at = null; k.wait = 0; k.still = 0; k.x = k.home.x; k.y = k.home.y; delete k.side; delete k.pass; state.redraw = true; };

function newBus(f, l, c, i) {
  const d = lineDepot(f, l), next = state.nextTruckId, n = state.trucks.length, R = state.rivals; if (!d) return null; const purse = f.money;   // vůz už firma zaplatila, když ho zapsala do l.cars
  if (isTrainLine(l) && !locoSold(LOCOS.find(q => q.id === locoModel(c).legacyId))) { const p = pickTrain(l.cargo, l.D, 5, c.n); if (!p) return null; c.model = p.model; }   // lokomotiva se mezitím přestala prodávat: firma vezme novější
  asFirm(f, () => { state.money = 1e9; if (isTrainLine(l)) buyTrain(d, locoModel(c).legacyId, Array(c.n).fill(wagonOf(l.cargo).id)); else if (isLoad(l)) buyEv(d, l.cargo, vehicleById(c.model)); else buyMinibus(d, vehicleById(c.model)); }); f.money = purse; const k = state.trucks[n]; state.nextTruckId = next; if (!k) return null;
  k.id = c.id = ID0 + (R.busNo = (R.busNo || 0) + 1); k.co = f.id; k.price = c.price; k.built = c.built; k.firstOut = c.firstOut; k.oi = i % 2; k.e0 = k.n0 = k.o0 = 0; return k;
}
// Jednou za den: vozům linek přidá autobusy na mapě, vypraví nejvýš jeden (ať nejedou v houfu), odveze přebytečné a zaseklé.
export function busesDaily(f) {
  const keep = new Set(); let sent = false;
  for (const l of f.lines) {
    const D = lineDepot(f, l), run = l.ready === true && !!D, ids = [l.a, l.b].map(t => (f.stops || {})[stopKey(l, t)]);
    for (let i = 0; i < l.cars.length; i++) {
      const c = l.cars[i]; let k = c.id && state.trucks.find(t => t.id === c.id && t.co === f.id);
      if (c.id && !k) { delete c.id; if (l.cars.length > 1) { l.cars.splice(i--, 1); continue; } if (f.money < c.price) continue; f.money -= c.price; c.built = c.firstOut = state.day; }   // zničený vůz si firma musí koupit znovu
      if (!k && run && !sent) k = newBus(f, l, c, i); if (!k) continue; keep.add(k);
      if (!state.depots.some(d => d.x === k.home.x && d.y === k.home.y)) { if (!D) { lose(k); delete c.id; continue; } k.home = { x: D.x, y: D.y }; if (!k.out) park(k); }
      if (!run) { if (k.out && !k.returning) asFirm(f, () => recallTruck(k)); continue; }
      if (k.orders.length !== 2 || k.orders.some((o, n) => o.id !== ids[n])) { k.orders = ids.map((id, n) => ({ id, full: isLoad(l) && !n })); k.oi = k.oi % 2; k.path = k.path.slice(0, 1); }
      if (!k.out && !sent) { sent = true; asFirm(f, () => dispatchTruck(k)); } else if (k.returning) k.returning = false;
    }
  }
  for (const k of busesOf(f)) {
    if (!keep.has(k)) { if (k.out && !(isTrain(k) ? isRailPassable : isPassable)(Math.round(k.x), Math.round(k.y))) { lose(k); continue; } if (k.out && !k.returning) asFirm(f, () => recallTruck(k)); if (!k.out) { lose(k); continue; } }
    const same = k.out && !(k.broken > 0) && k.sx === k.x && k.sy === k.y; k.sx = k.x; k.sy = k.y; k.still = same && !loading(k) ? (k.still || 0) + 1 : 0; if (k.still > 1 && k.type === 'truck' && k.queue > 0) { const l = lineOfBus(k); if (l) l.jam = (l.jam || 0) + 1; } if (k.still > STILL) park(k);   // jam = kolikrát auta linky stála ve frontě
  }
}
// Skutečný měsíc linky: co autobusy vydělaly (peníze už firma má), kolik odvezly, kolik stály a jak byly plné. road = díl údržby silnic. null = linka ještě autobusy na mapě nemá.
export function lineMonth(f, l, dist, road) {
  const K = lineBuses(l); if (!K.length) return null; let income = 0, pax = 0, cost = road, seats = 0;
  for (const k of K) { income += k.earned - k.e0; pax += (k.carried || 0) - k.n0; cost += truckMonthCost(k); seats += isTrain(k) ? 0 : (k.odo - k.o0) / Math.max(1, dist) * vehicleById(k.model).cap; k.costs = (k.costs || 0) + truckMonthCost(k); k.e0 = k.earned; k.n0 = k.carried || 0; k.o0 = k.odo; k.driven = 0; k.cond = 100; }   // údržba je v ceně provozu
  if (isLoad(l)) return { income, cost: Math.round(cost), profit: Math.round(income - cost), wait: loadStock(l), dist };
  const wait = [l.a, l.b].map(t => { const s = state.stations.find(q => q.id === (f.stops || {})[t]); return s ? (s.pax || {})[t === l.a ? l.b : l.a] || 0 : 0; });
  return { income, pax, cost: Math.round(cost), profit: Math.round(income - cost), fill: seats > 0 ? pax / seats : 0, wait: Math.max(...wait) };
}
