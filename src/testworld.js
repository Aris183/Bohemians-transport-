// Testovací svět pro vývoj (Nová hra → Testovací svět): mapa 96×96, kde je všechno hned postavené,
// aby se dalo rychle ověřit vozidlo, kreslení nebo ovládání. Není určen k hraní ani k ověřování ekonomiky.
//  - svislá řeka (x 60–61) s mostem pro silnici (y 14) i kolej (y 40, y 64): jezdí tu lodě, takže jsou zvedací; v širším místě (y 33) vysoký silniční most, pod kterým lodě proplují
//  - tři města (Alfov, Betov, Cetov) spojená silnicí, v každém osobní zastávka; uprostřed silniční depo
//  - železniční řetězec na západě (y 40): uhelný důl, železný důl, huť, továrna, elektrárna; na východě lesní těžba + pila, lom + cihelna
//  - druhá trať (y 62): farma a mlýn; u každé trati železniční depo, u každého podniku nádraží
//  - trolej (elektrické lokomotivy, od roku 1954): trať 2, úsek přes železniční most, široké nádraží, železniční tunel a svah
//  - napájení (power.js): měnírny u hlavní trati, trati 2, širokého nádraží a na svahu, vedení na stožárech z elektrárny (přes koleje, řeku i do svahu); trolej v tunelu je bez proudu; hraniční rozvodna na jižním okraji prodává přebytek
//  - nabíjení (ebus.js): silniční depo (32, 15) je připojené k elektřině přes Betov, stojí v něm elektrobus, elektrické poštovní a nákladní auto
//  - dovoz (y 64): hraniční nádraží na východním okraji, trať přes řeku k elektrárně Dukovany; v depu (54, 65) čeká vlak s vagóny na palivo. Dukovany tu běží v každém roce, Temelín (66, 66) je do roku 2000 staveniště, které se asi za rok dostaví
//  - pivovar (x 3–33, y 14–29): studna, chmelnice, farma, pivovar a vinohrad u silnice do Alfova; v depu (28, 29) čeká auto na vodu, chmel, obilí, pivo a víno s hotovou trasou
//  - pískovna (24, 88) s jezírkem a plovoucím bagrem, cihelna (34, 87) a v depu (32, 90) auto na písek; okolní pozemky jdou dokoupit
//  - šikmá trať a oblouk ve svahu (x 64–88, y 74–91): náspy, stoupání, dvě nádraží a vlak
//  - koleje 2 (x 3–54, y 42–45): šikmé napojení přesně na hotovou kolej, prudký svah s mezipodestami a vlak, který se na koncích otáčí celý najednou
//  - spojka mezi dvěma kolejemi ve svahu (x 68–69, y 80–81)
//  - okruh se všemi typy semaforů (x 3–39, y 46–54)
//  - letiště: velké (8×5) u Alfova a u Cetova, malé (4×4) u Alfova a u Betova; v hangárech je připravených sedm letadel
//  - heliporty (2×2) u Betova a u Cetova, linka přes řeku; v hangáru jsou dva vrtulníky (cestující a pošta)
//  - městská doprava (mhd.js): v Telči (75, 67) tři zastávky a malý autobus, který hned jezdí po městě
//  - společná trasa (orders.js): v depu (32, 15) dva autobusy se stejnou trasou přes všechna tři města a se servisem v depu
//  - lodě: přístav u lesní těžby (62, 37) a u druhé pily na jihu řeky (62, 72), osobní přístavy u nábřeží Betova (y 7) a Cetova (y 24); nákladní i osobní loď kotví připravená, stačí je vyslat (proplují pod mosty)
//  - ukázka domů (x 66–94, y 44–56): všechny podoby podle doby stavby, řada = typ (chalupy, domky, patrové, činžovní, kostely a kulturní dům), zleva od nejstarší; nepatří žádnému městu
//  - silniční okruh s velkými oblouky (x 27–37, y 5–12) a autem, které po něm jezdí volně
//  - tunely se vjezdem ve svahu a mostem hned za výjezdem (x 44–65, y 2 silnice, y 5 kolej)
//  - Kunětická hora a Orlík (x 2–9, y 90–92): ukázka hradů ze skutečné mapy
//  - jih: železniční tunel (x 12–19) a silniční tunel (x 40–47) pod kopcem, svahy podél osy (x 64–78) a kopcovitý terén (x 80–94)
import { plotOk } from './land.js';
import { raiseCorner } from './terraform.js';
import { AIR, SAND, T, B, SIZE, COAL_RESERVE, FOREST_STOCK, LOCOS } from './config.js';
import { state } from './state.js';
import { inMap, setBuilding, heightsChanged } from './world.js';
import { makeRng } from './generation.js';
import { buildTown, setHouseYear } from './towns.js';
import { syncPrices } from './economy.js';
import { rainNow, snowfallNow } from './weather.js';
import { STYLES, styleAt } from './houseart.js';
import { sampleEstate } from './estates.js';
import { bareTile, placeSight, spanOf } from './sights.js';
import { canPlace, commitLine, startGhost, confirmGhost, planBridge, buildBridge, lineTiles, dragPath } from './buildings.js';
import { catchment } from './passengers.js';
import { buyHeli } from './heli.js';
import { fresh as crops } from './brewery.js';
import { freshPit } from './sandpit.js';
import { layCrowns } from './hraze.js';
import { openWorks } from './staveniste.js';
import { carveValley } from './udoli.js';
import { waterChanged } from './ships.js';
import { buyShip, buySandTruck, buyWaterTruck, buyHopTruck, buyGrainTruck, buyBeerTruck, buyWineTruck, buyBus, buyMinibus, dispatchTruck, buyEv, buyPlane, buyTrain, currentYear } from './trucks.js';
import { cityDist, cityPair } from './mhd.js';
import { addDepot, shareWith } from './orders.js';
import { setWay } from './oneway.js';
import { placeBorder } from './import.js';
import { placePlant, shiftFor } from './nuclear.js';
import { vehicleById } from './eras.js';
import { trackPath, planSignals, commitSignals } from './siglay.js';
import { initRivals, foundFirm, openRivalLine, openRivalLoad, openRivalTrain, rivalsDaily } from './rivals.js';
import { trainOffers, planRail } from './rivalrail.js';
import { placeOf } from './rivalcargo.js';

export const TEST_SIZE = 96;
export let lastLog = [];   // výsledky staveb posledního postaveného světa: [co, hlášení]

export function buildTestWorld() {
  state.money = 5000000;   // na stavbu světa; hráč pak dostane 800 000 Kč
  const N = state.map.length, log = [], note = (name, msg) => log.push([name, String(msg)]);
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) state.hgt[y][x] = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    state.map[y][x] = T.GRASS; state.stock[y][x] = 0; state.bld[y][x] = 0; state.road[y][x] = 0; state.rail[y][x] = 0; state.dg[y][x] = 0; state.cut[y][x] = 0; state.way[y][x] = 0;
    state.bridge[y][x] = 0; state.tunnel[y][x] = 0; state.org[y][x] = null; state.house[y][x] = 0; state.hyr[y][x] = 0; state.hole[y][x] = 0;
    if (state.bw) state.bw[y][x] = 0; if (state.fnd) state.fnd[y][x] = 0;
  }
  state.inds = { lumber: [], sawmill: [], coal: [], power: [], quarry: [], brick: [], farm: [], mill: [], well: [], tower: [], iron: [], smelter: [], factory: [], hopyard: [], brewery: [], vineyard: [], sandpit: [], border: [], nuclear: [] };
  state.trucks = []; state.subs = []; state.exports = []; state.renew = []; state.stations = []; state.depots = []; state.buoys = []; state.towns = []; state.sights = []; state.nextStationId = 1; state.nextTruckId = 1;
  // ---- terén: řeka, kopce, svahy ----
  for (let y = 0; y < N; y++) for (let x = y > 28 && y < 36 ? 56 : 60; x <= 61; x++) state.map[y][x] = T.WATER;
  waterChanged();
  const H = [0, 1, 2, 3, 3, 3, 2, 1, 0];   // profil kopce (ve výšce rohů)
  for (let y = 82; y <= 90; y++) for (let i = 0; i < H.length; i++) { state.hgt[y][12 + i] = H[i]; state.hgt[y][40 + i] = H[i]; }   // dva kopce pro tunely
  for (let y = 76; y <= 90; y++) for (let x = 64; x <= 78; x++) state.hgt[y][x] = Math.min(4, Math.floor((x - 64) / 3));       // pozvolný svah po ose x
  for (let y = 76; y <= 90; y++) for (let x = 80; x <= 94; x++) state.hgt[y][x] = Math.min((y - 74) >> 1, Math.max(0, Math.round(1 + Math.sin(x / 2.2) * Math.cos(y / 2.2) * 1.5)));   // kopcovitý terén
  for (let y = 30; y <= 36; y++) for (let x = 63; x <= 72; x++) { state.map[y][x] = T.FOREST; state.stock[y][x] = FOREST_STOCK; }   // les u lesní těžby
  for (let y = 68; y <= 78; y++) for (let x = 49; x <= 56; x++) state.hgt[y][x] = 1;   // náhorní rovina s kanálem u řeky
  const rng = makeRng(7), put = (mode, x, y) => { startGhost(mode, { x, y }); return confirmGhost(); };
  const ind = (key, code, x, y, extra) => { setBuilding(x, y, code); state.inds[key].push({ x, y, lv: 1, ...extra }); };
  const bridge = (name, a, b, rail) => { const pl = planBridge(lineTiles(a, b), rail); note(name, pl.ok ? buildBridge(pl, a.y === 14 && !rail ? 4 : 2) : pl.msg); };   // silnice A–B má most kamenný, ostatní ocelové
  // ---- města a silnice ----
  [['Alfov', 16], ['Betov', 44], ['Cetov', 78]].forEach(([name, cx], i) => { const t = buildTown(i + 1, name, 1, cx, 14, rng); if (t) state.towns.push(t); });
  note('silnice A–B', commitLine('road', { x: 16, y: 14 }, { x: 59, y: 14 })); note('silnice C', commitLine('road', { x: 62, y: 14 }, { x: 78, y: 14 }));
  bridge('most silnice', { x: 59, y: 14 }, { x: 62, y: 14 }, false);
  const stopNear = cx => { for (let d = 1; d < 12; d++) for (const x of [cx + d, cx - d]) if (!state.road[13][x] && !state.road[15][x] && state.road[14][x]) { const m = put('paxStop', x, 14); if (/postav/i.test(m)) return m; } return 'bez zastávky'; };
  [16, 44, 78].forEach(cx => note('zastávka města', stopNear(cx))); note('silniční depo', put('depot', 32, 15));
  // autobus na trase Alfov–Betov: hned se dá vyslat a řídit z kabiny (drive.js)
  { const l = state.stations.filter(s => s.kind === 'pax').slice(0, 2), m = l.length > 1 ? buyBus(state.depots[0]) : 'bez zastávek'; note('autobus', /koupen/.test(m) ? 'Postaveno do depa.' : m); if (state.trucks[0]) state.trucks[0].orders = l.map(s => ({ id: s.id, full: false })); }
  // letiště: velká (8×5) u měst Alfov a Cetov, malá (4×4) u měst Alfov a Betov; první rovné volné místo, odkud dosáhnou domy města (hangár je součástí letiště)
  [['airportBig', 1, 16, 8, 5], ['airportBig', 3, 78, 8, 5], ['airport', 1, 16, 4, 4], ['airport', 2, 44, 4, 4]].forEach(([mode, id, cx, w, h]) => { let done = false; const n = (h > 4 ? 'velké letiště ' : 'letiště ') + id;
    for (let d = 0; d < 30 && !done; d++) for (let y = 0; y < 40 && !done; y++) for (const x of [cx + d, cx - d]) if (!done && canPlace(mode, x, y).ok && catchment(x, y, w, h, AIR.reach[w > 4 ? 'big' : 'small']).town === id) { note(n, put(mode, x, y)); done = true; }
    if (!done) note(n, 'nenašlo se místo'); });
  // letadla připravená v hangárech (v tomto světě bez ohledu na rok), stačí je vyslat: velká létají mezi velkými letišti, malá mezi malými
  const ports = big => state.stations.filter(s => s.air && !!s.big === big), hangar = s => state.depots.find(d => d.air && d.x === s.x && d.y === s.y);
  if (!(typeof window !== 'undefined' && window.BT_LAB === true)) [[true, 0, 'il62'], [true, 0, 'a320'], [true, 1, 'il18'], [true, 1, 'tu134'], [false, 0, 'a10'], [false, 0, 'f7'], [false, 1, 'dc3'], [false, 0, 'an2'], [false, 1, 'l200'], [false, 0, 'l410'], [false, 1, 'c208']].forEach(([big, i, id]) => { const l = ports(big); if (l.length < 2) return; const m = buyPlane(hangar(l[i]), vehicleById('plane_' + id)); note('letadlo ' + id, /koupeno/.test(m) ? 'Postaveno do hangáru.' : m); state.trucks[state.trucks.length - 1].orders = [{ id: l[i].id, full: false }, { id: l[1 - i].id, full: false }]; });
  // vysoký most přes širší místo řeky (y 33) s vlastním autobusem: lodě pod ním proplují a nikdo nečeká (lift.js)
  note('silnice k vysokému mostu', commitLine('road', { x: 46, y: 33 }, { x: 55, y: 33 })); note('silnice za vysokým mostem', commitLine('road', { x: 62, y: 33 }, { x: 62, y: 27 })); bridge('vysoký most', { x: 55, y: 33 }, { x: 62, y: 33 }, false);
  note('zastávka vysoký most Z', put('paxStop', 48, 33)); note('zastávka vysoký most V', put('paxStop', 62, 29)); note('depo vysoký most', put('depot', 51, 34));
  // ---- hlavní trať (y 40): západní řetězec, most, východní podniky ----
  const ry = 40, S = code => SIZE[code];
  ind('coal', B.COAL, 8, ry - S(B.COAL), { coal: 0, reserve: COAL_RESERVE, mined: 0 });
  ind('iron', B.IRON, 16, ry - S(B.IRON), { ore: 0, mined: 0 });
  ind('smelter', B.SMELTER, 24, ry - S(B.SMELTER), { n: 0, ore: 0, coal: 0, steel: 0 });
  ind('factory', B.FACTORY, 34, ry - S(B.FACTORY), { n: 0, steel: 0, goods: 0 });
  ind('power', B.POWER, 46, ry - S(B.POWER), { coal: 600, n: 0, mwh: 0, heat: 2 });   // se zásobou uhlí, ať má trolej hned proud
  ind('lumber', B.LUMBER, 66, ry - S(B.LUMBER), {}); ind('sawmill', B.SAWMILL, 72, ry - S(B.SAWMILL), { n: 0, wood: 0, planks: 0 });
  ind('quarry', B.QUARRY, 78, ry - S(B.QUARRY), { stone: 0, mined: 0 }); ind('brick', B.BRICK, 84, ry - S(B.BRICK), { n: 0, stone: 0, bricks: 0 });
  note('trať západ', commitLine('rail', { x: 4, y: ry }, { x: 59, y: ry })); note('trať východ', commitLine('rail', { x: 62, y: ry }, { x: 94, y: ry }));
  bridge('most koleje', { x: 59, y: ry }, { x: 62, y: ry }, true);
  [[8, 10], [16, 18], [24, 27], [34, 37], [46, 49], [66, 68], [72, 75], [78, 80], [84, 87]].forEach(([a, b]) => note('nádraží ' + a, commitLine('railStation', { x: a, y: ry }, { x: b, y: ry })));
  note('depo západ', put('railDepot', 30, ry + 1)); note('depo východ', put('railDepot', 90, ry + 1));
  // ---- druhá trať (y 62): farma a mlýn ----
  const r2 = 62;
  ind('farm', B.FARM, 8, r2 - S(B.FARM), { grain: 0, mined: 0 }); ind('mill', B.MILL, 20, r2 - S(B.MILL), { n: 0, grain: 0, food: 0 });
  note('trať 2', commitLine('rail', { x: 4, y: r2 }, { x: 40, y: r2 }));
  [[8, 10], [20, 23]].forEach(([a, b]) => note('nádraží 2 ' + a, commitLine('railStation', { x: a, y: r2 }, { x: b, y: r2 }))); note('depo 2', put('railDepot', 30, r2 + 1));
  // ---- široké nádraží (y 68–70, 3 koleje × 8 polí) s rozjezdy a přívody z obou stran ----
  const wy = 69;
  note('široké nádraží', commitLine('railStation', { x: 20, y: 68 }, { x: 25, y: 69 })); note('široké nádraží delší', commitLine('railStation', { x: 26, y: 68 }, { x: 27, y: 68 })); note('široké nádraží třetí kolej', commitLine('railStation', { x: 22, y: 70 }, { x: 24, y: 70 }));   // dvakrát rozšířené
  note('přívod W', commitLine('rail', { x: 8, y: wy }, { x: 18, y: wy })); note('přívod E', commitLine('rail', { x: 29, y: wy }, { x: 40, y: wy }));
  note('nádraží W', commitLine('railStation', { x: 8, y: wy }, { x: 10, y: wy })); note('nádraží E', commitLine('railStation', { x: 38, y: wy }, { x: 40, y: wy })); note('depo široké', put('railDepot', 30, wy + 1));
  [[28, 40], [40, 40], [43, 40], [14, r2], [17, r2]].forEach(([x, y]) => note('semafor ' + x + ',' + y, commitLine('signal', { x, y }, { x, y })));   // semafory na rovných úsecích obou tratí
  // ---- dovoz (y 64): hraniční nádraží na východě, Dukovany za řekou, vlak připravený v depu, staveniště Temelína a vlastní rozvodna Dukovan ----
  const iy = 64;
  placeBorder(N - 3, iy - 1); placePlant('dukovany', 48, iy - 6, 0, -3600, Math.min(0, shiftFor('dukovany', 3, 0))); placePlant('temelin', 66, 66, 0, -1440, Math.min(0, shiftFor('temelin', 0, 360)));
  note('trať dovoz W', commitLine('rail', { x: 47, y: iy }, { x: 59, y: iy })); note('trať dovoz E', commitLine('rail', { x: 62, y: iy }, { x: 92, y: iy })); bridge('most dovoz', { x: 59, y: iy }, { x: 62, y: iy }, true);
  note('nádraží u Dukovan', commitLine('railStation', { x: 48, y: iy }, { x: 51, y: iy })); note('nádraží u hranice', commitLine('railStation', { x: 89, y: iy }, { x: 92, y: iy })); note('depo dovoz', put('railDepot', 57, iy + 1));
  { const loco = LOCOS.filter(l => (l.kind === 'steam' || l.kind === 'diesel') && l.year <= currentYear()).sort((a, b) => b.year - a.year)[0], ends = [90, 50].map(x => state.stations.find(s => s.rail && s.y === iy && s.x <= x && x < s.x + s.len));
    if (loco) { note('vlak na palivo', buyTrain(state.depots[state.depots.length - 1], loco.id, ['fuel', 'fuel'])); const k = state.trucks[state.trucks.length - 1]; if (k.type === 'train') k.orders = ends.map(s => ({ id: s.id })); } }
  // ---- jednokolejná trať s výhybnou (y 92): nádraží, výhybna postavená z kolejí a semafory na obou koncích úseku ----
  const jy = 92;
  note('trať s výhybnou', commitLine('rail', { x: 34, y: jy }, { x: 58, y: jy })); note('nádraží výhybna W', commitLine('railStation', { x: 34, y: jy }, { x: 36, y: jy })); note('nádraží výhybna E', commitLine('railStation', { x: 56, y: jy }, { x: 58, y: jy }));
  note('výhybna (z kolejí)', commitLine('rail', { x: 45, y: jy + 2 }, { x: 48, y: jy + 2 })); note('spojka W', commitLine('rail', { x: 45, y: jy }, { x: 45, y: jy + 2 })); note('spojka E', commitLine('rail', { x: 48, y: jy }, { x: 48, y: jy + 2 })); [41, 52].forEach(x => note('semafor výhybna ' + x, commitLine('signal', { x, y: jy }, { x, y: jy })));
  // ---- souběžné koleje (x 62–94, y 92–94): dvě samostatné tratě těsně vedle sebe se nespojují (jejich nádraží stojí šikmo za sebou, na dotek by se spojila v jedno), třetí kolej je s druhou propojená dvěma tahy napříč ----
  [92, 93].forEach(y => { note('souběh ' + y, commitLine('rail', { x: 62, y }, { x: 94, y })); (y === 92 ? [[62, 65], [91, 94]] : [[66, 69], [87, 90]]).forEach(([a, b]) => note('nádraží souběh ' + a + ',' + y, commitLine('railStation', { x: a, y }, { x: b, y }))); });
  note('souběh 94', commitLine('rail', { x: 75, y: 94 }, { x: 86, y: 94 })); [75, 86].forEach(x => note('propojení ' + x, commitLine('rail', { x, y: 93 }, { x, y: 94 })));
  note('depo souběh A', put('railDepot', 84, 91)); note('depo souběh B', put('railDepot', 74, 94));
  // ---- ukázka všech typů semaforů (x 3–39, y 46–54): okruh, po kterém vlaky jezdí jedním směrem (nahoře doprava, dole zpátky) ----
  const sg = (type, x, y, dir) => { state.sigType = type; note('semafor ' + type + ' ' + x + ',' + y, commitLine('signal', { x, y }, { x, y })); state.signals.find(s => s.x === x && s.y === y).dir = dir; };
  const rl = (ax, ay, bx, by) => note('okruh ' + ax + ',' + ay, commitLine('rail', { x: ax, y: ay }, { x: bx, y: by }));
  note('okruh nádraží W', commitLine('railStation', { x: 4, y: 50 }, { x: 7, y: 52 })); note('okruh nádraží E', commitLine('railStation', { x: 33, y: 47 }, { x: 36, y: 49 }));
  rl(9, 51, 10, 51); rl(10, 48, 10, 53); rl(10, 48, 31, 48); rl(19, 46, 19, 50); rl(29, 46, 29, 50); rl(19, 46, 29, 46); rl(19, 50, 29, 50); rl(38, 48, 39, 48); rl(39, 48, 39, 53); rl(10, 53, 39, 53);
  note('okruh depo', put('railDepot', 30, 54));
  sg('path1', 14, 48, 1); sg('entry', 17, 48, 1);                                              // jednosměrný cestový za nádražím, vjezdový před rozvětvením
  sg('combo', 21, 46, 1); sg('exit', 24, 46, 1); sg('exit', 21, 48, 1); sg('exit', 21, 50, 1);   // na každé koleji výjezdový (na horní kombinovaný a za ním výjezdový)
  [46, 48, 50].forEach(y => sg('path', 27, y, 1));                                               // cestové před spojením kolejí a nádražím se třemi kolejemi
  sg('path1', 35, 53, -1); sg('block', 24, 53, -1); sg('path1', 14, 53, -1); state.sigType = 'block';
  // ---- přejezd: silnice ze dvou zastávek kolmo přes trať 2 (y 62), závory a auta v koloně ----
  note('silnice s přejezdem', commitLine('road', { x: 36, y: 54 }, { x: 36, y: 67 }));
  // ---- okruh s velkými oblouky (x 66–90, y 20–29): čtyři rohy položené tahem „za roh“ ----
  const arc = (a, c, b) => note('oblouk ' + c, commitLine('rail', { x: a[0], y: a[1] }, { x: b[0], y: b[1] }, { x: c[0], y: c[1] }));
  arc([78, 20], [90, 20], [90, 24]); arc([90, 24], [90, 29], [78, 29]); arc([78, 29], [66, 29], [66, 24]); arc([66, 24], [66, 20], [78, 20]);
  note('nádraží okruh S', commitLine('railStation', { x: 74, y: 20 }, { x: 77, y: 20 })); note('nádraží okruh J', commitLine('railStation', { x: 80, y: 29 }, { x: 83, y: 29 })); note('depo okruh', put('railDepot', 79, 21));
  // semafory postavené tahem: jednosměrné cestové po 6 polích kolem celého okruhu, i v obloucích a na šikmé koleji
  { state.sigType = 'path1'; let way = null; [[78, 20], [87, 20], [90, 24], [86, 29], [70, 29], [66, 24], [70, 20], [73, 20]].forEach(([x, y]) => { way = trackPath(way, { x, y }); }); note('semafory okruh', commitSignals(planSignals(way, { gap: 6 }))); state.sigType = 'block'; }
  // ---- jih: tunely a svahy ----
  const ty = 86;
  note('trať k tunelu W', commitLine('rail', { x: 4, y: ty }, { x: 11, y: ty })); note('železniční tunel', commitLine('railTunnel', { x: 12, y: ty }, { x: 19, y: ty })); note('trať k tunelu E', commitLine('rail', { x: 20, y: ty }, { x: 28, y: ty }));
  note('nádraží tunel W', commitLine('railStation', { x: 4, y: ty }, { x: 6, y: ty })); note('nádraží tunel E', commitLine('railStation', { x: 26, y: ty }, { x: 28, y: ty })); note('depo tunel', put('railDepot', 8, ty + 1));
  // tunel pod silnicí (x 43) a domem (x 44): cesta přes kopec stojí dřív, tunel ji podjede
  note('silnice nad tunelem', commitLine('road', { x: 43, y: 83 }, { x: 43, y: 88 })); setBuilding(44, ty, B.HOUSE); state.house[ty][44] = 2; setHouseYear(44, ty, 1925);
  note('silnice k tunelu', commitLine('road', { x: 34, y: ty }, { x: 39, y: ty })); note('silniční tunel', commitLine('tunnel', { x: 40, y: ty }, { x: 47, y: ty })); note('silnice za tunelem', commitLine('road', { x: 48, y: ty }, { x: 54, y: ty }));
  // tunely se vjezdem přímo ve svahu a s mostem hned za výjezdem (x 44–65, y 2 silnice, y 5 kolej): pohled z kabiny výjezdem na most
  for (let y = 0; y <= 8; y++) for (let x = 49; x <= 58; x++) state.hgt[y][x] = Math.min(2, x - 49, 58 - x, y, 8 - y);
  [['silnice', 'road', 'tunnel', 2, 'depot'], ['trať', 'rail', 'railTunnel', 5, 'railDepot']].forEach(([n, m, tn, y, dp]) => { note('tunel ve svahu ' + n, commitLine(tn, { x: 49, y }, { x: 57, y })); note(n + ' ke svahu', commitLine(m, { x: 44, y }, { x: 48, y })); note(n + ' k mostu', commitLine(m, { x: 58, y }, { x: 59, y })); bridge('most za tunelem ' + n, { x: 59, y }, { x: 62, y }, m === 'rail'); note(n + ' za mostem', commitLine(m, { x: 63, y }, { x: 65, y })); note('depo u svahu ' + n, put(dp, 46, y + 1)); });
  // ---- koleje 2 (x 3–60, y 42–45): šikmo přesně na hotovou kolej o dvě řady výš, prudký svah o 5 výšek s náspem a mezipodestami a vlak, který se na obou koncích otočí ----
  for (let y = 42; y <= 45; y++) for (let x = 46; x <= 60; x++) state.hgt[y][x] = Math.max(0, Math.min(5, x - 46, 60 - x, y === 42 || y === 45 ? 3 : 5));
  { const p = (x, y) => ({ x, y }), a = p(9, 45), z = p(20, 43);
    note('koleje 2 nádraží vlevo', commitLine('rail', p(3, 45), a)); note('koleje 2 hotová kolej', commitLine('rail', z, p(30, 43))); note('koleje 2 napojení', commitLine('rail', a, z, { path: dragPath(a, z, [a]) }));
    note('koleje 2 prudký svah', commitLine('rail', p(30, 43), p(54, 43)));
    note('koleje 2 nádraží W', commitLine('railStation', p(3, 45), p(8, 45))); note('koleje 2 nádraží E', commitLine('railStation', p(51, 43), p(54, 43))); note('koleje 2 depo', put('railDepot', 17, 44));
    const loco = LOCOS.filter(l => (l.kind === 'steam' || l.kind === 'diesel') && l.year <= currentYear()).sort((q, w) => w.year - q.year)[0], ends = [[3, 45], [51, 43]].map(([x, y]) => state.stations.find(s => s.rail && s.x === x && s.y === y));
    if (loco && ends.every(Boolean)) { note('koleje 2 vlak', buyTrain(state.depots.find(d => d.x === 17 && d.y === 44), loco.id, ['coal', 'coal'])); const k = state.trucks[state.trucks.length - 1]; if (k.type === 'train') k.orders = ends.map(s => ({ id: s.id })); } }
  note('trať na svahu', commitLine('rail', { x: 62, y: 80 }, { x: 77, y: 80 })); note('druhá trať na svahu', commitLine('rail', { x: 62, y: 81 }, { x: 77, y: 81 })); note('spojka ve svahu', commitLine('rail', { x: 68, y: 80 }, { x: 69, y: 81 })); note('silnice na svahu', commitLine('road', { x: 62, y: 84 }, { x: 78, y: 84 }));
  // ---- šikmá trať a oblouk ve svahu (x 64–88, y 74–91): náspy, stoupání a vlak (až 4 vagóny podle roku), který tu jezdí tam i zpět ----
  note('trať k nádraží S', commitLine('rail', { x: 72, y: 74 }, { x: 78, y: 74 })); note('šikmá trať přes kopce', commitLine('rail', { x: 78, y: 74 }, { x: 88, y: 84 })); note('rovně k nádraží J', commitLine('rail', { x: 88, y: 84 }, { x: 88, y: 91 }));
  note('oblouk ve svahu', commitLine('rail', { x: 64, y: 89 }, { x: 73, y: 85 }, { x: 73, y: 89 }));
  note('nádraží svah S', commitLine('railStation', { x: 72, y: 74 }, { x: 74, y: 74 })); note('nádraží svah J', commitLine('railStation', { x: 88, y: 89 }, { x: 88, y: 91 })); note('depo svah', put('railDepot', 76, 73));
  { const loco = LOCOS.filter(l => (l.kind === 'steam' || l.kind === 'diesel') && l.year <= currentYear()).sort((a, b) => b.year - a.year)[0], ends = [[72, 74], [88, 89]].map(([x, y]) => state.stations.find(s => s.rail && s.x === x && s.y === y));
    if (loco && ends.every(Boolean)) { note('vlak přes svah', buyTrain(state.depots.find(d => d.x === 76 && d.y === 73), loco.id, Array(Math.min(4, loco.power)).fill('coal'))); const k = state.trucks[state.trucks.length - 1]; if (k.type === 'train') k.orders = ends.map(s => ({ id: s.id })); } }
  [66, 72].forEach(x => { state.hole[84][x] = 1; });   // dva výmoly na vyzkoušení oprav
  const home = id => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (state.bld[y][x] === B.HOUSE && Math.floor(state.house[y][x] / 8) === id) return [x, y]; return [0, 0]; };   // některý dům města
  // ---- trolej: hlavní trať u mostu, trať 2, široké nádraží, tunel a svah (v tomto světě bez ohledu na rok) ----
  [['trať 2', 8, r2, 40, r2], ['most', 46, ry, 75, ry], ['široké nádraží', 8, wy, 40, wy], ['tunel', 4, ty, 28, ty], ['svah', 62, 80, 77, 80]].forEach(([n, ax, ay, bx, by]) => note('trolej ' + n, commitLine('wire', { x: ax, y: ay }, { x: bx, y: by })));
  // ---- napájení troleje: měnírna u elektrárny (hlavní trať), vedení k trati 2, k širokému nádraží a přes řeku na svah; trolej v tunelu zůstává schválně bez proudu ----
  [['hlavní trať', 50, ry - 1], ['trať 2', 33, r2 - 1], ['široké nádraží', 33, wy - 1], ['svah', 70, 79]].forEach(([n, x, y]) => note('měnírna ' + n, put('subst', x, y)));
  [['trať 2', 46, ry - 2, 33, r2 - 1], ['široké nádraží', 33, r2 - 1, 33, wy - 1], ['svah', 49, ry - 3, 70, 79]].forEach(([n, ax, ay, bx, by]) => note('vedení ' + n, commitLine('pline', { x: ax, y: ay }, { x: bx, y: by })));
  // ---- spotřeba: z uhelné elektrárny k huti, továrně a do města Betov, z Dukovan k mlýnu; ostatní podniky a města zůstávají schválně bez proudu ----
  [['továrna', 46, ry - 2, 36, ry - 2], ['huť', 34, ry - 2, 26, ry - 2], ['Betov', 47, ry - 4, ...home(2)], ['mlýn', 48, iy - 4, 22, r2 - 2]].forEach(([n, ax, ay, bx, by]) => note('proud ' + n, commitLine('pline', { x: ax, y: ay }, { x: bx, y: by })));
  // ---- vítr, slunce a úložiště (bez ohledu na rok): tři větrníky, slunce a úložiště živí město Cetov, takže je vidět, jak úložiště vyrovnává počasí; větrník na kopci zůstává schválně nepřipojený ----
  [['wind', 80, 32], ['wind', 83, 32], ['wind', 86, 32], ['store', 88, 33], ['solar', 90, 31], ['wind', 74, 83]].forEach(([k, x, y]) => note(k + ' ' + x + ',' + y, put(k, x, y)));
  note('proud Cetov', commitLine('pline', { x: 80, y: 32 }, (([x, y]) => ({ x, y }))(home(3))));
  // ---- elektrobus a elektrické poštovní auto (bez ohledu na rok): stojí v silničním depu, kam vede proud z Betova; stačí je vyslat ----
  note('proud depo', commitLine('pline', (([x, y]) => ({ x, y }))(home(2)), { x: 32, y: 15 }));
  { const d = state.depots.find(q => q.x === 32 && q.y === 15), l = state.stations.filter(s => s.kind === 'pax' && !s.air && !s.heli && !s.rail);
    [['bus', 'skoda_ecity'], ['mail', 'tesla_semi'], ['wood', 'tesla_semi'], ['bus', 'sor_ebn'], ['bus', 'skoda_perun']].forEach(([c, id]) => { const m = buyEv(d, c, vehicleById(id)); note('elektro ' + c, /koupen/.test(m) ? 'Postaveno do depa.' : m); if (c !== 'wood' && l.length > 2) state.trucks[state.trucks.length - 1].orders = [{ id: l[0].id, full: false }, { id: l[1].id, full: false }]; }); }
  note('rozvodna', put('exportSub', 42, N - 1)); note('vedení k rozvodně', commitLine('pline', { x: 48, y: ry - 4 }, { x: 42, y: N - 1 }));   // prodej přebytku sousedům
  note('rozvodna Dukovany', put('exportSub', 59, N - 1)); note('vedení Dukovany', commitLine('pline', { x: 53, y: iy - 4 }, { x: 59, y: N - 1 }));
  // ---- lodě: dřevo od lesní těžby po proudu k druhé pile a osobní linka mezi nábřežími dvou měst ----
  ind('sawmill', B.SAWMILL, 62, 68, { n: 0, wood: 0, planks: 0 });
  [[2, 56, 9, 4, 2], [3, 64, 23, 2, 4]].forEach(([id, hx, hy, w, h]) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { setBuilding(hx + i, hy + j, B.HOUSE); state.house[hy + j][hx + i] = id * 8 + 3; setHouseYear(hx + i, hy + j, 1900 + 3 * i + j); } });
  const docks = [[62, 37], [62, 72], [58, 7], [62, 24]].map(([x, y]) => { note('přístav ' + x + ',' + y, put('port', x, y)); return state.stations[state.stations.length - 1]; });
  if (docks.every(s => s.port) && !(typeof window !== 'undefined' && window.BT_LAB === true)) [[0, 1, 'wood'], [2, 3, 'pax']].forEach(([a, b, c]) => { const m = buyShip(state.depots.find(d => d.port && d.x === docks[a].x && d.y === docks[a].y), c); note('loď ' + c, /koupena/.test(m) ? 'Postaveno a kotví.' : m); state.trucks[state.trucks.length - 1].orders = [{ id: docks[a].id, full: false }, { id: docks[b].id, full: false }]; });
  // ---- loděnice u řeky a dvě bójky: plavidlo na dřevo jimi po cestě propluje ----
  note('loděnice', put('yard', 62, 52)); [[60, 45], [60, 62]].forEach(([x, y]) => note('bójka ' + y, commitLine('buoy', { x, y }, { x, y })));
  { const k = state.trucks.find(q => q.ship && q.cargo === 'wood'); if (k && state.buoys.length > 1) k.orders.splice(1, 0, ...state.buoys.map(b => ({ dep: 'bojka', b: b.id }))); }
  // ---- kanál na náhorní rovině (x 49–54, y 68–77, výška 1): do U, dva přístavy, zvedací most se silnicí a zdymadlo (56, 76) dolů k řece; loď jezdí i do přístavu u řeky ----
  [[[49, 69], [54, 69]], [[54, 70], [54, 76]], [[49, 76], [59, 76]]].forEach(([a, b], i) => note('kanál ' + (i + 1), commitLine('canal', { x: a[0], y: a[1] }, { x: b[0], y: b[1] })));
  [[2, 70], [3, 74]].forEach(([id, y]) => { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { setBuilding(52 + i, y + j, B.HOUSE); state.house[y + j][52 + i] = id * 8 + 3; setHouseYear(52 + i, y + j, 1905 + 3 * i + j); } });   // domky u obou přístavů, ať má loď koho vozit
  { const l = [[50, 70], [50, 74]].map(([x, y]) => { note('přístav kanál ' + y, put('port', x, y)); return state.stations[state.stations.length - 1]; }); note('silnice nad kanálem', commitLine('road', { x: 49, y: 73 }, { x: 53, y: 73 })); note('silnice pod kanálem', commitLine('road', { x: 55, y: 73 }, { x: 58, y: 73 })); bridge('most přes kanál', { x: 53, y: 73 }, { x: 55, y: 73 }, false);
    if (l.every(s => s.port) && !(typeof window !== 'undefined' && window.BT_LAB === true)) { const m = buyShip(state.depots.find(d => d.port && d.x === l[0].x && d.y === l[0].y), 'pax'); note('loď na kanálu', /koupena/.test(m) ? 'Postaveno a kotví.' : m); state.trucks[state.trucks.length - 1].orders = [...l, ...docks.slice(1, 2)].map(s => ({ id: s.id, full: false })); } }
  note('stěna u silnice do svahu', raiseCorner({ x: 56, y: 74 }, 0, -1));   // silnice od mostu přes kanál k řece klesá do svahu, z jedné strany ji drží opěrná stěna
  note('stěna u koleje do svahu', raiseCorner({ x: 51, y: 43 }, 0, -1));   // trať k nádraží u elektrárny
  // domy ve svahu všech směrů na severním kopci: ve 3D na nich jsou vidět podezdívky a schody (lab/world3d/plinth.js)
  { let n = 0; [[52, 7, 1], [53, 7, 2], [54, 7, 3], [57, 3, 4], [49, 4, 5], [54, 0, 3], [49, 7, 1], [57, 7, 2]].forEach(([x, y, type]) => { if (state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.tunnel[y][x] || state.pline[y][x] || state.map[y][x] !== T.GRASS) return; setBuilding(x, y, B.HOUSE); state.house[y][x] = type; setHouseYear(x, y, 1925); n++; }); note('domy ve svahu', 'postaveno ' + n); }
  // ---- ukázka domů všech podob (houseart.js): pole se vybere tak, aby na něm v některém roce vyšla právě tato podoba ----
  [1, 2, 3, 4, 5].forEach((type, r) => { let x = 66, n = 0; const y = 44 + r * 3, all = STYLES.filter(s => s.type === type);
    all.forEach(st => { for (; x < 95; x++) { let year = Math.max(1701, st.from); const to = Math.min(2025, st.to); while (year <= to && styleAt(type, year, x, y) !== st) year++;
      if (year > to || state.bld[y][x] || state.pline[y][x] || state.road[y][x] || state.rail[y][x] || state.map[y][x] !== T.GRASS) continue; setBuilding(x, y, B.HOUSE); state.house[y][x] = type; setHouseYear(x, y, year); n++; x += 2; break; } });
    note('ukázka domů typ ' + type, n === all.length ? 'postaveno ' + n : 'chybí podoby: ' + (all.length - n)); });
  { const t = state.towns[state.towns.length - 1], flat = (x, y) => new Set([state.hgt[y][x], state.hgt[y][x + 1], state.hgt[y + 1][x], state.hgt[y + 1][x + 1]]).size === 1, n = sampleEstate(t, (x, y) => flat(x, y) && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.pline[y][x] && state.map[y][x] === T.GRASS && y < 60, (x, y, year) => { setBuilding(x, y, B.HOUSE); state.house[y][x] = t.id * 8 + 4; setHouseYear(x, y, year); }); note('sídliště', n ? 'postaveno ' + n : 'nenašlo se místo'); }
  // ---- konkurence (rivals.js): firma se dvěma linkami, z toho Alfov – Betov čeká na srovnání s hráčovým autobusem ----
  initRivals('calm'); { const f = foundFirm('Modrá linka'), t = state.towns; f.money = 60000; if (t.length > 2) { openRivalLine(f, t[0], t[1], 2); openRivalLine(f, t[1], t[2], 1); } for (let i = 0; i < 120 && f.lines.some(l => !l.ready); i++) { state.day++; rivalsDaily(); state.day--; } f.founded = state.day; f.lines.forEach(l => { l.since = state.day; }); note('konkurence', 'postavena firma s linkami: ' + f.lines.length); state.notice = null; }
  // ---- vrtulníky: heliporty co nejblíž středu měst Betov a Cetov (linka přes řeku), dva připravené vrtulníky; bez ohledu na rok ----
  [[2, 44], [3, 78]].forEach(([id, cx]) => { let best = null; for (let y = 2; y < 30; y++) for (let x = cx - 14; x < cx + 14; x++) { const d = Math.hypot(x - cx, y - 14); if ((!best || d < best[2]) && canPlace('heliport', x, y).ok && catchment(x, y, 2, 2).town === id) best = [x, y, d]; } note('heliport ' + id, best ? put('heliport', best[0], best[1]) : 'nenašlo se místo'); });
  { const hp = state.stations.filter(s => s.heli); if (hp.length > 1) [['mi8', 0], ['mi2', 1]].forEach(([id, mail]) => { const m = buyHeli(state.depots.find(d => d.heli), vehicleById('heli_' + id), !!mail); note('vrtulník ' + id, /koupen/.test(m) ? 'Postaveno do hangáru.' : m); }); }
  // ---- pivovar (y 28): celý řetězec po silnici, auta s hotovou trasou v depu ----
  { ind('well', B.WELL, 3, 25, { water: 0, mined: 0 }); ind('hopyard', B.HOPYARD, 9, 25, { ...crops.hopyard }); ind('farm', B.FARM, 15, 25, { grain: 0, mined: 0 }); ind('brewery', B.BREWERY, 22, 24, { ...crops.brewery }); ind('vineyard', B.VINEYARD, 30, 25, { ...crops.vineyard });
    note('silnice pivovar', commitLine('road', { x: 3, y: 28 }, { x: 33, y: 28 })); note('silnice k pivovaru', commitLine('road', { x: 26, y: 14 }, { x: 26, y: 28 })); note('depo pivovar', put('depot', 28, 29));
    const depot = state.depots[state.depots.length - 1], at = [4, 10, 16, 24, 31].map(x => [x, 28]).concat([[20, 14]]).map(([x, y]) => { note('zastávka pivovar ' + x, put('stop', x, y)); return state.stations[state.stations.length - 1].id; });
    note('větší zastávka (25, 28)', put('stop', 25, 28));   // dvě pole = místo pro 4 auta (stands.js)
    [[buyWaterTruck, 0, 1, 'voda'], [buyHopTruck, 1, 3, 'chmel'], [buyGrainTruck, 2, 3, 'obilí'], [buyBeerTruck, 3, 5, 'pivo'], [buyWineTruck, 4, 5, 'víno']].forEach(([buy, a, b, n]) => { note('auto ' + n, buy(depot)); state.trucks[state.trucks.length - 1].orders = [{ id: at[a] }, { id: at[b] }]; }); }
  // ---- souběžné silnice (x 64–92, y 59–61): dvě silnice těsně vedle sebe, každá se svým autobusem; třetí je s druhou propojená tahem (raillinks.js) ----
  { [59, 60].forEach(y => { note('souběžná silnice ' + y, commitLine('road', { x: 64, y }, { x: 92, y })); [66, 90].forEach(x => note('zastávka souběh ' + x + ',' + y, put('paxStop', x, y))); });
    note('souběžná silnice 61', commitLine('road', { x: 72, y: 61 }, { x: 84, y: 61 })); [72, 84].forEach(x => note('propojení silnic ' + x, commitLine('road', { x, y: 60 }, { x, y: 61 })));
    note('depo souběh S', put('depot', 69, 58)); note('depo souběh J', put('depot', 69, 61));
    [[58, 59], [61, 60]].forEach(([dy, y]) => { note('autobus souběh ' + y, buyBus(state.depots.find(d => d.x === 69 && d.y === dy))); state.trucks[state.trucks.length - 1].orders = [66, 90].map(x => ({ id: state.stations.find(s => s.x === x && s.y === y).id })); }); }
  { const d = state.depots.find(d => d.x === 51 && d.y === 34), l = [48, 62].map(x => state.stations.find(q => q.x === x && q.y === (x > 60 ? 29 : 33))); if (d && l.every(Boolean)) { note('autobus vysoký most', buyBus(d)); state.trucks[state.trucks.length - 1].orders = l.map(q => ({ id: q.id })); } }   // jezdí přes vysoký most
  state.firm.garage = { own: ['praga_alfa', 'tatra_87', 'skoda_120', 'wikov_kapka', 'skoda_popular', 'skoda_tudor', 'kabriolet_59', 'tatra_603', 'skoda_1000mb', 'tatra_613', 'skoda_octavia', 'bohemia_elektro', 'skoda_fabia', 'lada_niva', 'skoda_enyaq', 'lodka_vesla', 'lodka_motor'] };   // garáž (garage.js) se všemi auty a loďkami
  // ---- sídlo firmy (hq.js): třetí stupeň, každý další měsíc o stupeň vyroste (hodnota firmy na to stačí) ----
  { let best = null; for (let y = 2; y < 30; y++) for (let x = 2; x < 40; x++) { const d = Math.hypot(x - 24, y - 11); if ((!best || d < best[2]) && canPlace('hq', x, y).ok) best = [x, y, d]; } note('sídlo firmy', best ? put('hq', best[0], best[1]) : 'nenašlo se místo'); if (state.firm.hq) state.firm.hq.lv = 3; state.firm.name = 'Bohemia Trans'; state.firm.logo = 3; state.firm.color = 1; }
  // ---- koupený pozemek (land.js): 3 × 2 pole u sídla firmy, město ani konkurence tam nestaví ----
  { const q = state.firm.hq || { x: 24, y: 11 }; let best = null; for (let y = 2; y < 30; y++) for (let x = 2; x < 40; x++) { const d = Math.hypot(x - q.x, y - q.y); if (best && d >= best.d) continue; const l = []; for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) l.push({ x: x + i, y: y + j }); if (l.every(plotOk)) best = { x, y, d }; }
    note('koupený pozemek', best ? commitLine('land', best, { x: best.x + 2, y: best.y + 1 }) : 'nenašlo se místo'); }
  // ---- historické město s náměstím, turistická linka na Karlštejn a ukázka pražských památek (x 70–94, y 62–72); x 1–53, y 71–81 musí zůstat volné pro testy ----
  { const t = buildTown(4, 'Telč', 1, 75, 67, makeRng(7), { plan: 3, r: 4 }); const q = t && t.sq && t.sq[0]; note('město s náměstím', t ? 'postaveno, náměstí ' + (q ? q.w + ' × ' + q.h : 'chybí') : 'nevešlo se');
    if (q) { state.towns.push(t); const Y = q.y + q.h, x0 = q.x + q.w, c = placeSight('karlstejn', 91, Y - 3, 1); note('hrad', c ? 'postaven' : 'nevešel se');
      [[x0, q.y - 1, x0 + 4, q.y - 1], [x0 + 4, q.y - 1, x0 + 4, Y], [x0 + 4, Y, 94, Y]].forEach(([ax, ay, bx, by]) => note('silnice k hradu', commitLine('road', { x: ax, y: ay }, { x: bx, y: by }))); note('zastávka náměstí', put('paxStop', q.x + 1, Y)); note('zastávka hrad', put('paxStop', 90, Y)); const st = state.stations.slice(-2); note('depo hrad', put('depot', 83, Y + 1));
      note('autobus hrad', buyBus(state.depots[state.depots.length - 1])); state.trucks[state.trucks.length - 1].orders = st.map(q => ({ id: q.id }));
      [['tyn', 83, 1], ['orloj', 85, 1], ['prasna', 87, 1], ['vysilac', 89, 1], ['hradcany', 85, 3]].forEach(([k, x, d]) => placeSight(k, x, d === 1 ? Y - spanOf(k, d)[1] : Y + 1, d)); note('pražské památky', 'postaveno ' + (state.sights.filter(q => !q.town).length - 1)); } }
  // ---- stavby, podle kterých se poznají česká města: u řeky a pod dvojitou silnicí (y 62–63, x 73–75 zůstává volné pro test silnic) a jižně od Hradčan (y 73–74) ----
  { const l = [['mlynska', 62, 62, 3], ['jested', 67, 62, 3], ['truba', 70, 62, 3], ['trojice', 77, 62, 3], ['prazdroj', 79, 62, 3], ['spalicek', 81, 62, 3], ['cernavez', 83, 62, 3], ['zelena', 85, 62, 3], ['valdicka', 87, 62, 3], ['hlaska', 89, 62, 3], ['bata21', 92, 62, 3], ['vitkovice', 80, 73, 1], ['barbora', 85, 73, 1], ['petrov', 89, 73, 0], ['bilavez', 93, 73, 1]]; let n = 0;
    for (const [k, x, y, d] of l) { const [w, h] = spanOf(k, d); let ok = true; for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (!bareTile(a, b)) ok = false; if (ok) { placeSight(k, x, y, d); n++; } else note('stavba ' + k, 'nevešla se'); } note('stavby měst', 'postaveno ' + n); }
  // ---- druhá sada staveb měst: každá na nejbližším volném místě od pravého horního rohu (s okrajem jednoho pole), ať nepřekáží ostatním ukázkám (zámek Třeboň ne vedle letiště, letadla by do něj po vzletu narazila) ----
  { const l = ['kromeriz', 'lednice', 'mikulov', 'decin', 'litomysl', 'zelenahora', 'bazilika', 'karvina', 'domazlice', 'marianky', 'podebrady', 'mostkostel', 'klatovy', 'jurkovic', 'kotnov', 'trebon', 'cbradnice', 'samson', 'veletrh', 'novaradnice']; let n = 0;
    for (const k of l) { const [w, h] = spanOf(k, 1), free = (x, y) => { const H = state.hgt[y][x]; for (let b = y - 1; b <= y + h; b++) for (let a = x - 1; a <= x + w; a++) if (!bareTile(a, b) || state.hgt[b][a] !== H || state.hgt[b + 1][a + 1] !== H) return false; return true; }; let best = null;
      for (let y = 2; y < N - 6; y++) for (let x = 2; x < N - 6; x++) { const d = Math.hypot(N - x, y); if ((!best || d < best.d) && !(k === 'trebon' && x > 54 && x < 80 && y < 20) && !(x < 55 && y > 68 && y < 83) && !(x > 58 && x < 78 && y > 58 && y < 66) && free(x, y)) best = { x, y, d }; }
      if (best) { placeSight(k, best.x, best.y, 1); n++; } else note('stavba ' + k, 'nevešla se'); } note('další stavby měst', 'postaveno ' + n); }
  // ---- stavby Suchdola nad Lužnicí u krátké slepé ulice (x 87–92, y 43–57); celé městečko s řekou, dvorci a místem pro sídlo je na každé nové mapě ----
  { for (let y = 43; y < 58; y++) if (bareTile(89, y)) state.road[y][89] = 2; const l = [['mikulas', 90, 55, 2], ['uradsuchdol', 88, 54, 0], ['kino', 88, 51, 0], ['hotel', 90, 46, 2], ['skola', 88, 46, 0], ['nepomuk', 90, 44, 2], ['dvorec', 90, 51, 2], ['dvorec', 90, 52, 2], ['dvorec', 90, 53, 2]]; let n = 0;
    for (const [k, x, y, d] of l) { const [w, h] = spanOf(k, d); let ok = true; for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (!bareTile(a, b)) ok = false; if (ok) { placeSight(k, x, y, d); n++; } else note('stavba ' + k, 'nevešla se'); } note('stavby Suchdola', 'postaveno ' + n); }
  // ---- městská linka v Telči (mhd.js): tři zastávky co nejdál od sebe a malý autobus, který hned jezdí ----
  { const t = state.towns.find(q => q.name === 'Telč'), l = []; if (t) for (let y = t.y - 7; y <= t.y + 7; y++) for (let x = t.x - 7; x <= t.x + 7; x++) if (inMap(x, y) && state.road[y][x] && canPlace('paxStop', x, y).ok) l.push({ x, y, size: 1, pop: catchment(x, y, 1, 1).pop });
    let best = null; for (const a of l) for (const b of l) for (const c of l) if (a.y * N + a.x < b.y * N + b.x && b.y * N + b.x < c.y * N + c.x && cityPair(a, b) && cityPair(b, c) && cityPair(a, c)) { const v = (a.pop + b.pop + c.pop) * Math.min(cityDist(a, b), cityDist(b, c), cityDist(a, c)); if (!best || v > best.v) best = { v, l: [a, b, c] }; }
    if (!best) note('městská linka', 'nenašlo se místo'); else { best.l.forEach((q, i) => note('městská zastávka ' + (i + 1), put('paxStop', q.x, q.y))); const st = state.stations.slice(-3); note('malý autobus', buyMinibus(state.depots.find(d => d.y >= 70 && d.x === 83))); const k = state.trucks[state.trucks.length - 1]; k.orders = st.map(q => ({ id: q.id })); dispatchTruck(k); note('městská linka', k.out ? 'postavena, autobus jezdí' : 'autobus nevyjel'); } }
  // ---- pískovna (x 24–26, y 88–90) s jezírkem a plovoucím bagrem, cihelna a auto na písek; kolem volné pozemky na dokoupení ----
  // ---- konkurence vozí i zboží: víno z vinohradu do Betova ----
  { const f = state.rivals.firms[0], v = state.inds.vineyard[0]; f.money = Math.max(f.money, 60000); openRivalLoad(f, { a: 'vineyard:' + v.x + ',' + v.y, b: 'm:2', cargo: 'wine' }, 2); const l = f.lines[f.lines.length - 1]; for (let i = 0; i < 120 && f.lines.includes(l) && !l.ready; i++) { state.day++; rivalsDaily(); state.day--; } l.since = state.day; note('konkurence, nákladní linka', l.ready ? 'postavena' : 'nepodařilo se'); state.notice = null; }
  { const x = 24, y = 88; ind('sandpit', B.SANDPIT, x, y, { ...freshPit(x, y), mined: 1900 }); Object.assign(state.inds.sandpit[0].cells[0], { dug: 1900, res: SAND.first - 1900 }); ind('brick', B.BRICK, 34, 87, { n: 0, stone: 0, sand: 0, bricks: 0 }); note('silnice pískovna', commitLine('road', { x: 28, y: 91 }, { x: 38, y: 91 })); note('nakládka písku', put('stop', 29, 91)); note('vykládka písku', put('stop', 36, 91)); note('depo pískovna', put('depot', 32, 90));
    const d = state.depots.find(q => q.x === 32 && q.y === 90), l = [29, 36].map(a => state.stations.find(q => q.x === a && q.y === 91)); if (d && l.every(Boolean)) { note('auto písek', buySandTruck(d)); state.trucks[state.trucks.length - 1].orders = l.map(q => ({ id: q.id })); } }
  // ---- dva z hradů, které jinak stojí jen na skutečné mapě (hrady.js): levý dolní roh (x 2–9, y 90–92) ----
  { let n = 0; for (const [k, x, y] of [['kunetice', 2, 90], ['orlik', 7, 90]]) { let ok = true; for (let b = y; b < y + 3; b++) for (let a = x; a < x + 3; a++) if (!bareTile(a, b)) ok = false; if (ok) { placeSight(k, x, y, 3); n++; } } note('hrady ze skutečné mapy', 'postaveno ' + n); }
  // ---- tři podoby vodojemu (podle roku stavby: 1920, 1935, 1975) ----
  { const free = (x, y) => [0, 1].every(a => [0, 1].every(b => bareTile(x + a, y + b))); let i = 0;
    for (let y = 20; y < 40 && i < 3; y++) for (let x = 20; x < 60 && i < 3; x += 4) if (free(x, y)) { ind('tower', B.TOWER, x, y, { year: [1920, 1935, 1975][i++], n: 0, water: 0, frac: 0 }); x += 2; } }
  // ---- lanovka (hory.js, lanovka3d.js): kopeček vlevo (x 0–12, y 71–85) s vrcholem Sněžky a středisko pod ním ----
  { let ok = true; for (let y = 71; y < 86; y++) for (let x = 0; x < 13; x++) if (!bareTile(x, y)) ok = false; if (ok) { for (let y = 71; y < 86; y++) for (let x = 0; x < 13; x++) state.hgt[y][x] = Math.max(0, Math.min(6, 8 - Math.ceil(Math.max(Math.abs(x - 5.5), Math.abs(y - 78.5), Math.hypot(x - 5.5, y - 78.5) * 0.9)))); heightsChanged(); placeSight('snezka', 5, 78, 1); placeSight('pec', 18, 74, 1); } note('lanovka', ok ? 'postavena' : 'nevešla se'); }
  // ---- rozhledny ze skutečné mapy (hory.js, rozhledny3d.js): louka vlevo (x 1–17, y 65) ----
  { let n = 0; ['klet', 'sneznik', 'libin', 'stepanka', 'diana'].forEach((k, i) => { if (bareTile(1 + i * 4, 65)) { placeSight(k, 1 + i * 4, 65, 1); n++; } }); note('rozhledny', 'postaveno ' + n); }
  // ---- Lednicko-valtický areál (areal.js): drobné stavby mezi rozhlednami, zámek Valtice u lanovky (x 14–17, y 71–73) ----
  { let n = 0; for (const [k, x, y] of [['minaret', 3, 65], ['janohrad', 7, 65], ['rendezvous', 11, 65], ['reistna', 15, 65], ['valtice', 14, 71]]) { const [w, h] = spanOf(k, 1); let ok = true; for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (!bareTile(a, b)) ok = false; if (ok) { placeSight(k, x, y, 1); n++; } } note('areál', 'postaveno ' + n); }
  // ---- společná trasa (orders.js): dva autobusy v depu u Alfova objíždějí všechna tři města a cestou se staví v depu na servis; změna u jednoho platí pro oba ----
  { const d = state.depots.find(q => q.x === 32 && q.y === 15), l = state.stations.filter(s => s.kind === 'pax' && s.y === 14 && !s.air && !s.heli).slice(0, 3); if (d && l.length === 3) { const two = [0, 1].map(() => { note('autobus společná trasa', buyBus(d)); return state.trucks[state.trucks.length - 1]; }); two[0].orders = l.map(s => ({ id: s.id, full: false })); note('servis v trase', addDepot(two[0], 1)); note('společná trasa', shareWith(two[1], two[0])); } }
  state.stations.filter(s => s.rail).forEach((s, i) => { s.built = [1900, 1930, 1965, 2000][i % 4]; });   // nádražní budovy (nadrazi.js) ze všech dob vedle sebe
  // ---- velké silniční oblouky (roadbend.js): okruh na louce (x 27–37, y 5–11), auto bez trasy po něm jezdí volně ----
  { const c = [[27, 5], [37, 5], [37, 11], [27, 11], [27, 5]]; for (let i = 0; i < 4; i++) note('okruh silnice ' + (i + 1), commitLine('road', { x: c[i][0], y: c[i][1] }, { x: c[i + 1][0], y: c[i + 1][1] }));
    note('okruh silnice depo', put('depot', 32, 12)); const d = state.depots.find(q => q.x === 32 && q.y === 12); if (d) { note('okruh silnice auto', buySandTruck(d)); const k = state.trucks[state.trucks.length - 1]; k.orders = []; k.firstOut = state.day; dispatchTruck(k); } }   // firstOut: trasu už hra nenavrhne
  // ---- čtyřproudová silnice ze dvou jednosměrek (oneway.js): louka vlevo (x 4–20, y 32–33), pomalé a dvě rychlejší auta jezdí dokola a předjíždějí se ----
  { const P = (x, y) => ({ x, y }), way = (a, b) => { const m = commitLine('road', a, b); setWay(lineTiles(a, b, false)); return m; };
    note('jednosměrka tam', way(P(4, 33), P(20, 33))); note('jednosměrka zpět', way(P(20, 32), P(4, 32))); note('spojka vpravo', commitLine('road', P(20, 33), P(20, 32))); note('spojka vlevo', commitLine('road', P(4, 32), P(4, 33))); note('depo jednosměrka', put('depot', 12, 34));
    const d = state.depots.find(q => q.x === 12 && q.y === 34); if (d) [0, 1, 2].forEach(i => { note('auto jednosměrka', buySandTruck(d)); const k = state.trucks[state.trucks.length - 1]; k.orders = []; k.firstOut = state.day; if (!i) k.model = 'tatra_43'; dispatchTruck(k); }); }
  // ---- maglev (mag.js): žlab se dvěma nádražími a depem (x 63–87, y 42); vlak se koupí jen ve světě od roku 2027 (volba Rok 2030) ----
  { const P = (x, y) => ({ x, y }); note('maglev', commitLine('mag', P(63, 42), P(87, 42))); note('nádraží maglev Z', commitLine('railStation', P(64, 42), P(68, 42))); note('nádraží maglev V', commitLine('railStation', P(82, 42), P(86, 42))); note('depo maglev', put('railDepot', 74, 43));
    const d = state.depots.find(q => q.x === 74 && q.y === 43), ends = [64, 82].map(x => state.stations.find(s => s.rail && s.x === x && s.y === 42)), loco = LOCOS.find(l => l.kind === 'maglev' && l.year <= currentYear());
    if (d && loco && ends.every(Boolean)) { note('vlak maglev', buyTrain(d, loco.id, ['pax', 'mail'])); const k = state.trucks[state.trucks.length - 1]; if (k.type === 'train') { k.orders = ends.map(s => ({ id: s.id })); dispatchTruck(k); } } }
  // ---- Pendolino: elektrifikovaná trať s měnírnou (x 3–27, y 55); jednotka se koupí jen ve světě od roku 2005 ----
  { const P = (x, y) => ({ x, y }); note('trať Pendolino', commitLine('rail', P(3, 55), P(27, 55))); note('nádraží Pendolino Z', commitLine('railStation', P(4, 55), P(8, 55))); note('nádraží Pendolino V', commitLine('railStation', P(22, 55), P(26, 55))); note('depo Pendolino', put('railDepot', 14, 56));
    for (const [x, side] of [[4, 'západ'], [22, 'východ']]) { const s = state.stations.find(s => s.rail && s.x === x && s.y === 55); if (s && state.towns[0]) s.name = 'Nádraží ' + state.towns[0].name + ', rychlík ' + side; }
    const d = state.depots.find(q => q.x === 14 && q.y === 56), ends = [4, 22].map(x => state.stations.find(s => s.rail && s.x === x && s.y === 55)), loco = LOCOS.find(l => l.unit && l.year <= currentYear());
    if (d && loco && ends.every(Boolean)) { note('trolej Pendolino', commitLine('wire', P(4, 55), P(26, 55))); note('měnírna Pendolino', put('subst', 17, 54)); note('vedení Pendolino', commitLine('pline', P(46, ry - 2), P(17, 54))); note('vlak Pendolino', buyTrain(d, loco.id, ['pax', 'pax'])); const k = state.trucks[state.trucks.length - 1]; if (k.type === 'train') { k.orders = ends.map(s => ({ id: s.id })); dispatchTruck(k); } } }
  state.money = 800000;
  // hotová přehrada (x 21–37, y 71–83, hraze.js): řeka teče dolů, nádrž je o 2 výšky výš než voda pod hrází, po koruně (y 77) vede silnice a auto jezdí přes hráz a most pod ní dokola
  { const X = x => Math.min(x, 59 - x), hi = x => Math.max(0, Math.min(3, X(x) - 23)), low = { 78: [1, 2, 3, 1], 79: [0, 1, 2, 1], 80: [0, 0, 1, 0] };   // X = zrcadlově podle osy řeky
    for (let y = 72; y < 84; y++) for (let x = 22; x < 38; x++) state.hgt[y][x] = y > 80 ? 0 : y > 77 ? low[y][X(x) - 24] || 0 : y > 73 && X(x) > 27 ? 2 : Math.min(y - 71, hi(x));
    for (let y = 71; y < 84; y++) for (let x = 21; x < 38; x++) { state.map[y][x] = x > 27 && x < 31 && y > 73 && y !== 77 ? T.WATER : T.GRASS; state.stock[y][x] = 0; }
    state.walls = [{ name: 'Zkušební hráz', year: state.startYear, x: 26, y: 77, ax: 'y', d: 1, n: 7, w0: 2, w1: 4, lo: 0, hi: 2 }]; layCrowns(); waterChanged(); heightsChanged();
    const c = [[26, 77], [22, 77], [22, 82], [27, 82]], d = [[32, 77], [36, 77], [36, 82], [31, 82]]; for (const l of [c, d]) for (let i = 0; i < 3; i++) note('okruh přes hráz ' + (l === c ? i + 1 : i + 4), commitLine('road', { x: l[i][0], y: l[i][1] }, { x: l[i + 1][0], y: l[i + 1][1] }));
    note('most pod hrází', buildBridge(planBridge(lineTiles({ x: 27, y: 82 }, { x: 31, y: 82 }), false), 5)); note('depo u hráze', put('depot', 24, 81)); const q = state.depots.find(o => o.x === 24 && o.y === 81); if (q) { note('auto přes hráz', buySandTruck(q)); const k = state.trucks[state.trucks.length - 1]; k.orders = []; k.firstOut = state.day; dispatchTruck(k); } }
  // ohlášená přehrada na břehu řeky (x 62–64, y 48–50, dams.js): 21. 7. se začne napouštět
  state.dams = [{ name: 'Zkušební', year: state.startYear, due: 200, run: [48, 49, 50].map(y => y * N + 62 + '+3').join(), st: 1, told: 2 }];
  // hluboké údolí budoucí přehrady (x 47–59, y 46–57, udoli.js): řeka dole mezi skalami, od 21. 7. voda 180 dní stoupá a zničí silnici, která v údolí zůstala
  { const side = y => Math.max(0, Math.min(3, y - 46, 58 - y)); for (let y = 46; y < 59; y++) for (let x = 47; x < 60; x++) state.hgt[y][x] = x > 50 && x < 57 && y > 49 && y < 55 ? 2 : Math.max(state.hgt[y][x], x > 56 ? Math.min(side(y), 60 - x, Math.max(0, Math.abs(y - 52) - 1)) : Math.min(side(y), x - 47, 60 - x));
    for (let y = 46; y < 58; y++) for (let x = 47; x < 60; x++) { const lake = x > 50 && x < 56 && y > 49 && y < 54; state.map[y][x] = lake || x > 56 && y > 50 && y < 53 ? T.WATER : T.GRASS; state.stock[y][x] = 0; }
    const w = { name: 'Zkušební údolí', year: state.startYear, x: 56, y: 49, ax: 'x', d: 1, n: 6, w0: 2, w1: 3, lo: 0, hi: 2 }, d = { name: w.name, year: state.startYear, due: 200, run: [50, 51, 52, 53].map(y => y * N + 51 + '+5').join(), st: 0 }; state.walls.push(w); state.dams = [...state.dams, d]; note('hluboké údolí', carveValley(w, d) ? 'vyhloubeno' : 'nejde'); openWorks(d.name, { stone: 40, sand: 20 });   // staveniště: materiál ze zastávky do 5 polí od hráze
    note('silnice v údolí', commitLine('road', { x: 51, y: 53 }, { x: 54, y: 53 })); d.st = 1; d.told = 2; state.walls = [...state.walls]; waterChanged(); heightsChanged(); }
  // ---- konkurence má i vlak: nejvýnosnější linka, na kterou se ve zbylém místě vejde trať (rivalrail.js) ----
  { const f = state.rivals.firms[0], cash = f.money; let l = null, tries = 0; f.money = 400000;
    for (const o of trainOffers(true, a => f.lines.some(q => q.a === a)).sort((a, b) => b.profit - a.profit)) { if (tries++ > 25) break; if (!planRail(placeOf(o.a), placeOf(o.b), o.train.len)) continue; l = openRivalTrain(f, o); for (let i = 0; i < 160 && f.lines.includes(l) && !l.ready; i++) { state.day++; rivalsDaily(); state.day--; } if (l.ready) break; l = null; }
    if (l) l.since = state.day; f.money = cash; note('konkurence, vlaková linka', l ? 'postavena' : 'nepodařilo se'); state.notice = null; }
  state.pops = [];   // cedulky s cenami staveb by po spuštění zakryly mapu
  lastLog = log;
  return log;   // výsledky staveb: dvojice [co, hlášení], jen pro ladění a kontrolu (tools/smoke-testworld.js)
}

// ---- rychlé vyzkoušení ročních období a počasí (tlačítka v Nastavení, jen v Testovacím světě) ----
// Datum se posune vždy jen dopředu (peníze a zásoby se nemění), takže se nic nerozbije, jen vozidla o tu dobu zestárnou.
const TRY = [[20, 'zima'], [115, 'jaro'], [200, 'léto'], [280, 'podzim'], [380, 'zima']];
export const isTestWorld = () => state.map.length === TEST_SIZE;
const jump = day => { state.day = day; syncPrices(); state.redraw = true; };
const nextSeason = () => TRY.find(q => q[0] > state.day % 360);
export const seasonName = () => nextSeason()[1];
export function jumpSeason() { jump(Math.floor(state.day / 360) * 360 + nextSeason()[0]); }
// Nejbližší den, kdy hodně prší (snow = false) nebo sněží (snow = true).
export function jumpWeather(snow) { for (let d = state.day + 1; d < state.day + 1500; d++) if ((snow ? snowfallNow : rainNow)(d) > 0.75) return jump(d); }
