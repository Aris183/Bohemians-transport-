// Černé stopy pneumatik po smyku (ruční řízení): jedna síť s pevným počtem kousků, nejstarší se přepisují a pomalu blednou. Jen vzhled, do uložené hry se nedávají.
import { onBendRoad } from '../../src/roadbend.js';
import { Mesh, BufferGeometry, BufferAttribute, MeshBasicMaterial, DynamicDrawUsage } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { lenOf } from '../../src/trucks.js';
import { inMap, isPassable } from '../../src/world.js';
import { M, rideY } from './land.js';

const MAX = 700, MIN = 0.25, W = 0.09, DARK = 0.55, LIFE = 1800, UP = 0.13;   // kousků, nejmenší délka kousku (m), půlka šířky stopy, sytost, za kolik kroků vybledne (90 s), výška nad zemí (povrch silnice je 0,1 m)
export class Skids {
  constructor(scene) {
    const g = new BufferGeometry(), I = []; this.pos = new Float32Array(MAX * 12); this.col = new Float32Array(MAX * 16); this.born = new Int32Array(MAX).fill(-1e9); this.next = 0; this.time = 0; this.live = 0; this.last = null;
    for (let i = 0; i < MAX; i++) { const o = i * 4; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    g.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage)); g.setAttribute('color', new BufferAttribute(this.col, 4).setUsage(DynamicDrawUsage)); g.setIndex(I);
    const m = this.mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: 2, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 5; m.visible = false; scene.add(m);
  }
  clear() { this.born.fill(-1e9); this.live = 0; this.last = null; this.mesh.visible = false; }
  // Každý krok hry: auto ve smyku nebo s ruční brzdou nechá za zadními koly dva pruhy, jen na zpevněné ploše (silnice, zastávka vedle silnice, most, tunel).
  tick(fleet) {
    if (state.paused) return; this.time++; const r = fleet.list.find(q => q.n && q.k.drive && q.k.drive.free), D = r && r.k.drive, X0 = r && Math.round(r.k.x), Y0 = r && Math.round(r.k.y), road = r && ((inMap(X0, Y0) && !!isPassable(X0, Y0)) || onBendRoad(r.k.x, r.k.y));
    if (!r || !road || !(r.k.v > 0) || !(Math.abs(D.sl || 0) > 0.12 || D.hand)) this.last = null;
    else {
      const a = D.hd, c = Math.cos(a), s = Math.sin(a), back = lenOf(r.k) * M * 0.3, half = r.k.fun ? 0.66 : 0.85, x = (r.k.x + 0.5) * M - c * back, z = (r.k.y + 0.5) * M - s * back, now = [-1, 1].map(q => { const X = x - s * half * q, Z = z + c * half * q; return [X, rideY(X / M, Z / M) + UP, Z]; }), was = this.last;
      if (!was || was.k !== r.k || Math.hypot(now[0][0] - was.p[0][0], now[0][2] - was.p[0][2]) > 8) this.last = { k: r.k, p: now, e: null };
      else if (Math.hypot(now[0][0] - was.p[0][0], now[0][2] - was.p[0][2]) > MIN || Math.hypot(now[1][0] - was.p[1][0], now[1][2] - was.p[1][2]) > MIN) {
        const e = now.map((n, i) => { const p = was.p[i], dx = n[0] - p[0], dz = n[2] - p[2], d = Math.hypot(dx, dz) || 1, ox = -dz / d * W, oz = dx / d * W, end = [n[0] - ox, n[1], n[2] - oz, n[0] + ox, n[1], n[2] + oz], start = was.e ? was.e[i] : [p[0] - ox, p[1], p[2] - oz, p[0] + ox, p[1], p[2] + oz]; this.put(start, end); return end; });
        this.last = { k: r.k, p: now, e };
      }
    }
    if (this.live && this.time % 20 === 0) this.fade();
  }
  put(a, b) { const i = this.next; this.next = (i + 1) % MAX; this.pos.set(a, i * 12); this.pos.set(b, i * 12 + 6); this.born[i] = this.time; for (let j = 0; j < 4; j++) this.col[i * 16 + j * 4 + 3] = DARK; this.live = Math.min(MAX, this.live + 1); this.mesh.visible = true; this.sent(); }
  fade() { let n = 0; for (let i = 0; i < MAX; i++) { const t = Math.max(0, 1 - (this.time - this.born[i]) / LIFE); if (t > 0) n++; const f = DARK * Math.min(1, t * 2); for (let j = 0; j < 4; j++) this.col[i * 16 + j * 4 + 3] = f; } this.live = n; this.mesh.visible = n > 0; this.sent(); }
  sent() { const q = this.mesh.geometry.attributes; q.position.needsUpdate = q.color.needsUpdate = true; }
}
