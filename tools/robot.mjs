// Automatický hráč pro měření a testy (běží v prohlížeči jako modul, do hry nepatří). Staví stejnými funkcemi jako soupeři (rivalbuild.js), ale za peníze hráče a pod jeho jménem, a vozidla kupuje a posílá jako hráč.
// Použití: tools/measure-story.js, tools/smoke-ukoly2.js.
const im = n => import('/src/' + n + '.js');
const [{ state: s, resetGame }, C, L, T, V, RB, RC, RR, P, O, Pas, Gen, Ces, Diff, Story, Eco, Riv, Fin, Set, B] = await Promise.all(['state', 'config', 'gameLoop', 'trucks', 'eras', 'rivalbuild', 'rivalcargo', 'rivalrail', 'pathfinding', 'owner', 'passengers', 'generation', 'cesko', 'difficulty', 'story', 'economy', 'rivals', 'finance', 'settings', 'buildings'].map(im));
export { s, C, T, V, RB, RC, Story, Fin, B };
export const log = [];
export async function world(terrain = 'csr2', ch = 1, diff = 'easy', seed = 7) {
  await Ces.loadReal(terrain); C.setMapSize(Ces.REAL_MAPS[terrain].size); resetGame(); if (ch === 2) s.startYear = 1938; Gen.generateWorld(seed, terrain, 'mid', 'mid', 'mid'); Diff.startLevel(diff); Riv.initRivals('off'); Story.startStory(ch); Eco.syncPrices(); s.paused = false; s.speedIndex = 0;
  Object.assign(Set.settings, { inflation: Set.settings.inflation, weather: false, news: 'off' }); Me.money = s.money; let q = seed; Math.random = () => (q = q * 16807 % 2147483647) / 2147483647;
}
const Me = { id: 0, hq: {}, lines: [], stops: {}, infra: 0, name: 'robot', color: '#fff' };
// n herních dní naplno, jako by hráč koukal při ×1; each se volá po každém dni.
export function days(n, each) {
  const D = Math.round(n * C.DAY_TICKS); for (let i = 0; i < D; i++) { s.speedIndex = 0; s.paused = false; s.acc = 1; L.update(); for (let j = 0; j < 19; j++) L.simStep(); s.pops = []; s.sfxQ = []; if (each && !(i % C.DAY_TICKS)) each(); if (s.bankrupt) return false; }
  return true;
}
const mine = () => { for (const o of [...s.stations, ...s.depots]) if (o.co === undefined) o.co = 0; };
export const town = n => s.towns.find(t => t.name === n), dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const ind = (key, m) => key + ':' + m.x + ',' + m.y, city = t => 'm:' + t.id;
// Postaví linku { kind: 'bus' | 'truck' | 'train', a, b, cargo, n: vozidel }. Vrací ji hotovou s vozidly na cestě (l.cars), nebo { fail }. most = kolik dní smí čekat na peníze.
export function line(q, most = 720) {
  const l = { ...q, ready: false }; if (q.kind === 'train') { const a = RC.placeOf(q.a), b = RC.placeOf(q.b); l.train = RR.pickTrain(q.cargo, dist(a, b), 5); if (!l.train) return { fail: 'vlak se neprodává' }; l.len = l.train.len; }
  Me.lines = [l]; let bad = null, g = 0; const from = s.day, m0 = s.money; mine();
  while (l.ready !== true && !bad) {
    if (++g > 3000) return { fail: 'staví moc dlouho' }; Me.money = s.money; const was = Me.money; RB.buildDay(Me, () => {}, () => { bad = 'nejde postavit'; }, () => {}); s.money = Me.money; mine(); delete l.late;
    if (was === Me.money && l.ready !== true && !bad && g > 40 && !(l.kind === 'train' && !l.plan)) { if (s.day - from > most) return { fail: 'došly peníze' }; if (!days(5)) return { fail: 'bankrot' }; }   // čeká na peníze
  }
  if (bad) return { fail: bad }; l.price = m0 - s.money; l.cars = []; for (let i = 0; i < (q.n || 1); i++) if (!car(l)) { if (s.day - from > most) break; i--; if (!days(10)) return { fail: 'bankrot' }; }
  Me.lines = []; return l;
}
const stopsOf = l => [l.a, l.b].map(id => s.stations.find(z => z.id === Me.stops[RC.stopKey(l, id)]));
export const depot = l => RB.lineDepot({ ...Me, id: 0 }, l);
// Koupí na linku další vozidlo a pošle ho na trasu.
export function car(l) {
  const d = depot(l), n = s.trucks.length; if (!d) return false; const [a, b] = stopsOf(l);
  if (l.kind === 'train') T.buyTrain(d, l.train.loco, Array(l.train.n).fill(l.cargo)); else if (l.kind === 'bus') T.buyBus(d); else T.buyCargo(d, l.cargo);
  const k = s.trucks[n]; if (!k) return false; k.orders = [{ id: a.id }, { id: b.id }]; k.oi = 0; T.dispatchTruck(k); (l.cars || (l.cars = [])).push(k); return true;
}
export const debug = l => l.cars && l.cars.map(k => [k.out, k.noRoute, Math.round(k.earned), k.x, k.y, k.load]);
// Nejlepší dvojice podniků blízko místa p.
export function pairNear(from, to, p, min = 4, max = 60) {
  let r = null; const sinks = to === 'town' ? s.towns.filter(t => !t.castle && t.pop > 150) : s.inds[to]; for (const m of s.inds[from]) for (const e of sinks) { const d = dist(m, e), w = d * 3 + dist(m, p); if (d >= min && d <= max && (!r || w < r.w)) r = { m, e, d, w, a: ind(from, m), b: to === 'town' ? city(e) : ind(to, e) }; } return r;
}
export const done = () => (s.firm.story.done || []).slice();
export const tot = () => Object.fromEntries(Object.entries(s.fin.total).map(([k, v]) => [k, Math.round(v)]));
