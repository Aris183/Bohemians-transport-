// Nákladní auto: nákup, trasa (odkud/kam) a chování. Auto má vlastní stav (poloha, náklad, trasa, úkol).
import { B, SIZE, COST, TRUCK_CAP, TRUCK_SPEED, WOOD_PRICE, NEAR } from './config.js';
import { state } from './state.js';
import { bfs } from './pathfinding.js';
import { spend } from './buildings.js';
import { rectDist } from './world.js';

export const stationById = id => state.stations.find(s => s.id === id);
export const stationsOf = kind => state.stations.filter(s => s.kind === kind);

export function buyTruck() {
  if (!state.depots.length) return 'Nejdřív postav <b>depo</b> a napoj ho silnicí.';
  if (state.money < COST.truck) return 'Auto stojí ' + COST.truck + ' Kč, nemáš dost peněz.';
  const d = state.depots[0];
  spend(COST.truck, d.x, d.y);
  state.trucks.push({ id: state.nextTruckId++, x: d.x, y: d.y, path: [], task: 'toLoad', load: 0, wait: 0, from: null, to: null, face: 0 });
  return 'Auto koupeno. Klepni na něj a nastav, odkud a kam má jezdit.';
}

// Pokud auto nemá (nebo ztratilo) zastávku, dostane první vhodnou.
export function resolveOrders(k) {
  if (!stationById(k.from)) { const s = stationsOf('load')[0]; k.from = s ? s.id : null; }
  if (!stationById(k.to)) { const s = stationsOf('unload')[0]; k.to = s ? s.id : null; }
}
// Přepne trasu auta na další/předchozí zastávku (field = 'from' nebo 'to', dir = 1 nebo -1).
export function cycleOrder(k, field, dir) {
  const list = stationsOf(field === 'from' ? 'load' : 'unload');
  if (!list.length) return;
  const i = list.findIndex(s => s.id === k[field]);
  k[field] = list[(i + dir + list.length) % list.length].id;
  k.path = [];
}
export function truckStatus(k) {
  if (!state.stations.length) return 'čeká na zastávky';
  if (k.noRoute) return '<b>nenašlo cestu</b> – spoj zastávky silnicí (a mostem přes vodu)';
  return k.task === 'toLoad' ? 'jede pro dřevo' : 'veze dřevo (' + k.load + ' ks)';
}

// Je podnik m (druh budovy code) dost blízko zastávky st?
const isNearOf = (m, code, st) => rectDist(st.x, st.y, 2, m.x, m.y, SIZE[code]) <= NEAR;

// Nabere dřevo z lesní těžby u zastávky (z té s největší zásobou).
function loadAt(k, st) {
  let best = null, most = 0;
  state.lumbers.forEach(m => { if (isNearOf(m, B.LUMBER, st) && state.bw[m.y][m.x] > most) { most = state.bw[m.y][m.x]; best = m; } });
  if (best) {
    const n = Math.min(TRUCK_CAP, most);
    state.bw[best.y][best.x] -= n; k.load = n; k.task = 'toUnload'; state.hudDirty = true;
  }
}
// Vyloží dřevo v pile, připíše peníze a ukáže zelenou částku.
function unload(k, st) {
  const gain = k.load * WOOD_PRICE;
  if (gain) state.pops.push({ x: k.x, y: k.y, t: 0, text: '+' + gain + ' Kč' });
  state.money += gain;
  const saw = state.sawmills.find(s => isNearOf(s, B.SAWMILL, st));
  if (saw) { saw.n += k.load; saw.wood += k.load; }
  k.load = 0; k.task = 'toLoad'; state.hudDirty = true;
}

// Jeden krok auta (volá se opakovaně z herní smyčky).
export function stepTruck(k) {
  if (k.path.length) {
    const g = k.path[0], dx = g.x - k.x, dy = g.y - k.y, d = Math.hypot(dx, dy);
    k.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);   // směr jízdy pro kreslení
    if (d <= TRUCK_SPEED) { k.x = g.x; k.y = g.y; k.path.shift(); }
    else { k.x += dx / d * TRUCK_SPEED; k.y += dy / d * TRUCK_SPEED; }
    return;
  }
  if (k.wait > 0) { k.wait--; return; }
  resolveOrders(k);
  const st = stationById(k.task === 'toLoad' ? k.from : k.to);
  if (!st) { k.wait = 20; k.noRoute = false; return; }
  const rx = Math.round(k.x), ry = Math.round(k.y), o = state.org[ry][rx];
  if (o && o.x === st.x && o.y === st.y) {   // auto je v cílové zastávce
    k.noRoute = false;
    if (k.task === 'toLoad') { loadAt(k, st); if (k.task === 'toLoad') k.wait = 20; }
    else unload(k, st);
    return;
  }
  const p = bfs(rx, ry, (x, y) => { const q = state.org[y][x]; return q && q.x === st.x && q.y === st.y; });
  if (p) { k.path = p; k.noRoute = false; } else { k.wait = 20; k.noRoute = true; }   // noRoute: do zastávky nevede souvislá cesta
}
