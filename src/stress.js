// Zátěžová zkouška: na velké mapě rovnou postaví silnice, tratě, letiště a přístavy a rozjede na nich stovky vozidel hráče, aby bylo vidět, jak telefon zvládne plně rozehranou hru.
// Silnice a tratě hledá a staví stejný kód, kterým staví soupeř (rivalbuild.js), jen na účet hráče: firma bez čísla (id undefined) = stavby patří hráči. Simulace, nezná obrazovku.
// buildStress(kolik) je generátor: po každém kousku vrátí { text, part 0–1 }, takže stránka mezitím stihne překreslit ukazatel. Výsledek je ve state.stress = { want, n: { druh: počet } }; taková hra se sama neukládá.
import { N, NY, T, AIR, LOCOS } from './config.js';
import { state } from './state.js';
import { canPlace, startGhost, confirmGhost } from './buildings.js';
import { catchment } from './passengers.js';
import { buildDay, lineDepot } from './rivalbuild.js';
import { loadPairs } from './rivalcargo.js';
import { buyBus, buyCargo, buyTrain, buyPlane, buyShip, dispatchTruck, currentYear } from './trucks.js';
import { buyHeli } from './heli.js';
import { lakeAt } from './ships.js';
import { initRivals } from './rivals.js';
import { simStep } from './gameLoop.js';

export const STRESS = { year: 1985, sizes: [100, 250, 500], mix: { bus: 0.42, truck: 0.26, train: 0.12, plane: 0.08, ship: 0.06, heli: 0.06 } };
export const STRESS_NAMES = { bus: 'autobusy', truck: 'nákladní auta', train: 'vlaky', plane: 'letadla', ship: 'lodě', heli: 'vrtulníky' };
const PER = { bus: 6, truck: 4, plane: 5, ship: 3, heli: 3 }, WARM = 900;   // nejvíc vozidel na lince; kolik kroků simulace proběhne předem, ať jsou vozidla na trasách
const far = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const put = (mode, x, y) => { const n = state.stations.length; startGhost(mode, { x, y }); confirmGhost(); return state.stations.length > n ? state.stations[state.stations.length - 1] : null; };

export function* buildStress(want) {
  const n = { bus: 0, truck: 0, train: 0, plane: 0, ship: 0, heli: 0 }, goal = {}; for (const k in n) goal[k] = Math.round(want * STRESS.mix[k]);
  state.stress = { want, n }; state.money = 1e12; state.day = 132; const total = () => Object.values(n).reduce((a, b) => a + b, 0), say = text => ({ text, part: Math.min(0.9, total() / want * 0.9) });
  const own = state.rivals; if (!state.rivals) initRivals('calm', false);   // výběr nákladních linek se dívá i na linky soupeřů, tady žádné nejsou
  const f = { id: undefined, money: 1e12, lines: [], stops: {}, hq: {}, infra: 0 }, towns = state.towns.filter(t => !t.castle && t.pop > 0).sort((a, b) => b.pop - a.pop);
  // Postaví linku l celou; vrací, jestli se povedla.
  const make = l => { l.ready = false; f.lines = [l]; let r = 0; for (let i = 0; i < 400 && !r; i++) { f.money = 1e12; buildDay(f, () => { r = 1; }, () => { r = -1; }, () => {}); } return r === 1; };
  const run = (kind, k, orders) => { if (!k || !orders.every(Boolean)) return false; k.orders = orders.map(s => ({ id: s.id })); k.oi = 0; n[kind]++; return true; };
  const bought = fn => { const q = state.trucks.length; fn(); return state.trucks.length > q ? state.trucks[q] : null; }, stop = id => state.stations.find(s => s.id === id);
  // dvojice měst od nejbližších, každé město nejvýš na třech linkách
  const pairs = (min, max) => { const out = []; towns.forEach((a, i) => towns.slice(i + 1).forEach(b => { const d = far(a, b); if (d >= min && d <= max) out.push({ a, b, d }); })); return out.sort((p, q) => p.d - q.d); };
  const busy = new Map(), spread = (list, most) => list.filter(({ a, b }) => { const p = busy.get(a) || 0, q = busy.get(b) || 0; if (p >= most || q >= most) return false; busy.set(a, p + 1); busy.set(b, q + 1); return true; });
  // vlaky první, dokud je na mapě místo; na jednokolejce jezdí vždy jeden
  const loco = LOCOS.filter(l => l.kind === 'diesel' && l.year <= currentYear() && (!l.to || l.to >= currentYear())).pop(), wag = ['pax', 'pax', 'pax', 'mail'];
  for (const { a, b } of loco ? spread(pairs(30, 110), 2) : []) {
    if (n.train >= goal.train) break; yield say('Stavím tratě'); const l = { a: 'm:' + a.id, b: 'm:' + b.id, kind: 'train', cargo: 'pax', len: 4 }; if (!make(l)) continue;
    const d = state.depots.find(q => q.rail && l.plan && q.x === l.plan.d[0] && q.y === l.plan.d[1]), st = [l.plan.a, l.plan.b].map(c => state.stations.find(s => s.rail && s.x === c[0] && s.y === c[1])); run('train', d && bought(() => buyTrain(d, loco.id, wag)), st); f.stops = {};
  }
  busy.clear(); const roads = {};
  for (const { a, b } of spread(pairs(12, 80), 3)) {
    if (n.bus >= goal.bus) break; yield say('Stavím silnice'); f.stops = roads; const l = { a: a.id, b: b.id }; if (!make(l)) continue; const d = lineDepot(f, l);
    for (let i = 0; d && i < PER.bus && n.bus < goal.bus; i++) run('bus', bought(() => buyBus(d)), [stop(roads[i % 2 ? a.id : b.id]), stop(roads[i % 2 ? b.id : a.id])]);
  }
  const used = new Set(), loads = loadPairs(false, a => used.has(a), 8, 70).sort((p, q) => p.D - q.D);
  for (const q of loads) {
    if (n.truck >= goal.truck) break; if (used.has(q.a)) continue; used.add(q.a); yield say('Stavím nákladní linky'); const l = { a: q.a, b: q.b, kind: 'truck', cargo: q.cargo }, s = f.stops = {}; if (!make(l)) continue; const d = lineDepot(f, l);
    for (let i = 0; d && i < PER.truck && n.truck < goal.truck; i++) run('truck', bought(() => buyCargo(d, q.cargo)), [stop(s[q.a]), stop(s[q.b])]);
  }
  // letiště a heliporty: nejbližší volné místo u velkých měst
  const near = (t, mode, w, h, reach) => { for (let r = 2; r < 26; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = t.x + i, y = t.y + j; if (x < 1 || y < 1 || x + w >= N || y + h >= NY || state.bld[y][x] || !canPlace(mode, x, y).ok || catchment(x, y, w, h, reach).town !== t.id) continue; return put(mode, x, y); } return null; };
  const fly = function* (kind, mode, w, h, reach, buy, text) {
    const list = []; for (const t of towns) { if (list.length >= Math.max(2, Math.ceil(goal[kind] / PER[kind]) + 1)) break; yield say(text); const s = near(t, mode, w, h, reach); if (s) list.push(s); }
    for (let i = 0; list.length > 1 && n[kind] < goal[kind] && i < goal[kind] * 2; i++) { const s = list[i % list.length], e = list[(i + 1 + Math.floor(i / list.length) % (list.length - 1)) % list.length], d = state.depots.find(q => q.x === s.x && q.y === s.y); run(kind, bought(() => buy(d)), [s, e]); }
  };
  yield* fly('plane', 'airport', 4, 4, AIR.reach.small, buyPlane, 'Stavím letiště'); yield* fly('heli', 'heliport', 2, 2, undefined, buyHeli, 'Stavím heliporty');
  // přístavy podél řek a nádrží: dva na stejné vodě, kousek od sebe
  const docks = []; let sx = 0; for (const t of [...towns, ...towns.map((q, i) => ({ x: (i * 97 + 31) % N, y: (i * 61 + 17) % NY }))]) {
    if (n.ship >= goal.ship || sx++ > 400) break; if (sx % 4 === 0) yield say('Stavím přístavy'); let s = null; for (let r = 0; r < 16 && !s; r++) for (let j = -r; j <= r && !s; j++) for (let i = -r; i <= r && !s; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue; const x = t.x + i, y = t.y + j; if (x < 2 || y < 2 || x > N - 4 || y > NY - 4 || !(state.map[y][x + 2] === T.WATER || state.map[y][x - 1] === T.WATER || state.map[y + 2][x] === T.WATER || state.map[y - 1][x] === T.WATER)) continue; if (canPlace('port', x, y).ok) s = put('port', x, y); }
    if (!s || !s.dock) continue; const at = lakeAt(s.dock.x, s.dock.y), e = docks.filter(q => lakeAt(q.dock.x, q.dock.y) === at && far(q, s) > 8).sort((p, q) => far(p, s) - far(q, s))[0]; docks.push(s); if (!e || far(e, s) > 140) continue;
    const d = state.depots.find(q => q.port && q.x === s.x && q.y === s.y); for (let i = 0; i < PER.ship && n.ship < goal.ship; i++) run('ship', bought(() => buyShip(d, i ? 'goods' : 'pax')), [s, e]);
  }
  if (!own) state.rivals = null;
  // vyjíždějí postupně, ať před depy nestojí fronta
  const wait = state.trucks.filter(k => !k.out), step = Math.max(1, Math.ceil(wait.length / (WARM / 20)));
  for (let i = 0; i < WARM; i++) { if (i % 10 === 0) for (const k of wait.splice(0, step)) dispatchTruck(k); simStep(); if (i % 30 === 0) yield { text: 'Rozjíždím vozidla', part: 0.9 + 0.1 * i / WARM }; }
  Object.assign(state, { money: 1e8, fin: { cur: {}, hist: [], total: {} }, ghost: null, notice: '', pops: [], newsYear: null, redraw: true, hudDirty: true });
}
