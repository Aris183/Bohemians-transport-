// Semafory tahem po trati: kudy tah vede, kam semafory přijdou a kolik stojí. Pravidla pro jeden semafor jsou v traffic.js; nezná obrazovku. Zatím ho používá 3D svět (lab/world3d/signals3d.js).
import { czk } from './currency.js';
import { state } from './state.js';
import { COST } from './config.js';
import { bfs } from './pathfinding.js';
import { inMap, isRailPassable } from './world.js';
import { isPathSignal, signalType } from './signals.js';
import { planSignal, toggleSignal, placeSignals, removeSignalAt, signalSpot, signalLinks, trackLinks } from './traffic.js';

export const GAPS = [4, 6, 8, 12, 16], GAP = 8;   // rozestup v polích trati; 8 = za semafor se vejde celý vlak se 4 vagóny (necelých 7 polí)
const AFTER = 4;                                  // za výhybkou zůstane aspoň tolik polí volných, aby na ní nestál konec čekajícího vlaku
const at = (x, y) => state.signals.find(s => s.x === x && s.y === y), rail = (x, y) => inMap(x, y) && !!isRailPassable(x, y);
const word = (n, a, b, c) => n + ' ' + (n === 1 ? a : n < 5 ? b : c), sem = n => word(n, 'semafor', 'semafory', 'semaforů');
// Prst málokdy trefí kolej přesně: pole samo, jinak nejbližší soused s kolejí (nejdřív ten se semaforem).
export function snapRail(t) {
  if (rail(t.x, t.y)) return { x: t.x, y: t.y }; let best = null, bd = 9;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (rail(t.x + dx, t.y + dy)) { const d = Math.hypot(dx, dy) - (at(t.x + dx, t.y + dy) ? 1 : 0); if (d < bd) { bd = d; best = { x: t.x + dx, y: t.y + dy }; } }
  return best;
}
// Prodlouží (nebo zkrátí, když se prst vrací) cestu tahu po kolejích na pole pod prstem. Pokračuje se od posledního pole, takže na smyčce vede tah tudy, kudy jel prst. Prst mimo kolej cestu nemění.
export function trackPath(path, t) {
  const e = snapRail(t); if (!e) return path || []; if (!path || !path.length) return [e];
  const a = path[path.length - 1], seen = new Set(path.slice(0, -1).map(p => p.x + ',' + p.y)), way = (from, e, no) => { const q = bfs(from.x, from.y, (x, y) => x === e.x && y === e.y, true, no); return q && q.length <= 3 * Math.max(Math.abs(from.x - e.x), Math.abs(from.y - e.y)) + 6 ? q : null; };
  const to = e => { const i = path.findIndex(p => p.x === e.x && p.y === e.y); if (i >= 0) return path.slice(0, i + 1); const q = way(a, e, seen); return q && path.concat(q); };
  let r = to(e); if (r) return r;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (rail(e.x + dx, e.y + dy) && (r = to({ x: e.x + dx, y: e.y + dy }))) return r;   // prst sklouzl na souběžnou kolej: drží se té, po které tah začal
  const w = way(path[0], e); return w ? [path[0], ...w] : path;
}
// Směr (1 / −1), kterým tah přes pole i cesty projede.
function dirOn(path, i) { const t = path[i], l = signalLinks(t), n = path[i + 1], p = path[i - 1], is = (q, d) => q.x === t.x + d[0] && q.y === t.y + d[1]; return n ? (is(n, l.minus) ? -1 : 1) : p && is(p, l.plus) ? -1 : 1; }

// Náhled. o = { gap, both (platí pro oba směry), remove }. Jedno pole = klepnutí. list = semafory, které vzniknou nebo se změní { x, y, type, dir, fresh, old }.
export function planSignals(path, o) {
  const out = { mode: 'signal', tiles: [], list: [], path, cost: 0, ok: 0, count: 0, msg: '' }, fail = msg => ({ ...out, tiles: path.slice(-1).map(t => ({ ...t, ok: false })), msg });
  if (!path.length) return fail('Tady není kolej. Semafor patří <b>na kolej</b>.');
  if (o.remove) { const list = path.filter(t => at(t.x, t.y)); return list.length ? { ...out, list, tiles: list.map(t => ({ ...t, ok: true })), remove: true, ok: list.length, msg: 'odstraní se ' + sem(list.length) } : fail(path.length > 1 ? 'Na tažené trati žádný semafor není.' : 'Tady žádný semafor není.'); }
  const T = signalType(state.sigType);
  if (path.length === 1) { const t = path[0], p = planSignal(t); if (!p.ok) return fail(p.msg); return { ...out, tap: true, act: p.act, list: [{ ...t, type: p.type, dir: p.dir, fresh: p.act === 'build', old: at(t.x, t.y) }], tiles: [{ ...t, ok: true }], cost: p.cost, ok: 1, msg: { build: T.name, change: 'změní se na: ' + T.name.toLowerCase(), one: 'jednosměrný', turn: 'otočí se', both: 'platí pro oba směry' }[p.act] }; }
  const n = path.length, both = o.both && !isPathSignal({ type: T.id }), step = path.map((t, i) => i ? Math.hypot(t.x - path[i - 1].x, t.y - path[i - 1].y) : 0), junction = path.map(t => state.rail[t.y][t.x] && !state.bld[t.y][t.x] && trackLinks(t.x, t.y).length > 2), fit = path.map(t => !signalSpot(t.x, t.y));
  const ahead = new Array(n).fill(Infinity), later = new Array(n).fill(false);   // kolik polí zbývá k další výhybce; vejde se mezi pole a výhybku ještě jiný semafor?
  for (let i = n - 2; i >= 0; i--) { ahead[i] = junction[i + 1] ? step[i + 1] : ahead[i + 1] + step[i + 1]; later[i] = !junction[i + 1] && (fit[i + 1] || later[i + 1]); }
  let since = Infinity, past = Infinity, money = state.money, poor = false;   // od posledního semaforu, od poslední výhybky
  for (let i = 0; i < n; i++) {
    const t = path[i], ex = at(t.x, t.y); since += step[i]; past += step[i]; if (junction[i]) past = 0; if (!fit[i] && !ex) continue;
    const near = ahead[i] < Infinity && !later[i];   // poslední místo před výhybkou: tady má vlak čekat
    if (!ex && (past < Math.min(AFTER, o.gap) - 0.01 || !(near ? since >= o.gap / 2 - 0.01 : since >= o.gap - 0.01 && (since === Infinity || ahead[i] > o.gap / 2)))) continue;
    if (!ex && money < COST.signal) { poor = true; break; }
    const type = !out.list.length || isPathSignal({ type: T.id }) ? T.id : 'block', dir = both ? 0 : dirOn(path, i); if (!ex) money -= COST.signal; since = 0;   // vjezdový, výjezdový a kombinovaný jen první, dál blokové (jako v OpenTTD)
    out.list.push({ x: t.x, y: t.y, type, dir, fresh: !ex, old: ex, same: !!ex && ex.type === type && (ex.dir || 0) === dir });
  }
  const add = out.list.filter(s => s.fresh).length, mod = out.list.filter(s => !s.fresh && !s.same).length; if (!out.list.length) return fail(poor ? 'Na semafor chybí peníze (' + COST.signal + ' ' + czk() + ').' : 'Na tažené trati není pro semafor místo (výhybky, nádraží, mosty, tunely a přejezdy se vynechávají).');
  return { ...out, poor, add, mod, tiles: out.list.map(t => ({ x: t.x, y: t.y, ok: true })), cost: state.money - money, ok: out.list.length, msg: [add && sem(add), mod && (add ? '' : 'změní se ') + sem(mod) + (add ? ' se změní' : '')].filter(Boolean).join(', ') || 'beze změny' };
}
export function commitSignals(plan) {
  if (!plan.ok) return plan.msg; if (plan.remove) { plan.list.forEach(t => removeSignalAt(t.x, t.y)); (state.sfxQ || (state.sfxQ = [])).push('raze'); state.redraw = true; return 'Pryč: ' + sem(plan.list.length) + '. Kolej zůstala.'; }
  if (plan.tap) return toggleSignal(plan.list[0]);
  const r = placeSignals(plan.list), both = plan.list.every(s => !s.dir), mod = plan.mod ? ' Změněno: ' + plan.mod + '.' : '';
  return (r.n ? 'Postaveno: <b>' + sem(r.n) + '</b> za ' + r.cost.toLocaleString('cs-CZ') + ' ' + czk() + '.' : '') + mod + (both ? ' Platí pro oba směry.' : ' Všechny platí <b>ve směru tahu</b>.') + (plan.poor ? ' Na další nejsou peníze.' : '');
}
