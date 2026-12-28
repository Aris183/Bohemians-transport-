// Jednosměrné silnice: mřížka state.way říká, kterým směrem se smí po poli jet (0 = oběma, 1 až 4 = východ, jih, západ, sever).
// Celá vozovka pak vede jedním směrem a má dva pruhy, takže se předjíždí bez čekání na protisměr (overtake.js). Dvě vedle sebe se ve 3D kreslí jako jedna čtyřproudová silnice.
import { state } from './state.js';
import { inMap, isPassable, roadJoined } from './world.js';
import { roadOwner } from './owner.js';
export const WAY = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const wayAt = (x, y) => (inMap(x, y) && state.way[y][x] && isPassable(x, y) ? state.way[y][x] : 0);
const against = (w, dx, dy) => w > 0 && WAY[w - 1][0] === -dx && WAY[w - 1][1] === -dy;
// Smí auto z pole (x, y) směrem (dx, dy)? Do protisměru ne, odbočit a křížit ano.
export const mayGo = (x, y, dx, dy) => !against(state.way[y][x], dx, dy) && !against(state.way[y + dy][x + dx], dx, dy);
// Nastaví směr na polích tahu (od prvního k poslednímu). Vrací počet polí, kterých se to týká.
export function setWay(tiles) {
  const a = tiles[0], b = tiles[tiles.length - 1], d = WAY.findIndex(q => q[0] === Math.sign(b.x - a.x) && q[1] === Math.sign(b.y - a.y)); if (d < 0) return 0; let n = 0;
  for (const t of tiles) if (inMap(t.x, t.y) && isPassable(t.x, t.y) && !(roadOwner(t.x, t.y) > 0)) { state.way[t.y][t.x] = d + 1; n++; } if (n) changed(); return n;
}
// Klepnutí na jednosměrku: celý souvislý úsek stejného směru je zase obousměrný. Vrací počet polí.
export function clearWay(t) {
  const w = wayAt(t.x, t.y); if (!w) return 0; const [dx, dy] = WAY[w - 1], run = [t];
  for (const s of [1, -1]) for (let x = t.x, y = t.y; ;) { const a = x + dx * s, b = y + dy * s; if (wayAt(a, b) !== w || !roadJoined(x, y, dx * s, dy * s)) break; run.push({ x: a, y: b }); x = a; y = b; }
  run.forEach(q => { state.way[q.y][q.x] = 0; }); changed(); return run.length;
}
function changed() { state.trucks.forEach(k => { if (k.out && !k.air && !k.heli && !k.ship && k.type !== 'train') { k.path = []; k.wait = 0; } }); state.redraw = true; }   // auta si najdou cestu znovu
// Kolik polí před autem vede rovně jednosměrka jeho směrem (nejvýš max).
export function oneWayFor(k, max) {
  const f = WAY[k.face || 0], w = (k.face || 0) + 1; let x = Math.round(k.x), y = Math.round(k.y), n = 0; if (wayAt(x, y) !== w) return 0;
  for (const p of k.path) { if ((p.x !== x || p.y !== y) && (p.x - x !== f[0] || p.y - y !== f[1])) break; if (wayAt(p.x, p.y) !== w) break; x = p.x; y = p.y; n = (x - k.x) * f[0] + (y - k.y) * f[1]; if (n >= max) break; } return n;
}
// Souběžné jednosměrky hned vedle: [{ d: [dx, dy] ke druhé vozovce, same: stejný směr? }]. Jen rovné úseky, které se spolu nespojují.
const straight = (x, y, w) => { const [a, b] = WAY[w - 1]; return !state.bld[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && roadJoined(x, y, a, b) && roadJoined(x, y, -a, -b) && !roadJoined(x, y, b, a) && !roadJoined(x, y, -b, -a); };
export function twins(x, y) {
  const w = wayAt(x, y); if (!w || !straight(x, y, w)) return []; const [a, b] = WAY[w - 1], out = [];
  for (const d of [[b, a], [-b, -a]]) { const X = x + d[0], Y = y + d[1], v = wayAt(X, Y); if (v && (v - w) % 2 === 0 && straight(X, Y, v)) out.push({ d, same: v === w }); } return out;
}
