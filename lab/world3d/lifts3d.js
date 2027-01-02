// Zvedací mosty ve 3D (pravidla a pohyb řídí src/lift.js): celá mostovka vyjede mezi čtyřmi sloupy svisle nahoru, protizávaží na lanech sjede dolů.
// Věže patří do bloku krajiny (towers), zdvižná část je vlastní síť. Protizávaží, lana, závory a světla jsou společné instance pro všechny mosty.
import { Mesh, Group, InstancedMesh, Object3D, Color, DynamicDrawUsage, SphereGeometry, MeshBasicMaterial } from '../vendor/three.min.js';
import { isRailBridge, N, NY } from '../../src/config.js';
import { state } from '../../src/state.js';
import { btype, isWired } from '../../src/world.js';
import { bridgeKind, spanAt, liftOf } from '../../src/lift.js';
import { seeOf } from '../../src/seethrough.js';
import { bridge, wire } from './ways.js';
import { KIND } from './seekind.js';
import { Buf, BASE, FINE } from './buf.js';
import { LAY } from './tex.js';
import { M, LEV, BED, deckY } from './land.js';

export const RISE = 7.6;   // o kolik metrů vyjede mostovka
const LEG = 0.445, IN = 0.035, buf = new Buf(4096), dummy = new Object3D(), col = new Color();
const LOOK = { 1: { leg: '#6d4a2e', bar: '#7d5838', lay: LAY.wood, w: 0.62 }, 2: { leg: '#4a7298', bar: '#5c86ac', lay: LAY.plain, w: 0.62 }, 3: { leg: '#d8d3c6', bar: '#c8c3b6', lay: LAY.concrete, w: 0.95 } };
for (const i of [4, 5]) LOOK[i] = LOOK[3];   // zvedací pole kamenného a betonového mostu má betonové věže
// Bod mostu: t podél (v polích od začátku), s napříč (v polích od osy).
const at = (L, t, s, h) => L.dx ? [(L.x0 + t) * M, h, (L.y0 + 0.5 + s) * M] : [(L.x0 + 0.5 + s) * M, h, (L.y0 + t) * M];
// Výška věže: nad zdviženou mostovkou musí zbýt místo pro příhradu a trolej.
const topOf = L => { const v = state.bridge[L.y0][L.x0], type = btype(v), wired = isRailBridge(v) && Array.from({ length: L.len }, (_, i) => isWired(L.x0 + L.dx * i, L.y0 + L.dy * i)).some(Boolean); return deckY(L.x0, L.y0, 0) + RISE + (type === 2 || wired ? 8.6 : 3.4) + 0.9; };

// Pevná část mostu na poli (x, y): věž na každém konci. Volá ji stavba bloku krajiny (chunks.js).
export function towers(b, x, y, kind) {
  const L = spanAt(x, y); if (!L || (L.i && L.i < L.len - 1)) return; const c = LOOK[btype(state.bridge[y][x])], top = topOf(L), r = c.w / 2; b.kind = kind;
  for (const e of [0, 1]) {
    if (e ? L.i !== L.len - 1 : L.i) continue; const t = e ? L.len - IN : IN, u = e ? L.len + 0.02 : -0.02, y0 = deckY(L.x0, L.y0, 0);
    b.sec = BASE; for (const s of [-LEG, LEG]) {   // sloup na kamenné patce
      const q = at(L, t, s, 0); b.box(q[0] - r - 0.3, q[0] + r + 0.3, BED + L.low * LEV, y0 - 0.5, q[2] - r - 0.3, q[2] + r + 0.3, '#a39d90', { lay: LAY.stone });
      b.box(q[0] - r, q[0] + r, y0 - 0.5, top, q[2] - r, q[2] + r, c.leg, { lay: c.lay, bottom: false });
    }
    const beam = (h, w, d) => { const p = at(L, t, -LEG, 0), q = at(L, t, LEG, 0), ex = L.dx ? d : -r, ez = L.dx ? -r : d; b.box(Math.min(p[0], q[0]) - ex, Math.max(p[0], q[0]) + ex, h, h + w, Math.min(p[2], q[2]) - ez, Math.max(p[2], q[2]) + ez, c.bar, { lay: c.lay, bottom: true }); };
    beam(top - 0.7, 0.7, r); beam(y0 + RISE + 0.2 < top - 3 ? top - 2.6 : top - 1.8, 0.35, r * 0.6);
    { const p = at(L, t, -0.16, 0), q = at(L, t, 0.16, 0), d = 1.15, ex = L.dx ? d : 0, ez = L.dx ? 0 : d; b.box(Math.min(p[0], q[0]) - ex, Math.max(p[0], q[0]) + ex, top, top + 2, Math.min(p[2], q[2]) - ez, Math.max(p[2], q[2]) + ez, e ? '#c9b98f' : '#cdbd94', { lay: LAY.plaster, top: '#7a3b2c', topLay: LAY.sheet }); }   // strojovna nahoře
    b.sec = FINE;
    for (const s of [-LEG, LEG]) { const p = at(L, t, s, top + 0.35), q = L.dx ? [0.55, 0.14] : [0.14, 0.55]; b.box(p[0] - q[0], p[0] + q[0], top, top + 1, p[2] - q[1], p[2] + q[1], '#2f3338'); }   // kladky
    if (c.lay !== LAY.concrete) for (let h = y0 + RISE + 1; h + 2.2 < top - 1; h += 9) { b.beam(...at(L, t, -LEG, h), ...at(L, t, -LEG + 0.2, top - 1), 0.2, c.bar); b.beam(...at(L, t, LEG, h), ...at(L, t, LEG - 0.2, top - 1), 0.2, c.bar); }   // vzpěry pod příčníkem
    { const q = at(L, u, LEG, 0); for (let h = y0 + 0.4; h < top - 0.8; h += 0.8) b.beam(...at(L, t, LEG + 0.04, h), ...at(L, u, LEG + 0.04, h), 0.07, '#3a3f46', true); b.beam(q[0], y0, q[2], q[0], top, q[2], 0.08, '#3a3f46', true); }   // žebřík
    { b.sec = BASE; const q = at(L, e ? L.len + 0.055 : -0.055, e ? 0.4 : -0.4, 0); b.box(q[0] - 0.22, q[0] + 0.22, y0 - 0.3, y0 + 1.35, q[2] - 0.22, q[2] + 0.22, '#c9ccd0'); b.box(q[0] - 0.08, q[0] + 0.08, y0 + 1.35, y0 + 3.1, q[2] - 0.08, q[2] + 0.08, '#3a3f46'); }   // stojan závory se světlem
  }
  b.sec = BASE; b.kind = 0;
}

export class Lifts {
  constructor(scene, mat, arm) {
    this.group = new Group(); scene.add(this.group); this.mat = mat; this.list = new Map(); this.sig = 0;
    const w = buf.reset(); w.box(-0.5, 0.5, 0, 1, -0.5, 0.5, '#b9b4a8', { lay: LAY.concrete, bottom: true }); const weight = w.geometry(), r = buf.reset(); r.box(-0.5, 0.5, 0, 1, -0.5, 0.5, '#23262a'); const rope = r.geometry();
    this.sets = { weight: this.make(weight, mat, 8), rope: this.make(rope, mat, 16), arm: this.make(arm, mat, 8), lamp: this.make(new SphereGeometry(0.24, 8, 6), new MeshBasicMaterial({ fog: false }), 16) }; this.sets.lamp.castShadow = this.sets.rope.castShadow = false;
  }
  make(geo, mat, cap) { const m = new InstancedMesh(geo, mat, cap); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.matrixAutoUpdate = false; m.instanceMatrix.setUsage(DynamicDrawUsage); this.group.add(m); return m; }
  room(k, n) { const m = this.sets[k]; if (n <= m.instanceMatrix.count) return m; this.group.remove(m); m.dispose(); const q = this.sets[k] = this.make(m.geometry, m.material, n * 2); q.castShadow = m.castShadow; return q; }
  drop(q) { this.group.remove(q.mesh); q.mesh.geometry.dispose(); }
  // Které mosty jsou zvedací (po stavbě, zbourání, elektrifikaci nebo postavení přístavu se síť vymění).
  scan(world) {
    const seen = new Set();
    for (let y = 0; y < NY; y++) { const row = state.bridge[y]; for (let x = 0; x < N; x++) if (row[x]) {
      const s = spanAt(x, y); if (s.i || bridgeKind(x, y) !== 'lift') continue; let sig = s.len * 100 + row[x] + s.base * 1000; for (let i = 0; i < s.len; i++) sig = sig * 2 + (isWired(x + s.dx * i, y + s.dy * i) ? 1 : 0); seen.add(s.key);
      const old = this.list.get(s.key); if (old && old.sig === sig) continue; if (old) this.drop(old);
      const b = buf.reset(); for (let i = 0; i < s.len; i++) { const X = x + s.dx * i, Y = y + s.dy * i; bridge(b, X, Y, KIND.bridges, true); if (state.wire[Y][X]) { b.kind = KIND.power; wire(b, X, Y, true); b.kind = 0; } }
      b.sec = BASE; const y0 = deckY(x, y, 0); for (const t of [0.03, s.len - 0.03]) { const p = at(s, t, -LEG + 0.03, 0), q = at(s, t, LEG - 0.03, 0), ex = s.dx ? 0.3 : 0, ez = s.dx ? 0 : 0.3; b.box(Math.min(p[0], q[0]) - ex, Math.max(p[0], q[0]) + ex, y0 - 0.75, y0 + 0.02, Math.min(p[2], q[2]) - ez, Math.max(p[2], q[2]) + ez, '#3d4247', { bottom: true }); }   // závěsný příčník
      const g = b.geometry(), mesh = new Mesh(g, world.mat); mesh.customDepthMaterial = world.depth; mesh.matrixAutoUpdate = false; mesh.castShadow = mesh.receiveShadow = true; this.group.add(mesh);
      this.list.set(s.key, { s, sig, mesh, y0, top: topOf(s), a: 0, b: 0, shut: 0, shut0: 0 });
    } }
    for (const [k, q] of this.list) if (!seen.has(k)) { this.drop(q); this.list.delete(k); }
  }
  tick(world, done) {
    if (done || this.bridge !== state.bridge) { this.bridge = state.bridge; this.scan(world); }
    for (const q of this.list.values()) { const L = liftOf(q.s.x0, q.s.y0), shut = L && L.phase !== 'down' ? 1 : 0; q.a = q.b; q.b = L ? L.p : 0; q.shut0 = q.shut; q.shut = Math.max(0, Math.min(1, q.shut + (shut ? 0.06 : -0.06))); q.red = !!shut; q.go = q.b >= 1; }
  }
  frame(t, world, cam, far, shadow) {
    const S = this.sets, n = this.list.size; for (const k in S) S[k].visible = n > 0; if (!n) return; const W = this.room('weight', n * 2), R = this.room('rope', n * 8), A = this.room('arm', n * 2), P = this.room('lamp', n * 6), hide = seeOf('bridges') > 1; let w = 0, r = 0, a = 0, p = 0; t = Math.max(0, Math.min(1, t));
    const set = (m, i, x, y, z, sx, sy, sz, ry = 0, rz = 0) => { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, rz, 'YXZ'); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
    const lamp = (q, c) => { set(P, p, q[0], q[1], q[2], 1, 1, 1); P.setColorAt(p++, col.set(c)); };
    for (const q of this.list.values()) {
      const s = q.s, e = q.a + (q.b - q.a) * t, up = RISE * e * e * (3 - 2 * e), m = q.mesh, c = m.geometry.boundingSphere, d = Math.hypot(cam.position.x - c.center.x, cam.position.y - c.center.y, cam.position.z - c.center.z), near = d < far * 0.4;
      m.material = world.mat; m.customDepthMaterial = world.depth; m.visible = d < far; m.castShadow = shadow > 0 && d < shadow + 200; if (m.position.y !== up || !q.set) { q.set = 1; m.position.y = up; m.updateMatrix(); m.updateMatrixWorld(true); }
      if (!near) continue; const sh = q.shut0 + (q.shut - q.shut0) * t;
      for (const E of [0, 1]) {
        const T = E ? s.len - IN : IN, O = E ? s.len + 0.02 : -0.02;
        if (!hide) {
          const h = q.top - 3 - up * 0.9, z = at(s, O, 0, h); set(W, w++, z[0], z[1], z[2], s.dx ? 0.9 : 5.6, 1.7, s.dx ? 5.6 : 0.9);   // protizávaží
          for (const side of [-1, 1]) { const g = at(s, T, side * (LEG - 0.06), q.y0 + up - 0.1); set(R, r++, g[0], g[1], g[2], 0.09, q.top - 0.4 - g[1], 0.09); const v = at(s, O, side * 0.18, h + 1.6); set(R, r++, v[0], v[1], v[2], 0.09, q.top - 0.4 - v[1], 0.09); }
        }
        const side = E ? 0.4 : -0.4, U = E ? s.len + 0.055 : -0.055, g = at(s, U, side, q.y0 + 1.15), ry = s.dx ? (E ? Math.PI / 2 : -Math.PI / 2) : (E ? Math.PI : 0); set(A, a++, g[0], g[1], g[2], 1, 1, 1, ry, (1 - sh) * 1.4);
        const l = at(s, U, side, q.y0 + 2.9); lamp(l, q.red ? '#ff3a28' : '#2fd062');
        const v = at(s, s.len / 2, E ? 0.42 : -0.42, q.y0 + up - 0.35); lamp(v, q.go ? '#2fd062' : '#ff3a28');   // světlo pro lodě uprostřed mostu
      }
    }
    for (const [m, k] of [[W, w], [R, r], [A, a], [P, p]]) { m.count = k; m.instanceMatrix.needsUpdate = true; } if (P.instanceColor) P.instanceColor.needsUpdate = true;
  }
}
