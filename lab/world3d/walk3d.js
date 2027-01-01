// Hráč pěšky ve 3D světě: postava s chodícíma nohama, šipka nad autem po ruce a poloha pro kameru. Jen čte stav (src/walk.js) a kreslí; hru nemění.
import { Mesh } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { WALK, nearCar, placeOf } from '../../src/walk.js';
import { isWater } from '../../src/ships.js';
import { Buf } from './buf.js';
import { M, rideY, surfaceY } from './land.js';
import { figure, dress, pose } from './figure.js';
import { S3 } from './main.js';
import { modelOf } from '../../src/trucks.js';

const BIG = 1.12, TOP = 0.1;   // o kousek větší, ať je vidět i z dálky; výška vozovky nad terénem
let G = null, fig, man, legs, arms, knees, elbows, mark, n0 = -1, t0 = 0, W0 = null, yaw = 0, turn = 0; const A = { x: 0, y: 0, hd: 0, s: 0, v: 0 }, Z = { ...A }, Q = { ...A };
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function initWalk(scene, moving) {
  fig = figure(moving.mat); ({ root: G, man, legs, knees, arms, elbows } = fig); G.visible = false; scene.add(G);
  const b = new Buf(256); b.beam(0, 1.1, 0, 0, 2.3, 0, 0.5, '#ffd35a'); b.poly([[-0.75, 1.2, 0.12], [0.75, 1.2, 0.12], [0, 0, 0.12]], [0, 0, 1], '#ffd35a'); b.poly([[-0.75, 1.2, -0.12], [0.75, 1.2, -0.12], [0, 0, -0.12]], [0, 0, -1], '#ffd35a'); mark = new Mesh(b.geometry(), moving.mat); mark.visible = false; scene.add(mark);
}
// Směr kamery: otáčí se jen podle toho, jak moc hráč jde do strany, takže při chůzi k sobě se obraz nepřetočí.
export const turnView = v => { turn = v; };
export function walkPose(now, o) {
  const W = state.walk; if (!W || n0 < 0) return false; const t = Math.min(1, (now - t0) / 50); for (const f in A) Q[f] = A[f] + (f === 'hd' ? wrap(Z.hd - A.hd) : Z[f] - A[f]) * t;
  const X = Math.round(Q.x), Y = Math.round(Q.y); o.x = (Q.x + 0.5) * M; o.z = (Q.y + 0.5) * M; o.y = W.swim && isWater(X, Y) ? surfaceY(X, Y) : rideY(Q.x + 0.5, Q.y + 0.5) + (state.road[Y][X] ? TOP : 0);
  if (W.swim !== swam) { if (swam !== null && high !== null) step = high - o.y; swam = W.swim; } high = o.y; o.y += step;   // z břehu do vody a zpět plynule
  o.yaw = yaw; o.pit = o.rol = o.lean = o.dive = 0; return true;
}
const P = {}; let near = null, wait = 0, swam = null, step = 0, high = null, seated = false, wetness = 0;
// Hráč sedí v loďce, kterou řídí (jen v pohledu zvenku). Vesluje zády ke směru jízdy, u motoru sedí čelem.
function sail(now) {
  const k = state.trucks.find(v => v.boat && v.drive), r = k && S3.fleet.hide !== k && S3.fleet.rec.get(k); if (!r || !S3.fleet.pose(r, now, P)) { seated = false; return false; }
  if (!seated) { pose(fig, 'sit'); G.scale.setScalar(1); seated = true; } dress(fig); const m = modelOf(k), row = m.oars, f = (row ? -0.08 : -0.38) * m.len, c = Math.cos(P.yaw), s = Math.sin(P.yaw), w = row && r.stroke ? Math.cos(r.stroke) : 0;
  G.visible = true; G.position.set(P.x + c * f, P.y - 0.46 + f * Math.sin(P.pit), P.z + s * f); G.rotation.y = -P.yaw + (row ? Math.PI : 0); man.position.set(0, 0, 0); man.rotation.x = man.rotation.y = 0; man.rotation.z = row ? w * 0.13 : -0.05; for (const i of [0, 1]) { arms[i].rotation.z = 0.95 - w * 0.35; elbows[i].rotation.z = 0.7 + w * 0.5; } return true;
}
// Plavání: v pohybu leží na břiše a kraulem zabírá rukama, na místě šlape vodu a kouká mu hlava a ramena.
function swim(W, dt, now) {
  wetness += ((W.swim ? 1 : 0) - wetness) * Math.min(1, dt * 7); if (wetness < 0.01) { man.position.x = 0; for (const i of [0, 1]) arms[i].rotation.x = (i ? -1 : 1) * 0.1; return; }
  const go = Math.min(1, Q.v / (WALK * 0.3)), e = wetness, a = Q.s / 0.13 * Math.PI + now / 2600, t = now / 420, mix = (o, f, v) => { o.rotation[f] += (v - o.rotation[f]) * e; };
  man.rotation.x *= 1 - e; man.rotation.y *= 1 - e; man.rotation.z += (-0.12 - 1.33 * go - man.rotation.z) * e; man.position.y += ((-1.42 + go * 1.27 + Math.sin(t) * 0.03) - man.position.y) * e; man.position.x = -0.9 * go * e;
  for (const i of [0, 1]) { const f = a + i * Math.PI, s = i ? -1 : 1; mix(arms[i], 'z', go > 0.3 ? wrap(-f) : 0.9 + Math.sin(t + i) * 0.35); mix(arms[i], 'x', s * (go > 0.3 ? 0.12 : 0.9)); mix(elbows[i], 'z', go > 0.3 ? 0.25 + 0.5 * Math.max(0, Math.sin(f)) : 0.5); mix(legs[i], 'z', go > 0.3 ? Math.sin(now / 95 + i * Math.PI) * 0.22 : Math.sin(t * 1.6 + i * Math.PI) * 0.4); mix(knees[i], 'z', -0.25); }
}
// Krok: fáze přibývá podle ujeté dráhy (delší krok při běhu), chůze a běh se plynule prolínají podle rychlosti. Výška pánve se dopočítá z nohy na zemi, takže chodidlo neklouže ani nevisí.
let ph = 0, s0 = 0, sp = 0; const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, bend = (a, b, k) => a + (b - a) * k, THIGH = 0.43, SHIN = 0.5;
function gait(dt, now) {
  let ds = Q.s - s0; s0 = Q.s; if (ds < 0 || ds > 1) ds = 0; sp += (Q.v / WALK - sp) * Math.min(1, dt * 9); ph = (ph + ds * M / (0.5 + 1.05 * Math.max(0, sp)) * Math.PI) % (Math.PI * 2); stride(fig, ph, sp, now);
}
// Póza postavy ve fázi kroku ph při rychlosti v (1 = běh)
export function stride({ man, legs, knees, arms, elbows }, ph, v, now = 0) {
  v = Math.max(0, v); const r = sm((v - 0.45) / 0.45), q = sm(v / 0.22);
  const breath = Math.sin(now / 900) * 0.02 * (1 - q); let low = 0;
  for (const i of [0, 1]) {
    const f = ph + i * Math.PI, c = Math.cos(f), up = Math.pow(Math.max(0, -Math.sin(f - bend(0.35, 0.1, r))), 1.4), land = Math.max(0, Math.sin(f + 0.5)), hip = (bend(0.06, 0.16, r) + bend(0.4, 0.68, r) * c) * q + bend(0, 0.25, r) * up * q, knee = -0.04 - (bend(0.95, 1.6, r) * up + bend(0.14, 0.3, r) * land) * q, arm = Math.cos(f + Math.PI);
    legs[i].rotation.z = hip; knees[i].rotation.z = knee; arms[i].rotation.z = (bend(0.02, -0.12, r) + bend(0.34, 0.62, r) * arm) * q + breath; arms[i].rotation.x = (i ? -1 : 1) * bend(0.09, 0.14, r * q); elbows[i].rotation.z = 0.16 + (bend(0.14, 1.15, r) + bend(0.16, 0.3, r) * arm) * q + breath; low = Math.max(low, THIGH * Math.cos(hip) + SHIN * Math.cos(hip + knee));
  }
  man.position.y = low - THIGH - SHIN + 0.055 * r * q * Math.abs(Math.sin(ph)); man.rotation.set(Math.sin(ph) * 0.025 * q, Math.cos(ph) * bend(-0.07, -0.12, r) * q, bend(-0.03, -0.13, r) * q);
}
export function walkFrame(dt, now) {
  const W = state.walk; if (W !== W0) { W0 = W; n0 = -1; near = null; wait = 0; if (W) { yaw = W.hd; turn = 0; } } if (!W) { swam = high = null; step = wetness = 0; mark.visible = false; if (!sail(now)) G.visible = false; return; } if (seated) { pose(fig, 'stand'); seated = false; }
  if (W.n !== n0) { const first = n0 < 0; Object.assign(A, Z); for (const f in Z) Z[f] = W[f]; if (first || Math.hypot(A.x - Z.x, A.y - Z.y) > 1) Object.assign(A, Z); n0 = W.n; t0 = now; }
  step *= Math.exp(-dt * 7); yaw = wrap(yaw + turn * dt); walkPose(now, P); dress(fig); G.visible = true; G.position.set(P.x, P.y, P.z); G.rotation.y = -Q.hd; gait(dt, now); G.scale.setScalar(BIG);
  swim(W, dt, now);
  if ((wait -= dt) <= 0) { near = nearCar(); wait = 0.15; } mark.visible = !!near && !near.ok && state.trucks.includes(near.k); if (mark.visible) { const p = placeOf(near.k); mark.position.set((p.x + 0.5) * M, rideY(p.x + 0.5, p.y + 0.5) + 4.4 + Math.sin(now / 260) * 0.25, (p.y + 0.5) * M); mark.rotation.y = now / 700; }
}
