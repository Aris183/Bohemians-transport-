// Stání silničních zastávek: na každé pole se vejdou dvě auta vedle sebe a zastávka jde rozšířit o další pole (jako nádraží o koleje). Simulace, nezná obrazovku.
import { state } from './state.js';
import { B } from './config.js';
import { stopTiles, inMap, roadJoined } from './world.js';

export const PARTS = 6, PER_TILE = 2;   // nejvýš polí jedné zastávky, aut na poli
const roadStop = s => !s.rail && !s.air && !s.heli && !s.port && (s.size || 1) === 1;
const near = (a, x, y) => Math.abs(a.x - x) + Math.abs(a.y - y) === 1;
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Leží obě pole na téže silnici? Průjezdná: silnice mezi nimi vede (souběžné se nespojují). U cesty (bay): silnice před nimi je táž nebo spojená.
function sameRoad(q, x, y, bay) {
  if (!bay) return roadJoined(x, y, q.x - x, q.y - y); const front = (a, b) => D4.map(([i, j]) => [a + i, b + j]).filter(([i, j]) => inMap(i, j) && state.road[j][i]), A = front(q.x, q.y);
  return front(x, y).some(([i, j]) => A.some(([u, v]) => (u === i && v === j) || (Math.abs(u - i) + Math.abs(v - j) === 1 && roadJoined(i, j, u - i, v - j))));
}
// Zastávka, kterou nové pole (x, y) rozšíří: stojí těsně vedle, je stejného druhu (lidé, nebo zboží) a není plná. Jinak undefined.
export const joinAt = (x, y, pax, bay) => state.stations.find(s => roadStop(s) && (s.kind === 'pax') === pax && stopTiles(s).length < PARTS && stopTiles(s).some(q => near(q, x, y) && (state.bld[q.y][q.x] !== B.STOP) === !!bay && sameRoad(q, x, y, bay)));
export function addPart(s, x, y, axis) { (s.more || (s.more = [])).push({ x, y, axis: axis || null }); }
// Zbourané pole rozšířené zastávky: ostatní pole zůstanou. false = byla to celá zastávka.
export function dropPart(x, y) {
  const s = state.stations.find(q => q.more && q.more.length && stopTiles(q).some(t => t.x === x && t.y === y)); if (!s) return false;
  if (s.x === x && s.y === y) { const p = s.more.shift(); s.x = p.x; s.y = p.y; s.axis = p.axis; } else s.more = s.more.filter(q => q.x !== x || q.y !== y);
  if (!s.more.length) delete s.more; return true;
}
const onRoad = v => v.out && !v.air && !v.heli && !v.ship && v.type !== 'train';
// Kolik jiných vozidel na poli q stojí nebo na něj míří.
export function busyAt(k, q) { let n = 0; for (const v of state.trucks) { if (v === k || !onRoad(v)) continue; const e = v.path.length ? v.path[v.path.length - 1] : { x: Math.round(v.x), y: Math.round(v.y) }; if (e.x === q.x && e.y === q.y) n++; } return n; }
// Pole zastávky, kam má auto k jet: cesta na nejvolnější; ze stejně volných na nejvzdálenější v řadě, aby další auta nemusela předjíždět. path(cíl) hledá cestu.
export function pickStand(k, st, path) {
  let best = null; const all = stopTiles(st);
  for (const q of all) { const p = path((x, y) => x === q.x && y === q.y); if (!p) continue; const c = { p, n: Math.min(PER_TILE, busyAt(k, q)) }; if (!best || c.n < best.n || (c.n === best.n && (Math.abs(p.length - best.p.length) < all.length ? p.length > best.p.length : p.length < best.p.length))) best = c; }
  return best && best.p;
}
// Smí auto k zastavit vedle stojícího auta v (na poli, kde k končí)? Vedle v nesmí nikdo stát ani tam mířit a obě se tam musí vejít.
export function besideFree(k, v, len) {
  const e = k.path[k.path.length - 1]; if (!e || Math.hypot(e.x - v.x, e.y - v.y) > 0.6 || v.side > 0.5 || len > 1.5) return false;
  return !state.trucks.some(w => w !== k && w !== v && onRoad(w) && (w.pass === v.id || (Math.abs(w.x - e.x) < 0.6 && Math.abs(w.y - e.y) < 0.6 && !w.path.length)));
}
