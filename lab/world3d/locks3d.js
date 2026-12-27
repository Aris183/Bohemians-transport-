// Zdymadla ve 3D: kamenná komora na třech polích (součást bloku krajiny, volá ji ground.js) a pohyblivá vrata. Hladinu v komoře kreslí canals3d.js, provoz řídí src/locks.js.
import { InstancedMesh, Object3D, DynamicDrawUsage, Group } from '../vendor/three.min.js';
import { Buf, BASE, FINE } from './buf.js';
import { LAY } from './tex.js';
import { lockList, GATE } from '../../src/locks.js';
import { M, LEV } from './land.js';

export const DEEP = 3.1, IN = 0.42;                // hloubka dna pod břehem (m) a polovina světlé šířky komory (pole)
const TOP = 0.35, STONE = '#a7a194', CAP = '#cdc5b2', buf = new Buf(2048), dummy = new Object3D();
// Bod zdymadla q: a podél osy nahoru, s napříč (obojí v polích od středu komory).
export const lockPoint = (q, a, s, h) => [(q.x + 0.5 + q.dx * a - q.dy * s) * M, h, (q.y + 0.5 + q.dy * a + q.dx * s) * M];
function box(b, q, a0, a1, s0, s1, h0, h1, c, o) { const p = lockPoint(q, a0, s0, 0), r = lockPoint(q, a1, s1, 0); b.box(Math.min(p[0], r[0]), Math.max(p[0], r[0]), h0, h1, Math.min(p[2], r[2]), Math.max(p[2], r[2]), c, o); }
// Pole i zdymadla (−1 dolní zhlaví, 0 komora, 1 horní zhlaví): dno, zdi, práh horních vrat, lávky a sloupky.
export function lockTile(b, q, i) {
  const lo = q.L * LEV, hi = lo + LEV, a0 = i - 0.5, a1 = i + 0.5, stone = { lay: LAY.stone, top: CAP, topLay: LAY.concrete }; b.sec = BASE;
  const floor = (p, r, h) => b.poly([lockPoint(q, p, -0.5, h), lockPoint(q, r, -0.5, h), lockPoint(q, r, 0.5, h), lockPoint(q, p, 0.5, h)], [0, 1, 0], '#4e5c4a', LAY.sand);
  if (i < 1) floor(a0, a1, lo - DEEP); else { floor(a0, GATE, lo - DEEP); floor(GATE, a1, hi - DEEP); const P = (s, h) => lockPoint(q, GATE, s, h); b.poly([P(-0.5, lo - DEEP), P(0.5, lo - DEEP), P(0.5, hi - DEEP), P(-0.5, hi - DEEP)], [-q.dx, 0, -q.dy], STONE, LAY.stone); }
  for (const k of [-1, 1]) {
    const wall = (p, r, h, w = IN) => box(b, q, p, r, k * w, k * 0.5, lo - DEEP, h, STONE, stone);
    if (i < 0) { wall(a0, -1.28, lo + 0.16, 0.44); wall(-1.28, a1, hi + TOP); } else if (i > 0) { wall(a0, 1.28, hi + TOP); wall(1.28, a1, hi + 0.16, 0.44); } else wall(a0, a1, hi + TOP);
    b.sec = FINE; for (let a = Math.max(a0, -1.2); a < Math.min(a1, 1.2); a += 0.2) box(b, q, a, a + 0.008, k * 0.485, k * 0.492, hi + TOP, hi + TOP + 1, '#3a3f46');   // zábradlí
    box(b, q, Math.max(a0, -1.2), Math.min(a1, 1.2), k * 0.486, k * 0.491, hi + TOP + 0.95, hi + TOP + 1.03, '#3a3f46');
    if (!i) for (let h = lo - 0.9; h < hi + TOP; h += 0.45) box(b, q, -0.022, 0.022, k * (IN - 0.006), k * IN, h, h + 0.07, '#2c2e31');   // žebřík ve zdi
    b.sec = BASE; if (i) box(b, q, i * 1.02 - 0.03, i * 1.02 + 0.03, k * 0.45, k * 0.475, hi + TOP, hi + TOP + 1.2, '#7a3b2c');   // ovládání vrat
  }
}

// Vrata: dvě křídla na každé straně, zavřená tvoří šíp proti horní vodě.
const HALF = IN * M, LEAF = HALF / Math.cos(0.3), SIDES = [-1, 1];
export class Locks3 {
  constructor(scene, mat) {
    this.group = new Group(); scene.add(this.group); const b = buf.reset(); b.sec = BASE; b.box(0, 1, 0, 1, -0.22, 0.22, '#5d4630', { lay: LAY.wood, bottom: true }); for (const h of [0.08, 0.36, 0.64, 0.92]) b.box(0, 1, h - 0.02, h + 0.02, -0.34, 0.34, '#33373b'); b.box(0.02, 0.98, 1, 1.02, -0.4, 0.4, '#8d8a80');
    this.geo = b.geometry(); this.mat = mat; this.mesh = null; this.room(8);
  }
  room(n) { if (this.mesh && n <= this.mesh.instanceMatrix.count) return; if (this.mesh) { this.group.remove(this.mesh); this.mesh.dispose(); } const m = this.mesh = new InstancedMesh(this.geo, this.mat, n * 2); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.instanceMatrix.setUsage(DynamicDrawUsage); this.group.add(m); }
  frame() {
    const l = lockList(); this.group.visible = l.length > 0; if (!l.length) return; this.room(l.length * 4); let n = 0;
    for (const q of l) for (const up of [0, 1]) {
      const h0 = (q.L + up) * LEV - DEEP, h1 = (q.L + 1) * LEV + 0.12, e = q.gate[up], open = e * e * (3 - 2 * e), a = up ? GATE : -GATE, yaw = Math.atan2(q.dy, q.dx);
      for (const s of SIDES) {   // závěs u zdi; zavřené křídlo míří doprostřed a mírně proti horní vodě, otevřené leží podél zdi komory (dolní) nebo po proudu nad ní (horní)
        const p = lockPoint(q, a, s * IN, 0), shut = Math.atan2(-s * Math.cos(0.3), Math.sin(0.3)), wide = -s * 0.02, t = shut + (wide - shut) * open; dummy.position.set(p[0], h0, p[2]); dummy.rotation.set(0, -(yaw + t), 0); dummy.scale.set(LEAF, h1 - h0, 1); dummy.updateMatrix(); this.mesh.setMatrixAt(n++, dummy.matrix);
      }
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true;
  }
}
