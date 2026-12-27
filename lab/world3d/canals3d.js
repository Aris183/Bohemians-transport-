// Hladina kanálů: řeky a jezera kryje jedna velká plocha (sky.js), kanály můžou ležet výš, proto má každé jejich pole vlastní kousek hladiny ze stejného materiálu.
import { Mesh, BufferGeometry, BufferAttribute } from '../vendor/three.min.js';
import { N, NY } from '../../src/config.js';
import { state } from '../../src/state.js';
import { waterRev, isWater } from '../../src/ships.js';
import { laneAt, GATE } from '../../src/locks.js';
import { lockPoint } from './locks3d.js';
import { M, LEV, WATER_Y, surfaceY } from './land.js';

export class Canals {
  constructor(scene, water) { this.mesh = new Mesh(new BufferGeometry(), water.material); this.mesh.renderOrder = 5; this.mesh.receiveShadow = true; this.mesh.visible = false; this.scene = scene; scene.add(this.mesh); this.rev = -1; this.map = null; }
  // Po změně vody nebo nové mapě se síť postaví znovu; jinak nedělá nic.
  tick() {
    if (this.rev === waterRev() && this.map === state.map) return; this.rev = waterRev(); this.map = state.map; const P = [], Q = [], I = [];
    const quad = (p, r, h) => { const i = P.length / 3; for (const [x, z] of [[p[0], p[2]], [r[0], p[2]], [r[0], r[2]], [p[0], r[2]]]) { P.push(x, h, z); Q.push(0, 1, 0); } I.push(i, i + 2, i + 1, i, i + 3, i + 2); return i; }; this.rooms = [];
    for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) if (isWater(x, y) && (state.hgt[y][x] || laneAt(x, y))) {
      const l = laneAt(x, y); if (!l) { quad([x * M, 0, y * M], [(x + 1) * M, 0, (y + 1) * M], surfaceY(x, y)); continue; }
      const q = l.q, box = (a, b) => { const p = lockPoint(q, a, -0.5, 0), r = lockPoint(q, b, 0.5, 0); return [[Math.min(p[0], r[0]), 0, Math.min(p[2], r[2])], [Math.max(p[0], r[0]), 0, Math.max(p[2], r[2])]]; };
      if (!l.i) this.rooms.push({ q, i: quad(...box(-GATE, GATE), 0), h: null }); else if (l.i > 0 || q.L) quad(...box(l.i > 0 ? GATE : -1.5, l.i > 0 ? 1.5 : -GATE), WATER_Y + (q.L + (l.i > 0 ? 1 : 0)) * LEV);
    }
    this.mesh.geometry.dispose(); const g = this.mesh.geometry = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(Q), 3)); g.setIndex(I); this.mesh.visible = P.length > 0; if (P.length) g.computeBoundingSphere();
  }
  // Hladina v komorách zdymadel stoupá a klesá. U řeky (výška 0) prázdná komora splývá s velkou plochou, proto se tam schová pod ni.
  frame() {
    if (!this.rooms || !this.rooms.length) return; const p = this.mesh.geometry.attributes.position; let ch = false;
    for (const r of this.rooms) { const v = r.q.L + r.q.lv, h = v < 0.004 ? -9 : WATER_Y + v * LEV; if (h === r.h) continue; r.h = h; for (let k = 0; k < 4; k++) p.setY(r.i + k, h); ch = true; } if (ch) p.needsUpdate = true;
  }
}
