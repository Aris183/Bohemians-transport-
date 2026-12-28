// Soupeř staví na mapě: sídlo, zastávky, depo, silnice a mosty. Používá tytéž stavební funkce a ceny jako hráč (asFirm v owner.js), platí ze svého a každý den udělá kousek, takže je stavba vidět.
// Linka l: ready = true (stojí a jezdí se), false (staví se), chybí = linka ze starší hry (jezdila hned a stavby už má zaplacené, dostaví je zadarmo).
// f.hq = { x, y, lv, y0, logo, color }, f.stops = { město: zastávka }, l.parts = zbývající kusy silnice [x, y, x, y, most?]. Simulace, nezná obrazovku.
import { N, NY, B, T, COST } from './config.js';
import { state, notify } from './state.js';
import { yearOf } from './eras.js';
import { bfs } from './pathfinding.js';
import { catchment } from './passengers.js';
import { inMap, isPassable, isFlat, tileBase, laneAxis, roadJoined, freeArea, setBuilding, clearBuilding, stationAtTile } from './world.js';
import { roadFits, layCost, commitLine, planBridge, buildBridge, planStops, buildStops, startGhost, confirmGhost, lineTiles, razeBuilding } from './buildings.js';
import { doomed } from './zones.js';
import { hqLevelFor, HQ } from './hq.js';
import { asFirm, passRoads, passRails, GONE } from './owner.js';
import { RIVAL_COLORS, rivalValue, firmById } from './rivals.js';
import { isLoad, isTrainLine, stopKey, placeOf, findLoadStop, buildSpur, doors } from './rivalcargo.js';
import { workRail, railWhole, railDepotOf, razeLine } from './rivalrail.js';

const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], STEP = 4, TRIES = 4, SPAN = 12, ROOM = 24;   // STEP = kolik polí silnice za den, SPAN = nejdelší most, ROOM = o kolik polí se smí objíždět
const town = id => state.towns.find(t => t.id === id), stop = id => state.stations.find(s => s.id === id), ax = d => (d % 2 ? 'y' : 'x');
const byStop = (x, y) => DIR.some(([i, j]) => { const b = inMap(x + i, y + j) && state.bld[y + j][x + i]; return b === B.PAX || b === B.LOAD || b === B.UNLOAD; });
const open = (x, y) => inMap(x, y) && !!isPassable(x, y) && (!state.bld[y][x] || state.bld[y][x] === B.STOP);   // pole, po kterém se dá projet

// ---- trasa silnice ----
// Nejlevnější cesta mezi poli a a b: po hotových silnicích skoro zadarmo, jinak za cenu stavby (les, základy ve svahu), přes vodu mostem. Vrací kusy [x, y, x, y, most?], nebo null.
export function planRoad(a, b) {
  const x0 = Math.max(0, Math.min(a.x, b.x) - ROOM), y0 = Math.max(0, Math.min(a.y, b.y) - ROOM), w = Math.min(N, Math.max(a.x, b.x) + ROOM + 1) - x0, h = Math.min(NY, Math.max(a.y, b.y) + ROOM + 1) - y0, n = w * h * 4;
  const dist = new Float64Array(n).fill(Infinity), from = new Int32Array(n).fill(-1), done = new Uint8Array(n), heap = [], id = (x, y, d) => ((y - y0) * w + x - x0) * 4 + d;
  const push = (c, k) => { let i = heap.length; heap.push([c, k]); while (i) { const p = i - 1 >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; for (let i = 0; ;) { let m = i, q = 2 * i + 1; if (q < heap.length && heap[q][0] < heap[m][0]) m = q; if (++q < heap.length && heap[q][0] < heap[m][0]) m = q; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
  const go = (k, x, y, d, c) => { if (x < x0 || y < y0 || x >= x0 + w || y >= y0 + h) return; const q = id(x, y, d); if (c < dist[q]) { dist[q] = c; from[q] = k; push(c, q); } };
  for (let d = 0; d < 4; d++) go(-2, a.x, a.y, d, 0);
  while (heap.length) {
    const [c, k] = pop(); if (done[k]) continue; done[k] = 1; const d0 = k % 4, t = k >> 2, x = t % w + x0, y = Math.floor(t / w) + y0, old = open(x, y);
    if (x === b.x && y === b.y) return Object.assign(partsOf(k, from, x0, y0, w), { cost: Math.round(c * COST.road) });   // cost = odhad ceny
    for (let d = 0; d < 4; d++) {
      if (d === (d0 + 2) % 4 && from[k] !== -2) continue; const turn = d !== d0 && from[k] !== -2;
      if (!old && turn && (!isFlat(x, y) || state.rail[y][x])) continue;   // zatáčka jen na rovině a mimo přejezd
      const lane = old && laneAxis(x, y); if (lane && lane !== ax(d)) continue; const p = x + DIR[d][0], q = y + DIR[d][1]; if (!inMap(p, q)) continue; const cost = c + (turn ? 0.4 : 0);
      if (open(p, q)) { if (state.way[q][p]) continue; const l = laneAxis(p, q); if (old ? roadJoined(x, y, ...DIR[d]) : !l || l === ax(d)) go(k, p, q, d, cost + 0.25); continue; }
      if (roadFits(p, q, ax(d))) go(k, p, q, d, cost + layCost(false, { x: p, y: q }, ax(d)) / COST.road + (state.rail[q][p] ? 1 : 0) + (byStop(p, q) ? 4 : 0));   // těsně kolem cizí zastávky silnici nevede, stal by se z ní průjezd
      const span = isFlat(x, y) && spanFrom(x, y, d); if (span) go(k, span.x, span.y, d, cost + span.cost / COST.road);
    }
  }
  return null;
}
// Most z pole (x, y) směrem d na první rovinu ve stejné výšce za vodou, nebo null.
export function spanFrom(x, y, d, rail) {
  const [dx, dy] = DIR[d], L = tileBase(x, y); let wet = false;
  for (let i = 1; i <= SPAN + 1; i++) {
    const p = x + dx * i, q = y + dy * i; if (!inMap(p, q)) return null; if (state.map[q][p] === T.WATER) { wet = true; continue; } if (!wet && i > 3) return null;
    if (!wet || !isFlat(p, q)) continue; if (tileBase(p, q) !== L) return null;
    const m = planBridge(lineTiles({ x, y }, { x: p, y: q }), rail); if (!m.ok || m.a.x !== x || m.a.y !== y || m.b.x !== p || m.b.y !== q) return null;
    const o = cheap(m); return o && { x: p, y: q, cost: o.total };
  }
  return null;
}
export const cheap = m => m.options.filter(o => o.fits).sort((a, b) => a.total - b.total)[0];
function partsOf(k, from, x0, y0, w) {
  const l = [], out = []; for (let q = k; q >= 0; q = from[q]) l.push({ x: (q >> 2) % w + x0, y: Math.floor((q >> 2) / w) + y0 }); l.reverse();
  for (let i = 1; i < l.length; i++) {
    const a = l[i - 1], b = l[i], far = Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > 1, last = out[out.length - 1]; if (!far && open(a.x, a.y) && open(b.x, b.y)) continue;
    if (!far && last && !last[4] && last[2] === a.x && last[3] === a.y && Math.abs(last[0] - b.x) + Math.abs(last[1] - b.y) <= STEP && (last[0] === b.x || last[1] === b.y)) { last[2] = b.x; last[3] = b.y; } else out.push([a.x, a.y, b.x, b.y, far ? 1 : 0]);
  }
  return out;
}

// ---- zastávky, depo a sídlo ----
// Silnice, ze které se do zastávky vjíždí (průjezdná stojí přímo na ní).
export const gateOf = s => (state.bld[s.y][s.x] === B.STOP ? { x: s.x, y: s.y } : DIR.map(([i, j]) => ({ x: s.x + i, y: s.y + j })).find(q => open(q.x, q.y)) || null);
// Zastávka ve městě t: nejradši vedle ulice (nebrzdí ostatní), když by tam bylo výrazně míň lidí, tak přímo na ulici.
function findStop(t, load) {
  const list = [], R = 14;
  for (let y = Math.max(1, t.y - R); y <= Math.min(NY - 2, t.y + R); y++) for (let x = Math.max(1, t.x - R); x <= Math.min(N - 2, t.x + R); x++) {
    const street = open(x, y) && state.road[y][x] && !state.bld[y][x] && !state.bridge[y][x] && !state.rail[y][x], side = !street && isFlat(x, y) && freeArea(x, y, 1, true) && DIR.some(([i, j]) => open(x + i, y + j) && state.road[y + j][x + i] && !laneAxis(x + i, y + j));
    if (!street && !side || DIR.some(([i, j]) => state.bld[y + j][x + i] && stationAtTile(x + i, y + j))) continue; const c = catchment(x, y, 1); if (c.town === t.id && c.pop > 0) list.push({ x, y, v: c.pop * (side ? doors(x, y) > 1 ? 0.7 : 1 : 0.6) });
  }
  list.sort((p, q) => q.v - p.v); return list.slice(0, 600).find(q => planStops(q, q, !load).ok) || null;
}
function findHq(t) {
  for (let r = 3; r < 20; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) {
    const x = t.x + i, y = t.y + j, all = [[0, 0], [1, 0], [0, 1], [1, 1]]; if (!all.every(([a, b]) => inMap(x + a, y + b)) || !freeArea(x, y, 2)) continue;
    if (all.every(([a, b]) => state.map[y + b][x + a] === T.GRASS && !state.pline[y + b][x + a] && !doomed(x + a, y + b))) return { x, y };
  }
  return null;
}
const homeTown = f => { const l = f.lines.find(q => !isLoad(q)); return l && town(l.a); };
function buildHq(f) {
  const t = homeTown(f), q = t && findHq(t); f.hqDay = state.day; if (!q) return false;
  setBuilding(q.x, q.y, B.HQ); f.hq = { x: q.x, y: q.y, lv: Math.min(2, hqLevelFor(rivalValue(f))), y0: yearOf(state.day, state.startYear), logo: f.id * 3 % 8, color: 100 + Math.max(0, RIVAL_COLORS.indexOf(f.color)) }; state.redraw = true;
  notify('🏢 <b>' + f.name + '</b> si postavila sídlo u města ' + t.name + '. <button data-go="' + q.x + ',' + q.y + '">📍 Ukázat</button>'); return true;
}
// Depo u nejbližší volné silnice, aspoň 3 pole od zastávky.
function buildDepot(s) {
  const g = gateOf(s); if (!g) return false; const side = (x, y) => (laneAxis(x, y) || state.bld[y][x] || !state.road[y][x] || state.rail[y][x] ? -1 : DIR.findIndex(([i, j]) => inMap(x + i, y + j) && isFlat(x + i, y + j) && freeArea(x + i, y + j, 1, true) && !doomed(x + i, y + j)));
  const p = bfs(g.x, g.y, (x, y) => Math.abs(x - s.x) + Math.abs(y - s.y) > 3 && side(x, y) >= 0), e = p && p[p.length - 1]; if (!e) return false;
  const [i, j] = DIR[side(e.x, e.y)], n = state.depots.length; startGhost('depot', { x: e.x + i, y: e.y + j }); state.ghost.face = [0, 1, 2, 3].find(k => { const D = [[1, 0], [0, 1], [-1, 0], [0, -1]][k]; return D[0] === -i && D[1] === -j; }); confirmGhost(); return state.depots.length > n;
}
export const firmDepot = f => state.depots.find(d => d.co === f.id && !d.rail);
// Depo linky l: takové, ze kterého se dojede do její zastávky. Firma jich má víc, když jezdí v částech mapy, které silnice nespojuje. l.dep = kde stojí.
const FRONT = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export function lineDepot(f, l, again) {
  if (isTrainLine(l)) return railDepotOf(f, l);
  const at = l.dep && state.depots.find(d => d.x === l.dep.x && d.y === l.dep.y && d.co === f.id); if (at && !again) return at; delete l.dep;
  const s = stop((f.stops || {})[l.a]), g = s && gateOf(s); if (!g) return null;
  for (const d of state.depots) if (d.co === f.id && !d.rail) { const [i, j] = FRONT[d.face || 0]; if (bfs(g.x, g.y, (x, y) => x === d.x + i && y === d.y + j)) { l.dep = { x: d.x, y: d.y }; return d; } }
  return null;
}
// Vede mezi zastávkami linky silnice oběma směry?
const joined = (a, b) => { const p = gateOf(a), q = gateOf(b); return !!p && !!q && !!bfs(p.x, p.y, (x, y) => x === q.x && y === q.y) && !!bfs(q.x, q.y, (x, y) => x === p.x && y === p.y); };

// ---- jeden den stavby ----
// Udělá na lince l další krok. Vrací 'ok' (něco se postavilo), 'wait' (chybí peníze), 'bad' (nejde to) nebo 'done'.
function work(f, l) {
  const S = f.stops || (f.stops = {}); if (isTrainLine(l)) return workRail(f, l, S, stopKey(l, l.a), stopKey(l, l.b));
  for (const id of [l.a, l.b]) if (!stop(S[id])) {
    const load = isLoad(l), e = load ? placeOf(id) : null, t = load ? e && e.town : town(id); if (state.money < COST.paxStop * 1.5 + (load ? COST.road * 3 : 0)) return 'wait';
    const q = t ? findStop(t, load) : e && findLoadStop(e); if (!q) { if (!e || t || (l.spur || (l.spur = [])).includes(id)) return 'bad'; l.spur.push(id); return buildSpur(e, placeOf(id === l.a ? l.b : l.a) || e) ? 'ok' : 'bad'; }
    const n = state.stations.length; buildStops(q, q, !load); if (state.stations.length === n) return 'bad'; S[id] = state.stations[n].id; return 'ok';
  }
  const a = stop(S[l.a]), b = stop(S[l.b]);
  if (!lineDepot(f, l) && !l.noDepot) { if (state.money < COST.depot * 1.5) return 'wait'; if (buildDepot(a) || buildDepot(b)) return 'ok'; l.noDepot = true; }   // v husté zástavbě se vejde, až bude hotová silnice za městem
  if (l.parts && l.parts.length) {
    const [x, y, p, q, over] = l.parts[0], A = { x, y }, E = { x: p, y: q };
    if (over) { const m = planBridge(lineTiles(A, E)), o = m.ok && cheap(m); if (o && o.total > state.money) return 'wait'; if (o) buildBridge(m, o.id); }
    else { if (state.money < COST.road * 6) return 'wait'; commitLine('road', A, E); }
    l.parts.shift(); return 'ok';
  }
  if (joined(a, b)) { if (lineDepot(f, l, true)) return 'done'; if (state.money < COST.depot * 1.5) return 'wait'; return buildDepot(a) || buildDepot(b) ? 'ok' : 'bad'; } if ((l.tries = (l.tries || 0) + 1) > TRIES) return 'bad'; const p = gateOf(a), q = gateOf(b); l.parts = p && q && planRoad(p, q); if (isLoad(l) && l.parts && l.parts.cost + COST.depot > state.money * 0.9) return 'bad';   // k podniku by silnice stála víc, než firma má
  return l.parts && l.parts.length ? 'ok' : 'bad';
}
// Volá se jednou za den (gameLoop.js): každá firma udělá jeden krok. begin(f, l) = vlaková linka má trasu, done(f, l) = linka je hotová, fail(f, l) = postavit nejde.
export function buildDay(f, done, fail, begin) {
  if (!f.lines.length) return; if (!f.hq && (!f.hqDay || state.day - f.hqDay > 90)) { if (buildHq(f)) return; }
  const l = f.lines.find(q => q.ready !== true); if (!l) return; const free = l.ready === undefined, was = f.money; if (free) f.money = Math.max(f.money, 1e6);
  const r = asFirm(f, () => work(f, l)), paid = (free ? Math.max(was, 1e6) : was) - f.money; if (free) f.money = was; else f.infra += paid;
  if (l.plan && !l.told) { l.told = true; begin(f, l); }   // o vlakové lince se ví, až když má trasu
  if (r === 'done') { l.ready = true; delete l.parts; delete l.tries; delete l.noDepot; delete l.spur; delete l.i; done(f, l); } else if (r === 'bad') fail(f, l); else if (r === 'wait' && (l.late = (l.late || 0) + 1) > 360) fail(f, l);
}
// Jednou za měsíc: sídlo roste s hodnotou firmy a zbourané nebo přerušené věci se začnou opravovat.
export function buildMonth(f) {
  const q = f.hq; if (q && q.lv < HQ.value.length && hqLevelFor(rivalValue(f)) > q.lv) { q.lv++; q.y0 = yearOf(state.day, state.startYear); state.redraw = true; }
  for (const l of f.lines) if (l.ready === true) { if (isTrainLine(l)) { if (!railWhole(f, l)) { l.ready = false; l.tries = 0; l.i = 0; } continue; } const a = stop((f.stops || {})[l.a]), b = stop((f.stops || {})[l.b]); if (!a || !b || !joined(a, b) || !lineDepot(f, l, true)) { l.ready = false; l.tries = 0; } }
}
// Zastávky měst, kam už žádná linka nejezdí, firma zboří.
export function trimStops(f) { for (const id in f.stops || {}) if (!f.lines.some(l => stopKey(l, l.a) === id || stopKey(l, l.b) === id)) { const s = stop(f.stops[id]); delete f.stops[id]; if (s && s.co === f.id) asFirm(f, () => razeBuilding(s.x, s.y)); } }
// Konec firmy: take = převzal ji hráč (zastávky, depa i silnice jsou jeho), jinak se stavby zboří a silnice zůstanou bez majitele. Sídlo zmizí vždy.
export function dropFirm(f, take) {
  if (f.hq) { clearBuilding(f.hq.x, f.hq.y); f.hq = null; }
  if (!take) f.lines.filter(isTrainLine).forEach(l => razeLine(f, l));
  for (const l of [state.stations.filter(s => s.co === f.id), state.depots.filter(d => d.co === f.id)]) for (const o of l) if (take) delete o.co; else asFirm(f, () => razeBuilding(o.x, o.y));
  passRoads(f.id, take ? 0 : GONE); passRails(f.id); state.redraw = true;
}
// Sídla všech soupeřů pro kreslení: [{ x, y, lv, y0, logo, color, firm }].
export const rivalHqs = () => (state.rivals ? state.rivals.firms.filter(f => f.hq).map(f => f.hq) : []);
export const rivalHqAt = (x, y) => (state.rivals && state.rivals.firms.find(f => f.hq && f.hq.x === x && f.hq.y === y)) || null;
export const coColor = co => { const f = co && firmById(co); return f ? f.color : null; };
