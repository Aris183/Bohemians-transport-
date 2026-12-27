// Lodě ve 3D: poloha pohyblivých dílů (čluny v kloubech, komín sklopený před mostem, točící se kolesa) a brázda na hladině za jedoucí lodí.
import { Mesh, BufferGeometry, BufferAttribute, MeshBasicMaterial, DynamicDrawUsage } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { boatModel } from '../../src/ship3d.js';
import { boatLevel } from '../../src/locks.js';
import { M, LEV, WATER_Y, inM } from './land.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), near = (v, w, s) => Math.abs(w - v) <= s ? w : v + Math.sign(w - v) * s, clamp = (v, m) => Math.max(-m, Math.min(m, v));
// Je na dohled před lodí nebo nad ní most?
function bridgeNear(k) {
  const X = Math.round(k.x), Y = Math.round(k.y), br = (x, y) => inM(x, y) && state.bridge[y][x]; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (br(X + i, Y + j)) return true;
  for (let i = 0; i < 3 && i < k.path.length; i++) if (br(k.path[i].x, k.path[i].y)) return true; return false;
}
export const boatPart = (r, i) => r.boat.units[i].md;
// Zapíše polohu všech dílů lodi, vrací jejich počet. První díl je trup (u soupravy prostřední člun) a drží přesnou polohu ze simulace.
export function boatPoses(fleet, r) {
  const k = r.k, was = r.boat, m = r.boat = boatModel(k), hd = k.hd || 0, u = m.units; r.deep = r.fresh || r.deep === undefined ? m.deep : near(r.deep, m.deep, 0.03);   // překládka loď zvedne nebo potopí plynule
  const X = k.x + (k.ox || 0), Y = k.y + (k.oy || 0), h = WATER_Y + boatLevel(k) * LEV + r.deep, v = k.v || 0;
  // ohyb soupravy podle toho, jak rychle se loď otáčí na ujeté pole
  const turn = r.fresh || r.hd0 === undefined ? 0 : wrap(hd - r.hd0); r.hd0 = hd; const want = v > 0.004 ? clamp(turn / v * 0.62, 0.34) : k.moor ? 0 : r.bend || 0; if (r.fresh || r.bend === undefined) { r.bend = r.tail = 0; } r.bend += clamp((want - r.bend) * 0.07, 0.02); r.tail += clamp((want - r.tail) * 0.045, 0.014);
  r.fold = r.fresh || !was || was.tall !== m.tall ? (m.tall && bridgeNear(k) ? 1 : 0) : near(r.fold, m.tall && bridgeNear(k) ? 1 : 0, 0.02);
  r.wheel = ((r.wheel || 0) - v * M / 1.6); r.smoke = null; const at = [];
  for (let i = 0; i < u.length; i++) {
    const q = u[i], host = at[q.on]; let yaw = hd, x = X, y = Y, z = h, pit = 0;
    if (i) { const c = Math.cos(host[3]), s = Math.sin(host[3]), a = q.at[0] / M; x = host[0] + c * a; y = host[1] + s * a; z = h + q.at[1]; yaw = host[3]; }
    if (q.role === 'front' || q.role === 'tail') { yaw += q.role === 'front' ? r.bend : -r.tail; x -= Math.cos(yaw) * q.own / M; y -= Math.sin(yaw) * q.own / M; }
    if (q.role === 'stack') { pit = r.fold * 1.5; const L = m.funnel; r.smoke = [(x + 0.5) * M - Math.cos(yaw) * Math.sin(pit) * L, z + Math.cos(pit) * L + 0.2, (y + 0.5) * M - Math.sin(yaw) * Math.sin(pit) * L]; }
    if (q.role === 'wheel') pit = r.wheel;
    at.push([x, y, z, yaw]); fleet.put(r, i, x, y, z, yaw, pit, 0);
  }
  return u.length;
}

// ---------- brázda ----------
// Pěnová stuha po skutečné dráze lodi: jedna průhledná síť pro nejbližší lodě, za snímek se přepíše jen malé pole čísel.
const BOATS = 8, PTS = 26, STEP = 0.16, FAR = 520;
export class Wakes {
  constructor(scene) {
    const g = new BufferGeometry(), V = BOATS * PTS * 4, I = []; this.pos = new Float32Array(V * 3); this.col = new Float32Array(V * 4).fill(1);
    for (let b = 0; b < BOATS; b++) for (let i = 0; i + 1 < PTS; i++) for (let s = 0; s < 3; s++) { const o = (b * PTS + i) * 4 + s; I.push(o, o + 1, o + 4, o + 1, o + 5, o + 4); }
    g.setAttribute('position', new BufferAttribute(this.pos, 3).setUsage(DynamicDrawUsage)); g.setAttribute('color', new BufferAttribute(this.col, 4).setUsage(DynamicDrawUsage)); g.setIndex(I); this.trail = new WeakMap(); this.list = [];
    const m = this.mesh = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: 2, fog: true })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 6; m.visible = false; scene.add(m);
  }
  tick(fleet) {
    this.list.length = 0; for (const r of fleet.list) {
      if (!r.k.ship && !r.k.boat || !r.n) continue; const k = r.k, x = k.x + (k.ox || 0), y = k.y + (k.oy || 0); let t = this.trail.get(k); if (!t) this.trail.set(k, t = { p: [], w: 0 }); const l = t.p[0]; t.w += clamp((k.v || 0) / 0.05 - t.w, 0.02);
      if (!l || Math.hypot(l[0] - x, l[1] - y) > 2) t.p = [[x, y]]; else if (Math.hypot(l[0] - x, l[1] - y) > STEP) { t.p.unshift([x, y]); if (t.p.length > PTS + 8) t.p.pop(); } if (t.w > 0.04 && t.p.length > 6) this.list.push([r, t]);
    }
  }
  frame(fleet, now, cam) {
    const c = cam.position, L = this.list.filter(([r]) => Math.hypot(r.x - c.x, r.z - c.z) < FAR && c.y < FAR); this.mesh.visible = L.length > 0; if (!L.length) return; if (L.length > BOATS) L.sort((a, b) => Math.hypot(a[0].x - c.x, a[0].z - c.z) - Math.hypot(b[0].x - c.x, b[0].z - c.z)).length = BOATS;
    const P = this.pos, C = this.col, time = now / 1000; let n = 0;
    for (const [r, t] of L) {
      const Y = WATER_Y + boatLevel(r.k) * LEV, half = r.k.boat ? r.kinds[0].t.len / 2 * M : r.boat.units[0].md.len / 2 * M, hw = r.k.boat ? 0.55 : r.boat.hl * M * 0.8, base = n * PTS * 4; n++; let done = 0, px = r.x, pz = r.z;
      for (let i = 0; i < PTS; i++) {
        const q = t.p[Math.min(i + 1, t.p.length - 1)], x = i ? (q[0] + 0.5) * M : r.x, z = i ? (q[1] + 0.5) * M : r.z; let dx = px - x, dz = pz - z; const d = Math.hypot(dx, dz); if (!i || d < 0.01) { dx = Math.cos(r.dir || 0); dz = Math.sin(r.dir || 0); } else { dx /= d; dz /= d; } done += d; px = x; pz = z;
        const s = done - half * 0.86, a = s < 0 || i >= t.p.length - 1 ? 0 : t.w * Math.max(0, 1 - s / 34) * Math.min(1, s / 1.5 + 0.35), g = hw * 0.55 + Math.max(0, s) * 0.09, wob = Math.sin(done * 0.9 - time * 3) * 0.16;
        for (let j = 0; j < 4; j++) { const w = (j === 0 ? -g - 0.5 : j === 1 ? -g * 0.55 : j === 2 ? g * 0.55 : g + 0.5) + wob, o = base + i * 4 + j; P[o * 3] = x - dz * w; P[o * 3 + 1] = Y + 0.06; P[o * 3 + 2] = z + dx * w; C[o * 4 + 3] = a * (j === 0 || j === 3 ? 0.14 : 0.72 + 0.2 * Math.sin(done * 2.3 + j * 2 - time * 4)); }
      }
    }
    this.mesh.geometry.setDrawRange(0, n * (PTS - 1) * 18); this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.color.needsUpdate = true;
  }
}
