// Garáž v sídle firmy: osobní auta jen pro zábavu. Simulace, nezná obrazovku (panel: garageui.js, přivolání panáčkem: lab/world3d/walkui.js).
// state.firm.garage = { own: [id koupených aut z cars.js], paint: { id: barva od hráče, chybí = původní lak } }. Auto je ve světě (state.trucks, k.fun = true) jen po dobu jízdy a chůze, vždy nejvýš jedno. Do uložené hry se nedává (saves.js), v garáži zůstává.
// Nemá trasu, neplatí se za něj provoz a neopotřebovává se. Rozbité, utopené nebo opuštěné auto se samo vrátí do garáže.
import { czk } from './currency.js';
import { state, notify } from './state.js';
import { CARS, BOATS } from './cars.js';
import { boatSpot, nearestWater, pierSpot, pierAt } from './lodka.js';
import { foot } from './walk.js';
import { priceOf } from './config.js';
import { inMap, isPassable, laneAxis, roadJoined, rawCorners } from './world.js';
import { currentYear, LANE, lenOf } from './trucks.js';
import { solid, barrier, takeFree } from './drive.js';
import { spend } from './buildings.js';

export const FUN_ID = -1, ON_ROAD = 600;   // číslo auta z garáže; za kolik kroků (30 s) zmizí auto nechané na silnici nebo na kolejích, aby nestálo v cestě
const garage = () => state.firm.garage || (state.firm.garage = { own: [] });
export const ownCars = () => CARS.filter(c => state.firm && state.firm.garage && (state.firm.garage.own || []).includes(c.id));
export const ownBoats = () => BOATS.filter(c => state.firm && state.firm.garage && (state.firm.garage.own || []).includes(c.id));
export const boatsOnSale = () => BOATS.filter(c => currentYear() >= c.from);
export const carsOnSale = () => CARS.filter(c => !c.gift && currentYear() >= c.from);
export const nextCar = () => CARS.filter(c => !c.gift && currentYear() < c.from).sort((a, b) => a.from - b.from)[0] || null;
// Lak auta: hráč si ho mění zdarma, null = původní.
export const carPaint = id => (state.firm && state.firm.garage && state.firm.garage.paint || {})[id] || null;
export function paintCar(id, color) { const g = garage(), p = g.paint || (g.paint = {}); if (/^#[0-9a-f]{6}$/i.test(color || '')) p[id] = color; else delete p[id]; state.redraw = true; }
export const carPrice = c => priceOf(c.cost);
export const funCar = () => state.trucks.find(k => k.fun) || null;
// Koupí auto do sbírky. Vrací text chyby, nebo '' při úspěchu.
export function buyCar(id) {
  const c = [...carsOnSale(), ...boatsOnSale()].find(q => q.id === id), hq = state.firm.hq; if (!hq) return 'Garáž je v sídle firmy, nejdřív ho postav.'; if (!c) return 'Tohle se ještě neprodává.'; if (owned(id)) return (c.boat ? 'Tuhle loďku' : 'Tohle auto') + ' už v garáži máš.';
  const p = carPrice(c); if (state.money < p) return 'Nemáš dost peněz, ' + c.name + ' stojí ' + p.toLocaleString('cs-CZ') + ' ' + czk() + '.';
  garage().own.push(id); spend(p, hq.x, hq.y, false, 'vehicles'); return '';
}
// Auto zpátky do garáže. Řídil-li ho hráč, vrátí se rychlost hry.
export function sendHome(k = funCar()) {
  if (!k || !k.fun) return; if (k.drive && k.drive.sp >= 0) state.speedIndex = k.drive.sp; state.trucks = state.trucks.filter(t => t !== k); if (state.truckSel === k) state.truckSel = null;
  k.out = false; k.v = 0; k.path = []; delete k.drive; delete k.back; delete k.sink; state.hudDirty = true;
}

// ---- kam auto postavit ----
// Kudy vede silnice na poli (x, y): 'x', 'y', nebo null (křižovatka, zatáčka, samotné pole). Obyčejná silnice laneAxis nemá, pozná se podle sousedů.
const roadAxis = (x, y) => { const a = laneAxis(x, y); if (a === 'x' || a === 'y') return a; const n = (i, j) => roadJoined(x, y, i, j), h = n(1, 0) || n(-1, 0), v = n(0, 1) || n(0, -1); return h === v ? null : h ? 'x' : 'y'; };
const tile = (x, y) => [Math.round(x), Math.round(y)], onTrack = (x, y) => inMap(x, y) && !!state.rail[y][x];
// Vejde se tam celé? road = smí stát i na silnici.
function fits(x, y, hd, h, road) {
  const c = Math.cos(hd), s = Math.sin(hd), [tx, ty] = tile(x, y);
  for (const [u, w] of [[0, 0], [h, 0.11], [h, -0.11], [-h, 0.11], [-h, -0.11]]) {
    const [a, b] = tile(x + c * u - s * w, y + s * u + c * w); if (solid(a, b) || onTrack(a, b) || state.bld[b][a] || state.bridge[b][a] || state.tunnel[b][a] || (isPassable(a, b) && !road)) return false;
    if ((a !== tx || b !== ty) && (a === tx || b === ty ? barrier(tx, ty, a, b) : true)) return false;
  }
  const q = rawCorners(tx, ty); if (Math.max(...q) - Math.min(...q) > 1) return false;
  return !state.trucks.some(k => k.out && !k.air && !k.heli && !k.ship && !k.boat && (k.type === 'train' ? Math.abs(k.x - x) < 1.2 && Math.abs(k.y - y) < 1.2 : Math.hypot(k.x - x, k.y - y) < h + lenOf(k) / 2 + 0.2));
}
// Dá se dojít z pole hráče na pole auta? (sousední pole, nebo totéž)
const reach = (ax, ay, x, y) => { const [a, b] = tile(ax, ay), [c, d] = tile(x, y); return Math.abs(a - c) + Math.abs(b - d) < 2 && (a === c && b === d || !barrier(a, b, c, d)); };
// Místo u bodu (x, y): nejdřív mimo silnici, pak u kraje silnice. hd = kam se dívá hráč.
function spotNear(x, y, hd, h) {
  // šikmo před hráčem, ať na auto vidí
  for (const d of [0.42, 0.6, 0.8, 1, 0.3]) for (const i of [2, -2, 1, -1, 3, -3, 0, 4, -4, 5, -5, 6]) { const a = hd + i * Math.PI / 6, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (!reach(x, y, px, py)) continue; for (const r of [hd, hd + Math.PI / 2, hd + Math.PI / 4]) if (fits(px, py, r, h, false)) return { x: px, y: py, hd: r }; }
  const [tx, ty] = tile(x, y); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const a = tx + dx, b = ty + dy; if (!inMap(a, b) || !isPassable(a, b) || !reach(x, y, a, b)) continue; const ax = roadAxis(a, b); if (!ax) continue;
    for (const f of [0, 1]) { const r = (ax === 'x' ? 0 : Math.PI / 2) + f * Math.PI, px = a - Math.sin(r) * LANE, py = b + Math.cos(r) * LANE; if (fits(px, py, r, h, true)) return { x: px, y: py, hd: r }; }
  }
  return null;
}
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
function put(c, s) {
  const k = { id: FUN_ID, fun: true, type: 'truck', cargo: 'wood', model: c.id, x: s.x, y: s.y, v: 0, face: ((Math.round(s.hd / (Math.PI / 2)) % 4) + 4) % 4, path: [], wait: 0, load: 0, orders: [], oi: 0, out: true, returning: false, home: { x: -9, y: -9 }, built: state.day, price: 0, odo: 0, driven: 0, earned: 0, costs: 0, cond: 100, broken: 0, breaks: 0, service: false }; if (c.boat) k.boat = true; if (c.off) k.off = true;
  leaveHere(k, wrap(s.hd)); state.trucks.push(k); state.hudDirty = true; return k;
}
// Auto stojí bez řidiče tam, kde je.
export function leaveHere(k, hd) { const [x, y] = tile(k.x, k.y), track = onTrack(x, y); if (k.boat) { k.back = { hd, path: null, to: '', wait: 0, risk: false, park: true, left: null }; k.path = []; k.v = 0; return; } k.back = { hd, path: null, to: '', wait: 0, risk: track, park: true, left: track || (inMap(x, y) && isPassable(x, y)) ? 0 : null }; k.path = []; k.v = 0; }
const owned = id => [...ownCars(), ...ownBoats()].find(c => c.id === id);
// Místo na vodě pro loďku u hráče (z břehu i z vody), nebo null.
const boatNear = (W, c) => boatSpot(W.x, W.y, W.hd, c.len / 24, (a, b, x, y) => foot(a, b, x, y, W.swim && Math.round(W.x) === a && Math.round(W.y) === b));
export const byWater = () => !!state.walk && ownBoats().some(c => boatNear(state.walk, c) || pierSpot(state.walk.x, state.walk.y, c.len / 24));
// Panáček si auto přivolá k sobě. Předchozí auto z garáže se vrátí. Vrací vozidlo, nebo null (není tu místo).
export function callCar(id) {
  const c = owned(id), W = state.walk; if (!c || !W) return null; const old = funCar(), s = old && W.hail === old ? null : (() => { const l = state.trucks; if (old) state.trucks = l.filter(k => k !== old); const q = c.boat ? pierAt(W.x, W.y, 0.3) && pierSpot(W.x, W.y, c.len / 24) || boatNear(W, c) || pierSpot(W.x, W.y, c.len / 24) : spotNear(W.x, W.y, W.hd, c.len / 24); state.trucks = l; return q; })();
  if (!s) return null; sendHome(old); return put(c, s);
}
// Výjezd z garáže: nejbližší rovné pole silnice u sídla q (nejvýš GATE polí daleko), v pruhu blíž k sídlu. null = žádná silnice poblíž nebo na ní není volno.
const GATE = 10;
function gateSpot(q, h) {
  const l = [], cx = q.x + 0.5, cy = q.y + 0.5; for (let y = q.y - GATE; y <= q.y + 1 + GATE; y++) for (let x = q.x - GATE; x <= q.x + 1 + GATE; x++) if (inMap(x, y) && isPassable(x, y) && roadAxis(x, y)) l.push({ x, y, d: Math.hypot(x - cx, y - cy) });
  for (const { x, y } of l.sort((a, b) => a.d - b.d)) {
    const flat = roadAxis(x, y) === 'x', near = flat ? (cy > y ? 0 : Math.PI) : (cx > x ? -Math.PI / 2 : Math.PI / 2);   // jezdí se vpravo
    for (const hd of [near, near + Math.PI]) { const px = x - Math.sin(hd) * LANE, py = y + Math.cos(hd) * LANE; if (fits(px, py, hd, h, true)) return { x: px, y: py, hd }; }
  }
  return null;
}
// Vyjede s autem od sídla, nejraději na silnici. Vrací vozidlo, které hráč rovnou řídí, nebo null.
export function startCar(id) {
  const c = owned(id), q = state.firm.hq; if (!c || !q) return null; sendHome();
  if (c.boat) { const s = nearestWater(q.x + 0.5, q.y + 0.5, c.len / 24); if (!s) return null; const k = put(c, s); takeFree(k); return k; }   // loďka vypluje na nejbližší vodě
  const g = gateSpot(q, c.len / 24); if (g) { const k = put(c, g); takeFree(k); return k; }
  for (let r = 1; r < 5; r++) for (let y = q.y - r; y <= q.y + 1 + r; y++) for (let x = q.x - r; x <= q.x + 1 + r; x++) {
    if (!inMap(x, y) || (y > q.y - r && y < q.y + 1 + r && x > q.x - r && x < q.x + 1 + r) || solid(x, y)) continue; const s = spotNear(x, y, Math.PI / 2, c.len / 24); if (!s) continue; const k = put(c, s); takeFree(k); notify('🚗 U sídla není volná silnice, auto vyjelo vedle něj. Přiveď k sídlu silnici do ' + GATE + ' polí a příště vyjede rovnou na ni.'); return k;
  }
  return null;
}
// Každý krok hry (z walkStep): auto nechané na silnici nebo na kolejích po chvíli odveze řidič.
export function funStep() {
  const k = funCar(); if (!k || !k.back || k.back.left == null || ++k.back.left < ON_ROAD) return;
  notify('🚗 <b>' + CARS.find(c => c.id === k.model).name + '</b> překážela v provozu, řidič ji odvezl do garáže.'); sendHome(k);
}
