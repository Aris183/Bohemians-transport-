// Otáčení aut a autobusů: jako v OpenTTD se v průjezdné zastávce vozidlo neotočí na místě, ale pokračuje ve směru jízdy. Buď objede blok, nebo se otočí na nejbližší křižovatce či na konci silnice.
// Na místě se otočí, jen když to jinak nejde. Předtím bliká a pustí okolní provoz. Blinkry kreslí lab/world3d/blinkers.js podle turnSide().
import { state } from './state.js';
import { roadJoined, isPassable } from './world.js';
import { isCrossing } from './crossing.js';
import { isStationBld } from './config.js';
import { offRoad } from './drive.js';
import { isTrain, laneOf } from './trucks.js';

const FACE = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const TURN = { ahead: 12, loop: 24, blink: 40, hold: 160 };   // ahead = jak daleko (polí) se hledá místo k otočení, loop = o kolik polí smí být objížďka delší, blink = kroky blikání před otočením na místě (2 s), hold = nejdéle čeká na volno
const exits = (x, y) => FACE.filter(([a, b]) => isPassable(x + a, y + b) && roadJoined(x, y, a, b));
const roomy = (x, y) => !state.bridge[y][x] && !state.tunnel[y][x] && !isCrossing(x, y) && !isStationBld(state.bld[y][x]);
// p = nejkratší cesta z pole (x, y); find(x, y, avoid) = hledání stejného cíle odjinud. Vrátí cestu bez otočení na místě, nebo p.
// Kdo si jede pro proud (k.chg), jede nejkratší cestou.
export function onward(k, p, x, y, find) {
  const now = k.now; delete k.now;   // hráč poslal vozidlo jinam („Jet sem teď“): otočí se hned
  if (!p || !p.length || isTrain(k) || now || k.chg || k.drive || k.back || k.air || k.ship || k.heli || Math.hypot(k.x - x, k.y - y) > 0.05) return p; const f = FACE[k.face || 0], b = p[0];
  if (b.x !== x - f[0] || b.y !== y - f[1]) return p; if (!exits(x, y).some(([a, c]) => x + a !== b.x || y + c !== b.y)) return p;   // nejede zpátky, nebo stojí na konci silnice
  let best = null; const take = q => { if (q && (!best || q.length < best.length)) best = q; }, max = p.length + TURN.loop;
  const l = find(x, y, new Set([b.x + ',' + b.y])); if (l && l.length <= max) take(l);
  const way = []; let cx = x, cy = y, d = f;
  for (let i = 0; i < TURN.ahead; i++) {
    const e = exits(cx, cy).filter(q => q[0] !== -d[0] || q[1] !== -d[1]), n = e.find(q => q[0] === d[0] && q[1] === d[1]) || e[0]; if (!n) break; cx += n[0]; cy += n[1]; d = n; way.push({ x: cx, y: cy }); if (state.bld[cy][cx] && !isStationBld(state.bld[cy][cx])) break;   // vrata depa
    const m = exits(cx, cy).length; if (m === 2 || !roomy(cx, cy)) continue; const back = find(cx, cy, null); if (back) take([...way, ...back]); break;
  }
  return best && best.length <= max + TURN.ahead ? best : p;
}
// Otočení na místě (to = opačný směr): true = ještě nejeď, bliká nebo někdo jede kolem.
export function uTurnWaits(k, to) {
  if (k.drive || (to + 2) % 4 !== (k.face || 0)) { delete k.blinkN; return false; }
  if (k.blinkN === undefined) k.blinkN = (k.v || 0) < 0.005 ? TURN.blink : 1; if (k.blinkN > 0) { k.blinkN--; return true; }
  if (k.blinkN > -TURN.hold && busy(k)) { k.blinkN--; return true; } delete k.blinkN; return false;
}
// Jede někdo kolem? Hráč za volantem nebo předjíždějící zezadu, protijedoucí zepředu.
function busy(k) {
  const [fx, fy] = FACE[k.face || 0];
  for (const v of state.trucks) {
    if (v === k || !v.out || v.air || v.ship || v.heli || isTrain(v) || !(v.v > 0.004)) continue; const x = v.x - k.x, y = v.y - k.y, al = x * fx + y * fy, ac = Math.abs(-x * fy + y * fx); if (ac > 0.6) continue; const far = 0.8 + v.v * 28;   // kam dojede asi za 1,5 s
    if (v.drive || offRoad(v)) { if (Math.abs(al) < far) return true; } else if (v.side > 0.5 ? al > -far && al < 0.5 : v.face === ((k.face || 0) + 2) % 4 && al > -0.3 && al < far) return true;
  }
  return false;
}
// Blinkr: -1 vlevo, 1 vpravo, 0 nesvítí.
export function turnSide(k) {
  if (!k.out || isTrain(k) || k.air || k.ship || k.heli || k.drive || k.back || k.sink || k.broken > 0) return 0; if (k.blinkN !== undefined) return -1; if (k.pass && laneOf(k) > 0) return -1;
  let x = k.x, y = k.y, s = 0; const f = k.face || 0;
  for (let i = 0; i < k.path.length - 1 && i < 2; i++) { const c = k.path[i], n = k.path[i + 1]; s += Math.hypot(c.x - x, c.y - y); if (s > 1.1) return 0; const t = FACE.findIndex(q => q[0] === n.x - c.x && q[1] === n.y - c.y); if (t >= 0 && t !== f) { if (t !== (f + 2) % 4 && exits(c.x, c.y).length < 3) return 0; return t === (f + 1) % 4 ? 1 : -1; } x = c.x; y = c.y; }   // v pouhé zatáčce se nebliká
  return 0;
}
