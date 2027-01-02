// Ruční řízení vozidla z kabiny. Simulace, nezná obrazovku: tlačítka (driveui.js) jen nastaví požadavek ve stavu vozidla a stepTruck podle něj v krocích hry jede.
//   „Řídit“ (všechna vozidla kromě letadel): hráč má plyn a brzdu, vozidlo samo drží trasu (k.path) a zastávky.   k.drive = { gas, brake, steer, hand: ruční brzda, sp: rychlost hry před převzetím }
//   „Úplná kontrola“ (jen silniční vozidla): hráč i zatáčí a smí mimo trasu a silnici.                           k.drive.free = true, hd = směr (rad), wh = natočení kol, sv = rychlost (couvání záporná), sl = smyk: o kolik (rad) míří příď víc doprava, než kam auto opravdu jede
//   Návrat z úplné kontroly: auto bez hráče dojede na nejbližší silnici, odkud vede cesta dál, a jede v trase.   k.back = { hd, path, nav, to, wait, risk: ještě nesjelo z kolejí, park: hráč ho tu nechal stát (walk.js) }
//   Potápění ve vodě: k.sink = { n: kolikátý krok, hd, sp }. Nepojízdné auto po nárazech: k.dead = true (jde jen odtáhnout).
// Mimo trasu (offRoad) je k.x, k.y skutečná poloha auta; na trase je to střed silnice a auto se kreslí o LANE vpravo.
import { czk } from './currency.js';
import { T, B, COST, UPHILL_SPEED, HOLE_DAMAGE, bridgeType } from './config.js';
import { state, notify } from './state.js';
import { jobSpot, atSpot, placeOf } from './jobs.js';
import { bfs } from './pathfinding.js';
import { onBend, onBendRoad } from './roadbend.js';
import { isPassable, laneAxis, railLaneAxis, roadJoined, inMap, rawCorners, groundAt, tubeAt, deepAt } from './world.js';
import { dive, apart } from './deep.js';
import { trainPoints, redAhead } from './traffic.js';
import { gateClosed, gateDown, gateBroken, isCrossing, crossingRailAxis } from './crossing.js';
import { forces } from './motion.js';
import { drain, evForce } from './ebus.js';
import { roadGrip, tyreGrip } from './weather.js';
import { destroyVehicle, breakGates, playSound } from './wreck.js';
import { spend } from './buildings.js';
import { sendHome, leaveHere } from './garage.js';
import { boatStep } from './lodka.js';
import { flyOver } from './fly.js';
import { liftUp } from './lift.js';
import { crownAt } from './zones.js';
import { isTrain, isPlane, isPax, isBus, haul, curStop, ordersOf, stationById, advance, vehName, lenOf, hasRoute, LANE, laneOf } from './trucks.js';

const LEAVE = 8;        // kolik kroků se musí držet plyn, aby vozidlo odjelo z rozdělané nakládky (ťuknutí ji nepřeruší)
const WHEEL = 0.65, WHEEL_STEP = 0.05;   // největší natočení kol (rad) a jeho změna za krok
const GRIP = 0.0016, GRIP_OFF = 0.0008;   // přilnavost: největší dostředivé zrychlení (pole/krok²; 0,0016 je asi 0,8 g) na silnici a mimo ni; rychle projížděná zatáčka je proto širší
// Jízdní vlastnosti: osobní auto z garáže je hbité, nákladní a autobus jen o málo hbitější než loďka. speed = o kolik se s rychlostí zmenší natočení kol,
// step = jak rychle se kola natáčejí, grip = násobek přilnavosti.
const SPORT = { speed: 0.7, step: 0.09, grip: 2.2 }, WORK = { speed: 1.25, step: 0.06, grip: 1.15 }, BOAT = { speed: 1.5, step: WHEEL_STEP, grip: 1 };
const handling = k => k.boat ? BOAT : k.fun ? SPORT : WORK;
// Skoky (jen osobní auto z garáže, které řídí hráč): svislé údaje jsou v hladinách terénu za krok. G = tíha (9,81 m/s² při 20 krocích za vteřinu a hladině 4,9 m).
const JUMP = { g: 0.008, vz: 0.05, high: 0.09, boost: 1.8, u: 0.4, edge: 0.012, land: 8 };
function hop(k, D, top) {
  const h = groundAt(k.x + 0.5, k.y + 0.5), d = D.gh === undefined || Math.abs(h - D.gh) > 0.6 ? 0 : h - D.gh, was = D.gd || 0; D.gh = h; D.gd = d; if (D.land > 0) D.land--;
  if (D.up > 0) { D.vz -= JUMP.g; const z = D.z + D.vz; if (z > h) { D.z = z; D.up = z - h; return; } D.up = 0; D.land = JUMP.land; playSound('bump'); return; }
  // Odlepí se, když zem pod autem spadne prudčeji, než stačí padat: hrana kopce, konec nájezdu na most.
  const vz = Math.min(JUMP.vz, was) - JUMP.g; if (Math.abs(k.v) < top * JUMP.u || vz - d < JUMP.edge) return;
  const up = was > 0 ? Math.min(JUMP.high, was * JUMP.boost) - JUMP.g : vz;   // z hrany kopce vyletí znatelně; sjezd z roviny jen odskočí
  D.z = h - d + up; D.vz = up; D.up = Math.max(0, D.z - h);
}
const HEAVY = 0.25, SLIDE = 1.6, HAND = { yaw: 0.115, swing: 0.03, side: 0.45, brake: 0.3, gas: 0.6, drag: 0.35, back: 0.032 }, SLIP = 0.12;   // plný náklad ubere čtvrtinu přilnavosti; na kluzkém se příď stáčí rychleji než dráha (smyk); ruční brzda: jak rychle se auto stočí (rad/krok) a jak rychle se do toho rozhoupe, jak málo drží stranou, jak brzdí, kolik plynu pustí ve smyku jak smyk brzdí a jak rychle ho po uvolnění pneumatiky srovnají i v plné rychlosti; od kdy je to smyk
const GRASS = { work: 0.55, car: 0.65, off: 0.85 }, TRACK = 0.3, REVERSE = 0.35;   // rychlost v trávě, na kolejích a při couvání (část rychlosti na silnici)
const SLIP_BY = [0, 0.015, -0.015, 0.03, -0.03, 0.05, -0.05], SLIP_TURN = [0, 0.03, -0.03, 0.07, -0.07];   // o kolik smí auto u překážky uhnout (pole) a pootočit se (rad) za krok
const HIT_FREE = 0.2, HIT_MAX = 38, HIT_OTHER = 5, HIT_GATE = 7, HIT_TRAIN = 7;   // poškození (%): do 20 % rychlosti nic, v plné rychlosti HIT_MAX; druhé auto nejvýš HIT_OTHER; proražené závory; vlak při srážce
export const DEAD_AT = 5, SINK_STEPS = 70;   // pod tímto stavem (%) je auto nepojízdné; za kolik kroků se auto potopí (20 = 1 s)
const FACE = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const faceOf = hd => ((Math.round(hd / (Math.PI / 2)) % 4) + 4) % 4, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, m) => Math.max(-m, Math.min(m, v));
const tileOf = k => ({ x: Math.round(k.x), y: Math.round(k.y) });
const belongs = (o, x, y) => { if (o.tile) return o.x === x && o.y === y;   // cíl volné jízdy je jedno pole (roamStep v trucks.js)
  const q = inMap(x, y) && state.org[y][x]; return !!q && ((q.x === o.x && q.y === o.y) || (!!o.more && o.more.some(p => p.x === q.x && p.y === q.y))); };
export const offRoad = k => !!(k.back || k.sink || (k.drive && k.drive.free));   // jede mimo síť silnic (poloha je skutečná)
export const headingOf = k => (k.sink || k.back || k.drive).hd;
const goalOf = k => k.returning || k.service ? k.home : hasRoute(k) ? curStop(k) : k.roam || null;   // kam má vozidlo dojet: další zastávka, nebo depo
const navFrom = (a, goal) => goal.tile ? [] : belongs(goal, a.x, a.y) ? [] : bfs(a.x, a.y, (x, y) => belongs(goal, x, y), false);

// ---- kam se smí ----
// Smí auto po silnici z pole (x, y) směrem (dx, dy)? Stejné pravidlo jako hledání cesty (world.js).
const link = roadJoined;
// Auto jede tunelem pod silnicí, kolejí nebo domem: pipe = číslo tunelu, ve kterém právě je (0 = na povrchu). Platí jen po dobu výpočtu, k.ug je popsané v deep.js.
let pipe = 0;
function inPipe(k, fn) { const was = pipe, t = tileOf(k); pipe = inMap(t.x, t.y) ? state.tunnel[t.y][t.x] || (k.ug ? deepAt(t.x, t.y) : 0) : 0; const v = pipe; try { return fn(k); } finally { pipe = was; if (v || k.ug) steer(k, v); } }
const steer = (k, v) => { const t = tileOf(k); if (inMap(t.x, t.y) && v && deepAt(t.x, t.y) === v) dive(k, { x: t.x, y: t.y, u: 1 }); else if (k.ug) delete k.ug; };
// Skutečné tvary překážek na poli (zdi, komíny, kmeny) dodává 3D svět (lab/world3d/walls.js); null = celé pole je pevné.
// Tvar: { x0, x1, y0, y1 } obdélník, nebo { x, y, r } kruh, vše v polích mapy.
let shapes = () => null;
export const setSolids = fn => { shapes = fn; };
const BODY = 0.07;   // půlka šířky auta pro náraz (pole)
const shaped = (x, y) => !pipe && inMap(x, y) && !state.bridge[y][x] && !state.tunnel[y][x] ? shapes(x, y) : null;
const climbs = (k, x, y) => { if (!k.off || !inMap(x, y)) return false; const c = rawCorners(x, y); return Math.max(...c) - Math.min(...c) <= 2; };
function hard(k, x, y) {   // pevnost pole pro řízené auto: pole s tvary se neřeší jako celek, terénní auto vyjede i prudší svah
  const r = solid(x, y); if (!r) return null;
  if ((r === 'budova' || r === 'stromy') && shaped(x, y)) return null;
  return r === 'prudký svah' && climbs(k, x, y) ? null : r;
}
// Jak hluboko je auto zaražené v tvarech překážek: { d: součet hloubek, why }.
function jammed(k, x, y, hd) {
  const c = Math.cos(hd), s = Math.sin(hd), h = lenOf(k) * 0.47 - BODY, tx = Math.round(x), ty = Math.round(y); let d = 0, why = null;
  for (let j = ty - 1; j <= ty + 1; j++) for (let i = tx - 1; i <= tx + 1; i++) {
    const list = shaped(i, j); if (!list || !list.length) continue;
    for (const o of list) for (let n = 0; n < 5; n++) {
      const u = h * (n / 2 - 1), px = x + c * u, py = y + s * u;
      const in_ = o.r !== undefined ? BODY + o.r - Math.hypot(px - o.x, py - o.y) : BODY - Math.hypot(px - Math.max(o.x0, Math.min(o.x1, px)), py - Math.max(o.y0, Math.min(o.y1, py)));
      if (in_ > 0) { d += in_; why = o.r !== undefined ? 'strom' : 'budova'; }
    }
  }
  return { d, why };
}
// Kdo stojí uvnitř dvora podniku nebo v lese (pole, kam se dá zajet jen díky tvarům), smí se odtamtud dostat i přes sousední taková pole.
export const inYard = (x, y) => { const r = inMap(x, y) && solid(x, y); return (r === 'budova' || r === 'stromy') && !!shaped(x, y); };
export const over = (x, y) => inYard(x, y) ? null : solid(x, y);
export const inWall = k => jammed(k, k.x, k.y, k.drive.hd).d;   // jak hluboko je auto ve zdi (0 = není; pro testy)
const platform = (x, y) => state.bld[y][x] === B.RSTOP;
const onTrack = (x, y) => inMap(x, y) && (!!state.rail[y][x] || platform(x, y));   // pole, po kterém jezdí vlaky
// Proč se na pole vůbec nedá vjet (null = dá).
export function solid(x, y) {
  if (!inMap(x, y)) return 'okraj mapy';
  if (pipe && tubeAt(x, y) === pipe) return null;
  if (state.bridge[y][x] && liftUp(x, y) > 0) return 'zvednutý most';
  if (isPassable(x, y) || platform(x, y)) return null;
  if (state.bld[y][x]) return 'budova';
  if (state.tunnel[y][x]) return 'tunel'; if (state.bridge[y][x]) return 'most';
  if (state.map[y][x] === T.WATER) return 'voda'; if (state.map[y][x] === T.FOREST) return 'stromy';
  const c = rawCorners(x, y); return Math.max(...c) - Math.min(...c) > 1 && !state.rail[y][x] ? 'prudký svah' : null;
}
// Proč se nedá přejet z pole a na sousední pole b (null = dá): na most, do tunelu a do depa jen po silnici, na nádraží jen po koleji.
export function barrier(ax, ay, bx, by, at = solid) {
  if (!inMap(bx, by)) return 'okraj mapy';
  if (pipe) { const p = tubeAt(ax, ay) === pipe, q = tubeAt(bx, by) === pipe; if (p && q) return (pipe % 2 === 1) === (ay === by) ? null : 'stěna tunelu'; if (p !== q && deepAt(p ? ax : bx, p ? ay : by)) return 'stěna tunelu'; }
  for (const [x, y] of [[ax, ay], [bx, by]]) { const w = crownAt(x, y); if (w && (w.ax === 'x' ? ax !== bx : ay !== by)) return 'zábradlí hráze'; }
  if (!at(ax, ay)) for (const [x, y] of [[ax, ay], [bx, by]]) {
    const what = state.tunnel[y][x] ? 'stěna tunelu' : state.bridge[y][x] ? 'zábradlí mostu' : state.bld[y][x] === B.DEPOT ? 'budova' : null;
    if (what && !link(ax, ay, bx - ax, by - ay)) return what; if (platform(x, y) && railLaneAxis(x, y) !== (bx === ax ? 'y' : 'x')) return 'nástupiště';
  }
  return at(bx, by);
}
const between = (a, b, at) => {   // přejezd mezi poli, i přes roh
  if (a.x === b.x && a.y === b.y) return null; if (a.x === b.x || a.y === b.y) return barrier(a.x, a.y, b.x, b.y, at);
  const r = barrier(a.x, a.y, b.x, a.y, at) || barrier(b.x, a.y, b.x, b.y, at); return r && (barrier(a.x, a.y, a.x, b.y, at) || barrier(a.x, b.y, b.x, b.y, at)) && r;
};
// Kolik rohů auta je v překážce a proč (nad vodu smí roh přečnívat).
function corners(k, x, y, hd) {
  const c = Math.cos(hd), s = Math.sin(hd), h = lenOf(k) * 0.47, w = 0.09; let n = 0, why = null;
  for (const [u, v] of [[h, w], [h, -w], [-h, w], [-h, -w]]) { const r = hard(k, Math.round(x + c * u - s * v), Math.round(y + s * u + c * v)); if (r && r !== 'voda') { n++; why = r; } }
  return { n, why };
}
// Kde je auto vidět a kam míří: mimo trasu přesně, na trase vpravo od osy silnice nebo velkého oblouku (roadbend.js).
export function seenAt(v) { if (offRoad(v)) return { x: v.x, y: v.y, hd: headingOf(v) }; const h = (v.face || 0) * Math.PI / 2, b = onBend(v.x, v.y, h), a = b ? b.a : h, l = laneOf(v); return { x: (b ? b.x : v.x) - Math.sin(a) * l, y: (b ? b.y : v.y) + Math.cos(a) * l, hd: a }; }
// Body ostatních vozidel poblíž: [x, y, vozidlo].
function bodies(k) {
  const out = []; for (const v of state.trucks) {
    if (v === k || !v.out || isPlane(v) || v.heli || v.ship || v.boat) continue;
    if (isTrain(v)) { const p = trainPoints(v); p.forEach((q, i) => { if (apart(k, v, k, q)) return; out.push([q.x, q.y, v]); const r = p[i + 1]; if (r) for (const t of [0.25, 0.5, 0.75]) out.push([q.x + (r.x - q.x) * t, q.y + (r.y - q.y) * t, v]); }); continue; }
    if (Math.abs(v.x - k.x) > 3 || Math.abs(v.y - k.y) > 3 || apart(k, v)) continue;
    const { x, y, hd } = seenAt(v), c = Math.cos(hd), s = Math.sin(hd), l = lenOf(v) * 0.35;
    for (const u of [-l, 0, l]) out.push([x + c * u, y + s * u, v]);
  }
  return out;
}
// Nejbližší vozidlo, kterého se auto v této poloze dotýká: { d: vzdálenost (nekonečno = žádné), v }.
function touching(k, others, x, y, hd) {
  const c = Math.cos(hd), s = Math.sin(hd), l = lenOf(k) * 0.35, best = { d: Infinity, v: null };
  for (const [ox, oy, v] of others) for (const u of [-l, 0, l]) { const d = Math.hypot(ox - x - c * u, oy - y - s * u); if (d < 0.2 && d < best.d) { best.d = d; best.v = v; } }
  return best;
}
const meadow = k => k.off ? GRASS.off : k.fun ? GRASS.car : GRASS.work;
const ground = (k, x, y) => roadGrip() * terrain(k, x, y), terrain = (k, x, y) => !inMap(x, y) ? meadow(k) : isPassable(x, y) ? (state.bridge[y][x] ? bridgeType(state.bridge[y][x]).speed : 1) : onTrack(x, y) ? TRACK : meadow(k);
const uphill = (k, c, s) => { const t = tileOf(k); return !state.bridge[t.y][t.x] && !state.tunnel[t.y][t.x] && !pipe && groundAt(k.x + 0.5 + c * 0.2, k.y + 0.5 + s * 0.2) > groundAt(k.x + 0.5, k.y + 0.5) + 0.01 ? (k.off ? 0.92 : UPHILL_SPEED) : 1; };
function moved(k, o, from, d) {   // ujetá vzdálenost (platí se v provozu) a výmoly
  o.dst = (o.dst || 0) + d; if (o.dst >= 1) { o.dst -= 1; k.odo = (k.odo || 0) + 1; k.driven = (k.driven || 0) + 1; }
  if (k.bat !== undefined) drain(k, d, false);   // baterie ubývá i mimo trasu
  const t = tileOf(k); if ((t.x !== from.x || t.y !== from.y) && state.hole[t.y][t.x]) k.cond = Math.max(0, (k.cond ?? 100) - HOLE_DAMAGE);
}

// ---- nehody ----
const hurt = (k, n) => { k.cond = Math.max(0, (k.cond ?? 100) - n); state.hudDirty = true; };
function bump(k, why, v, other) {   // náraz rychlostí v (část plné rychlosti); opřené auto znovu jen „popojíždí“, takže se nepoškozuje
  const D = k.drive; D.hit = why; if (v <= HIT_FREE) return;
  const n = Math.round((v - HIT_FREE) / (1 - HIT_FREE) * HIT_MAX); D.bumps = (D.bumps || 0) + 1; D.force = v; if (n < 1) return;
  hurt(k, n); playSound('bump'); state.pops.push({ x: k.x, y: k.y, t: 0, text: '−' + n + ' % náraz', color: '#ffb35c' });
  if (other && !isTrain(other)) hurt(other, Math.min(HIT_OTHER, Math.round(n / 6)));
  if (k.cond < DEAD_AT) { k.dead = true; D.sv = k.v = 0; notify('🔧 <b>' + vehName(k) + '</b> je po nárazech nepojízdné. ' + (k.fun ? 'Vystup, v garáži ti ho opraví.' : 'Odtáhni ho do depa (' + COST.service + ' ' + czk() + ').')); }
}
// Najel do auta vlak? Auto je zničené, vlak se trochu poškodí, zastaví a zase se rozjede. Ohrozit se může jen auto, které na koleje dovedl hráč.
function trainHit(k) {
  if (!((k.drive && k.drive.free) || (k.back && (k.back.risk || k.dead)))) return false;
  const h = touching(k, bodies(k).filter(q => isTrain(q[2]) && q[2].v > 0), k.x, k.y, headingOf(k)); if (!h.v) return false;
  const t = tileOf(k), v = h.v; hurt(v, HIT_TRAIN); v.v = 0; breakGates(t.x, t.y);
  destroyVehicle(k, { text: '💥 <b>' + vehName(v) + '</b> srazil na kolejích ' + vehName(k) + '. Auto je zničené, vlak má jen odřený nárazník a jede dál.', sound: 'crash', pop: '💥 srážka' }); return true;
}
function sinkStep(k) {
  const S = k.sink; if (S.n++ === 0) playSound('splash'); k.v = 0;
  const x = k.x + Math.cos(S.hd) * 0.012 * (1 - S.n / SINK_STEPS), y = k.y + Math.sin(S.hd) * 0.012 * (1 - S.n / SINK_STEPS), t = { x: Math.round(x), y: Math.round(y) }; if (inMap(t.x, t.y) && solid(t.x, t.y) === 'voda') { k.x = x; k.y = y; }
  if (S.n > 20 && S.n % 12 === 0) playSound('bubble');
  if (S.n >= SINK_STEPS) destroyVehicle(k, { text: '🌊 <b>' + vehName(k) + '</b> se potopilo.', sound: 'bubble', pop: '🌊 potopeno' });
  return true;
}

// ---- krok řízení ----
// Stojí vozidlo v zastávce (nebo v depu), kam jede? Vlak musí dojet na konec nástupiště, nebo tam být i s posledním vagónem.
function inPlace(k, goal) {
  const t = tileOf(k); if (!goal || !belongs(goal, t.x, t.y)) return false;
  return !isTrain(k) || !k.path.length || (k.path.length === 1 && Math.hypot(k.path[0].x - k.x, k.path[0].y - k.y) < 0.6) || trainPoints(k).every(p => belongs(goal, Math.round(p.x), Math.round(p.y)));
}
// Zastavení v zastávce: true = nakládku, vykládku i depo teď udělá stepTruck jako vždy.
function serve(k, go) {
  const D = k.drive; let goal = goalOf(k); const t = tileOf(k), done = D.done && stationById(D.done); D.serve = false; if (!done || !belongs(done, t.x, t.y)) D.done = null;
  if (k.v > 0) return false;
  if (D.free && k.job && goal !== k.home) return false;   // jede se zakázkou, zastávky trasy si nevšímá
  if (D.free && goal !== k.home && !inPlace(k, goal) && !go) {   // při úplné kontrole smí hráč obsloužit zastávky trasy v libovolném pořadí
    const i = ordersOf(k).findIndex(o => { const s = stationById(o.id); return s && s.id !== D.done && belongs(s, t.x, t.y); }); if (i >= 0) { k.oi = i; k.at = null; k.wait = 0; goal = goalOf(k); }
  }
  if ((goal && goal.tile) || !inPlace(k, goal)) return false;
  D.hold = go ? (D.hold || 0) + 1 : 0;
  if (D.hold < LEAVE || (goal === k.home && !D.free)) { D.serve = true; D.red = null; D.done = goal === k.home ? null : goal.id; k.path = []; return true; }
  if (goal !== k.home && (!D.free || k.at === goal.id || k.load > 0)) { k.at = null; k.ldw = 0; advance(k); }   // odjezd dřív, než je naloženo: jede se na další zastávku
  k.wait = 0; return false;
}
const redOf = r => r < Infinity ? r : null;
// Jeden krok řízení, návratu nebo potápění, volá stepTruck před pohybem. true = hotovo, stepTruck už s vozidlem nic nedělá.
export function driveStep(k) {
  if (k.boat) return boatStep(k); if (k.sink) return sinkStep(k);
  if (trainHit(k)) return true;
  if (k.dead) { k.v = 0; return true; }
  if (k.broken > 0) { if (k.drive) k.drive.sv = 0; return false; }
  if (k.back) return inPipe(k, backStep);
  const D = k.drive; if (D.free) return inPipe(k, freeStep);
  if (!k.path.length && inPlace(k, goalOf(k))) k.v = 0;   // dojelo na konec trasy
  const go = !!D.gas && !D.brake;
  if (serve(k, go) || !k.path.length) return false;   // bez cesty: nakládá, čeká, nebo mu ji stepTruck najde
  if (!go && !(k.v > 0)) { k.v = 0; k.queue = k.gate = k.sigWait = 0; k.gateQ = false; D.guard = false; D.red = isTrain(k) ? redOf(redAhead(k, Math.hypot(k.path[0].x - k.x, k.path[0].y - k.y), 8)) : null; return true; }
  return false;
}
// Rychlost pro další krok podle pedálů (volá motion.js). lim = nejvyšší bezpečná rychlost (závory, kolona, zastávka, u vlaku červená), a = zrychlení, b = běžné brzdění.
export function handSpeed(k, q) {
  const D = k.drive, lim = D.gas && !D.brake ? Math.max(q.lim, q.creep) : q.lim; D.red = redOf(q.red);
  D.guard = q.v > lim + 1e-9 && lim < q.sp;   // brzdí za hráče: záchranná brzda auta, zabezpečovač vlaku
  if (D.brake) return Math.max(0, Math.min(Math.max(lim, q.v - 2 * q.b), q.v - q.b));
  if (q.v > lim) return Math.max(lim, q.v - 2 * q.b);
  return D.gas ? Math.min(lim, q.v + q.a) : Math.max(0, q.v - q.b * (isTrain(k) ? 0.04 : 0.1));   // bez plynu dojíždí setrvačností, vlak mnohem dál
}
// Úplná kontrola: auto jako „bicykl“ (přední kola natočená o wh, zadní jdou za nimi). Překážka a jiné vozidlo ho zastaví, ve vodě se potopí.
function freeStep(k) {
  const D = k.drive, hand = !!D.hand, gas = !!D.gas && !D.brake && !hand; if (!(k.v > 0)) D.sv = D.sl = 0;
  if (!D.brake) D.bh = 0; else if (D.sv > 0) D.bh = 1;   // couvá se až dalším sešlápnutím brzdy: brzdění do zastavení samo nepřejde do couvání
  if (serve(k, gas || (D.brake && !D.bh && !hand))) return false;
  const wet = tyreGrip(), full = haul(k), hold = wet * (1 - HEAVY * Math.min(1, full.load / full.cap));   // kolik drží pneumatiky: počasí a váha nákladu (ta zpomaluje i rozjezd a brzdění, viz motionOf)
  k.path = []; const t = tileOf(k), sg = D.sv < 0 ? -1 : 1, F = forces(k, Math.abs(D.sv)), top = F.top, a = F.a * (0.4 + 0.6 * wet), b = F.b * (0.3 + 0.7 * wet), paved = isPassable(t.x, t.y) || onBendRoad(k.x, k.y), g = (isPassable(t.x, t.y) || !paved ? ground(k, t.x, t.y) : roadGrip()) * evForce(k), max = top * g * uphill(k, Math.cos(D.hd) * sg, Math.sin(D.hd) * sg);
  const H = handling(k), air = D.up > 0; D.wh += clamp(clamp(D.steer || 0, 1) * WHEEL / (1 + H.speed * Math.abs(D.sv) / top) - D.wh, H.step);
  let v = D.sv;
  if (air) v = D.sv; else if (hand) v = v > 0 ? Math.max(0, v - b * (D.brake ? 1.2 : HAND.brake) + (D.gas && !D.brake && Math.abs(D.sl || 0) > SLIP ? a * HAND.gas : 0)) : Math.min(0, v + b);
  else if (v > max) v = Math.max(max, v - 2 * b); else if (gas) v = v < 0 ? Math.min(0, v + b) : Math.min(max, v + a);
  else if (D.brake) v = v > 0 ? Math.max(0, v - b) : D.bh ? 0 : Math.max(-max * REVERSE, v - a * 0.6);
  else v = v > 0 ? Math.max(0, v - b * (paved ? 0.1 : 0.4)) : Math.min(0, v + b * 0.4);
  if (!v) { D.sv = k.v = D.sl = D.yr = D.up = D.gd = 0; delete D.gh; return true; }
  // Dráha se smí stáčet nejvýš o grip. Na suchu se příď stáčí stejně (auto drží), na kluzkém a s ruční brzdou rychleji: rozdíl je smyk D.sl, který se srovná, až pneumatiky chytí.
  const grip = (paved ? GRIP : k.off ? GRIP * 0.8 : GRIP_OFF) * H.grip * hold / Math.abs(v), want = v * Math.tan(D.wh) / (lenOf(k) * (isBus(k) ? 0.58 : 0.55)), turned = WHEEL / (1 + H.speed * Math.abs(v) / top);
  // Ruční brzda utrhne záď: auto se stočí za natočenými koly mnohem rychleji, než se ohýbá dráha. D.yr = stáčení navíc, po uvolnění dozní. Delší vozidlo se stáčí líněji.
  const kick = hand && v > 0 ? D.wh / turned * HAND.yaw * Math.min(1, v / (top * 0.35)) * Math.max(0.5, Math.min(1, 0.4 / lenOf(k))) : 0; D.yr = (D.yr || 0) + clamp(kick - (D.yr || 0), HAND.swing); if (Math.abs(D.yr) < 1e-4) D.yr = 0;
  const w = air ? 0 : clamp(want, grip * (1 + (1 - wet) * SLIDE)) + D.yr;   // ve vzduchu se zatočit nedá
  const s0 = D.sl || 0, bend = clamp(s0 + w, hand ? grip * HAND.side : D.hb ? Math.max(grip, HAND.back) : grip), sl = clamp(s0 + w - bend, 1.3); if (sl) v -= Math.sign(v) * Math.min(Math.abs(v), GRIP * hold * (hand ? HAND.drag : 0.6) * Math.abs(Math.sin(sl)));   // jízda bokem brzdí
  D.hb = hand || (D.hb && sl) ? 1 : 0;   // smyk začala ruční brzda
  const hd = wrap(D.hd + w), go = D.hd + w / 2 - (s0 + sl) / 2, x = k.x + Math.cos(go) * v, y = k.y + Math.sin(go) * v; if (Math.abs(sl) > SLIP && Math.abs(v) > top * 0.25 && (D.sk = (D.sk || 0) + 1) % 6 === 1) playSound('skid');
  const n = { x: Math.round(x), y: Math.round(y) }; if (between(t, n) === 'voda' && solid(n.x, n.y) === 'voda') { k.x = x; k.y = y; k.sink = { n: 0, hd, sp: D.sp }; delete k.drive; k.v = 0; k.wait = 0; return true; }
  const c1 = corners(k, k.x, k.y, D.hd).n, all = bodies(k), d1 = touching(k, all, k.x, k.y, D.hd).d, j1 = jammed(k, k.x, k.y, D.hd).d, at = (x, y) => hard(k, x, y);
  const test = (px, py, ph) => { const r = between(t, { x: Math.round(px), y: Math.round(py) }, at); if (r) return [r]; const w = jammed(k, px, py, ph); if (w.d > j1 + 1e-9) return [w.why]; const c = corners(k, px, py, ph); if (c.n > c1) return [c.why]; const h = touching(k, all, px, py, ph); return h.v && h.d < d1 - 1e-9 ? ['vozidlo', h.v] : null; };   // od překážky i vozidla jde odjet vždy
  const block = test(x, y, hd), u0 = Math.abs(v) / top;
  if (block && u0 <= HIT_FREE && (v < 0 || (D.steer && !block[1]))) {   // při couvání, nebo se zatočenými koly, se pomalé auto podél překážky protáhne: kousek uhne do strany nebo se pootočí, aby se u zdi nikdy nezaseklo
    const c = Math.cos(D.hd), s = Math.sin(D.hd);
    for (const e of SLIP_BY) for (const r of SLIP_TURN) { const px = k.x + Math.cos(go) * v - s * e, py = k.y + Math.sin(go) * v + c * e, ph = wrap(D.hd + r); if (test(px, py, ph)) continue; k.x = px; k.y = py; D.hd = ph; D.sv = v * 0.9; D.sl = D.yr = 0; k.v = Math.abs(D.sv); D.hit = block[0]; k.face = faceOf(ph); moved(k, D, t, k.v); return true; }
  }
  if (block) {   // dojede až k překážce (zbytek kroku se půlí), aby se příště nerozjížděl do mezery
    for (let i = 1, s = 0; i < 6; i++) { const q = s + 0.5 ** i, r = [k.x + (x - k.x) * (q - s) / (1 - s), k.y + (y - k.y) * (q - s) / (1 - s), D.hd]; if (!test(...r)) { [k.x, k.y] = r; s = q; } }
    const u = Math.abs(v) / top; D.sv = k.v = D.sl = D.up = D.gd = 0; delete D.gh; bump(k, block[0], u, block[1]); return true;
  }
  if (n.x !== t.x || n.y !== t.y) for (const q of [t, n]) if (isCrossing(q.x, q.y) && gateDown(q.x, q.y) > 0.5 && !gateBroken(q.x, q.y) && (crossingRailAxis(q.x, q.y) === 'x') === (n.x === t.x)) {   // prorazil spuštěné závory
    breakGates(q.x, q.y); hurt(k, HIT_GATE); D.bumps = (D.bumps || 0) + 1; D.force = 0.5; v *= 0.5; break;
  }
  k.x = x; k.y = y; D.hd = hd; D.sv = v; D.sl = sl; k.v = Math.abs(v); D.hit = null; k.face = faceOf(hd); if (H === SPORT && !pipe) hop(k, D, top); else D.up = 0; moved(k, D, t, k.v); return true;
}

// ---- návrat na trasu ----
const key = (x, y) => y * 4096 + x;
// Cesta terénem na nejbližší silnici, odkud se dá dojet do cíle goal: { path: body, nav: pole po silnici }, nebo null. Kolejím se vyhne, jde-li to; do vody nikdy.
export function wayBack(k, goal = goalOf(k)) {
  if (!goal) return null;
  if (goal.tile) { const any = { has: n => isPassable(n % 4096, Math.floor(n / 4096)) && !state.bld[Math.floor(n / 4096)][n % 4096] }; return search(k, goal, any, false) || search(k, goal, any, true); }   // bez trasy: stačí nejbližší silnice
  const roads = new Set(), q = [], add = (x, y) => { if (!roads.has(key(x, y))) { roads.add(key(x, y)); q.push([x, y]); } };
  for (let y = goal.y; y < goal.y + 3; y++) for (let x = goal.x; x < goal.x + 3; x++) if (belongs(goal, x, y)) add(x, y);
  for (let i = 0; i < q.length; i++) for (const [dx, dy] of FACE) if (link(q[i][0], q[i][1], dx, dy)) add(q[i][0] + dx, q[i][1] + dy);   // silnice spojené s cílem
  return search(k, goal, roads, false) || search(k, goal, roads, true);
}
function search(k, goal, roads, overTracks) {
  const s = tileOf(k), prev = new Map([[key(s.x, s.y), null]]), l = [s], c0 = Math.cos(headingOf(k)), s0 = Math.sin(headingOf(k));
  for (let i = 0; i < l.length; i++) {
    const c = l[i];
    if (roads.has(key(c.x, c.y)) && !(pipe && deepAt(c.x, c.y)) && (state.bld[c.y][c.x] !== B.DEPOT || belongs(goal, c.x, c.y) || !i)) {
      const nav = navFrom(c, goal), ax = laneAxis(c.x, c.y); if (nav) {
        const f = nav[0] ? [nav[0].x - c.x, nav[0].y - c.y] : ax === 'x' ? [c0 < 0 ? -1 : 1, 0] : ax === 'y' ? [0, s0 < 0 ? -1 : 1] : FACE[k.face || 0], path = [];
        for (let p = c; p && (p !== s || p === c); p = prev.get(key(p.x, p.y))) path.unshift({ x: p.x, y: p.y });
        path[path.length - 1] = { x: c.x - f[1] * LANE, y: c.y + f[0] * LANE }; return { path, nav, end: { x: c.x, y: c.y }, face: FACE.findIndex(d => d[0] === f[0] && d[1] === f[1]) };   // najede rovnou do svého pruhu
      }
    }
    for (const [dx, dy] of FACE) { const x = c.x + dx, y = c.y + dy; if (inMap(x, y) && !prev.has(key(x, y)) && !barrier(c.x, c.y, x, y, inYard(c.x, c.y) ? over : solid) && (overTracks || onTrack(c.x, c.y) || !onTrack(x, y))) { prev.set(key(x, y), c); l.push({ x, y }); } }
  }
  return null;
}
const goalKey = k => { const g = goalOf(k); return g ? g.x + ',' + g.y : ''; };
const rejoin = k => inPipe(k, comeBack);
function comeBack(k) {
  const t = tileOf(k), o = k.back || k.drive || {}, w = k.dead ? null : wayBack(k); k.back = { hd: headingOf(k), dst: o.dst || 0, to: goalKey(k), wait: 200, risk: onTrack(t.x, t.y), path: null, ...w }; k.path = []; return !!w;
}
export const parkedOut = k => !!(k.back && k.back.park);   // stojí mimo silnici, protože ho tam hráč zaparkoval
export const backLost = k => !!k.dead || (!!k.back && !k.back.path && !k.back.park);   // stojí mimo silnici a nemá kudy, nebo je nepojízdné
// Jede k poli (x, y) na kolejích vlak? Auto, které se vrací, na něj počká.
const trainNear = (x, y) => state.trucks.some(v => v.out && isTrain(v) && (trainPoints(v).some(p => Math.hypot(p.x - x, p.y - y) < 1.6) || (v.v > 0 && (v.path || []).slice(0, 14).some(p => p.x === x && p.y === y))));
function backStep(k) {
  let R = k.back; if (R.park && !k.returning && !k.service) { k.v = 0; return true; } if (R.to !== goalKey(k) || (!R.path && --R.wait <= 0)) { rejoin(k); R = k.back; }   // změnila se trasa, nebo zkouší cestu znovu (hráč mohl postavit silnici)
  if (!R.path) { k.v = 0; return true; }
  const g = R.path[0], dx = g.x - k.x, dy = g.y - k.y, d = Math.hypot(dx, dy), t = tileOf(k), { a, b, top } = forces(k, k.v || 0), last = R.path.length === 1;
  if (d < 0.02 || (last && d <= k.v)) {
    if (!last) { R.path.shift(); return true; }
    const da = wrap(R.face * Math.PI / 2 - R.hd); if (Math.abs(da) > 0.12) { R.hd = wrap(R.hd + clamp(da, 0.1)); k.v = 0; k.face = faceOf(R.hd); return true; }   // dorovná směr
    k.x = R.end.x; k.y = R.end.y; k.face = R.face; k.path = R.nav.every(p => isPassable(p.x, p.y)) ? R.nav : []; k.wait = 0; delete k.back; return true;
  }
  const want = Math.atan2(dy, dx); R.hd = wrap(R.hd + clamp(wrap(want - R.hd), 0.1)); k.face = faceOf(R.hd);
  const lim = top * ground(k, t.x, t.y) * uphill(k, dx / d, dy / d) * Math.max(0.12, Math.cos(wrap(want - R.hd))) * (last ? Math.min(1, 0.3 + d) : 1); k.v = k.v > lim ? Math.max(lim, k.v - 2 * b) : Math.min(lim, (k.v || 0) + a);
  const s = Math.min(k.v, d), x = k.x + dx / d * s, y = k.y + dy / d * s, n = { x: Math.round(x), y: Math.round(y) }, tracks = onTrack(n.x, n.y);
  if (tracks && !onTrack(t.x, t.y) && trainNear(n.x, n.y)) { k.v = 0; return true; }
  if (between(t, n)) { k.v = 0; if (!rejoin(k)) lostNote(k); return true; }   // mezitím tam něco vyrostlo nebo silnice zmizela
  k.x = x; k.y = y; if (!tracks) R.risk = false; if (!last && Math.hypot(g.x - x, g.y - y) < 0.1) R.path.shift(); moved(k, R, t, s); return true;
}
const lostNote = k => { if (!k.dead) notify('🧭 <b>' + vehName(k) + '</b> stojí mimo silnici a nevede odtud cesta k další zastávce. Postav k němu silnici, nebo ho v jeho panelu odtáhni do depa.'); };
// Cíl vozidla se změnil (odvolání do depa, servis), zatímco ho řídí hráč nebo se vrací.
export function newGoal(k) { if (k.drive) handOver(k); else if (k.back) rejoin(k); }
// Odtah do depa za poplatek: pro auto, odkud nevede cesta, nebo nepojízdné. Cestující vystoupí bez placení jako při každém návratu do depa.
export function towHome(k) {
  if (k.drive) giveTime(k); spend(COST.service, k.x, k.y, false, 'service'); k.costs = (k.costs || 0) + COST.service; ['drive', 'back', 'dead'].forEach(f => delete k[f]); if (isPax(k)) k.load = 0;
  Object.assign(k, { x: k.home.x, y: k.home.y, v: 0, path: [], wait: 0, at: null, out: false, returning: false, service: false, noRoute: false, broken: 0 }); state.hudDirty = true; state.redraw = true; return vehName(k) + ' odtaženo do depa za ' + COST.service + ' ' + czk() + '.';
}

// ---- parkování ----
// Smí tu auto zůstat bez řidiče? Jen když celé stojí mimo silnici, zastávku i koleje, aby nikomu nepřekáželo.
export function canPark(k) {
  if (!k.drive || !k.drive.free || k.v > 0 || k.returning || k.service) return false; const c = Math.cos(k.drive.hd), s = Math.sin(k.drive.hd), h = lenOf(k) / 2, w = 0.11;
  return [[0, 0], [h, w], [h, -w], [-h, w], [-h, -w]].every(([u, v]) => { const x = Math.round(k.x + c * u - s * v), y = Math.round(k.y + s * u + c * v); return !inMap(x, y) || (!isPassable(x, y) && !onTrack(x, y)); });
}
export function park(k) { giveTime(k); if (k.fun) { leaveHere(k, k.drive.hd); delete k.drive; state.hudDirty = true; return; } k.back = { hd: k.drive.hd, path: null, to: '', wait: 0, risk: false, park: true }; k.path = []; k.v = 0; delete k.drive; state.hudDirty = true; }
// Zaparkované auto si vyzvedne řidič firmy a jede dál po trase (z panelu vozidla).
export function callDriver(k) { if (!parkedOut(k)) return ''; const ok = rejoin(k); if (!ok) lostNote(k); state.hudDirty = true; return ok ? '👤 Pro <b>' + vehName(k) + '</b> přišel řidič a jede dál.' : ''; }

// ---- ovládání ----
export const canDrive = k => !k.fun && !k.co && !isPlane(k) && !k.heli && !k.ship && k.out && !k.rev && !k.back && !k.sink && !k.dead;   // vlak, který právě couvá do výhybny, nejdřív dojede
export const canFree = k => !k.co && !isPlane(k) && !k.heli && !k.ship && !isTrain(k) && k.out && !k.sink && !k.dead;
const giveTime = k => { if (k.drive.sp >= 0) state.speedIndex = k.drive.sp; };
export const begin = k => { state.trucks.forEach(t => { if (t !== k && t.drive) handOver(t); }); if (!k.drive) { k.drive = { gas: 0, brake: 0, steer: 0, sp: state.speedIndex }; state.speedIndex = 0; } state.hudDirty = true; };   // řídí se při rychlosti hry ×1
export function takeOver(k) { if (!canDrive(k)) return false; begin(k); return true; }
export function takeFree(k) {
  if (!canFree(k)) return false; if (k.drive && k.drive.free) return true;
  const off = offRoad(k), { x, y, hd } = seenAt(k); begin(k);
  if (!off) { k.x = x; k.y = y; delete k.side; delete k.pass; }
  delete k.back; Object.assign(k.drive, { free: true, hd: wrap(hd), wh: 0, sv: k.v || 0, sl: 0, hand: 0, done: null, bh: 1 }); Object.assign(k, { path: [], rot: 0, queue: 0, gate: 0, gateQ: false, noRoute: false, resv: null }); return true;
}
export function setPedals(k, gas, brake, steer = 0, hand = 0) { if (k.drive) { k.drive.hand = hand ? 1 : 0; k.drive.gas = gas ? 1 : 0; k.drive.brake = brake ? 1 : 0; k.drive.steer = steer; } }
// Vozidlo si vezme zpátky řidič. Vrací false, když z místa nevede cesta k zastávce (auto tam počká, viz backStep).
export function handOver(k, force) {   // force = po načtení hry
  if (k.drive && k.drive.fly) return flyOver(k, force); if (k.fun) { if (k.drive) sendHome(k); return true; }   // osobní auto se vrátí do garáže
  const D = k.drive; if (!D) return true; let ok = true; giveTime(k); if (D.free) ok = rejoin(k); delete k.drive; state.hudDirty = true; if (!ok) lostNote(k); return ok;
}
// Údaje pro obrazovku (jen čte): vzdálenosti v polích, turn = kterým směrem od čela auta leží cíl (rad), water = jak daleko před autem je voda, slip = auto je ve smyku, slick = silnice klouže.
export function driveInfo(k) {
  const D = k.drive || {}, goal = goalOf(k), g = k.path[0], t = tileOf(k), off = offRoad(k), out = { name: goal && !goal.tile ? goal.name || 'depo' : null, serve: !!D.serve, here: !!goal && belongs(goal, t.x, t.y), red: D.red ?? null, guard: !!D.guard, gate: null, dist: null, turn: null, water: null, hit: D.hit || null, cond: Math.round(k.cond ?? 100), slip: Math.abs(D.sl || 0) > SLIP && k.v > 0, slick: !!D.free && tyreGrip() < 0.82, rails: off && !k.boat && onTrack(t.x, t.y) && !isCrossing(t.x, t.y) };
  if (off && k.boat) return Object.assign(out, { slip: false, slick: false });
  if (off) {
    const h = headingOf(k); if (k.job && k.drive) { const p = jobSpot(k); Object.assign(out, { name: placeOf(p), here: atSpot(k), dist: Math.hypot(p.x - k.x, p.y - k.y), turn: wrap(Math.atan2(p.y - k.y, p.x - k.x) - h) }); } else if (goal) { out.dist = Math.hypot(goal.x - k.x, goal.y - k.y); out.turn = wrap(Math.atan2(goal.y - k.y, goal.x - k.x) - h); }
    for (let s = 0.4, a = t; s < 6; s += 0.3) { const n = { x: Math.round(k.x + Math.cos(h) * s), y: Math.round(k.y + Math.sin(h) * s) }, r = between(a, n); if (r) { if (r === 'voda') out.water = s; break; } a = n; }
    return out;
  }
  if (!g) return out;
  let s = Math.hypot(g.x - k.x, g.y - k.y); for (let i = 0; i < k.path.length; i++) { const p = k.path[i], n = k.path[i + 1]; if (!isTrain(k) && out.gate === null && gateClosed(p.x, p.y)) out.gate = s; if (n) s += Math.hypot(n.x - p.x, n.y - p.y); }
  out.dist = s; return out;
}
