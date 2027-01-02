// Vozidla: nákladní auto (dřevo) a autobus (cestující). Obě žijí v state.trucks, autobus má type = 'bus'.
// Nákup, trasa (odkud/kam) a chování. Vozidlo má vlastní stav (poloha, náklad, trasa, úkol).
import { worksAt, worksGet } from './staveniste.js';
import { NO_SALE, fuelForce, gasDepot, gasGet, gasLeft, saleStop } from './valka.js';
import { lockBusy } from './locks.js';
import { apart, dive, under, wayOut } from './deep.js';
import { gapText, routeGap } from './routegap.js';
import { reachOrder } from './firstroute.js';
import { subRide } from './subsidy.js';
import { czk } from './currency.js';
import { swapNow } from './swap.js';
import { startPass, steerPass, turnPass, turnHolds, parked, ROOM } from './overtake.js';
import { BEER, B, AIR, AIR_YEAR, EV, DAY_TICKS, SIZE, CARGO, INDUSTRY_TYPES, COST, TRUCK_CAP, TRUCK_SPEED, TRAIN_UPHILL_FULL, WAGON_CAP, LOCOS, WAGONS, wagonsFit, START_YEAR, RATE, FREIGHT_DIST, SHIP, SELL_FLOOR, nearOf, TRUCK_KMH, TRUCK_LIFE, bridgeType,
  HELI, UPHILL_SPEED, LOAD_WAIT_DAYS, BUS_CAP, MAIL_CAP, BUS_DWELL, PAX_MIN_FACTOR, PAX_ONTIME_SPEED, PAX_ONTIME_DAYS, OLD_FACTOR, BREAKDOWN_DAYS, SERVICE_AT, ORDER_SERVICE, HOLE_DAMAGE, TOWER_STOCK_MAX, SMELTER_STOCK_MAX } from './config.js';
import { fuelCap } from './nuclear.js';
import { priceOf, isStationBld } from './config.js';
import { yearOf, vehicleById, newestIn, inSellout, SELLOUT } from './eras.js';
import { wearRule, roadPass } from './upkeep.js';
import { airStep, departTo, mustHurry, canLand, planeFor, planeNote, toHangar } from './airtraffic.js';
import { airFare, noteFlight } from './airecon.js';
import { heliNote, heliProblem, stepHeli } from './heli.js';
import { flyNote, flyStep } from './fly.js';
import { state, notify } from './state.js';
import { bfs } from './pathfinding.js';
import { airGeom } from './air.js';
import { gateHolds } from './crossing.js';
import { driveSpeed } from './motion.js';
import { liftHolds, nearBridge } from './lift.js';
import { rememberStop, inherit } from './stopheir.js';
import { notePickup } from './stoprating.js';
import { orderAhead, portAhead, seaRoute, passBuoys, isBuoy, orderBuoy } from './bojky.js';
import { NO_YARD, foulShip, homeWord, shipHome, yardFor } from './lodenice.js';
import { isShip, sail, settleShip, moorShip, launchShip, waterPath, dockOf, portLinks, shipProblem, anchorSpot } from './ships.js';
import { isEv, evModel, drain, evForce, wantsCharge, plugIn, parkText, driveNote, depotPower, depotFix } from './ebus.js';
import { roadGrip } from './weather.js';
import { dropJob } from './jobs.js';
import { freeAhead } from './freeahead.js';
import { driveStep, offRoad, newGoal, backLost, parkedOut } from './drive.js';
import { spend } from './buildings.js';
import { book } from './finance.js';
import { rectDist, inMap, groundAt, stW, stH, isWired, boxOf, stationAtTile, roomFactor } from './world.js';
import { pickStand, fullTiles, inYard, busyAt, besideFree, PER_TILE } from './stands.js';
import { stopTiles } from './world.js';
import { onward, uTurnWaits } from './turnaround.js';
import { townReach, townById } from './passengers.js';
import { castleArrived, castleWalk } from './castles.js';
import { tally } from './tally.js';
import { cityArrive, cityBoard, cityBus, cityLoad, cityProblem } from './mhd.js';
import { isStopWord } from './stopname.js';
import { noteTown } from './growth.js';
import { turnTrain, setTrail, nextCentre } from './trainturn.js';
import { signalHolds, depotBlocked, trainPoints, holdText, oneWayGate, oneWayRoute } from './traffic.js';
import { powerFactor, unpowered, powerNote, waitText } from './power.js';
import { myTrucks } from './owner.js';
import { firmById } from './rivals.js';
import { noTrip, tripDaily, tripEdited } from './notrip.js';

// Hledá se tisíckrát za krok: pamatuje si, na kterém místě seznamu zastávka byla naposledy, a když tam už není, projde seznam znovu.
const placeAt = new Map();
export function stationById(id) { const l = state.stations, s = l[placeAt.get(id)]; if (s && s.id === id) return s; const i = l.findIndex(q => q.id === id); if (i < 0) return undefined; placeAt.set(id, i); return l[i]; }
export const stationsOf = (kind, rail) => state.stations.filter(s => !s.co && s.kind === kind && !!s.rail === !!rail);   // rail = nádraží (vlaky), jinak zastávky (auta)
// Elektrická lokomotiva jezdí jen po kolejích s trolejí (world.js isWired).
export const isElectric = k => isTrain(k) && locoOf(k).kind === 'electric';
// Maglev jezdí jen z depa na žlabu a ostatní lokomotivy jen z depa na kolejích; maglev veze jen lidi a poštu.
export const locoFits = (l, d) => (l.kind === 'maglev') === !!(d && state.mag[d.y][d.x]);
// loco = lokomotiva, za kterou se vagón věší: maglev veze lidi a poštu, jednotka (Pendolino) jen lidi.
export const wagonFits = (w, loco) => !loco || (loco.kind === 'maglev' ? w.cargo === 'pax' || w.cargo === 'mail' : !loco.unit || w.cargo === 'pax');
const onlyText = l => (l.unit ? '<b>' + l.name + '</b> veze jen <b>cestující</b>.' : 'Maglev veze jen <b>cestující a poštu</b>.');
export const isBus = k => k.type === 'bus';
export const isTrain = k => k.type === 'train';   // lokomotiva s vagóny: k.wagons = [{ cargo, load, price, ... }] (každý vagón má svůj druh nákladu)
export const isMail = k => !isTrain(k) && k.cargo === 'mail';   // poštovní auto nebo vlak (jezdí jako autobus mezi osobními zastávkami)
export const isPax = k => isBus(k) || (!isTrain(k) && isMail(k));   // jezdí mezi osobními zastávkami (lidé nebo pošta)   // veze cestující (autobus nebo osobní vlak)
export const isPlanks = k => !isPax(k) && !!CARGO[k.cargo] && CARGO[k.cargo].to === 'town';   // vozidlo, které veze zboží do města (prkna, cihly)
// Odkud se zboží nakládá (druh podniku, druh budovy, pole se zásobou) a kam se vykládá (podnik, který zboží spotřebuje; n = počet dodaných kusů).
export const SOURCE = { planks: ['sawmill', B.SAWMILL, 'planks'], coal: ['coal', B.COAL, 'coal'], stone: ['quarry', B.QUARRY, 'stone'], sand: ['sandpit', B.SANDPIT, 'sand'], bricks: ['brick', B.BRICK, 'bricks'], grain: ['farm', B.FARM, 'grain'], food: ['mill', B.MILL, 'food'], water: ['well', B.WELL, 'water'], ore: ['iron', B.IRON, 'ore'], steel: ['smelter', B.SMELTER, 'steel'], goods: ['factory', B.FACTORY, 'goods'], fuel: ['border', B.BORDER, 'fuel'], hops: ['hopyard', B.HOPYARD, 'hops'], beer: ['brewery', B.BREWERY, 'beer'], wine: ['vineyard', B.VINEYARD, 'wine'] };
export const SINK = { wood: [['sawmill', B.SAWMILL, 'wood']], coal: [['power', B.POWER, 'coal'], ['smelter', B.SMELTER, 'coal']], stone: [['brick', B.BRICK, 'stone']], sand: [['brick', B.BRICK, 'sand']], grain: [['mill', B.MILL, 'grain'], ['brewery', B.BREWERY, 'grain']], hops: [['brewery', B.BREWERY, 'hops']], water: [['tower', B.TOWER, 'water'], ['hopyard', B.HOPYARD, 'water']], ore: [['smelter', B.SMELTER, 'ore']], steel: [['factory', B.FACTORY, 'steel']], fuel: [['nuclear', B.NUCLEAR, 'fuel']] };   // kam se náklad vykládá (jeden druh může mít víc odběratelů)
export const RATE_KEY = { planks: 'plank', bricks: 'brick' };   // klíč sazby v RATE, když se liší od jména zboží
export const topSource = (cargo, st) => { const S = SOURCE[cargo], L = (list, code) => list.filter(m => m[S[2]] >= 0 && isNearOf(m, code, st)); return [...L(state.inds[S[0]], S[1]), ...(cargo === 'ore' ? L(state.inds.border, B.BORDER) : [])].sort((a, b) => b[S[2]] - a[S[2]])[0]; };   // rudu dává důl i hraniční nádraží (import.js)
const woodDepot = st => st.kind === 'pax' || st.co || st.port ? null : gasDepot(boxOf(st));   // depo, které u zastávky bere dřevo na dřevoplyn (valka.js)
const DAM_CARGO = ['stone', 'sand', 'steel'];   // co bere staveniště hráze
const toGas = (cargo, st) => cargo === 'wood' && !state.asCo && !!woodDepot(st) && (gasLeft() > 0 || !state.inds.sawmill.some(q => isNearOf(q, B.SAWMILL, st)));   // stojí-li u zastávky i pila, má depo přednost, jen dokud je co přestavět
const damSite = (cargo, st) => st.kind === 'pax' || st.co || state.asCo || !CARGO[cargo] ? null : worksAt(boxOf(st), cargo);   // staveniště hráze u zastávky (staveniste.js)
const sinkAt = (cargo, st) => {
  if (cargo === 'grain' || cargo === 'water') { const l = SINK[cargo].flatMap(D => state.inds[D[0]].filter(q => isNearOf(q, D[1], st)).map(q => [q, D])); return l.sort((a, b) => a[0][cargo] - b[0][cargo])[0] || null; }   // víc odběratelů u jedné zastávky (mlýn a pivovar): dostane ten, kdo má míň
  for (const D of SINK[cargo] || []) { const m = state.inds[D[0]].find(q => isNearOf(q, D[1], st)); if (m) return [m, D]; } return null; };   // odběratel nákladu u zastávky st
const deliver = (cargo, st, n) => { if (toGas(cargo, st)) return gasGet(n); const d = damSite(cargo, st); if (d) return worksGet(d, cargo, n); const f = sinkAt(cargo, st); if (f) { tally(cargo, f[1][0], n); f[0].n += n; f[0][f[1][2]] = (f[0][f[1][2]] || 0) + n; } };
// Kolik zboží cargo ještě přijme příjemce u zastávky st (vodojem a huť mají omezený sklad; ostatní podniky berou vše).
export const SINK_MAX = { tower: TOWER_STOCK_MAX, smelter: SMELTER_STOCK_MAX, brewery: BEER.input, hopyard: BEER.waterMax, nuclear: p => fuelCap(p) };   // vodojem, huť a jaderná elektrárna mají omezený sklad vstupu; ostatní podniky berou vše
const sinkRoom = (cargo, st) => { if (!SINK[cargo] || toGas(cargo, st) || damSite(cargo, st)) return Infinity; const f = sinkAt(cargo, st); if (!f) return 0; const max = SINK_MAX[f[1][0]], cap = typeof max === 'function' ? max(f[0]) : max; return cap === undefined ? Infinity : Math.max(0, cap - f[0][f[1][2]]); };
const CARGO_NAME = { pax: 'osobní', mail: 'pošta', ...Object.fromEntries(Object.entries(CARGO).map(([id, c]) => [id, c.name])) };
const cargoName = k => CARGO_NAME[k.cargo] || k.cargo;
export const isPlane = k => !!k.air;   // letadlo = autobus s křídly (type 'bus', air: true), létá mezi letišti (air.js, airtraffic.js)
export const isHeli = k => !!k.heli;   // vrtulník (heli.js), létá mezi heliporty; vozí lidi (type 'bus') nebo poštu
const flies = k => isPlane(k) || isHeli(k);
export const vehName = k => k.fun ? modelOf(k).name : k.co ? (isTrain(k) ? 'Vlak firmy ' : isBus(k) ? 'Autobus firmy ' : 'Auto firmy ') + ((firmById(k.co) || {}).name || '?') : isTrain(k) ? 'Vlak ' + k.id : (isHeli(k) ? 'Vrtulník ' : isPlane(k) ? 'Letadlo ' : isShip(k) ? (isBus(k) ? 'Osobní loď ' : 'Loď ') : isBus(k) ? 'Autobus ' : 'Auto ') + k.id + (!isBus(k) && k.cargo !== 'wood' ? ' (' + cargoName(k) + ')' : '');
// Kolik vagónů se vejde na nádraží vlaku: lokomotiva + vagóny musí stát na nástupišti (nádraží o délce n pojme n − 1 vagónů).
// Stará jednopolová nádraží limit nemají.
export const currentYear = () => yearOf(state.day, state.startYear);
// Model silničního vozidla (eras.js): nákladní auto / autobus si pamatuje model z doby nákupu (k.model); starší uložení ho nemají, tam platí první model.
export const modelOf = k => vehicleById(k.model) || vehicleById(isBus(k) ? 'tatra_24b' : 'tatra_43');
export const roadModel = (kind, ev) => ev ? evModel(kind) : newestIn(currentYear(), kind) || vehicleById(kind === 'bus' ? 'tatra_24b' : 'tatra_43');   // co se dnes prodává
export const modelPrice = m => priceOf(m.cost);
export const locoSold = (l, year = currentYear()) => year >= l.year && (l.to == null || year <= l.to || inSellout(l, year));   // je v prodeji (i v doprodeji)?
export const locoOf = k => LOCOS.find(l => l.id === k.loco) || LOCOS[0];
export const wagonOf = cargo => WAGONS.find(w => w.cargo === cargo) || WAGONS[0];
const platformLimit = (st, loco) => st && st.rail && st.len > 1 ? wagonsFit(st.len, loco) : 99;   // kolik vagónů se vejde na nástupiště (viz config.js, skutečné délky)
export const maxWagons = k => Math.min(locoOf(k).power, ...ordersOf(k).map(o => platformLimit(stationById(o.id), locoOf(k))));   // nejkratší nástupiště na trase
// ---- příkazy (trasa): seznam zastávek, které vozidlo objíždí dokola (až MAX_ORDERS, jako v TTD) ----
// k.orders = [{ id: číslo zastávky, full: čekat na plný náklad, act: 'drop' | 'pick' = překládka, nl: nenakládat, nu: nevykládat }], nebo { dep: 'need' | 'always' } = do depa na servis (bez id).
// k.oi = číslo příkazu, kam vozidlo právě jede. Úpravy trasy, přeskočení a společné trasy (k.sh) jsou v orders.js.
export const ordersOf = k => k.orders || (k.orders = []);
export const curOrder = k => { const o = ordersOf(k); return o.length ? o[(k.oi || 0) % o.length] : null; };
export const curStop = k => { const o = curOrder(k); return o && !o.dep ? stationById(o.id) : null; };   // zastávka, kam vozidlo jede (nebo kde stojí)
// Další zastávka za současnou (jiná než ta, kde vozidlo stojí): podle ní se plní cestující a pošta.
export const nextStop = k => { const o = ordersOf(k), n = o.length, c = curOrder(k); for (let i = 1; i <= n; i++) { const q = o[((k.oi || 0) + i) % n], s = !q.dep && !q.nu && stationById(q.id); if (s && c && s.id !== c.id) return s; } return curStop(k); };   // depo a zastávky, kde se nevystupuje, se přeskočí
// Nádraží s víc kolejemi: číslo koleje (řady) pole (x, y) a jestli ji zrovna používá nebo má zamluvenou jiný vlak.
const trackOf = (st, x, y) => st.axis === 'y' ? x - st.x : y - st.y;
function trackBusy(st, row, me) {
  return state.trucks.some(t => t !== me && isTrain(t) && t.out && ((t.resv && t.resv.id === st.id && t.resv.row === row) ||
    trainPoints(t).some(q => { const x = Math.round(q.x), y = Math.round(q.y); return x >= st.x && y >= st.y && x < st.x + stW(st) && y < st.y + stH(st) && trackOf(st, x, y) === row; })));
}
export const advance = k => { k.resv = null; if (k.hop && !k.load) delete k.hop; const o = ordersOf(k), n = o.length; if (n) k.oi = ((k.oi || 0) + 1) % n; for (let i = 0; i < n && k.drive && o[k.oi].dep; i++) k.oi = (k.oi + 1) % n; };   // kdo řídí z kabiny, do servisu podle trasy nejezdí
export const wagText = n => n + (n === 1 ? ' vagón' : n > 1 && n < 5 ? ' vagóny' : ' vagónů');
export const wagList = k => k.wagons || [];
export const wagCount = k => wagList(k).length;
export const effWagons = k => wagList(k).slice(0, maxWagons(k));   // vagóny, které se vejdou na nástupiště trasy a za lokomotivu
export const trainLoad = k => wagList(k).reduce((a, w) => a + (w.load || 0), 0);
export const capOf = k => isTrain(k) ? effWagons(k).reduce((a, w) => a + wagonOf(w.cargo).cap, 0) : isMail(k) && !isHeli(k) ? MAIL_CAP : k.job && k.job.got ? 0 : modelOf(k).cap;   // se zakázkou na korbě (jobs.js) se už nic jiného nevejde
// Co auto opravdu veze (váha a kresba nákladu): náklad zakázky, jinak běžný.
export const haul = k => k.job && k.job.got ? { cargo: k.job.c, load: k.job.got, cap: modelOf(k).cap } : { cargo: k.cargo, load: k.load || 0, cap: capOf(k) };
// Zůstatková hodnota: dokud vozidlo nevyjelo na trať, je to celá cena nákupu (můžeš ho vrátit, když sis spletl sestavu); od prvního výjezdu klesá
// plynule s časem po celou životnost až na SELL_FLOOR ceny.
export const valueShare = k => k.firstOut == null ? 1 : Math.max(SELL_FLOOR, 1 - (state.day - k.firstOut) / (TRUCK_LIFE * 360) * (1 - SELL_FLOOR));
export const sellPrice = k => k.fun ? 0 : Math.round((k.price || (isBus(k) ? 250 : 150)) * valueShare(k));
// Město osobní zastávky (to, které má v dosahu nejvíc obyvatel), null = v dosahu nejsou domy.
export const townOfStop = st => { const t = townById(townReach(st).town); return t && t.castle ? null : t; };   // město, jehož domy jsou u zastávky
export const stationTown = st => st.town !== undefined ? st.town : townReach(st).town;
// Vzdálenost dvou zastávek v polích (po osách, jako po silnici bez objížďek).
const stDist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

// Auta patří do depa, kde byla koupena (home). Auto v depu (out = false) se nekreslí a nejezdí.
export const trucksOf = d => state.trucks.filter(k => k.home && k.home.x === d.x && k.home.y === d.y);
export const depotAt = o => state.depots.find(d => d.x === o.x && d.y === o.y);

// Koupí auto v daném depu. Zůstane stát v depu, dokud ho hráč nepošle na cestu.
export const buyTruck = d => buyVehicle(d, 'truck');
export const buyCargo = (d, cargo) => buyVehicle(d, 'truck', cargo);   // auto na daný náklad (klonování, clone.js)
export const buyPlankTruck = d => buyVehicle(d, 'truck', 'planks');
export const buyCoalTruck = d => buyVehicle(d, 'truck', 'coal');
export const buyStoneTruck = d => buyVehicle(d, 'truck', 'stone');
export const buySandTruck = d => buyVehicle(d, 'truck', 'sand');
export const buyOreTruck = d => buyVehicle(d, 'truck', 'ore');
export const buySteelTruck = d => buyVehicle(d, 'truck', 'steel');
export const buyGoodsTruck = d => buyVehicle(d, 'truck', 'goods');
export const buyBrickTruck = d => buyVehicle(d, 'truck', 'bricks');
export const buyGrainTruck = d => buyVehicle(d, 'truck', 'grain');
export const buyFoodTruck = d => buyVehicle(d, 'truck', 'food');
export const buyWaterTruck = d => buyVehicle(d, 'truck', 'water');
export const buyHopTruck = d => buyVehicle(d, 'truck', 'hops');
export const buyBeerTruck = d => buyVehicle(d, 'truck', 'beer');
export const buyWineTruck = d => buyVehicle(d, 'truck', 'wine');
export const buyMailTruck = d => buyVehicle(d, 'truck', 'mail');
export const buyBus = d => buyVehicle(d, 'bus');
export const buyMinibus = (d, m = roadModel('minibus')) => buyVehicle(d, 'bus', null, m);   // malý autobus (eras.js, kind 'minibus'); model m zadává jen Testovací svět
// Koupí vlak v železničním depu: lokomotiva typu locoId a seznam vagónů (id druhů, v pořadí od lokomotivy; druhy se mohou míchat).
export function buyTrain(d, locoId, wagonIds) {
  if (!d || !d.rail) return 'Vlak koupíš v <b>železničním depu</b> (postav ho a napoj kolejí).';
  const loco = LOCOS.find(l => l.id === locoId), ids = [].concat(wagonIds || []);
  if (!loco || ids.some(id => !WAGONS.find(w => w.id === id))) return 'Vyber lokomotivu a vagóny.';
  if (!locoFits(loco, d)) return loco.kind === 'maglev' ? 'Maglev koupíš jen v depu, které leží na <b>žlabu maglevu</b> (Železnice → Maglev, táhni přes depo).' : 'Tohle depo je na maglevu, obyčejné vlaky v něm nekoupíš.';
  if (!ids.every(id => wagonFits(WAGONS.find(w => w.id === id), loco))) return onlyText(loco);
  if (currentYear() < loco.year) return 'Lokomotiva ' + loco.name + ' se prodává až od roku ' + loco.year + '.';
  if (!locoSold(loco)) return 'Lokomotiva ' + loco.name + ' se už neprodává (naposledy v roce ' + (loco.to + SELLOUT) + '). Vyber novější.';
  if (ids.length > loco.power) return 'Lokomotiva ' + loco.name + ' utáhne nejvýš ' + loco.power + ' vagónů.';
  const wagons = ids.map(id => { const w = WAGONS.find(q => q.id === id); return { cargo: w.cargo, load: 0, price: w.cost }; });
  const price = loco.cost + wagons.reduce((a, w) => a + w.price, 0);
  if (state.money < price) return 'Vlak stojí ' + price + ' ' + czk() + ', nemáš dost peněz.';
  spend(price, d.x, d.y, false, 'vehicles');
  const k = { id: state.nextTruckId++, type: 'train', loco: loco.id, wagons, x: d.x, y: d.y, path: [], orders: [], oi: 0, load: 0, wait: 0, face: 0,
    out: false, returning: false, home: { x: d.x, y: d.y }, built: state.day, price, v: 0, odo: 0, driven: 0, earned: 0, costs: 0, cond: 100, broken: 0, breaks: 0, service: false };
  resolveOrders(k); state.trucks.push(k); state.hudDirty = true;
  return ids.length ? 'Vlak <b>' + k.id + '</b> (' + loco.name + ', ' + wagText(ids.length) + ') koupen za ' + price + ' ' + czk() + '.' + routeNote(k) : 'Lokomotiva <b>' + loco.name + '</b> (vlak <b>' + k.id + '</b>) koupena za ' + price + ' ' + czk() + ' a stojí v depu. Přidej vagóny v okně Nová vozidla.';
}
// Přidat vagón = koupit a připojit na konec (jen když vlak stojí v depu).
export function addWagon(k, wagonId) {
  const wag = WAGONS.find(w => w.id === wagonId); if (!wag) return 'Vyber druh vagónu.';
  if (k.out) return 'Vagóny se připojují jen v depu. Pošli vlak do depa.';
  if (!wagonFits(wag, locoOf(k))) return onlyText(locoOf(k));
  if (wagCount(k) >= locoOf(k).power) return 'Lokomotiva ' + locoOf(k).name + ' utáhne nejvýš ' + locoOf(k).power + ' vagónů.';
  if (wagCount(k) >= maxWagons(k)) return 'Nástupiště na trase vlaku je krátké: vejde se jen <b>' + wagText(maxWagons(k)) + '</b>. Prodluž (postav delší) nádraží.';
  if (state.money < wag.cost) return 'Vagón stojí ' + wag.cost + ' ' + czk() + ', nemáš dost peněz.';
  spend(wag.cost, k.home.x, k.home.y, false, 'vehicles');
  k.wagons.push({ cargo: wag.cargo, load: 0, price: wag.cost }); k.price = (k.price || 0) + wag.cost; state.hudDirty = true; state.redraw = true;
  const had = ordersOf(k).length; autoRoute(k);
  return 'Vagón připojen (' + wagCount(k) + '/' + maxWagons(k) + '), kapacita ' + capOf(k) + '.' + (had && !k.auto ? '' : wagCount(k) === 1 || !had && ordersOf(k).length ? routeNote(k) : '');
}
// Odebrat vagón (klepnutím na něj v sestavě) = prodat ho za polovinu zaplacené ceny.
export function removeWagon(k, index = wagCount(k) - 1) {
  if (k.out) return 'Vagóny se odpojují jen v depu.';
  if (!wagCount(k) || index < 0 || index >= wagCount(k)) return 'Vlak nemá takový vagón.';
  const [w] = k.wagons.splice(index, 1), back = Math.round(w.price * valueShare(k));
  autoRoute(k); k.price = Math.max(0, (k.price || 0) - w.price); state.money += back; book('sale', back); state.hudDirty = true; state.redraw = true;
  state.pops.push({ x: k.home.x, y: k.home.y, t: 0, text: '+' + back + ' ' + czk() });
  return 'Vagón prodán za ' + back + ' ' + czk() + ' (zbývá ' + wagCount(k) + ').';
}
export const buyEv = (d, cargo, m) => buyVehicle(d, cargo === 'bus' ? 'bus' : 'truck', cargo, m || evModel(cargo === 'bus' ? 'bus' : 'truck'));   // elektrické auto (na náklad cargo) nebo autobus; model m zadává jen Testovací svět
function buyVehicle(d, type, cargo = 'wood', model = roadModel(type === 'bus' ? 'bus' : 'truck')) {
  if (saleStop() && !state.asCo) return NO_SALE; if (!model) return 'Elektrický model se ještě neprodává.';
  const bus = type === 'bus', price = modelPrice(model);
  if (!d) return 'Nejdřív postav <b>depo</b> a napoj ho silnicí.';
  if (state.money < price) return (bus ? 'Autobus' : 'Auto') + ' stojí ' + price + ' ' + czk() + ', nemáš dost peněz.';
  spend(price, d.x, d.y, false, 'vehicles');
  const k = { id: state.nextTruckId++, type, model: model.id, cargo: type === 'bus' ? null : cargo, x: d.x, y: d.y, path: [], orders: [], oi: 0, load: 0, wait: 0, face: 0,
    out: false, returning: false, home: { x: d.x, y: d.y },
    built: state.day, price, v: 0, odo: 0, driven: 0, earned: 0, costs: 0,   // den nákupu, rychlost, ujeto celkem / tento měsíc, výdělek a náklady celkem
    cond: 100, broken: 0, breaks: 0, service: false };                 // stav (%), kroků do konce poruchy, počet poruch, jede do servisu
  if (model.electric) k.bat = 1;   // na baterie (ebus.js), kupuje se nabité
  resolveOrders(k); state.trucks.push(k);
  return (bus ? 'Autobus <b>' + k.id + '</b> koupen' : 'Auto <b>' + k.id + (k.cargo !== 'wood' && !bus ? ' (' + cargoName(k) + ')' : '') + '</b> koupeno') + ' a stojí v depu. Nastav mu trasu a pošli ho na cestu.' + (isEv(k) && depotPower(d) === 'none' ? ' 🔋 Pozor: ' + depotFix(d) + ', jinak se nenabije.' : '');
}
// Prodá auto, které stojí v depu (vrátí polovinu ceny).
export function sellTruck(k) {
  if (k.out) return vehName(k) + ' je na cestě. Nejdřív ho pošli do depa.';
  const p = sellPrice(k); if (k.job) dropJob(k);
  state.trucks = state.trucks.filter(t => t !== k);
  state.money += p; book('sale', p); state.hudDirty = true; state.redraw = true;
  state.pops.push({ x: k.home.x, y: k.home.y, t: 0, text: '+' + p + ' ' + czk() });
  return vehName(k) + ' prodán' + (isShip(k) ? 'a' : isBus(k) || isTrain(k) || isHeli(k) ? '' : 'o') + ' za ' + p + ' ' + czk() + '.';
}
// Nouzový výprodej při bankrotu: všechna vozidla (i ta na cestě) se prodají za FIRE_SALE × běžná cena.
export const FIRE_SALE = 0.7;
export const fireSaleValue = () => myTrucks().reduce((a, k) => a + Math.round(sellPrice(k) * FIRE_SALE), 0);
export function fireSale() {
  const n = myTrucks().length, p = fireSaleValue();
  state.trucks = state.trucks.filter(k => k.co); state.money += p; book('sale', p); state.hudDirty = true; state.redraw = true;
  return 'Prodáno ' + n + ' vozidel za ' + p + ' ' + czk() + '.';
}
// Zelená vlaječka: auto vyjede z depa podle své trasy.
export function dispatchTruck(k) {
  resolveOrders(k); if (noTrip(k)) return vehName(k) + ' nemá trasu. Přidej aspoň dvě zastávky.'; const plane = flies(k), bad = isHeli(k) ? heliProblem(k) : plane && planeProblem(k), free = !plane && !isShip(k) && !hasRoute(k);   // bez trasy: letadlo a vrtulník jen vyjede na stání, ostatní jezdí volně (roamStep)
  const wet = isShip(k) && shipReady(k); if (wet && !shipHome(k.home)) return wet;
  if (free && !(isElectric(k) && unpowered(k.home.x, k.home.y)) && !roamSpots(k, k.home.x, k.home.y, 1).length) return isTrain(k) ? isElectric(k) ? 'Z depa nevede kolej s trolejí. Polož před vrata kolej a trolej.' : 'Z depa nevede kolej. Polož ji před vrata.' : 'Z depa nevede silnice. Postav ji před vrata.';
  if (k.firstOut == null) k.firstOut = state.day;   // od prvního výjezdu se vozidlu snižuje hodnota
  k.recharge = false; delete k.auto; delete k.lostBack; delete k.drive; delete k.back; k.out = true; if (isTrain(k)) setTrail(k, []); k.returning = false; k.resv = null; k.path = []; k.wait = 0; k.noRoute = false; k.at = null; state.hudDirty = true; state.redraw = true;
  k.noPower = isElectric(k) && unpowered(k.home.x, k.home.y); if (k.noPower) return vehName(k) + ' ' + waitText(k) + '.';
  if (isShip(k)) { launchShip(k, shipHome(k.home)); return vehName(k) + ' vyplouvá z ' + homeWord(k.home) + (wet ? ' a zakotví opodál. ' + wet : '.'); }
  return vehName(k) + (bad ? (isHeli(k) ? ' vyjíždí na plochu' : ' vyjíždí na stání') + ', ale nevzlétne. ' + bad : plane ? ' vyjíždí z hangáru.' : free ? ' vyjíždí z depa a jezdí volně, protože nemá trasu.' : gapOf(k) ? ' nemá cestu' + gapText(gapOf(k)) : ' vyjíždí z depa.');
}
// Přerušení na cestě vozidla k cíli (routegap.js); null = cesta vede, nebo vozidlo nejezdí po silnici ani po kolejích.
export const gapOf = k => isShip(k) || flies(k) ? null : routeGap(k, k.returning || k.service ? k.home : curStop(k), isTrain(k));
// Červená vlaječka: auto dojede aktuální dlaždici a pak se vrátí do svého depa.
export function recallTruck(k) {
  if (!k.out || k.sink) return '';
  k.returning = true; k.service = false; k.chg = false; k.path = k.path.slice(0, 1); k.wait = 0; k.noRoute = false; k.noPower = false; state.hudDirty = true; newGoal(k);
  return vehName(k) + (isShip(k) ? ' se vrací do ' + homeWord(k.home) + '.' : flies(k) ? ' se vrací do hangáru.' : ' se vrací do depa.');
}
// Pošle auto do servisu v jeho depu; po opravě pokračuje v trase.
export function sendToService(k) {
  if (!k.out || k.returning || k.sink) return ''; if (isShip(k) && !yardFor(k)) return NO_YARD;
  k.service = true; k.chg = false; k.path = k.path.slice(0, 1); k.wait = 0; k.noRoute = false; state.hudDirty = true; newGoal(k);
  return vehName(k) + (isShip(k) ? ' pluje do loděnice (' : ' jede do servisu (') + COST.service + ' ' + czk() + ').';
}
// Řízené vozidlo, které stojí v silničním depu, si tam nechá opravit hned (driveui.js). Auto z garáže zdarma.
export const inWorkshop = k => !!(k && k.drive && k.drive.free && !isTrain(k) && inMap(Math.round(k.x), Math.round(k.y)) && state.bld[Math.round(k.y)][Math.round(k.x)] === B.DEPOT);
export function repairHere(k) {
  if (!inWorkshop(k)) return ''; if ((k.cond ?? 100) >= 100 && !(k.broken > 0)) return '🔧 Auto je v pořádku.';
  if (!k.fun) { spend(COST.service, Math.round(k.x), Math.round(k.y), false, 'service'); k.costs = (k.costs || 0) + COST.service; }
  k.cond = 100; k.broken = 0; state.hudDirty = true; return '🔧 Opraveno' + (k.fun ? '.' : ' za ' + COST.service + ' ' + czk() + '.');
}
// Servis v depu: oprava na 100 %.
function repairTruck(k) {
  if ((k.cond ?? 100) >= 100) return;
  spend(COST.service, k.home.x, k.home.y, false, 'service'); k.costs = (k.costs || 0) + COST.service; k.cond = 100; state.hudDirty = true;
}
const pop = (k, text, color) => state.pops.push({ x: k.x, y: k.y, t: 0, text, color });
// Jednou za den: opotřebení a náhodné poruchy jedoucích aut. Dosloužilé auto se opotřebí i porouchá OLD_FACTOR× víc.
export function dailyTrucks() {
  tripDaily();   // vozidla se smazanou trasou uklidí do depa (notrip.js)
  const rule = wearRule();   // četnost poruch z Nastavení (upkeep.js)
  state.trucks.forEach(k => {
    if (!k.out || k.fun || flies(k)) return; if (isShip(k)) return foulShip(k, rule.wear);   // letadla a vrtulníky se neopotřebují, lodi jen obrůstá trup (lodenice.js)
    const f = isOld(k) ? OLD_FACTOR : 1;
    k.cond = Math.max(0, (k.cond ?? 100) - rule.wear * f);
    const bad = 1 - k.cond / 100;
    if (!k.broken && k.v > 0 && Math.random() < rule.chance * bad * bad * f) {
      k.broken = BREAKDOWN_DAYS * 20; k.breaks = (k.breaks || 0) + 1;   // 20 kroků auta = 1 s při ×1
      if (!k.co) pop(k, '🔧 porucha!', '#ffb35c'); state.hudDirty = true;
    }
  });
}

// Pokud auto nemá (nebo ztratilo) zastávku, dostane první vhodnou.
// Autobus jezdí mezi osobními zastávkami: dostane první dvě různé (pokud jsou).
// Auto na prkna: odkud = zastávka u pily, kam = zastávka u domů města.
// Je zastávka st u podniku daného druhu ('town' = u domů města)?
// Jede nákladní auto na nakládku (zastávka u zdroje zboží), ne na vykládku?
const toSource = k => { const st = curStop(k), c = CARGO[k.cargo], a = (curOrder(k) || {}).act; if (a === 'pick') return !carriesOther(k, st); if (a === 'drop' || (curOrder(k) || {}).nl) return false; if (!st || !nearType(st, c.from)) return false; if (curOrder(k).nu) return true;
  if (!nearType(st, c.to)) return true;   // zastávka u podniku i u odběratele (pila hned vedle města): co se přivezlo odjinud, se složí, jinak se nakládá, má-li se to kam odvézt
  return !(k.load > 0 && k.src !== st.id) && ordersOf(k).some(o => { const s = o.id !== st.id && stationById(o.id); return s && nearType(s, c.to); }); };
// Po přeskočení zastávky veze náklad odjinud, ke kterému se ze skladu nic nepřidá: na plno by tu čekal věčně, tak jede dál.
const carriesOther = (k, st) => !!(k.hop && k.load > 0 && curOrder(k).full && st) && !(k.lot && [st, ...portLinks(st)].some(q => ((q.cs || {})[k.cargo] || []).some(l => lotKey(l) === lotKey({ src: k.src, legs: k.lot.legs }))));
export const nearType = (st, type) => Array.isArray(type) ? type.some(t => nearType(st, t)) || type === CARGO.wood.to && !!woodDepot(st) || DAM_CARGO.some(c => type === CARGO[c].to && !!damSite(c, st)) : type === 'town' ? !!townOfStop(st)
  : state.inds[type].some(m => isNearOf(m, INDUSTRY_TYPES[type].code, st));
export const orderList = (k, field) => { const rail = isTrain(k);
  if (rail) return state.stations.filter(st => st.rail && !st.co);   // vlak: všechna nádraží (jedno nádraží pro všechno)
  if (isShip(k)) { const all = state.stations.filter(s => s.port).sort((a, b) => (field === 'from') * ((b.x === k.home.x && b.y === k.home.y) - (a.x === k.home.x && a.y === k.home.y))), fit = all.filter(s => fitsShip(k, s, field === 'from')); return [...fit, ...(isBus(k) ? [] : all.filter(s => !fit.includes(s)))]; }   // nejdřív přístavy u podniku, pak ostatní (tam se překládá)
  if (isPax(k)) return stationsOf('pax', rail).filter(s => !!s.heli === isHeli(k) && !!s.air === isPlane(k) && (!isPlane(k) || canLand(k, modelOf(k), s)));   // letadla létají jen mezi letišti (velká jen mezi velkými), autobusy je nenavštěvují
  const c = CARGO[k.cargo], type = field === 'from' ? c.from : c.to;
  const stops = [...stationsOf('load', rail), ...stationsOf('unload', rail)], own = stops.filter(st => nearType(st, type));
  return [...own, ...stops.filter(st => !own.includes(st) && portLinks(st).length)]; };   // zastávka u přístavu: překládka na loď
// Překládka přes přístav: na místě, kde zboží nemá podnik, dostane příkaz sám „složit do skladu“ / „naložit ze skladu“ (o.via = nastavila hra, ne hráč).
const fitsShip = (k, st, from) => isBus(k) ? stationTown(st) !== null : nearType(st, from ? CARGO[k.cargo].from : CARGO[k.cargo].to);
// Nakládá se podle příkazu i (nákladní auto a loď)? Rozhodne příkaz, pak podniky u zastávky, a když jsou tam oba (nebo žádný), pořadí v trase.
export function isLoading(k, i) {
  const o = ordersOf(k)[i], st = o && stationById(o.id), c = CARGO[k.cargo]; if (!st || !c || o.act === 'drop' || o.nl) return false; if (o.act === 'pick') return true;
  const a = nearType(st, c.from), b = nearType(st, c.to); return a === b ? i % 2 === 0 : a;
}
// Má se na i-tém místě trasy nakládat? Střídá se s předchozí zastávkou.
export const loadsAt = (k, i) => { const o = ordersOf(k); let j = i - 1; while (j >= 0 && o[j].dep) j--; return j < 0 || !isLoading(k, j); };
export function fitAct(k, i) {
  const o = ordersOf(k)[i], st = o && stationById(o.id); if (!st || o.nl || o.nu || isTrain(k) || isPax(k) || isPlane(k) || !(st.port || portLinks(st).length)) { if (o && o.via) { delete o.via; delete o.act; } return; }
  const from = loadsAt(k, i), ok = from && i > 0 && nearType(st, CARGO[k.cargo].to) || nearType(st, from ? CARGO[k.cargo].from : CARGO[k.cargo].to);
  if (!ok && (!o.act || o.via)) { o.act = from ? 'pick' : 'drop'; o.via = true; } else if (ok && o.via) { delete o.via; delete o.act; }
}
export function resolveOrders(k) {
  const o = ordersOf(k), fresh = k.firstOut == null && !k.lost && !k.own && k.noTrip == null, road = fresh && o.length < 2 && !isTrain(k) && !isShip(k) && !flies(k);   // trasu hra navrhne jen novému vozidlu, které hráč ještě neupravil; po zbourání zastávky ji určí hráč. road: jen zastávky, kam vede z depa silnice (firstroute.js)
  for (let i = o.length - 1; i >= 0; i--) if (isBuoy(o[i]) ? !isShip(k) || !orderBuoy(o[i]) : o[i].dep ? flies(k) : !stationById(o[i].id)) { o.splice(i, 1); if ((k.oi || 0) > i) k.oi--; }   // zbouraná zastávka z příkazů zmizí
  if (isTrain(k)) { if (!o.length && fresh) autoRoute(k); }
  else if (road) { reachOrder(k, orderList(k, 'from'), orderList(k, 'to')).forEach(s => o.push({ id: s.id, full: false })); o.forEach((q, i) => fitAct(k, i)); }
  else if (fresh) {
  if (!o.length) { const s = orderList(k, 'from')[0]; if (s) o.push({ id: s.id, full: false }); }
  if (o.length === 1) { const l = orderList(k, 'to'), s = l.find(t => t.id !== o[0].id) || (l[0] && !isShip(k) && !portLinks(l[0]).length ? l[0] : null); if (s) o.push({ id: s.id, full: false }); }
  o.forEach((q, i) => fitAct(k, i));
  }
  if (!o.length || (k.oi || 0) >= o.length || k.oi < 0) k.oi = 0;
}
// ---- návrh trasy nového vlaku ----
// Najde dvojici nádraží pro náklad cargos: nakládka co nejblíž depu d, k ní nejbližší vykládka (cestující a pošta: jiné město). Obě musí být po kolejích dosažitelná z depa.
// Vrací { a, b }, nebo null.
export function suggestRoute(d, cargos) {
  const near = [], seen = new Set();   // nádraží v pořadí, jak je potkává prohledávání kolejí od depa (nejbližší první)
  bfs(d.x, d.y, (x, y) => { const q = state.org[y][x], st = q && state.stations.find(s => s.rail && s.x === q.x && s.y === q.y); if (st && !seen.has(st.id)) { seen.add(st.id); near.push(st); } return false; }, true);
  for (const c of new Set(cargos)) {
    const people = c === 'pax' || c === 'mail', type = CARGO[c], from = near.filter(s => people ? stationTown(s) !== null : nearType(s, type.from));
    for (const a of from) {
      const to = near.filter(s => s !== a && (people ? stationTown(s) !== null && stationTown(s) !== stationTown(a) : nearType(s, type.to))).sort((p, q) => stDist(a, p) - stDist(a, q));
      if (to.length) return { a, b: to[0] };
    }
  }
  return null;
}
// Kolik vagónů má smysl za lokomotivu loco koupit na trase r (null = trasa zatím není): omezí je tažná síla a kratší z obou nástupišť.
export const wagonsForRoute = (loco, r) => Math.min(loco.power, r ? platformLimit(r.a, loco) : 99, r ? platformLimit(r.b, loco) : 99);
// Trasa navržená hrou (k.auto) se mění s vagóny, dokud ji hráč neupraví a vlak poprvé nevyjede.
function autoRoute(k) {
  if (k.firstOut != null || k.lost || k.noTrip != null || (ordersOf(k).length && !k.auto)) return;
  const r = suggestRoute(k.home, wagList(k).map(w => w.cargo));
  k.orders = r ? [{ id: r.a.id, full: false }, { id: r.b.id, full: false }] : []; k.oi = 0; k.auto = true;
}
export const placeNames = t => [].concat(t).map(q => q === 'town' ? 'domy města' : (INDUSTRY_TYPES[q] || { name: q }).name).join(' nebo ');
// Věta o trase nového vlaku pro hlášku po nákupu.
function routeNote(k) {
  const o = ordersOf(k).map(q => stationById(q.id)); if (o.length > 1 && o.every(Boolean)) return ' Trasa: <b>' + o.map(s => s.name).join(' → ') + '</b> (jde změnit).';
  const c = (wagList(k)[0] || {}).cargo, place = placeNames;
  return c ? ' Trasu zatím nemá: ' + (c === 'pax' || c === 'mail' ? 'potřebuje nádraží ve dvou městech' : 'potřebuje nádraží u podniků: ' + place(CARGO[c].from) + ' → ' + place(CARGO[c].to)) + ', spojená kolejí s depem.' : '';
}
export const edited = k => { delete k.auto; delete k.lost; k.own = true; tripEdited(k); };   // trasu upravil hráč

// ---- zbouraná a znovu postavená zastávka ----
const inTrip = k => new Set(ordersOf(k).filter(o => !o.dep).map(o => o.id)).size;
const listOf = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' a ' + l[l.length - 1];
// Zastávka st se bourá: zmizí z tras. Vozidlo, kterému zbude míň než dvě různé zastávky, se vrátí do depa a hráč se to dozví. Příkazy si vozidlo pamatuje (k.lost) pro stavbu na stejném místě.
export function stationGone(st) {
  rememberStop(st);   // nová poblíž převezme její jméno a trasy (stopheir.js)
  const home = [], cut = [], idle = [];
  state.trucks.forEach(k => {
    const o = ordersOf(k); if (!o.some(q => q.id === st.id)) return;
    k.lost = (k.lost || []).concat(o.map((q, i) => ({ ...q, i, x: st.x, y: st.y, w: stW(st), h: stH(st), rail: !!st.rail, air: st.heli ? 'heli' : !!st.air, port: !!st.port, pax: st.kind === 'pax' })).filter(q => q.id === st.id));
    for (let i = o.length - 1; i >= 0; i--) if (o[i].id === st.id) { o.splice(i, 1); if ((k.oi || 0) > i) k.oi--; }
    if ((k.oi || 0) >= o.length) k.oi = 0;
    k.path = []; k.at = null; k.resv = null;
    if (inTrip(k) > 1) cut.push(vehName(k)); else if (k.out) { if (!k.returning) { recallTruck(k); k.lostBack = true; } home.push(vehName(k)); } else idle.push(vehName(k));
  });
  if (!home.length && !cut.length && !idle.length) return;
  const one = home.length === 1;
  notify('🚏 ' + (isStopWord(st) && !st.name.startsWith('Zastávka') ? 'Zastávka ' : '') + '<b>' + st.name + '</b> ' + (st.port ? 'zbourán' : isStopWord(st) ? 'zbourána' : st.heli ? 'zbourán' : 'zbouráno') + '.' + (home.length ? ' ' + listOf(home) + (one ? ' nemá kam jet a vrací se' : ' nemají kam jet a vracejí se') + (st.heli ? ' do hangáru.' : st.port ? ' domů.' : ' do depa.') : '') +
    (idle.length ? ' V depu bez trasy: ' + listOf(idle) + '.' : '') + (cut.length ? ' Zkrácená trasa: ' + listOf(cut) + '.' : '') + ' Postav ' + (st.port ? 'přístav' : 'zastávku') + ' znovu na stejném místě, nebo nastav novou trasu.');
}
// Nová zastávka st: stojí-li na místě zbourané, vrátí se do tras, kde byla. Vrací větu do hlášky.
export function stationBack(st) {
  const was = inherit(st), back = [], hit = q => (was && q.id === was.id) || q.rail === !!st.rail && q.air === (st.heli ? 'heli' : !!st.air) && !!q.port === !!st.port && (st.rail || st.port || q.pax === (st.kind === 'pax')) && q.x < st.x + stW(st) && st.x < q.x + q.w && q.y < st.y + stH(st) && st.y < q.y + q.h;
  state.trucks.forEach(k => {
    if (!k.lost || !k.lost.some(hit)) return;
    const o = ordersOf(k); k.lost.filter(hit).sort((a, b) => a.i - b.i).forEach(q => { const n = { id: st.id, full: q.full }; for (const f of ['act', 'nl', 'nu']) if (q[f]) n[f] = q[f]; const at = Math.min(q.i, o.length); o.splice(at, 0, n); if (o.length > 1 && (k.oi || 0) >= at) k.oi = ((k.oi || 0) + 1) % o.length; });
    k.lost = k.lost.filter(q => !hit(q)); if (!k.lost.length) delete k.lost;
    k.path = []; if (inTrip(k) > 1) { if (k.lostBack && k.out) k.returning = false; delete k.lostBack; } back.push(vehName(k));
  });
  return (was ? ' Převzala jméno <b>' + st.name + '</b>.' : '') + (back.length ? ' Zpátky v trase: ' + listOf(back) + '.' : '');
}
export function truckStatus(k) {
  if (isShip(k)) return shipStatus(k);
  if (!k.out && noTrip(k)) return '🕓 v depu, čeká na trasu';
  if (!k.out) return flies(k) ? '🔴 stojí v hangáru' : isEv(k) && parkText(k) || '🔴 stojí v depu';
  if (k.drive && k.drive.fly) return flyNote(k);
  if (isHeli(k)) { const n = heliNote(k); return n ? n + (k.load ? ' (' + k.load + ' ' + (isMail(k) ? 'ks pošty' : people(k.load)) + ')' : '') : k.returning ? '🔴 vrací se do hangáru' : heliProblem(k) || busStatus(k); }
  if (k.sink) return '🌊 <b class="neg">potápí se</b>';
  if (k.dead) return '🔧 <b class="neg">nepojízdné po nárazu</b>, odtáhni ho do depa';
  if (k.drive) return '🎮 řídíš z kabiny';
  if (parkedOut(k)) return '🅿️ stojí zaparkované mimo silnici, zavolej mu řidiče nebo nastup';
  if (k.back) return backLost(k) ? '🧭 <b class="neg">stojí mimo silnici</b>, nevede odtud cesta ' + (k.returning ? 'do depa' : 'k další zastávce') : '🧭 vrací se ' + (k.returning ? 'do depa' : 'na trasu');
  if (isPlane(k)) { const to = stationById(k.toId), n = planeNote(k), who = k.load ? ' (' + k.load + ' ' + people(k.load) + ')' : ''; return n ? n + who : k.ph === 'cruise' ? '✈️ letí ' + (k.returning ? 'zpět do hangáru' : 'na ' + (to ? to.name : 'letiště')) + who : k.returning ? '🔴 vrací se do hangáru' : planeProblem(k) || busStatus(k); }
  if (k.broken > 0) return '🔧 <b class="neg">porucha</b>, stojí ještě ' + Math.ceil(k.broken / (20 * DAY_TICKS)) + ' d.';
  if (isTrain(k) && k.noTrack && !k.v) return '🚉 čeká na volnou kolej nádraží';
  if (k.lift && !k.v) return '🌉 čeká, až zvedacím mostem propluje loď';
  if (isTrain(k) && (k.sigWait || 0) > 0 && !k.v) return holdText(k);
  if (((k.gate || 0) > 0 || k.gateQ) && !k.v && !isTrain(k)) return '🚧 čeká před závorami';
  if (k.pass) return '↰ předjíždí';
  if ((k.queue || 0) > 0 && !k.v) return '🚦 stojí v koloně za vozidlem';
  if (k.service) return k.noRoute ? '<b>nenašlo cestu do servisu</b> – napoj depo ' + (isTrain(k) ? 'kolejí' : 'silnicí') + gapText(gapOf(k)) : k.chg ? '🔌 jede se nabít do depa' + driveNote(k) : '🔧 jede do servisu';
  if (k.returning) return k.noRoute ? '<b>nenašlo cestu do depa</b> – napoj depo ' + (isTrain(k) ? 'kolejí' : 'silnicí') + gapText(gapOf(k)) : '🔴 vrací se do depa';
  if (noTrip(k)) return '🕓 čeká na trasu';
  if (!hasRoute(k)) return k.noPower ? waitText(k) : k.noRoute ? '<b>nemá kam jet</b> – ' + (isTrain(k) ? 'koleje nikam nevedou' : 'silnice nikam nevede') : '🧭 jezdí volně, nemá trasu';
  if (k.noPower) return waitText(k);
  if (k.noRoute && k.noWire) return '⚡ <b>čeká: na trase chybí trolej</b> – elektrifikuj koleje i nádraží (Železnice → ⚡)';
  if (k.noRoute && gapOf(k)) return '<b>nemá cestu</b>' + gapText(gapOf(k));
  if (k.noRoute) return isTrain(k) ? '<b>nenašel cestu</b> – spoj nádraží kolejemi' : '<b>nenašlo cestu</b> – spoj zastávky silnicí (a mostem přes vodu), u jednosměrky v obou směrech';
  if (isTrain(k)) return trainStatus(k) + (isElectric(k) && k.path.length ? powerNote(k) : '');
  if (isPax(k)) return busStatus(k) + driveNote(k);
  const nm = cargoName(k);
  return freightStatus(k, nm) + driveNote(k);
}
function freightStatus(k, nm) {
  if (isPlanks(k)) { const dst = curStop(k), town = dst && townOfStop(dst); return toSource(k) ? (k.load > 0 ? 'nakládá ' + nm + ' (' + k.load + '/' + capOf(k) + ')' : 'jede pro ' + nm) : 'veze ' + nm + ' (' + k.load + ' ks)' + (town ? ' do města ' + town.name : ''); }
  const st = curStop(k); return toSource(k) ? (k.load > 0 ? 'nakládá ' + nm + ' (' + k.load + '/' + capOf(k) + ')' : 'jede pro ' + nm) : !k.load && st ? 'jede prázdné na zastávku ' + st.name.replace(/^Zastávka /, '') : 'veze ' + nm + ' (' + k.load + ' ks)';
}

// Varování k trase autobusu (null = trasa je v pořádku).
export function busRouteProblem(k) {
  const o = ordersOf(k).filter(q => !q.dep).map(q => stationById(q.id));
  if (o.length < 2 || o.some(q => !q)) return 'Postav dvě osobní zastávky, v různých městech nebo na dvou koncích jednoho města.';
  if (new Set(o).size < 2) return 'Všechny příkazy mají stejnou zastávku.';
  for (const a of o) if (stationTown(a) === null) return (isStopWord(a) && !a.name.startsWith('Zastávka') ? 'Zastávka ' : '') + a.name + ' nemá v dosahu žádné domy ani hrad.';
  if (new Set(o.map(stationTown)).size < 2) return !cityBus(k) ? 'Všechny zastávky jsou ve stejném městě – sem ' + (isMail(k) ? 'pošta nejezdí, chce do jiných měst.' : 'tudy lidé jezdí jen do jiných měst.') : stationTown(o[0]) < 0 ? 'Všechny zastávky jsou u stejného hradu, spoj ho s městem.' : cityProblem(o);
  return null;
}
function busStatus(k) {
  const st = curStop(k);
  if (k.at && k.path.length === 0) return 'na zastávce ' + ((stationById(k.at) || {}).name || k.at).replace(/^Zastávka /, '') + ': ' + (isMail(k) ? 'nakládá se pošta (' : 'nastupují lidé (') + '' + k.load + '/' + capOf(k) + ')';
  const t = townById(k.dest), city = cityLoad(k), own = city && st && townById(stationTown(st));
  if (city) return 'veze ' + k.load + ' ' + people(k.load) + ' po městě' + (own ? ' ' + own.name : '') + (st ? ', příští zastávka ' + st.name : '');
  return k.load ? 'veze ' + k.load + ' ' + (isMail(k) ? 'ks pošty' : people(k.load)) + (t ? (t.castle ? ' k hradu ' : ' do města ') + t.name : '') : 'jede prázdný na zastávku ' + (st ? st.name.replace(/^Zastávka /, '') : '?');
}
const people = n => n === 1 ? 'cestujícího' : 'cestujících';

// Údaje o autě pro panel: stáří v letech, rychlost v km/h, dosloužilé.
export const truckAge = k => Math.floor((state.day - (k.built || 0)) / 360);
export const truckKmh = k => Math.round((k.v || 0) / TRUCK_SPEED * TRUCK_KMH);
export const isOld = k => truckAge(k) >= TRUCK_LIFE && !saleStop();
// Jednou za rok: auto, kterému právě skončila životnost, ohlásí.
export function checkTruckAges() {
  const old = saleStop() ? [] : state.trucks.filter(k => !k.co && truckAge(k) === TRUCK_LIFE);
  if (old.length) notify('Dosloužilá vozidla (' + TRUCK_LIFE + ' let): <b>' + old.map(vehName).join(', ') + '</b>. Brzy se začnou častěji porouchávat, zvaž jejich výměnu.');
}

// Je podnik m (druh budovy code) dost blízko zastávky st?
export const isNearOf = (m, code, st) => { const q = boxOf(st); return rectDist(q.x, q.y, q.w, m.x, m.y, SIZE[code], q.h) <= nearOf(m); };

// ---- překládka: sklad zboží v zastávce ----
// Příkaz „složit“ (act 'drop') vyloží náklad do skladu zastávky st.cs[zboží] = [dávka]; příkaz „naložit ze skladu“ (act 'pick') ho naloží.
// Dávka = { n, src (zastávka původní nakládky), legs: [{ v: číslo vozidla, d: ujetá vzdálenost }] }. Platí se až při konečném vyložení:
// z celé vzdálenosti od původního zdroje, rozdělené mezi vozidla podle jejich úseků (d).
export const CS_MAX = 1000;   // nejvíc kusů jednoho zboží ve skladu zastávky
const actOf = k => (curOrder(k) || {}).act || 'auto';
export const stockCount = (st, cargo) => ((st.cs || {})[cargo] || []).reduce((a, l) => a + l.n, 0);
const lotKey = l => l.src + ':' + l.legs.map(g => g.v + '/' + g.d).join(',');
// Složí n kusů nákladu c (auto nebo vagón vozidla v) do skladu zastávky st; vrací kolik se složilo.
function dropToStock(v, c, st, n) {
  const cargo = c.cargo || v.cargo, room = CS_MAX * roomFactor(st) - stockCount(st, cargo); n = Math.min(n, room); if (n <= 0) return 0;
  const brd = stationById(c.brd || c.src), legs = (c.lot ? c.lot.legs : []).concat([{ v: v.id, d: brd ? stDist(brd, st) : 0 }]), lot = { n, src: c.src, legs };
  const list = (st.cs || (st.cs = {}))[cargo] || (st.cs[cargo] = []), same = list.find(l => lotKey(l) === lotKey(lot));
  if (same) same.n += n; else list.push(lot);
  c.load -= n; if (!c.load) { c.src = null; c.lot = null; c.brd = null; }
  state.pops.push({ x: v.x, y: v.y, t: 0, text: '📥 ' + n, color: '#9fd3ff' }); state.hudDirty = true;
  return n;
}
// Naloží ze skladu zastávky st až room kusů zboží cargo do nákladu c; vrací kolik se naložilo.
function pickFromStock(c, cargo, room, st) { let n = 0; for (const s of [st, ...(st.kind === 'pax' ? [] : portLinks(st))]) n += pickFrom(c, cargo, room - n, s, st); return n; }   // přístav a zastávky u něj mají sklad společný
function pickFrom(c, cargo, room, st, at) {
  const list = (st.cs || {})[cargo]; if (!list || !list.length || room <= 0) return 0;
  const key = c.load > 0 && c.lot ? lotKey({ src: c.src, legs: c.lot.legs }) : null;
  const lot = c.load > 0 ? list.find(l => lotKey(l) === key) : list[0]; if (!lot) return 0;   // do rozjetého nákladu se přidává jen dávka stejného původu
  const n = Math.min(room, lot.n); lot.n -= n; if (!lot.n) list.splice(list.indexOf(lot), 1);
  c.load += n; c.src = lot.src; c.lot = { legs: lot.legs }; c.brd = at.id; state.hudDirty = true;
  return n;
}
// Rozdělí výdělek gain za náklad c (vozidla v) mezi vozidla podle ujetých úseků; vozidlu v připadne i poslední úsek do st.
function shareEarn(v, c, gain, st) {
  const brd = stationById(c.brd || c.src), legs = c.lot.legs.concat([{ v: v.id, d: brd ? stDist(brd, st) : 0 }]), sum = legs.reduce((a, g) => a + g.d, 0) || 1;
  legs.forEach(g => { const t = state.trucks.find(q => q.id === g.v); if (t) t.earned = (t.earned || 0) + Math.round(gain * g.d / sum); });
}
// Nabere dřevo z lesní těžby u zastávky (z té s největší zásobou).
function loadAt(k, st) {
  notePickup(st, k.cargo, k);
  const want = capOf(k) - k.load, had = k.load;
  if (SOURCE[k.cargo]) {   // prkna, uhlí, kámen nebo cihly z podniku u zastávky (z toho s největší zásobou)
    const m = topSource(k.cargo, st), fld = SOURCE[k.cargo][2];
    if (m && m[fld] > 0) { const n = Math.min(want, m[fld]); m[fld] -= n; k.load += n; state.hudDirty = true; }
  } else {
    let best = null, most = 0;
    state.inds.lumber.forEach(m => { if (isNearOf(m, B.LUMBER, st) && state.bw[m.y][m.x] > most) { most = state.bw[m.y][m.x]; best = m; } });
    if (best) { const n = Math.min(want, most); state.bw[best.y][best.x] -= n; k.load += n; state.hudDirty = true; }
  }
  if (!had && k.load > 0) { k.src = st.id; k.brd = st.id; k.lot = null; }
}
// Koeficient výdělku podle vzdálenosti mezi nakládací a vykládací zastávkou (viz FREIGHT_DIST).
const freightFactor = (k, st) => { const a = stationById(k.src); return FREIGHT_DIST(a ? stDist(a, st) : 30); };   // k.src = zastávka, kde se zboží nakládalo
// Vyloží dřevo v pile, připíše peníze a ukáže zelenou částku.
function unload(k, st) {
  const o = curOrder(k) || {}; if (o.nu || o.act === 'pick' || o.nl && !nearType(st, CARGO[k.cargo].to)) return;   // příkaz „nevykládat“, nebo tu nejde nic složit
  const toTown = isPlanks(k), town = toTown ? townOfStop(st) : null;
  const n = Math.min(k.load, sinkRoom(k.cargo, st));   // plný vodojem další vodu nevezme (nezaplatí se, zbytek zůstane na autě)
  const price = RATE[RATE_KEY[k.cargo] || k.cargo], gain = toTown && !town ? 0 : Math.round(n * price * freightFactor(k, st));
  if (town) noteTown(town.id, k.cargo, n);   // město (jeho růst) dostane zboží
  deliver(k.cargo, st, n);
  if (gain) state.pops.push({ x: k.x, y: k.y, t: 0, text: '+' + gain + ' ' + czk() });
  state.money += gain; book(k.cargo, gain); if (k.lot && gain) shareEarn(k, k, gain, st); else k.earned = (k.earned || 0) + gain;
  k.load -= n; if (!k.load) { k.src = null; k.lot = null; k.brd = null; } state.hudDirty = true;
}

// Zůstanou cestující sedět? Ano, když jejich město trasa ještě někde obsluhuje (přeskočená zastávka, příkaz „nevykládat“).
const staysOn = k => ordersOf(k).some(q => { const s = !q.dep && !q.nu && stationById(q.id); return !!s && stationTown(s) === k.dest; });
// Autobus na zastávce st (druhý konec trasy je other). Při příjezdu vystoupí cestující, kteří jedou sem,
// a zaplatí jízdné. Pak nastoupí lidé, kteří chtějí do města druhé zastávky. Nedoplněný autobus chvíli počká.
function busAtStop(k, st, other) {
  const o = curOrder(k) || {};
  if (k.at !== st.id) {   // právě přijel
    k.at = st.id; k.dwell = BUS_DWELL;
    const city = o.nu ? { n: 0 } : cityArrive(k, st, k.oi || 0, stationById, stationTown);   // jízda po městě (mhd.js)
    if (city.n) { pop(k, '+' + city.gain + ' ' + czk(), city.pct < 100 ? '#f0d35a' : undefined); state.money += city.gain; book('city', city.gain); k.earned = (k.earned || 0) + city.gain; k.carried = (k.carried || 0) + city.n; k.lastTrip = { n: city.n, gain: city.gain, days: Math.round(city.days * 10) / 10, pct: city.pct, city: true }; state.hudDirty = true; }
    if (!o.nu && k.load > cityLoad(k) && (k.dest === stationTown(st) || !staysOn(k))) {
      const inside = cityLoad(k); k.load -= inside;
      if (k.dest === stationTown(st)) {
        const dist = stDist(st, k.board || st), days = (k.trip || 0) / 20, ontime = PAX_ONTIME_DAYS + dist / PAX_ONTIME_SPEED;
        const f = Math.max(PAX_MIN_FACTOR, Math.min(1, ontime / Math.max(days, 0.01)));
        const mail = isMail(k), gain = Math.round(k.load * (flies(k) ? airFare(k, dist) : mail ? RATE.mailBase + RATE.mailTile * dist : RATE.paxBase + RATE.paxTile * dist) * f * (flies(k) || mail ? 1 : subRide(townAt(k.board), k.dest, orderTowns(k), false)));
        if (flies(k)) noteFlight(k, st, k.board, gain);
        if (gain) pop(k, '+' + gain + ' ' + czk(), f < 1 ? '#f0d35a' : undefined);
        state.money += gain; book(mail ? 'mail' : 'pax', gain); k.earned = (k.earned || 0) + gain;
        k.lastTrip = { n: k.load, gain, days: Math.round(days * 10) / 10, pct: Math.round(f * 100) };
        k.carried = (k.carried || 0) + k.load; if (k.dest < 0) castleArrived(k.dest, k.load); else { noteTown(stationTown(st), isMail(k) ? 'mail' : 'pax', k.load); if (!isMail(k)) castleWalk(st, k.load); }   // město dostalo návštěvníky (obsluha → růst)
      }
      k.load = inside; state.hudDirty = true;   // komu trasa jeho město už neobsluhuje, vystoupí bez placení
    }
  }
  if (!k.load) delete k.hop;
  if (o.nl) { k.at = null; advance(k); return; }   // příkaz „nenakládat“
  const dest = stationTown(other), pool = isMail(k) ? 'mail' : 'pax', on = k.load > cityLoad(k), foreign = on && k.dest !== dest;   // foreign: veze lidi jinam (přeskočená zastávka), další město se k nim nepřidá
  if (!foreign && k.load < capOf(k) && (dest !== null && dest !== stationTown(st) || cityBus(k))) notePickup(st, pool, k);   // hodnocení zastávky (stoprating.js)
  if (!foreign && dest !== null && dest !== stationTown(st) && st[pool] && st[pool][dest] && k.load < capOf(k)) {
    if (!k.load) k.trip = 0; if (!on) { k.board = { x: st.x, y: st.y }; k.dest = dest; }
    const n = Math.min(capOf(k) - k.load, st[pool][dest]);
    st[pool][dest] -= n; if (!st[pool][dest]) delete st[pool][dest];
    k.load += n; noteTown(stationTown(st), pool, n); state.hudDirty = true;   // město poslalo cestující (obsluha → růst)
  }
  if (cityBus(k) && cityBoard(k, st, k.oi || 0, stationById, stationTown, capOf(k))) state.hudDirty = true;
  if (k.load < capOf(k) && o.full && !foreign) { k.wait = 20; return; }   // čeká na plný vůz, dokud se nenaplní
  if (k.load < capOf(k) && k.dwell > 0) { k.dwell -= 20; k.wait = 20; return; }   // počká den, jestli nepřijdou další
  k.at = null; advance(k);
}


// ---- vlak: smíšené vagóny, jedno nádraží pro všechno ----
const trainSync = k => { k.load = trainLoad(k); };
const POOL = { pax: 'pax', mail: 'mail' };
// Co nádraží st (druhé nádraží trasy je other) vykládá: přijímá vagón druhu cargo?
function railAccepts(w, st) {
  if (CARGO[w.cargo]) return nearType(st, CARGO[w.cargo].to);
  return w.dest === stationTown(st);   // pax / pošta: jen do cílového města
}
// Může se na nádraží st naložit druh cargo (other = druhé nádraží trasy)?
function railLoadable(cargo, st, other) {
  if (CARGO[cargo]) return nearType(st, CARGO[cargo].from) && (!nearType(st, CARGO[cargo].to) || (!!other && other !== st && nearType(other, CARGO[cargo].to)));
  const a = stationTown(st), b = stationTown(other);
  return a !== null && b !== null && a !== b && !!st[cargo];   // pax / pošta: do města druhého nádraží
}
// Nabere do vagónu w zboží/cestující ze zdroje u nádraží st; vrací kolik naložilo.
function railLoad(w, st, other) {
  const room = wagonOf(w.cargo).cap - w.load; if (room <= 0) return 0;
  let n = 0;
  if (w.cargo === 'wood') {
    let best = null, most = 0;
    state.inds.lumber.forEach(m => { if (isNearOf(m, B.LUMBER, st) && state.bw[m.y][m.x] > most) { most = state.bw[m.y][m.x]; best = m; } });
    if (best) { n = Math.min(room, most); state.bw[best.y][best.x] -= n; if (n > 0 && !w.load) { w.src = st.id; w.brd = st.id; w.lot = null; } }
  } else if (SOURCE[w.cargo]) {
    const m = topSource(w.cargo, st), fld = SOURCE[w.cargo][2];
    if (m && m[fld] > 0) { n = Math.min(room, m[fld]); m[fld] -= n; }
    if (n > 0 && !w.load) { w.src = st.id; w.brd = st.id; w.lot = null; }
  } else {   // pax / mail
    const dest = stationTown(other), pool = st[w.cargo];
    if (pool && pool[dest] > 0) {
      n = Math.min(room, pool[dest]); pool[dest] -= n; if (!pool[dest]) delete pool[dest];
      if (!w.load) { w.trip = 0; w.board = { x: st.x, y: st.y }; } w.dest = dest;
      noteTown(stationTown(st), w.cargo, n);
    }
  }
  if (n > 0) { w.load += n; state.hudDirty = true; }
  return n;
}
// Pro dotace (subsidy.js): město, kde se nastupovalo, a města jízdního řádu.
const townAt = b => { const s = b && state.stations.find(q => q.x === b.x && q.y === b.y); return s ? stationTown(s) : null; }, orderTowns = k => new Set(ordersOf(k).map(o => { const s = stationById(o.id); return s ? stationTown(s) : null; }));
// Vyloží vagón w na nádraží st (platí se; zboží se předá podniku nebo městu).
function railUnload(k, w, st) {
  const n = Math.min(w.load, sinkRoom(w.cargo, st)); let gain = 0;
  if (w.cargo === 'pax' || w.cargo === 'mail') {
    const dist = stDist(st, w.board || st), days = (w.trip || 0) / 20, ontime = PAX_ONTIME_DAYS + dist / PAX_ONTIME_SPEED, f = Math.max(PAX_MIN_FACTOR, Math.min(1, ontime / Math.max(days, 0.01)));
    gain = Math.round(n * (w.cargo === 'mail' ? RATE.mailBase + RATE.mailTile * dist : RATE.paxBase + RATE.paxTile * dist) * f * (n && w.cargo === 'pax' ? subRide(townAt(w.board), stationTown(st), orderTowns(k), true) : 1));
    if (stationTown(st) < 0) castleArrived(stationTown(st), n); else { noteTown(stationTown(st), w.cargo, n); if (w.cargo === 'pax') castleWalk(st, n); } k.carried = (k.carried || 0) + n;
  } else {
    const a = stationById(w.src), dist = a ? stDist(a, st) : 30;   // od zastávky, kde se vagón nakládal
    gain = Math.round(n * RATE[RATE_KEY[w.cargo] || w.cargo] * FREIGHT_DIST(dist));
    if (CARGO[w.cargo].to === 'town') { const town = townOfStop(st); if (town) noteTown(town.id, w.cargo, n); }
    deliver(w.cargo, st, n);
  }
  if (gain) { state.pops.push({ x: k.x, y: k.y, t: 0, text: '+' + gain + ' ' + czk() }); state.money += gain; book(w.cargo, gain); if (w.lot && w.cargo !== 'pax' && w.cargo !== 'mail') shareEarn(k, w, gain, st); else k.earned = (k.earned || 0) + gain; }
  w.load -= n; if (!w.load) { w.src = null; w.lot = null; w.brd = null; } state.hudDirty = true;
}
// Má vlak na nádraží st ještě naložené jaderné palivo, které elektrárna teď nevezme? Platí jen pro palivo, ostatní zboží jezdí dál jako dřív.
const fuelWaits = (k, st, act) => act !== 'drop' && !(curOrder(k) || {}).nu && effWagons(k).some(w => w.cargo === 'fuel' && w.load > 0 && railAccepts(w, st));
// Vlak na nádraží st: vyloží, co tu platí, naloží, co tu je, a odjede, až je hotovo (nebo čeká na plný náklad).
function trainAtStop(k, st, other) {
  const o = curOrder(k) || {}, ws = effWagons(k), act = actOf(k), isFr = w => w.cargo !== 'pax' && w.cargo !== 'mail';
  // smí vagón w na tomto nádraží nakládat? (příkaz „složit“ nenakládá, „naložit ze skladu“ nakládá vždy)
  const canLoad = w => o.nl || !isFr(w) && w.load > 0 && w.dest !== stationTown(other) ? false : isFr(w) && act === 'drop' ? false : isFr(w) && act === 'pick' ? true : !railAccepts({ cargo: w.cargo, dest: stationTown(other) }, st) && railLoadable(w.cargo, st, other);
  if (k.at !== st.id) {   // právě přijel
    k.at = st.id; k.dwell = BUS_DWELL; k.ldw = 0;
    const route = ordersOf(k).filter(q => !q.dep && !q.nu).map(q => stationTown(stationById(q.id) || st));   // města na trase
    if (!o.nu) ws.forEach(w => { if (w.load > 0 && isFr(w) && act === 'drop') dropToStock(k, w, st, w.load); else if (w.load > 0 && railAccepts(w, st)) railUnload(k, w, st); else if (w.load > 0 && (w.cargo === 'pax' || w.cargo === 'mail') && !route.includes(w.dest)) w.load = 0; });
  }
  if (k.hop && !trainLoad(k)) delete k.hop;
  ws.forEach(w => { if (w.load < wagonOf(w.cargo).cap && canLoad(w)) { notePickup(st, w.cargo, k); if (isFr(w) && act === 'pick') pickFromStock(w, w.cargo, wagonOf(w.cargo).cap - w.load, st); else railLoad(w, st, other); } });
  trainSync(k);
  if (fuelWaits(k, st, act)) {   // plný sklad paliva: vlak tu počká a dokládá, jak palivo ubývá, místo aby s nákladem jezdil dokola
    ws.forEach(w => { if (w.cargo === 'fuel' && w.load > 0 && sinkRoom('fuel', st) > 0) railUnload(k, w, st); }); trainSync(k); if (fuelWaits(k, st, act)) { k.wait = 20; return; }
  }
  const L = ws.filter(canLoad), full = L.every(w => w.load >= wagonOf(w.cargo).cap);
  const wait = o.full && !(k.hop && act === 'pick');   // hop: po přeskočení veze náklad odjinud, k němu se ze skladu nic přidat nemusí
  const frL = L.filter(w => w.cargo !== 'pax' && w.cargo !== 'mail'), peL = L.filter(w => w.cargo === 'pax' || w.cargo === 'mail');
  let ready = !L.length || full;
  if (!ready && !wait) ready = (!frL.length || ((frL.reduce((a, w) => a + w.load, 0) > 0 || peL.length) && (k.ldw || 0) >= LOAD_WAIT_DAYS)) && (!peL.length || k.dwell <= 0);
  if (ready) { k.at = null; advance(k); k.ldw = 0; return; }
  if (frL.length || peL.length) { k.ldw = (k.ldw || 0) + 1; if (k.dwell > 0) k.dwell -= 20; }
  k.wait = 20;
}
export function trainStatus(k) {
  if (!wagCount(k)) return 'lokomotiva bez vagónů';
  const st = curStop(k), cargo = {};
  wagList(k).forEach(w => { if (w.load > 0) cargo[w.cargo] = (cargo[w.cargo] || 0) + w.load; });
  const what = Object.entries(cargo).map(([c, n]) => (CARGO_NAME[c] || c) + ' ' + n).join(', ') || 'prázdný';
  if (k.at && st && fuelWaits(k, st, actOf(k))) return st.name + ': ☢️ <b>čeká, až bude v elektrárně místo na palivo</b> (' + what + ')';
  return k.at ? ((stationById(k.at) || {}).name || 'na nádraží') + ': nakládá / vykládá (' + what + ', ' + trainLoad(k) + '/' + capOf(k) + ')' : 'jede → ' + (st ? st.name : '?') + ' (' + what + ')';
}

// Stopa lokomotivy (poslední polohy): vagóny jedou po ní. Neukládá se (není vyčíslitelná při načtení hry, vagóny se při jízdě srovnají).
export function trail(k) {
  if (!k.hist) Object.defineProperty(k, 'hist', { value: [], writable: true, enumerable: false });
  const h = k.hist, l = h[h.length - 1];
  if (!l || Math.hypot(l.x - k.x, l.y - k.y) > 0.05) { h.push({ x: k.x, y: k.y }); if (h.length > 420) h.shift(); }
}
// Kolona: auto čeká, když je těsně před ním (těsně za jeho nárazníkem, ve stejném pruhu a stejným směrem) jiné auto nebo autobus.
export const LANE = 0.15;   // auto jede o tolik polí vpravo od středu silnice
export const laneOf = k => { const t = k.side || 0; return LANE * (1 - 2 * t * t * (3 - 2 * t)); };   // při předjíždění (overtake.js) vlevo = záporné
export const lenOf = k => ((modelOf(k) || {}).len || (k.type === 'bus' ? 10 : 7.2)) / 12;   // délka auta v polích (len v eras.js = délka 3D modelu v metrech)
const bothLanes = (k, v) => { const e = k.path[k.path.length - 1]; return parked(v) && !(v.broken > 0) && !!e && Math.hypot(e.x - v.x, e.y - v.y) > 0.6 && (inYard(Math.round(v.x), Math.round(v.y)) || carsNear(k).some(w => w !== k && w !== v && parked(w) && !isTrain(w) && Math.abs(w.x - v.x) < 0.6 && Math.abs(w.y - v.y) < 0.6)); };
const THROUGH_MAX = 160;   // kdo jen projíždí kolem zastávky, kde stojí auta v obou pruzích, čeká kratší dobu než ten, kdo v ní chce zastavit
const QUEUE_MAX = 800, HEAD_MAX = 200, FACE_V = [[1, 0], [0, 1], [-1, 0], [0, -1]];
// Nejbližší odbočení na trase (do 2 polí): roh { x, y }, směr za ním a vzdálenost k němu; null = jede se rovně.
function turnAhead(k) {
  let x = k.x, y = k.y, s = 0; for (let i = 0; i < k.path.length - 1 && s < 2; i++) {
    const c = k.path[i], n = k.path[i + 1], f = FACE_V.findIndex(q => q[0] === n.x - c.x && q[1] === n.y - c.y); s += Math.hypot(c.x - x, c.y - y); x = c.x; y = c.y; if (f >= 0 && f !== k.face) return { x, y, s, face: f };
  }
  return null;
}
// Auta ve čtvercích 8 × 8 polí na dobu jednoho kroku (simStep): kolona se dívá jen do sousedních čtverců, ne na všechna vozidla na mapě. Pořadí zůstává jako v state.trucks.
const CELL = 8, NONE = []; let cells = null, around = new Map();
export function carGrid(on) { cells = on ? new Map() : null; around.clear(); if (on) state.trucks.forEach((v, i) => { if (!v.out || v.air || v.ship || v.boat || v.heli || isTrain(v)) return; const c = Math.floor(v.y / CELL) * 4096 + Math.floor(v.x / CELL), l = cells.get(c); l ? l.push([i, v]) : cells.set(c, [[i, v]]); }); }
function carsNear(k) {
  if (!cells) return state.trucks; const cx = Math.floor(k.x / CELL), cy = Math.floor(k.y / CELL), id = cy * 4096 + cx; let l = around.get(id); if (l) return l;
  l = []; for (let y = cy - 1; y <= cy + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) l.push(...(cells.get(y * 4096 + x) || NONE)); l.sort((a, b) => a[0] - b[0]); around.set(id, l = l.map(q => q[1])); return l;
}
function blockedAhead(k, see) {   // see.gap, see.v = mezera k nejbližšímu vozidlu vpředu (do 3 polí) a jeho rychlost, aby auto včas přibrzdilo
  const [fx, fy] = FACE_V[k.face || 0], turn = turnAhead(k); let hit = null;
  for (const v of carsNear(k)) {
    if (v === k || !v.out || v.air || v.ship || v.heli || isTrain(v) || apart(k, v)) continue; 
    if (offRoad(v)) { const q = freeAhead(k, v); if (q) { if (q.gap < see.gap) { see.gap = q.gap; see.v = q.v; see.lead = null; } if (q.gap <= 0 && !hit) hit = v; } continue; }   // auto mimo trasu (drive.js) překáží, jen když zasahuje do pruhu, kudy k pojede
    if (v.face === ((k.face || 0) + 2) % 4) {   // protijedoucí překáží, jen když jeden z nich předjíždí
      if (Math.abs(1 - (k.side || 0) - (v.side || 0)) >= 0.5) continue; const x = v.x - k.x, y = v.y - k.y, al = x * fx + y * fy; if (al < 0.05 || al > 4 || Math.abs(-x * fy + y * fx) >= 0.3) continue;
      const gap = al - (lenOf(k) + lenOf(v)) / 2 - 0.3; if (gap < see.gap) { see.gap = gap; see.v = 0; } if (gap <= 0 && !hit) { hit = v; see.head = true; } continue;
    }
    if (v.face === k.face && (k.pass ? !(v.side > 0.5) : Math.abs((k.side || 0) - (v.side || 0)) >= 0.5)) continue;   // jede druhým pruhem, nebo ho k právě předjíždí
    if (v.face !== k.face) {   // za rohem, kam auto právě odbočí, jede jiné stejným směrem: vzdálenost se měří po silnici
      if (!turn || v.face !== turn.face || (parked(v) && besideFree(k, v, lenOf(k) + lenOf(v)))) continue; const [gx, gy] = FACE_V[turn.face], ax = v.x - turn.x, ay = v.y - turn.y, on = ax * gx + ay * gy; if (on < -1 || on > 2 || Math.abs(-ax * gy + ay * gx) >= 0.3 || (on < 0.05 && -on >= turn.s)) continue;
      let gap = turn.s + Math.max(0, on) - (lenOf(k) + lenOf(v)) / 2 - 0.12;   // kdo jede rovně a je k rohu blíž, projede první
      if (turn.face === ((k.face || 0) + 1) % 4 && on - lenOf(v) / 2 < 0.26) gap = Math.min(gap, turn.s - lenOf(k) / 2 - 0.26);   // vpravo se roh řeže: dokud v křižovatce trčí něčí záď, počká auto před ní
      if (gap < see.gap) { see.gap = gap; see.v = v.v || 0; } if (gap <= 0 && !hit) hit = v; continue;
    }
    const rx = v.x - k.x, ry = v.y - k.y; if (Math.abs(rx) > 3 || Math.abs(ry) > 3) continue;
    const along = rx * fx + ry * fy, across = Math.abs(-rx * fy + ry * fx);
    if (across >= 0.3 || !(along > 0.05 || (along > -0.05 && v.id < k.id))) continue;   // i při stejné poloze (výjezd z depa) vpředu jede vozidlo s nižším číslem
    let gap = along - (lenOf(k) + lenOf(v)) / 2 - 0.12; const wide = gap - ROOM + 0.12;
    if (!k.drive && wide > (k.v || 0) ** 2 * 150 - 0.05 && parked(v)) gap = wide;   // větší odstup na vybočení, jen když se do něj stihne plynule dobrzdit
    if (gap < see.gap) { see.gap = gap; see.v = v.v || 0; see.lead = v; }
    if (gap <= 0 && !hit) hit = v;
  }
  return hit;
}
// Jeden krok auta (volá se opakovaně z herní smyčky).

// ---- letadlo (air.js: dráha letu) ----
const airStation = h => state.stations.find(s => s.air && s.x === h.x && s.y === h.y);   // letiště = osobní zastávka na místě hangáru
// Koupí letadlo v hangáru letiště d (model, který se tam v tomto roce prodává; model m zadává jen Testovací svět).
export function buyPlane(d, m = d && d.air ? planeFor(d, currentYear()) : null) {
  if (!d || !d.air) return 'Letadlo koupíš na <b>letišti</b>.';
  if (!m) return 'Letadla ještě nelétají (od roku ' + AIR_YEAR + ').';
  const price = modelPrice(m);
  if (state.money < price) return 'Letadlo stojí ' + price + ' ' + czk() + ', nemáš dost peněz.';
  spend(price, d.x, d.y, false, 'vehicles');
  const g = airGeom(d, -1), k = { id: state.nextTruckId++, type: 'bus', air: true, model: m.id, cargo: null, x: g.park.x, y: g.park.y, z: 0, hd: 0, path: [], fp: [], orders: [], oi: 0, load: 0, wait: 0, face: 0,
    out: false, returning: false, home: { x: d.x, y: d.y }, loc: undefined, built: state.day, price, v: 0, odo: 0, driven: 0, earned: 0, costs: 0, cond: 100, broken: 0, breaks: 0, service: false };
  resolveOrders(k); state.trucks.push(k);
  return 'Letadlo <b>' + k.id + '</b> (' + m.name + ') koupeno a stojí v hangáru. ' + (m.big ? 'Potřebuje <b>velké letiště</b> i v cíli. ' : '') + 'Postav druhé letiště, nastav mu trasu a pošli ho na cestu.';
}
// Proč letadlo nemůže na trasu (null = může): málo letišť, nebo velké letadlo mezi malými letišti.
export function planeProblem(k) {
  const all = state.stations.filter(s => s.air), ok = all.filter(s => canLand(k, modelOf(k), s)), o = ordersOf(k).map(q => stationById(q.id)).filter(Boolean), bad = o.find(s => !ok.includes(s));
  if (bad) return modelOf(k).name + ' na <b>' + bad.name + '</b> nepřistane: velké letadlo potřebuje <b>velké letiště</b>. Změň trasu.';
  if (ok.length < 2) return modelOf(k).big && all.length > 1 ? modelOf(k).name + ' potřebuje <b>velké letiště na obou koncích</b> trasy. Postav druhé, nebo kup menší letadlo.' : 'Letadlo potřebuje aspoň dvě letiště v různých městech.';
  if (new Set(o).size < 2) return 'Letadlo potřebuje v trase aspoň dvě různá letiště – změň příkazy.';
  return null;
}
// Jeden krok letadla. Pohyb a čekání na dráhu řídí airtraffic.js, tady jen nakládka na stání a rozhodnutí, kam letět.
function stepPlane(k) {
  const m = modelOf(k), home = airStation(k.home);
  if (!home) { k.wait = 20; return; }   // starý hangár bez letiště: letadlo počká
  if (k.drive && k.drive.fly && flyStep(k)) return;   // řídí hráč (fly.js)
  const nextAir = () => { resolveOrders(k); const s = curStop(k); return s && s.air && canLand(k, m, s) ? s : null; };
  const target = stationById(k.toId); if (k.ph === 'cruise' && !k.returning && target) { const s = curStop(k); if (s && s.air && s !== target && canLand(k, m, s)) k.toId = null; }   // trasa se za letu změnila: letí jinam
  const moving = airStep(k, m, home, nextAir);
  if (k.parked) { toHangar(k, home); k.load = 0; k.at = null; k.out = false; k.returning = false; state.hudDirty = true; state.redraw = true; return; }
  if (moving) return;
  if (k.returning && k.load && stationById(k.apt) === home) { k.load = 0; k.at = null; }
  if (k.wait > 0) { k.wait--; if (k.dep == null) return; if (k.wait > 0) return; }
  const here = stationById(k.apt) || home; k.loc = here.id;
  if (k.returning) return void departTo(k, m, here, home);
  if (planeProblem(k)) { k.wait = 20; k.dep = null; return; }   // bez trasy stojí na letišti a nevzlétne
  resolveOrders(k);
  const st = curStop(k);
  if (!st || !st.air || !canLand(k, m, st)) { k.wait = 20; k.dep = null; return; }
  if (st.id !== here.id) return void departTo(k, m, here, st);   // naloženo (nebo se změnila trasa): odlétá, až bude volno
  if (k.at === st.id && mustHurry(k, st)) { k.at = null; advance(k); }   // nad letištěm někdo dlouho krouží a není kde stát: odletí i nenaplněné
  else busAtStop(k, st, nextStop(k) || st);
  const to = curStop(k); if (to && to.air && to.id !== here.id) { k.wait = 0; departTo(k, m, here, to); }
}
// Příkaz „do depa na servis“: jen když je potřeba (stav pod ORDER_SERVICE), nebo pokaždé. Jinak se přeskočí.
function depotOrder(k) {
  const o = curOrder(k); if (!o || !o.dep || k.returning || k.service || k.back || k.drive || !hasRoute(k)) return;
  if (!(k.skipService > state.day) && (o.dep === 'always' || (k.cond ?? 100) < ORDER_SERVICE)) k.service = true; else advance(k);
}
const depotDone = k => { if ((curOrder(k) || {}).dep && !isBuoy(curOrder(k))) advance(k); };
// Vozidlo stojí na zastávce svého příkazu: nakládka, vykládka, překládka.
// Auto k čeká na zastávce st na zboží a jiné sem veze náklad, ale nemá kam zajet: k uvolní místo, objede kousek silnice a zařadí se znovu (příkaz se nemění). Jinak by třeba auta na ocel nepustila k huti rudu a uhlí.
const DETOUR = 7, brings = (w, st) => w.out && w.load > 0 && !isTrain(w) && !isPlane(w) && !isHeli(w) && !isShip(w) && !isPax(w) && !toSource(w) && (curOrder(w) || {}).id === st.id;
function giveWay(k, st) {
  if (isShip(k) || !stopTiles(st).every(q => busyAt(null, q) >= PER_TILE)) return;
  if (!state.trucks.some(w => w !== k && brings(w, st) && w.path.length && !w.v && (w.queue || 0) > 0 && Math.abs(w.x - k.x) + Math.abs(w.y - k.y) < DETOUR + 6)) return;
  const to = nextStop(k), rx = Math.round(k.x), ry = Math.round(k.y), p = to && to.id !== st.id && routeToStation(k, to, rx, ry).path; if (!p || p.length < 3) return;
  k.path = setOut(k, p.slice(0, Math.min(DETOUR, p.length - 1)), 0); k.wait = 0;
}
function serveStop(k, st) {
  if (isTrain(k)) trainAtStop(k, st, nextStop(k) || st);
  else if (isPax(k)) busAtStop(k, st, nextStop(k) || st);
  else if (actOf(k) === 'drop') { if (k.load > 0) dropToStock(k, k, st, k.load); k.ldw = 0; advance(k); }   // překládka: náklad do skladu zastávky
  else if (toSource(k)) {   // nakládka: doplňuje se, dokud není plno; po LOAD_WAIT_DAYS dnech odjede aspoň s tím, co má
    if (actOf(k) === 'pick') notePickup(st, k.cargo, k), pickFromStock(k, k.cargo, capOf(k) - k.load, st); else loadAt(k, st);   // „naložit ze skladu“ nebo ze zdroje u zastávky
    if (k.load >= capOf(k) || (!(curOrder(k) || {}).full && k.load > 0 && (k.ldw || 0) >= (isShip(k) ? SHIP.wait : LOAD_WAIT_DAYS))) { advance(k); k.ldw = 0; state.hudDirty = true; }   // full: čeká, dokud není plno
    else { if (k.load > 0) k.ldw = (k.ldw || 0) + 1; k.wait = 20; giveWay(k, st); }
  }
  else { unload(k, st); advance(k); }   // vykládka (nebo zastávka, kde není co dělat): jede dál
}
// ---- loď (ships.js: voda, cesta a plavba) ----
export const shipModel = pax => newestIn(currentYear(), pax ? 'shipPax' : 'ship');   // co se dnes prodává
// Koupí loď v přístavu d: cargo = druh zboží, nebo 'pax' (osobní loď).
export function buyShip(d, cargo) {
  const st = d && d.port && shipHome(d), pax = cargo === 'pax', m = shipModel(pax);
  if (!st) return 'Loď koupíš v <b>loděnici</b> nebo v <b>přístavu</b>.';
  if (!m) return 'Takovou loď ještě nikdo nestaví.';
  const price = modelPrice(m); if (state.money < price) return 'Loď stojí ' + price + ' ' + czk() + ', nemáš dost peněz.';
  spend(price, d.x, d.y, false, 'vehicles');
  const k = { id: state.nextTruckId++, type: pax ? 'bus' : 'truck', ship: true, model: m.id, cargo: pax ? null : cargo, x: st.dock.x, y: st.dock.y, hd: 0, path: [], orders: [], oi: 0, load: 0, wait: 0, face: 0,
    out: false, returning: false, home: { x: d.x, y: d.y }, built: state.day, price, v: 0, odo: 0, driven: 0, earned: 0, costs: 0, cond: 100, broken: 0, breaks: 0, service: false };
  resolveOrders(k); state.trucks.push(k); const bad = shipReady(k);
  return '<b>' + vehName(k) + '</b> (' + m.name + ') koupena a kotví v ' + (st.yard ? 'loděnici' : 'přístavu') + '. ' + (bad || 'Trasa: <b>' + ordersOf(k).map(o => stationById(o.id).name).join(' → ') + '</b> (jde změnit). Pošli ji na cestu.');
}
// Proč loď nemůže vyplout (null = může).
export function shipReady(k) {
  if (!shipHome(k.home)) return 'Přístav nebo loděnice téhle lodi už nestojí.';
  const o = ordersOf(k).map(q => stationById(q.id)).filter(Boolean); if (o.length < 2) return 'Postav dva přístavy na stejné vodě a nastav lodi trasu.';
  return shipProblem(o) || shipProblem([shipHome(k.home), ...o]);
}
function shipStatus(k) {
  const st = portAhead(k), what = isBus(k) ? (k.load || 0) + ' ' + people(k.load || 0) : cargoName(k) + ' ' + (k.load || 0) + '/' + capOf(k), here = st && k.moor === st.id && !k.path.length;
  if (noTrip(k)) return '🕓 čeká na trasu';
  if (!k.out) return '🔴 kotví v ' + (homeWord(k.home) === 'loděnice' ? 'loděnici' : 'přístavu') + (k.lost ? ' (chybí jí přístav)' : '');
  if (k.noRoute) return '<b>nemá kudy plout</b> – přístavy nespojuje voda';
  if (k.lift === 2 && !k.v) return lockBusy(k) ? '⚓ proplouvá zdymadlem' : '⚓ čeká u zdymadla';
  if (k.lift && !k.v) return '⚓ čeká, až se zvedne most';
  if (k.anchor && !k.v) return '⚓ čeká na místo u mola';
  if ((k.queue || 0) > 0 && !k.v) return '⚓ čeká za jinou lodí';
  if (k.service) return '🔧 pluje do loděnice'; if (k.returning) return '🔴 vrací se do ' + homeWord(k.home);
  if (!hasRoute(k)) return k.berth && !k.path.length ? '⚓ kotví, nemá trasu' : '🧭 pluje zakotvit, nemá trasu';
  return !st ? 'čeká na přístavy' : here ? 'u mola ' + st.name + ': ' + (isBus(k) ? 'nastupují lidé (' + (k.load || 0) + '/' + capOf(k) + ')' : (toSource(k) ? 'nakládá ' : 'vykládá ') + what) : 'pluje → ' + st.name + ' (' + (k.load ? what : 'prázdná') + ')';
}
// Jeden krok lodi.
function stepShip(k) {
  passBuoys(k); const home = shipHome(k.home), ask = orderAhead(k), target = k.returning ? home : k.service || ask && ask.dep ? yardFor(k) : portAhead(k);
  if (k.path.length) { sail(k, modelOf(k), target || null); return; }
  k.v = 0; const here = dockOf(k.x, k.y); if (here) { moorShip(k, here); settleShip(k, here); }
  if (k.wait > 0) { k.wait--; return; }
  if (!k.returning) resolveOrders(k);
  if (!k.returning && !k.service && (k.cond ?? 100) < SERVICE_AT && !(k.skipService > state.day) && yardFor(k)) k.service = true;   // zarostlá loď zajede do loděnice sama
  if (!isBuoy(curOrder(k))) depotOrder(k);
  if (!k.returning && !k.service && !hasRoute(k)) {   // bez trasy jen odpluje stranou a kotví u břehu, ať nezabírá molo
    if (k.berth && k.moor && nearBridge(k.berth.x, k.berth.y)) { const a = anchorSpot(k); if (a && !nearBridge(a.x, a.y)) delete k.berth; }   // u nového mostu nekotví
    const b = k.berth; if (b && Math.hypot(k.x - b.x, k.y - b.y) < 1e-3) { k.moor = 'kotva'; const l = b.land, f = (v, w) => v + Math.max(-0.012, Math.min(0.012, w - v)); k.ox = f(k.ox || 0, l[0] * 0.22); k.oy = f(k.oy || 0, l[1] * 0.22); return; }
    const a = anchorSpot(k), p = a && waterPath(Math.round(k.x), Math.round(k.y), a.x, a.y); if (p && p.length) { k.berth = a; k.path = p; } else k.wait = 40; return;
  }
  delete k.berth;
  const st = k.returning ? home : k.service ? yardFor(k) : portAhead(k), leg = !k.returning && !k.service && isBuoy(curOrder(k)) && (orderAhead(k) || {}).dep;   // leg: za bójkami je servis, zatím jen k nim
  if (k.service && !k.returning && !st) { k.service = false; k.skipService = state.day + 30; delete k.swap; depotDone(k); return; }   // loděnice zmizela
  if (!leg && (!st || !st.port)) { k.wait = 20; return; }
  if (!leg && here === st && !isBuoy(k.returning || k.service ? null : curOrder(k))) {
    k.noRoute = false;
    if (st.yard) { if (k.swap) swapNow(k); repairTruck(k); if (!k.returning) { k.service = false; depotDone(k); k.wait = 40; return; } }
    if (!k.returning) return serveStop(k, st);
    if (isPax(k)) k.load = 0;
    k.at = null; k.moor = null; k.out = false; k.returning = false; state.hudDirty = true; state.redraw = true; return;
  }
  const p = seaRoute(k, leg ? null : st.dock); k.noRoute = !p; if (p) k.path = p.length || leg ? p : [{ x: st.dock.x, y: st.dock.y }]; else k.wait = 40;   // prázdná cesta = loď je na poli doku, jen ne přesně uprostřed
}
// ---- trasa vozidla (pole od polohy k cíli) ----
const isAt = (o, q) => !!q && ((q.x === o.x && q.y === o.y) || (!!o.more && o.more.some(p => p.x === q.x && p.y === q.y))), inBld = o => (x, y) => isAt(o, state.org[y][x]);   // pole patří budově (depu, zastávce) o
// Vlak se vyhýbá protisměru jednosměrných semaforů; když jinudy cesta nevede, vezme i takovou (a před semaforem zůstane stát). S avoid jen povolenou cestou.
const ways = (k, avoid) => { const g = isTrain(k) ? oneWayGate() : null; return g && !avoid ? [g, null] : [g]; };
// Nová trasa auta: když stojí mimo střed pole a má odbočit, dojede nejdřív na střed (ne šikmo přes trávu); když se vrací, rozjíždí se z místa.
function setOut(k, p, v0) {
  k.v = v0; if (isTrain(k)) return turnTrain(k, p); const g = p[0]; if (!g) return p; const x = Math.round(k.x), y = Math.round(k.y), f = FACE_V[k.face || 0];
  if (Math.abs(g.x - k.x) > 1e-3 && Math.abs(g.y - k.y) > 1e-3) p.unshift({ x, y }); if ((p[0].x - k.x) * f[0] + (p[0].y - k.y) * f[1] < -1e-3) k.v = 0; return p;
}
function routeHome(k, rx, ry, avoid) {
  for (const g of ways(k, avoid)) { const path = bfs(rx, ry, inBld(k.home), isTrain(k), avoid, isElectric(k) && isWired(rx, ry), g); if (path) return { path }; }   // elektrická bez troleje pod sebou dojede do depa na setrvačnost (pomalu)
  return { path: null };
}
// Trasa do zastávky st: { path, resv: zamluvená kolej širokého nádraží, full: všechny koleje jsou obsazené }.
function routeToStation(k, st, rx, ry, avoid) {
  if (!isTrain(k) && !avoid && isStationBld(state.bld[ry][rx])) { const s = stationAtTile(rx, ry), f = s && s !== st && s.more && fullTiles(k, s); if (f) { const p = routeToStation(k, st, rx, ry, f); if (p.path) return p; } }   // z velké zastávky vyjíždí kolem obsazených polí
  if (st.more && !isTrain(k)) return { path: pickStand(k, st, rx, ry, (to, from, av, gate) => bfs(from.x, from.y, to, false, av || avoid, false, gate || null)) };   // rozšířená zastávka: nejvolnější pole (stands.js)
  const inSt = inBld(st), rail = isTrain(k), elec = isElectric(k), wide = rail && (st.tracks || 1) > 1;   // wide: nádraží s víc kolejemi, vlak jede na volnou kolej
  for (const g of ways(k, avoid)) {
    let p = bfs(rx, ry, wide ? (x, y) => inSt(x, y) && !trackBusy(st, trackOf(st, x, y), k) : inSt, rail, avoid, elec, g), wait = false;
    if (!p && wide && (p = bfs(rx, ry, inSt, true, avoid, elec, g))) { if (!avoid && !oneWayRoute(p)) return { path: null, full: true }; wait = true; }   // po jednosměrné trati vlak vyjede a na volnou kolej počká až před semaforem u nádraží (nikomu nestojí v protisměru)
    if (!p) continue;
    const e = p.length ? p[p.length - 1] : { x: rx, y: ry }, row = rail ? trackOf(st, e.x, e.y) : 0;
    if (rail && st.len > 1) {   // vlak dojede až na opačný konec nástupiště, aby se celý vešel
      const ay = st.axis === 'y', first = (ay ? e.y - st.y : e.x - st.x) === 0;
      for (let i = 1; i < st.len; i++) { const j = first ? i : st.len - 1 - i; p.push(ay ? { x: st.x + row, y: st.y + j } : { x: st.x + j, y: st.y + row }); }
    }
    return { path: p, resv: wide && !wait ? { id: st.id, row } : null };   // kolej je pro tento vlak zamluvená
  }
  return { path: null };
}
// Auto mířící do rozšířené zastávky přejede na volnější pole, když je to, kam jede, plné. Směr jízdy se přitom nemění.
function restand(k) {
  if (k.ug || isTrain(k) || k.drive || k.returning || k.service || k.pass || k.side || !k.path.length || !hasRoute(k)) return; const st = curStop(k), e = k.path[k.path.length - 1]; if (!st || !st.more || !isAt(st, e) || busyAt(k, e) < PER_TILE) return;
  const rx = Math.round(k.x), ry = Math.round(k.y), p = routeToStation(k, st, rx, ry).path; if (!p || !p.length) return; const z = p[p.length - 1]; if ((z.x === e.x && z.y === e.y) || busyAt(k, z) >= PER_TILE) return;
  const g = k.path[0], mid = Math.hypot(k.x - rx, k.y - ry) > 0.02; if (mid && (p[0].x !== g.x || p[0].y !== g.y) && !(g.x === rx && g.y === ry)) return; k.path = mid && g.x === rx && g.y === ry ? [g, ...p] : p;
}
// Jiná trasa vlaku k tam, kam právě jede (volá traffic.js, když je původní cesta obsazená).
export function trainRoute(k, avoid) {
  if (k.ug && wayOut(k)) return null;
  const rx = Math.round(k.x), ry = Math.round(k.y);
  if (k.returning || k.service) return routeHome(k, rx, ry, avoid);
  const st = hasRoute(k) && curStop(k); return st ? routeToStation(k, st, rx, ry, avoid) : null;
}
// ---- volná jízda: vozidlo bez trasy (míň než dvě různé zastávky) si vybírá náhodné cíle na své síti ----
export const hasRoute = k => inTrip(k) > 1;
// Pole, kam dojede a kde může zastavit (ne na přejezdu, mostě, v tunelu ani v budově), od nejbližších; stops = nádraží po cestě.
function roamSpots(k, rx, ry, max = 400, stops) {
  const out = [], rail = isTrain(k);
  bfs(rx, ry, (x, y) => {
    if (state.bld[y][x]) { const o = state.org[y][x], s = stops && o && state.stations.find(q => q.rail && q.x === o.x && q.y === o.y); if (s) stops.add(s); }
    else if (!state.bridge[y][x] && !state.tunnel[y][x] && !(state.road[y][x] && state.rail[y][x])) out.push({ x, y });
    return out.length >= max;
  }, rail, null, isElectric(k), ways(k)[0]);
  return out;
}
function roamStep(k, v0) {
  const rx = Math.round(k.x), ry = Math.round(k.y), here = state.org[ry][rx], stops = new Set();
  if (noCurrent(k, rx, ry)) return;
  const spots = roamSpots(k, rx, ry, 400, stops); let p = null;
  const st = [...stops].filter(s => !(here && here.x === s.x && here.y === s.y)); k.resv = null;
  if (st.length && Math.random() < 0.7) { const r = routeToStation(k, st[Math.floor(Math.random() * st.length)], rx, ry); if (r.path) { p = r.path; k.resv = r.resv; } }   // vlak se nejradši zastaví v nádraží
  if (!p && spots.length) { const q = spots[Math.floor(spots.length * (0.3 + 0.7 * Math.random()))]; p = bfs(rx, ry, (x, y) => x === q.x && y === q.y, isTrain(k), null, isElectric(k), ways(k)[0]); }
  if (!p || !p.length) { k.wait = 20; k.noRoute = true; return; }
  const e = p[p.length - 1]; k.roam = { x: e.x, y: e.y, tile: true }; k.path = setOut(k, p, v0); k.rsv = null; k.noRoute = false; k.noWire = false; k.at = null;
}
// Elektrický vlak bez troleje nebo bez proudu: true = dál se nejede (už je zařízeno, co s ním).
function noCurrent(k, rx, ry) {
  const elec = isElectric(k);
  if (elec && !isWired(rx, ry)) { k.returning = true; k.noWire = true; notify('⚡ <b>' + vehName(k) + '</b> zůstal bez troleje a pomalu dojíždí do depa. Doplň trolej (Železnice → ⚡).'); return true; }
  k.noPower = elec && !!state.bld[ry][rx] && unpowered(rx, ry); if (k.noPower) k.wait = 20;   // trolej nemá elektrárnu: z nádraží ani z depa se vlak nepustí (na trati pomalu dojede do nádraží, viz powerFactor, aby neblokoval ostatní)
  return k.noPower;
}
export function stepTruck(k) {
  if (!k.out) return;   // auto stojí v depu
  if (k.load > 0 && isPax(k)) k.trip = (k.trip || 0) + (isTrain(k) || flies(k) ? 1 : roadGrip());   // na sněhu cestující se zdržením počítají: čas jízdy běží pomaleji
  if (isTrain(k)) wagList(k).forEach(w => { if (w.load > 0 && (w.cargo === 'pax' || w.cargo === 'mail')) w.trip = (w.trip || 0) + 1; });   // jak dlouho už cestující jedou (20 kroků = 1 den)
  if (isPlane(k)) return stepPlane(k);
  if (isHeli(k)) return stepHeli(k, busAtStop, advance);
  if ((k.drive || k.back || k.sink) && driveStep(k)) return;   // řídí hráč z kabiny, auto se vrací na trasu, nebo se potápí (drive.js)
  if (isShip(k)) return stepShip(k);
  depotOrder(k);
  if (k.broken > 0) { k.broken--; k.v = 0; return; }   // porucha: auto stojí
  const v0 = k.v || 0;
  if (k.path.length) {
    if (state.deep || k.ug) dive(k, k.path[0]);   // tunel pod jinou cestou (deep.js)
    let see = null; const g = k.path[0], dx = g.x - k.x, dy = g.y - k.y, d = Math.hypot(dx, dy);
    if (d > 1e-3) {   // je-li cíl kroku (skoro) přesně tam, kde vozidlo stojí, směr se nemění (dřív se otočilo o 180° na jeden snímek – „blikání“)
      k.rot = Math.abs(dx) > 1e-3 && Math.abs(dy) > 1e-3 && Math.abs(Math.abs(dx) - Math.abs(dy)) < 1e-3 ? (dx * dy > 0 ? 45 : -45) : 0;   // šikmý krok (45°)
      const was = k.face || 0, to = Math.abs(dx) >= Math.abs(dy) - 1e-3 ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); if (to !== was && !isTrain(k) && (uTurnWaits(k, to) || turnHolds(k, to))) { k.v = 0; return; } k.face = to; if (k.face !== was && !isTrain(k)) turnPass(k, was, k.face);   // směr jízdy pro kreslení
    }
    if (!isTrain(k)) {   // auta jedou v koloně: za vozidlem, které je těsně před nimi ve stejném pruhu, počkají (kolona; po QUEUE_MAX krocích projedou, aby nikdy neuvázla)
      if (liftHolds(k)) { k.v = 0; k.queue = 0; return; }   // zvedací most je otevřený pro loď (lift.js)
      if (!k.ug && !g.u && gateHolds(k, lenOf(k))) { k.v = 0; k.queue = 0; return; }   // zavřené závory
      see = { gap: 9, v: 0 }; let blk = blockedAhead(k, see); if (see.lead && see.gap < 0.9 && !k.ug && startPass(k, see.lead, modelOf(k).speed * roadGrip())) { see = { gap: 9, v: 0 }; blk = blockedAhead(k, see); } if (see.gap > 8) see = null;
      k.gateQ = !!blk && !see.head && !blk.v && ((blk.gate || 0) > 0 || !!blk.lift || !!blk.gateQ);   // kolona před závorami čeká, dokud se neotevřou (nepočítá se do QUEUE_MAX). Protijedoucí u závor do kolony nepatří: kdo se s ním potká na zvedacím mostě, musí z něj odjet, jinak se most nikdy nezvedne
      if (k.gateQ) { k.v = 0; return; }
      if (blk && (k.queue || 0) < (see.head ? HEAD_MAX : bothLanes(k, blk) ? THROUGH_MAX : QUEUE_MAX)) { k.queue = (k.queue || 0) + 1; k.v = 0; if (k.queue % 60 === 0) restand(k); return; }
      if (!blk) k.queue = 0;
    }
    if (isTrain(k) && (depotBlocked(k) || signalHolds(k) || liftHolds(k))) { k.v = 0; return; }   // před vraty depa je jiný vlak, nebo semafor   // semafor: úsek za ním je obsazený jiným vlakem
    const br = state.bridge[Math.round(k.y)][Math.round(k.x)], up = !k.ug && !state.tunnel[Math.round(k.y)][Math.round(k.x)] && !br && groundAt(g.x + 0.5, g.y + 0.5) > groundAt(k.x + 0.5, k.y + 0.5) + 0.01;   // v tunelu se do kopce nezpomaluje
    const upF = isTrain(k) ? Math.max(0.25, UPHILL_SPEED - TRAIN_UPHILL_FULL * wagCount(k) / locoOf(k).power) : UPHILL_SPEED;   // vlak do kopce zpomalí tím víc, čím víc vagónů táhne
    const force = isElectric(k) ? isWired(Math.round(k.x), Math.round(k.y)) ? powerFactor(k) : 0.3 : evForce(k);
    const max = (isTrain(k) ? locoOf(k).speed : modelOf(k).speed) * (br ? bridgeType(br).speed : 1) * force * (up ? upF : 1) * (isTrain(k) ? 1 : roadGrip() * fuelForce(k));   // na dřevěném mostě a do kopce pomaleji
    const sp = k.v = driveSpeed(k, max, d, see, force);   // rozjezd, brzdění (motion.js)
    if (k.bat !== undefined) drain(k, Math.min(d, sp), up);   // baterie (ebus.js)
    if (!isTrain(k)) steerPass(k, sp);   // předjíždění (overtake.js)
    if (d <= sp) {
      k.x = g.x; k.y = g.y; k.path.shift(); k.odo = (k.odo || 0) + 1; k.driven = (k.driven || 0) + 1;   // ujeté pole (platí se v provozu)
      if (isTrain(k)) trail(k);
      if (k.path.length === 4 || k.path.length === 1) restand(k);   // blízko cíle se znovu podívá, kde je volno
      if (!isTrain(k) && !under(k)) roadPass(g.x, g.y);   // provoz silnici opotřebuje (upkeep.js)
      if (!isTrain(k) && !under(k) && state.hole[g.y][g.x]) { k.cond = Math.max(0, (k.cond ?? 100) - HOLE_DAMAGE); pop(k, '−' + HOLE_DAMAGE + ' % výmol', '#ffb35c'); }
    }
    else { k.x += dx / d * sp; k.y += dy / d * sp; if (isTrain(k)) trail(k); }
    return;
  }
  if (isTrain(k) && v0 > 0 && !(k.wait > 0)) { const c = nextCentre(k); if (c) { k.path = [c]; return; } }   // změna trasy za jízdy (trainturn.js)
  k.v = 0;   // auto stojí (nakládá, čeká, nebo nemá cestu)
  if (k.wait > 0) { k.wait--; return; }
  { const out = k.ug && wayOut(k); if (out) { k.path = out; return; } }
  if (!k.drive && !k.returning && !k.service && (k.cond ?? 100) < SERVICE_AT && !(k.skipService > state.day)) k.service = true;   // opotřebené auto samo zajede do servisu
  if (!k.drive && !k.returning && !k.service && wantsCharge(k)) k.service = k.chg = true;   // slabá baterie: jede se nabít do svého depa (ebus.js)
  if (k.returning || k.service) {   // cesta zpět do depa (na parkování nebo do servisu)
    const rx = Math.round(k.x), ry = Math.round(k.y), o = state.org[ry][rx], h = k.home;
    if (o && o.x === h.x && o.y === h.y) {
      if (k.swap) swapNow(k);   // objednaná výměna za nový model (swap.js)
      if (!k.chg || (curOrder(k) || {}).dep || (k.cond ?? 100) < EV.repairAt) repairTruck(k); k.noRoute = false; k.resv = null;   // kdo si jede jen pro proud, platí opravu až při horším stavu
      if (k.service) { k.service = false; depotDone(k); if (plugIn(k)) return; k.wait = 20; return; }   // po servisu pokračuje v trase
      if (isPax(k)) { k.load = 0; k.at = null; }   // v depu cestující vystoupí (bez placení)
      if (isTrain(k)) { wagList(k).forEach(w => { if (w.cargo === 'pax' || w.cargo === 'mail') w.load = 0; }); k.at = null; trainSync(k); }
      k.out = false; k.returning = false; k.path = []; k.x = h.x; k.y = h.y; delete k.side; delete k.pass; state.hudDirty = true; state.redraw = true; return;
    }
    const p = onward(k, routeHome(k, rx, ry).path, rx, ry, (x, y, av) => routeHome(k, x, y, av).path);
    if (p) { k.path = setOut(k, p, isTrain(k) ? k.v : v0); k.rsv = null; k.noRoute = false; k.noWire = false; }
    else if (k.service && !k.returning) { k.service = false; k.skipService = k.skipChg = state.day + 30; depotDone(k); }   // do servisu nevede cesta: zkusí to za měsíc, zatím jezdí dál
    else { k.wait = 20; k.noRoute = true; }
    return;
  }
  resolveOrders(k);
  if (!hasRoute(k)) { if (noTrip(k)) { k.wait = 20; return; } return roamStep(k, v0); }   // smazaná trasa: stojí a čeká (notrip.js)
  const st = curStop(k);
  if (!st) { k.wait = 20; k.noRoute = false; return; }
  const rx = Math.round(k.x), ry = Math.round(k.y), o = state.org[ry][rx];
  if (isAt(st, o)) {   // auto je v cílové zastávce
    k.noRoute = false;
    serveStop(k, st);
    return;
  }
  const elec = isElectric(k); if (noCurrent(k, rx, ry)) return;
  const r = routeToStation(k, st, rx, ry), p = onward(k, r.path, rx, ry, (x, y, av) => routeToStation(k, st, x, y, av).path);
  k.noTrack = !!r.full; if (r.full) { k.wait = 20; k.resv = null; return; }   // všechny koleje jsou obsazené: čeká na volnou
  k.resv = r.resv || null;
  k.noWire = !p && elec && !!bfs(rx, ry, inBld(st), true);   // koleje tam vedou, ale někde chybí trolej
  if (p) { k.path = setOut(k, p, v0); k.rsv = null; k.noRoute = false; } else { k.wait = 20; k.noRoute = true; }   // v0: při změně trasy za jízdy se nezastavuje; noRoute: do zastávky nevede souvislá cesta
}
