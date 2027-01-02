// Vlaky soupeřů. Každá linka je samostatná jednokolejka: depo, nádraží u podniku, trať a nádraží v cíli, jezdí po ní jediný vlak. Nic se nekříží ani nespojuje s jinou tratí, takže nepotřebuje semafory a nemá se kde ucpat.
// l.plan = { a, b: nádraží [x, y, x, y], d: depo [x, y, face], g: pole mezi depem a nádražím, s = pole nádraží u depa, over: mosty [x, y, x, y], way: [x, y, x, y, …] pole trati od nádraží k nádraží }, l.i = kam až už trať vede. Simulace, nezná obrazovku.
import { isRailBridge, N, NY, T, SIZE, INDUSTRY_TYPES, COST, LOCOS, DAY_TICKS, TRAIN_RUN, nearOf, wagonsFit, priceOf } from './config.js';
import { state } from './state.js';
import { VEHICLES } from './eras.js';
import { bfs } from './pathfinding.js';
import { catchment } from './passengers.js';
import { inMap, isFlat, tileBase, rectDist } from './world.js';
import { railFits, diagFits, layCost, layTrack, trackPlan, commitLine, lineTiles, planBridge, buildBridge, startGhost, confirmGhost, razeRail, razeBuilding } from './buildings.js';
import { doomed } from './zones.js';
import { locoSold, wagonOf } from './trucks.js';
import { running } from './economy.js';
import { spanFrom, cheap } from './rivalbuild.js';
import { placeOf, loadPairs, tripsOf, priceFor } from './rivalcargo.js';

const RAIL = { min: 25, max: 130, step: 5, long: 5, sites: 60, room: 22, tries: 10, eff: 0.8 };   // min / max = délka linky, step = polí koleje za den, long = nejdelší nádraží, room = o kolik polí se smí objíždět, tries = pokusů najít trasu nebo obejít prudké místo, eff = zatáčky a stoupání vlak zpomalí
const D8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]], ax = d => (d % 4 ? 'y' : 'x');
const stop = id => state.stations.find(s => s.id === id);

// ---- vlak ----
export const locoModel = c => VEHICLES.find(v => v.id === c.model);
// Nejvýhodnější vlak na linku dlouhou D, kde se dá denně odvézt o kusů: { model, n: vagónů, len: polí nádraží, price, profit }. Jen lokomotivy, které nepotřebují trolej.
export function pickTrain(cargo, D, o, now) {
  const W = wagonOf(cargo), R = running(), track = priceOf(D * 1.2 / 20 * R.road), month = o * 30 * DAY_TICKS * 0.8; let best = null;
  for (const L of LOCOS) if (L.kind !== 'electric' && L.kind !== 'maglev' && locoSold(L)) {
    const trips = tripsOf(D * 1.1, { speed: L.speed * RAIL.eff }), most = Math.min(L.power, wagonsFit(RAIL.long, L)); if (now && now > most) continue;
    for (let n = now || 1; n <= (now || most); n++) {
      const tons = Math.min(month, n * W.cap * trips), cost = priceOf(R.truck * (TRAIN_RUN.base * L.run + TRAIN_RUN.perWagon * n) + trips * 2 * D * R.perTile * (1 + TRAIN_RUN.tileWagon * n)) + track, price = L.cost + n * W.cost, profit = Math.round(tons * priceFor(cargo, D) - cost), v = profit - price / 120;   // vlak vydrží roky, drahý se musí zaplatit
      if (!best || v > best.v) { let len = 2; while (wagonsFit(len, L) < n) len++; best = { v, model: VEHICLES.find(q => q.legacyId === L.id && q.kind === 'loco').id, loco: L.id, n, len, price, profit, tons }; }
    }
  }
  return best;
}
export const trackCost = (D, len) => Math.round(D * 1.25 * COST.rail + 2 * len * (COST.railStation + COST.rail) + COST.railDepot);
export function trainOffers(keen, taken) {
  return loadPairs(keen, taken, RAIL.min, RAIL.max).map(q => { const t = pickTrain(q.cargo, q.D, q.o); return t && { ...q, train: t, profit: t.profit, cost: trackCost(q.D, t.len) + t.price }; }).filter(Boolean);
}

// ---- trasa ----
const lawn = (x, y) => x > 0 && y > 0 && x < N - 1 && y < NY - 1 && (state.map[y][x] === T.GRASS || state.map[y][x] === T.FOREST) && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.dg[y][x] && !state.pline[y][x] && isFlat(x, y) && !doomed(x, y);
// Kam se vejde nádraží dlouhé len u konce p, aby z něj trať vyjížděla směrem d: [{ x, y: pole nádraží u trati, d, box: [x, y, x, y] }]. back = polí volných za nádražím (depo), to = druhý konec: berou se nejvýš RAIL.sites míst nejblíž k němu.
function sites(p, len, back, to) {
  const all = [], out = [], size = p.m ? SIZE[INDUSTRY_TYPES[p.key].code] : 0, R = p.m ? nearOf(p.m) + len : 15, cx = p.x, cy = p.y;
  for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
    if (!inMap(x, y) || !lawn(x, y)) continue; const L = tileBase(x, y);
    for (let d = 0; d < 8; d += 2) {
      const [i, j] = D8[d], ok = k => { const a = x - i * k, b = y - j * k; return lawn(a, b) && tileBase(a, b) === L; }; let n = -1; while (n < len + back && ok(n)) n++; if (n < len + back) continue;   // pole −1 je začátek trati
      const u = x - i * (len - 1), v = y - j * (len - 1), x0 = Math.min(x, u), y0 = Math.min(y, v), w = Math.abs(x - u) + 1, h = Math.abs(y - v) + 1;
      if (!p.m || rectDist(x0, y0, w, p.m.x, p.m.y, size, h) <= nearOf(p.m)) all.push({ x, y, d, w, h, box: [x0, y0, x0 + w - 1, y0 + h - 1], v: Math.abs(x + i * 4 - to.x) + Math.abs(y + j * 4 - to.y) });
    }
  }
  all.sort((a, b) => a.v - b.v); for (const q of all) { if (out.length >= RAIL.sites) break; const c = p.m ? null : catchment(q.box[0], q.box[1], q.w, q.h); if (!c || (c.town === p.town.id && c.pop > 0)) out.push(q); }
  return out;
}
// Depo v ose za nádražím q: { d: [x, y, vrata], g: pole trati mezi nimi, s: poslední pole nádraží }.
const behind = (q, len) => { const [i, j] = D8[q.d]; return { d: [q.x - i * (len + 1), q.y - j * (len + 1), [0, 1, 2, 3].find(k => D8[k * 2][0] === i && D8[k * 2][1] === j)], g: [q.x - i * len, q.y - j * len], s: [q.x - i * (len - 1), q.y - j * (len - 1)] }; };
const key = (x, y) => y * N + x;
// Nejlevnější cesta z některého nádraží A do některého nádraží B: stav = pole a směr (8 směrů, zatáčka nejvýš o 45° a jen na rovině). avoid = pole, kde to minule vyšlo moc prudké.
function search(A, B, avoid) {
  const all = [...A, ...B], x0 = Math.max(1, Math.min(...all.map(q => q.x)) - RAIL.room), y0 = Math.max(1, Math.min(...all.map(q => q.y)) - RAIL.room), w = Math.min(N - 2, Math.max(...all.map(q => q.x)) + RAIL.room) - x0 + 1, h = Math.min(NY - 2, Math.max(...all.map(q => q.y)) + RAIL.room) - y0 + 1;
  const dist = new Float32Array(w * h * 8).fill(Infinity), from = new Int32Array(w * h * 8).fill(-1), done = new Uint8Array(w * h * 8), heap = [], goal = new Map(B.map(q => [key(q.x, q.y) * 8 + (q.d + 4) % 8, q])), start = new Map();
  const bx0 = Math.min(...B.map(q => q.x)), bx1 = Math.max(...B.map(q => q.x)), by0 = Math.min(...B.map(q => q.y)), by1 = Math.max(...B.map(q => q.y));
  const guess = (x, y) => { const a = Math.max(bx0 - x, x - bx1, 0), b = Math.max(by0 - y, y - by1, 0); return Math.max(a, b) + Math.min(a, b) * 0.4; };
  const push = (f, k) => { let i = heap.length; heap.push([f, k]); while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; for (let i = 0; ;) { let m = i, q = 2 * i + 1; if (q < heap.length && heap[q][0] < heap[m][0]) m = q; if (++q < heap.length && heap[q][0] < heap[m][0]) m = q; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
  const go = (k, x, y, d, c) => { if (x < x0 || y < y0 || x >= x0 + w || y >= y0 + h) return; const q = ((y - y0) * w + x - x0) * 8 + d; if (c < dist[q]) { dist[q] = c; from[q] = k; push(c + guess(x, y), q); } };
  for (const q of A) { const [i, j] = D8[q.d]; start.set(key(q.x + i, q.y + j) * 8 + q.d, q); go(-2, q.x + i, q.y + j, q.d, 0); }
  while (heap.length) {
    const [, k] = pop(); if (done[k]) continue; done[k] = 1; const d0 = k % 8, t = k >> 3, x = t % w + x0, y = Math.floor(t / w) + y0, c = dist[k], hit = goal.get(key(x, y) * 8 + d0);
    if (hit) {   // poslední pole = nádraží B
      const l = [], path = [], over = []; let q = k; for (; q >= 0; q = from[q]) l.push({ x: (q >> 3) % w + x0, y: Math.floor((q >> 3) / w) + y0, d: q % 8 }); l.reverse();
      l.forEach((t, i) => { const o = l[i - 1]; if (o && Math.max(Math.abs(o.x - t.x), Math.abs(o.y - t.y)) > 1) { over.push([o.x, o.y, t.x, t.y]); path.push(...lineTiles(o, t).slice(1, -1)); } path.push(t); }); return { path, over, a: start.get(key(l[0].x, l[0].y) * 8 + l[0].d), b: hit };
    }
    const road = !!state.road[y][x], flat = isFlat(x, y);
    if (!(d0 % 2) && flat && !road) { const s = spanFrom(x, y, d0 / 2, true); if (s && lawn(s.x, s.y) && ![...goal.values()].some(b => inBox(b.box, s.x, s.y))) go(k, s.x, s.y, d0, c + s.cost / COST.rail); }
    for (const turn of [0, 1, -1]) {
      if (turn && (!flat || road)) continue; const d = (d0 + turn + 8) % 8, [i, j] = D8[d], p = x + i, q = y + j, end = goal.has(key(p, q) * 8 + d); if (!inMap(p, q)) continue;
      if (d % 2) { if (road || !diagFits(p, q) || state.rail[q][p] || doomed(p, q) || state.dg[y][p] || state.dg[q][x]) continue; go(k, p, q, d, c + 1.42 + (turn ? 0.5 : 0) + (isFlat(p, q) ? 0 : 1.5) + (state.map[q][p] === T.FOREST ? 0.5 : 0) + (avoid.get(key(p, q)) || 0)); continue; }
      if (!end && (state.rail[q][p] || !railFits(p, q, ax(d)))) continue;
      go(k, p, q, d, c + (end ? 0 : layCost(true, { x: p, y: q }, ax(d)) / COST.rail) + (turn ? 0.5 : 0) + (state.road[q][p] ? 1.5 : 0) + (isFlat(p, q) ? 0 : 0.6) + (avoid.get(key(p, q)) || 0));
    }
  }
  return null;
}
// Vyjde trať výškově? Mosty ještě nestojí, takže se zkouší každý úsek mezi nimi zvlášť.
function check(path, over) {
  let at = 0, cost = 0; const cuts = [...over.map(([x, y, u, v]) => [path.findIndex(t => t.x === x && t.y === y), path.findIndex(t => t.x === u && t.y === v), [x, y, u, v]]), [path.length - 1]];
  for (const [i, j, o] of cuts) { if (i > at) { const p = trackPlan(path.slice(at, i + 1)); cost += p.cost; if (!p.ok) return { ok: false, stop: at + Math.max(0, p.stop) }; } if (o) { const m = planBridge(lineTiles({ x: o[0], y: o[1] }, { x: o[2], y: o[3] }), true); if (!m.ok) return { ok: false, stop: i }; cost += cheap(m).total; at = j; } }
  return { ok: true, cost };
}
// Celý plán linky mezi konci a a b (placeOf), nebo null. Každé yield = jeden pokus: firma hledá po jednom za den, ať se hra nezasekne.
function* hunt(a, b, len) {
  yield null;
  let A = sites(a, len, 2, b), B = sites(b, len, 0, a); const avoid = new Map();
  for (let n = 0; n < RAIL.tries; n++) {
    if (n) yield null;
    const r = A.length && B.length && search(A, B, avoid); if (!r) return null; const s = r.a, [i, j] = D8[s.d], path = [{ x: s.x, y: s.y }, ...r.path.map(({ x, y }) => ({ x, y }))], mid = path.slice(1, -1); if (path.length < 12) return null;
    const yard = [Math.min(s.box[0], s.x - i * (len + 1)), Math.min(s.box[1], s.y - j * (len + 1)), Math.max(s.box[2], s.x - i * (len + 1)), Math.max(s.box[3], s.y - j * (len + 1))];   // nádraží i s depem
    if (mid.some(t => inBox(yard, t.x, t.y))) { A = A.filter(q => q !== s); continue; } if (mid.some(t => inBox(r.b.box, t.x, t.y)) || !(yard[0] > r.b.box[2] || yard[2] < r.b.box[0] || yard[1] > r.b.box[3] || yard[3] < r.b.box[1])) { B = B.filter(q => q !== r.b); continue; }   // trať by vedla přes vlastní nádraží
    const p = check(path, r.over);
    if (p.ok) { const g = { x: s.x - i * len, y: s.y - j * len }; const plan = { a: s.box, b: r.b.box, d: [g.x - i, g.y - j, [0, 1, 2, 3].find(k => D8[k * 2][0] === i && D8[k * 2][1] === j)], g: [g.x, g.y], s: [s.x - i * (len - 1), s.y - j * (len - 1)], alt: behind(r.b, len), way: path.flatMap(q => [q.x, q.y]), cost: p.cost + 2 * len * (COST.railStation + COST.rail) + COST.railDepot, over: r.over }; if (depotFits(plan, path)) return plan; A = A.filter(q => q !== s); continue; }   // bez místa pro depo zkusí jiné nádraží
    for (let q = Math.max(1, p.stop - 3); q <= Math.min(path.length - 2, p.stop + 4); q++) { const t = path[q]; avoid.set(key(t.x, t.y), (avoid.get(key(t.x, t.y)) || 0) + 6); }
  }
  return null;
}

export function planRail(a, b, len) { const g = hunt(a, b, len); for (;;) { const r = g.next(); if (r.done) return r.value; } }

// ---- stavba ----
const hunts = new WeakMap();   // rozdělané hledání tras; neukládá se, po načtení hry začne znovu
const inBox = (b, x, y) => x >= b[0] && y >= b[1] && x <= b[2] && y <= b[3];
const depotAt = p => p.d && state.depots.find(d => d.rail && d.x === p.d[0] && d.y === p.d[1] && d.co === state.asCo);
const pathOf = p => { const l = []; for (let i = 0; i < p.way.length; i += 2) l.push({ x: p.way[i], y: p.way[i + 1] }); return l; };
export const railDepotOf = (f, l) => (l.plan && l.plan.d && state.depots.find(d => d.rail && d.co === f.id && d.x === l.plan.d[0] && d.y === l.plan.d[1])) || null;
// Depo vedle trati: za rovným kusem trati odbočka o dvě pole stranou a na jejím konci depo s halou. Vrací false, když se nikam nevejde.
export function sideDepot(p) {
  for (const o of sideSpots(pathOf(p), t => state.rail[t.y][t.x])) {
    if (state.money < (COST.railDepot + 6 * COST.rail) * 1.3) return 'wait';
    if (layTrack([o.from, o.t, ...o.leg], o.leg.length + 1) !== 'ok') continue;
    const had = state.depots.length; startGhost('railDepot', o.d); state.ghost.face = o.face; confirmGhost(); state.ghost = null; state.mode = null;
    if (state.depots.length > had) { p.d = [o.d.x, o.d.y, o.face]; p.spur = [o.from, o.t, ...o.leg].flatMap(q => [q.x, q.y]); return true; }
    [...o.leg].reverse().forEach(q => razeRail(q.x, q.y));
  }
  return false;
}
// Místa pro depo vedle trati path: rovný kus trati (t), odbočka leg o jedno nebo dvě pole stranou a depo d s vraty face. laid = je na poli t už kolej? (při plánování ještě ne).
function* sideSpots(path0, laid, free = () => true) {
  for (const path of [path0, [...path0].reverse()]) for (let k = 1; k < path.length - 1; k++) {
    const t = path[k], i = t.x - path[k - 1].x, j = t.y - path[k - 1].y; if (Math.abs(i) + Math.abs(j) !== 1 || path[k + 1].x !== t.x + i || path[k + 1].y !== t.y + j || !isFlat(t.x, t.y) || !laid(t) || state.road[t.y][t.x] || state.bridge[t.y][t.x]) continue;
    const L = tileBase(t.x, t.y), ok = q => lawn(q.x, q.y) && tileBase(q.x, q.y) === L && free(q);
    for (const [m, n] of [[-j, i], [j, -i]]) for (const w of [2, 1]) {
      const at = (f, s) => ({ x: t.x + i * f + m * s, y: t.y + j * f + n * s }), leg = w === 2 ? [at(1, 1), at(2, 2), at(3, 2)] : [at(1, 1), at(2, 1)], far = w === 2 ? 4 : 3, d = at(far, w);
      if ([...leg, d, at(far + 1, w), at(far + 2, w)].every(ok) && leg.slice(0, w).every(q => diagFits(q.x, q.y))) yield { from: path[k - 1], t, leg, d, face: [0, 1, 2, 3].find(f => D8[f * 2][0] === -i && D8[f * 2][1] === -j) };
    }
  }
}
// Vejde se k plánované trati vlaková hala? Za některým nádražím v ose, nebo vedle trati.
function depotFits(p, path) {   // při plánování trať ještě nestojí: přes místo pro halu nesmí vést ona ani nádraží
  const taken = new Set(path.map(t => key(t.x, t.y))), free = t => !taken.has(key(t.x, t.y)) && ![p.a, p.b].some(b => inBox(b, t.x, t.y));
  const inline = e => { const [x, y] = e.d, [i, j] = D8[e.d[2] * 2], q = k => ({ x: x - i * k, y: y - j * k }); return [-1, 0, 1, 2].every(k => { const t = q(k); return lawn(t.x, t.y) && (k < 0 || free(t)) && tileBase(t.x, t.y) === tileBase(x - i * -1, y - j * -1); }); };
  return inline({ d: p.d }) || inline(p.alt) || !sideSpots(path, () => true, free).next().done;
}
// Dojede vlak z depa do obou nádraží?
export function railWhole(f, l) { const p = l.plan, d = railDepotOf(f, l); return !!d && [p.a, p.b].every(b => state.stations.some(s => s.rail && s.co === f.id && s.x === b[0] && s.y === b[1]) && !!bfs(d.x, d.y, (x, y) => inBox(b, x, y), true)); }
// Jeden den stavby, vrací totéž co work v rivalbuild.js. S = f.stops, ka a kb = klíče konců.
export function workRail(f, l, S, ka, kb) {
  if (!l.plan) {
    const a = placeOf(l.a), b = placeOf(l.b); if (!a || !b) return 'bad'; let g = hunts.get(l); if (!g) hunts.set(l, g = hunt(a, b, l.len)); const q = g.next(), p = q.value; if (!q.done) return 'ok'; hunts.delete(l); if (!p || p.cost > state.money * 0.9) return 'bad'; l.plan = p; delete p.cost; return 'ok';
  }
  const p = l.plan;
  for (const [k, b] of [[ka, p.a], [kb, p.b]]) if (!stop(S[k])) { if (state.money < l.len * (COST.railStation + COST.rail) * 1.3) return 'wait'; const n = state.stations.length; commitLine('railStation', { x: b[0], y: b[1] }, { x: b[2], y: b[3] }); if (state.stations.length === n) return 'bad'; S[k] = state.stations[n].id; return 'ok'; }
  if (!p.side && !depotAt(p)) {
    if (state.money < COST.railDepot * 1.3) return 'wait';
    for (const e of [{ d: p.d, g: p.g, s: p.s }, p.alt]) {
      if (!e || !lawn(e.d[0], e.d[1])) continue; const had = !!state.rail[e.g[1]][e.g[0]], n = state.depots.length;
      if (!had && layTrack([{ x: e.s[0], y: e.s[1] }, { x: e.g[0], y: e.g[1] }], 1) !== 'ok') continue;
      startGhost('railDepot', { x: e.d[0], y: e.d[1] }); state.ghost.face = e.d[2]; confirmGhost(); state.ghost = null; state.mode = null;
      if (state.depots.length > n) { p.d = e.d; p.g = e.g; p.s = e.s; return 'ok'; }
      if (!had) razeRail(e.g[0], e.g[1]);
    }
    p.side = true; p.d = null; return 'ok';   // v ose se hala nevejde: depo půjde vedle trati
  }
  for (const [x, y, u, v] of p.over) if (!state.rail[y][x] || !state.rail[v][u] || !(isRailBridge(state.bridge[(y + v) >> 1][(x + u) >> 1]))) { const m = planBridge(lineTiles({ x, y }, { x: u, y: v }), true), o = m.ok && cheap(m); if (!o) return 'bad'; if (o.total > state.money) return 'wait'; buildBridge(m, o.id); return 'ok'; }
  const path = pathOf(p), z = path.length - 1, ends = [0, ...p.over.flatMap(([x, y, u, v]) => [path.findIndex(t => t.x === x && t.y === y), path.findIndex(t => t.x === u && t.y === v)]), z];   // konce úseků mezi mosty: každý se staví zvlášť, stejně jako se plánoval
  if (!(l.i >= z)) {
    let from = l.i || 0; for (let n = 1; n < ends.length - 1; n += 2) if (from >= ends[n] && from < ends[n + 1]) from = ends[n + 1];   // most už stojí
    const n = ends.findIndex((e, i) => !(i % 2) && ends[i + 1] >= from), at = ends[n], end = ends[n + 1]; let to = Math.min(end, from + RAIL.step); const lean = i => i < end && path[i].x !== path[i - 1].x && path[i].y !== path[i - 1].y; while (lean(to)) to++;   // kus nekončí uprostřed šikmé koleje
    if (from >= z) { l.i = z; return 'ok'; } const r = to > at ? layTrack(path.slice(at, end + 1), to - at) : 'ok'; if (r === 'ok') l.i = to === end && end < z ? ends[n + 2] : to; if (r !== 'bad') return r;
  }
  if (p.side && !depotAt(p)) { const r = sideDepot(p); return r === true ? 'ok' : r || 'bad'; }
  if (p.spur && depotAt(p)) { const leg = pathOf({ way: p.spur }); layTrack(leg, leg.length - 1); }   // oprava: odbočka k depu se napojí znovu
  if (railWhole(f, l)) return 'done'; if ((l.tries = (l.tries || 0) + 1) > 2) return 'bad'; l.i = 0; return 'ok';   // něco chybí: projde trať znovu od začátku
}
// Zrušená linka: nádraží, depo i koleje zmizí.
export function razeLine(f, l) {
  const p = l.plan; if (!p) return; const own = (x, y) => state.rivals.rails && state.rivals.rails[key(x, y)] === f.id; delete l.plan; delete l.i;
  for (const b of [p.a, p.b, p.d]) if (b && state.bld[b[1]][b[0]] && own(b[0], b[1])) razeBuilding(b[0], b[1]);
  const box = b => { const o = []; for (let y = b[1]; y <= b[3]; y++) for (let x = b[0]; x <= b[2]; x++) o.push({ x, y }); return o; };
  for (const t of [...box(p.a), ...box(p.b), { x: p.g[0], y: p.g[1] }, ...pathOf(p), ...(p.spur ? pathOf({ way: p.spur }) : [])]) if (own(t.x, t.y)) razeRail(t.x, t.y);
}
