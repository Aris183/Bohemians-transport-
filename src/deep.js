// Tunel pod silnicí, kolejí nebo domem. Pole vnitřku tunelu, nad kterým něco stojí, je ve state.deep (klíč y * N + x, hodnota jako v mřížce tunnel) a v mřížce tunnel má 0:
// pro stavbu, město i kreslení je to obyčejné pole povrchu. Co patří nahoru a co dolů, rozlišují world.js (napojení), pathfinding.js (skok pod zemí) a tady vozidla: k.ug = pole, která projíždí spodem. Simulace, nezná obrazovku.
import { N } from './config.js';
import { state } from './state.js';
import { deepAt, onTop, tubeAt } from './world.js';
import { isTrain } from './trucks.js';
import { trainPoints } from './traffic.js';

const V = [[1, 0], [0, 1], [-1, 0], [0, -1]], tile = p => Math.round(p.y) * N + Math.round(p.x);
export const occupied = (x, y) => !!(state.road[y][x] || state.rail[y][x] || state.bld[y][x]);
export function putDeep(x, y, v) { (state.deep || (state.deep = {}))[y * N + x] = v; }
export function dropDeep(x, y) { if (!state.deep) return; delete state.deep[y * N + x]; if (!Object.keys(state.deep).length) state.deep = null; }
// Co stálo nahoře, zmizelo: pole je zase obyčejný vnitřek tunelu.
export function settleDeep() { for (const c in state.deep || {}) { const x = c % N, y = (c - x) / N; if (!occupied(x, y)) { state.tunnel[y][x] = state.deep[c]; dropDeep(x, y); state.redraw = true; } } }
// Je bod p vozidla k pod zemí na poli, nad kterým něco je?
export const under = (k, p = k) => !!k.ug && k.ug.includes(tile(p));
// Jede vozidlo na další pole trasy g spodem? Zapíše si ho, a až tunel opustí celou délkou, zapomene.
export function dive(k, g) {
  if (deepAt(g.x, g.y) && (g.u || !onTop(isTrain(k), g.x, g.y))) { const c = tile(g); if (!k.ug) k.ug = [c]; else if (!k.ug.includes(c)) k.ug.push(c); return; }
  if (k.ug && !under(k, g) && !(isTrain(k) ? trainPoints(k) : [k]).some(p => under(k, p))) delete k.ug;
}
// Vozidlo stojí v tunelu pod jinou silnicí nebo kolejí a nemá trasu: nejdřív dojede rovně ven, teprve tam se rozhodne. null = stojí jinde.
export function wayOut(k) {
  if (!under(k)) return null; const x = Math.round(k.x), y = Math.round(k.y), v = deepAt(x, y), rail = isTrain(k); if (!v || !onTop(rail, x, y)) return null;
  let d = V[k.face || 0]; if ((v % 2 === 1) !== !!d[0]) d = v % 2 ? [1, 0] : [0, 1]; const out = []; let a = x + d[0], b = y + d[1]; while (deepAt(a, b) === v && onTop(rail, a, b)) { out.push({ x: a, y: b, u: 1 }); a += d[0]; b += d[1]; }
  return tubeAt(a, b) === v ? [...out, { x: a, y: b }] : null;
}
// Míjejí se dvě vozidla (nebo jejich vozy p a q) nad sebou: jedno v tunelu, druhé nahoře?
export function apart(k, v, p = k, q = v) { if (!state.deep) return false; const a = floorAt(k, p), b = floorAt(v, q); return a + b === 3; }
// 1 = v tunelu, 2 = nad tunelem na poli, kde vede i povrchová cesta, 0 = jinde (může potkat kohokoli).
function floorAt(k, p) { const x = Math.round(p.x), y = Math.round(p.y); return deepAt(x, y) ? under(k, p) ? 1 : 2 : (state.tunnel[y] || [])[x] ? 1 : 0; }
