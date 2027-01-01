// První trasa nového auta nebo autobusu: hra navrhne jen zastávky, ke kterým z jeho depa opravdu vede silnice, od nejbližší. Nic takového = trasa zůstane prázdná a naklikává ji hráč. Simulace, nezná obrazovku.
import { CARGO, N } from './config.js';
import { state } from './state.js';
import { bfs } from './pathfinding.js';
import { stopTiles } from './world.js';
import { isPax, nearType, stationTown } from './trucks.js';
import { portLinks } from './ships.js';

const memo = new WeakMap();   // výsledek platí, dokud se nezmění zastávky nebo nezačne nový den (okno depa se překresluje často)
// from, to = zastávky vhodné pro nakládku a vykládku. Vrací zastávky, které se mají přidat do trasy k (nejvýš dvě, i s tou, kterou už má).
export function reachOrder(k, from, to) {
  const o = k.orders, all = [...new Set([...from, ...to])]; if (!all.length) return []; const key = state.day + ':' + all.map(s => s.id).join() + ':' + o.map(q => q.id).join() + ':' + state.money; if (memo.get(k) === key) return []; memo.set(k, key);
  const where = new Map(), rank = new Map(); for (const s of all) for (const t of stopTiles(s)) where.set(t.y * N + t.x, s);
  bfs(k.home.x, k.home.y, (x, y) => { const s = where.get(y * N + x); if (s && !rank.has(s)) rank.set(s, rank.size); return rank.size === all.length; });
  const c = isPax(k) ? null : CARGO[k.cargo], good = (s, type) => !c || nearType(s, type) ? 0 : 1, order = (l, type) => l.filter(s => rank.has(s)).sort((a, b) => good(a, type) - good(b, type) || rank.get(a) - rank.get(b));
  const F = order(from, c && c.from), T = order(to, c && c.to), out = [], a = o.length ? state.stations.find(s => s.id === o[0].id) : F[0]; if (!a) return []; if (!o.length) out.push(a);
  const rest = T.filter(s => s !== a), b = c ? rest[0] || (T[0] && !portLinks(T[0]).length ? T[0] : null) : rest.find(s => stationTown(s) !== null && stationTown(s) !== stationTown(a)) || rest[0]; if (b) out.push(b);
  return out;
}
