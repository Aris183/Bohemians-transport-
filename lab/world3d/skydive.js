// Parašutista s padákem, cíl na zemi, kruhy sestupu k letišti, výbuch a ohořelé místo po letadle. Jen čte stav (src/jump.js, src/fly.js, src/crash.js) a kreslí; hru nemění.
// Kruhy a krátery jsou instance, postava, padák a cíl po jedné síti; když nejsou potřeba, nekreslí se nic.
import { Mesh, InstancedMesh, Object3D, DynamicDrawUsage, Group } from '../vendor/three.min.js';
import { T } from '../../src/config.js';
import { state } from '../../src/state.js';
import { flying, target, SLOPE, HL } from '../../src/fly.js';
import { airGeom, layoutOf } from '../../src/air.js';
import { isHeli } from '../../src/trucks.js';
import { crashed } from '../../src/crash.js';
import { tileBase } from '../../src/world.js';
import { Buf } from './buf.js';
import { M, groundY, inM } from './land.js';

const RINGS = [2, 3.5, 5.5, 8, 11], dummy = new Object3D(), TAU = Math.PI * 2; let G = null, mv = null, man, fly, chute, spot, ring, burn, J0 = null, seen = null, boom = 0, burnt = [];
const A = { x: 0, y: 0, z: 0, yaw: 0, rol: 0 }, Z = { ...A }; let n0 = -1, t0 = 0;   // poloha skokana v minulém a posledním kroku hry
const still = b => { const m = new Mesh(b.geometry(), mv.mat); m.visible = false; m.frustumCulled = false; m.castShadow = true; G.add(m); return m; };
const many = (b, n) => { const m = new InstancedMesh(b.geometry(), mv.mat, n); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(DynamicDrawUsage); G.add(m); return m; };

// Postava (metry, zvětšená o třetinu, ať je z dálky vidět): vpředu = +X. up = visí na padáku, 'walk' = jen trup a hlava pro chůzi (nohy a ruce hýbe walk3d.js), jinak leží ve volném pádu s rozpaženýma rukama.
export function person(up) {
  const b = new Buf(1024), S = '#e2592b', L = '#2a3a5c', H = '#f3f0e6', K = '#262a2e', o = { bottom: true };
  if (up) { b.box(-0.2, 0.2, 0.95, 1.65, -0.3, 0.3, S, o); b.box(-0.16, 0.18, 1.7, 2.1, -0.18, 0.18, H, o); b.box(0.1, 0.2, 1.82, 1.98, -0.15, 0.15, K, o); if (up === 'walk') return b; b.box(-0.4, -0.2, 1, 1.6, -0.24, 0.24, K, o); for (const s of [-1, 1]) { b.beam(0, 1.5, s * 0.36, 0.05, 2.3, s * 0.5, 0.16, S); b.beam(0, 1, s * 0.15, 0.22, 0.45, s * 0.17, 0.2, L); b.beam(0.22, 0.45, s * 0.17, 0.05, 0, s * 0.17, 0.17, L); b.box(-0.05, 0.25, -0.08, 0.05, s * 0.17 - 0.09, s * 0.17 + 0.09, K, o); } }
  else { b.box(-0.35, 0.4, -0.15, 0.2, -0.3, 0.3, S, o); b.box(0.45, 0.85, -0.1, 0.28, -0.18, 0.18, H, o); b.box(0.78, 0.88, 0, 0.16, -0.15, 0.15, K, o); b.box(-0.25, 0.3, 0.2, 0.42, -0.24, 0.24, K, o); for (const s of [-1, 1]) { b.beam(0.25, 0.05, s * 0.3, 0.35, 0.15, s * 0.85, 0.17, S); b.beam(0.35, 0.15, s * 0.85, 0.75, 0.3, s * 0.9, 0.15, S); b.beam(-0.35, 0, s * 0.17, -0.85, 0, s * 0.35, 0.21, L); b.beam(-0.85, 0, s * 0.35, -1.15, 0.45, s * 0.38, 0.18, L); } }
  return b;
}
// Padák: prohnuté křídlo z pruhů, šňůry sbíhající se k ramenům.
function canopy() {
  const b = new Buf(2048), C = ['#e8432e', '#fbf4e2', '#f2b632', '#fbf4e2'], R = 6.2, q = 9, P = (i, x, d) => { const a = (i / q - 0.5) * 1.75; return [x, 1.9 + Math.cos(a) * (R + d) - 0.2, Math.sin(a) * (R + d)]; };
  for (let i = 0; i < q; i++) { const a = ((i + 0.5) / q - 0.5) * 1.75, c = C[i % 4], n = [0, Math.cos(a), Math.sin(a)], w = [0, -n[1], -n[2]]; b.poly([P(i, 1.4, 0.35), P(i + 1, 1.4, 0.35), P(i + 1, -1.5, 0.1), P(i, -1.5, 0.1)], [0.1, n[1], n[2]], c); b.poly([P(i, 1.4, 0), P(i + 1, 1.4, 0), P(i + 1, -1.5, 0), P(i, -1.5, 0)], w, c); b.poly([P(i, 1.4, 0), P(i + 1, 1.4, 0), P(i + 1, 1.4, 0.35), P(i, 1.4, 0.35)], [1, 0, 0], '#4a4f55'); b.poly([P(i, -1.5, 0), P(i + 1, -1.5, 0), P(i + 1, -1.5, 0.1), P(i, -1.5, 0.1)], [-1, 0, 0], c); }
  for (let i = 0; i <= q; i += 1.5) for (const x of [1.1, -1.1]) { const p = P(i, x, 0); b.beam(0, 2, i < q / 2 ? -0.35 : 0.35, p[0], p[1], p[2], 0.035, '#e9e6da', true); } return b;
}
const disc = (b, r0, r1, y, c, n = 24, wob) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, e = (i + 1) / n * TAU, f = (r, t, k) => { const q = r * (wob ? 1 + wob * Math.sin(k * 2.4) * Math.cos(k * 1.3) : 1); return [Math.cos(t) * q, y, Math.sin(t) * q]; }, P = r0 ? [f(r0, a, i), f(r1, a, i), f(r1, e, (i + 1) % n), f(r0, e, (i + 1) % n)] : [[0, y, 0], f(r1, a, i), f(r1, e, (i + 1) % n)]; b.poly(P, [0, 1, 0], c); } };
export function initSky(scene, moving) {
  mv = moving; G = new Group(); scene.add(G); man = still(person(true)); fly = still(person(false)); chute = still(canopy());
  const t = new Buf(2048); disc(t, 0, 1.1, 0.5, '#f6d13a'); disc(t, 1.1, 2.4, 0.48, '#d8332a'); disc(t, 2.4, 3.7, 0.46, '#fbf7ea'); disc(t, 3.7, 5, 0.44, '#d8332a'); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, e = (i + 1) / 24 * TAU; t.poly([[Math.cos(a) * 5, -2, Math.sin(a) * 5], [Math.cos(e) * 5, -2, Math.sin(e) * 5], [Math.cos(e) * 5, 0.44, Math.sin(e) * 5], [Math.cos(a) * 5, 0.44, Math.sin(a) * 5]], [Math.cos(a), 0, Math.sin(a)], '#a8241d'); }
  t.box(5.4, 5.55, 0, 5, -0.07, 0.07, '#e8e6de'); t.box(5.55, 7.4, 3.8, 5, -0.03, 0.03, '#f28a1e'); spot = still(t); spot.castShadow = false;
  const r = new Buf(1024); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, e = (i + 1) / 24 * TAU; r.beam(0, Math.sin(a) * 8, Math.cos(a) * 8, 0, Math.sin(e) * 8, Math.cos(e) * 8, 0.55, i % 6 < 3 ? '#ffe14a' : '#ffffff'); } ring = many(r, RINGS.length);
  const c = new Buf(2048); disc(c, 0, 4.4, 0.16, '#2b2622', 18, 0.14); disc(c, 0, 2.2, 0.2, '#15120f', 14, 0.1); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + (i % 3) * 0.1, d = 2.3 + (i * 7 % 5) * 0.12, s = 0.3 + (i * 5 % 4) * 0.12; c.box(Math.cos(a) * d - s, Math.cos(a) * d + s, 0, 0.22 + s * 0.6, Math.sin(a) * d - s, Math.sin(a) * d + s, i % 2 ? '#4d3b2b' : '#3a2d22'); }
  c.box(-0.9, 1.1, 0.1, 0.75, -0.6, 0.5, '#7d848a'); c.beam(-1.6, 0.2, 1, -0.3, 1.9, 0.4, 0.28, '#9aa1a6'); c.beam(0.6, 0.2, -1.3, 2, 0.5, -0.6, 0.35, '#6a7075'); burn = many(c, 8);
}
export function resetSky() { seen = crashed.last = null; boom = 0; n0 = -1; }
// Poloha skokana pro kameru.
export function jumperPose(now, o) { const J = state.jump; if (!J || n0 < 0) return false; const t = Math.min(1, (now - t0) / 50), f = q => A[q] + (Z[q] - A[q]) * t; o.x = f('x'); o.y = f('y'); o.z = f('z'); o.yaw = f('yaw'); o.pit = 0; o.rol = 0; A.r = f('rol'); return true; }
const at = (m, x, y, z, yaw, rol, s = 1, pit = 0) => { m.position.set(x, y, z); m.rotation.set(rol, -yaw, pit, 'YXZ'); m.scale.setScalar(s); m.visible = true; }, P = {};
export function skyFrame(dt, now, k) {
  const J = state.jump; if (J !== J0) { J0 = J; n0 = -1; }
  if (J && J.n !== n0) { const first = n0 < 0; Object.assign(A, Z); Object.assign(Z, { x: (J.x + 0.5) * M, y: J.h * 12, z: (J.y + 0.5) * M, yaw: J.hd, rol: J.bk }); if (first) Object.assign(A, Z); n0 = J.n; t0 = now; }
  man.visible = fly.visible = chute.visible = spot.visible = false;
  if (J && jumperPose(now, P)) {
    const up = J.open > 0, s = J.open / 40, sway = up && !J.done ? Math.sin(now / 700) * 0.05 : 0; at(up ? man : fly, P.x, P.y + 0.1, P.z, P.yaw, up ? A.r * 0.8 + sway : A.r * 1.6, 1.35); if (up) { if (!J.done) at(chute, P.x, P.y + 0.1, P.z, P.yaw, A.r * 0.8 + sway, 1.35 * (0.25 + 0.75 * s)); else { at(chute, P.x + Math.cos(P.yaw) * 6, P.y + 0.3, P.z + Math.sin(P.yaw) * 6, P.yaw, 0.2, 1.35); chute.scale.y = 0.08; } }
    at(spot, (J.tx + 0.5) * M, Math.max(...[[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].map(q => groundY(J.tx + 0.5 + q[0], J.ty + 0.5 + q[1]))), (J.ty + 0.5) * M, 0, 0);
  }
  // kruhy na sestupové čáře k letišti, kam hráč míří
  let n = 0; if (k && flying(k) && k.drive.mode === 'air' && !isHeli(k)) { const st = target(k); if (st && Math.hypot(st.x - k.x, st.y - k.y) < 24) { const g = airGeom(st).rw0, x0 = g.x + layoutOf(st).touch; for (const u of RINGS) if (k.x < x0 - u - 0.3 || k.x > x0) { dummy.position.set((x0 - u + 0.5) * M, tileBase(st.x, st.y) * HL * 12 + Math.min(3, u * SLOPE) * M, (g.y + 0.5) * M); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.8 + u * 0.05); dummy.updateMatrix(); ring.setMatrixAt(n++, dummy.matrix); } } } ring.count = n; if (n) ring.instanceMatrix.needsUpdate = true;
  // výbuch: krátký shluk plamenů a kouře, ve vodě sloup vody
  const c = crashed.last; if (c !== seen) { seen = c; boom = c ? 1.1 : 0; }
  if (boom > 0 && c) { const X = (c.x + 0.5) * M, W = (c.y + 0.5) * M, Y = groundY(c.x + 0.5, c.y + 0.5), r = c.big ? 9 : 5, m = Math.min(12, Math.ceil(dt * 90)); for (let i = 0; i < m; i++) { const a = Math.random() * TAU, d = Math.random() * r; mv.emit(X + Math.cos(a) * d, Y + 1 + Math.random() * r * (c.water ? 1.6 : 0.9), W + Math.sin(a) * d, c.water ? 0 : boom > 0.65 ? 3 : Math.random() < 0.3 ? 3 : 2, (c.water ? 2 : 3.4) * (c.big ? 1.6 : 1)); } boom -= dt; }
}
// Několikrát za sekundu: krátery (jen na volné zemi, jinde by ležely na silnici nebo stavbě), prvních pár dní nad nimi stoupá kouř.
export function skyTick() {
  burnt.length = 0; for (const w of state.wrecks || []) if (w.air) burnt.push(w); if (burnt.length > burn.instanceMatrix.count) { const m = burn; burn = new InstancedMesh(m.geometry, m.material, burnt.length * 2); burn.frustumCulled = false; G.remove(m); m.dispose(); G.add(burn); }
  let n = 0; for (const w of burnt) { const age = state.day - w.day, X = (w.x + 0.5) * M, W = (w.y + 0.5) * M, Y = groundY(w.x + 0.5, w.y + 0.5); if (age < 8 && mv.close(X, W, 700) && Math.random() < 0.6) mv.emit(X, Y + 1, W, age < 3 && Math.random() < 0.4 ? 3 : 2, w.big ? 3.2 : 2.2);
    if (!inM(w.x, w.y) || state.bld[w.y][w.x] || state.road[w.y][w.x] || state.rail[w.y][w.x] || state.map[w.y][w.x] === T.WATER || state.map[w.y][w.x] === T.FOREST) continue; const s = (w.big ? 1.35 : 1) * Math.min(1, (62 - age) / 25); dummy.position.set(X, Y, W); const e = 0.3, dx = Math.atan2(groundY(w.x + 0.5 + e, w.y + 0.5) - groundY(w.x + 0.5 - e, w.y + 0.5), 2 * e * M), dz = Math.atan2(groundY(w.x + 0.5, w.y + 0.5 + e) - groundY(w.x + 0.5, w.y + 0.5 - e), 2 * e * M); dummy.rotation.set(-dz, w.x * 2 + w.y, dx, 'ZXY'); dummy.scale.set(s, s, s); dummy.updateMatrix(); burn.setMatrixAt(n++, dummy.matrix); }
  burn.count = n; if (n) burn.instanceMatrix.needsUpdate = true;
}
