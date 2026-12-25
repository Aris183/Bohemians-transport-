// Hráč pěšky ve 3D světě: postava s chodícíma nohama, šipka nad autem po ruce a poloha pro kameru. Jen čte stav (src/walk.js) a kreslí; hru nemění.
import { Mesh, Group } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { WALK, nearCar, placeOf } from '../../src/walk.js';
import { Buf } from './buf.js';
import { M, rideY } from './land.js';
import { person } from './skydive.js';

const BIG = 1.12, STRIDE = 0.075, TOP = 0.1;   // o kousek větší, ať je vidět i z dálky; délka kroku v polích; výška vozovky nad terénem
let G = null, man, legs, arms, mark, n0 = -1, t0 = 0, W0 = null, yaw = 0, turn = 0; const A = { x: 0, y: 0, hd: 0, s: 0, v: 0 }, Z = { ...A }, Q = { ...A };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const limb = (y, z, col, foot) => { const b = new Buf(256); if (foot) { b.beam(0, 0, 0, 0, -0.86, 0, 0.21, col); b.box(-0.09, 0.2, -0.95, -0.8, -0.09, 0.09, '#262a2e', { bottom: true }); } else { b.beam(0, 0, 0, 0.06, -0.55, 0, 0.15, col); b.box(-0.02, 0.13, -0.68, -0.54, -0.06, 0.06, '#e0b08c', { bottom: true }); } return { b, y, z }; };
export function initWalk(scene, moving) {
  G = new Group(); G.visible = false; G.rotation.order = 'YXZ'; const mesh = (b, to) => { const m = new Mesh(b.geometry(), moving.mat); m.frustumCulled = false; m.castShadow = true; to.add(m); return m; };
  man = new Group(); G.add(man); mesh(person('walk'), man); const set = l => l.map(q => { const m = mesh(q.b, man); m.position.set(0, q.y, q.z); return m; });
  legs = set([limb(0.95, -0.14, '#2a3a5c', true), limb(0.95, 0.14, '#2a3a5c', true)]); arms = set([limb(1.56, -0.36, '#e2592b'), limb(1.56, 0.36, '#e2592b')]); scene.add(G);
  const b = new Buf(256); b.beam(0, 1.1, 0, 0, 2.3, 0, 0.5, '#ffd35a'); b.poly([[-0.75, 1.2, 0.12], [0.75, 1.2, 0.12], [0, 0, 0.12]], [0, 0, 1], '#ffd35a'); b.poly([[-0.75, 1.2, -0.12], [0.75, 1.2, -0.12], [0, 0, -0.12]], [0, 0, -1], '#ffd35a'); mark = new Mesh(b.geometry(), moving.mat); mark.visible = false; scene.add(mark);
}
// Směr kamery: otáčí se jen podle toho, jak moc hráč jde do strany, takže při chůzi k sobě se obraz nepřetočí.
export const turnView = v => { turn = v; };
export function walkPose(now, o) {
  const W = state.walk; if (!W || n0 < 0) return false; const t = Math.min(1, (now - t0) / 50); for (const f in A) Q[f] = A[f] + (f === 'hd' ? wrap(Z.hd - A.hd) : Z[f] - A[f]) * t;
  o.x = (Q.x + 0.5) * M; o.z = (Q.y + 0.5) * M; o.y = rideY(Q.x + 0.5, Q.y + 0.5) + (state.road[Math.round(Q.y)][Math.round(Q.x)] ? TOP : 0); o.yaw = yaw; o.pit = o.rol = o.lean = o.dive = 0; return true;
}
const P = {}; let near = null, wait = 0;
export function walkFrame(dt, now) {
  const W = state.walk; if (W !== W0) { W0 = W; n0 = -1; near = null; wait = 0; if (W) { yaw = W.hd; turn = 0; } } if (!W) { G.visible = mark.visible = false; return; }
  if (W.n !== n0) { const first = n0 < 0; Object.assign(A, Z); for (const f in Z) Z[f] = W[f]; if (first || Math.hypot(A.x - Z.x, A.y - Z.y) > 1) Object.assign(A, Z); n0 = W.n; t0 = now; }
  yaw = wrap(yaw + turn * dt); walkPose(now, P); G.visible = true; G.position.set(P.x, P.y, P.z); G.rotation.y = -Q.hd; const a = Q.s / STRIDE * Math.PI, q = Math.min(1, Q.v / WALK * 1.6), w = Math.sin(a) * 0.72 * q;
  legs[0].rotation.z = w; legs[1].rotation.z = -w; arms[0].rotation.z = -w * 0.85; arms[1].rotation.z = w * 0.85; man.position.y = (Math.abs(Math.cos(a)) * 0.07 - 0.04) * q; man.rotation.z = -0.1 * q; G.scale.setScalar(BIG);
  if ((wait -= dt) <= 0) { near = nearCar(); wait = 0.15; } mark.visible = !!near && !near.ok && state.trucks.includes(near.k); if (mark.visible) { const p = placeOf(near.k); mark.position.set((p.x + 0.5) * M, rideY(p.x + 0.5, p.y + 0.5) + 4.4 + Math.sin(now / 260) * 0.25, (p.y + 0.5) * M); mark.rotation.y = now / 700; }
}
