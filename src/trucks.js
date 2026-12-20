// Nákladní auto: nákup, trasa (odkud/kam) a chování. Auto má vlastní stav (poloha, náklad, trasa, úkol).
import { B, SIZE, COST, TRUCK_CAP, TRUCK_SPEED, WOOD_PRICE, NEAR, TRUCK_SELL, TRUCK_KMH, TRUCK_LIFE, bridgeType } from './config.js';
import { state } from './state.js';
import { bfs } from './pathfinding.js';
import { spend } from './buildings.js';
import { rectDist } from './world.js';

export const stationById = id => state.stations.find(s => s.id === id);
export const stationsOf = kind => state.stations.filter(s => s.kind === kind);

// Auta patří do depa, kde byla koupena (home). Auto v depu (out = false) se nekreslí a nejezdí.
export const trucksOf = d => state.trucks.filter(k => k.home && k.home.x === d.x && k.home.y === d.y);
export const depotAt = o => state.depots.find(d => d.x === o.x && d.y === o.y);

// Koupí auto v daném depu. Zůstane stát v depu, dokud ho hráč nepošle na cestu.
export function buyTruck(d) {
  if (!d) return 'Nejdřív postav <b>depo</b> a napoj ho silnicí.';
  if (state.money < COST.truck) return 'Auto stojí ' + COST.truck + ' Kč, nemáš dost peněz.';
  spend(COST.truck, d.x, d.y);
  const k = { id: state.nextTruckId++, x: d.x, y: d.y, path: [], task: 'toLoad', load: 0, wait: 0, from: null, to: null, face: 0,
    out: false, returning: false, home: { x: d.x, y: d.y },
    built: state.day, v: 0, odo: 0, driven: 0, earned: 0, costs: 0 };   // den nákupu, rychlost, ujeto celkem / tento měsíc, výdělek a náklady celkem
  resolveOrders(k); state.trucks.push(k);
  return 'Auto <b>' + k.id + '</b> koupeno a stojí v depu. Nastav mu trasu a pošli ho na cestu zelenou vlaječkou.';
}
// Prodá auto, které stojí v depu (vrátí polovinu ceny).
export function sellTruck(k) {
  if (k.out) return 'Auto je na cestě. Nejdřív ho pošli do depa.';
  state.trucks = state.trucks.filter(t => t !== k);
  state.money += TRUCK_SELL; state.hudDirty = true; state.redraw = true;
  state.pops.push({ x: k.home.x, y: k.home.y, t: 0, text: '+' + TRUCK_SELL + ' Kč' });
  return 'Auto prodáno za ' + TRUCK_SELL + ' Kč.';
}
// Zelená vlaječka: auto vyjede z depa podle své trasy.
export function dispatchTruck(k) {
  resolveOrders(k);
  if (!k.from || !k.to) return 'Nejdřív postav nakládku a vykládku a nastav trasu.';
  k.out = true; k.returning = false; k.path = []; k.wait = 0; k.noRoute = false; state.hudDirty = true; state.redraw = true;
  return 'Auto ' + k.id + ' vyjíždí z depa.';
}
// Červená vlaječka: auto dojede aktuální dlaždici a pak se vrátí do svého depa.
export function recallTruck(k) {
  if (!k.out) return '';
  k.returning = true; k.path = k.path.slice(0, 1); k.wait = 0; k.noRoute = false; state.hudDirty = true;
  return 'Auto ' + k.id + ' se vrací do depa.';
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
  if (!k.out) return '🔴 stojí v depu';
  if (k.returning) return k.noRoute ? '<b>nenašlo cestu do depa</b> – napoj depo silnicí' : '🔴 vrací se do depa';
  if (!state.stations.length) return 'čeká na zastávky';
  if (k.noRoute) return '<b>nenašlo cestu</b> – spoj zastávky silnicí (a mostem přes vodu)';
  return k.task === 'toLoad' ? 'jede pro dřevo' : 'veze dřevo (' + k.load + ' ks)';
}

// Údaje o autě pro panel: stáří v letech, rychlost v km/h, dosloužilé.
export const truckAge = k => Math.floor((state.day - (k.built || 0)) / 360);
export const truckKmh = k => Math.round((k.v || 0) / TRUCK_SPEED * TRUCK_KMH);
export const isOld = k => truckAge(k) >= TRUCK_LIFE;
// Jednou za rok: auto, kterému právě skončila životnost, ohlásí.
export function checkTruckAges() {
  const old = state.trucks.filter(k => truckAge(k) === TRUCK_LIFE);
  if (old.length) state.notice = 'Dosloužilá auta (' + TRUCK_LIFE + ' let): <b>' + old.map(k => 'Auto ' + k.id).join(', ') + '</b>. Brzy se začnou častěji porouchávat, zvaž jejich výměnu.';
}

// Je podnik m (druh budovy code) dost blízko zastávky st?
const isNearOf = (m, code, st) => rectDist(st.x, st.y, st.size || 2, m.x, m.y, SIZE[code]) <= NEAR;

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
  state.money += gain; k.earned = (k.earned || 0) + gain;
  const saw = state.sawmills.find(s => isNearOf(s, B.SAWMILL, st));
  if (saw) { saw.n += k.load; saw.wood += k.load; }
  k.load = 0; k.task = 'toLoad'; state.hudDirty = true;
}

// Jeden krok auta (volá se opakovaně z herní smyčky).
export function stepTruck(k) {
  if (!k.out) return;   // auto stojí v depu
  if (k.path.length) {
    const g = k.path[0], dx = g.x - k.x, dy = g.y - k.y, d = Math.hypot(dx, dy);
    k.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);   // směr jízdy pro kreslení
    const br = state.bridge[Math.round(k.y)][Math.round(k.x)], sp = TRUCK_SPEED * (br ? bridgeType(br).speed : 1);   // na dřevěném mostě pomaleji
    if (d <= sp) { k.x = g.x; k.y = g.y; k.path.shift(); k.odo = (k.odo || 0) + 1; k.driven = (k.driven || 0) + 1; }   // ujeté pole (platí se v provozu)
    else { k.x += dx / d * sp; k.y += dy / d * sp; }
    k.v = sp;
    return;
  }
  k.v = 0;   // auto stojí (nakládá, čeká, nebo nemá cestu)
  if (k.wait > 0) { k.wait--; return; }
  if (k.returning) {   // cesta zpět do depa
    const rx = Math.round(k.x), ry = Math.round(k.y), o = state.org[ry][rx], h = k.home;
    if (o && o.x === h.x && o.y === h.y) { k.out = false; k.returning = false; k.path = []; k.x = h.x; k.y = h.y; k.noRoute = false; state.hudDirty = true; state.redraw = true; return; }
    const p = bfs(rx, ry, (x, y) => { const q = state.org[y][x]; return q && q.x === h.x && q.y === h.y; });
    if (p) { k.path = p; k.noRoute = false; } else { k.wait = 20; k.noRoute = true; }
    return;
  }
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
