// Vozidla: nákladní auto (dřevo) a autobus (cestující). Obě žijí v state.trucks, autobus má type = 'bus'.
// Nákup, trasa (odkud/kam) a chování. Vozidlo má vlastní stav (poloha, náklad, trasa, úkol).
import { B, SIZE, CARGO, INDUSTRY_TYPES, COST, TRUCK_CAP, TRUCK_SPEED, TRAIN_UPHILL_FULL, WAGON_CAP, LOCOS, WAGONS, START_YEAR, RATE, FREIGHT_DIST, SELL_SHARE, nearOf, TRUCK_KMH, TRUCK_LIFE, bridgeType,
  UPHILL_SPEED, LOAD_WAIT_DAYS, BUS_CAP, MAIL_CAP, BUS_DWELL, PAX_MIN_FACTOR, PAX_ONTIME_SPEED, PAX_ONTIME_DAYS, WEAR_PER_DAY, OLD_FACTOR, BREAKDOWN_CHANCE, BREAKDOWN_DAYS, SERVICE_AT, HOLE_DAMAGE } from './config.js';
import { state } from './state.js';
import { bfs } from './pathfinding.js';
import { spend } from './buildings.js';
import { rectDist, groundAt, stW, stH } from './world.js';
import { catchment, townById } from './passengers.js';
import { noteTown } from './growth.js';

export const stationById = id => state.stations.find(s => s.id === id);
export const stationsOf = (kind, rail) => state.stations.filter(s => s.kind === kind && !!s.rail === !!rail);   // rail = nádraží (vlaky), jinak zastávky (auta)
export const isBus = k => k.type === 'bus';
export const isTrain = k => k.type === 'train';   // lokomotiva s vagóny (k.wag = počet vagónů, k.cargo = 'wood' / 'planks' / 'pax')
export const isMail = k => k.cargo === 'mail';   // poštovní auto nebo vlak (jezdí jako autobus mezi osobními zastávkami)
export const isPax = k => isBus(k) || (isTrain(k) && k.cargo === 'pax') || isMail(k);   // jezdí mezi osobními zastávkami (lidé nebo pošta)   // veze cestující (autobus nebo osobní vlak)
export const isPlanks = k => !isPax(k) && k.cargo === 'planks';   // vozidlo na prkna (z pily do města)
const CARGO_NAME = { pax: 'osobní', mail: 'pošta', ...Object.fromEntries(Object.entries(CARGO).map(([id, c]) => [id, c.name])) };
const cargoName = k => CARGO_NAME[k.cargo] || k.cargo;
export const vehName = k => isTrain(k) ? 'Vlak ' + k.id + ' (' + (CARGO_NAME[k.cargo] || k.cargo) + ')' : (isBus(k) ? 'Autobus ' : 'Auto ') + k.id + (!isBus(k) && k.cargo !== 'wood' ? ' (' + cargoName(k) + ')' : '');
// Kolik vagónů se vejde na nádraží vlaku: lokomotiva + vagóny musí stát na nástupišti (nádraží o délce n pojme n − 1 vagónů).
// Stará jednopolová nádraží limit nemají.
export const currentYear = () => START_YEAR + Math.floor(state.day / 360);
export const locoOf = k => LOCOS.find(l => l.id === k.loco) || LOCOS[0];
export const wagonOf = cargo => WAGONS.find(w => w.cargo === cargo) || WAGONS[0];
const platformLimit = st => st && st.rail && st.len > 1 ? st.len - 1 : 99;
export const maxWagons = k => Math.min(locoOf(k).power, platformLimit(stationById(k.from)), platformLimit(stationById(k.to)));
export const capOf = k => isTrain(k) ? Math.min(k.wag || 0, maxWagons(k)) * wagonOf(k.cargo).cap : isBus(k) ? BUS_CAP : isMail(k) ? MAIL_CAP : TRUCK_CAP;
export const sellPrice = k => Math.round((k.price || (isBus(k) ? 250 : 150)) * SELL_SHARE);   // polovina ceny, za kterou se koupilo
// Město osobní zastávky (to, které má v dosahu nejvíc obyvatel), null = v dosahu nejsou domy.
export const townOfStop = st => townById(catchment(st.x, st.y, stW(st), stH(st)).town);   // město, jehož domy jsou u zastávky
export const stationTown = st => st.town !== undefined ? st.town : catchment(st.x, st.y, stW(st), stH(st)).town;
// Vzdálenost dvou zastávek v polích (po osách, jako po silnici bez objížďek).
const stDist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Auta patří do depa, kde byla koupena (home). Auto v depu (out = false) se nekreslí a nejezdí.
export const trucksOf = d => state.trucks.filter(k => k.home && k.home.x === d.x && k.home.y === d.y);
export const depotAt = o => state.depots.find(d => d.x === o.x && d.y === o.y);

// Koupí auto v daném depu. Zůstane stát v depu, dokud ho hráč nepošle na cestu.
export const buyTruck = d => buyVehicle(d, 'truck');
export const buyPlankTruck = d => buyVehicle(d, 'truck', 'planks');
export const buyCoalTruck = d => buyVehicle(d, 'truck', 'coal');
export const buyMailTruck = d => buyVehicle(d, 'truck', 'mail');
export const buyBus = d => buyVehicle(d, 'bus');
// Koupí vlak v železničním depu: lokomotiva typu locoId a n vagónů druhu wagonId (jeden druh nákladu na vlak).
export function buyTrain(d, locoId, wagonId, n) {
  if (!d || !d.rail) return 'Vlak koupíš v <b>železničním depu</b> (postav ho a napoj kolejí).';
  const loco = LOCOS.find(l => l.id === locoId), wag = WAGONS.find(w => w.id === wagonId);
  if (!loco || !wag) return 'Vyber lokomotivu a druh vagónu.';
  if (currentYear() < loco.year) return 'Lokomotiva ' + loco.name + ' se prodává až od roku ' + loco.year + '.';
  if (n < 1) return 'Vlak potřebuje aspoň 1 vagón.';
  if (n > loco.power) return 'Lokomotiva ' + loco.name + ' utáhne nejvýš ' + loco.power + ' vagónů.';
  const wp = Array(n).fill(wag.cost), price = loco.cost + wp.reduce((a, b) => a + b, 0);
  if (state.money < price) return 'Vlak stojí ' + price + ' Kč, nemáš dost peněz.';
  spend(price, d.x, d.y);
  const k = { id: state.nextTruckId++, type: 'train', loco: loco.id, cargo: wag.cargo, wag: n, wp, x: d.x, y: d.y, path: [], task: 'toLoad', load: 0, wait: 0, from: null, to: null, face: 0,
    out: false, returning: false, home: { x: d.x, y: d.y }, built: state.day, price, v: 0, odo: 0, driven: 0, earned: 0, costs: 0, cond: 100, broken: 0, breaks: 0, service: false };
  resolveOrders(k); state.trucks.push(k); state.hudDirty = true;
  return 'Vlak <b>' + vehName(k) + '</b> (' + loco.name + ', ' + n + ' vagónů) koupen za ' + price + ' Kč. Nastav mu trasu a pošli ho na cestu.';
}
export const wagonPrice = k => wagonOf(k.cargo).cost;
// Přidat vagón = koupit a připojit (jen když vlak stojí v depu).
export function addWagon(k) {
  if (k.out) return 'Vagóny se připojují jen v depu. Pošli vlak do depa.';
  if ((k.wag || 0) >= locoOf(k).power) return 'Lokomotiva ' + locoOf(k).name + ' utáhne nejvýš ' + locoOf(k).power + ' vagónů.';
  if ((k.wag || 0) >= maxWagons(k)) return 'Nástupiště na trase vlaku je krátké: vejde se jen <b>' + maxWagons(k) + '</b> vagónů. Prodluž (postav delší) nádraží.';
  const price = wagonPrice(k);
  if (state.money < price) return 'Vagón stojí ' + price + ' Kč, nemáš dost peněz.';
  spend(price, k.home.x, k.home.y);
  k.wag = (k.wag || 0) + 1; (k.wp = k.wp || []).push(price); k.price = (k.price || 0) + price; state.hudDirty = true; state.redraw = true;
  return 'Vagón připojen (' + k.wag + '/' + locoOf(k).power + '), kapacita ' + capOf(k) + '.';
}
// Odebrat vagón = prodat poslední za polovinu zaplacené ceny.
export function removeWagon(k) {
  if (k.out) return 'Vagóny se odpojují jen v depu.';
  if (!k.wag) return 'Vlak nemá žádný vagón.';
  const paid = (k.wp || []).pop() || wagonPrice(k), back = Math.round(paid * SELL_SHARE);
  k.wag--; k.price = Math.max(0, (k.price || 0) - paid); k.load = 0; state.money += back; state.hudDirty = true; state.redraw = true;
  state.pops.push({ x: k.home.x, y: k.home.y, t: 0, text: '+' + back + ' Kč' });
  return 'Vagón prodán za ' + back + ' Kč (zbývá ' + k.wag + ').';
}
function buyVehicle(d, type, cargo = 'wood') {
  const bus = type === 'bus', price = bus ? COST.bus : COST.truck;
  if (!d) return 'Nejdřív postav <b>depo</b> a napoj ho silnicí.';
  if (state.money < price) return (bus ? 'Autobus' : 'Auto') + ' stojí ' + price + ' Kč, nemáš dost peněz.';
  spend(price, d.x, d.y);
  const k = { id: state.nextTruckId++, type, cargo: type === 'bus' ? null : cargo, x: d.x, y: d.y, path: [], task: 'toLoad', load: 0, wait: 0, from: null, to: null, face: 0,
    out: false, returning: false, home: { x: d.x, y: d.y },
    built: state.day, price, v: 0, odo: 0, driven: 0, earned: 0, costs: 0,   // den nákupu, rychlost, ujeto celkem / tento měsíc, výdělek a náklady celkem
    cond: 100, broken: 0, breaks: 0, service: false };                 // stav (%), kroků do konce poruchy, počet poruch, jede do servisu
  resolveOrders(k); state.trucks.push(k);
  return (bus ? 'Autobus <b>' + k.id + '</b> koupen' : 'Auto <b>' + k.id + (k.cargo !== 'wood' && !bus ? ' (' + cargoName(k) + ')' : '') + '</b> koupeno') + ' a stojí v depu. Nastav mu trasu a pošli ho na cestu zelenou vlaječkou.';
}
// Prodá auto, které stojí v depu (vrátí polovinu ceny).
export function sellTruck(k) {
  if (k.out) return vehName(k) + ' je na cestě. Nejdřív ho pošli do depa.';
  const p = sellPrice(k);
  state.trucks = state.trucks.filter(t => t !== k);
  state.money += p; state.hudDirty = true; state.redraw = true;
  state.pops.push({ x: k.home.x, y: k.home.y, t: 0, text: '+' + p + ' Kč' });
  return vehName(k) + ' prodán' + (isBus(k) || isTrain(k) ? '' : 'o') + ' za ' + p + ' Kč.';
}
// Zelená vlaječka: auto vyjede z depa podle své trasy.
export function dispatchTruck(k) {
  resolveOrders(k);
  if (!k.from || !k.to) return isTrain(k) ? 'Nejdřív postav nádraží (dvě osobní, nebo nakládku a vykládku) a nastav trasu.' : isBus(k) ? 'Nejdřív postav dvě osobní zastávky (v různých městech) a nastav trasu.' : isPlanks(k) ? 'Nejdřív postav zastávku u pily a zastávku u města a nastav trasu.' : 'Nejdřív postav nakládku a vykládku a nastav trasu.';
  if (isTrain(k) && !k.wag) return 'Vlak nemá žádný vagón. Nejdřív ho v depu přidej.';
  if (isPax(k) && k.from === k.to) return (isTrain(k) ? 'Vlak' : 'Autobus') + ' potřebuje dvě různé zastávky – změň Odkud nebo Kam.';
  k.out = true; k.returning = false; k.path = []; k.wait = 0; k.noRoute = false; k.at = null; state.hudDirty = true; state.redraw = true;
  return vehName(k) + ' vyjíždí z depa.';
}
// Červená vlaječka: auto dojede aktuální dlaždici a pak se vrátí do svého depa.
export function recallTruck(k) {
  if (!k.out) return '';
  k.returning = true; k.service = false; k.path = k.path.slice(0, 1); k.wait = 0; k.noRoute = false; state.hudDirty = true;
  return vehName(k) + ' se vrací do depa.';
}
// Pošle auto do servisu v jeho depu; po opravě pokračuje v trase.
export function sendToService(k) {
  if (!k.out || k.returning) return '';
  k.service = true; k.path = k.path.slice(0, 1); k.wait = 0; k.noRoute = false; state.hudDirty = true;
  return vehName(k) + ' jede do servisu (' + COST.service + ' Kč).';
}
// Servis v depu: oprava na 100 %.
function repairTruck(k) {
  if ((k.cond ?? 100) >= 100) return;
  spend(COST.service, k.home.x, k.home.y); k.costs = (k.costs || 0) + COST.service; k.cond = 100; state.hudDirty = true;
}
const pop = (k, text, color) => state.pops.push({ x: k.x, y: k.y, t: 0, text, color });
// Jednou za den: opotřebení a náhodné poruchy jedoucích aut. Dosloužilé auto se opotřebí i porouchá OLD_FACTOR× víc.
export function dailyTrucks() {
  state.trucks.forEach(k => {
    if (!k.out) return;
    const f = isOld(k) ? OLD_FACTOR : 1;
    k.cond = Math.max(0, (k.cond ?? 100) - WEAR_PER_DAY * f);
    const bad = 1 - k.cond / 100;
    if (!k.broken && k.v > 0 && Math.random() < BREAKDOWN_CHANCE * bad * bad * f) {
      k.broken = BREAKDOWN_DAYS * 20; k.breaks = (k.breaks || 0) + 1;   // 20 kroků auta = 1 den při ×1
      pop(k, '🔧 porucha!', '#ffb35c'); state.hudDirty = true;
    }
  });
}

// Pokud auto nemá (nebo ztratilo) zastávku, dostane první vhodnou.
// Autobus jezdí mezi osobními zastávkami: dostane první dvě různé (pokud jsou).
// Auto na prkna: odkud = zastávka u pily, kam = zastávka u domů města.
// Je zastávka st u podniku daného druhu ('town' = u domů města)?
const nearType = (st, type) => type === 'town' ? !!townOfStop(st)
  : state.inds[type].some(m => isNearOf(m, INDUSTRY_TYPES[type].code, st));
const orderList = (k, field) => { const rail = isTrain(k);
  if (isPax(k)) return stationsOf('pax', rail);
  const c = CARGO[k.cargo], type = field === 'from' ? c.from : c.to;
  return [...stationsOf('load', rail), ...stationsOf('unload', rail)].filter(st => nearType(st, type)); };
export function resolveOrders(k) {
  if (!stationById(k.from)) { const s = orderList(k, 'from')[0]; k.from = s ? s.id : null; }
  if (!stationById(k.to)) { const l = orderList(k, 'to'), s = l.find(t => t.id !== k.from) || l[0]; k.to = s ? s.id : null; }
}
// Přepne trasu auta na další/předchozí zastávku (field = 'from' nebo 'to', dir = 1 nebo -1).
export function cycleOrder(k, field, dir) {
  const list = orderList(k, field);
  if (!list.length) return;
  const i = list.findIndex(s => s.id === k[field]);
  k[field] = list[(i + dir + list.length) % list.length].id;
  k.path = [];
}
export function truckStatus(k) {
  if (!k.out) return '🔴 stojí v depu';
  if (k.broken > 0) return '🔧 <b class="neg">porucha</b>, stojí ještě ' + Math.ceil(k.broken / 20) + ' d.';
  if (k.service) return k.noRoute ? '<b>nenašlo cestu do servisu</b> – napoj depo ' + (isTrain(k) ? 'kolejí' : 'silnicí') : '🔧 jede do servisu';
  if (k.returning) return k.noRoute ? '<b>nenašlo cestu do depa</b> – napoj depo ' + (isTrain(k) ? 'kolejí' : 'silnicí') : '🔴 vrací se do depa';
  if (!state.stations.length) return 'čeká na zastávky';
  if (k.noRoute) return isTrain(k) ? '<b>nenašel cestu</b> – spoj nádraží kolejemi' : '<b>nenašlo cestu</b> – spoj zastávky silnicí (a mostem přes vodu)';
  if (isPax(k)) return busStatus(k);
  if (isTrain(k) && !k.wag) return 'lokomotiva bez vagónů';
  const nm = cargoName(k);
  if (k.cargo === 'planks') { const dst = stationById(k.to), town = dst && townOfStop(dst); return k.task === 'toLoad' ? (k.load > 0 ? 'nakládá prkna (' + k.load + '/' + capOf(k) + ')' : 'jede pro prkna') : 'veze prkna (' + k.load + ' ks)' + (town ? ' do města ' + town.name : ''); }
  return k.task === 'toLoad' ? (k.load > 0 ? 'nakládá ' + nm + ' (' + k.load + '/' + capOf(k) + ')' : 'jede pro ' + nm) : 'veze ' + nm + ' (' + k.load + ' ks)';
}

// Varování k trase autobusu (null = trasa je v pořádku).
export function busRouteProblem(k) {
  const a = stationById(k.from), b = stationById(k.to);
  if (!a || !b) return 'Postav dvě osobní zastávky, každou v jiném městě.';
  if (a === b) return 'Odkud i Kam je stejná zastávka.';
  const ta = stationTown(a), tb = stationTown(b);
  if (ta === null || tb === null) return 'Zastávka ' + (ta === null ? a.id : b.id) + ' nemá v dosahu žádné domy.';
  if (ta === tb) return 'Obě zastávky jsou ve stejném městě – lidé chtějí jen do jiných měst.';
  return null;
}
function busStatus(k) {
  const st = stationById(k.task === 'toLoad' ? k.from : k.to);
  if (k.at && k.path.length === 0) return 'na zastávce ' + k.at + ': ' + (isMail(k) ? 'nakládá se pošta (' : 'nastupují lidé (') + '' + k.load + '/' + capOf(k) + ')';
  const t = townById(k.dest);
  return k.load ? 'veze ' + k.load + ' ' + (isMail(k) ? 'ks pošty' : people(k.load)) + (t ? ' do města ' + t.name : '') : 'jede prázdný na zastávku ' + (st ? st.id : '?');
}
const people = n => n === 1 ? 'cestujícího' : 'cestujících';

// Údaje o autě pro panel: stáří v letech, rychlost v km/h, dosloužilé.
export const truckAge = k => Math.floor((state.day - (k.built || 0)) / 360);
export const truckKmh = k => Math.round((k.v || 0) / TRUCK_SPEED * TRUCK_KMH);
export const isOld = k => truckAge(k) >= TRUCK_LIFE;
// Jednou za rok: auto, kterému právě skončila životnost, ohlásí.
export function checkTruckAges() {
  const old = state.trucks.filter(k => truckAge(k) === TRUCK_LIFE);
  if (old.length) state.notice = 'Dosloužilá vozidla (' + TRUCK_LIFE + ' let): <b>' + old.map(vehName).join(', ') + '</b>. Brzy se začnou častěji porouchávat, zvaž jejich výměnu.';
}

// Je podnik m (druh budovy code) dost blízko zastávky st?
const isNearOf = (m, code, st) => rectDist(st.x, st.y, stW(st), m.x, m.y, SIZE[code], stH(st)) <= nearOf(m);

// Nabere dřevo z lesní těžby u zastávky (z té s největší zásobou).
function loadAt(k, st) {
  const want = capOf(k) - k.load;
  if (k.cargo === 'planks') {   // prkna z pily u zastávky
    const saw = state.inds.sawmill.filter(m => isNearOf(m, B.SAWMILL, st)).sort((a, b) => b.planks - a.planks)[0];
    if (saw && saw.planks > 0) { const n = Math.min(want, saw.planks); saw.planks -= n; k.load += n; state.hudDirty = true; }
  } else if (k.cargo === 'coal') {   // uhlí z dolu u zastávky (z toho s největší zásobou)
    const mine = state.inds.coal.filter(m => isNearOf(m, B.COAL, st)).sort((a, b) => b.coal - a.coal)[0];
    if (mine && mine.coal > 0) { const n = Math.min(want, mine.coal); mine.coal -= n; k.load += n; state.hudDirty = true; }
  } else {
    let best = null, most = 0;
    state.inds.lumber.forEach(m => { if (isNearOf(m, B.LUMBER, st) && state.bw[m.y][m.x] > most) { most = state.bw[m.y][m.x]; best = m; } });
    if (best) { const n = Math.min(want, most); state.bw[best.y][best.x] -= n; k.load += n; state.hudDirty = true; }
  }
}
// Koeficient výdělku podle vzdálenosti mezi nakládací a vykládací zastávkou (viz FREIGHT_DIST).
const freightFactor = (k, st) => { const a = stationById(k.from); return FREIGHT_DIST(a ? stDist(a, st) : 30); };
// Vyloží dřevo v pile, připíše peníze a ukáže zelenou částku.
function unload(k, st) {
  const town = k.cargo === 'planks' ? townOfStop(st) : null;
  const price = RATE[k.cargo === 'planks' ? 'plank' : k.cargo], gain = k.cargo === 'planks' && !town ? 0 : Math.round(k.load * price * freightFactor(k, st));
  if (town) noteTown(town.id, 'planks', k.load);   // město (jeho růst) dostane prkna
  if (k.cargo === 'wood') { const saw = state.inds.sawmill.find(m => isNearOf(m, B.SAWMILL, st)); if (saw) { saw.n += k.load; saw.wood += k.load; } }
  if (k.cargo === 'coal') { const pl = state.inds.power.find(m => isNearOf(m, B.POWER, st)); if (pl) { pl.coal += k.load; pl.n += k.load; } }
  if (gain) state.pops.push({ x: k.x, y: k.y, t: 0, text: '+' + gain + ' Kč' });
  state.money += gain; k.earned = (k.earned || 0) + gain; k.load = 0; k.task = 'toLoad'; state.hudDirty = true;
}

// Autobus na zastávce st (druhý konec trasy je other). Při příjezdu vystoupí cestující, kteří jedou sem,
// a zaplatí jízdné. Pak nastoupí lidé, kteří chtějí do města druhé zastávky. Nedoplněný autobus chvíli počká.
function busAtStop(k, st, other) {
  if (k.at !== st.id) {   // právě přijel
    k.at = st.id; k.dwell = BUS_DWELL;
    if (k.load > 0) {
      if (k.dest === stationTown(st)) {
        const dist = stDist(st, k.board || st), days = (k.trip || 0) / 20, ontime = PAX_ONTIME_DAYS + dist / PAX_ONTIME_SPEED;
        const f = Math.max(PAX_MIN_FACTOR, Math.min(1, ontime / Math.max(days, 0.01)));
        const mail = isMail(k), gain = Math.round(k.load * (mail ? RATE.mailBase + RATE.mailTile * dist : RATE.paxBase + RATE.paxTile * dist) * f);
        if (gain) pop(k, '+' + gain + ' Kč', f < 1 ? '#f0d35a' : undefined);
        state.money += gain; k.earned = (k.earned || 0) + gain;
        k.lastTrip = { n: k.load, gain, days: Math.round(days * 10) / 10, pct: Math.round(f * 100) };
        k.carried = (k.carried || 0) + k.load; noteTown(stationTown(st), isMail(k) ? 'mail' : 'pax', k.load);   // město dostalo návštěvníky (obsluha → růst)
      }
      k.load = 0; state.hudDirty = true;   // kdo nejel sem (změněná trasa), vystoupí bez placení
    }
  }
  const dest = stationTown(other), pool = isMail(k) ? 'mail' : 'pax';
  if (dest !== null && dest !== stationTown(st) && st[pool] && st[pool][dest] && k.load < capOf(k)) {
    if (!k.load) { k.trip = 0; k.board = { x: st.x, y: st.y }; k.dest = dest; }
    const n = Math.min(capOf(k) - k.load, st[pool][dest]);
    st[pool][dest] -= n; if (!st[pool][dest]) delete st[pool][dest];
    k.load += n; noteTown(stationTown(st), pool, n); state.hudDirty = true;   // město poslalo cestující (obsluha → růst)
  }
  if (k.load < capOf(k) && (st.id === k.from ? k.waitFrom : k.waitTo)) { k.wait = 20; return; }   // čeká na plný vůz, dokud se nenaplní
  if (k.load < capOf(k) && k.dwell > 0) { k.dwell -= 20; k.wait = 20; return; }   // počká den, jestli nepřijdou další
  k.at = null; k.task = k.task === 'toLoad' ? 'toUnload' : 'toLoad';
}

// Stopa lokomotivy (poslední polohy): vagóny jedou po ní. Neukládá se (není vyčíslitelná při načtení hry, vagóny se při jízdě srovnají).
export function trail(k) {
  if (!k.hist) Object.defineProperty(k, 'hist', { value: [], writable: true, enumerable: false });
  const h = k.hist, l = h[h.length - 1];
  if (!l || Math.hypot(l.x - k.x, l.y - k.y) > 0.05) { h.push({ x: k.x, y: k.y }); if (h.length > 160) h.shift(); }
}
// Jeden krok auta (volá se opakovaně z herní smyčky).
export function stepTruck(k) {
  if (!k.out) return;   // auto stojí v depu
  if (k.load > 0 && isPax(k)) k.trip = (k.trip || 0) + 1;   // jak dlouho už cestující jedou (20 kroků = 1 den)
  if (k.broken > 0) { k.broken--; k.v = 0; return; }   // porucha: auto stojí
  if (k.path.length) {
    const g = k.path[0], dx = g.x - k.x, dy = g.y - k.y, d = Math.hypot(dx, dy);
    k.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);   // směr jízdy pro kreslení
    const br = state.bridge[Math.round(k.y)][Math.round(k.x)], up = !state.tunnel[Math.round(k.y)][Math.round(k.x)] && !br && groundAt(g.x + 0.5, g.y + 0.5) > groundAt(k.x + 0.5, k.y + 0.5) + 0.01;   // v tunelu se do kopce nezpomaluje
    const upF = isTrain(k) ? Math.max(0.25, UPHILL_SPEED - TRAIN_UPHILL_FULL * (k.wag || 0) / locoOf(k).power) : UPHILL_SPEED;   // vlak do kopce zpomalí tím víc, čím víc vagónů táhne
    const sp = (isTrain(k) ? locoOf(k).speed : TRUCK_SPEED) * (br ? bridgeType(br).speed : 1) * (up ? upF : 1);   // na dřevěném mostě a do kopce pomaleji
    if (d <= sp) {
      k.x = g.x; k.y = g.y; k.path.shift(); k.odo = (k.odo || 0) + 1; k.driven = (k.driven || 0) + 1;   // ujeté pole (platí se v provozu)
      if (isTrain(k)) trail(k);
      if (!isTrain(k) && state.hole[g.y][g.x]) { k.cond = Math.max(0, (k.cond ?? 100) - HOLE_DAMAGE); pop(k, '−' + HOLE_DAMAGE + ' % výmol', '#ffb35c'); }
    }
    else { k.x += dx / d * sp; k.y += dy / d * sp; if (isTrain(k)) trail(k); }
    k.v = sp;
    return;
  }
  k.v = 0;   // auto stojí (nakládá, čeká, nebo nemá cestu)
  if (k.wait > 0) { k.wait--; return; }
  if (!k.returning && !k.service && (k.cond ?? 100) < SERVICE_AT && !(k.skipService > state.day)) k.service = true;   // opotřebené auto samo zajede do servisu
  if (k.returning || k.service) {   // cesta zpět do depa (na parkování nebo do servisu)
    const rx = Math.round(k.x), ry = Math.round(k.y), o = state.org[ry][rx], h = k.home;
    if (o && o.x === h.x && o.y === h.y) {
      repairTruck(k); k.noRoute = false;
      if (k.service) { k.service = false; k.wait = 20; return; }   // po servisu pokračuje v trase
      if (isPax(k)) { k.load = 0; k.at = null; }   // v depu cestující vystoupí (bez placení)
      k.out = false; k.returning = false; k.path = []; k.x = h.x; k.y = h.y; state.hudDirty = true; state.redraw = true; return;
    }
    const p = bfs(rx, ry, (x, y) => { const q = state.org[y][x]; return q && q.x === h.x && q.y === h.y; }, isTrain(k));
    if (p) { k.path = p; k.noRoute = false; }
    else if (k.service && !k.returning) { k.service = false; k.skipService = state.day + 30; }   // do servisu nevede cesta: zkusí to za měsíc, zatím jezdí dál
    else { k.wait = 20; k.noRoute = true; }
    return;
  }
  resolveOrders(k);
  const st = stationById(k.task === 'toLoad' ? k.from : k.to);
  if (!st) { k.wait = 20; k.noRoute = false; return; }
  const rx = Math.round(k.x), ry = Math.round(k.y), o = state.org[ry][rx];
  if (o && o.x === st.x && o.y === st.y) {   // auto je v cílové zastávce
    k.noRoute = false;
    if (isPax(k)) busAtStop(k, st, stationById(k.task === 'toLoad' ? k.to : k.from) || st);
    else if (k.task === 'toLoad') {   // nakládka: doplňuje se, dokud není plno; po LOAD_WAIT_DAYS dnech odjede aspoň s tím, co má
      loadAt(k, st);
      if (k.load >= capOf(k) || (!k.waitFrom && k.load > 0 && (k.ldw || 0) >= LOAD_WAIT_DAYS)) { k.task = 'toUnload'; k.ldw = 0; state.hudDirty = true; }   // waitFrom: čeká, dokud není plno
      else { if (k.load > 0) k.ldw = (k.ldw || 0) + 1; k.wait = 20; }
    }
    else unload(k, st);
    return;
  }
  const p = bfs(rx, ry, (x, y) => { const q = state.org[y][x]; return q && q.x === st.x && q.y === st.y; }, isTrain(k));
  if (p && isTrain(k) && st.len > 1) {   // vlak dojede až na opačný konec nástupiště, aby se celý vešel
    const e = p.length ? p[p.length - 1] : { x: rx, y: ry }, dx = st.axis === 'y' ? 0 : 1, dy = st.axis === 'y' ? 1 : 0, first = e.x === st.x && e.y === st.y;
    for (let i = 1; i < st.len; i++) { const j = first ? i : st.len - 1 - i; p.push({ x: st.x + dx * j, y: st.y + dy * j }); }
  }
  if (p) { k.path = p; k.noRoute = false; } else { k.wait = 20; k.noRoute = true; }   // noRoute: do zastávky nevede souvislá cesta
}
