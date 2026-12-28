// Stání silničních zastávek: na každé pole se vejdou dvě auta vedle sebe a zastávka jde rozšířit o další pole do všech směrů a spojit s jinou (jako nádraží o koleje). Simulace, nezná obrazovku.
import { state } from './state.js';
import { B, isStationBld } from './config.js';
import { stopTiles, stationAtTile, boxOf, inMap, roadJoined } from './world.js';

export const PARTS = 16, SIDE = 8, PER_TILE = 2;   // nejvýš polí jedné zastávky, nejdelší strana, aut na poli
const roadStop = s => !s.rail && !s.air && !s.heli && !s.port && (s.size || 1) === 1;
const near = (a, x, y) => Math.abs(a.x - x) + Math.abs(a.y - y) === 1;
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Leží obě pole na téže silnici? Průjezdná: silnice mezi nimi vede (souběžné se nespojují). U cesty (bay): silnice před nimi je táž nebo spojená.
function sameRoad(q, x, y, bay) {
  if (!bay) return roadJoined(x, y, q.x - x, q.y - y); const fronts = (a, b) => D4.map(([i, j]) => [a + i, b + j]).filter(([i, j]) => inMap(i, j) && state.road[j][i]), A = fronts(q.x, q.y);
  return fronts(x, y).some(([i, j]) => A.some(([u, v]) => (u === i && v === j) || (Math.abs(u - i) + Math.abs(v - j) === 1 && roadJoined(i, j, u - i, v - j))));
}
const bayAt = q => state.bld[q.y][q.x] !== B.STOP, front = (x, y) => D4.some(([i, j]) => inMap(x + i, y + j) && state.road[y + j][x + i]);
// Navazuje nové pole na pole q hotové zastávky? Pole u cesty navazuje ze všech stran, jen dvě pole na různých silnicích (průjezdná i u cesty) spojí teprve tah obdélníkem.
const linked = (q, x, y, bay) => bay !== bayAt(q) || (bay && (!front(x, y) || !front(q.x, q.y))) || sameRoad(q, x, y, bay);
const sides = l => [Math.max(...l.map(q => q.x)) - Math.min(...l.map(q => q.x)) + 1, Math.max(...l.map(q => q.y)) - Math.min(...l.map(q => q.y)) + 1];
export const fits = l => l.length <= PARTS && Math.max(...sides(l)) <= SIDE;
// Vozidlo, které jezdí mezi zastávkami a a b: ty se spojit nesmí, zůstalo by bez trasy.
export const between = (a, b) => state.trucks.find(k => (k.orders || []).some(o => o.id === a.id) && k.orders.some(o => o.id === b.id));
export const sameKind = (s, pax) => roadStop(s) && (s.kind === 'pax') === pax && (s.co || 0) === (state.asCo || 0);
// Které z hotových zastávek list se spojí do jedné i s novými poli fresh: první je ta největší (její jméno zůstane).
export function mergeable(list, fresh) {
  const out = []; let l = fresh.slice(); for (const s of [...list].sort((a, b) => stopTiles(b).length - stopTiles(a).length || a.id - b.id)) { const n = l.concat(stopTiles(s)); if (fits(n) && !out.some(q => between(q, s))) { out.push(s); l = n; } }
  return out;
}
// Zastávky, které nové pole (x, y) rozšíří a spojí: stojí těsně vedle, jsou stejného druhu (lidé, nebo zboží) a vejde se to do nejvyšší velikosti.
export const joinsAt = (x, y, pax, bay) => mergeable(state.stations.filter(s => sameKind(s, pax) && stopTiles(s).some(q => near(q, x, y) && linked(q, x, y, !!bay))), [{ x, y }]);
export function addPart(s, x, y, axis) { (s.more || (s.more = [])).push({ x, y, axis: axis || null }); }
// Zastávka b se stane součástí zastávky a: pole, čekající lidé, sklad zboží i místo v trasách.
export function absorb(a, b) {
  stopTiles(b).forEach(q => addPart(a, q.x, q.y, q.axis)); state.stations = state.stations.filter(s => s !== b);
  for (const f of ['pax', 'mail', 'city']) if (b[f]) { a[f] = a[f] || {}; for (const i in b[f]) a[f][i] = (a[f][i] || 0) + b[f][i]; }
  for (const c in b.cs || {}) { a.cs = a.cs || {}; a.cs[c] = (a.cs[c] || []).concat(b.cs[c]); }
  const fix = c => { for (const f of ['src', 'brd', 'at']) if (c[f] === b.id) c[f] = a.id; };
  for (const s of state.stations) { if (s.city && s.city[b.id]) { s.city[a.id] = (s.city[a.id] || 0) + s.city[b.id]; delete s.city[b.id]; } for (const l of Object.values(s.cs || {})) l.forEach(fix); }
  if (a.city) delete a.city[a.id];
  for (const k of state.trucks) { fix(k); (k.wagons || []).forEach(fix); (k.orders || []).forEach(o => { if (o.id === b.id) o.id = a.id; }); (k.city || []).forEach(g => { if (g.to === b.id) g.to = a.id; }); if (k.drive && k.drive.done === b.id) k.drive.done = a.id; if (k.out && !k.v) k.queue = 0; }
}
// Zbourané pole rozšířené zastávky: ostatní pole zůstanou. false = byla to celá zastávka.
export function dropPart(x, y) {
  const s = state.stations.find(q => q.more && q.more.length && stopTiles(q).some(t => t.x === x && t.y === y)); if (!s) return false;
  if (s.x === x && s.y === y) { const p = s.more.shift(); s.x = p.x; s.y = p.y; s.axis = p.axis; } else s.more = s.more.filter(q => q.x !== x || q.y !== y);
  if (!s.more.length) delete s.more; return true;
}
const onRoad = v => v.out && !v.air && !v.heli && !v.ship && v.type !== 'train';
// Kolik jiných vozidel na poli q stojí nebo na něj míří.
export function busyAt(k, q) { let n = 0; for (const v of state.trucks) { if (v === k || !onRoad(v)) continue; const e = v.path.length ? v.path[v.path.length - 1] : { x: Math.round(v.x), y: Math.round(v.y) }; if (e.x === q.x && e.y === q.y) n++; } return n; }
// Pole, na kterých stojí auta v obou pruzích: vozidlo je radši objede. null = žádné takové.
export function fullTiles(k, st, n = PER_TILE) { const l = stopTiles(st).filter(q => busyAt(k, q) >= n).map(q => q.x + ',' + q.y); return l.length ? new Set(l) : null; }
// Pole zastávky, kam má auto k (stojí na rx, ry) jet: nejvolnější, ze stejně volných nejvzdálenější od vjezdu, aby další auta nemusela objíždět. way(cíl, odkud, vyhnout se, brána) hledá cestu.
// Cesta se hledá jednou k zastávce a pak už jen kousek uvnitř (okolí 2 polí), takže ani velká zastávka nic nestojí.
export function pickStand(k, st, rx, ry, way) {
  const all = stopTiles(st), on = q => all.some(t => t.x === q.x && t.y === q.y), any = (x, y) => on({ x, y }), inside = any(rx, ry), p0 = inside ? [] : way(any, { x: rx, y: ry }); if (!p0) return null;
  const b = boxOf(st), box = (x, y) => x >= b.x - 2 && y >= b.y - 2 && x <= b.x + b.w + 1 && y <= b.y + b.h + 1, gate = (cx, cy, dx, dy) => box(cx + dx, cy + dy), without = (set, q) => { if (!set) return null; const o = new Set(set); o.delete(q.x + ',' + q.y); return o; };
  let i = p0.length - 1; while (i > 0 && box(p0[i - 1].x, p0[i - 1].y)) i--; const e = inside ? { x: rx, y: ry } : p0[i], pre = inside ? [] : p0.slice(0, i + 1), full = fullTiles(k, st), some = fullTiles(k, st, 1); let best = null;   // e = kde se cesta začne větvit k jednotlivým polím
  for (const q of all) {
    const own = q.x === e.x && q.y === e.y; if (own && inside) continue; const to = (x, y) => x === q.x && y === q.y; let far = own ? [] : null, jam = 0;
    if (!own) { far = way(to, e, without(some, q), gate); if (!far && some) { jam = 0.5; far = full && way(to, e, without(full, q), gate) || !full && way(to, e, null, gate); if (!far) { jam = 2; far = way(to, e, null, gate); } } } if (!far) continue;
    const c = { p: pre.concat(far), n: Math.min(PER_TILE, busyAt(k, q)) + jam, d: far.length }; if (!best || c.n < best.n || (c.n === best.n && c.d > best.d)) best = c;
  }
  return best ? best.p : way(any, { x: rx, y: ry });
}
// Je pole u cesty součástí větší zastávky? Uvnitř se auta míjejí pomalu a těsně.
export const inYard = (x, y) => { const b = state.bld[y][x]; if (!isStationBld(b) || b === B.STOP || b === B.RSTOP) return false; const s = stationAtTile(x, y); return !!s && !!s.more; };
// Smí auto k zastavit vedle stojícího auta v (na poli, kde k končí)? Vedle v nesmí nikdo stát ani tam mířit a obě se tam musí vejít.
export function besideFree(k, v, len) {
  const e = k.path[k.path.length - 1]; if (!e || Math.hypot(e.x - v.x, e.y - v.y) > 0.6 || v.side > 0.5 || len > 1.5) return false;
  return !state.trucks.some(w => (w.pass === v.id || (Math.abs(w.x - e.x) < 0.6 && Math.abs(w.y - e.y) < 0.6 && !w.path.length)) && w !== k && w !== v && onRoad(w));
}
