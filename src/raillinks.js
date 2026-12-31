// Spojení kolejí a silnic (jako v OpenTTD): nová kolej nebo silnice se spojí jen podél tahu, s tou vedle sebe ne. Simulace, nezná obrazovku.
// Přerušené spoje drží mřížka state.cut (koleje: bit 1 = není spojeno s východním sousedem, bit 2 = s jižním; silnice: totéž bity 4 a 8; 0 = spojeno, tak jsou i všechny koleje a silnice ze starších her a ulice, které staví město).
// Jestli se dvě sousední pole spojují, říkají jediné funkce railJoined a roadJoined ve world.js. Tady se spoje jen nastavují: po stavbě joinRails a joinRoads, po nádraží joinStation, při bourání clearCuts a splitStation.
import { B } from './config.js';
import { state } from './state.js';
import { inMap, isRailPassable, isPassable, railJoined, roadJoined, railLaneAxis, laneAxis, doorFaces, dgLinks } from './world.js';
import { railOwner } from './owner.js';
import { stepAt, stepsAround, healStep } from './roadslope.js';

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], keyOf = t => t.x + ',' + t.y;
// Koleje a silnice mají stejná pravidla, liší se jen tímhle. track = pole, které se umí spojovat s rovnými sousedy. Depo sem nepatří: má jediná vrata a spojí se vždy s tím, na co míří. Zastávka u cesty taky ne: vjíždí se do ní ze všech přilehlých silnic.
const RAIL = { shift: 0, depot: B.RDEPOT, joined: railJoined, lane: railLaneAxis, pass: (x, y) => inMap(x, y) && !!isRailPassable(x, y) && state.rail[y][x] !== 2 }, ROAD = { shift: 2, depot: B.DEPOT, joined: roadJoined, lane: laneAxis, pass: (x, y) => inMap(x, y) && !!isPassable(x, y) };
const isTrack = (K, x, y) => K.pass(x, y) && state.bld[y][x] !== K.depot && (K === RAIL || !state.bld[y][x] || state.bld[y][x] === B.STOP), track = (x, y) => isTrack(RAIL, x, y);
function setCut(x, y, dx, dy, on, K = RAIL) { const r = state.cut[dy < 0 ? y - 1 : y], a = dx < 0 ? x - 1 : x, bit = (dx ? 1 : 2) << K.shift; if (r && a >= 0) r[a] = on ? r[a] | bit : r[a] & ~bit; }
const cutAround = (tiles, K = RAIL) => tiles.forEach(({ x, y }) => { if (isTrack(K, x, y)) SIDES.forEach(([dx, dy]) => { if (isTrack(K, x + dx, y + dy)) setCut(x, y, dx, dy, true, K); }); });

// Spojí se konec tahu s polem (x, y), které leží hned před ním ve směru (dx, dy)? Jen čelně: vrata depa, nádraží (zastávka), most nebo tunel v téže ose, trať nebo silnice, která dál vede stejným směrem, nebo její volný konec.
// strict = klepnutí na jedno pole a konec šikmé čáry: s průběžnou tratí ani s výhybkou v oblouku ne.
function faces(x, y, dx, dy, strict, K = RAIL) {
  if (!K.pass(x, y)) return false;
  if (state.bld[y][x] === K.depot) return doorFaces(x, y, -dx, -dy);
  const lane = K.lane(x, y); if (lane) return lane === (dx ? 'x' : 'y');
  const side = [[dy, dx], [-dy, -dx]].filter(d => K.joined(x, y, ...d)).length, bend = K === RAIL && dgLinks(x, y).some(g => g[0] * dx + g[1] * dy < 0);
  if (K.joined(x, y, dx, dy)) return !strict || (side < 2 && !bend);
  return !side && !bend;
}
// Konce tahu: [pole, směr ven, šikmo?]. K oběma se spojení hledá před polem v tomto směru; built(x, y) = na poli kolej nebo silnice je (konec tahu, který nešel postavit, se nepočítá).
function tips(line, built) {
  if (line.length === 1) return SIDES.map(d => [line[0], d, true]);
  return [line, [...line].reverse()].flatMap(l => {
    let i = l.length - 1; while (i >= 0 && !built(l[i].x, l[i].y)) i--; if (i < 0) return [];
    const p = i ? l[i - 1] : l[0], q = i ? l[i] : l[1], dx = q.x - p.x, dy = q.y - p.y; return dx && dy ? [[l[i], [dx, 0], true], [l[i], [0, dy], true]] : [[l[i], [dx, dy], false]];
  });
}
// Spojí pole čáry za sebou a její konce s tím, na co míří čelem. fresh = množina „x,y“ polí s novou kolejí nebo silnicí. Vrací, kolik spojů vzniklo mezi těmi, které tu už byly.
function linkLine(line, fresh, K = RAIL) {
  const on = (x, y) => isTrack(K, x, y);
  let made = 0; const join = (t, d) => { const was = K.joined(t.x, t.y, ...d); setCut(t.x, t.y, ...d, false, K); if (!was && K.joined(t.x, t.y, ...d)) { if (stepAt(K === RAIL, t.x, t.y, d)) setCut(t.x, t.y, ...d, true, K); else made++; } };
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], d = [b.x - a.x, b.y - a.y];
    if (Math.abs(d[0]) + Math.abs(d[1]) === 1 && on(a.x, a.y) && on(b.x, b.y)) join(a, d);
  }
  const ends = tips(line, on).filter(([t, d, strict]) => fresh.has(keyOf(t)) && on(t.x + d[0], t.y + d[1]) && faces(t.x + d[0], t.y + d[1], ...d, strict, K));
  ends.forEach(([t, d]) => setCut(t.x, t.y, ...d, false, K));
  return made;
}
// Po položení kolejí (silnice), mostu nebo tunelu. line = pole tahu za sebou, laid = pole, na kterých před tahem kolej (silnice) nebyla.
function joinLine(line, laid, K) { cutAround(laid, K); const made = linkLine(line.filter((t, i) => !i || keyOf(t) !== keyOf(line[i - 1])), new Set(laid.map(keyOf)), K); cutSteps(laid, K); return made; }
// Pojistka: nová silnice ani kolej se nikdy nespojí s polem v jiné výšce (roadslope.js).
const cutSteps = (tiles, K) => tiles.forEach(t => SIDES.forEach(d => { if (inMap(t.x + d[0], t.y + d[1]) && stepAt(K === RAIL, t.x, t.y, d)) setCut(t.x, t.y, ...d, true, K); }));
// Nové ulice města: schod k sousední silnici se přestaví na rampu, a kde to nejde, silnice se nespojí.
export const smoothStreets = tiles => { stepsAround(false, tiles).forEach(q => healStep(false, q.x, q.y, q.d)); cutSteps(tiles, ROAD); };
// Napojí se konec nové silnice na pole (x, y) před sebou? (i vrata depa a zastávka u cesty)
export const roadFaces = (x, y, dx, dy, strict) => inMap(x, y) && (isTrack(ROAD, x, y) || state.bld[y][x] === B.DEPOT ? faces(x, y, dx, dy, strict, ROAD) : [B.PAX, B.LOAD, B.UNLOAD].includes(state.bld[y][x]));
export const joinRails = (line, laid) => joinLine(line, laid, RAIL), joinRoads = (line, laid) => joinLine(line, laid, ROAD);
// Skončí tah jedno pole vedle hotové silnice nebo koleje, aniž se s ní spojí? (nápověda v náhledu, před stavbou) free(x, y) = na poli zatím nic není a postavit tam jde. Klepnutí na jedno pole: jen když se nespojí s ničím.
export function nearMiss(line, road, free) {
  const K = road ? ROAD : RAIL, near = tips(line, (x, y) => free(x, y) || isTrack(K, x, y)).filter(([t, d]) => free(t.x, t.y) && isTrack(K, t.x + d[0], t.y + d[1]));
  const miss = near.filter(([t, d, strict]) => { const l = K.lane(t.x + d[0], t.y + d[1]); return !(K === RAIL && railOwner(t.x + d[0], t.y + d[1])) && (!l || l === (d[0] ? 'x' : 'y')) && !faces(t.x + d[0], t.y + d[1], ...d, strict, K); });
  return line.length === 1 ? miss.length > 0 && !SIDES.some(d => faces(line[0].x + d[0], line[0].y + d[1], ...d, true, K)) : miss.length > 0;
}
// Nádraží p (plán z planStation): koleje se spojí podél, na koncích čelně s tratí a u širokého nádraží s rozjezdy (sloupec koleje napříč). Dvě tratě, které tudy už vedly odděleně, zůstanou oddělené.
export function joinStation(p, laid) {
  cutAround(laid); const fresh = new Set(laid.map(keyOf)), X = p.axis === 'x', at = (i, r) => X ? { x: p.o.x + i, y: p.o.y + r } : { x: p.o.x + r, y: p.o.y + i }, rows = [...Array(p.tracks).keys()];
  rows.forEach(r => linkLine([...Array(p.len).keys()].map(i => at(i, r)), fresh));
  if (p.tracks > 1) [-1, p.len].forEach(i => {
    const col = rows.map(r => at(i, r)), s = i < 0 ? 1 : -1; if (!col.every(t => track(t.x, t.y) && !state.bld[t.y][t.x])) return;
    col.forEach((t, r) => { setCut(t.x, t.y, X ? s : 0, X ? 0 : s, false); if (r && (fresh.has(keyOf(t)) || fresh.has(keyOf(col[r - 1])))) setCut(t.x, t.y, X ? 0 : -1, X ? -1 : 0, false); });
    if (col.every(t => fresh.has(keyOf(t)))) linkLine(col, fresh);   // nový rozjezd se svými konci napojí i na trať, která na něj míří
    col.forEach(t => { const dx = X ? -s : 0, dy = X ? 0 : -s; if (fresh.has(keyOf(t)) && faces(t.x + dx, t.y + dy, dx, dy)) setCut(t.x, t.y, dx, dy, false); });
  });
}
// Bourání: na prázdném poli žádné přerušení nezůstane.
export const clearCuts = (tiles, road) => tiles.forEach(t => SIDES.forEach(d => setCut(t.x, t.y, ...d, false, road ? ROAD : RAIL)));
// Po zbourání nádraží jeho koleje zůstanou: dál jsou každá zvlášť, i když nádraží pochází ze starší hry.
export function splitStation(st, w, h) {
  const d = st.axis === 'y' ? [1, 0] : [0, 1];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (const s of [1, -1]) { const x = st.x + i, y = st.y + j; if (track(x + d[0] * s, y + d[1] * s)) setCut(x, y, d[0] * s, d[1] * s, true); }
}
