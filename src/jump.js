// Parašutista: výskok z letadla nebo vrtulníku, volný pád, padák, řízení a přistání u cíle. Simulace, nezná obrazovku (ovládání a kreslení: lab/world3d/flyui.js, skydive.js).
// state.jump = { x, y, h: výška v polích jako k.drive.h, z: nad zemí, g, hd, v, vz, open, steer, pitch, tx, ty: cíl, sp: rychlost hry před výskokem, done: null, nebo { d: polí od cíle, pts, where, text } }. Neukládá se.
// Vždy dopadne dobře: padák se nejpozději nad zemí otevře sám. Letadlo po výskoku převezme pilot; jen když to hráč výslovně zvolí, nezůstane v něm nikdo a spadne (lost).
import { B, N, NY, T } from './config.js';
import { state, notify } from './state.js';
import { settings } from './settings.js';
import { groundAt, inMap } from './world.js';
import { flying, HL, tall } from './fly.js';
import { handOver } from './drive.js';
import { playSound } from './wreck.js';
import { firmNews } from './hq.js';
import { isHeli, isPlane } from './trucks.js';

export const JUMP_MIN = 1.8, OPEN_AT = 1;   // nejnižší výška pro výskok a výška, kde se padák otevře sám (pole nad zemí; 1 pole = 300 m na výškoměru)
const FALL = 0.05, SINK = 0.011, GLIDE = 0.05, METRES = 12;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const canJump = k => (isPlane(k) || isHeli(k)) && k.out && (k.z || 0) >= JUMP_MIN && !state.jump && ['cruise', 'circle', 'fly', 'land'].includes(k.ph) && inMap(Math.round(k.x), Math.round(k.y));
export const canLeave = k => canJump(k) && flying(k) && k.drive.mode === 'air' && settings.crashDamage !== false;   // vyskočit a nechat letadlo spadnout

const open = (x, y) => inMap(x, y) && x > 1 && y > 1 && x < N - 2 && y < NY - 2 && state.map[y][x] === T.GRASS && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.pline[y][x] && !state.stock[y][x];
// Cíl na volné louce, kam se dá z téhle výšky doklouzat: co nejblíž bodu před letadlem.
function pickTarget(k) {
  const d = 2.5 + (k.z || 0) * 0.9, cx = k.x + Math.cos(k.hd) * d, cy = k.y + Math.sin(k.hd) * d; let best = null, bd = 1e9;
  for (let y = Math.round(cy) - 5; y <= cy + 5; y++) for (let x = Math.round(cx) - 5; x <= cx + 5; x++) if (open(x, y)) { const q = Math.hypot(x - cx, y - cy) + Math.abs(groundAt(x + 0.1, y + 0.1) - groundAt(x + 0.9, y + 0.9)); if (q < bd) { bd = q; best = { x, y }; } }
  return best || { x: clamp(Math.round(cx), 2, N - 3), y: clamp(Math.round(cy), 2, NY - 3) };
}
export function jump(k, leave) {
  if (leave ? !canLeave(k) : !canJump(k)) return false;
  const t = pickTarget(k), D = k.drive, sp = D && D.sp >= 0 ? D.sp : state.speedIndex; state.jump = { x: k.x, y: k.y, h: (k.g || 0) * HL + k.z, z: k.z, g: k.g || 0, hd: k.hd, v: Math.min(0.09, k.v), vz: 0, bk: 0, open: 0, steer: 0, pitch: 0, tx: t.x, ty: t.y, sp, n: 0, done: null, from: k.id };
  if (leave) { D.mode = 'lost'; D.sp = -1; D.gas = 0; k.returning = k.service = false; } else if (D) handOver(k); state.speedIndex = 0; playSound('bump'); state.hudDirty = true; return true;
}
export function steerJump(steer, pitch) { const J = state.jump; if (J) { J.steer = clamp(steer, -1, 1); J.pitch = clamp(pitch, -1, 1); } }
export function openChute() { const J = state.jump; if (J && !J.open && !J.done) { J.open = 1; playSound('chute'); } }
export function endJump() { const J = state.jump; if (J && !J.done && J.sp >= 0) state.speedIndex = J.sp; state.jump = null; }
export function jumpStep() {
  const J = state.jump; if (!J) return; J.n++; if (J.done) return;
  const c = Math.cos(J.hd), s = Math.sin(J.hd); if (J.open) J.open = Math.min(40, J.open + 1);
  const k = J.open / 40, vz = J.open ? -(SINK - J.pitch * (J.pitch > 0 ? 0.004 : 0.012)) : -FALL, v = J.open ? GLIDE * (1 - (J.pitch > 0 ? 0.55 : 0.25) * J.pitch) : 0.03 - J.pitch * 0.015;   // páka k sobě (+) brzdí a zpomalí klesání, od sebe klesá rychleji
  J.vz += clamp(vz - J.vz, -0.0025, 0.004); J.v += (v - J.v) * 0.05; J.bk += (J.steer * (J.open ? 0.5 : 0.25) - J.bk) * 0.1; J.hd += J.bk * (J.open ? 0.075 * k : 0.05);
  J.x = clamp(J.x + c * J.v, 0, N - 1); J.y = clamp(J.y + s * J.v, 0, NY - 1); J.h += J.vz; J.g = groundAt(J.x + 0.5, J.y + 0.5); J.z = J.h - J.g * HL;
  const x = Math.round(J.x), y = Math.round(J.y), top = Math.min(0.9, tall(x, y)); if (!J.open && J.z < top + OPEN_AT) { openChute(); J.vz = Math.max(J.vz, -0.05); } if (J.z <= top) land(J, x, y, top);
}
function land(J, x, y, top) {
  J.z = top; J.h = J.g * HL + top; J.v = J.vz = J.bk = 0; const b = state.bld[y][x], d = Math.hypot(J.x - J.tx, J.y - J.ty), m = Math.round(d * METRES), pts = Math.max(0, Math.round(100 - Math.max(0, d * METRES - 2) * 2.5));
  const where = b ? b === B.HOUSE ? 'na střeše domu, hasiči přistavili žebřík' : 'na střeše, hasiči přistavili žebřík' : state.bridge[y][x] ? 'na mostě' : state.map[y][x] === T.WATER ? 'do vody, vylovil ho rybář' : state.map[y][x] === T.FOREST ? 'do koruny stromu, hasiči ho sundali' : state.rail[y][x] ? 'vedle kolejí' : state.road[y][x] ? 'na silnici' : 'na louce';
  J.done = { d, m, pts, where, wet: !b && !state.bridge[y][x] && state.map[y][x] === T.WATER }; if (J.sp >= 0) state.speedIndex = J.sp; playSound(J.done.wet ? 'splash' : 'bump');
  notify('🪂 Parašutista přistál ' + where + ', ' + m + ' m od cíle: <b>' + pts + ' bodů</b>.'); if (pts >= 80) firmNews('parašutista z letadla firmy přistál ' + m + ' m od cíle a získal ' + pts + ' bodů ze 100.'); state.hudDirty = true;
}
