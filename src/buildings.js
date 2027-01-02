// Stavění, bourání a popis budov.
// BUILDING_TYPES je připravená na budoucí výrobní řetězce: inputs = co budova spotřebuje, outputs = co vyrobí.
import { yearOf } from './eras.js';
import { hurtNote } from './raids.js';
import { gasDepot } from './valka.js';
import { worksAt, worksText } from './staveniste.js';
import { czk } from './currency.js';
import { bridgeById, bridgeCode, isRailBridge, AIR, B, CITY, T, DAY_TICKS, COST, CARGO, DEMOLISH_COST, BRIDGES, bridgeType, N, NY, SIZE, bldH, isAirport, STATION_TYPES, KEEP_CLEAR_DAYS, HOUSE_NAMES, TOWN_SIZES, RATE, INDUSTRY_LEVELS, INDUSTRY_TYPES, SAND, levelOf, nearOf, upgradeCost, PLANT_BATCH, REGROW_DAYS, SHAFT_RESERVE, QUARRY_STOCK_MAX, FARM_STOCK_MAX, IRON_STOCK_MAX, STEEL_STOCK_MAX, GOODS_STOCK_MAX, WELL_STOCK_MAX, TOWER_STOCK_MAX, WATER_PER_POP, shaftCost, industryOfCode, wagonsFit, POWER_USE, RENEW, renewOf } from './config.js';
import { state, notify } from './state.js';
import { doomed, zoneNote, crownAt } from './zones.js';
import { book } from './finance.js';
import { planWire, commitWire, dropWire } from './wire.js';
import { planMagOn, commitMagOn, dropMag, adoptMag } from './mag.js';
import { airportUsed, airportNote } from './airtraffic.js';
import { heliportLines, heliportUsed } from './heli.js';
import { airportAdvice, airportBooks, portUpkeep, lockUpkeep } from './airecon.js';
import { laneAt, besideLock, lockNear, rise, isLock } from './locks.js';
import { buildBuoy, buoyAt, buoyName, planBuoy, razeBuoy } from './bojky.js';
import { addYard, yardInfo } from './lodenice.js';
import { portSpot, snapPort, nearPort, dockOf, portStation, portLinks, portsReachable, waterChanged, isWater, isCanal, waterLevel } from './ships.js';
import { planPline, commitPline, subSpot, snapSub, addSub, removeSub, removeLineAt, lineBlocks, subLines, plantLines, tileNote, touchPower, SUB_HELP, exportSpot, snapExport, addExport, removeExport, exportLines, exportHint, EXPORT_HELP, useLines, townPower, addRenew, removeRenew, renewLines, RENEW_HELP } from './power.js';
import { renewSpot, renewHint } from './renew.js';
import { roadProfile, relevel, applyLevels, padFit, stepsAround, healStep } from './roadslope.js';
import { roadFaces, joinRails, joinRoads, nearMiss, joinStation, clearCuts, splitStation } from './raillinks.js';
import { planSignal, toggleSignal, removeSignalAt, railsTouched, signalSpot } from './traffic.js';
import { planKind, bridgeKind } from './lift.js';
import { PAX_WAIT_MAX, MAIL_WAIT_MAX } from './config.js';
import { planDig, commitDug, shapeLand } from './terraform.js';
import { ratingLines, serviceLine } from './stoprating.js';
import { joinsAt, addPart, absorb, dropPart, mergeable, between, sameKind, fits, PER_TILE, PARTS, SIDE } from './stands.js';
import { plotOk, landShut, landText, landBack, takeLand, dropLand, ownLand } from './land.js';
import { stopTiles, roomFactor, boxOf, DOORS, tileCorners, stationAtTile, stW, stH, inMap, isCut, isRailPassable, railLaneAxis, freeArea, setBuilding, clearBuilding, isNear, rectDist, isPassable, laneAxis, roadJoined, isFlat, tileBase, dgBit, slopeAxis, roadSlopeOk, rawCorners, canFound, foundCost, foundLevel, bridgeAxis, countTiles, isRamp, isWallRamp, edgeLevel, railJoined, deepAt, tubeAt } from './world.js';
import { dropDeep, occupied, putDeep, settleDeep, under } from './deep.js';
import { railProfile, isDiag, nearSlope, longClimb, FILL_MAX, CLIMB_MAX } from './railslope.js';
import { railPath } from './railpath.js';
import { T_MAX } from './curves.js';
import { forestNear, hasLoadStop } from './production.js';
import { townOfHouse, houseType, housePop, houseYear } from './towns.js';
import { styleAt } from './houseart.js';
import { lookAt } from './estates.js';
import { stationById, stationGone, stationBack, vehName, CS_MAX } from './trucks.js';
import { borderInfo, importStationLines, cargoOn, oreAbroad } from './import.js';
import { breweryInfo, breweryStation } from './brewery.js';
import { addPlot, canGrow, pitOf, plotCost, plotWhy, sandInfo } from './sandpit.js';
import { nuclearInfo } from './nuclear.js';
import { growthLines } from './growth.js';
import { rivalStopLine } from './rivals.js';
import { hqCost, hqInfo, placeHq } from './hq.js';
import { claimRoad, dropRoad, roadOwner, claimRail, dropRail, railOwner, railForeign, GONE } from './owner.js';
import { rivalInfo, rivalAt } from './rivalinfo.js';
import { firmSquareAt, squareFree } from './firmplace.js';
import { streetDemolition, streetGone, advertise, fundTown, townWorks } from './townwork.js';
import { houseDemolition, houseGone, noteTrees, ratingLine, plantTown, bribeTown } from './rating.js';
import { castleRows } from './castles.js';
import { cityBridge, cityBridgeName } from './praha.js';
import { sightInfo, sightTitle } from './sightinfo.js';
import { defaultName } from './stopname.js';
import { industryName } from './names2.js';
import { cityMonth, cityText, hasCityLine, roadStop } from './mhd.js';
import { catchment, townReach, paxPerMonth, townById, waitingText } from './passengers.js';

export const BUILDING_TYPES = {
  lumber:  { code: B.LUMBER,  name: 'Lesní těžba', inputs: [],        outputs: ['dřevo'] },
  sawmill: { code: B.SAWMILL, name: 'Pila',        inputs: ['dřevo'], outputs: ['prkna'] },
  quarry:  { code: B.QUARRY,  name: 'Lom',         inputs: [],        outputs: ['kámen'] },
  sandpit: { code: B.SANDPIT, name: 'Pískovna',    inputs: [],        outputs: ['písek'] },
  brick:   { code: B.BRICK,   name: 'Cihelna',     inputs: ['kámen nebo písek'], outputs: ['cihly'] },
  farm:    { code: B.FARM,    name: 'Farma',       inputs: [],        outputs: ['obilí'] },
  mill:    { code: B.MILL,    name: 'Mlýn',        inputs: ['obilí'], outputs: ['jídlo'] },
  iron:    { code: B.IRON,    name: 'Železný důl', inputs: [],        outputs: ['ruda'] },
  smelter: { code: B.SMELTER, name: 'Huť',         inputs: ['ruda', 'uhlí'], outputs: ['ocel'] },
  factory: { code: B.FACTORY, name: 'Továrna',     inputs: ['ocel'],  outputs: ['výrobky'] },
  well:    { code: B.WELL,    name: 'Studna',      inputs: [],        outputs: ['voda'] },
  tower:   { code: B.TOWER,   name: 'Vodojem',     inputs: ['voda'],  outputs: [] },
  hopyard: { code: B.HOPYARD, name: 'Chmelnice',   inputs: ['voda (nepovinná)'], outputs: ['chmel'] },
  brewery: { code: B.BREWERY, name: 'Pivovar',     inputs: ['chmel', 'obilí'], outputs: ['pivo'] },
  vineyard: { code: B.VINEYARD, name: 'Vinohrad',  inputs: [],        outputs: ['víno'] },
  border:    { code: B.BORDER,    name: 'Hraniční nádraží', inputs: [], outputs: ['jaderné palivo a ruda (dovoz)'] },
  nuclear:   { code: B.NUCLEAR,   name: 'Jaderná elektrárna', inputs: ['jaderné palivo'], outputs: ['elektřina'] },
  depot:   { code: B.DEPOT,   name: 'Depo',        inputs: [],        outputs: [] },
  railDepot: { code: B.RDEPOT, name: 'Železniční depo', inputs: [], outputs: [] },
  subst:   { code: B.SUBST,   name: 'Měnírna',     inputs: [],        outputs: [] },
  exportSub: { code: B.EXPORT, name: 'Hraniční rozvodna', inputs: [],   outputs: [] },
  station: { code: null,      name: 'Zastávka',    inputs: [],        outputs: [] }, // nákladní: nakládka nebo vykládka podle polohy; osobní
};
const TERRAIN_NAMES = ['Tráva', 'Les', 'Voda'];
export const stationAt = o => state.stations.find(s => s.x === o.x && s.y === o.y) || state.stations.find(s => s.more && s.more.some(q => q.x === o.x && q.y === o.y));

// Odečte peníze a ukáže u pole červenou částku.
export function spend(amount, x, y, quiet, cat) {
  state.money -= amount; book(cat || 'build', -amount); if (!cat || cat === 'build') (state.sfxQ || (state.sfxQ = [])).push('build');   // zvuk stavby (sound.js)
  if (!quiet) state.pops.push({ x, y, t: 0, text: '-' + amount + ' ' + czk(), color: '#ff8d8d' });
  railsTouched(); state.hudDirty = true; state.redraw = true;
}

// ---- silnice (staví se hned, po jedné dlaždici, tahem prstu) ----
// Silnice na volnou trávu nebo na les (strom se pokácí za příplatek DEMOLISH_COST.forest); na svahu jen ve směru svahu
// (axis = směr čáry; u jednoho pole stačí rovný svah).
const slopeFits = (x, y, axis) => axis ? roadSlopeOk(x, y, axis) : slopeAxis(x, y) !== 'bad';
// Základ (plošina ve výšce nejvyššího rohu): kde svah nesedí, stavba se postaví na srovnané plošině za příplatek COST.foundation za zvednutý roh.
const topOf = (x, y) => Math.max(...rawCorners(x, y));
const needFound = (x, y, axis) => !slopeFits(x, y, axis);
const fCost = (x, y, axis) => needFound(x, y, axis) ? foundCost(x, y, topOf(x, y), COST.foundation) : 0;
const clearStale = (x, y) => { if (state.fnd[y][x] && foundLevel(x, y) < 0) state.fnd[y][x] = 0; };   // zbytek základu po zbourané stavbě
const setFound = (x, y) => { state.fnd[y][x] = topOf(x, y) + 1; };
// Směr čáry v mřížce grid (silnice nebo koleje) na poli (x, y) podle sousedů: 'x', 'y', 'both' (křižovatka) nebo 'none'.
const gridAxis = (grid, x, y) => {
  const g = (a, b) => inMap(a, b) && grid[b][a] && grid[b][a] !== 2 && !isCut(x, y, a - x, b - y, grid === state.road);   // 2 = jen šikmá kolej, s rovnými sousedy se nespojuje; kolej nebo silnice vedle, která není spojená, se nepočítá
  const h = g(x - 1, y) || g(x + 1, y), v = g(x, y - 1) || g(x, y + 1);
  return h && v ? 'both' : h ? 'x' : v ? 'y' : 'none';
};
// Přejezd: rovná čára protíná rovnou kolmo (v zatáčce a křižovatce by kolej končila v silnici nebo vedla po ní); šikmá kolej vede přes silnici a silnice přes rovnou šikmou (ne přes výhybku).
// Bez směru tahu (jedno klepnutí) se směr vezme ze sousedů vlastní čáry, jinak kolmo na tu druhou. Leží vodorovně: ve svahu se druhá čára před ním a za ním přestaví na rampu (relevel).
const PERP = { x: 'y', y: 'x' }, straightDg = (x, y) => state.rail[y][x] === 2 && (state.dg[y][x] === 5 || state.dg[y][x] === 10);
// Šikmý přejezd musí silnici opravdu překřížit: na sousedních polích šikmé čáry silnice není, jinak by kolej běžela po ní.
const alongRoad = (x, y) => { const d = state.dg[y][x] === 5 ? 1 : -1; return [-1, 1].some(s => inMap(x + s, y + s * d) && state.road[y + s * d][x + s]); };
const crossOk = (other, x, y, axis) => {
  const rails = other === state.rail, o = gridAxis(other, x, y), n = axis || gridAxis(rails ? state.road : state.rail, x, y), ax = n === 'x' || n === 'y' ? n : PERP[o];
  if (rails && other[y][x] === 2 ? !straightDg(x, y) || !isFlat(x, y) || alongRoad(x, y) : !ax || state.dg[y][x] || (o !== PERP[ax] && o !== 'none')) return false;
  return !isRamp(x, y) && !isWallRamp(x, y) && (isFlat(x, y) || (canFound(x, y) && !!relevel(rails, x, y, topOf(x, y)))) && state.map[y][x] === T.GRASS && !state.bridge[y][x] && !state.tunnel[y][x];
};
const roadOk = (x, y, axis) => inMap(x, y) && !doomed(x, y) && !landShut(x, y) && (state.map[y][x] === T.GRASS || state.map[y][x] === T.FOREST) && !state.bld[y][x] && !state.road[y][x] && !state.mag[y][x] && !state.tunnel[y][x] && !state.bridge[y][x] && (slopeFits(x, y, axis) || canFound(x, y))
  && (!state.rail[y][x] || crossOk(state.rail, x, y, axis));
export const roadFits = roadOk;   // smí tu ve směru axis vést silnice? (rivalbuild.js)
const railOk = (x, y, axis) => inMap(x, y) && !doomed(x, y) && !landShut(x, y) && (state.map[y][x] === T.GRASS || state.map[y][x] === T.FOREST) && !state.bld[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && (slopeFits(x, y, axis) || canFound(x, y))
  && (!state.road[y][x] || crossOk(state.road, x, y, axis));
// Cena jednoho pole tahu; hotová silnice nebo kolej nic nestojí.
export const layCost = (rail, t, axis) => (rail ? railThere : roadThere)(t.x, t.y, axis) ? 0 : (rail ? railCost : roadCost)(t.x, t.y, axis);
const roadCost = (x, y, axis) => COST.road + fCost(x, y, axis) + (state.map[y][x] === T.FOREST ? DEMOLISH_COST.forest : 0);
const railCost = (x, y, axis) => COST.rail + fCost(x, y, axis) + (state.map[y][x] === T.FOREST ? DEMOLISH_COST.forest : 0);
const lineAxis = tiles => tiles.length > 1 ? (tiles[1].x !== tiles[0].x ? 'x' : 'y') : null;
// Přejezd ve svahu: druhá čára se před ním a za ním zvedne na rampu, ať na ní nevznikne schod.
const levelCross = (rail, x, y) => { if (!(rail ? state.rail : state.road)[y][x] || isFlat(x, y)) return; const l = relevel(rail, x, y, topOf(x, y)); if (l) applyLevels(l); };
export function placeRoad(x, y, quiet, axis) {
  if (!roadOk(x, y, axis)) return false;
  clearStale(x, y); const c = roadCost(x, y, axis), nf = needFound(x, y, axis);
  if (state.money < c) return false;
  levelCross(true, x, y); if (nf) setFound(x, y);
  if (state.map[y][x] === T.FOREST) { state.map[y][x] = T.GRASS; state.stock[y][x] = 0; }   // pokácený les už nenaroste
  state.road[y][x] = 1; claimRoad(x, y); spend(c, x, y, quiet);
  return true;
}
export function placeRail(x, y, quiet, axis) {
  if (!railOk(x, y, axis)) return false;
  clearStale(x, y); const c = railCost(x, y, axis), nf = needFound(x, y, axis);
  if (state.money < c) return false;
  levelCross(false, x, y); if (nf) setFound(x, y);
  if (state.map[y][x] === T.FOREST) { state.map[y][x] = T.GRASS; state.stock[y][x] = 0; }
  state.rail[y][x] = 1; state.hole[y][x] = 0; claimRail(x, y); spend(c, x, y, quiet);   // výmol pod kolejí zmizí
  return true;
}
// Pole, na kterém už kolej je a tah po ose axis z něj může začít, skončit na něm, nebo ho přejít (vznikne výhybka, propojení nebo křížení).
const railThere = (x, y, axis) => { if (!inMap(x, y) || !isRailPassable(x, y) || railForeign(x, y) || state.rail[y][x] === 2 || state.bld[y][x] === B.RDEPOT) return false; const l = railLaneAxis(x, y); return !l || l === axis; };
const roadThere = (x, y, axis) => { if (!inMap(x, y) || !isPassable(x, y) || (state.bld[y][x] && state.bld[y][x] !== B.STOP)) return false; const l = laneAxis(x, y); return !l || l === axis; };   // totéž pro silnici
const roadless = tiles => tiles.filter(t => inMap(t.x, t.y) && !isPassable(t.x, t.y)), roadsOf = bare => bare.filter(t => isPassable(t.x, t.y));
const railless = tiles => tiles.filter(t => inMap(t.x, t.y) && !isRailPassable(t.x, t.y)), laidOf = bare => bare.filter(t => isRailPassable(t.x, t.y));   // pole tahu bez koleje před stavbou → ta, na kterých pak vznikla
// Tah skončí těsně vedle hotové silnice (koleje) a nespojí se s ní: rada do náhledu i do hlášky po stavbě.
export const GAP_NOTE = { road: '<b>Silnice se nespojí</b>: dotáhni až na druhou.', rail: '<b>Koleje se nespojí</b>: dotáhni až na druhou.' };
const gapAt = (mode, tiles) => { const ax = lineAxis(tiles), road = mode === 'road'; return nearMiss(tiles, road, (x, y) => (road ? roadOk : railOk)(x, y, ax)); };
export const tryRail = t => { if (inMap(t.x, t.y) && railOk(t.x, t.y) && longClimb([t])) return LONG; const bare = railless([t]), gap = gapAt('rail', [t]), ok = placeRail(t.x, t.y); if (ok) joinRails([t], laidOf(bare)); return ok ? 'Kolej postavena.' + (gap ? ' ' + GAP_NOTE.rail : '')
  : 'Koleje lze stavět na trávu a les (' + COST.rail + ' ' + czk() + ', les +' + DEMOLISH_COST.forest + ' ' + czk() + '), na kopci jen do směru svahu. Přejezd přes silnici jde jen kolmo na rovnou silnici, nebo šikmou kolejí, která ji celou překříží.'; };
export const tryRoad = t => {
  const forest = inMap(t.x, t.y) && state.map[t.y][t.x] === T.FOREST, plan = planRoad([t]), ok = roadOk(t.x, t.y) && commitRoad([t], plan).laid;
  return ok ? 'Silnice postavena' + (forest ? ' (les vykácen, +' + DEMOLISH_COST.forest + ' ' + czk() + ')' : '') + '.' + (plan.apart ? ' ' + APART : plan.gap ? ' ' + GAP_NOTE.road : '')
    : 'Silnici lze stavět na trávu a les (' + COST.road + ' ' + czk() + ', les +' + DEMOLISH_COST.forest + ' ' + czk() + ' za vykácení).';
};
// ---- silnice s výškami (roadslope.js): každé pole navazuje na sousední, i na hotovou silnici, kde je potřeba, stojí na rampě se zídkou ----
export const STEEP_ROAD = 'Tady je <b>moc velký rozdíl výšek</b>. Začni o pár polí dřív, nebo postav <b>tunel</b>.', APART = 'Na sousední silnici <b>nenaváže</b>: leží jinak vysoko.';
function planRoad(tiles) {
  const axis = lineAxis(tiles), pr = roadProfile(tiles, { can: t => roadOk(t.x, t.y, axis), there: t => roadThere(t.x, t.y, axis), faces: roadFaces, cross: t => !state.rail[t.y][t.x] ? undefined : isFlat(t.x, t.y) ? tileCorners(t.x, t.y)[0] : topOf(t.x, t.y) });
  if (!pr) return { mode: 'road', tiles: tiles.map(t => ({ x: t.x, y: t.y, ok: false })), more: [], cost: 0, ok: 0, poor: false, steep: true, why: 'moc velký rozdíl výšek', msg: STEEP_ROAD };
  let money = state.money, cost = 0, ok = 0, poor = false, fill = 0; const steep = pr.stop >= 0, pre = pr.more.filter(q => !q.at), post = pr.more.filter(q => q.at), pay = c => { if (c > money) { poor = true; return false; } money -= c; cost += c; return true; }, more = [];
  const old = q => { if (!poor && pay(q.pay)) { more.push(q); fill += q.pay; } }; pre.forEach(old);
  const out = pr.tiles.map((t, i) => {
    let good = t.ok && !(steep && i > pr.stop); const base = t.old ? 0 : COST.road + (good && state.map[t.y][t.x] === T.FOREST ? DEMOLISH_COST.forest : 0), c = base + t.pay; if (good && c && (poor || !pay(c))) good = false;
    if (good) { ok++; fill += t.pay; } return { x: t.x, y: t.y, ok: good, c, old: t.old, f: t.f, s: good && t.f ? t.c : undefined };
  });
  if (!poor && !steep) post.forEach(old);
  return { mode: 'road', tiles: out, more, cost, ok, poor, steep, fill, apart: pr.apart && !poor && !steep, why: steep && !poor ? 'moc velký rozdíl výšek' : undefined, msg: steep && !poor ? STEEP_ROAD : pr.apart && !poor ? APART : undefined, gap: !poor && !steep && !pr.apart && gapAt('road', tiles) };
}
// Postaví silnici podle plánu. Vrací { laid: nová pole, cut: vykácená, last, joined }.
function commitRoad(tiles, plan) {
  const bare = roadless(tiles); let cut = 0, last = null; applyLevels(plan.more); plan.more.forEach(q => spend(q.pay, q.x, q.y, true));
  for (const t of plan.tiles) {
    if (!t.ok) continue; if (t.old) { if (t.f !== undefined) { state.fnd[t.y][t.x] = t.f; spend(t.c, t.x, t.y, true); } continue; }
    levelCross(true, t.x, t.y); if (state.map[t.y][t.x] === T.FOREST) { state.map[t.y][t.x] = T.GRASS; state.stock[t.y][t.x] = 0; cut++; }
    state.fnd[t.y][t.x] = t.f || 0; state.road[t.y][t.x] = 1; claimRoad(t.x, t.y); spend(t.c, t.x, t.y, tiles.length > 1); last = t;
  }
  const laid = roadsOf(bare), joined = joinRoads(tiles, laid); if (laid.length || joined || plan.more.length) { railsTouched(); state.redraw = true; } return { laid: laid.length, cut, last, joined };
}

// Číslo s počtem polí česky: 1 pole, 2–4 pole, 5 polí.
export const fields = n => n + (n < 5 ? ' pole' : ' polí');

// ---- mosty: táhnou se od trávy přes vodu na trávu, pak hráč vybere typ ----
// tiles = rovná čára od začátku do konce. Vrací { ok, msg } nebo plán mostu s cenami všech typů.
// Řeka leží níž než krajina, takže most začíná až nahoře za břehem: konce ve svahu se posunou ven na rovinu (nejvýš o 3 pole), když je na obou stranách stejně vysoko.
function bankOut(tiles) {
  const n = tiles.length, a = tiles[0], b = tiles[n - 1]; if (n < 3 || !tiles.slice(1, -1).every(t => inMap(t.x, t.y) && state.map[t.y][t.x] === T.WATER)) return null; const dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
  const out = (t, s) => { for (let i = 0; i < 4; i++) { const x = t.x + dx * s * i, y = t.y + dy * s * i; if (!inMap(x, y) || state.map[y][x] === T.WATER) return null; if (isFlat(x, y)) return { x, y }; } return null; };
  const p = out(a, -1), q = out(b, 1); return p && q && tileBase(p.x, p.y) === tileBase(q.x, q.y) && (p.x !== a.x || p.y !== a.y || q.x !== b.x || q.y !== b.y) ? lineTiles(p, q) : null;
}
export function planBridge(tiles, rail) { const wide = bankOut(tiles), p = wide && planSpan(wide, rail); return p && p.ok ? p : planSpan(tiles, rail); }
function planSpan(tiles, rail) {
  const fail = msg => ({ ok: false, msg }), own = rail ? state.rail : state.road, other = rail ? state.road : state.rail;
  if (tiles.length < 3) return fail('Most táhni od <b>trávy</b> přes vodu až na <b>trávu</b> na druhém břehu.');
  const a = tiles[0], b = tiles[tiles.length - 1], water = tiles.slice(1, -1);
  const land = t => inMap(t.x, t.y) && landOk(t.x, t.y) && !state.bld[t.y][t.x];   // tráva, klidně se silnicí, nebo les (vykácí se)
  if (!land(a) || !land(b)) return fail('Most musí začínat i končit na <b>trávě</b> nebo ' + (rail ? 'koleji' : 'silnici') + ' (ne na vodě ani na budově).');
  if ([a, b].some(t => other[t.y][t.x])) return fail(rail ? 'Železniční most nesmí začínat ani končit na silnici.' : 'Silniční most nesmí začínat ani končit na kolejích.');
  const ax = lineAxis(tiles);
  const allWater = water.every(t => state.map[t.y][t.x] === T.WATER), low = Math.max(...water.map(t => waterLevel(t.x, t.y)));   // low = hladina pod mostem (u kanálu víc než 0)
  if ([[a, water[0]], [b, water[water.length - 1]]].some(([p, q]) => (rail && isRamp(p.x, p.y) || isWallRamp(p.x, p.y)) && edgeLevel(p.x, p.y, q.x - p.x, q.y - p.y) !== (allWater ? low : tileBase(p.x, p.y)))) return fail('Konec mostu nesmí být na <b>náspu nebo opěrné stěně ve výšce</b>, na kterou most nenaváže.');
  let base = low;   // výška mostovky: mosty přes vodu ve výšce hladiny, mosty přes údolí výška konců
  if (allWater) {
    if (!roadSlopeOk(a.x, a.y, ax) || !roadSlopeOk(b.x, b.y, ax)) return fail('Konec mostu musí být na rovině nebo na svahu, který stoupá <b>ve směru mostu</b>.');
  } else {   // most přes souš (údolí): oba konce na rovině ve stejné výšce a pod mostem jen prázdná tráva nebo voda, níž než mostovka
    if (!isFlat(a.x, a.y) || !isFlat(b.x, b.y) || tileBase(a.x, a.y) !== tileBase(b.x, b.y)) return fail('Most přes souš musí mít oba konce na <b>rovině ve stejné výšce</b>.');
    base = tileBase(a.x, a.y);
    const under = t => state.map[t.y][t.x] === T.WATER || (landOk(t.x, t.y) && !state.bld[t.y][t.x] && !state.road[t.y][t.x] && !state.rail[t.y][t.x] && !state.tunnel[t.y][t.x]);
    if (!water.every(under)) return fail('Pod mostem smí být jen <b>prázdná tráva, les nebo voda</b> (ne budova, silnice ani koleje).');
    if (water.some(t => { const c = rawCorners(t.x, t.y); return Math.max(...c) > base || Math.min(...c) >= base; }))   // břeh smí sahat až k mostovce, rovina ne
      return fail('Terén pod mostem musí být aspoň o <b>1 výšku níž</b> než konce mostu; přes kopec postav tunel.');
  }
  if (water.some(t => state.bridge[t.y][t.x])) return fail('Tudy už most vede.');
  if (water.some(t => lockNear(t.x, t.y, ax === 'x' ? 0 : 1, ax === 'x' ? 1 : 0))) return fail('Most nemůže vést přes <b>zdymadlo</b> ani těsně u něj, posuň ho aspoň o 4 pole.');
  const ends = [a, b].filter(t => !own[t.y][t.x]);   // na koncích mostu se postaví silnice nebo kolej
  const len = water.length;
  const wood = [a, b, ...water].reduce((s, t) => s + woodCost(t.x, t.y), 0), kind = planKind(water, base - low), extra = wood + (kind === 'lift' ? COST.lift : 0);   // zvedací most má věže a stroj navíc (lift.js)
  const options = BRIDGES.map(br => ({ id: br.id, total: extra + len * br.cost + ends.length * (rail ? COST.rail : COST.road), fits: len <= br.max }));
  return { ok: true, a, b, water, ends, len, options, base, low, rail: !!rail, kind };
}
// Postaví most typu id podle plánu (plán se znovu ověří, mapa se mezitím mohla změnit). Vrací hlášku.
export function buildBridge(plan, id) {
  const p = planBridge(lineTiles(plan.a, plan.b), plan.rail);
  if (!p.ok) return p.msg;
  const br = bridgeById(id), o = p.options.find(q => q.id === id);
  if (!o.fits) return br.name + ' most je moc krátký: přes ' + fields(p.len) + ' vody nevede (nejvýš ' + br.max + ').';
  if (state.money < o.total) return 'Nemáš dost peněz (' + o.total + ' ' + czk() + ').';
  const line = lineTiles(p.a, p.b), bare = railless(line), bareR = roadless(line);
  [p.a, p.b, ...p.water].forEach(t => clearWood(t.x, t.y, 1, 1)); p.water.forEach(t => { state.bridge[t.y][t.x] = bridgeCode(id, p.rail); state.fnd[t.y][t.x] = p.base ? p.base + 1 : 0; });
  p.ends.forEach(t => { (p.rail ? state.rail : state.road)[t.y][t.x] = 1; }); if (!p.rail) [...p.ends, ...p.water].forEach(t => claimRoad(t.x, t.y)); else [...p.ends, ...p.water].forEach(t => claimRail(t.x, t.y)); if (p.rail) joinRails(line, laidOf(bare)); else joinRoads(line, roadsOf(bareR));
  const mid = p.water[p.water.length >> 1];
  spend(o.total, mid.x, mid.y);
  return 'Postaven <b>' + br.name.toLowerCase() + (p.rail ? ' železniční' : '') + (p.kind === 'lift' ? ' zvedací' : '') + ' most</b> přes ' + fields(p.len) + (p.base > p.low ? '' : ' vody') + ' za ' + o.total + ' ' + czk() + '.';
}


// ---- tunely: rovná čára od vjezdu přes kopec k výjezdu; vjezdy mají silnici/kolej, vnitřek je pod kopcem ----
// Hodnota v mřížce state.tunnel: 1 = silniční po x, 2 = silniční po y, 3 = železniční po x, 4 = železniční po y.
const tileTop = (x, y) => Math.max(...tileCorners(x, y));
// Pole tunelu, které patří k jednomu tunelu (tatáž hodnota, souvislá čára po jeho ose).
export function tunnelRun(x, y) {
  const v = state.tunnel[y][x]; if (!v) return [];
  const dx = v % 2 ? 1 : 0, dy = v % 2 ? 0 : 1; let a = { x, y };
  while (tubeAt(a.x - dx, a.y - dy) === v) a = { x: a.x - dx, y: a.y - dy };
  const out = [];
  for (let t = a; tubeAt(t.x, t.y) === v; t = { x: t.x + dx, y: t.y + dy }) out.push(t);
  return out;
}
const tunnelUnit = rail => rail ? COST.railTunnel : COST.tunnel;
// Stavba tunelu NIKDY nemění terén (jako v OpenTTD): kde svah nesedí, odmítne se s radou, co udělat.
// Tvar pole t pro vjezd, kopec je ve směru (dx, dy): 'slope' = rovný svah do kopce, 'flat' = rovina, null = nehodí se. z = výška paty.
function mouthShape(t, dx, dy) {
  if (!inMap(t.x, t.y)) return { z: 0, kind: null };
  const c = rawCorners(t.x, t.y), [o1, o2, i1, i2] = dx > 0 ? [c[0], c[3], c[1], c[2]] : dx < 0 ? [c[1], c[2], c[0], c[3]] : dy > 0 ? [c[0], c[1], c[3], c[2]] : [c[3], c[2], c[0], c[1]];
  return { z: o1, kind: o1 !== o2 || i1 !== i2 ? null : i1 > o1 ? 'slope' : i1 === o1 ? 'flat' : null };
}
const TERRA_TIP = ' Uprav terén nástrojem <b>Krajina</b> nebo zkus jiný směr.';
// Trasa tunelu z tahu nebo klepnutí. Vrací { run: pole tunelu od vjezdu k výjezdu, outer: rovná pole tahu před svahem (postaví se na nich silnice nebo kolej), msg }.
function tunnelRoute(tiles) {
  const a = tiles[0];
  if (tiles.length === 1) {   // klepnutí na rovný svah: hra sama najde protější svah ve stejné výšce
    const d = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([dx, dy]) => mouthShape(a, dx, dy).kind === 'slope');
    if (!d) return { run: tiles, outer: [], msg: 'Klepni na <b>rovný svah</b> u paty kopce (dva sousední rohy pole výš než druhé dva), nebo táhni od úpatí kopce na druhou stranu.' + TERRA_TIP };
    const [dx, dy] = d, z = mouthShape(a, dx, dy).z, run = [a];
    for (let t = { x: a.x + dx, y: a.y + dy }; ; t = { x: t.x + dx, y: t.y + dy }) {
      if (!inMap(t.x, t.y)) return { run, outer: [], msg: 'V tomto směru kopec končí až za <b>okrajem mapy</b>. Zkus jiný směr.' };
      run.push(t); if (Math.min(...rawCorners(t.x, t.y)) > z) continue;
      const e = mouthShape(t, -dx, -dy); if (e.kind === 'slope' && e.z === z) return { run, outer: [], msg: '' };
      return { run, outer: [], msg: 'Na druhé straně kopce není ve stejné výšce <b>rovný svah</b> pro výjezd (poslední označené pole).' + TERRA_TIP };
    }
  }
  const b = tiles[tiles.length - 1], dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
  const lead = (l, dx, dy) => { let i = 0; while (i < l.length && mouthShape(l[i], dx, dy).kind === 'flat' && mouthShape(l[i], dx, dy).z === mouthShape(l[0], dx, dy).z) i++; return i < l.length && mouthShape(l[i], dx, dy).kind === 'slope' && mouthShape(l[i], dx, dy).z === mouthShape(l[0], dx, dy).z ? i : 0; };   // kolik polí tahu leží ještě na rovině před svahem
  let i = lead(tiles, dx, dy), j = tiles.length - lead([...tiles].reverse(), -dx, -dy); if (j - i < 3) { i = Math.max(0, i - 1); j = Math.min(tiles.length, j + 1); }   // kopec jen na dvě pole: vjezdy zůstanou na rovině těsně před ním
  return { run: tiles.slice(i, j), outer: [...tiles.slice(0, i), ...tiles.slice(j)], msg: '' };
}
const nameTop = t => state.bld[t.y][t.x] ? 'Budova' : state.rail[t.y][t.x] ? 'Kolej' : 'Silnice';
export function planTunnel(tiles, rail) {
  const r = tunnelRoute(tiles), run = r.run, all = [...run, ...r.outer], mark = ok => all.map(t => ({ x: t.x, y: t.y, ok }));
  const fail = (msg, cost = 0) => ({ ok: false, msg, cost, tiles: mark(false) });
  if (r.msg) return fail(r.msg);
  if (run.length < 3) return fail('Tunel táhni <b>od úpatí kopce</b> přes kopec na jeho druhou stranu (aspoň 3 pole), nebo klepni na rovný svah.');
  const axis = lineAxis(run), a = run[0], b = run[run.length - 1], mid = run.slice(1, -1), own = rail ? state.rail : state.road, other = rail ? state.road : state.rail, dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
  const endOk = t => inMap(t.x, t.y) && (state.map[t.y][t.x] === T.GRASS || state.map[t.y][t.x] === T.FOREST) && !state.bld[t.y][t.x] && !state.bridge[t.y][t.x] && !state.tunnel[t.y][t.x] && !other[t.y][t.x] && own[t.y][t.x] !== 2 && !isRamp(t.x, t.y) && !isWallRamp(t.x, t.y);
  if (!endOk(a) || !endOk(b)) return fail('Vjezd i výjezd musí stát na <b>trávě nebo v lese</b>, bez cizí silnice, koleje a budovy.');
  if (!mid.every(t => state.map[t.y][t.x] !== T.WATER && !state.bridge[t.y][t.x] && !tubeAt(t.x, t.y))) return fail('Tunel nejde pod <b>vodou, mostem</b> ani skrz jiný tunel.');
  const A = mouthShape(a, dx, dy), Z = mouthShape(b, -dx, -dy), low = Math.min(A.z, Z.z);
  const thin = mid.find(t => occupied(t.x, t.y) && (state.road[t.y][t.x] || state.rail[t.y][t.x] || state.fnd[t.y][t.x] ? Math.min(...tileCorners(t.x, t.y)) : tileTop(t.x, t.y)) <= low);   // pod silnicí, kolejí a domem musí zbýt aspoň jedna hladina zeminy
  if (thin) return fail(nameTop(thin) + ' na trase leží <b>stejně nízko jako tunel</b>. Musí být aspoň o jednu hladinu výš.');
  if (!mid.some(t => tileTop(t.x, t.y) > low)) return fail('Tunel má smysl jen <b>pod kopcem</b>: aspoň jedno pole nad ním musí být výš než vjezd i výjezd.');
  const fits = (m, next, dx, dy) => { const n = mouthShape(next, dx, dy); return m.kind === 'slope' || (m.kind === 'flat' && n.kind === 'slope' && n.z === m.z); };
  if (!fits(A, run[1], dx, dy)) return fail('U <b>vjezdu</b> není rovný svah do kopce ve směru tunelu.' + TERRA_TIP);
  if (!fits(Z, run[run.length - 2], -dx, -dy)) return fail('U <b>výjezdu</b> není rovný svah do kopce ve směru tunelu.' + TERRA_TIP);
  if (A.z !== Z.z) return fail('Vjezd a výjezd musí být ve <b>stejné výšce</b>, teď je jeden o ' + Math.abs(A.z - Z.z) + ' výš.' + TERRA_TIP);
  if (!r.outer.every(t => (rail ? railOk : roadOk)(t.x, t.y, axis))) return fail('Na rovině před tunelem něco <b>překáží</b>. Začni a skonči tah až na svahu.');
  const forestCut = [a, b].filter(t => state.map[t.y][t.x] === T.FOREST).length;
  const cost = run.length * tunnelUnit(rail) + forestCut * DEMOLISH_COST.forest + r.outer.reduce((s, t) => s + (rail ? railCost : roadCost)(t.x, t.y, axis), 0);
  if (cost > state.money) return fail('Tunel stojí <b>' + cost + ' ' + czk() + '</b>, nemáš dost peněz.', cost);
  return { ok: true, msg: '', cost, tiles: mark(true), len: run.length, run, outer: r.outer, forestCut };
}
function buildTunnel(line, rail) {
  const p = planTunnel(line, rail); if (!p.ok) return p.msg;
  const tiles = p.run, axis = lineAxis(tiles), v = (rail ? 3 : 1) + (axis === 'y' ? 1 : 0), own = rail ? state.rail : state.road, before = state.money, all = [...tiles, ...p.outer].sort((a, b) => a.x - b.x || a.y - b.y), bare = railless(all), bareR = roadless(all);
  p.outer.forEach(t => (rail ? placeRail : placeRoad)(t.x, t.y, true, axis));
  tiles.forEach((t, i) => {
    if (i && i < tiles.length - 1 && occupied(t.x, t.y)) { putDeep(t.x, t.y, v); return; }   // nahoře něco stojí a zůstane (deep.js)
    state.tunnel[t.y][t.x] = v;
    if (i === 0 || i === tiles.length - 1) {
      if (state.map[t.y][t.x] === T.FOREST) { state.map[t.y][t.x] = T.GRASS; state.stock[t.y][t.x] = 0; }
      own[t.y][t.x] = own[t.y][t.x] || 1; state.hole[t.y][t.x] = 0;
    }
  });
  if (rail) joinRails(all, laidOf(bare)); else joinRoads(all, roadsOf(bareR));
  const m = tiles[tiles.length >> 1]; spend(Math.max(0, p.cost - (before - state.money)), m.x, m.y);
  state.trucks.forEach(k => { if (k.out) k.path = []; });
  return 'Postaven <b>' + (rail ? 'železniční' : 'silniční') + ' tunel</b> dlouhý ' + fields(tiles.length) + ' za ' + p.cost + ' ' + czk() + '.';
}

// ---- nádraží: nástupiště o libovolné délce (od 2 polí) po rovné koleji; táhne se jako silnice ----
// tiles = rovná čára po koleji. Vrací { ok, msg, cost, tiles: [{x, y, ok}], kind, axis, len }.
// Les pod stavbou se vykácí sám za příplatek (jako u silnic a kolejí). woodCost = příplatek za plochu, clearWood = vykácení; pokácený les už nenaroste.
const landOk = (x, y) => state.map[y][x] === T.GRASS || state.map[y][x] === T.FOREST;
const woodCost = (x, y, w = 1, h = w) => { let n = 0; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (inMap(i, j) && state.map[j][i] === T.FOREST) n++; return n * DEMOLISH_COST.forest; };
const clearWood = (x, y, w = 1, h = w) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (state.map[j][i] === T.FOREST) { state.map[j][i] = T.GRASS; state.stock[j][i] = 0; } };
const woodNote = c => (c ? ', kácení lesa ' + c + ' ' + czk() : '');
export const MAX_TRACKS = 8;   // nejvíc kolejí vedle sebe v jednom nádraží
// Rozjezd: sloupec koleje za každým koncem nástupišť (napříč kolejemi), aby vlak mohl najet na kteroukoli kolej. Vynechá se strana, kde to není volná rovná tráva (nebo už kolej je).
function ladderTiles(o, axis, len, tracks) {
  const out = [], ok = t => inMap(t.x, t.y) && landOk(t.x, t.y) && !state.road[t.y][t.x] && !state.bld[t.y][t.x] && !state.bridge[t.y][t.x] && !state.tunnel[t.y][t.x] && !state.dg[t.y][t.x] && isFlat(t.x, t.y);
  [-1, len].forEach(a => {
    const col = []; for (let r = 0; r < tracks; r++) col.push(axis === 'x' ? { x: o.x + a, y: o.y + r } : { x: o.x + r, y: o.y + a });
    if (col.every(t => ok(t) || (inMap(t.x, t.y) && state.rail[t.y][t.x] && !state.bld[t.y][t.x]))) col.forEach(t => { if (!state.rail[t.y][t.x]) out.push(t); });
  });
  return out;
}
// Tah na dotek hotového nádraží (nebo přes něj) ho zvětší: do délky i o další koleje. Nádraží je vždy obdélník, takže co do něj chybí, se doplní samo.
// Číslo, název, čekající zboží i místo v trasách zůstanou. Vrací plán jako planStation (navíc ext = zvětšené nádraží, wire = pole, kam patří trolej), nebo null, když tah žádného nádraží nesahá.
function planExtend(tiles, mode) {
  const B0 = l => ({ x0: Math.min(...l.map(t => t.x)), y0: Math.min(...l.map(t => t.y)), x1: Math.max(...l.map(t => t.x)), y1: Math.max(...l.map(t => t.y)) }), b = B0(tiles), near = [];
  for (const s of state.stations) if (s.rail && (s.co || 0) === (state.asCo || 0)) {   // sousedí hranou (ne jen rohem) nebo se překrývá
    const x1 = s.x + stW(s) - 1, y1 = s.y + stH(s) - 1, gx = Math.max(b.x0 - x1, s.x - b.x1, 0), gy = Math.max(b.y0 - y1, s.y - b.y1, 0); if (gx + gy <= 1) near.push({ s, x1, y1 });
  }
  if (!near.length) return null; let first = null;
  for (const { s, x1, y1 } of near.sort((p, q) => q.s.len * (q.s.tracks || 1) - p.s.len * (p.s.tracks || 1) || p.s.id - q.s.id)) {
    const o = { x: Math.min(b.x0, s.x), y: Math.min(b.y0, s.y) }, w = Math.max(b.x1, x1) - o.x + 1, h = Math.max(b.y1, y1) - o.y + 1, axis = s.axis === 'y' ? 'y' : 'x', len = axis === 'x' ? w : h, tracks = axis === 'x' ? h : w, L = tileTop(s.x, s.y);
    const old = [], add = [], inU = (x, y) => x >= o.x && y >= o.y && x < o.x + w && y < o.y + h; for (let y = o.y; y < o.y + h; y++) for (let x = o.x; x < o.x + w; x++) (x >= s.x && y >= s.y && x <= x1 && y <= y1 ? old : add).push({ x, y });
    const no = (msg, cost = 0) => ({ ok: false, msg: '<b>' + s.name + '</b> se takhle zvětšit nedá: ' + msg, cost, tiles: tiles.map(t => ({ x: t.x, y: t.y, ok: false })), poor: cost > 0 }), side = axis === 'x' ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
    const why = !add.length ? 'táhni i na pole <b>vedle</b> něj.' : tracks > MAX_TRACKS ? 'mělo by víc než ' + MAX_TRACKS + ' kolejí.'
      : add.some(t => !inMap(t.x, t.y) || !landOk(t.x, t.y) || state.road[t.y][t.x] || state.bld[t.y][t.x] || state.bridge[t.y][t.x] || state.tunnel[t.y][t.x]) ? 'nádraží je vždy <b>obdélník</b> a na některém jeho poli je voda, silnice, budova nebo most.'
      : add.some(t => state.dg[t.y][t.x] || state.rail[t.y][t.x] === 2 || isRamp(t.x, t.y) || isWallRamp(t.x, t.y)) ? 'v cestě je <b>šikmá kolej</b> nebo násep.'
      : add.some(t => state.rail[t.y][t.x] && side.some(([dx, dy]) => !inU(t.x + dx, t.y + dy) && inMap(t.x + dx, t.y + dy) && railJoined(t.x, t.y, dx, dy))) ? 'z koleje tam <b>odbočuje jiná trať nebo depo</b>.'
      : add.some(t => topOf(t.x, t.y) > L) ? 'terén je tam <b>výš</b> než nástupiště.' : add.some(t => L - Math.min(...rawCorners(t.x, t.y)) > 2) ? 'terén je tam o <b>víc než 2 výšky níž</b>.' : '';
    if (why) { first = first || no(why); continue; }
    const lad = tracks > 1 ? ladderTiles(o, axis, len, tracks) : [], wired = old.every(t => state.wire[t.y][t.x]), wire = wired ? [...add, ...lad].filter(t => !state.wire[t.y][t.x]) : [], fresh = add.filter(t => !state.rail[t.y][t.x]).length;
    const joined = tracks < 2 || [-1, len].some(a => [...Array(tracks).keys()].every(r => { const x = axis === 'x' ? o.x + a : o.x + r, y = axis === 'x' ? o.y + r : o.y + a; return inMap(x, y) && (state.rail[y][x] || lad.some(t => t.x === x && t.y === y)); }));   // má aspoň jeden konec koleje přede všemi nástupišti?
    const wood = [...add, ...lad].reduce((c, t) => c + woodCost(t.x, t.y), 0), cost = add.length * COST[mode] + add.reduce((c, t) => c + foundCost(t.x, t.y, L, COST.foundation), 0) + (fresh + lad.length) * COST.rail + wood + wire.length * COST.wire;
    if (cost > state.money) return { ...no('stojí to <b>' + cost + ' ' + czk() + '</b> a tolik peněz nemáš.', cost) };
    const info = stationInfo(o.x, o.y, w, h, { rail: true }, cost), note = '<b>Rozšíří ' + s.name + '</b> na ' + fields(len) + ' × ' + tracks + (tracks === 1 ? ' kolej' : tracks < 5 ? ' koleje' : ' kolejí') + '.' + (joined ? '' : ' Na konce se nevejdou rozjezdy, nové koleje pak napoj sám.') + '<br>';
    return { ok: true, msg: '', cost, tiles: add.map(t => ({ ...t, ok: true })), kind: 'rail', axis, len, tracks, ladder: lad, wood, o, w, h, L, fresh, info: note + info, ext: s, old, wire };
  }
  return first;
}
// Zvětší nádraží podle plánu z planExtend.
function extendStation(p) {
  const s = p.ext, bare = railless([...p.tiles, ...p.ladder]), dx = s.x - p.o.x, dy = s.y - p.o.y, shift = p.axis === 'x' ? dy : dx, sel = state.infoSel && state.infoSel.x === s.x && state.infoSel.y === s.y; [...p.tiles, ...p.ladder].forEach(t => clearWood(t.x, t.y));
  splitStation({ x: p.o.x, y: p.o.y, axis: p.axis }, p.w, p.h);   // dosavadní rozjezd se mění v nástupiště: koleje v něm už nejsou spojené napříč
  p.tiles.forEach(t => { if (!state.rail[t.y][t.x]) state.rail[t.y][t.x] = 1; state.fnd[t.y][t.x] = p.L + 1; state.hole[t.y][t.x] = 0; state.bld[t.y][t.x] = B.RSTOP; }); [...p.tiles, ...p.old].forEach(t => { state.org[t.y][t.x] = { x: p.o.x, y: p.o.y }; }); p.ladder.forEach(t => { state.rail[t.y][t.x] = 1; });
  Object.assign(s, { x: p.o.x, y: p.o.y, len: p.len, tracks: p.tracks, axis: p.axis }); state.trucks.forEach(k => { if (k.resv && k.resv.id === s.id) k.resv.row += shift; if (k.out) k.path = []; }); if (sel) state.infoSel = { x: s.x, y: s.y };
  joinStation(p, bare); smoothEnds([...p.tiles, ...p.old, ...p.ladder]); p.wire.forEach(t => { state.wire[t.y][t.x] = 1; }); if (p.old.length && p.old.every(t => state.mag[t.y][t.x])) [...p.tiles, ...p.ladder].forEach(t => { state.mag[t.y][t.x] = 1; state.wire[t.y][t.x] = 0; }); if (p.wire.length) touchPower(); railsTouched();
  const edge = [...p.tiles]; for (let r = 0; r < p.tracks; r++) for (const a of [-1, p.len]) edge.push(p.axis === 'x' ? { x: p.o.x + a, y: p.o.y + r } : { x: p.o.x + r, y: p.o.y + a });
  const sigs = state.signals.filter(q => edge.some(t => t.x === q.x && t.y === q.y) && (state.bld[q.y][q.x] || !signalSpot(q.x, q.y))); sigs.forEach(q => removeSignalAt(q.x, q.y));   // semafor v nástupišti ani na nové výhybce stát nesmí
  spend(p.cost, p.tiles[0].x, p.tiles[0].y);
  return '<b>' + s.name + '</b> je teď větší: ' + fields(p.len) + ' × ' + p.tracks + (p.tracks === 1 ? ' kolej' : p.tracks < 5 ? ' koleje' : ' kolejí') + ' za ' + p.cost + ' ' + czk() + (p.wire.length ? ' i s trolejí' : '') + '. Vejde se parní lokomotiva a ' + wagonsFit(p.len, { kind: 'steam' }) + ' vagónů.' + (sigs.length ? ' Zrušené semafory v cestě: ' + sigs.length + '.' : '') + ' ' + railNote(p.o.x, p.o.y, p.w, p.h);
}
export function planStation(tiles, mode) {
  const e = planExtend(tiles, mode); if (e && (e.ok || e.poor)) return e;
  const p = planNew(tiles, mode); if (!e) return p; if (!p.ok) return { ...p, msg: e.msg };
  return { ...p, apart: e.msg, info: '⚠️ Vznikne nové nádraží. ' + e.msg + '<br>' + p.info };
}
function planNew(tiles, mode) {
  const st = STATION_TYPES[mode], n = tiles.length, mark = ok => tiles.map(t => ({ x: t.x, y: t.y, ok }));
  const fail = msg => ({ ok: false, msg, cost: 0, tiles: mark(false) });
  const bx0 = Math.min(...tiles.map(t => t.x)), bx1 = Math.max(...tiles.map(t => t.x)), by0 = Math.min(...tiles.map(t => t.y)), by1 = Math.max(...tiles.map(t => t.y)), BW = bx1 - bx0 + 1, BH = by1 - by0 + 1;
  if (n < 2) return fail('Nádraží <b>táhni po rovné koleji</b> (aspoň 2 pole), nebo <b>obdélníkem</b> pro víc kolejí vedle sebe. Čím delší, tím víc vagónů se na něj vejde.');
  const axis = BW >= BH ? 'x' : 'y', len = axis === 'x' ? BW : BH, tracks = axis === 'x' ? BH : BW;   // len polí po ose × tracks kolejí
  if (tracks > MAX_TRACKS) return fail('Nádraží má nejvýš <b>' + MAX_TRACKS + ' kolejí</b> vedle sebe.');
  const freeGrass = t => inMap(t.x, t.y) && landOk(t.x, t.y) && !state.rail[t.y][t.x] && !state.road[t.y][t.x] && !state.bld[t.y][t.x] && !state.bridge[t.y][t.x] && !state.tunnel[t.y][t.x] && !state.tunnel[t.y][t.x] && (isFlat(t.x, t.y) || canFound(t.x, t.y));
  const onRail = t => inMap(t.x, t.y) && state.rail[t.y][t.x] && !railForeign(t.x, t.y) && !state.road[t.y][t.x] && !state.bld[t.y][t.x] && !state.bridge[t.y][t.x] && !state.tunnel[t.y][t.x] && (isFlat(t.x, t.y) || canFound(t.x, t.y));
  if (!tiles.every(t => onRail(t) || freeGrass(t)))
    return fail('Nádraží se staví na <b>koleji</b> nebo na <b>volné trávě či lese</b> (na svahu na základu), bez přejezdu, budovy a mostu.');
  if (tiles.some(t => state.dg[t.y][t.x])) return fail('Nádraží nejde postavit na pole, kde se větví šikmá kolej.');
  if (tiles.some(t => isRamp(t.x, t.y) || isWallRamp(t.x, t.y))) return fail('Nádraží nejde postavit na <b>násep, který stoupá nebo klesá</b>. Zbourej tu kolej a postav nádraží na rovině.');
  if (!tiles.every(t => !state.rail[t.y][t.x] || gridAxis(state.rail, t.x, t.y) === axis)) return fail('Nádraží musí stát na <b>rovné koleji</b>, ne na křižovatce ani v zatáčce.');
  const fresh = tiles.filter(t => !state.rail[t.y][t.x]);   // pole bez koleje: kolej se položí spolu s nádražím
  const o = { x: bx0, y: by0 }, w = BW, h = BH;
  const kind = 'rail';   // jedno nádraží pro všechno: co se naloží a vyloží, určuje okolí (podniky, domy města)
  const L = Math.max(...tiles.map(t => topOf(t.x, t.y)));
  if (tiles.some(t => L - Math.min(...rawCorners(t.x, t.y)) > 2)) return fail('Nástupiště nádraží smí na svahu stát <b>napříč svahem</b> nebo na mírném svahu (základ nejvýš o 2 výšky).');
  const fc = tiles.reduce((s, t) => s + (foundLevel(t.x, t.y) === L ? 0 : foundCost(t.x, t.y, L, COST.foundation)), 0);   // celé nástupiště na jedné plošině
  const lad = tracks > 1 ? ladderTiles({ x: bx0, y: by0 }, axis, len, tracks) : [];   // rozjezdové sloupce kolejí na obou koncích
  const wood = [...tiles, ...lad].reduce((s, t) => s + woodCost(t.x, t.y), 0), cost = n * COST[mode] + fc + fresh.length * COST.rail + lad.length * COST.rail + wood;
  if (cost > state.money) return { ok: false, msg: 'Nádraží stojí <b>' + cost + ' ' + czk() + '</b>, nemáš dost peněz.', cost, tiles: mark(false) };
  return { ok: true, msg: '', cost, tiles: mark(true), kind, axis, len, tracks, ladder: lad, wood, o, w, h, L, fresh: fresh.length, info: stationInfo(o.x, o.y, w, h, { rail: true }, cost) };
}
// Nástupiště je rovné: trať, která na něj navazuje v jiné výšce, dostane rampu.
const smoothEnds = tiles => stepsAround(true, tiles).forEach(q => healStep(true, q.x, q.y, q.d));
function buildStation(tiles, mode) {
  const p = planStation(tiles, mode); if (!p.ok) return p.msg; if (p.ext) return extendStation(p);
  const id = state.nextStationId++, bare = railless([...tiles, ...p.ladder]);
  [...tiles, ...p.ladder].forEach(t => clearWood(t.x, t.y));
  tiles.forEach(t => { if (!state.rail[t.y][t.x]) state.rail[t.y][t.x] = 1; state.fnd[t.y][t.x] = p.L + 1; state.bld[t.y][t.x] = B.RSTOP; state.org[t.y][t.x] = { x: p.o.x, y: p.o.y }; });
  p.ladder.forEach(t => { state.rail[t.y][t.x] = 1; }); [...tiles, ...p.ladder].forEach(t => claimRail(t.x, t.y));
  { const [dx, dy] = p.axis === 'x' ? [1, 0] : [0, 1], ends = tiles.flatMap(t => [{ x: t.x - dx, y: t.y - dy }, { x: t.x + dx, y: t.y + dy }]).filter(q => !tiles.some(t => t.x === q.x && t.y === q.y));
    if (tiles.every(t => bare.some(q => q.x === t.x && q.y === t.y)) || tiles.some(t => state.mag[t.y][t.x])) adoptMag([...tiles, ...p.ladder], ends); }
  state.stations.push({ id, x: p.o.x, y: p.o.y, kind: p.kind, size: 1, len: p.len, tracks: p.tracks, axis: p.axis, rail: true, built: yearOf(state.day, state.startYear), name: '', ...(state.asCo ? { co: state.asCo } : {}) }); const made = state.stations[state.stations.length - 1]; made.name = defaultName(made, null); joinStation(p, bare); smoothEnds([...tiles, ...p.ladder]); const back = stationBack(state.stations[state.stations.length - 1]);
  spend(p.cost, p.o.x, p.o.y); state.trucks.forEach(k => { if (k.out) k.path = []; });
  return 'Postaveno <b>' + made.name + '</b> (' + (p.tracks > 1 ? p.tracks + ' koleje vedle sebe × ' : '') + fields(p.len) + (p.ladder.length ? ', rozjezdy kolejí na koncích za ' + p.ladder.length * COST.rail + ' ' + czk() : '') + woodNote(p.wood) + ', vejde se parní lokomotiva a ' + wagonsFit(p.len, { kind: 'steam' }) + ' vagónů (kratší lokomotiva víc) za ' + p.cost + ' ' + czk() + '). ' + railNote(p.o.x, p.o.y, p.w, p.h) + back + (p.apart ? ' ' + p.apart : '');
}

// ---- budovy s náhledem: zastávky a depo ----
// Zastávky: velká 2×2 (na trávu) nebo průjezdná 1 pole (na rovnou silnici); nákladní nebo osobní (viz STATION_TYPES).
const ghostSize = mode => STATION_TYPES[mode] ? STATION_TYPES[mode].size : RENEW[mode] ? SIZE[RENEW[mode].code] : mode === 'hq' || mode === 'yard' ? 2 : 1;
const KIND_NAMES = { load: 'nakládka', unload: 'vykládka', pax: 'osobní', rail: 'nádraží' };
// Co nádraží v okolí uvidí: podniky (zboží) a domy města (cestující, pošta).
function railNote(x, y, w, h) {
  const things = [isNear(state.inds.lumber, B.LUMBER, x, y, w, h) ? 'les (dřevo)' : '', isNear(state.inds.sawmill, B.SAWMILL, x, y, w, h) ? 'pila' : '', isNear(state.inds.coal, B.COAL, x, y, w, h) ? 'uhelný důl' : '', isNear(state.inds.power, B.POWER, x, y, w, h) ? 'elektrárna' : '', isNear(state.inds.quarry, B.QUARRY, x, y, w, h) ? 'lom' : '', isNear(state.inds.brick, B.BRICK, x, y, w, h) ? 'cihelna' : '', isNear(state.inds.farm, B.FARM, x, y, w, h) ? 'farma' : '', isNear(state.inds.mill, B.MILL, x, y, w, h) ? 'mlýn' : '', isNear(state.inds.well, B.WELL, x, y, w, h) ? 'studna' : '', isNear(state.inds.tower, B.TOWER, x, y, w, h) ? 'vodojem' : '', isNear(state.inds.iron, B.IRON, x, y, w, h) ? 'železný důl' : '', isNear(state.inds.smelter, B.SMELTER, x, y, w, h) ? 'huť' : '', isNear(state.inds.factory, B.FACTORY, x, y, w, h) ? 'továrna' : '', isNear(state.inds.hopyard, B.HOPYARD, x, y, w, h) ? 'chmelnice' : '', isNear(state.inds.brewery, B.BREWERY, x, y, w, h) ? 'pivovar' : '', isNear(state.inds.vineyard, B.VINEYARD, x, y, w, h) ? 'vinohrad' : '', isNear(state.inds.sandpit, B.SANDPIT, x, y, w, h) ? 'pískovna' : '', isNear(state.inds.border, B.BORDER, x, y, w, h) ? 'hraniční nádraží (dovoz)' : '', isNear(state.inds.nuclear, B.NUCLEAR, x, y, w, h) ? 'jaderná elektrárna' : ''].filter(Boolean);
  const c = catchment(x, y, w, h), t = townById(c.town);
  if (t) things.push(t.castle ? 'hrad ' + t.name + ' (turisté)' : 'město ' + t.name + ' (' + c.pop + ' obyv.)');
  return things.length ? 'V dosahu: ' + things.join(', ') + '.' : '<b>V dosahu není nic</b> (podnik ani domy), zatím tu nic nenaložíš.';
}
// Tabulka k náhledu zastávky: co přijímá (podle okolí) a cena. opt = { rail } nebo { pax } nebo nic (nákladní u silnice).
export function stationInfo(x, y, w, h, opt, cost) {
  const rows = [], near = (list, code) => isNear(list, code, x, y, w, h), c = catchment(x, y, w, h, opt.R), t0 = townById(c.town), t = t0 && !t0.castle ? t0 : null; if (t0 && t0.castle && (opt.pax || opt.rail || opt.port)) rows.push(['🏰 Turisté', 'hrad ' + t0.name]);
  if (!opt.pax) {
    if (near(state.inds.lumber, B.LUMBER)) rows.push(['🪵 Dřevo', 'nakládka (les)']);
    if (near(state.inds.sawmill, B.SAWMILL)) rows.push(['🪵 Dřevo', 'vykládka (pila)'], ['🪚 Prkna', 'nakládka (pila)']);
    if (!opt.port && gasDepot({ x, y, w, h })) rows.push(['🪵 Dřevo', 'vykládka na dřevoplyn (tvoje depo)']);
    const dam = worksAt({ x, y, w, h }); if (dam) rows.push(['🏗️ Hráz', worksText(dam)]);
    if (near(state.inds.coal, B.COAL)) rows.push(['⚫ Uhlí', 'nakládka (důl)']);
    if (near(state.inds.power, B.POWER)) rows.push(['⚫ Uhlí', 'vykládka (elektrárna)']);
    if (near(state.inds.iron, B.IRON)) rows.push(['🟤 Ruda', 'nakládka (železný důl)']);
    if (near(state.inds.smelter, B.SMELTER)) rows.push(['🟤 Ruda', 'vykládka (huť)'], ['⚫ Uhlí', 'vykládka (huť)'], ['🔩 Ocel', 'nakládka (huť)']);
    if (near(state.inds.factory, B.FACTORY)) rows.push(['🔩 Ocel', 'vykládka (továrna)'], ['📦 Výrobky', 'nakládka (továrna)']);
    if (opt.rail && near(state.inds.border, B.BORDER)) rows.push(...(cargoOn('fuel') ? [['☢️ Jaderné palivo', 'nakládka (hraniční nádraží)']] : []), ...(oreAbroad() ? [['🟤 Ruda', 'nakládka (hraniční nádraží)']] : []));
    if (opt.rail && near(state.inds.nuclear, B.NUCLEAR)) rows.push(['☢️ Jaderné palivo', 'vykládka (jaderná elektrárna)']);
    if (near(state.inds.quarry, B.QUARRY)) rows.push(['🪨 Kámen', 'nakládka (lom)']);
    if (near(state.inds.sandpit, B.SANDPIT)) rows.push(['🏖️ Písek', 'nakládka (pískovna)']);
    if (near(state.inds.brick, B.BRICK)) rows.push(['🪨 Kámen', 'vykládka (cihelna)'], ['🏖️ Písek', 'vykládka (cihelna, nepovinné)'], ['🧱 Cihly', 'nakládka (cihelna)']);
    if (near(state.inds.farm, B.FARM)) rows.push(['🌾 Obilí', 'nakládka (farma)']);
    if (near(state.inds.mill, B.MILL)) rows.push(['🌾 Obilí', 'vykládka (mlýn)'], ['🍞 Jídlo', 'nakládka (mlýn)']);
    if (near(state.inds.hopyard, B.HOPYARD)) rows.push(['💧 Voda', 'vykládka (chmelnice, nepovinné)'], ['🌿 Chmel', 'nakládka (chmelnice)']);
    if (near(state.inds.brewery, B.BREWERY)) rows.push(['🌿 Chmel', 'vykládka (pivovar)'], ['🌾 Obilí', 'vykládka (pivovar)'], ['🍺 Pivo', 'nakládka (pivovar)']);
    if (near(state.inds.vineyard, B.VINEYARD)) rows.push(['🍷 Víno', 'nakládka (vinohrad)']);
    if (near(state.inds.well, B.WELL)) rows.push(['💧 Voda', 'nakládka (studna)']);
    if (near(state.inds.tower, B.TOWER)) rows.push(['💧 Voda', 'vykládka (vodojem)']);
    if (t) rows.push(['🪚 Prkna', 'vykládka (' + t.name + ')'], ['🧱 Cihly', 'vykládka (' + t.name + ')'], ['🍞 Jídlo', 'vykládka (' + t.name + ')'], ['📦 Výrobky', 'vykládka (' + t.name + ')']);
  }
  if ((opt.pax || opt.rail || opt.port) && t) rows.push(['🧍 Cestující', t.name + ', ' + c.pop + ' obyv. (asi ' + paxPerMonth(c) + ' měs.)'], ['✉️ Pošta', 'z osobních zastávek']);
  if (!rows.length) rows.push(['—', '<b>v dosahu není nic</b>']);
  return '<table class="st">' + rows.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') + '<tr><td><b>Cena</b></td><td><b>' + cost + ' ' + czk() + '</b></td></tr></table>';
}
// Krátká poznámka k osobní zastávce: kolik obyvatel je v dosahu a z jakého města.
function paxNote(x, y, s, h = s, R) {
  const c = catchment(x, y, s, h, R), t = townById(c.town);
  return t && t.castle ? ' · v dosahu je hrad <b>' + t.name + '</b>, spoj ho s městem a pojedou sem turisté' : t ? ' · v dosahu ' + c.pop + ' obyvatel (' + t.name + '), asi ' + paxPerMonth(c) + ' cestujících měsíčně' : ' · <b>v dosahu nejsou domy</b>, cestující nepřijdou';
}
// Směr rovné silnice na poli (x, y) pro průjezdnou zastávku: 'x', 'y', nebo null (křižovatka, zatáčka).
// pax = stavěná zastávka: vedlejší pole u cesty stejného druhu (nebo pole téhož výběru) není odbočka, spojí se s ní.
function straightAxis(x, y, pax) {
  const link = (a, b) => { if (!roadJoined(x, y, a - x, b - y)) return false; const c = state.bld[b][a]; return !(c && c !== B.STOP && c !== B.DEPOT && stationAtTile(a, b) && sameKind(stationAtTile(a, b), pax)); };   // souběžná silnice nevadí, ani depo otočené jinam
  const lx = link(x - 1, y) || link(x + 1, y), ly = link(x, y - 1) || link(x, y + 1);
  if (lx && ly) return null;
  return ly || (!lx && (isCut(x, y, 1, 0, true) || isCut(x, y, -1, 0, true))) ? 'y' : 'x';
}
// Dá se budova postavit na (x, y)? Vrací { ok, msg, code, kind, axis }.
export function canPlace(mode, x, y) {
  const st = STATION_TYPES[mode], w = st ? st.size : ghostSize(mode), h = st ? st.sizeH || w : w; for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (doomed(a, b)) return { ok: false, msg: 'Tady to nejde: ' + zoneNote(a, b) + '.' };
  return placeAt(mode, x, y);
}
const listOrNull = l => (l.length ? l : null);
// Je zastávka w × h na poli (x, y) u zdroje zboží (src), nebo aspoň u podniku, přístavu či domů (any)?
function freightNear(x, y, w, h = w) {
  const by = l => l.some(([k, c]) => isNear(state.inds[k], c, x, y, w, h)), src = by([['lumber', B.LUMBER], ['coal', B.COAL], ['quarry', B.QUARRY], ['farm', B.FARM], ['well', B.WELL], ['iron', B.IRON], ['hopyard', B.HOPYARD], ['vineyard', B.VINEYARD], ['sandpit', B.SANDPIT]]);
  return { src, any: src || by([['sawmill', B.SAWMILL], ['brick', B.BRICK], ['mill', B.MILL], ['tower', B.TOWER], ['power', B.POWER], ['smelter', B.SMELTER], ['factory', B.FACTORY], ['brewery', B.BREWERY]]) || nearPort(x, y) || !!catchment(x, y, w, h).houses };
}
// Výška průjezdné zastávky ve svahu: rovná plošina, silnice před ní a za ní se přestaví na rampu. false = nejde to.
const stopPad = (x, y) => { const h = topOf(x, y), list = relevel(false, x, y, h); return list ? { h, list: list.filter(q => q.x !== x || q.y !== y), pay: list.reduce((n, q) => n + (q.x !== x || q.y !== y ? q.pay : 0), 0) } : false; };
// Výška depa (podle vrat) nebo zastávky u cesty (podle silnice vedle). false = jen se schodem.
// Dlouhé vlakové depo: hala pokračuje dvě pole za depo (proti vratům). Vrací ta pole, nebo null, když tam není rovné volné místo.
export function shedRoom(x, y, face, level) {
  const [dx, dy] = DOORS[face], out = [1, 2].map(k => ({ x: x - dx * k, y: y - dy * k }));
  return out.every(q => freeArea(q.x, q.y, 1, false) && isFlat(q.x, q.y) && tileBase(q.x, q.y) === level && !state.pline[q.y][q.x] && !lineBlocks(q.x, q.y, 1, 1)) ? out : null;
}
const addShed = (d, tiles) => tiles.forEach(q => { clearWood(q.x, q.y); state.bld[q.y][q.x] = B.SHED; state.org[q.y][q.x] = { x: d.x, y: d.y }; });
const dropShed = d => DOORS.forEach(([dx, dy]) => [1, 2].forEach(k => { const a = d.x + dx * k, b = d.y + dy * k, o = inMap(a, b) && state.bld[b][a] === B.SHED && state.org[b][a]; if (o && o.x === d.x && o.y === d.y) { state.bld[b][a] = 0; state.org[b][a] = null; } }));
const shedHome = t => (inMap(t.x, t.y) && state.bld[t.y][t.x] === B.SHED ? { x: state.org[t.y][t.x].x, y: state.org[t.y][t.x].y } : t);
const padAt = (mode, x, y, st) => { const g = state.ghost, dirs = st ? DOORS : [DOORS[g && g.mode === mode && g.face !== undefined ? g.face : autoFace(mode, x, y)]]; return padFit(mode === 'railDepot', x, y, dirs) || false; };
const setPad = (c, x, y) => { if (c.lift) applyLevels(c.lift); if (c.found) state.fnd[y][x] = c.level + 1; };
function placeAt(mode, x, y, loose) {   // loose = pole většího výběru (planStops): dosah a příjezd se posoudí za celou zastávku
  const st = STATION_TYPES[mode];
  let axis; const line = mode === 'subst' || mode === 'exportSub' || mode === 'wind' || mode === 'store' || (st && st.size === 1 && !st.bay) ? null : lineBlocks(x, y, st ? st.size : ghostSize(mode), st ? st.sizeH || st.size : ghostSize(mode)); if (line) return { ok: false, msg: line };   // vedení na stožárech
  if (st && st.air) {   // letiště: rovná volná tráva (bez základu), dráha po ose x
    const cut = woodCost(x, y, st.size, st.sizeH || st.size); if (!freeArea(x, y, st.size, false, st.sizeH)) return { ok: false, msg: st.name + ' potřebuje <b>rovnou volnou trávu ' + st.size + '×' + (st.sizeH || st.size) + ' polí</b> (bez silnic, koleje a budov).' };
    if (state.money < COST[mode] + cut) return { ok: false, msg: 'Nemáš dost peněz (' + (COST[mode] + cut) + ' ' + czk() + ').' };
    return { ok: true, code: st.heli ? B.HELIPORT : st.big ? B.AIRPORT_L : B.AIRPORT, kind: 'pax', fcost: cut, cut };
  }
  if (mode === 'hq') {   // sídlo firmy: první zdarma, přestěhování za díl hodnoty firmy (hq.js)
    const s = SIZE[B.HQ], cut = woodCost(x, y, s, s), sq = firmSquareAt(x, y), town = sq && x === sq.x && y === sq.y && squareFree(sq), wet = hqWet(x, y, s), cost = hqCost() + cut + wet.length * COST.fill; if (!town && !hqRoom(x, y, s, wet)) return { ok: false, msg: 'Sídlo potřebuje volné rovné místo <b>' + s + '×' + s + '</b>.' };
    if (cost && state.money < cost) return { ok: false, msg: 'Nemáš dost peněz (' + cost + ' ' + czk() + ').' };
    return { ok: true, code: B.HQ, fcost: cost, cut, wet };
  }
  if (st && st.port || mode === 'yard') {   // přístav nebo loděnice: rovný břeh přímo u vody (ships.js)
    const g = state.ghost, spot = portSpot(x, y, g && g.mode === mode ? g.side : undefined), cut = spot.dock ? woodCost(x, y, 2, 2) : 0, dig = spot.terra ? spot.terra.cost : 0; if (spot.msg) return { ok: false, msg: spot.msg };
    if (state.money < COST[mode] + cut + dig) return { ok: false, msg: 'Nemáš dost peněz (' + (COST[mode] + cut + dig) + ' ' + czk() + ').' };
    return { ok: true, code: mode === 'yard' ? B.YARD : B.PORT, kind: mode === 'yard' ? undefined : 'rail', fcost: cut + dig, cut, dig, terra: spot.terra, dock: spot.dock, sides: spot.all };
  }
  if (mode === 'solar') {   // solární pole: rovná volná plocha, les se vykácí
    const s = SIZE[B.SOLAR], cut = woodCost(x, y, s, s); if (!freeArea(x, y, s)) return { ok: false, msg: 'Solární elektrárna potřebuje <b>rovnou volnou trávu ' + s + '×' + s + ' pole</b>.' };
    if (state.money < COST.solar + cut) return { ok: false, msg: 'Nemáš dost peněz (' + (COST.solar + cut) + ' ' + czk() + ').' };
    return { ok: true, code: B.SOLAR, fcost: cut, cut };
  }
  if (st && st.size === 1 && !st.bay) {   // průjezdná zastávka
    if (!inMap(x, y) || !state.road[y][x] || state.bld[y][x]) return { ok: false, msg: 'Průjezdná zastávka se staví na <b>silnici</b> (1 pole).' };
    if (!isFlat(x, y) && !canFound(x, y)) return { ok: false, msg: 'Průjezdná zastávka stojí na rovině, nebo na rovném svahu (základem).' };
    axis = straightAxis(x, y, !!st.pax);
    if (!axis) return { ok: false, msg: 'Průjezdná zastávka musí stát na <b>rovné silnici</b>, ne na křižovatce ani v zatáčce.' };
  } else if (!freeArea(x, y, 1, true)) return { ok: false, msg: 'Tady to nejde: budova potřebuje volné pole <b>trávy nebo lesa</b> (na rovném svahu se srovná základem).' };
  else if (st && st.bay && !loose && !joinsAt(x, y, !!st.pax, true).length && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inMap(x + dx, y + dy) && state.road[y + dy][x + dx])) return { ok: false, msg: 'Zastávka u cesty musí stát <b>vedle silnice</b> nebo vedle jiné své zastávky stejného druhu.' };
  if (mode === 'subst' && subSpot(x, y)) return { ok: false, msg: subSpot(x, y) };
  if (mode === 'exportSub' && exportSpot(x, y)) return { ok: false, msg: exportSpot(x, y) };
  if (RENEW[mode] && renewSpot(mode, x, y)) return { ok: false, msg: renewSpot(mode, x, y) };
  const pad = st && st.size === 1 && !st.bay ? isFlat(x, y) ? null : stopPad(x, y) : !st && mode !== 'depot' && mode !== 'railDepot' ? null : padAt(mode, x, y, st);   // ve výšce, ve které na ni silnice nebo kolej naváže bez schodu
  if (pad === false) return { ok: false, msg: 'Leželo by to <b>jinak vysoko než ' + (mode === 'railDepot' ? 'kolej' : 'silnice') + '</b>. Posuň to o pole vedle.' };
  const level = pad ? pad.h : topOf(x, y), found = !isFlat(x, y) || level !== topOf(x, y), cut = woodCost(x, y), fcost = cut + (found ? foundCost(x, y, level, COST.foundation) : 0) + (pad ? pad.pay : 0), lift = pad && pad.list.length ? pad.list : null;   // na svahu na základu
  if (state.money < COST[mode] + fcost) return { ok: false, msg: 'Nemáš dost peněz (' + (COST[mode] + fcost) + ' ' + czk() + ').' };
  let sheds = null;
  if (mode === 'railDepot') { sheds = shedRoom(x, y, state.ghost && state.ghost.mode === mode && state.ghost.face !== undefined ? state.ghost.face : autoFace(mode, x, y), level); if (!sheds) return { ok: false, msg: 'Vlakové depo potřebuje <b>3 volná rovná pole v řadě</b>: vrata a dvě pole za nimi. Posuň ho, nebo otoč <b>↻</b>.' }; }
  const wood = sheds ? sheds.reduce((n, q) => n + woodCost(q.x, q.y), 0) : 0; if (wood && state.money < COST[mode] + fcost + wood) return { ok: false, msg: 'Nemáš dost peněz (' + (COST[mode] + fcost + wood) + ' ' + czk() + ').' };
  if (!st) return { ok: true, long: !!sheds, code: mode === 'railDepot' ? B.RDEPOT : mode === 'subst' ? B.SUBST : mode === 'exportSub' ? B.EXPORT : RENEW[mode] ? RENEW[mode].code : B.DEPOT, found, level, lift, fcost: fcost + wood, cut: cut + wood };
  if (st.pax) return { ok: true, code: st.bay ? B.PAX : B.STOP, kind: 'pax', axis, found, level, lift, fcost, cut, join: loose ? null : listOrNull(joinsAt(x, y, true, st.bay)) };
  const { src: nearSrc, any } = freightNear(x, y, st.size), join = loose ? null : listOrNull(joinsAt(x, y, false, st.bay));
  if (!loose && !join && !any) return { ok: false, msg: 'Nákladní zastávka musí stát nejdál <b>3 dlaždice</b> (u vylepšeného podniku až 5) od podniku, přístavu nebo domů města.' };
  return { ok: true, code: st.bay ? (nearSrc ? B.LOAD : B.UNLOAD) : B.STOP, kind: nearSrc ? 'load' : 'unload', axis, found, level, lift, fcost, cut, join };
}

// ---- velká zastávka: obdélník polí najednou a spojování hotových zastávek (stands.js) ----
const partsOf = l => l.reduce((n, s) => n + stopTiles(s).length, 0), stands = n => n * PER_TILE + (n * PER_TILE < 5 ? ' vozidla' : ' vozidel');
const joinText = (l, n) => (l.length > 1 ? 'Spojí <b>' + l.map(s => s.name).join('</b> a <b>') + '</b> do jedné zastávky' : 'Rozšíří <b>' + l[0].name + '</b>') + ', místo bude pro ' + stands(partsOf(l) + n) + ' naráz. ';
function joined(l) {
  const [a, ...rest] = l, names = rest.map(s => s.name); rest.forEach(s => { if (state.infoSel && state.infoSel.x === s.x && state.infoSel.y === s.y) state.infoSel = null; absorb(a, s); }); if (a.kind === 'unload') { const q = boxOf(a); if (freightNear(q.x, q.y, q.w, q.h).src) a.kind = 'load'; }   // zvětšená zastávka dosáhla k dolu, lesu nebo farmě: začne se u ní těžit
  state.trucks.forEach(k => { if (k.out && !k.v) k.queue = 0; });
  return (names.length ? 'Spojeno: <b>' + names.join('</b>, <b>') + '</b> teď patří k zastávce <b>' + a.name + '</b>, trasy vozidel se přepsaly. Je v ní' : 'Rozšířeno: <b>' + a.name + '</b> má teď') + ' místo pro <b>' + stands(stopTiles(a).length) + ' naráz</b>. Volné místo si vyberou sama.';
}
// Náhled obdélníku od a do b: pole na silnici jsou průjezdná, na trávě u cesty. Hotové zastávky stejného druhu, kterých se dotkne, se připojí.
// Vrací { ok, msg, cost, tiles: [{ x, y, ok, own, c }], join: [zastávky], box }.
export function planStops(a, b, pax) {
  const x0 = Math.min(a.x, b.x), y0 = Math.min(a.y, b.y), w = Math.abs(a.x - b.x) + 1, h = Math.abs(a.y - b.y) + 1, tiles = [], at = new Map(), key = (x, y) => x + ',' + y, no = (msg, extra) => ({ ok: false, msg, cost: 0, tiles: tiles.map(t => ({ ...t, ok: false })), join: [], box: null, ...extra }); let why = '', L = null;
  if (w > SIDE || h > SIDE) { for (let y = y0; y < y0 + Math.min(h, 32); y++) for (let x = x0; x < x0 + Math.min(w, 32); x++) if (inMap(x, y)) tiles.push({ x, y }); return no('Zastávka má nejvýš <b>' + SIDE + ' polí na délku i na šířku</b>.'); }
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    if (!inMap(x, y)) continue; const s = state.bld[y][x] && stationAtTile(x, y), own = !!s && sameKind(s, pax), t = { x, y, own: own ? s : null, ok: own }; tiles.push(t); if (own) { L = L === null ? tileTop(x, y) : L; continue; }
    t.mode = state.road[y][x] ? pax ? 'paxStop' : 'stop' : pax ? 'paxStation' : 'station'; t.c = placeAt(t.mode, x, y, true); if (t.c.ok) t.ok = true; else why = why || t.c.msg;
  }
  for (const t of tiles) if (t.ok && !t.own && t.mode.endsWith('tation')) { const l = t.c.level; if (L === null) L = l; if (l !== L) { t.ok = false; why = why || 'Terén je tam <b>jinak vysoko</b>. Srovnej ho nástrojem v nabídce Krajina.'; } }
  tiles.forEach(t => { if (t.ok) at.set(key(t.x, t.y), t); }); const D = [[1, 0], [-1, 0], [0, 1], [0, -1]], reached = new Set();
  // jedna souvislá zastávka: od místa, kde tah začal
  const first = at.get(key(a.x, a.y)) || [...at.values()][0]; if (!first) return no(why || 'Tady zastávka stát nemůže.');
  const todo = [first]; reached.add(first); while (todo.length) { const t = todo.pop(); for (const [dx, dy] of D) { const q = at.get(key(t.x + dx, t.y + dy)); if (q && !reached.has(q)) { reached.add(q); todo.push(q); } } }
  tiles.forEach(t => { if (!reached.has(t)) t.ok = false; }); const list = [...reached], fresh = list.filter(t => !t.own), touch = new Set(list.map(t => t.own).filter(Boolean));
  for (const t of fresh) for (const [dx, dy] of D) { const x = t.x + dx, y = t.y + dy, s = inMap(x, y) && state.bld[y][x] && stationAtTile(x, y); if (s && sameKind(s, pax)) touch.add(s); }
  const all = [...touch], join = mergeable(all, fresh), box = boxOfTiles([...fresh, ...join.flatMap(stopTiles)]);
  for (const s of all) for (const q of all) if (s.id < q.id) { const k = between(s, q); if (k) return no('<b>' + s.name + '</b> a <b>' + q.name + '</b> se spojit nedají: jezdí mezi nimi <b>' + vehName(k) + '</b>. Nejdřív mu změň trasu.'); }
  if (join.length < all.length || !fits([...fresh, ...join.flatMap(stopTiles)])) return no('Zastávka má nejvýš <b>' + PARTS + ' polí</b> a ' + SIDE + ' na délku i na šířku.');
  if (!fresh.length && join.length < 2) return no('Tady už zastávka stojí. Táhni i na pole <b>vedle</b> ní nebo na sousední zastávku.');
  if (!join.length && !fresh.some(t => state.road[t.y][t.x] || D.some(([dx, dy]) => inMap(t.x + dx, t.y + dy) && state.road[t.y + dy][t.x + dx]))) return no('Zastávka musí aspoň jedním polem ležet <b>na silnici nebo vedle ní</b>.');
  if (!pax && !join.length && !freightNear(box.x, box.y, box.w, box.h).any) return no('Nákladní zastávka musí stát nejdál <b>3 pole</b> od podniku, přístavu nebo domů.');
  const cost = fresh.reduce((n, t) => n + COST[t.mode] + t.c.fcost, 0); if (cost > state.money) return no('Stojí to <b>' + cost + ' ' + czk() + '</b> a tolik peněz nemáš.', { cost });
  const skip = tiles.length - list.length; return { ok: true, cost, tiles, join, box, msg: (join.length ? joinText(join, fresh.length) : 'Nová zastávka: místo pro ' + stands(fresh.length) + ' naráz. ') + (skip ? 'Vynechá ' + fields(skip) + ' (červeně). ' : '') + 'Pak <b>Potvrdit</b>.' };
}
const boxOfTiles = l => boxOf({ x: l[0].x, y: l[0].y, size: 1, more: l.slice(1) });
export function buildStops(a, b, pax) {
  const p = planStops(a, b, pax); if (!p.ok) return p; const fresh = p.tiles.filter(t => t.ok && !t.own); let l = p.join, back = '', made = null;
  for (const t of fresh) {
    const c = t.c, src = !pax && freightNear(p.box.x, p.box.y, p.box.w, p.box.h).src, code = c.code === B.STOP ? B.STOP : pax ? B.PAX : src ? B.LOAD : B.UNLOAD;
    clearStale(t.x, t.y); clearWood(t.x, t.y); setPad(c, t.x, t.y); setBuilding(t.x, t.y, code);
    if (l.length) addPart(l[0], t.x, t.y, c.axis); else { made = { id: state.nextStationId++, x: t.x, y: t.y, kind: pax ? 'pax' : src ? 'load' : 'unload', size: 1, axis: c.axis || null, rail: false, name: '', ...(state.asCo ? { co: state.asCo } : {}) }; state.stations.push(made); l = [made]; }
  }
  if (p.cost) spend(p.cost, fresh[0].x, fresh[0].y); if (made) { made.name = defaultName(made, pax ? townById(townReach(made).town) : null); back = stationBack(made); }
  const msg = made ? 'Postavena <b>' + made.name + '</b>, místo pro <b>' + stands(stopTiles(made).length) + ' naráz</b>.' + back : joined(l);
  state.trucks.forEach(k => { if (k.out && !k.v) k.path = []; }); touchPower(); state.redraw = true; return { ...p, msg };
}

export const reachType = mode => { const t = STATION_TYPES[mode]; return t && t.air ? t.big ? AIR.reach.big : t.heli ? AIR.reach.heli : AIR.reach.small : undefined; };   // dosah podle nástroje (undefined = běžná zastávka)
function ghostMessage() {
  const g = state.ghost, c = canPlace(g.mode, g.x, g.y);
  if (!c.ok) return c.msg;
  if (g.mode === 'exportSub') return EXPORT_HELP + exportHint(g.x, g.y) + ' Cena <b>' + (COST.exportSub + c.fcost) + ' ' + czk() + '</b>' + (c.cut ? ' (z toho kácení lesa ' + c.cut + ' ' + czk() + ')' : '') + '. Pak <b>Potvrdit</b>.';
  if (RENEW[g.mode]) return RENEW_HELP[g.mode] + renewHint(g.mode, g.x, g.y) + ' Cena <b>' + (COST[g.mode] + c.fcost) + ' ' + czk() + '</b>' + (c.cut ? ' (z toho kácení lesa ' + c.cut + ' ' + czk() + ')' : '') + '. Šipkami posuň místo, pak <b>Potvrdit</b>.';
  if (g.mode === 'hq') return '🏢 ' + (state.firm.hq ? 'Přestěhování sídla' : 'Sídlo firmy') + ': ' + (c.fcost ? 'cena <b>' + c.fcost + ' ' + czk() + '</b>' : '<b>zdarma</b>') + (c.cut ? ' (z toho kácení lesa ' + c.cut + ' ' + czk() + ')' : '') + (c.wet.length ? ' (zasypání vody ' + c.wet.length * COST.fill + ' ' + czk() + ')' : '') + '.';
  if (g.mode === 'subst') return SUB_HELP + ' Cena <b>' + (COST.subst + c.fcost) + ' ' + czk() + '</b>' + (c.cut ? ' (z toho kácení lesa ' + c.cut + ' ' + czk() + ')' : '') + '. Šipkami posuň místo, pak <b>Potvrdit</b>.';
  if (g.mode === 'yard') return '<b>Loděnice</b> · loď stojí na modrém poli' + (c.sides.length > 1 ? ', <b>↻</b> změní stranu' : '') + (c.cut ? ' · kácení ' + c.cut + ' ' + czk() : '') + (c.dig ? ' · srovnání břehu ' + c.dig + ' ' + czk() : '');
  if (g.mode === 'port') return 'Náhled: <b>přístav</b> (zboží i lidé, silnici nepotřebuje). Loď bude stát na modrém poli' + (c.sides.length > 1 ? ', <b>↻</b> změní stranu k vodě' : '') + '. Údržba ' + portUpkeep() + ' ' + czk() + ' měsíčně. Šipkami posuň místo, pak <b>Potvrdit</b>' + (c.cut ? ' (kácení lesa ' + c.cut + ' ' + czk() + ')' : '') + (c.dig ? ' (srovnání břehu ' + c.dig + ' ' + czk() + ')' : '') + '.' + stationInfo(g.x, g.y, 2, 2, { port: true }, COST.port + c.fcost);
  const what = STATION_TYPES[g.mode] && STATION_TYPES[g.mode].air ? STATION_TYPES[g.mode].name.toLowerCase() + ' (silnici nepotřebuje)' + paxNote(g.x, g.y, g.size, g.h, reachType(g.mode)) : c.kind === 'pax' ? STATION_TYPES[g.mode].name.toLowerCase() + ' zastávka' + paxNote(g.x, g.y, g.size) : c.kind ? STATION_TYPES[g.mode].name.toLowerCase() + (STATION_TYPES[g.mode].rail ? '' : ' zastávka') + ' (' + KIND_NAMES[c.kind] + ')' : g.mode === 'railDepot' ? 'železniční depo (napoj ho kolejí)' : 'depo';
 const rot = g.face === undefined ? '' : doorNote(g);
  const tbl = STATION_TYPES[g.mode] ? stationInfo(g.x, g.y, g.size, g.h || g.size, { pax: c.kind === 'pax', R: reachType(g.mode) }, COST[g.mode] + c.fcost) : '', fly = STATION_TYPES[g.mode] && STATION_TYPES[g.mode].air ? airportAdvice(g.mode, g.x, g.y) : '';
  return (c.join ? joinText(c.join, 1) : 'Náhled: <b>' + what + '</b>. ') + 'Šipkami posuň místo' + (g.face === undefined ? '' : ', <b>↻</b> otočí vrata') + ', pak <b>Potvrdit</b>' + (c.found ? ' (základ na svahu ' + (c.fcost - c.cut) + ' ' + czk() + woodNote(c.cut) + ')' : c.cut ? ' (kácení lesa ' + c.cut + ' ' + czk() + ')' : '') + '.' + fly + rot + tbl;
}
function doorNote(g) {
  const [dx, dy] = DOORS[g.face], x = g.x + dx, y = g.y + dy, rail = g.mode === 'railDepot';
  const ok = inMap(x, y) && (rail ? state.rail[y][x] === 1 || isRailBridge(state.bridge[y][x]) : state.road[y][x] || (state.bridge[y][x] && !isRailBridge(state.bridge[y][x])));
  return (ok ? ' Vrata vedou na ' + (rail ? 'kolej.' : 'silnici.') : ' <b>Vrata zatím nevedou na ' + (rail ? 'kolej' : 'silnici') + '</b> – otoč depo, nebo ji dostav.');
}
const clamp = (v, s, n = N) => Math.max(0, Math.min(n - s, v));
// Vrata nového depa: ke sousední silnici (koleji), jinak směrem +y.
function autoFace(mode, x, y) {
  const ok = (a, c) => inMap(a, c) && (mode === 'railDepot' ? state.rail[c][a] === 1 || isRailBridge(state.bridge[c][a]) : state.road[c][a] || (state.bridge[c][a] && !isRailBridge(state.bridge[c][a])));
  const doors = DOORS.map(([dx, dy]) => !!ok(x + dx, y + dy));
  if (mode === 'railDepot' && inMap(x, y)) {   // vlaková hala potřebuje za sebou místo: vyber stranu, kde ho má
    const room = DOORS.map((_, i) => !!shedRoom(x, y, i, topOf(x, y))), best = room.findIndex((r, i) => r && doors[i]); if (best >= 0) return best;
    if (!doors.includes(true) && room.includes(true)) return room.indexOf(true);
  }
  const f = doors.indexOf(true); return f < 0 ? 1 : f;
}
export function startGhost(mode, t) {
  if (mode === 'subst') t = snapSub(t, (x, y) => canPlace(mode, x, y).ok);
  if (mode === 'exportSub') t = snapExport(t, (x, y) => canPlace(mode, x, y).ok);
  if (mode === 'hq') t = firmSquareAt(t.x, t.y) || t;   // na náměstí sedne jen přesně
  if (mode === 'port' || mode === 'yard') t = snapPort(t, (x, y) => !portSpot(x, y).msg);
  const s = ghostSize(mode), sh = (STATION_TYPES[mode] || {}).sizeH || s, x = clamp(t.x, s), y = clamp(t.y, sh, NY);
  state.ghost = { mode, size: s, h: sh, x, y, userFace: false }; if (mode === 'depot' || mode === 'railDepot') state.ghost.face = autoFace(mode, x, y);   // vrata mají jen depa
  state.redraw = true; return ghostMessage();
}
// Otočení depa o 90° (tlačítko ↻ v náhledu).
export function rotateGhost() { const g = state.ghost;
  if (g.mode === 'port' || g.mode === 'yard') { const c = canPlace(g.mode, g.x, g.y), l = (c.sides || []).map(d => d.face).sort(); if (l.length) g.side = l[(l.indexOf(c.dock.face) + 1) % l.length]; state.redraw = true; return ghostMessage(); }
  g.face = (g.face + 1) % 4; g.userFace = true; state.redraw = true; return ghostMessage(); }
export function moveGhost(dx, dy) {
  const g = state.ghost; g.x = clamp(g.x + dx, g.size); g.y = clamp(g.y + dy, g.h || g.size, NY); state.redraw = true;
  if (g.face >= 0 && !g.userFace) g.face = autoFace(g.mode, g.x, g.y);   // dokud depo neotočíš sám, vrata míří k silnici
  return ghostMessage();
}
// Otočení vrat už postaveného depa (jen když jsou všechna jeho vozidla uvnitř).
export function rotateDepot(o) {
  const d = state.depots.find(q => q.x === o.x && q.y === o.y); if (!d) return 'Depo nenalezeno.';
  if (state.trucks.some(k => k.out && k.home && k.home.x === d.x && k.home.y === d.y)) return 'Nejdřív pošli všechna vozidla tohoto depa zpět do depa.';
  const was = d.face >= 0 ? d.face : 1; state.redraw = true;
  if (!d.long) d.face = (was + 1) % 4;
  else {   // dlouhá hala se otočí s vraty, jen tam, kde se vejde
    dropShed(d); let face = was, room = null; for (let i = 1; i <= 3 && !room; i++) { const q = (was + i) % 4, r = shedRoom(d.x, d.y, q, topOf(d.x, d.y)); if (r) { face = q; room = r; } }
    d.face = face; addShed(d, room || shedRoom(d.x, d.y, was, topOf(d.x, d.y))); if (!room) return 'Depo otočit nejde: hala potřebuje <b>2 volná pole</b> za novými vraty.';
  }
  const [dx, dy] = DOORS[d.face], x = d.x + dx, y = d.y + dy;
  const ok = inMap(x, y) && (d.rail ? state.rail[y][x] === 1 || isRailBridge(state.bridge[y][x]) : state.road[y][x] || (state.bridge[y][x] && !isRailBridge(state.bridge[y][x])));
  if (ok) { const l = relevel(!!d.rail, x, y, tileCorners(d.x, d.y)[0]); if (l) applyLevels(l); railsTouched(); }   // silnice před vraty se srovná s podlahou depa
  return 'Depo otočeno.' + (ok ? '' : ' Vrata zatím nevedou na ' + (d.rail ? 'kolej.' : 'silnici.'));
}
export function cancelGhost() { state.ghost = null; state.mode = null; state.redraw = true; }

export function confirmGhost() {
  const g = state.ghost, c = canPlace(g.mode, g.x, g.y);
  if (!c.ok) return c.msg;
  spend(COST[g.mode] + c.fcost, g.x, g.y, !(COST[g.mode] + c.fcost)); clearStale(g.x, g.y); clearWood(g.x, g.y, g.size, g.h || g.size); if (c.level !== undefined) setPad(c, g.x, g.y); else if (c.found) setFound(g.x, g.y); if (c.terra) shapeLand(c.terra); if (c.wet && c.wet.length) { dryOut(c.wet); waterChanged(); } setBuilding(g.x, g.y, c.code);
  let msg = g.mode === 'railDepot' ? 'Železniční depo postaveno. Napoj ho kolejí.' : 'Depo postaveno.';
  if (STATION_TYPES[g.mode] && STATION_TYPES[g.mode].air) {
    const id = state.nextStationId++, ty = STATION_TYPES[g.mode], big = ty.big ? { big: true } : {}, fly = ty.heli ? { heli: true } : { air: true };
    state.depots.push({ x: g.x, y: g.y, rail: false, ...fly, face: -1, ...big });
    state.stations.push({ id, x: g.x, y: g.y, kind: 'pax', size: ty.size, ...(ty.sizeH ? { sizeH: ty.sizeH } : {}), axis: null, rail: false, ...fly, ...big, bk: [], name: '' }); const st = state.stations[state.stations.length - 1]; st.name = defaultName(st, null);
    msg = 'Postaveno <b>' + st.name + '</b>' + paxNote(g.x, g.y, ty.size, ty.sizeH, reachType(g.mode)) + '.' + airportAdvice(g.mode, g.x, g.y) + ' Letadla se kupují klepnutím na letiště. K lince potřebuješ druhé letiště v jiném městě' + (ty.big ? '; velká letadla potřebují velké letiště na obou koncích.' : '.');
    if (ty.heli) msg = 'Postaven <b>' + st.name + '</b>' + paxNote(g.x, g.y, ty.size) + '.' + airportAdvice(g.mode, g.x, g.y) + ' Vrtulníky se kupují klepnutím na heliport. K lince potřebuješ druhý heliport v jiném městě.';
  } else if (g.mode === 'port') {
    const id = state.nextStationId++; state.depots.push({ x: g.x, y: g.y, rail: false, port: true, face: -1 });
    state.stations.push({ id, x: g.x, y: g.y, kind: 'rail', size: 2, axis: null, rail: false, port: true, face: c.dock.face, dock: { x: c.dock.x, y: c.dock.y }, name: '' }); const st = state.stations[state.stations.length - 1]; st.name = defaultName(st, null);
    const n = portsReachable(st).length; msg = 'Postaven <b>' + st.name + '</b>. ' + (n ? 'Lodě kupuješ klepnutím na něj; doplout odsud jde do ' + n + (n === 1 ? ' přístavu.' : ' přístavů.') : 'Pro plavbu postav <b>druhý přístav na stejné vodě</b>. Lodě kupuješ klepnutím na přístav.');
  } else if (g.mode === 'yard') msg = addYard(g.x, g.y, c.dock);
  else if (g.mode === 'subst') msg = addSub(g.x, g.y);
  else if (g.mode === 'exportSub') msg = addExport(g.x, g.y);
  else if (g.mode === 'hq') msg = placeHq(g.x, g.y);
  else if (RENEW[g.mode]) msg = addRenew(g.mode, g.x, g.y);
  else if (g.mode === 'depot' || g.mode === 'railDepot') { if (g.mode === 'railDepot') { claimRail(g.x, g.y); const [dx, dy] = DOORS[g.face]; adoptMag([{ x: g.x, y: g.y }], [{ x: g.x + dx, y: g.y + dy }]); } const d = { x: g.x, y: g.y, rail: g.mode === 'railDepot', face: g.face, ...(state.asCo ? { co: state.asCo } : {}) }; if (d.rail) { d.long = true; addShed(d, shedRoom(g.x, g.y, g.face, c.level)); } state.depots.push(d); }
  else if (c.join) { addPart(c.join[0], g.x, g.y, c.axis); msg = joined(c.join); }
  else {
    const id = state.nextStationId++, st = STATION_TYPES[g.mode];
    state.stations.push({ id, x: g.x, y: g.y, kind: c.kind, size: st.size, axis: c.axis || null, rail: !!st.rail, name: '' });
    const ns = state.stations[state.stations.length - 1]; ns.name = defaultName(ns, c.kind === 'pax' ? townById(townReach(ns).town) : null);
    msg = (st.rail ? 'Postaveno <b>' : /^Zastávka/.test(ns.name) ? 'Postavena <b>' : 'Postavena zastávka <b>') + ns.name + '</b> (' + st.name.toLowerCase() + (c.kind === 'pax' ? ')' + paxNote(g.x, g.y, st.size) + '.' : ', ' + KIND_NAMES[c.kind] + ').');
  }
  if (STATION_TYPES[g.mode] && !c.join) msg += stationBack(state.stations[state.stations.length - 1]);
  touchPower(); state.ghost = null; state.mode = null; state.redraw = true;
  return msg;
}

// ---- buldozer: budovy, silnice, mosty a les ----
// Zjistí, co by se zbouralo, bez jakékoli změny. fromDrag = true: budovy se přeskakují (aby se nezbouraly omylem).
export function inspectDemolish(t, fromDrag) {
  if (!inMap(t.x, t.y)) return { ok: false, msg: '' };
  t = shedHome(t);   // klepnutí na zadní část dlouhé haly = depo
  const b = state.bld[t.y][t.x], o = state.org[t.y][t.x];
  let kind; if (!fromDrag && state.signals.some(s => s.x === t.x && s.y === t.y)) return { ok: true, kind: 'signal', cost: 0, msg: 'Zmizí jen semafor, kolej zůstane.' };   // klepnutí odstraní nejdřív semafor, další až kolej
  const whose = rivalAt(t.x, t.y), mine = !b && railOwner(t.x, t.y) > 0 && state.road[t.y][t.x] && !roadOwner(t.x, t.y);   // mine = hráčova (nebo městská) silnice přes cizí kolej: silnici zbourat smí
  if (whose && !mine && (b || !state.rail[t.y][t.x] || railOwner(t.x, t.y))) return { ok: false, msg: fromDrag ? '' : 'Tohle patří firmě <b>' + whose.name + '</b>, zbourat to nemůžeš.' };
  if (b) {
    if (fromDrag) return { ok: false, msg: '' };
    if (b === B.TOWER) { if (fromDrag) return { ok: false, msg: '' }; return { ok: true, kind: 'tower', cost: 0, b, o }; }
    if (b === B.PLAZA) return { ok: false, msg: 'Náměstí si město zbourat nedá.' };
    if (b === B.SIGHT) return { ok: false, msg: '<b>' + (sightTitle(t.x, t.y) || 'Památka') + '</b> je památka, zbourat nejde.' };
    if (b === B.HQ) return { ok: false, msg: 'Sídlo firmy zbourat nejde, jde jen <b>přestěhovat</b> (klepni na něj).' };
    if (industryOfCode(b)) return { ok: false, msg: 'Průmyslový podnik zbourat nejde.' };
    if (b === B.HOUSE) { const h = houseDemolition(t.x, t.y); return h.ok ? { ok: true, kind: 'house', cost: h.cost, b, o: { x: t.x, y: t.y } } : h; }
    kind = b === B.SUBST ? 'subst' : b === B.EXPORT ? 'exportSub' : renewOf(b) ? renewOf(b) : isAirport(b) || b === B.HELIPORT ? 'airport' : b === B.PORT ? 'port' : b === B.YARD ? 'yard' : b === B.DEPOT || b === B.RDEPOT ? 'depot' : 'station';
  } else if (state.tunnel[t.y][t.x]) kind = 'tunnel';
  else if (state.rail[t.y][t.x] && !mine) kind = 'rail';  // i šikmá (rail 2)
  else if (state.road[t.y][t.x] === 2 && !(fromDrag && state.pline[t.y][t.x])) {   // ulice města: klepnutím, nebo rovným tahem, který na ulici začal (fromDrag.street); obdélník ji nechá být
    if (crownAt(t.x, t.y)) return { ok: false, msg: fromDrag ? '' : 'Silnice po <b>hrázi přehrady</b> se zbourat nedá.' }; if (fromDrag && !fromDrag.street) return { ok: false, msg: '' };
    const s = streetDemolition(t.x, t.y, fromDrag ? fromDrag.n || 0 : 0); if (!s.ok) return s; kind = 'street';
  }
  else if (state.road[t.y][t.x] === 1) kind = 'road';
  else if (cityBridge(t.x, t.y)) return { ok: false, msg: '<b>' + cityBridgeName(t.x, t.y) + '</b> patří městu, zbourat nejde.' };
  else if (state.bridge[t.y][t.x]) kind = 'bridge';
  else if (state.map[t.y][t.x] === T.FOREST) kind = 'forest';
  else if (state.pline[t.y][t.x]) kind = 'pline';   // vedení nad cestou nebo lesem se boří až po nich (jinak by ho hráč zboural omylem)
  else if (buoyAt(t.x, t.y)) return { ok: true, kind: 'buoy', cost: DEMOLISH_COST.buoy };
  else if (ownLand(t.x, t.y)) return { ok: true, kind: 'land', cost: -landBack(), msg: '🪧 Prodat pozemek' };
  else return { ok: false, msg: 'Tady není co bourat.' };
  if (kind === 'bridge') {   // most se boří celý najednou: souvislá řada polí téhož typu po jeho ose
    const id = state.bridge[t.y][t.x], dx = bridgeAxis(t.x, t.y) === 'x' ? 1 : 0, dy = 1 - dx, same = (a, b) => inMap(a, b) && state.bridge[b][a] === id;
    let a = { x: t.x, y: t.y }; while (same(a.x - dx, a.y - dy)) a = { x: a.x - dx, y: a.y - dy };
    const run = []; for (let q = a; same(q.x, q.y); q = { x: q.x + dx, y: q.y + dy }) run.push(q);
    if (state.trucks.some(k => k.out && !k.air && !k.heli && !k.ship && run.some(q => q.x === Math.round(k.x) && q.y === Math.round(k.y)))) return { ok: false, msg: 'Na mostě jede vozidlo. Počkej, až sjede.' };
    return { ok: true, kind, cost: run.length * bridgeType(id).demolish, run };
  }
  if (kind === 'tunnel') {
    const run = tunnelRun(t.x, t.y), rail = state.tunnel[t.y][t.x] > 2;
    if (state.trucks.some(k => k.out && !k.air && !k.heli && run.some(q => q.x === Math.round(k.x) && q.y === Math.round(k.y)) && (under(k) || state.tunnel[Math.round(k.y)][Math.round(k.x)]))) return { ok: false, msg: 'V tunelu jede vozidlo. Počkej, až vyjede.' };
    return { ok: true, kind, cost: run.length * (rail ? DEMOLISH_COST.railTunnel : DEMOLISH_COST.tunnel), run, rail };
  }
  const rs = b === B.RSTOP ? stationAtTile(t.x, t.y) : null;
  const x0 = b ? o.x : t.x, y0 = b ? o.y : t.y, w = rs ? stW(rs) - 1 : b ? SIZE[b] - 1 : 0, hh = rs ? stH(rs) - 1 : b ? bldH(b) - 1 : 0;   // oblast, kterou bouráme (budova 2×2 nebo 1 pole)
  if (kind === 'airport') { const s = state.stations.find(q => q.x === o.x && q.y === o.y); if (s && airportUsed(s)) return { ok: false, msg: 'Na letišti je letadlo (nebo na něj právě přistává). Počkej, až odletí, nebo změň trasu.' }; }
  if (b === B.HELIPORT && state.stations.some(s => s.x === o.x && s.y === o.y && heliportUsed(s))) return { ok: false, msg: 'Na heliportu je vrtulník (nebo na něj právě přistává). Počkej, až odletí, nebo změň trasu.' };
  if (state.trucks.some(k => { if (!k.out || k.air || k.heli) return false; const rx = Math.round(k.x), ry = Math.round(k.y); const g = k.v > 0 && k.path && k.path[0]; return rx >= x0 && rx <= x0 + w && ry >= y0 && ry <= y0 + hh || !!g && !b && g.x === t.x && g.y === t.y; }))   // i vozidlo, které na pole právě vjíždí
    return { ok: false, msg: 'Na tomto místě stojí auto. Počkej, až odjede.' };
  if (kind === 'port') {   // přístav, do kterého lodě jen plují, zbourat jde (lodě se vrátí domů), svůj domovský ne
    const n = state.trucks.filter(k => k.home && k.home.x === o.x && k.home.y === o.y).length; if (n) return { ok: false, msg: 'Přístav má přidělené lodě (' + n + '). Klepni na něj a lodě prodej (ty na vodě nejdřív pošli do přístavu).' };
  }
  if (kind === 'yard') { const n = state.trucks.filter(k => k.home && k.home.x === o.x && k.home.y === o.y).length; if (n) return { ok: false, msg: 'Loděnici patří lodě (' + n + '). Pošli je domů a prodej.' }; }
  if (kind === 'depot' || kind === 'airport') {
    const n = state.trucks.filter(k => k.home && k.home.x === o.x && k.home.y === o.y).length;
    if (n) return { ok: false, msg: 'Depo má přidělená auta (' + n + '). Klepni na depo, auta prodej (ta na cestě nejdřív pošli do depa).' };
  }
  const cost = kind === 'bridge' ? bridgeType(state.bridge[t.y][t.x]).demolish : DEMOLISH_COST[b === B.AIRPORT_L ? 'airportBig' : b === B.HELIPORT ? 'heliport' : kind];
  return { ok: true, kind, cost, b, o };
}
// Rovný tah buldozerem, který začal na ulici města, bourá i ulice; n = kolik jich v náhledu už prošlo.
const razeDrag = tiles => (tiles.length && state.road[(tiles.from || tiles[0]).y][(tiles.from || tiles[0]).x] === 2 && (tiles.every(t => t.x === tiles[0].x) || tiles.every(t => t.y === tiles[0].y)) ? { street: true, n: 0 } : true);
// Odstraní z mapy to, co popisuje i (viz inspectDemolish): stavbu, cestu, most, tunel nebo les i s vazbami na ně. Peníze ani oprávnění neřeší. Vrací text pro hráče.
function raze(t, i) {
  const { kind, cost, b, o, run } = i;
  (state.sfxQ || (state.sfxQ = [])).push('raze'); let more = '';   // zvuk bourání (sound.js)
  const wired = b === B.RSTOP && stationAtTile(t.x, t.y) || null, freed = wired ? [] : run ? run.filter(q => !deepAt(q.x, q.y)) : [t];
  if (wired) for (let a = 0; a < stW(wired); a++) for (let c = 0; c < stH(wired); c++) freed.push({ x: wired.x + a, y: wired.y + c });
  freed.forEach(q => { state.keepClear[q.y * N + q.x] = state.day + KEEP_CLEAR_DAYS; }); if (b && !wired) for (let y = o.y; y < o.y + bldH(b); y++) for (let x = o.x; x < o.x + SIZE[b]; x++) state.keepClear[y * N + x] = state.day + KEEP_CLEAR_DAYS;   // město tu chvíli nestaví (growth.js)
  if (kind === 'house') { const said = razeHouse(o, cost, false); settleDeep(); return said; } if (!b) freed.forEach(q => { state.way[q.y][q.x] = 0; if (kind !== 'rail') dropRoad(q.x, q.y); if (kind !== 'road' && kind !== 'street') dropRail(q.x, q.y); }); else if (b === B.RDEPOT) dropRail(o.x, o.y);
  if (b) {
    const rs = b === B.RSTOP ? stationAtTile(t.x, t.y) : null, part = kind === 'station' && !rs && dropPart(o.x, o.y), gone = part ? null : rs || state.stations.find(s => s.x === o.x && s.y === o.y);   // pole rozšířené zastávky: ostatní zůstanou
    if (rs) splitStation(rs, stW(rs), stH(rs));
    if (rs) { for (let a = 0; a < stW(rs); a++) for (let c = 0; c < stH(rs); c++) { state.bld[rs.y + c][rs.x + a] = 0; state.org[rs.y + c][rs.x + a] = null; } }   // celé nástupiště
    else clearBuilding(o.x, o.y);   // u průjezdné zastávky zůstane silnice
    if (kind === 'subst') removeSub(o.x, o.y);
    else if (kind === 'exportSub') removeExport(o.x, o.y);
    else if (RENEW[kind]) removeRenew(o.x, o.y);
    else if (kind === 'tower') state.inds.tower = state.inds.tower.filter(w => !(w.x === o.x && w.y === o.y));
    else if (rs) state.stations = state.stations.filter(q => q !== rs);
    else if (kind === 'airport' || kind === 'port') { state.depots = state.depots.filter(d => !(d.x === o.x && d.y === o.y)); state.stations = state.stations.filter(s => !(s.x === o.x && s.y === o.y)); }
    else if (kind === 'yard') state.depots = state.depots.filter(d => !(d.x === o.x && d.y === o.y));
    else if (kind === 'depot') { dropShed(o); state.depots = state.depots.filter(d => !(d.x === o.x && d.y === o.y)); removeLineAt(o.x, o.y); }
    else if (!part) state.stations = state.stations.filter(s => !(s.x === o.x && s.y === o.y));
    if (gone) stationGone(gone);   // vozidla, která na ni jezdila
  } else if (kind === 'tunnel') {   // zboří se celý tunel včetně silnice/koleje na vjezdech
    run.filter(q => deepAt(q.x, q.y)).forEach(q => { dropDeep(q.x, q.y); if (!state.rail[q.y][q.x]) state.wire[q.y][q.x] = 0; });   // co je nahoře, zůstane stát
    freed.forEach(q => { state.tunnel[q.y][q.x] = 0; if (i.rail) state.rail[q.y][q.x] = 0; else state.road[q.y][q.x] = 0; }); clearCuts(freed, !i.rail);
  } else if (kind === 'rail') { if (isRamp(t.x, t.y) || isWallRamp(t.x, t.y)) state.fnd[t.y][t.x] = 0; state.rail[t.y][t.x] = 0; clearDiag(t.x, t.y); clearCuts([t]); removeSignalAt(t.x, t.y); }
  else if (kind === 'road') { if (isWallRamp(t.x, t.y)) state.fnd[t.y][t.x] = 0; state.road[t.y][t.x] = 0; state.hole[t.y][t.x] = 0; clearCuts([t], true); }
  else if (kind === 'street') { state.road[t.y][t.x] = 0; clearCuts([t], true); more = streetGone(t.x, t.y); }
  else if (kind === 'pline') removeLineAt(t.x, t.y);
  else if (kind === 'bridge') { run.forEach(q => { state.bridge[q.y][q.x] = 0; state.fnd[q.y][q.x] = 0; }); clearCuts(run.filter(q => !isRailPassable(q.x, q.y))); clearCuts(run.filter(q => !isPassable(q.x, q.y)), true); }
  else { noteTrees(t.x, t.y, -1); state.map[t.y][t.x] = T.GRASS; state.stock[t.y][t.x] = 0; }   // zbouraný les už nenaroste
  dropMag(freed); dropWire(freed);   // trolej zmizí s kolejí
  state.trucks.forEach(k => { if (k.out) k.path = []; });   // jedoucí auta si najdou cestu znovu
  settleDeep(); touchPower(); railsTouched(); state.redraw = true; return more;
}
// Zboří, co na poli zbylo, bez placení a povolení (pád letadla, crash.js); jedno volání = jedna vrstva. busy(pole) = stojí na některém z nich ještě někdo?
// Vrací druh (house, depot, station, tunnel, bridge, rail, road, street, forest, pline), nebo null: nic tu není, nebo to vydrží (podniky, elektrárny, sídlo, letiště, přístav, tunel, kostel).
export function crashRaze(t, busy) {
  const b = state.bld[t.y][t.x], o = b ? { ...state.org[t.y][t.x] } : null; let kind, run;   // zadní část dlouhého depa (SHED) pád vydrží
  if (b === B.HOUSE) { if (!houseDemolition(t.x, t.y, true).ok) return null; kind = 'house'; }
  else if (b === B.DEPOT || b === B.RDEPOT) kind = 'depot';
  else if ([B.LOAD, B.UNLOAD, B.PAX, B.STOP, B.RSTOP].includes(b)) {
    kind = 'station'; const s = b === B.RSTOP && stationAtTile(t.x, t.y), all = []; if (s) { for (let x = 0; x < stW(s); x++) for (let y = 0; y < stH(s); y++) all.push({ x: s.x + x, y: s.y + y }); if (busy(all)) return null; }
  } else if (b || state.tunnel[t.y][t.x]) return null;
  else if (state.bridge[t.y][t.x]) {
    kind = 'bridge'; const id = state.bridge[t.y][t.x], dx = bridgeAxis(t.x, t.y) === 'x' ? 1 : 0, dy = 1 - dx, same = q => inMap(q.x, q.y) && state.bridge[q.y][q.x] === id; let a = t; while (same({ x: a.x - dx, y: a.y - dy })) a = { x: a.x - dx, y: a.y - dy };
    run = []; for (let q = { x: a.x, y: a.y }; same(q); q = { x: q.x + dx, y: q.y + dy }) run.push(q); if (busy(run)) return null;
  } else kind = state.rail[t.y][t.x] ? 'rail' : state.road[t.y][t.x] === 2 ? 'street' : state.road[t.y][t.x] ? 'road' : state.map[t.y][t.x] === T.FOREST ? 'forest' : state.pline[t.y][t.x] ? 'pline' : null;
  if (kind) raze(t, { kind, cost: 0, b, o, run }); return kind;
}
// Voda v údolí přehrady (udoli.js) vezme jednu vrstvu toho, co na poli stojí, i co jinak zbourat nejde. Vrací false, když tam už nic není.
export function drownTile(t) {
  t = shedHome(t);
  const b = state.bld[t.y][t.x], o = b ? { ...state.org[t.y][t.x] } : null; if (b === B.HQ) { clearBuilding(o.x, o.y); if (state.firm.hq && state.firm.hq.x === o.x && state.firm.hq.y === o.y) state.firm.hq = null; return true; }
  if (b) { if (industryOfCode(b) && b !== B.TOWER || b === B.PLAZA || b === B.SIGHT) return false; raze(t, { kind: b === B.TOWER ? 'tower' : b === B.HOUSE ? 'house' : b === B.SUBST ? 'subst' : b === B.EXPORT ? 'exportSub' : renewOf(b) ? renewOf(b) : isAirport(b) || b === B.HELIPORT ? 'airport' : b === B.PORT ? 'port' : b === B.YARD ? 'yard' : b === B.DEPOT || b === B.RDEPOT ? 'depot' : 'station', cost: 0, b, o }); return true; }
  if (state.tunnel[t.y][t.x]) { raze(t, { kind: 'tunnel', cost: 0, run: tunnelRun(t.x, t.y), rail: state.tunnel[t.y][t.x] > 2 }); return true; }
  if (crashRaze(t, () => false)) return true; if (state.pline[t.y][t.x]) { removeLineAt(t.x, t.y); return true; } return false;
}
// Zboří zastávku nebo depo bez placení (stavby zaniklé firmy nebo linky, rivalbuild.js).
export function razeBuilding(x, y) { const b = state.bld[y][x], o = b && state.org[y][x]; if (b && o) raze({ x, y }, { kind: b === B.DEPOT || b === B.RDEPOT ? 'depot' : 'station', cost: 0, b, o: { ...o } }); }
// Pole mostu, na kterém leží (x, y), od jednoho konce k druhému.
export function bridgeRun(x, y) {
  const id = state.bridge[y][x], dx = bridgeAxis(x, y) === 'x' ? 1 : 0, dy = 1 - dx, on = (a, b) => inMap(a, b) && state.bridge[b][a] === id; let a = { x, y }; while (on(a.x - dx, a.y - dy)) a = { x: a.x - dx, y: a.y - dy };
  const run = []; for (let q = a; on(q.x, q.y); q = { x: q.x + dx, y: q.y + dy }) run.push(q); return run;
}
export function razeBridge(x, y) { if (state.bridge[y][x]) { const run = bridgeRun(x, y); raze(run[0], { kind: 'bridge', cost: 0, b: 0, o: null, run }); } }
export const razeRail = (x, y) => { if (isRailBridge(state.bridge[y][x])) { const id = state.bridge[y][x], dx = bridgeAxis(x, y) === 'x' ? 1 : 0, dy = 1 - dx, on = (a, b) => inMap(a, b) && state.bridge[b][a] === id; let a = { x, y }; while (on(a.x - dx, a.y - dy)) a = { x: a.x - dx, y: a.y - dy }; const run = []; for (let q = a; on(q.x, q.y); q = { x: q.x + dx, y: q.y + dy }) run.push(q); raze(a, { kind: 'bridge', cost: 0, b: 0, o: null, run }); } else if (state.rail[y][x] && !state.bld[y][x]) raze({ x, y }, { kind: 'rail', cost: 0, b: 0, o: null }); };   // kolej zrušené linky soupeře (rivalrail.js)
function doDemolish(t, fromDrag, quiet) {
  const i = inspectDemolish(t, fromDrag);
  if (!i.ok) return i;
  const { kind, cost, b, o } = i;
  if (kind === 'signal') { removeSignalAt(t.x, t.y); (state.sfxQ || (state.sfxQ = [])).push('raze'); state.redraw = true; return { ok: true, msg: 'Semafor odstraněn, kolej zůstala. Dalším klepnutím zbouráš i ji.' }; }
  const run = i.run;
  if (cost > 0 && state.money < cost) return { ok: false, msg: 'Bourání stojí ' + cost + ' ' + czk() + ', nemáš dost peněz.' };
  if (cost < 0) { state.money -= cost; book('scrap', -cost); state.hudDirty = true; state.redraw = true; if (!quiet) state.pops.push({ x: t.x, y: t.y, t: 0, text: '+' + (-cost) + ' ' + czk() }); }   // výkup železa z kolejí
  else spend(cost, t.x, t.y, quiet);
  if (kind === 'buoy') { (state.sfxQ || (state.sfxQ = [])).push('raze'); return { ok: true, msg: razeBuoy(buoyAt(t.x, t.y)) }; }
  if (kind === 'land') { dropLand(t.x, t.y); return { ok: true, msg: 'Pozemek prodán (+' + (-cost) + ' ' + czk() + ').' }; }
  const more = raze(t, i); if (kind === 'house') return { ok: true, msg: more };
  return { ok: true, msg: (kind === 'tunnel' ? 'Tunel zbourán' : kind === 'bridge' ? 'Most zbourán' : kind === 'forest' ? 'Les vykácen' : kind === 'pline' ? 'Vedení odstraněno' : kind === 'subst' ? 'Měnírna zbourána' : kind === 'exportSub' ? 'Rozvodna zbourána' : kind === 'street' ? 'Ulice města zbourána' : 'Zbouráno') + (cost < 0 ? ' – výkup ' + (kind === 'pline' ? 'drátu' : 'železa') + ' +' + (-cost) + ' ' + czk() + '.' : ' (' + cost + ' ' + czk() + ').') + more };
}
export const demolish = t => doDemolish(t, false).msg;
// Co by bourání vzalo, pro potvrzení: { text: 'silnice 4×, les 3×', warn: 'jezdí sem 2 vozidla' }. tiles = pole z náhledu (planLine), one = klepnuté pole.
const RAZE_NAMES = { signal: 'semafor', tower: 'vodojem', house: 'dům', subst: 'měnírna', exportSub: 'rozvodna', wind: 'větrná elektrárna', solar: 'solární elektrárna', store: 'bateriové úložiště', airport: 'letiště', port: 'přístav', yard: 'loděnice', buoy: 'bójka', depot: 'depo', station: 'zastávka', tunnel: 'tunel', bridge: 'most', rail: 'koleje', street: 'ulice města', road: 'silnice', forest: 'les', pline: 'vedení', land: 'pozemek' };
export function razeInfo(tiles, one) {
  const n = {}, seen = new Set(), raze = { street: true, n: 0 }; let warn = '';
  for (const t of one ? [one] : tiles) {
    if (!one && !t.ok) continue; const i = inspectDemolish(t, one ? false : raze); if (!i.ok) continue; if (i.run) { const k = i.run[0].x + ',' + i.run[0].y; if (seen.has(k)) continue; seen.add(k); }
    let name = i.b === B.HELIPORT ? 'heliport' : RAZE_NAMES[i.kind] || 'stavba'; const s = i.b && stationAtTile(t.x, t.y);
    if (s) { name = s.more ? 'část zastávky ' + s.name : (k => k + ' ' + (s.name.toLowerCase().startsWith(k) ? s.name.slice(k.length).trim() : s.name))(s.rail ? 'nádraží' : name); const v = s.more ? 0 : state.trucks.filter(k => (k.orders || []).some(o => o.id === s.id)).length; if (v) warn = '⚠️ jezdí sem ' + (v === 1 ? '1 vozidlo' : v < 5 ? v + ' vozidla' : v + ' vozidel'); }
    n[name] = (n[name] || 0) + 1;
  }
  return { text: Object.entries(n).map(([k, v]) => k + (v > 1 ? ' ' + v + '×' : '')).join(', '), warn };
}

// ---- výmoly na silnici ----
// Vznikají podle provozu (upkeep.js).
export const allHoles = () => { const out = []; state.hole.forEach((r, y) => r.forEach((v, x) => { if (v) out.push({ x, y }); })); return out; };
// Oprava výmolu (klepnutí na výmol → Opravit).
export function repairHole(t) {
  if (!state.hole[t.y][t.x]) return 'Tady žádný výmol není.';
  if (state.money < COST.holeRepair) return 'Oprava stojí ' + COST.holeRepair + ' ' + czk() + ', nemáš dost peněz.';
  spend(COST.holeRepair, t.x, t.y, false, 'infra'); state.hole[t.y][t.x] = 0; state.redraw = true;
  return 'Výmol opraven (' + COST.holeRepair + ' ' + czk() + ').';
}

// Opraví všechny výmoly na mapě (na kolik stačí peníze).
export function repairAllHoles() {
  const l = allHoles(), n = Math.min(l.length, Math.floor(state.money / COST.holeRepair)); if (!l.length) return 'Na silnicích žádný výmol není.';
  if (n < 1) return 'Oprava stojí ' + COST.holeRepair + ' ' + czk() + ' za výmol, nemáš dost peněz.';
  l.slice(0, n).forEach(t => { state.hole[t.y][t.x] = 0; }); spend(n * COST.holeRepair, l[0].x, l[0].y, false, 'infra'); state.redraw = true;
  return 'Opraveno výmolů: <b>' + n + '</b> za ' + n * COST.holeRepair + ' ' + czk() + '.' + (n < l.length ? ' Na zbylé (' + (l.length - n) + ') chybí peníze.' : '');
}
// ---- informace o poli a o budově ----
export function describeTile(t) {
  const b = state.bld[t.y][t.x];
  const town = b === B.HOUSE ? townOfHouse(t.x, t.y) : null;
  let s = b === B.RSTOP ? 'Nádraží' : b === B.RDEPOT || b === B.SHED ? 'Železniční depo' : state.rail[t.y][t.x] ? (state.road[t.y][t.x] ? 'Železniční přejezd' : 'Kolej') : b === B.STOP ? 'Průjezdná zastávka na silnici' : town ? HOUSE_NAMES[houseType(t.x, t.y)] + ' (' + town.name + ')' : b === B.PLAZA ? 'Náměstí' : b === B.SIGHT ? sightTitle(t.x, t.y) || 'Památka' : b ? 'Budova' : state.road[t.y][t.x] === 2 ? 'Silnice města' : state.road[t.y][t.x] ? 'Silnice' : state.bridge[t.y][t.x] ? cityBridge(t.x, t.y) ? cityBridgeName(t.x, t.y) : ({ lift: 'Zvedací most (před lodí se otevře)', high: 'Vysoký most (lodě podjedou)' })[bridgeKind(t.x, t.y)] || 'Most' : TERRAIN_NAMES[state.map[t.y][t.x]];
  if (state.tunnel[t.y][t.x]) s = (state.tunnel[t.y][t.x] > 2 ? 'Železniční tunel' : 'Silniční tunel') + (state.road[t.y][t.x] || state.rail[t.y][t.x] ? ' (vjezd)' : ' (pod kopcem)');
  if (state.hole[t.y][t.x]) s += ' s <b>výmolem</b>';
  const sl = slopeAxis(t.x, t.y), hgt = Math.min(...[0, 1].flatMap(i => [0, 1].map(j => state.hgt[t.y + j][t.x + i])));
  if (laneAt(t.x, t.y)) { const q = laneAt(t.x, t.y).q; s = 'Zdymadlo · mezi výškami ' + q.L + ' a ' + (q.L + 1) + ' · údržba ' + lockUpkeep() + ' ' + czk() + ' měsíčně'; } else if (isCanal(t.x, t.y) && !state.bridge[t.y][t.x]) s = 'Kanál' + (hgt ? ' · hladina ve výšce ' + hgt : ''); else if (state.map[t.y][t.x] !== T.WATER) s += ' · výška ' + hgt + (sl ? ' · <i>svah</i>' : '');
  if (!b && state.map[t.y][t.x] === T.FOREST) s += ' – zbývá ' + state.stock[t.y][t.x] + ' dřeva (zbourání ' + DEMOLISH_COST.forest + ' ' + czk() + ')';
  if (ownLand(t.x, t.y)) s += ' · 🪧 tvůj pozemek';
  if (doomed(t.x, t.y)) s += ' · 🌊 ' + zoneNote(t.x, t.y);
  if (!b && railOwner(t.x, t.y) > 0) s += ' · 🏢 patří firmě ' + (rivalAt(t.x, t.y) || {}).name; else if (!b && roadOwner(t.x, t.y)) { const f = rivalAt(t.x, t.y); s += f ? ' · 🏢 patří firmě ' + f.name : roadOwner(t.x, t.y) === GONE ? ' · po zaniklé firmě' : ''; }
  if (deepAt(t.x, t.y)) s += ' · pod zemí vede tunel';
  s += tileNote(t.x, t.y);
  return '<b>' + s + '</b> – dlaždice ' + t.x + ', ' + t.y;
}

// Údaje pro panel budovy: { title, lines } nebo null, když budova už neexistuje.
const reachLine = st => { const c = townReach(st), t = townById(c.town); return [t && t.castle ? '<b>V dosahu:</b> hrad ' + t.name + ' · čeká ' + waitingText(st) : t ? '<b>V dosahu:</b> ' + c.pop + ' obyvatel (' + t.name + '), asi ' + paxPerMonth(c) + ' cestujících měsíčně · čeká ' + waitingText(st) : '<b class="neg">V dosahu nejsou domy</b>, cestující nepřijdou.']; };
export function buildingInfo(o) {
  const r = infoOf(o), k = r && industryOfCode(state.bld[o.y][o.x]), m = POWER_USE[k] && state.inds[k].find(q => q.x === o.x && q.y === o.y);
  const src = k && state.inds[k] && state.inds[k].find(q => q.x === o.x && q.y === o.y); if (src) { if (!INDUSTRY_TYPES[k].fixed) r.title = industryName(src) + (/ \(úroveň .*/.exec(r.title) || [''])[0]; r.lines.push(...serviceLine(src)); }   // hodnocení zastávky, která odtud odváží (stoprating.js)
  if (m) r.lines.push(...useLines(m));   // proud podniku
  return r;
}
function infoOf(o) {
  const b = state.bld[o.y][o.x], org = state.org[o.y][o.x];
  if (!b || !org || org.x !== o.x || org.y !== o.y) return null;
  const alien = rivalInfo(o); if (alien) return alien;
  if (b === B.LUMBER) {
    const m = state.inds.lumber.find(l => l.x === o.x && l.y === o.y), f = forestNear(m);
    return { title: 'Lesní těžba (úroveň ' + (m.lv || 1) + ')', lines: [
      '<b>Vyrábí:</b> dřevo, ' + levelOf(m).out * DAY_TICKS + ' ks za den' + (hasLoadStop(m, B.LUMBER) ? '' : '<br><b>Netěží se:</b> postav nákladní zastávku do ' + nearOf(m) + ' polí.'),
      '<b>Dosah lesa:</b> ' + levelOf(m).radius + ' polí, <b>zastávka</b> smí stát do ' + nearOf(m) + ' polí',
      '<b>Sklad dřeva:</b> ' + state.bw[o.y][o.x] + ' ks',
      '<b>Les v okolí:</b> ' + f.wood + ' ks dřeva na ' + f.tiles + ' polích' + (f.wood === 0 ? '<br><b>Les je vyčerpaný, těžba stojí.</b>' : ''),
    ] };
  }
  if (b === B.SAWMILL) {
    const p = state.inds.sawmill.find(s => s.x === o.x && s.y === o.y);
    return { title: 'Pila (úroveň ' + (p.lv || 1) + ')', lines: [
      '<b>Zpracovává:</b> dřevo na prkna, ' + levelOf(p).out * DAY_TICKS + ' ks za den',
      '<b>Zastávka</b> smí stát do ' + nearOf(p) + ' polí',
      '<b>Dřevo čeká:</b> ' + p.wood + ' ks',
      '<b>Sklad prken:</b> ' + p.planks + ' ks',
      '<b>Dodáno dřeva celkem:</b> ' + p.n + ' ks',
    ] };
  }
  if (b === B.COAL) {
    const m = state.inds.coal.find(l => l.x === o.x && l.y === o.y);
    return { title: 'Uhelný důl (úroveň ' + (m.lv || 1) + ')', lines: [
      '<b>Těží:</b> uhlí, ' + levelOf(m).out * DAY_TICKS + ' ks za den, <b>zastávka</b> smí stát do ' + nearOf(m) + ' polí' + (hasLoadStop(m, B.COAL) ? '' : '<br><b>Netěží se:</b> postav nákladní zastávku nebo nádraží u dolu.'),
      '<b>Zásoba v ložisku:</b> ' + m.reserve + ' ks' + (m.reserve === 0 ? '<br><b>Ložisko je vyčerpané, důl stojí.</b> Hloubením nové šachty ho oživíš.' : ''),
      '<b>Sklad uhlí:</b> ' + m.coal + ' ks',
      '<b>Vytěženo celkem:</b> ' + (m.mined || 0) + ' ks',
    ] };
  }
  if (b === B.QUARRY) {
    const m = state.inds.quarry.find(l => l.x === o.x && l.y === o.y);
    return { title: 'Lom (úroveň ' + (m.lv || 1) + ')', lines: [
      '<b>Těží:</b> kámen, ' + levelOf(m).out * DAY_TICKS + ' ks za den, <b>zastávka</b> smí stát do ' + nearOf(m) + ' polí' + (hasLoadStop(m, B.QUARRY) ? '' : '<br><b>Netěží se:</b> postav nákladní zastávku nebo nádraží u lomu.'),
      '<b>Sklad kamene:</b> ' + m.stone + ' ks' + (m.stone >= QUARRY_STOCK_MAX ? ' (plný, lom netěží)' : ''),
      '<b>Vytěženo celkem:</b> ' + (m.mined || 0) + ' ks',
    ] };
  }
  if (b === B.BRICK) {
    const p = state.inds.brick.find(l => l.x === o.x && l.y === o.y);
    return { title: 'Cihelna (úroveň ' + (p.lv || 1) + ')', lines: [
      '<b>Vypaluje:</b> kámen nebo písek na cihly, ' + levelOf(p).out * DAY_TICKS + ' ks za den, <b>zastávka</b> smí stát do ' + nearOf(p) + ' polí',
      '<b>Kámen čeká:</b> ' + p.stone + ' ks, <b>písek čeká:</b> ' + (p.sand || 0) + ' ks' + (p.stone > 0 && p.sand > 0 ? '<br>🟢 Má kámen i písek, pracuje o ' + Math.round(SAND.mix * 100) + ' % rychleji.' : '<br><small>Písek z pískovny je nepovinný: nahradí kámen 1 : 1, a když je tu obojí, cihelna zrychlí o ' + Math.round(SAND.mix * 100) + ' %.</small>'),
      '<b>Sklad cihel:</b> ' + p.bricks + ' ks',
      '<b>Dodáno kamene a písku celkem:</b> ' + p.n + ' ks',
    ] };
  }
  if (b === B.FARM) {
    const m = state.inds.farm.find(l => l.x === o.x && l.y === o.y);
    return { title: 'Farma (úroveň ' + (m.lv || 1) + ')', lines: [
      '<b>Pěstuje:</b> obilí, ' + levelOf(m).out * DAY_TICKS + ' ks za den, <b>zastávka</b> smí stát do ' + nearOf(m) + ' polí' + (hasLoadStop(m, B.FARM) ? '' : '<br><b>Nic neroste:</b> postav nákladní zastávku nebo nádraží u farmy.'),
      '<b>Sklad obilí:</b> ' + m.grain + ' ks' + (m.grain >= FARM_STOCK_MAX ? ' (plný, farma nepěstuje)' : ''),
      '<b>Sklizeno celkem:</b> ' + (m.mined || 0) + ' ks',
    ] };
  }
  if (b === B.MILL) {
    const p = state.inds.mill.find(l => l.x === o.x && l.y === o.y);
    return { title: 'Mlýn (úroveň ' + (p.lv || 1) + ')', lines: [
      '<b>Mele:</b> obilí na jídlo, ' + levelOf(p).out * DAY_TICKS + ' ks za den, <b>zastávka</b> smí stát do ' + nearOf(p) + ' polí',
      '<b>Obilí čeká:</b> ' + p.grain + ' ks',
      '<b>Sklad jídla:</b> ' + p.food + ' ks',
      '<b>Dodáno obilí celkem:</b> ' + p.n + ' ks',
    ] };
  }
  if (b === B.IRON) {
    const m = state.inds.iron.find(l => l.x === o.x && l.y === o.y);
    return { title: 'Železný důl (úroveň ' + (m.lv || 1) + ')', lines: [
      '<b>Těží:</b> rudu, ' + levelOf(m).out * DAY_TICKS + ' ks za den, <b>zastávka</b> smí stát do ' + nearOf(m) + ' polí' + (hasLoadStop(m, B.IRON) ? '' : '<br><b>Nic se netěží:</b> postav nákladní zastávku nebo nádraží u dolu.'),
      '<b>Sklad rudy:</b> ' + m.ore + ' ks' + (m.ore >= IRON_STOCK_MAX ? ' (plný, důl netěží)' : ''),
      '<b>Vytěženo celkem:</b> ' + (m.mined || 0) + ' ks',
    ] };
  }
  if (b === B.BORDER) return borderInfo(state.inds.border.find(l => l.x === o.x && l.y === o.y));
  if (b === B.NUCLEAR) return nuclearInfo(state.inds.nuclear.find(l => l.x === o.x && l.y === o.y));
  if (b === B.SMELTER) {
    const p = state.inds.smelter.find(l => l.x === o.x && l.y === o.y);
    return { title: 'Huť (úroveň ' + (p.lv || 1) + ')', lines: [
      '<b>Taví:</b> rudu s uhlím na ocel (1 + 1 → 1), ' + levelOf(p).out * DAY_TICKS + ' ks za den, <b>zastávka</b> smí stát do ' + nearOf(p) + ' polí',
      '<b>Ruda čeká:</b> ' + p.ore + ' ks, <b>uhlí čeká:</b> ' + p.coal + ' ks' + (p.ore <= 0 || p.coal <= 0 ? '<br><b>Netaví:</b> chybí ' + [p.ore <= 0 ? 'ruda' : '', p.coal <= 0 ? 'uhlí' : ''].filter(Boolean).join(' i ') + '.' : ''),
      '<b>Sklad oceli:</b> ' + p.steel + ' ks' + (p.steel >= STEEL_STOCK_MAX ? ' (plný)' : ''),
      '<b>Dodáno celkem:</b> ' + p.n + ' ks',
    ] };
  }
  if (b === B.FACTORY) {
    const p = state.inds.factory.find(l => l.x === o.x && l.y === o.y);
    return { title: 'Továrna (úroveň ' + (p.lv || 1) + ')', lines: [
      '<b>Vyrábí:</b> z oceli výrobky, ' + levelOf(p).out * DAY_TICKS + ' ks za den, <b>zastávka</b> smí stát do ' + nearOf(p) + ' polí',
      '<b>Ocel čeká:</b> ' + p.steel + ' ks',
      '<b>Sklad výrobků:</b> ' + p.goods + ' ks' + (p.goods >= GOODS_STOCK_MAX ? ' (plný)' : ''),
      '<b>Dodáno oceli celkem:</b> ' + p.n + ' ks',
    ] };
  }
  if (b === B.SANDPIT) return sandInfo(o, hasLoadStop);
  if (b === B.HOPYARD || b === B.BREWERY || b === B.VINEYARD) return breweryInfo(b, o, hasLoadStop);
  if (b === B.WELL) {
    const m = state.inds.well.find(l => l.x === o.x && l.y === o.y);
    return { title: 'Studna (úroveň ' + (m.lv || 1) + ')', lines: [
      '<b>Dává:</b> vodu, ' + levelOf(m).out * DAY_TICKS + ' ks za den, <b>zastávka</b> smí stát do ' + nearOf(m) + ' polí' + (hasLoadStop(m, B.WELL) ? '' : '<br><b>Nic neteče:</b> postav nákladní zastávku nebo nádraží u studny.'),
      '<b>Sklad vody:</b> ' + m.water + ' ks' + (m.water >= WELL_STOCK_MAX ? ' (plný)' : ''),
      '<b>Načerpáno celkem:</b> ' + (m.mined || 0) + ' ks',
    ] };
  }
  if (b === B.TOWER) {
    const w = state.inds.tower.find(l => l.x === o.x && l.y === o.y), t = w && state.towns.find(q => q.id === w.town);
    return { title: 'Vodojem' + (t ? ' – ' + t.name : ''), lines: [
      '<b>Sklad vody:</b> ' + w.water + ' / ' + TOWER_STOCK_MAX + ' ks' + (w.water <= 0 ? ' – prázdný' : ''),
      t ? '<b>Spotřeba města:</b> asi ' + (t.pop * WATER_PER_POP * DAY_TICKS).toFixed(1).replace('.', ',') + ' ks za den (' + t.pop + ' obyv.)' : '<b>Město zaniklo.</b>',
      '<b>Dodáno celkem:</b> ' + w.n + ' ks',
      'Vodu sem vozí auta nebo vlaky ze studny na zastávku nebo nádraží do ' + nearOf(w) + ' polí od vodojemu. Voda patří do skupiny Zásobování a zrychlí růst města.',
    ] };
  }
  if (b === B.POWER) {
    const p = state.inds.power.find(l => l.x === o.x && l.y === o.y);
    return { title: 'Elektrárna (úroveň ' + (p.lv || 1) + ')', lines: [
      '<b>Spaluje:</b> uhlí, až ' + levelOf(p).out * DAY_TICKS + ' ks za den, <b>zastávka</b> smí stát do ' + nearOf(p) + ' polí',
      '<b>Uhlí čeká:</b> ' + p.coal + ' ks',
      '<b>Dodáno uhlí celkem:</b> ' + p.n + ' ks',
      ...plantLines(p),
      '<b>Vyrobeno celkem:</b> ' + Math.round(p.mwh).toLocaleString('cs-CZ') + ' MWh',
    ] };
  }
  if (b === B.HQ) return hqInfo(o);
  if (b === B.SUBST) return { title: 'Měnírna', lines: subLines(o) };
  if (renewOf(b)) return { title: RENEW[renewOf(b)].name, lines: renewLines(o) };
  if (b === B.EXPORT) return { title: 'Hraniční rozvodna', lines: exportLines(o) };
  if (b === B.HOUSE) {
    const type = houseType(o.x, o.y), town = townOfHouse(o.x, o.y), lines = [];
    const year = houseYear(o.x, o.y), look = lookAt(o.x, o.y, type, year) || styleAt(type, year, o.x, o.y);
    lines.push('<b>Postaveno:</b> ' + year + ', ' + look.text); if (hurtNote(o.x, o.y)) lines.push('<b>Stav:</b> ' + hurtNote(o.x, o.y));
    if (type !== 5) lines.push('<b>Obyvatel:</b> ' + housePop(o.x, o.y, type));
    if (town) lines.push('<b>Město:</b> ' + town.name + ' (' + TOWN_SIZES[town.kind].name + ')', '<b>Obyvatel města:</b> ' + town.pop.toLocaleString('cs-CZ') + ' v ' + town.houses + ' budovách');
    if (town) lines.push(ratingLine(town), ...townWorks(town), ...townPower(town), ...growthLines(town));
    return { title: look.name || HOUSE_NAMES[type], lines };
  }
  if (b === B.SIGHT || b === B.PLAZA) return sightInfo(o.x, o.y);
  if (b === B.PORT) return portInfo(o); if (b === B.YARD) return yardInfo(o);
  if (isAirport(b)) {
    const mine = state.trucks.filter(k => k.home && k.home.x === o.x && k.home.y === o.y), inside = mine.filter(k => !k.out).length, st = state.stations.find(s => s.x === o.x && s.y === o.y);
    return { title: st ? st.name : 'Letiště', lines: ['<b>Letadel tohoto hangáru:</b> ' + mine.length + ' (v hangáru ' + inside + ', na lince ' + (mine.length - inside) + ')', ...(st ? [...reachLine(st), ...airportBooks(st), ...airportNote(st)] : []), st && st.big ? '<b>Zpevněná dráha:</b> smí sem všechna letadla.' : '<b>Travnatá dráha:</b> jen menší letadla. Velká (Il-18 a všechna proudová) potřebují velké letiště.'] };
  }
  if (b === B.HELIPORT) { const st = stationAt(o); return { title: st.name, lines: [...reachLine(st), ...airportBooks(st), ...heliportLines(st)] }; }
  if (b === B.DEPOT || b === B.RDEPOT) {
    const mine = state.trucks.filter(k => k.home && k.home.x === o.x && k.home.y === o.y), inside = mine.filter(k => !k.out).length;
    return { title: b === B.RDEPOT ? 'Železniční depo' : 'Depo', lines: ['<b>Vozidel tohoto depa:</b> ' + mine.length + ' (v depu ' + inside + ', na cestě ' + (mine.length - inside) + ')'] };
  }
  return stationLines(stationAt(o));
}
// Přístav: lodě, kam se dá doplout a pak totéž co u nádraží (co se v dosahu nakládá a vykládá, sklad).
function portInfo(o) {
  const st = portStation(o), mine = state.trucks.filter(k => k.home && k.home.x === o.x && k.home.y === o.y), near = portsReachable(st), link = portLinks(st);
  const r = stationLines(st), extra = link.flatMap(s => Object.entries(s.cs || {}).map(([c, l]) => [c, l.reduce((a, q) => a + q.n, 0)])).filter(q => q[1] > 0);
  r.lines.unshift('<b>Lodí tohoto přístavu:</b> ' + mine.length + ' (kotví ' + mine.filter(k => !k.out).length + ')', near.length ? '<b>Doplout jde do:</b> ' + near.map(s => s.name).join(', ') : '<b>Na téhle vodě není jiný přístav.</b> Postav druhý, ať je kam plout.');
  r.lines.push('<b>Údržba:</b> ' + portUpkeep() + ' ' + czk() + ' měsíčně');
  if (link.length) r.lines.push('<b>Překládka s auty a vlaky:</b> ' + link.map(s => s.name).join(', ') + (extra.length ? ' <small>(ve skladu ' + extra.map(([c, n]) => CARGO[c].name + ' ' + n).join(', ') + ')</small>' : ''));
  return r;
}
// Jízdy po městě (mhd.js): kdo čeká a kolik jich asi bývá; bez městské linky rada, jak ji založit.
const cityLines = st => !roadStop(st) || !(townReach(st).town > 0) ? [] : ['<b>Po městě:</b> ' + (st.city ? 'čeká ' + cityText(st) + ' <small>(asi ' + cityMonth(st) + ' lidí měsíčně)</small>' : hasCityLine(st, stationById, q => townReach(q).town) ? 'zatím nikdo <small>(linka tu jezdí, lidé se teprve začnou scházet)</small>' : '<small>nikdo – městská linka tu nejezdí. Dej autobusu do trasy dvě nebo víc zastávek v tomhle městě, aspoň ' + CITY.minDist + ' pole od sebe.</small>')];
function stationLines(st) {
  const using = state.trucks.filter(k => (k.orders || []).some(o => o.id === st.id)).length, sz = st.size || 2;
  const lines = ['<b>Druh:</b> ' + (st.kind === 'rail' ? 'společné (zboží, cestující, pošta)' : st.kind === 'pax' ? 'osobní' : 'nákladní') + ', ' + (st.port ? 'přístav' : st.rail ? 'nádraží (na koleji)' : sz === 1 ? state.bld[st.y][st.x] === B.STOP ? 'průjezdná (na silnici)' : 'u cesty' : 'velká 2×2')];
  if (!st.port && !st.rail && !st.air && !st.heli && sz === 1) lines.push('<b>Stání:</b> ' + stopTiles(st).length * PER_TILE + ' vozidla naráz'.replace('vozidla', stopTiles(st).length > 2 ? 'vozidel' : 'vozidla') + (stopTiles(st).length < PARTS ? ' <small>(víc jich přidáš další ' + (st.kind === 'pax' ? 'osobní' : 'nákladní') + ' zastávkou těsně vedle)</small>' : ''));
  if (!st.air && !st.heli) { const f = roomFactor(st), pax = st.kind === 'pax' || st.kind === 'rail', load = st.kind !== 'pax'; lines.push('<b>Vejde se:</b> ' + [pax ? PAX_WAIT_MAX * f + ' cestujících a ' + MAIL_WAIT_MAX * f + ' ks pošty' : '', load ? CS_MAX * f + ' ks od každého zboží (překládka)' : ''].filter(Boolean).join(', ') + (st.port ? '' : ' <small>(větší zastávka pojme víc)</small>')); }
  lines.push(...ratingLines(st, c => c === 'pax' ? 'cestující' : c === 'mail' ? 'pošta' : CARGO[c] ? CARGO[c].name : c));
  if (st.kind === 'pax') {
    const c = townReach(st), t = townById(c.town);
    if (st.rail) lines.push('<b>Délka:</b> ' + fields(st.len || 1) + ((st.len || 1) > 1 ? ' – vejde se parní lokomotiva a ' + wagonsFit(st.len, { kind: 'steam' }) + ' vagónů' : ''));
    if (!t) lines.push('<b>Město:</b> žádné – v dosahu 3 polí nejsou domy, cestující nepřijdou.');
    else if (t.castle) lines.push('<b>' + (t.castle.k === 'pec' ? 'Středisko' : 'Hrad') + ':</b> ' + t.name + ' <small>(turisté přijedou autobusem nebo vlakem z města a po 3 dnech se vracejí)</small>', ...castleRows(t.castle));
    else {
      lines.push('<b>Město:</b> ' + t.name, '<b>V dosahu:</b> ' + c.houses + ' domů, ' + c.pop + ' obyvatel (asi ' + paxPerMonth(c) + ' cestujících měsíčně)');
      if (state.towns.length < 2) lines.push('Na mapě není jiné město, kam by se jezdilo.');
    }
    lines.push('<b>Čeká:</b> ' + waitingText(st), '<b>Pošta čeká:</b> ' + waitingText(st, 'mail') + ' <small>(odveze ji poštovní auto nebo vagón)</small>', st.rail ? 'Odvezou je osobní vlaky (koupíš v železničním depu) – každý jen ty, kdo chtějí do města druhého nádraží jeho trasy.' : 'Odvezou je autobusy (koupíš v depu) – každý jen ty, kdo chtějí do města druhé zastávky jeho trasy.', ...cityLines(st), ...rivalStopLine(st));
    return { title: st.name, lines };
  }
  const box = boxOf(st), near = (type, code) => state.inds[type].filter(m => rectDist(box.x, box.y, box.w, m.x, m.y, SIZE[code], box.h) <= nearOf(m));
  if (st.rail) lines.push('<b>Délka:</b> ' + fields(st.len || 1) + ((st.len || 1) > 1 ? ' – vejde se parní lokomotiva a ' + wagonsFit(st.len, { kind: 'steam' }) + ' vagónů' : '') + ((st.tracks || 1) > 1 ? ' · <b>' + st.tracks + ' koleje vedle sebe</b> (vlak si vybere volnou)' : ''));
  const lum = near('lumber', B.LUMBER), mine = near('coal', B.COAL), saw = near('sawmill', B.SAWMILL), pow = near('power', B.POWER), qua = near('quarry', B.QUARRY), snd = near('sandpit', B.SANDPIT), bri = near('brick', B.BRICK), far = near('farm', B.FARM), mil = near('mill', B.MILL), wel = near('well', B.WELL), tow = near('tower', B.TOWER), irn = near('iron', B.IRON), sme = near('smelter', B.SMELTER), fac = near('factory', B.FACTORY), c = catchment(st.x, st.y, stW(st), stH(st)), t = townById(c.town);
  const dam = st.kind !== 'pax' && worksAt(box), brew = breweryStation(near), roles = [dam ? worksText(dam) : '', lum.length ? 'nakládka dřeva' : '', mine.length ? 'nakládka uhlí' : '', saw.length ? 'vykládka dřeva, nakládka prken' : '', st.kind !== 'pax' && !st.port && gasDepot(box) ? 'vykládka dřeva na dřevoplyn (tvoje depo)' : '', pow.length ? 'vykládka uhlí' : '', irn.length ? 'nakládka rudy' : '', sme.length ? 'vykládka rudy a uhlí, nakládka oceli' : '', fac.length ? 'vykládka oceli, nakládka výrobků' : '', qua.length ? 'nakládka kamene' : '', snd.length ? 'nakládka písku' : '', bri.length ? 'vykládka kamene a písku, nakládka cihel' : '', far.length ? 'nakládka obilí' : '', mil.length ? 'vykládka obilí, nakládka jídla' : '', wel.length ? 'nakládka vody' : '', tow.length ? 'vykládka vody do vodojemu' : '', ...brew.roles, t ? 'vykládka zboží pro město' : '', st.rail && near('border', B.BORDER).length ? 'nakládka ' + (oreAbroad() ? 'rudy a ' : '') + 'jaderného paliva (dovoz)' : '', st.rail && near('nuclear', B.NUCLEAR).length ? 'vykládka jaderného paliva' : ''].filter(Boolean);
  lines.push('<b>Role:</b> ' + (roles.join('; ') || (st.port ? 'jen překládka (v dosahu není podnik ani domy)' : '')), (st.port ? '<b>Lodí s tímto přístavem v trase:</b> ' : st.rail ? '<b>Vlaků s tímto nádražím v trase:</b> ' : '<b>Aut s touto zastávkou v trase:</b> ') + using);
  const cs = Object.entries(st.cs || {}).map(([c, l]) => [c, l.reduce((a, q) => a + q.n, 0)]).filter(([, n]) => n > 0);
  if (cs.length) lines.push('<b>📦 Sklad (překládka):</b> ' + cs.map(([c, n]) => (CARGO[c] ? CARGO[c].name : c) + ' ' + n).join(', ') + ' <small>(složila vozidla s vykládkou „Složit do skladu“, odveze je vozidlo s nakládkou „Ze skladu“)</small>');
  if (lum.length) lines.push('<b>Dřevo k nabrání:</b> ' + lum.reduce((a, m) => a + state.bw[m.y][m.x], 0) + ' ks');
  if (mine.length) lines.push('<b>Uhlí k nabrání:</b> ' + mine.reduce((a, m) => a + m.coal, 0) + ' ks (v ložisku zbývá ' + mine.reduce((a, m) => a + m.reserve, 0) + ')');
  if (saw.length) lines.push('<b>Pila poblíž:</b> dodáno ' + saw[0].n + ' ks, <b>prken k nabrání ' + saw[0].planks + ' ks</b>');
  if (pow.length) lines.push('<b>Elektrárna poblíž:</b> dodáno ' + pow[0].n + ' ks uhlí, čeká ' + pow[0].coal + ' ks');
  if (qua.length) lines.push('<b>Kámen k nabrání:</b> ' + qua.reduce((a, m) => a + m.stone, 0) + ' ks');
  if (snd.length) lines.push('<b>Písek k nabrání:</b> ' + snd.reduce((a, m) => a + m.sand, 0) + ' ks');
  if (bri.length) lines.push('<b>Cihelna poblíž:</b> dodáno ' + bri[0].n + ' ks kamene a písku, <b>cihel k nabrání ' + bri[0].bricks + ' ks</b>');
  if (wel.length) lines.push('<b>Voda k nabrání:</b> ' + wel.reduce((a, m) => a + m.water, 0) + ' ks');
  if (tow.length) lines.push('<b>Vodojem poblíž:</b> ' + tow[0].water + ' / ' + TOWER_STOCK_MAX + ' ks vody');
  if (irn.length) lines.push('<b>Ruda k nabrání:</b> ' + irn.reduce((a, m) => a + m.ore, 0) + ' ks');
  if (sme.length) lines.push('<b>Huť poblíž:</b> čeká ' + sme[0].ore + ' ks rudy a ' + sme[0].coal + ' ks uhlí, <b>oceli k nabrání ' + sme[0].steel + ' ks</b>');
  if (fac.length) lines.push('<b>Továrna poblíž:</b> čeká ' + fac[0].steel + ' ks oceli, <b>výrobků k nabrání ' + fac[0].goods + ' ks</b>');
  if (st.rail) lines.push(...importStationLines(near)); lines.push(...brew.lines);
  if (far.length) lines.push('<b>Obilí k nabrání:</b> ' + far.reduce((a, m) => a + m.grain, 0) + ' ks');
  if (mil.length) lines.push('<b>Mlýn poblíž:</b> dodáno ' + mil[0].n + ' ks obilí, <b>jídla k nabrání ' + mil[0].food + ' ks</b>');
  if (t) lines.push('<b>Město:</b> ' + t.name + ' (růst zrychlí jídlo, pivo, víno nebo výrobky, základ ' + RATE.food + ' / ' + RATE.beer + ' / ' + RATE.wine + ' / ' + RATE.goods + ' ' + czk() + ' za kus, a prkna nebo cihly, ' + RATE.plank + ' / ' + RATE.brick + ' ' + czk() + '; za delší trasu víc)');
  if ((st.rail || st.port) && t) lines.push('<b>Cestující čekají:</b> ' + waitingText(st), '<b>Pošta čeká:</b> ' + waitingText(st, 'mail'), ...rivalStopLine(st));
  if (st.rail && !roles.length) lines.push('V dosahu není podnik ani domy – nic se tu nenakládá.');
  return { title: st.name, lines };
}

// ---- stavba a bourání v rovné čáře (silnice, most, buldozer) ----
// Pole mezi a a b po ose, po které se prst posunul víc. Pole mimo mapu se vynechají.
// canDiag (nástroj Koleje): táhne-li se prst šikmo (úhel zhruba 27°–63°), čára jde pod 45° a seznam má příznak diag.
export function lineTiles(a, b, canDiag) {
  const dx = b.x - a.x, dy = b.y - a.y, out = [];
  if (canDiag && Math.min(Math.abs(dx), Math.abs(dy)) * 2 > Math.max(Math.abs(dx), Math.abs(dy))) {
    const n = Math.round((Math.abs(dx) + Math.abs(dy)) / 2), sx = Math.sign(dx), sy = Math.sign(dy);
    for (let i = 0; i <= n; i++) { const t = { x: a.x + i * sx, y: a.y + i * sy }; if (inMap(t.x, t.y)) out.push(t); }
    out.diag = true; return out;
  }
  const alongX = Math.abs(dx) >= Math.abs(dy), n = Math.abs(alongX ? dx : dy), s = Math.sign(alongX ? dx : dy) || 1;
  for (let i = 0; i <= n; i++) { const t = alongX ? { x: a.x + i * s, y: a.y } : { x: a.x, y: a.y + i * s }; if (inMap(t.x, t.y)) out.push(t); }
  return out;
}
// Pole obdélníku mezi rohy a a b (buldozer se táhne jako obdélník, ostatní nástroje jako čára).
export function rectTiles(a, b) {
  const out = [], x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), y0 = Math.min(a.y, b.y), y1 = Math.max(a.y, b.y);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (inMap(x, y)) out.push({ x, y });
  out.from = a; return out;   // from = kde tah začal
}
// Výsadba stromů (nástroj Vysadit stromy v Krajině): jen volná tráva bez budovy, cesty a mostu; stromky dospějí za REGROW_DAYS dní (stejně jako sázení u lesní těžby).
const plantOk = t => inMap(t.x, t.y) && !doomed(t.x, t.y) && state.map[t.y][t.x] === T.GRASS && !state.bld[t.y][t.x] && !state.road[t.y][t.x] && !state.rail[t.y][t.x] && !state.bridge[t.y][t.x] && !state.tunnel[t.y][t.x] && !state.regrow.some(r => r.x === t.x && r.y === t.y);
function commitPlant(tiles) {
  let n = 0, money = state.money;
  tiles.forEach(t => { if (plantOk(t) && money >= COST.plant) { money -= COST.plant; state.regrow.push({ x: t.x, y: t.y, t: REGROW_DAYS }); n++; } });
  if (!n) return 'Tady se stromy sázet nedají (jen na volnou trávu) nebo chybí peníze.';
  const last = tiles[tiles.length - 1]; spend(n * COST.plant, last.x, last.y);
  return 'Vysazeno <b>' + n + '</b> stromků za ' + n * COST.plant + ' ' + czk() + ', dospějí za ' + Math.round(REGROW_DAYS / DAY_TICKS) + ' dní.';
}
// Zasypání vody (nástroj Zasypat vodu v Krajině): z vody je rovná tráva ve výšce 0, na které jde stavět. Pod mostem to nejde.
const fillOk = t => inMap(t.x, t.y) && !(laneAt(t.x, t.y) && !isLock(t.x, t.y)) && state.map[t.y][t.x] === T.WATER && !state.bridge[t.y][t.x] && !state.bld[t.y][t.x] && !dockOf(t.x, t.y) && !state.trucks.some(k => k.ship && k.out && Math.abs(k.x - t.x) < 1.5 && Math.abs(k.y - t.y) < 1.5);
const dryOut = l => l.forEach(t => { state.map[t.y][t.x] = T.GRASS; state.stock[t.y][t.x] = 0; });
// Sídlo smí stát kdekoli, i na vodě: pole vody pod ním se samy zasypou (vznikne ostrov) a zaplatí v ceně.
function hqWet(x, y, s) { const l = []; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (fillOk({ x: x + i, y: y + j })) l.push({ x: x + i, y: y + j }); return l; }
function hqRoom(x, y, s, wet) { wet.forEach(t => { state.map[t.y][t.x] = T.GRASS; }); const ok = freeArea(x, y, s); wet.forEach(t => { state.map[t.y][t.x] = T.WATER; }); return ok; }
function commitFill(tiles) {
  const wet = tiles.filter(fillOk), n = Math.min(wet.length, Math.floor(state.money / COST.fill));
  if (!wet.length && tiles.some(t => laneAt(t.x, t.y) && !isLock(t.x, t.y))) return 'Vedle komory zdymadla vodu zasypat nejde. Napřed zasyp <b>prostřední pole</b>, tím se zdymadlo zruší.';
  if (!wet.length && tiles.some(t => isWater(t.x, t.y) && !state.bridge[t.y][t.x])) return 'Zasypat nejde pole, kde kotví nebo pluje loď.';
  if (!wet.length) return tiles.some(t => inMap(t.x, t.y) && state.bridge[t.y][t.x]) ? 'Voda pod mostem se zasypat nedá, nejdřív zbourej most.' : 'Tady není co zasypat, táhni přes vodu.';
  if (!n) return 'Nemáš dost peněz (zasypání jednoho pole stojí ' + COST.fill + ' ' + czk() + ').';
  dryOut(wet.slice(0, n));
  const last = wet[n - 1]; spend(n * COST.fill, last.x, last.y); waterChanged(); state.trucks.forEach(k => { if (k.ship && k.out) k.path = []; }); touchPower(); state.redraw = true;
  return 'Zasypáno: <b>' + n + '</b> ' + (n === 1 ? 'pole' : n < 5 ? 'pole' : 'polí') + ' vody za ' + n * COST.fill + ' ' + czk() + '.' + (n < wet.length ? ' Na zbytek chybí peníze.' : '');
}
// ---- rozšíření vody: vykopaná pole se zalijí ze sousední hladiny, takže musí ležet na rovině stejně vysoko a navazovat na vodu ----
// Silnice a koleje, které voda zničí (ulice měst ne, ty se nezalijí).
export const drowns = t => !deepAt(t.x, t.y) && (state.road[t.y][t.x] === 1 || !!state.rail[t.y][t.x]) && !state.bld[t.y][t.x] && !state.bridge[t.y][t.x] && !state.tunnel[t.y][t.x];
const digWhy = t => noFlood(t) || (isFlat(t.x, t.y) ? null : 'svah');   // proč pole vykopat nejde (null = jde)
export const noFlood = t => {   // proč se pole nesmí zalít, ať je jakkoli vysoko
  const { x, y } = t; if (!inMap(x, y)) return 'mimo mapu'; if (isWater(x, y)) return 'voda už tu je'; if (doomed(x, y)) return zoneNote(x, y); if (besideLock(x, y)) return 'hned vedle je zdymadlo';
  if ((!landOk(x, y) && !drowns(t)) || state.bld[y][x] || state.road[y][x] === 2 || state.bridge[y][x] || tubeAt(x, y) || lineBlocks(x, y, 1, 1) || firmSquareAt(x, y)) return 'něco tu stojí';
  if (state.trucks.some(k => k.out && !k.air && !k.heli && Math.abs(k.x - x) < 0.8 && Math.abs(k.y - y) < 0.8)) return 'stojí tu vozidlo';
  return null;
};
// Kopání do břehu řeky, který leží výš než voda: pole se stáhnou na hladinu a zalijí (terraform.js). null = obyčejné kopání v rovině stačí.
const shore = l => { for (const t of l) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (isWater(t.x + a, t.y + b) && !state.stock[t.y + b][t.x + a]) return state.hgt[t.y + b][t.x + a]; return 0; };   // hladina řeky, u které pole l leží
function digBank(tiles, flat) {
  const dry = tiles.filter(t => inMap(t.x, t.y) && !isWater(t.x, t.y)); if (!dry.length || flat.length === dry.length || dry.some(t => Math.max(...tileCorners(t.x, t.y)) > 2 + shore(dry))) return null;
  const p = planDig(tiles); return p && p.wet && p.wet.length ? p : null;
}
const sameLevel = (x, y, a, b) => isWater(a, b) && isFlat(a, b) && state.hgt[b][a] === state.hgt[y][x];
// Které z polí tiles se dají vykopat, v pořadí od vody dál.
function digPlan(tiles) {
  const left = new Map(tiles.filter(t => !digWhy(t)).map(t => [t.x + ',' + t.y, t])), out = [], add = t => { const k = t.x + ',' + t.y; if (left.has(k)) { left.delete(k); out.push(t); } }, D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const t of [...left.values()]) if (D4.some(([dx, dy]) => sameLevel(t.x, t.y, t.x + dx, t.y + dy))) add(t);
  for (let i = 0; i < out.length; i++) for (const [dx, dy] of D4) { const n = left.get((out[i].x + dx) + ',' + (out[i].y + dy)); if (n && state.hgt[n.y][n.x] === state.hgt[out[i].y][out[i].x]) add(n); }
  return out;
}
export const digCost = t => COST.dig + woodCost(t.x, t.y);
// Z polí list je voda.
export function floodTiles(list) {
  const set = new Set(list.map(t => t.x + ',' + t.y)); list.forEach(t => { for (let i = 0; i < 3 && drowns(t); i++) raze(t, { kind: state.rail[t.y][t.x] ? 'rail' : 'road', cost: 0, b: 0, o: null }); }); list.forEach(({ x, y }) => { state.map[y][x] = T.WATER; state.stock[y][x] = 0; state.fnd[y][x] = 0; state.hole[y][x] = 0; });
  state.regrow = state.regrow.filter(r => !set.has(r.x + ',' + r.y)); waterChanged(); touchPower(); state.redraw = true;
}
function commitDig(tiles) {
  const list = digPlan(tiles), bank = digBank(tiles, list); if (bank) return commitDug(bank, tiles[tiles.length - 1]); if (!list.length) {
    const why = tiles.map(digWhy), slope = why.includes('svah') || why.includes(null);
    return slope ? 'Vodu tu nejde rozšířit: pole musí <b>navazovat na vodu</b> a ležet na rovině <b>ve výšce hladiny</b>. Svah napřed sniž nebo srovnej.' : 'Tady vodu rozšířit nejde: ' + (why.find(w => w !== 'voda už tu je') || why[0]) + '.';
  }
  let cost = 0, n = 0; for (const t of list) { const c = digCost(t); if (cost + c > state.money) break; cost += c; n++; }
  if (!n) return 'Nemáš dost peněz (vykopání jednoho pole stojí ' + COST.dig + ' ' + czk() + ').';
  const done = list.slice(0, n), last = done[n - 1], lost = done.filter(drowns).length; floodTiles(done); spend(cost, last.x, last.y);
  return 'Vykopáno a zalito vodou: <b>' + n + '</b> ' + (n < 5 ? 'pole' : 'polí') + ' za ' + cost + ' ' + czk() + '.' + (lost ? ' Voda zničila cestu nebo koleje na <b>' + fields(lost).replace(' pole', ' poli').replace(' polí', ' polích') + '</b>.' : '') + (n < list.length ? ' Na zbytek chybí peníze.' : '');
}
// ---- kanál: rovný tah po rovině v jakékoli výšce, na řeku navazovat nemusí ----
// Proč tu kanál nejde vykopat (null = jde, '' = voda už tu je a kanál na ni naváže).
function canalWhy(t) {
  const { x, y } = t; if (isWater(x, y)) return ''; const w = noFlood(t); if (w) return w; if (state.road[y][x]) return 'vede tudy silnice'; if (state.rail[y][x]) return 'vedou tudy koleje';
  if (!isFlat(x, y)) return 'svah'; return !x || !y || x === N - 1 || y === NY - 1 ? 'okraj mapy' : null;
}
export const canalCost = t => COST.canal + woodCost(t.x, t.y);
// Proč na i-tém poli rovného tahu l nejde postavit zdymadlo (null = jde): rovný svah o jednu výšku ve směru tahu a na každé straně rovné pole kanálu, kolem kterého není jiná voda.
function lockWhy(l, i) {
  const t = l[i], a = l[i - 1], b = l[i + 1], r = rise(t.x, t.y), w = noFlood(t); if (w) return w; if (state.road[t.y][t.x]) return 'vede tudy silnice'; if (state.rail[t.y][t.x]) return 'vedou tudy koleje';
  if (!r || !a || !b || (r.dx !== 0) !== (a.y === b.y)) return 'svah'; const [sx, sy] = r.dx ? [0, 1] : [1, 0];
  if ([a, b].some(q => !isFlat(q.x, q.y))) return 'dva svahy hned za sebou';
  for (const q of [a, b]) { const c = canalWhy(q); if (c) return c; if (laneAt(q.x, q.y)) return 'moc blízko jiného zdymadla'; if (dockOf(q.x, q.y)) return 'moc blízko přístavu'; if (isWater(q.x + sx, q.y + sy) || isWater(q.x - sx, q.y - sy)) return 'voda hned u svahu'; }
  for (let k = -3; k <= 3; k++) { const x = t.x + r.dx * k, y = t.y + r.dy * k; if (inMap(x, y) && state.bridge[y][x]) return 'moc blízko mostu'; } return null;
}
const LOCK_TIP = { 'svah': 'Zdymadlo potřebuje <b>rovný svah o jednu výšku</b> a před ním i za ním rovné pole v tahu.', 'dva svahy hned za sebou': 'Mezi dvěma zdymadly musí být aspoň <b>2 rovná pole</b>. Uprav svah na stupně nástrojem Srovnat.', 'voda hned u svahu': 'Mezi řekou (nebo zatáčkou kanálu) a svahem musí být <b>aspoň 1 rovné pole</b> kanálu, vedle kterého není jiná voda.', 'moc blízko jiného zdymadla': 'Mezi dvěma zdymadly musí být aspoň <b>2 rovná pole</b>.', 'moc blízko přístavu': 'Vedle zdymadla nesmí být přístav, posuň ho aspoň o pole dál.', 'moc blízko mostu': 'Mezi zdymadlem a mostem musí být aspoň <b>3 pole</b>.' };
// Celý tah: ke každému poli { t, why: null = vykope se, '' = voda už tu je, text = nejde, lock: komora zdymadla }.
function canalPlan(tiles) {
  const out = tiles.map((t, i) => { const why = canalWhy(t); if (why !== 'svah') return { t, why, lock: false }; const w = lockWhy(tiles, i); return { t, why: w, lock: w === null }; });
  let last = -9; out.forEach((q, i) => { if (!q.lock) return; if (i - last < 3) { q.lock = false; q.why = 'dva svahy hned za sebou'; } else last = i; }); return out;
}
function commitCanal(tiles) {
  const p = canalPlan(tiles), bad = p.filter(q => q.why).map(q => q.why), list = p.filter(q => q.why === null), locks = list.filter(q => q.lock), hill = bad.find(w => LOCK_TIP[w]);
  const tip = hill ? ' ' + LOCK_TIP[hill] : /silnice|koleje/.test(bad.join()) ? ' Silnici nebo koleje v cestě zbourej, vykopej kanál a pak je táhni přes něj: hra nabídne <b>most</b>.' : bad.length ? ' Důvod: ' + bad[0] + '.' : '';
  if (!list.length) return bad.length ? 'Kanál tu vykopat nejde.' + tip : 'Tady už voda je.';
  const total = list.reduce((s, q) => s + (q.lock ? COST.lock + woodCost(q.t.x, q.t.y) : canalCost(q.t)), 0);
  if (locks.length && total > state.money) return 'Nemáš dost peněz (kanál se zdymadlem tu stojí ' + total + ' ' + czk() + ').';   // se zdymadlem vše, nebo nic
  let cost = 0, n = 0; for (const q of list) { const c = q.lock ? COST.lock + woodCost(q.t.x, q.t.y) : canalCost(q.t); if (cost + c > state.money) break; cost += c; n++; }
  if (!n) return 'Nemáš dost peněz (jedno pole kanálu stojí ' + COST.canal + ' ' + czk() + ').';
  const done = list.slice(0, n), last = done[n - 1].t; floodTiles(done.map(q => q.t)); done.forEach(({ t, lock }) => { state.stock[t.y][t.x] = lock ? 2 : 1; }); waterChanged(); if (locks.length) state.trucks.forEach(k => { if (k.ship && k.out) k.path = []; }); spend(cost, last.x, last.y);
  return 'Kanál: <b>' + fields(n - locks.length) + '</b>' + (locks.length ? ' a <b>' + (locks.length > 1 ? locks.length + '× ' : '') + 'zdymadlo</b>' : '') + ' za ' + cost + ' ' + czk() + '.' + (n < list.length ? ' Na zbytek chybí peníze.' : '') + (bad.length ? ' Vynecháno: ' + fields(bad.length) + '.' + tip : '');
}
// ---- vodojem (1×1, staví hráč ve městě; voda se do něj vozí ze studen, město z něj odebírá) ----
// Vodojem smí stát na rovné trávě bez cesty a budovy, u města (do jeho poloměru + 2 pole); každé město má nejvýš jeden.
function towerSpot(t) {
  if (!inMap(t.x, t.y)) return { ok: false, msg: 'Mimo mapu.' };
  const x = t.x, y = t.y;
  if (!landOk(x, y) || state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.bridge[y][x] || state.tunnel[y][x] || !isFlat(x, y)) return { ok: false, msg: 'Vodojem se staví na <b>rovnou volnou trávu</b> (bez silnice, kolejí a budovy).' };
  const town = state.towns.filter(q => Math.hypot(x - q.x, y - q.y) <= q.r + 2).sort((a, b) => Math.hypot(x - a.x, y - a.y) - Math.hypot(x - b.x, y - b.y))[0];
  if (!town) return { ok: false, msg: 'Vodojem musí stát <b>ve městě</b> (do poloměru města + 2 pole).' };
  if (state.inds.tower.some(w => w.town === town.id)) return { ok: false, msg: town.name + ' už vodojem má.' };
  if (lineBlocks(x, y, 1)) return { ok: false, msg: lineBlocks(x, y, 1) };
  const cut = woodCost(x, y); if (state.money < COST.tower + cut) return { ok: false, msg: 'Na vodojem chybí peníze (' + (COST.tower + cut) + ' ' + czk() + ').' };
  return { ok: true, town, cut };
}
function buildTower(t) {
  const s = towerSpot(t); if (!s.ok) return s.msg;
  clearWood(t.x, t.y); setBuilding(t.x, t.y, B.TOWER); state.hole[t.y][t.x] = 0;
  state.inds.tower.push({ x: t.x, y: t.y, lv: 1, year: yearOf(state.day, state.startYear), n: 0, water: 0, frac: 0, town: s.town.id });
  spend(COST.tower + s.cut, t.x, t.y);
  return '<b>Vodojem</b> postaven (' + s.town.name + ') za ' + COST.tower + ' ' + czk() + woodNote(s.cut) + '. Postav u něj nákladní zastávku (nebo nádraží) a voz sem vodu ze studny.';
}
// ---- šikmé koleje (45°): vnitřní pole čáry dostane rail 2 (jen šikmá), krajní pole rail 1 (navazuje na rovné koleje), spoje jsou v masce state.dg ----
function clearDiag(x, y) {
  const m = state.dg[y][x]; if (!m) return;
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([dx, dy], i) => { if (m & (1 << i) && inMap(x + dx, y + dy)) state.dg[y + dy][x + dx] &= ~(1 << ((i + 2) % 4)); });
  state.dg[y][x] = 0;
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach(([dx, dy]) => { const a = x + dx, b = y + dy; if (inMap(a, b) && state.rail[b][a] === 2 && !state.dg[b][a]) state.rail[b][a] = state.fnd[b][a] = 0; });   // sousedovi bez spojů zbyla jen prázdná kolej
}
// Pole pro šikmou kolej: tráva/les bez budovy, silnice, mostu a tunelu; už postavená kolej (i rovná) se použije. Výšky řeší railslope.js.
const diagOk = (x, y) => inMap(x, y) && !landShut(x, y) && (state.map[y][x] === T.GRASS || state.map[y][x] === T.FOREST) && !state.bld[y][x] && (!state.road[y][x] || (state.map[y][x] === T.GRASS && isFlat(x, y) && !isRamp(x, y) && !isWallRamp(x, y))) && !state.bridge[y][x] && !state.tunnel[y][x];   // přes silnici šikmo jen v rovině (přejezd)
// Výškový průběh tahu (šikmého, do oblouku, nebo rovného, který navazuje na šikmou kolej či násep).
// Šikmá kolej přes silnici v tahu: musí pokračovat rovně za obě strany (na silnici nekončí ani nezatáčí) a sousední pole nejsou silnice.
const diagCrosses = (tiles, t) => { const i = tiles.indexOf(t), p = tiles[i - 1], n = tiles[i + 1]; return !!p && !!n && p.x !== t.x && p.y !== t.y && n.x - t.x === t.x - p.x && n.y - t.y === t.y - p.y && [p, n].every(q => inMap(q.x, q.y) && !state.road[q.y][q.x]); };
const profileOf = (tiles, ends) => railProfile(tiles, (t, axis, diag) => {
  if (ends && (t === tiles[0] || t === tiles[tiles.length - 1])) return 'old';   // konce, které už budou stát (nádraží, most)
  if (inMap(t.x, t.y) && isRailPassable(t.x, t.y) && railForeign(t.x, t.y)) return null;   // kolej jiné firmy
  if (axis && inMap(t.x, t.y) && state.rail[t.y][t.x] === 2) return 'old';   // odbočka ze šikmé koleje rovně: z pole jen se šikmou kolejí se stane výhybka (layProfile)
  if (diag) return !diagOk(t.x, t.y) || (!state.rail[t.y][t.x] && state.road[t.y][t.x] && !diagCrosses(tiles, t)) ? null : state.rail[t.y][t.x] ? 'old' : 'new';
  if (inMap(t.x, t.y) && (state.rail[t.y][t.x] === 1 || railThere(t.x, t.y, axis))) return 'old'; return !railOk(t.x, t.y, axis) ? null : state.road[t.y][t.x] ? 'cross' : 'new';
});
export const STEEP = 'Kolej by tu byla <b>moc prudká</b>: na pole smí stoupat nejvýš o 1 výšku, násep smí být nejvýš o ' + FILL_MAX + ' výšky nad zemí a na hotovou kolej musí navázat ve stejné výšce. Výhybka jde jen v rovině. Zkus delší tah, jiné místo, nebo srovnej terén (Krajina).';
export const LONG = 'Moc dlouhé stoupání: kolej smí v kuse stoupat nejvýš o <b>' + CLIMB_MAX + ' výšky</b> (dvě pole ve svahu), pak musí přijít aspoň jedno <b>rovné pole</b>. Začni tah dřív před svahem, veď trať oklikou, nebo postav <b>tunel</b>.';
// Konkrétní důvod, proč výškově navázat nejde, a co s tím.
const steepMsg = pr => { const r = pr.reason; return pr.long ? LONG : !r ? STEEP
  : r.kind === 'switch' ? 'Výhybka tu nejde: hotová kolej na tom místě <b>leží ve svahu</b>. Napoj se na ni až na <b>rovném poli</b>, nebo na její konec ve směru, kterým vede.'
  : r.kind === 'height' ? 'Koleje se nespojí: leží <b>různě vysoko</b> (rozdíl ' + num(r.by) + '). Nech mezi nimi aspoň ' + fields(Math.ceil(r.by) + 1) + ' na stoupání, nebo jednu zbourej a táhni znovu až na druhou.'
  : 'K hotové koleji je tu <b>málo místa na vyrovnání výšky</b>. Začni tah o pár polí dřív, napoj se dál na trati, nebo srovnej terén (Krajina).'; };
// Náhled tahu s výškami: cena včetně náspu a u každého pole tvar jízdní plochy (s), aby šel násep ukázat předem.
function planProfile(pr) {
  let money = state.money, cost = 0, ok = 0, poor = false, fill = 0; const lone = i => !pr.link[i] && !(i && pr.link[i - 1]) && isDiagTile(pr, i);
  const tiles = pr.tiles.map((t, i) => {
    let good = t.ok && !lone(i) && !(pr.steep && i > pr.stop); const c = !good || t.old ? 0 : COST.rail + t.cost + (state.map[t.y][t.x] === T.FOREST ? DEMOLISH_COST.forest : 0);
    if (c && (poor || c > money)) { good = false; poor = true; } if (good) { money -= c; cost += c; ok++; fill += t.old ? 0 : t.cost; } return { x: t.x, y: t.y, ok: good, c, s: good && !t.old ? t.s : undefined };
  });
  const steep = pr.steep && !poor, hill = [fill ? 'násep ' + fields(pr.fill) + ' (' + fill + ' ' + czk() + ')' : '', pr.up ? 'stoupá o ' + num(pr.up) : '', pr.down ? 'klesá o ' + num(pr.down) : ''].filter(Boolean).join(', ');
  return { mode: 'rail', tiles, cost, ok, poor, fill, up: pr.up, down: pr.down, hill, steep, why: !steep ? '' : pr.long ? 'moc dlouhé stoupání' : pr.reason ? WHY[pr.reason.kind] : 'moc prudké', msg: steep ? steepMsg(pr) : '' };
}
const WHY = { switch: 'výhybka ve svahu nejde', height: 'koleje jsou různě vysoko', near: 'málo místa na vyrovnání výšky' };
const num = v => String(v).replace('.', ','), isDiagTile = (pr, i) => [pr.tiles[i - 1], pr.tiles[i + 1]].every(q => !q || (q.x !== pr.tiles[i].x && q.y !== pr.tiles[i].y));
// Postaví trať podle průběhu: koleje, náspy a spoje. Vrací { last (poslední nové pole, null = nic), cut (vykácená pole), built, plan }.
function layProfile(pr, to = Infinity) {   // to = poslední pole, které se teď má položit (soupeř staví po kouscích)
  const plan = planProfile(pr), made = plan.tiles.map((t, i) => t.ok && i <= to), turned = []; let last = null, cut = 0;
  const linked = i => !!pr.link[i] && made[i] && made[i + 1];
  plan.tiles.forEach((t, i) => {
    const q = pr.tiles[i], dl = q.din && isDiag(q.din) && linked(i - 1), dr = q.dout && isDiag(q.dout) && linked(i); if (made[i] && isDiagTile(pr, i) && !dl && !dr) made[i] = false;   // šikmé pole, ke kterému nic nevede (došly peníze)
    if (!made[i]) return;
    if (q.old && state.rail[t.y][t.x] === 2 && [q.din && linked(i - 1) && q.din, q.dout && linked(i) && q.dout].some(d => d && !isDiag(d))) { state.rail[t.y][t.x] = 1; turned.push({ x: t.x, y: t.y }); last = last || t; }   // ze šikmé koleje odbočuje rovná: výhybka
    if (!q.old) {
      if (state.map[t.y][t.x] === T.FOREST) { state.map[t.y][t.x] = T.GRASS; state.stock[t.y][t.x] = 0; cut++; }
      state.rail[t.y][t.x] = dl && dr ? 2 : 1; state.hole[t.y][t.x] = 0; levelCross(false, t.x, t.y); state.fnd[t.y][t.x] = q.f; claimRail(t.x, t.y); spend(t.c, t.x, t.y, true); last = t;   // konec čáry zůstane rovná kolej a navazuje na sousedy
    }
    if (dl) { const p = plan.tiles[i - 1], b = dgBit(t.x - p.x, t.y - p.y); state.dg[p.y][p.x] |= 1 << b; state.dg[t.y][t.x] |= 1 << ((b + 2) % 4); if (q.old) last = last || t; }
  });
  return { last, cut, built: made.filter(Boolean).length, plan, turned };
}
// ---- oblouk: tah „do rohu“ položí rovně – šikmo – rovně (kreslí se jako jeden plynulý oblouk, viz curves.js) ----
export const CURVE_MIN = 3, CURVE_DIAG = 5;   // nejkratší rameno tahu a nejdelší šikmá část (v polích)
// Kudy vedl prst: přímo, nebo za roh? trace = pole, přes která tah šel. Vrací roh { x, y }, nebo null (přímý tah jako dřív).
// min = nejkratší rameno v polích (na oddálené mapě víc polí, aby oblouk nevznikl pouhým ujetím prstu, viz controls.js).
export function dragCorner(a, b, trace, min = CURVE_MIN) {
  if (!trace || Math.min(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) < min) return null;
  const dist = (p, q, r) => { const dx = r.x - q.x, dy = r.y - q.y, s = Math.max(0, Math.min(1, ((p.x - q.x) * dx + (p.y - q.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(p.x - q.x - dx * s, p.y - q.y - dy * s); };
  const mean = f => trace.reduce((n, p) => n + f(p), 0) / trace.length, straight = mean(p => dist(p, a, b));
  const best = [{ x: b.x, y: a.y }, { x: a.x, y: b.y }].map(c => ({ c, d: mean(p => Math.min(dist(p, a, c), dist(p, c, b))) })).sort((p, q) => p.d - q.d)[0];
  return best.d < straight * 0.7 ? best.c : null;
}
// Stopa tahu: přidá pole až k t (i když prst některá přeskočil); vrátí-li se prst na už projeté pole, zbytek stopy se zapomene.
export function addTrace(trace, t) {
  let p = trace[trace.length - 1]; const n = Math.max(Math.abs(t.x - p.x), Math.abs(t.y - p.y)), a = p;
  for (let i = 1; i <= n; i++) {
    p = { x: Math.round(a.x + (t.x - a.x) * i / n), y: Math.round(a.y + (t.y - a.y) * i / n) };
    const k = trace.findIndex(q => q.x === p.x && q.y === p.y); if (k >= 0) trace.length = k + 1; else trace.push(p);
  }
  return trace;
}
// Rozdělí tah a → roh c → b na rovnou část, šikmou část a rovnou část. Šikmá část je tak dlouhá, aby oblouk vyšel co největší (nejvýš CURVE_DIAG, na obou stranách zbude i rovný kus); když nejde ani nejkratší, zbude ostrá zatáčka.
function cornerParts(a, b, c) {
  const legA = Math.abs(c.x - a.x) + Math.abs(c.y - a.y), legB = Math.abs(b.x - c.x) + Math.abs(b.y - c.y), ua = { x: Math.sign(c.x - a.x), y: Math.sign(c.y - a.y) }, ub = { x: Math.sign(b.x - c.x), y: Math.sign(b.y - c.y) };
  let spare = null;   // oblouk, který jde jen zčásti (někde je moc prudko): použije se, až když nejde žádný kratší
  const round = d => Math.min(T_MAX, d * Math.SQRT1_2, legA - d + 0.5, legB - d + 0.5), order = []; for (let d = Math.min(CURVE_DIAG, legA - 1, legB - 1); d > 0; d--) order.push(d);   // round = poloměr, který z délky šikmé části vyjde (curves.js)
  for (const d of order.sort((p, q) => round(q) - round(p) || q - p)) {
    const p = { x: c.x - ua.x * d, y: c.y - ua.y * d }, q = { x: c.x + ub.x * d, y: c.y + ub.y * d }, diag = lineTiles(p, q, true), one = lineTiles(a, p), two = lineTiles(q, b); if (!diag.every(t => diagOk(t.x, t.y))) continue;
    const pr = profileOf([...one, ...diag.slice(1), ...two.slice(1)]), r = { one, diag, two, pr }; if (!diag.slice(1).every((t, i) => pr.link[one.length - 1 + i])) continue;
    if (!pr.steep) return r; spare = spare || r;
  }
  return spare || { one: lineTiles(a, c), diag: null, two: lineTiles(c, b) };
}
function planCorner(a, b, c, parts = cornerParts(a, b, c)) {
  const { one, diag, two, pr } = parts, seen = new Set(), res = []; let money = state.money, cost = 0, poor = false;
  if (diag) return { ...planProfile(pr), curve: diag.length - 1, corner: c };
  const add = (tiles, ok, price) => tiles.forEach(t => {
    const k = t.x + ',' + t.y; if (seen.has(k)) return; seen.add(k);
    let good = ok(t); const p = good ? price(t) : 0; if (p > money) { good = false; poor = true; } else { money -= p; cost += p; } res.push({ x: t.x, y: t.y, ok: good });
  });
  const line = tiles => { const ax = lineAxis(tiles); const old = t => state.rail[t.y][t.x] === 1 && !railForeign(t.x, t.y); add(tiles, t => old(t) || railOk(t.x, t.y, ax), t => old(t) ? 0 : railCost(t.x, t.y, ax)); };   // tah smí začít i skončit na hotové koleji
  line(one); line(two);
  return { mode: 'rail', tiles: res, cost, ok: res.filter(t => t.ok).length, curve: 0, corner: c, poor };
}
// Proč část tažené čáry nevznikla.
const skipped = (n, poor) => !n ? '' : poor ? ' Na zbytek chybí peníze.' : ' Vynecháno: ' + fields(n) + ', tam to nejde.';
function commitCorner(a, b, c) {
  const parts = cornerParts(a, b, c), plan = planCorner(a, b, c, parts), { one, diag, two, pr } = parts, before = state.money, have = plan.tiles.filter(t => state.rail[t.y][t.x]).length, wood = () => plan.tiles.filter(t => state.map[t.y][t.x] === T.FOREST).length, w0 = wood(), way = [...one, ...(diag || []), ...two], bare = railless(way); let last = null, round = false, laidMore = [];
  const line = tiles => { const ax = lineAxis(tiles); tiles.forEach(t => { if (placeRail(t.x, t.y, true, ax)) last = t; }); };
  if (diag) { const r = layProfile(pr); last = r.last; laidMore = r.turned; round = diag.slice(1).every(t => state.dg[t.y][t.x]); } else { line(one); line(two); }
  const joined = joinRails(way, [...laidOf(bare), ...laidMore]); if (joined) railsTouched();
  if (before === state.money && have && !plan.poor) return joined ? 'Koleje propojeny.' : 'Koleje tu už jsou.';
  if (!last || before === state.money) return plan.poor ? 'Nemáš dost peněz: pole koleje stojí ' + COST.rail + ' ' + czk() + '.' : 'Tady koleje postavit nejdou (jen na trávu a les, na kopci jen do směru svahu, přes silnici jen kolmý přejezd).';
  const spent = before - state.money, cut = w0 - wood(), bad = plan.tiles.length - plan.ok;
  state.pops.push({ x: last.x, y: last.y, t: 0, text: '-' + spent + ' ' + czk(), color: '#ff8d8d' }); touchPower(); railsTouched(); state.trucks.forEach(k => { if (k.out && k.type === 'train') k.path = []; }); state.hudDirty = true; state.redraw = true;
  return (round ? 'Koleje s obloukem: ' : diag ? 'Koleje bez oblouku: ' : 'Koleje s ostrou zatáčkou (na oblouk tu není volné místo): ') + plan.ok + ' polí za ' + spent + ' ' + czk() + '.' + hillNote(plan) + (cut ? ' Vykáceno ' + fields(cut) + ' lesa.' : '') + (plan.steep ? ' ' + plan.msg : skipped(bad, plan.poor));
}
const hillNote = p => p.hill ? ' ' + p.hill[0].toUpperCase() + p.hill.slice(1) + '.' : '';
const planDiag = (tiles, pr = profileOf(tiles)) => ({ ...planProfile(pr), diag: true });
function commitDiag(tiles) {
  const before = state.money, bare = railless(tiles), pr = profileOf(tiles), net = JSON.stringify(tiles.map(t => state.dg[t.y][t.x])), { last, cut, built, plan } = layProfile(pr), joined = joinRails(tiles, laidOf(bare));
  if (!last && net === JSON.stringify(tiles.map(t => state.dg[t.y][t.x]))) return plan.steep ? plan.msg : plan.poor ? 'Nemáš dost peněz: pole koleje stojí ' + COST.rail + ' ' + czk() + ' a násep se platí navíc.' : joined ? 'Koleje propojeny.' : pr.tiles.every(t => t.old) ? 'Koleje tu už jsou.' : 'Šikmé koleje: jen na trávu nebo les, ne přes budovy, silnice a mosty.';
  const spent = before - state.money, at = last || tiles[tiles.length - 1];
  if (spent) state.pops.push({ x: at.x, y: at.y, t: 0, text: '-' + spent + ' ' + czk(), color: '#ff8d8d' });
  state.trucks.forEach(k => { if (k.out) k.path = []; });
  touchPower(); railsTouched(); state.hudDirty = true; state.redraw = true;
  return 'Šikmé koleje: ' + built + ' polí za ' + spent + ' ' + czk() + '.' + hillNote(plan) + (cut ? ' Vykáceno ' + fields(cut) + ' lesa.' : '') + (plan.steep ? ' ' + plan.msg : tiles.length - built ? ' (' + (tiles.length - built) + ' polí šlo přeskočit.)' : '');
}
// ---- lomený tah: rovná a šikmá část za sebou přesně pod prst (railpath.js) ----
export function dragPath(a, b, trace) { return railPath(a, b, trace, tiles => { const pr = profileOf(tiles); return (pr.steep ? 30 : 0) + pr.tiles.filter(t => !t.ok).length * 20 + pr.fill * 0.3; }); }
const planPath = (tiles, pr = profileOf(tiles)) => ({ ...planProfile(pr), diag: true, path: true, curve: 1 });
function commitPath(tiles) {
  const before = state.money, bare = railless(tiles), net = () => JSON.stringify(tiles.map(t => [state.dg[t.y][t.x], state.rail[t.y][t.x]])), was = net(), { last, cut, plan, turned } = layProfile(profileOf(tiles)), joined = joinRails(tiles, [...laidOf(bare), ...turned]), change = was !== net() || joined;
  if (!change) return plan.steep ? plan.msg : plan.poor ? 'Nemáš dost peněz: pole koleje stojí ' + COST.rail + ' ' + czk() + ' a násep se platí navíc.' : plan.tiles.every(t => t.ok) ? 'Koleje tu už jsou.' : 'Tady koleje postavit nejdou (jen na trávu a les, přes silnici jen kolmý přejezd).';
  const spent = before - state.money, at = last || tiles[tiles.length - 1]; if (spent) state.pops.push({ x: at.x, y: at.y, t: 0, text: '-' + spent + ' ' + czk(), color: '#ff8d8d' });
  state.trucks.forEach(k => { if (k.out && k.type === 'train') k.path = []; }); touchPower(); railsTouched(); state.hudDirty = true; state.redraw = true;
  return (spent ? 'Koleje: ' + laidOf(bare).length + ' polí za ' + spent + ' ' + czk() + '.' + hillNote(plan) : 'Koleje propojeny.') + (cut ? ' Vykáceno ' + fields(cut) + ' lesa.' : '') + (plan.steep ? ' ' + plan.msg : skipped(plan.tiles.length - plan.ok, plan.poor));
}
// Trať soupeře (rivalrail.js): výšky se spočítají pro celou cestu path, ale položí se jen pole do indexu to. Vrací 'ok', 'wait' (chybí peníze) nebo 'bad' (tudy to nejde).
export function layTrack(path, to) {
  const pr = profileOf(path); if (pr.steep || pr.blocked) return 'bad'; const plan = planProfile(pr), sum = plan.tiles.reduce((s, t, i) => s + (i <= to ? t.c : 0), 0); if (sum > state.money || plan.poor && plan.tiles.some((t, i) => i <= to && !t.ok)) return 'wait';
  const part = path.slice(0, to + 1), bare = railless(part), { turned } = layProfile(pr, to); joinRails(part, [...laidOf(bare), ...turned]); touchPower(); railsTouched(); state.redraw = true; return 'ok';
}
// Jde postavit cesta, jejíž oba konce už budou stát (nádraží nebo most na rovině)? { ok, cost, stop: index pole, kde je to moc prudké }.
export function trackPlan(path) { const pr = profileOf(path, true); return { ok: !pr.steep && !pr.blocked, stop: pr.stop, cost: pr.tiles.reduce((s, t) => s + (t.old ? 0 : COST.rail + t.cost + (state.map[t.y][t.x] === T.FOREST ? DEMOLISH_COST.forest : 0)), 0) }; }
export const railFits = railOk, diagFits = diagOk;   // smí tu vést rovná (ve směru axis) nebo šikmá kolej?
// Rovný tah, který se dotýká šikmé koleje nebo náspu: postaví se s výškami, aby na ně navázal bez schodu.
function commitSloped(tiles) {
  const before = state.money, bare = railless(tiles), wasTrack = tiles.length - bare.length, { last, cut, plan, turned } = layProfile(profileOf(tiles)), joined = joinRails(tiles, [...laidOf(bare), ...turned]); if (joined) { railsTouched(); state.redraw = true; }
  if (!last) return plan.steep ? plan.msg : plan.poor ? 'Nemáš dost peněz: jedno pole stojí ' + COST.rail + ' ' + czk() + '.' : joined ? 'Koleje propojeny.' : wasTrack ? 'Koleje tu už jsou.' : 'Tady koleje postavit nejdou (jen na trávu a les, přes silnici jen kolmý přejezd).';
  const spent = before - state.money; state.pops.push({ x: last.x, y: last.y, t: 0, text: '-' + spent + ' ' + czk(), color: '#ff8d8d' }); touchPower(); railsTouched(); state.hudDirty = true; state.redraw = true;
  return 'Koleje: ' + (laidOf(bare).length) + ' polí za ' + spent + ' ' + czk() + '.' + hillNote(plan) + (cut ? ' Vykáceno ' + fields(cut) + ' lesa.' : '') + (plan.steep ? ' ' + plan.msg : skipped(plan.tiles.length - plan.ok, plan.poor));
}
// Má se rovný tah stavět s výškami? (navazuje na šikmou kolej nebo násep, nebo by po svahu stoupal moc dlouho)
const steepWork = tiles => nearSlope(tiles) || (tiles.length > 1 && (longClimb(tiles) || unevenRail(tiles)));
// Vede tah přes šikmý svah, přejezd ve svahu nebo na hotovou kolej v jiné výšce? Pak dostane násep, který navazuje bez schodu.
const unevenRail = tiles => {
  const a = lineAxis(tiles), n = tiles.length, past = (p, q) => ({ x: 2 * p.x - q.x, y: 2 * p.y - q.y });
  return [...tiles, past(tiles[0], tiles[1]), past(tiles[n - 1], tiles[n - 2])].some((t, i) => inMap(t.x, t.y) && (isRailPassable(t.x, t.y) ? foundLevel(t.x, t.y) > Math.min(...rawCorners(t.x, t.y)) : i < n && (!slopeFits(t.x, t.y, a) || (state.road[t.y][t.x] && !isFlat(t.x, t.y)))));
};
// Náhled: u každého pole, jestli ho lze postavit/zbourat (ok), celková cena a počet použitelných polí.
// Ohlášená přehrada: nic nového v jejím údolí nevznikne. Přímá silnice a kolej postaví aspoň zbytek čáry, ostatní tahy buď celé, nebo vůbec. Most přes údolí smí.
const DRY = { road: 1, rail: 1, railStation: 1, tunnel: 1, railTunnel: 1, pline: 1, tower: 1, plant: 1 }, wetPlan = p => { const t = p.tiles.find(t => doomed(t.x, t.y) && !(state.road[t.y][t.x] || state.rail[t.y][t.x] || state.pline[t.y][t.x])); return t ? 'Tady to nejde: ' + zoneNote(t.x, t.y) + '.' : ''; };
export function planLine(mode, tiles) {
  const p = lineOf(mode, tiles); if (!DRY[mode]) return p; const msg = wetPlan(p); if (!msg) return p; p.why = 'bude tu přehrada';
  if ((mode === 'road' || mode === 'rail' || mode === 'plant') && !tiles.path && !tiles.corner && !tiles.diag && !(mode === 'rail' && steepWork(tiles))) return p.ok ? p : { ...p, msg };
  const no = q => q && { ...q, ok: false, msg }; return { ...p, ok: 0, msg, tiles: p.tiles.map(t => ({ ...t, ok: false })), ...(p.station && { station: no(p.station) }), ...(p.tunnel && { tunnel: no(p.tunnel) }) };
}
function lineOf(mode, tiles) {
  if (mode === 'wire') return planWire(tiles.a, tiles.b);
  if (mode === 'mag') return planMagOn(tiles, planLine('rail', tiles));
  if (mode === 'signal') { const t = tiles[tiles.length - 1], s = planSignal(t); return { mode, tiles: [{ x: t.x, y: t.y, ok: s.ok }], cost: s.cost || 0, ok: s.ok ? 1 : 0, msg: s.msg }; }
  if (mode === 'pline') return planPline(tiles.a, tiles.b); if (mode === 'buoy') return planBuoy(tiles);
  if (mode === 'tower') { const t = tiles[tiles.length - 1], s = towerSpot(t); return { mode, tiles: [{ x: t.x, y: t.y, ok: s.ok }], cost: s.ok ? COST.tower + s.cut : 0, ok: s.ok ? 1 : 0, msg: s.ok ? '' : s.msg }; }
  if (mode === 'rail' && tiles.path) return planPath(tiles);
  if (mode === 'rail' && tiles.corner) return planCorner(tiles.a, tiles.b, tiles.corner);
  if (mode === 'rail' && tiles.diag) return planDiag(tiles);
  if (mode === 'road') return planRoad(tiles);
  if (mode === 'rail' && steepWork(tiles)) { const p = planProfile(profileOf(tiles)); return { ...p, gap: !p.poor && gapAt(mode, tiles) }; }
  if (mode === 'bridge' || mode === 'railBridge') {   // most: celá čára je buď v pořádku, nebo ne; cena se ukáže až ve výběru typu
    const bp = planBridge(tiles, mode === 'railBridge');
    return { mode, tiles: tiles.map(t => ({ x: t.x, y: t.y, ok: bp.ok })), cost: 0, ok: bp.ok ? tiles.length : 0, bridge: bp };
  }
  if (mode === 'railStation') {   // nádraží: celá čára je buď v pořádku, nebo ne
    const sp = planStation(tiles, mode);
    return { mode, tiles: sp.tiles, cost: sp.cost, ok: sp.ok ? sp.tiles.length : 0, station: sp };
  }
  if (mode === 'tunnel' || mode === 'railTunnel') {   // tunel: celá čára je buď v pořádku, nebo ne
    const tp = planTunnel(tiles, mode === 'railTunnel');
    return { mode, tiles: tp.tiles, cost: tp.cost, ok: tp.ok ? tp.tiles.length : 0, tunnel: tp };
  }
  const flatDig = mode === 'dig' ? digPlan(tiles) : null, digs = flatDig && new Set(flatDig), bank = flatDig && digBank(tiles, flatDig);
  if (bank) { const wet = new Set(bank.wet.map(t => t.y * N + t.x)), res = tiles.map(t => ({ x: t.x, y: t.y, ok: bank.ok && wet.has(t.y * N + t.x) })); return { mode, tiles: res, cost: bank.cost, ok: res.filter(t => t.ok).length, poor: !bank.ok, sunk: bank.lost, msg: bank.ok ? undefined : bank.msg }; }
  let money = state.money, cost = 0, okCount = 0, sunk = 0, poor = false, canal = '', locks = 0; const canals = mode === 'canal' ? canalPlan(tiles) : null; const single = tiles.length === 1, axis = lineAxis(tiles), seenRuns = new Set(), raze = mode === 'bulldoze' && !single ? razeDrag(tiles) : true;
  const res = tiles.map((t, i) => {
    let good, c;
    if (mode === 'rail') { const old = !single && railThere(t.x, t.y, axis); good = old || (railOk(t.x, t.y, axis) && !(single && longClimb(tiles))); c = old ? 0 : good ? railCost(t.x, t.y, axis) : COST.rail; }
    else if (mode === 'fill') { good = fillOk(t); c = COST.fill; }
    else if (mode === 'dig') { good = digs.has(t); c = good ? digCost(t) : 0; if (good && drowns(t)) sunk++; }
    else if (mode === 'canal') { const q = canals[i], w = q.why; good = !w; c = w === null ? (q.lock ? COST.lock + woodCost(t.x, t.y) : canalCost(t)) : 0; if (q.lock) locks++; if (w) canal = canal || w; }
    else if (mode === 'plant') { good = plantOk(t); c = COST.plant; } else if (mode === 'land') { good = plotOk(t); c = COST.land; }
    else {
      const i = inspectDemolish(t, single ? false : raze); good = i.ok; if (raze.street && i.kind === 'street') raze.n++; c = i.cost || 0;
      if (i.kind === 'tunnel' || i.kind === 'bridge') { const k = i.run[0].x + ',' + i.run[0].y; if (seenRuns.has(k)) c = 0; else seenRuns.add(k); }   // tunel se boří celý, platí se jednou
    }
    if (good && c > 0 && c > money) { good = false; poor = true; }   // výkup kolejí (záporná cena) jde i v mínusu
    if (good) { money -= c; cost += c; okCount++; }
    return { x: t.x, y: t.y, ok: good };
  });
  return { mode, tiles: res, cost, ok: okCount, poor, sunk, locks, why: canal && !poor ? 'tudy ne: ' + canal : undefined, msg: canal && LOCK_TIP[canal] || undefined, gap: mode === 'rail' && !poor && gapAt(mode, tiles) };
}
function layRoad(tiles) {
  const plan = planRoad(tiles), before = state.money, { laid, cut, last, joined } = commitRoad(tiles, plan), spent = before - state.money;
  if (!last && !spent) return plan.poor ? 'Nemáš dost peněz: jedno pole stojí ' + COST.road + ' ' + czk() + '.' : joined ? 'Silnice propojeny.' : plan.steep ? STEEP_ROAD : plan.ok ? 'Silnice tu už jsou.' : 'Tady silnici postavit nejde (jen na trávu a les).';
  const at = last || tiles[tiles.length - 1]; if (spent) state.pops.push({ x: at.x, y: at.y, t: 0, text: '-' + spent + ' ' + czk(), color: '#ff8d8d' }); touchPower(); state.hudDirty = true; state.redraw = true;
  return 'Silnice: ' + laid + ' polí za ' + spent + ' ' + czk() + '.' + (plan.fill ? ' Z toho násep ' + plan.fill + ' ' + czk() + '.' : '') + (cut ? ' Vykáceno ' + fields(cut) + ' lesa.' : '') + (plan.steep && !plan.poor ? ' ' + STEEP_ROAD : skipped(plan.tiles.length - plan.ok, plan.poor)) + (plan.apart ? ' ' + APART : plan.gap ? ' ' + GAP_NOTE.road : '');
}
// Postaví silnici / zboří celou čáru najednou (mosty viz planBridge). Vrací hlášku pro hráče.
export function commitLine(mode, a, b, corner) {   // corner = roh tahu (jen koleje, viz dragCorner)
  if (state.dams && DRY[mode]) {
    const l = corner && mode === 'rail' ? corner.path ? corner.path : { a, b, corner } : mode === 'pline' ? { a, b } : mode === 'plant' || mode === 'railStation' ? rectTiles(a, b) : lineTiles(a, b, mode === 'rail'), p = planLine(mode, l); if (!p.ok && p.why) return p.msg;
  }
  if (mode === 'rail' && corner && corner.path) return commitPath(corner.path);
  if (mode === 'rail' && corner) return commitCorner(a, b, corner);
  if (mode === 'wire') return commitWire(a, b);
  if (mode === 'mag') { const l = lineTiles(a, b); return commitMagOn(planMagOn(l, planLine('rail', l)), () => commitLine('rail', a, b)); }
  if (mode === 'pline') return commitPline(a, b);
  const tiles = mode === 'bulldoze' || mode === 'plant' || mode === 'land' || mode === 'fill' || mode === 'dig' || mode === 'railStation' ? rectTiles(a, b) : lineTiles(a, b, mode === 'rail');
  if (mode === 'rail' && tiles.diag) return commitDiag(tiles);
  if (mode === 'signal') return toggleSignal(tiles[tiles.length - 1]);
  if (mode === 'buoy') return buildBuoy(tiles[tiles.length - 1]);
  if (mode === 'tower') return buildTower(tiles[tiles.length - 1]);
  if (mode === 'plant') return commitPlant(tiles);
  if (mode === 'land') { const q = takeLand(tiles), l = tiles[tiles.length - 1]; if (!q.n) return 'Koupit jde jen volná tráva nebo les, a chce to peníze.'; spend(q.cost, l.x, l.y); state.redraw = true; return landText(q.n); }
  if (mode === 'fill') return commitFill(tiles);
  if (mode === 'dig') return commitDig(tiles);
  if (mode === 'canal') return commitCanal(tiles);
  if (mode === 'railStation') return buildStation(tiles, mode);
  if (mode === 'tunnel' || mode === 'railTunnel') return buildTunnel(tiles, mode === 'railTunnel');
  if (tiles.length === 1) return mode === 'road' ? tryRoad(tiles[0]) : mode === 'rail' ? tryRail(tiles[0]) : demolish(tiles[0]);
  if (mode === 'road') return layRoad(tiles);
  if (mode === 'rail' && steepWork(tiles)) { const gap = gapAt(mode, tiles), msg = commitSloped(tiles); return msg + (gap && /^Koleje: /.test(msg) ? ' ' + GAP_NOTE.rail : ''); }
  const plan = planLine(mode, tiles), before = state.money, axis = lineAxis(tiles); let last = null, laid = 0; const bare = mode === 'rail' ? railless(tiles) : [];
  const raze = mode === 'bulldoze' ? razeDrag(tiles) : true;   // zbouraná pole už počítá město samo, n zůstává 0
  const build = mode === 'rail', cut = build ? plan.tiles.filter(t => t.ok && state.map[t.y][t.x] === T.FOREST).length : 0;   // kolik polí lesa se vykácí
  plan.tiles.forEach(t => {
    if (!t.ok) return;
    const done = mode === 'rail' ? placeRail(t.x, t.y, true, axis) : doDemolish(t, raze, true).ok;
    if (done) { last = t; laid++; }
  });
  if (build) {
    const joined = joinRails(tiles, laidOf(bare)); if (joined) { railsTouched(); state.redraw = true; }
    if (!last && !plan.poor && plan.ok) return joined ? 'Koleje propojeny.' : 'Koleje tu už jsou.';
  }
  const spent = before - state.money;
  if (!last && plan.poor) return 'Nemáš dost peněz: ' + (build ? 'jedno pole stojí ' + COST[mode] + ' ' + czk() + '.' : 'na bourání nestačí.');
  if (!last) return mode === 'rail' ? 'Tady koleje postavit nejdou (jen na trávu a les, na kopci jen do směru svahu, přes silnici jen kolmý přejezd).' : 'Tady není co bourat.';
  state.pops.push(spent < 0 ? { x: last.x, y: last.y, t: 0, text: '+' + (-spent) + ' ' + czk() } : { x: last.x, y: last.y, t: 0, text: '-' + spent + ' ' + czk(), color: '#ff8d8d' });
  touchPower(); railsTouched(); state.hudDirty = true; state.redraw = true;
  const word = mode === 'rail' ? 'Koleje' : 'Zbouráno';
  const bad = plan.tiles.length - plan.ok;
  return word + ': ' + (build ? laid : plan.ok) + ' polí ' + (spent < 0 ? '(výkup železa +' + (-spent) + ' ' + czk() + ')' : 'za ' + spent + ' ' + czk()) + '.' + (cut ? ' Vykáceno ' + fields(cut) + ' lesa.' : '') + skipped(bad, plan.poor) + (plan.gap ? ' ' + GAP_NOTE[mode] : '');
}

// ---- vylepšování továren (lesní těžba, pila) ----
const industryAt = o => Object.values(state.inds).flat().find(l => l.x === o.x && l.y === o.y);
// Vylepší podnik o úroveň za upgradeCost (okamžitě). Vrací text chyby, nebo null při úspěchu.
export function upgradeIndustry(o) {
  const m = industryAt(o); if (!m || (INDUSTRY_TYPES[industryOfCode(state.bld[o.y][o.x])] || {}).fixed) return 'Tady není co vylepšit.';
  if ((m.lv || 1) >= INDUSTRY_LEVELS.length) return 'Už je na nejvyšší úrovni.';
  const c = upgradeCost(m);
  if (state.money < c) return 'Na vylepšení chybí peníze (' + c + ' ' + czk() + ').';
  spend(c, m.x, m.y); m.lv = (m.lv || 1) + 1; state.hudDirty = true; state.redraw = true;
  return null;
}
// Prohloubí novou šachtu uhelného dolu: za SHAFT_COST přibude SHAFT_RESERVE uhlí v ložisku.
function razeHouse(o, cost, force) {   // peníze už jsou odečtené
  const msg = houseGone(o.x, o.y, force); clearBuilding(o.x, o.y); touchPower(); state.redraw = true; state.hudDirty = true; return msg + ' Zaplaceno ' + cost + ' ' + czk() + '.';
}
// Vyvlastnění domu: jde i proti vůli města, jen o něco dráž a hodnocení klesne mnohem víc.
export function seizeHouse(o) {
  const q = houseDemolition(o.x, o.y, true); if (!q.ok) return q.msg; if (state.money < q.cost) return 'Na vyvlastnění chybí peníze (' + q.cost + ' ' + czk() + ').';
  spend(q.cost, o.x, o.y); state.keepClear[o.y * N + o.x] = state.day + KEEP_CLEAR_DAYS; return razeHouse(o, q.cost, true);
}
// Stromy pro město a úplatek (rating.js); o = dům, u kterého hráč klepl.
const favour = fn => o => { const r = fn(townOfHouse(o.x, o.y)); if (r.cost) { spend(r.cost, o.x, o.y); state.redraw = true; state.hudDirty = true; } return r.msg; };
export const giveTrees = favour(plantTown), giveBribe = favour(t => bribeTown(t)), giveAd = (o, lv) => favour(t => advertise(t, lv))(o), giveFund = favour(fundTown);
// Koupí sousední pozemek pískovny s rohem (x, y). Vrací text chyby, nebo null.
export function buyPlot(o, x, y) {
  const m = pitOf(o); if (!m) return 'Tady žádná pískovna není.'; if (!canGrow(m)) return 'Víc než ' + SAND.plots + ' pozemky k pískovně koupit nejdou.';
  const why = plotWhy(m, x, y), c = plotCost(m); if (why) return 'Tenhle pozemek koupit nejde: ' + why + '.'; if (state.money < c) return 'Na pozemek chybí peníze (' + c + ' ' + czk() + ').';
  for (let b = y; b < y + SIZE[B.SANDPIT]; b++) for (let a = x; a < x + SIZE[B.SANDPIT]; a++) if (state.map[b][a] === T.FOREST) noteTrees(a, b, -1);
  spend(c, m.x, m.y); addPlot(m, x, y); touchPower(); return null;
}
export function digShaft(o) {
  const m = state.inds.coal.find(l => l.x === o.x && l.y === o.y); if (!m) return 'Šachtu lze hloubit u uhelného dolu.';
  const c = shaftCost();
  if (state.money < c) return 'Na novou šachtu chybí peníze (' + c + ' ' + czk() + ').';
  spend(c, m.x, m.y); m.reserve += SHAFT_RESERVE * (m.lv || 1);   // hlubší (vylepšený) důl má bohatší šachtu state.hudDirty = true;
  return null;
}
// Vysadí až PLANT_BATCH nových stromků na volné trávě nejblíž lesní těžbě v jejím dosahu; dospějí za REGROW_DAYS dní.
export function plantForest(o) {
  const m = state.inds.lumber.find(l => l.x === o.x && l.y === o.y); if (!m) return 'Sázet lze u lesní těžby.';
  const s = SIZE[B.LUMBER], R = levelOf(m).radius, pending = new Set(state.regrow.map(r => r.x + ',' + r.y)), cand = [];
  for (let y = m.y - R; y < m.y + s + R; y++) for (let x = m.x - R; x < m.x + s + R; x++) {
    if (!inMap(x, y) || state.map[y][x] !== T.GRASS || state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.bridge[y][x] || state.tunnel[y][x] || pending.has(x + ',' + y)) continue;
    cand.push({ x, y, d: Math.max(m.x - x, 0, x - (m.x + s - 1)) + Math.max(m.y - y, 0, y - (m.y + s - 1)) });
  }
  cand.sort((a, b) => a.d - b.d);
  const n = Math.min(PLANT_BATCH, cand.length, Math.floor(state.money / COST.plant));
  if (!cand.length) return 'V dosahu není volná tráva.';
  if (n <= 0) return 'Na sázení chybí peníze.';
  for (let i = 0; i < n; i++) { state.regrow.push({ x: cand[i].x, y: cand[i].y, t: REGROW_DAYS }); noteTrees(cand[i].x, cand[i].y, 1); }
  spend(n * COST.plant, m.x, m.y); return null;
}
