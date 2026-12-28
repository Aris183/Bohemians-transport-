// Předjíždění aut a autobusů. Simulace, nezná obrazovku. k.side = kde v silnici auto jede (0 = svůj pruh, 1 = protisměr), k.pass = číslo vozidla, které právě předjíždí.
// Předjíždí se stojící auto (nakládá, porucha) i výrazně pomalejší za jízdy, a to jen na rovném úseku bez přejezdu, mostu a tunelu, když je protisměr dost daleko volný
// a za předjížděným je místo na zařazení. Kdo z kterého auta vidí překážku, řeší blockedAhead v trucks.js.
import { N, NY } from './config.js';
import { state } from './state.js';
import { isTrain, modelOf, lenOf } from './trucks.js';
import { offRoad } from './drive.js';
import { roadGrip } from './weather.js';
import { oneWayFor } from './oneway.js';
import { besideFree, inYard } from './stands.js';

const FACE = [[1, 0], [0, 1], [-1, 0], [0, -1]], MAX = 10, SHIFT = 0.9;   // MAX = nejdelší předjíždění v polích, SHIFT = na jaké dráze auto přejede do druhého pruhu
const TURN_MAX = 300;
export const ROOM = 0.55;   // takový odstup si nechá, kdo čeká na předjetí stojícího auta, aby mohl vybočit
export const PATIENT = 20;   // po tolika krocích čekání na obsazenou zastávku auto zastaví vedle v protisměru, když je volno
const onRoad = v => v.out && !v.air && !v.ship && !v.boat && !v.heli && !isTrain(v);
// Stojí proto, že se tam zastavilo (nakládá, porucha, nemá cestu), ne v koloně, před závorami nebo mostem.
export const parked = v => !v.v && !(v.gate > 0) && !v.gateQ && !v.lift && !(v.queue > 0) && (v.broken > 0 || v.wait > 0 || !v.path.length);
// Kde je v podle auta k: along = o kolik polí vpředu, across = o kolik stranou, rel = 0 stejný směr, 2 protisměr, 1 a 3 napříč.
function see(k, v) { const [fx, fy] = FACE[k.face || 0], x = v.x - k.x, y = v.y - k.y; return { along: x * fx + y * fy, across: Math.abs(-x * fy + y * fx), rel: ((v.face || 0) - (k.face || 0) + 4) % 4 }; }
// Rovná volná silnice po trase na need polí? stop = trasa smí končit dřív (zastaví se vedle).
function clearRoad(k, need, stop, one) {   // one = jednosměrka: předjíždí se i na mostě a v tunelu
  const [fx, fy] = FACE[k.face || 0]; let x = Math.round(k.x), y = Math.round(k.y), s = 0;
  for (const p of k.path) {
    if ((p.x - x || p.y - y) && (p.x - x !== fx || p.y - y !== fy)) return false; x = p.x; y = p.y;
    if (x < 0 || y < 0 || x >= N || y >= NY || !(state.road[y][x] || state.bld[y][x] || (one && (state.bridge[y][x] || state.tunnel[y][x]))) || state.rail[y][x] || (!one && (state.bridge[y][x] || state.tunnel[y][x]))) return false;
    s = (x - k.x) * fx + (y - k.y) * fy; if (s >= need) return true;
  }
  return stop;
}
// Má auto k začít předjíždět? lead = nejbližší auto vpředu ve stejném pruhu, max = rychlost, kterou by k teď jelo.
export function startPass(k, lead, max) {
  if (k.pass || k.side > 0 || k.drive || k.rot || !lead || lead.side > 0 || lead.drive || offRoad(lead) || lead.face !== k.face || !k.path.length) return false;
  const still = parked(lead), jam = !lead.v && !still, end = k.path[k.path.length - 1], beside = still && ((k.queue || 0) > PATIENT || k.path.length === 1) && besideFree(k, lead, lenOf(k) + lenOf(lead));
  if (jam || (still && !(lead.wait > 5 || lead.broken > 5 || beside))) return false;
  const ratio = still ? 0 : Math.max(lead.v, modelOf(lead).speed * roadGrip()) / max; const lane2 = oneWayFor(k, 24); if (ratio > (lane2 ? 0.95 : 0.87)) return false;
  // všechna auta v pruhu před ním: předjede celou řadu, za kterou se vejde
  const near = []; for (const v of state.trucks) if (Math.abs(v.x - k.x) < 24 && Math.abs(v.y - k.y) < 24 && v !== k && onRoad(v)) near.push([v, see(k, v)]);
  const L = lenOf(k), row = near.filter(([v, q]) => q.rel === 0 && q.across < 0.3 && q.along > 0 && !(v.side > 0.5)).sort((a, b) => a[1].along - b[1].along);
  let D = 0; for (const [v, q] of row) { if (D && q.along - lenOf(v) / 2 - 0.3 > D + L / 2) break; if (!still && v !== lead && !v.v) return false; if (still && v !== lead && !parked(v) && !(v.queue > 0)) return false; D = q.along + (lenOf(v) + L) / 2 + 0.35; if (D > (lane2 ? 12 : 7)) return false; }
  if (!D) return false; const way = Math.hypot(end.x - k.x, end.y - k.y), yard = still && way > D && way < D + 3 && inYard(end.x, end.y), need = beside ? way + 0.3 : Math.min(D / (1 - ratio) + SHIFT, yard ? way + 0.3 : 1e9); const one = lane2 >= need; if (need > (one ? 22 : MAX) || !clearRoad(k, need, beside || yard, one)) return false;   // one = celé předjíždění se vejde na jednosměrku: levý pruh je volný vždy
  for (const [v, q] of near) {
    if (offRoad(v)) { if (q.along > -1 && q.along < need + 1 && q.across < 1) return false; continue; }
    if (q.rel === 2 && q.across < 0.3 && q.along > -0.6 && q.along < (parked(v) ? need + 1.2 : need * 2.1 + 1.5)) return false;
    if (q.rel % 2 && q.across < 1.3 && q.along > -0.3 && q.along < need + 1 && v.path.length) return false;   // někdo vjíždí ze strany
    if (one && q.rel === 0 && v.side > 0) { const h = (L + lenOf(v)) / 2 + 0.3; if (q.along > -h - Math.max(0, (v.v || 0) - (k.v || 0)) * 40 && q.along < h) return false; continue; }   // v levém pruhu smí jet víc aut za sebou
    if (q.rel === 0 && v.side > 0 && q.across < 0.6 && q.along > -3 && q.along < need + 1) return false;   // už tu někdo předjíždí
  }
  k.pass = lead.id; k.queue = 0; return true;
}
// Po každém kroku: kdo je v protisměru, zařadí se, jakmile je vedle něj volno. sp = ujetá dráha.
export function steerPass(k, sp) {
  if (!k.pass && !k.side) return; const L = lenOf(k); let busy = false;
  for (const v of state.trucks) { if (Math.abs(v.x - k.x) > 9 || Math.abs(v.y - k.y) > 9 || v === k || !onRoad(v) || offRoad(v)) continue; const q = see(k, v), h = (L + lenOf(v)) / 2; if (v.side > 0.5) { if (q.rel === 2 && q.across < 0.3 && Math.abs(q.along) < h + 0.3) { busy = true; break; } continue; } if (q.rel === 0 && q.across < 0.3 && (v.id === k.pass ? q.along > -h - 0.12 && q.along < 6 : q.along > -h - 0.12 && q.along < h + 0.3)) { busy = true; break; } }
  if (!busy) k.pass = 0; const want = k.pass || busy ? 1 : 0, s = (k.side || 0) + (want ? 1 : -1) * sp / SHIFT; k.side = Math.max(0, Math.min(1, s)); if (!k.pass && !k.side) { delete k.pass; delete k.side; }
}
// Auto se chce na místě otočit zpátky (z konečné), ale pruh, do kterého by přejelo, je obsazený: vyjede ve svém dnešním pruhu a zařadí se až za stojícím autem.
// Když je obsazený i ten, počká (true), nejdéle TURN_MAX kroků, aby se provoz nezasekl.
export function turnHolds(k, to) {
  if (k.drive || k.side || (to + 2) % 4 !== (k.face || 0)) { delete k.turnQ; return false; }
  let full = false, behind = false; for (const v of state.trucks) {
    if (v === k || !onRoad(v) || offRoad(v) || Math.abs(v.x - k.x) > 4 || Math.abs(v.y - k.y) > 4) continue; const q = see(k, v), h = (lenOf(k) + lenOf(v)) / 2; if (q.rel % 2 || q.across >= 0.3) continue;
    const mine = (q.rel === 0) === !(v.side > 0.5);   // stojí ve stejném pruhu jako k teď
    if (!mine && Math.abs(q.along) < h + 0.1) full = true; if (mine && q.along < -0.05 && q.along > -3.5) behind = true;
  }
  if (!full || (k.turnQ || 0) >= TURN_MAX) { delete k.turnQ; return false; }
  if (behind) { k.turnQ = (k.turnQ || 0) + 1; return true; }
  delete k.turnQ; k.side = 1e-9; return false;   // turnPass z toho udělá 1 = jede dál v pruhu, kde stojí
}
// Auto se otočilo: zpátky = z protisměru je rázem jeho pruh.
export function turnPass(k, from, to) { if (!k.side && !k.pass) return; k.pass = 0; if ((from + 2) % 4 === to) k.side = 1 - (k.side || 0); }
