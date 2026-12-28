// Nákladní linky soupeřů: kam se vyplatí vozit, místo pro nákladní zastávku u podniku a skutečný výsledek linky. Auta jezdí stejně jako autobusy (rivalbus.js), zboží berou ze skladu podniku a nic navíc nedostanou.
// Linka je ve f.lines s kind 'truck' a cargo. Konce l.a a l.b jsou texty: 'coal:12,34' = podnik na poli, 'm:3' = město číslo 3 (vykládka). Simulace, nezná obrazovku.
import { N, NY, B, SIZE, CARGO, INDUSTRY_TYPES, RATE, FREIGHT_DIST, DAY_TICKS, BUS_DWELL, nearOf, levelOf, priceOf } from './config.js';
import { state } from './state.js';
import { inMap, isFlat, freeArea, laneAxis, rectDist, boxOf, stationAtTile } from './world.js';
import { SOURCE, RATE_KEY, roadModel } from './trucks.js';
import { planStops, roadFits, commitLine } from './buildings.js';
import { doomed } from './zones.js';
import { forestNear } from './production.js';
import { workRate } from './power.js';
import { running } from './economy.js';

export const LOAD = { min: 14, max: 75, rating: 50, year: 0.6, stock: 40 };   // min / max = délka linky v polích, rating = od jakého hodnocení hráčovy zastávky k podniku nejde ani tvrdá firma, year = na kolik let musí zbývat dřevo nebo uhlí, stock = kolik hotového zboží musí ležet u továrny či pily
const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], SKIP = ['fuel', 'water'];   // palivo se jen dováží, voda má malý odbyt
export const isLoad = l => l.kind === 'truck' || l.kind === 'train';   // vozí zboží
// Konec nákladní linky: { m, key, x, y, name } podniku, { town, … } města, nebo null (podnik už nestojí).
export function placeOf(id) {
  const [key, at] = String(id).split(':'); if (key === 'm') { const t = state.towns.find(q => q.id === +at); return t ? { town: t, x: t.x, y: t.y, name: t.name } : null; }
  const m = (state.inds[key] || []).find(q => q.x + ',' + q.y === at), c = m && SIZE[INDUSTRY_TYPES[key].code] >> 1; return m ? { m, key, x: m.x + c, y: m.y + c, name: INDUSTRY_TYPES[key].name } : null;
}
const idOf = (key, m) => key + ':' + m.x + ',' + m.y, dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const loadName = l => CARGO[l.cargo].name + ': ' + ((placeOf(l.a) || {}).name || '?') + ' – ' + ((placeOf(l.b) || {}).name || '?');

// ---- zastávka u podniku ----
export const isTrainLine = l => l.kind === 'train';   // vlaky viz rivalrail.js
export const stopKey = (l, id) => (isTrainLine(l) ? 'v' : '') + id;   // pod jakým klíčem je zastávka konce id ve f.stops (nádraží a zastávka aut u téhož podniku jsou dvě různé věci)
const reaches = (p, x, y) => rectDist(x, y, 1, p.m.x, p.m.y, SIZE[INDUSTRY_TYPES[p.key].code]) <= nearOf(p.m);
const spots = (p, f) => { const r = nearOf(p.m), s = SIZE[INDUSTRY_TYPES[p.key].code], out = []; for (let y = p.m.y - r; y < p.m.y + s + r; y++) for (let x = p.m.x - r; x < p.m.x + s + r; x++) if (inMap(x, y) && x && y && x < N - 1 && y < NY - 1 && reaches(p, x, y) && f(x, y)) out.push({ x, y }); return out; };
const free = (x, y) => inMap(x, y) && isFlat(x, y) && freeArea(x, y, 1, true) && !doomed(x, y), plain = (x, y) => inMap(x, y) && state.road[y][x] && !state.bld[y][x] && !laneAxis(x, y), lone = (x, y) => !DIR.some(([i, j]) => inMap(x + i, y + j) && state.bld[y + j][x + i] && stationAtTile(x + i, y + j));
// Kolik silnic vede k poli: nejlepší je jediná. Přes zastávku mezi dvěma nespojenými silnicemi by si ostatní auta zkracovala cestu a zablokovala ji.
export const doors = (x, y) => DIR.filter(([i, j]) => inMap(x + i, y + j) && state.road[y + j][x + i]).length;
export function findLoadStop(p) { return spots(p, (x, y) => free(x, y) && lone(x, y) && DIR.some(([i, j]) => plain(x + i, y + j))).sort((p, q) => doors(p.x, p.y) - doors(q.x, q.y)).find(q => planStops(q, q, false).ok) || null; }
// U podniku nevede silnice: firma položí první dvě pole, zbytek dostaví trasa. Vrací true, když se povedlo.
export function buildSpur(p, to) {
  let best = null; for (const s of spots(p, (x, y) => free(x, y) && lone(x, y))) DIR.forEach(([i, j], d) => { const ax = d % 2 ? 'x' : 'y', x = s.x + i, y = s.y + j, [u, v] = DIR[(d + 1) % 4]; for (const k of [1, -1]) if (free(x, y) && free(x + u * k, y + v * k) && roadFits(x, y, ax) && roadFits(x + u * k, y + v * k, ax)) { const c = dist({ x: x + u * k, y: y + v * k }, to); if (!best || c < best.c) best = { c, a: { x, y }, b: { x: x + u * k, y: y + v * k } }; } });
  if (!best) return false; commitLine('road', best.a, best.b); return !!state.road[best.a.y][best.a.x];
}

// ---- výběr linky ----
const stockOf = (cargo, m) => (cargo === 'wood' ? state.bw[m.y][m.x] : m[SOURCE[cargo][2]]) || 0;
export const loadStock = l => { const p = placeOf(l.a); return p && p.m ? stockOf(l.cargo, p.m) : 0; };
const RAW = ['lumber', 'coal', 'quarry', 'farm', 'iron', 'hopyard', 'vineyard', 'sandpit'];
// Kolik kusů denně se dá odvážet; 0 = nemá cenu začínat.
function output(key, m, cargo) {
  const out = levelOf(m).out * workRate(m); if (!RAW.includes(key)) return stockOf(cargo, m) >= LOAD.stock ? out * 0.5 : 0;
  const left = key === 'lumber' ? forestNear(m).wood : key === 'coal' ? m.reserve : Infinity; return left > out * 360 * DAY_TICKS * LOAD.year ? out : 0;
}
// Vozí odtud zboží hráč? keen = tvrdá firma: vadí jí jen dobře obsloužený podnik.
function playerHere(key, m, cargo, keen) {
  const code = INDUSTRY_TYPES[key].code; return state.stations.some(s => { if (s.co || s.kind === 'pax' || s.air) return false; const q = boxOf(s); return rectDist(q.x, q.y, q.w, m.x, m.y, SIZE[code], q.h) <= nearOf(m) && (!keen || ((s.rt || {})[cargo] || {}).r >= LOAD.rating); });
}
export const tripsOf = (D, m) => 30 * DAY_TICKS * 20 / (D / m.speed + BUS_DWELL) / 2;   // jízd s nákladem za měsíc, zpátky se jede prázdná
export const priceFor = (cargo, D) => RATE[RATE_KEY[cargo] || cargo] * FREIGHT_DIST(D);
export function loadPlan(cargo, D, out, n, m) {
  const trips = tripsOf(D, m), tons = Math.min(out * 30 * DAY_TICKS * 0.8, n * m.cap * trips), R = running(), cost = priceOf(n * R.truck + n * trips * 2 * D * R.perTile + D / 20 * R.road); return { D, tons, cost, profit: Math.round(tons * priceFor(cargo, D) - cost) };
}
// Huť a pivovar potřebují dvě suroviny. Vozit jen jednu nemá smysl (sklad se zaplní a nic se neprodá): druhá už tam musí ležet, nebo ji tam někdo z firem vozí.
const TWO = { smelter: ['ore', 'coal'], brewery: ['hops', 'grain'] };
const fed = (key, m, cargo) => !TWO[key] || TWO[key].every(c => c === cargo || m[c] > 0 || state.rivals.firms.some(f => f.lines.some(l => l.cargo === c && l.b === idOf(key, m))));
// Odkud kam se dá vozit: [{ a, b, cargo, D, o }]; o = kolik kusů denně se dá odvážet, min a max = délka v polích.
export function loadPairs(keen, taken, min, max) {
  const out = [];
  for (const cargo in CARGO) {
    if (SKIP.includes(cargo)) continue; const C = CARGO[cargo], from = [].concat(C.from).filter(k => k !== 'border'), to = [].concat(C.to);
    for (const key of from) for (const s of state.inds[key] || []) {
      const a = idOf(key, s); if (taken(a) || playerHere(key, s, cargo, keen)) continue; const o = output(key, s, cargo); if (!o) continue; const p = placeOf(a);
      for (const t of to) for (const e of t === 'town' ? state.towns.filter(q => !q.castle && q.pop > 0) : state.inds[t] || []) {
        const b = t === 'town' ? 'm:' + e.id : idOf(t, e), D = dist(p, placeOf(b)); if (D >= min && D <= max && (t === 'town' || fed(t, e, cargo))) out.push({ a, b, cargo, D, o });
      }
    }
  }
  return out;
}
// Všechny možné linky aut s odhadem zisku; n = kolik aut na nich časem může jezdit (víc, než podnik uživí, se nepočítá).
export function loadOffers(keen, taken, max = 1) {
  const m = roadModel('truck');
  return loadPairs(keen, taken, LOAD.min, LOAD.max).map(q => { const n = Math.max(1, Math.min(max, Math.floor(q.o * 30 * DAY_TICKS * 0.8 / (m.cap * tripsOf(q.D, m))))); return { ...q, n, ...loadPlan(q.cargo, q.D, q.o, n, m) }; });
}
// Skutečný měsíc nákladní linky; r = lineMonth (rivalbus.js). Kolik kusů odvezla a jestli má auta navíc, nebo málo.
export function loadMonth(l, r) {
  if (isTrainLine(l)) return { tons: Math.round(r.income / priceFor(l.cargo, r.dist)), crowd: false, spare: false };   // na jednokolejce jezdí vždy jediný vlak
  const m = roadModel('truck'), D = r.dist, n = l.cars.length, jam = (l.jam || 0) > 2, tons = Math.round(r.income / priceFor(l.cargo, D)), left = loadStock(l); l.jam = 0; if (jam) l.most = Math.max(1, n - 1); return {   // most = víc aut se na linku nevejde, stála by ve frontě a zacpala silnici
     tons, crowd: left > 3 * m.cap && r.income > 0 && n < (l.most || 99), spare: n > 1 && jam || n > 1 && left < m.cap && tons < (n - 1) * m.cap * tripsOf(D, m) * 0.6 };
}
