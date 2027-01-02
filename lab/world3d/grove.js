// Stromy v okolí kamery: z bloků, které jsou v záběru, se poskládají do společných instancí podle druhu a vzdálenosti (podrobné, střední, zjednodušené).
// Skládá se jen při změně záběru nebo po pár metrech pohybu. Stín všech blízkých stromů vrhají zjednodušené tvary, dvě volání dohromady.
import { InstancedMesh, InstancedBufferAttribute, DynamicDrawUsage, Frustum, Matrix4, Sphere } from '../vendor/three.min.js';
import { SPECIES, CONIFERS, STRETCH, TONE, FALL, LITTER, litterShape } from './trees.js';
import { litter } from './season.js';

export const REC = 10, BUSH = SPECIES.length - 1;   // číslo na strom v bloku: x, y, z, cos × měřítko, sin × měřítko, výška, odstín r, g, b, druh
// Zapíše strom do instance n: far = společný zjednodušený tvar (protáhne se podle druhu a dostane jeho barvu).
export function write(m, n, d, o, far) {
  const a = m.instanceMatrix.array, c = m.instanceColor.array, i = n * 16, j = n * 3, k = d[o + 9], w = far ? STRETCH[k][0] : 1, t = far ? TONE[k] : ONE; a[i] = d[o + 3] * w; a[i + 1] = 0; a[i + 2] = -d[o + 4] * w; a[i + 3] = 0; a[i + 4] = 0; a[i + 5] = d[o + 5] * (far ? STRETCH[k][1] : 1); a[i + 6] = 0; a[i + 7] = 0; a[i + 8] = d[o + 4] * w; a[i + 9] = 0; a[i + 10] = d[o + 3] * w; a[i + 11] = 0; a[i + 12] = d[o]; a[i + 13] = d[o + 1]; a[i + 14] = d[o + 2]; a[i + 15] = 1;
  const f = Math.floor(d[o + 6] / 4) * 4; c[j] = f + (d[o + 6] - f) * t[0]; c[j + 1] = d[o + 7] * t[1]; c[j + 2] = d[o + 8] > 4 ? 8 + (d[o + 8] - 8) * t[2] : d[o + 8] * t[2];
}
const ONE = [1, 1, 1], frus = new Frustum(), pv = new Matrix4(), ball = new Sphere();
export class Grove {
  constructor(group, shapes, mats) {   // mats = { con, leaf }
    this.group = group; const make = (g, k) => this.make(g, k < CONIFERS ? mats.con : mats.leaf, 64); this.hero = shapes.hero.map(make); this.mid = shapes.mid.map(make); this.far = shapes.far.map((g, i) => this.make(g, i ? mats.leaf : mats.con, 64)); this.all = [this.hero, this.mid, this.far]; this.key = 0; this.x = this.y = this.z = 1e9; this.fills = 0; this.count = [0, 0, 0];
    this.far.forEach((m, i) => this.shade(m)); this.cap = [0, 0]; this.fallen = [this.make(litterShape(), mats.con, 64)];
  }
  // Vyměnit podrobné tvary (ultra kvalita).
  reshape(hero) { this.hero.forEach((m, k) => { m.geometry.dispose(); m.geometry = hero[k]; }); this.key = null; }
  // Jiná sada materiálů { con, leaf } (průhlednost staveb).
  setMaterials(q) { for (const l of [this.hero, this.mid]) l.forEach((m, k) => { m.material = k < CONIFERS ? q.con : q.leaf; }); this.far.forEach((m, i) => { m.material = i ? q.leaf : q.con; }); }
  make(g, mat, cap) { const m = new InstancedMesh(g, mat, cap); m.instanceColor = new InstancedBufferAttribute(new Float32Array(cap * 3), 3); m.instanceMatrix.setUsage(DynamicDrawUsage); m.instanceColor.setUsage(DynamicDrawUsage); m.count = 0; m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false; this.group.add(m); return m; }
  // V obraze se kreslí jen stromy na začátku seznamu (ty vzdálenější), do mapy stínů všechny.
  shade(m) { m.userData.main = m.userData.all = 0; m.onBeforeShadow = () => { m.count = m.userData.all; }; m.onAfterShadow = () => { m.count = m.userData.main; }; }
  room(list, i, n) { const m = list[i]; if (n < m.instanceMatrix.count) return m; const k = list[i] = this.make(m.geometry, m.material, m.instanceMatrix.count * 2); k.instanceMatrix.array.set(m.instanceMatrix.array); k.instanceColor.array.set(m.instanceColor.array); if (list === this.far) { this.shade(k); k.userData.main = m.userData.main; } k.count = m.count; this.group.remove(m); m.dispose(); return k; }
  put(list, i, d, o, far) { const m = this.room(list, i, list[i].count); write(m, m.count++, d, o, far); }
  drop(d, o, k) { const m = this.room(this.fallen, 0, this.fallen[0].count), n = m.count++, a = m.instanceMatrix.array, i = n * 16, w = k === BUSH ? 0.5 : k === 8 ? 0.75 : 1; m.receiveShadow = true; write(m, n, d, o, false); for (const f of [0, 2, 8, 10]) a[i + f] *= w; a[i + 5] = 1; m.instanceColor.array.set(LITTER[FALL[k]], n * 3); }
  // chunks = bloky, jejichž stromy se kreslí tady; hero a mid = do kolika metrů který stupeň; shadow = stíny ano/ne
  frame(chunks, camera, hero, mid, shadow) {
    const leaves = this.fallen[0], share = litter(); leaves.visible = share > 0 && leaves.count > 0; leaves.geometry.setDrawRange(0, Math.ceil(18 * share) * 3);   // podzimní listí na zemi: jedno volání navíc, jen na podzim a jen zblízka
    const p = camera.position; frus.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let key = chunks.length * 7 + (shadow ? 1 : 0) + (share > 0 ? 2 : 0) + hero * 13; const seen = this.seen || (this.seen = []); seen.length = 0;
    for (const c of chunks) { ball.center.copy(c.sphere.center); ball.radius = c.sphere.radius + (shadow ? 14 : 4); if (!frus.intersectsSphere(ball)) continue; seen.push(c); key = Math.imul(key, 31) + c.tver * 977 + c.i * 64 + c.j | 0; }
    if (key === this.key && Math.hypot(p.x - this.x, p.y - this.y, p.z - this.z) < Math.max(3, hero * 0.12)) return; this.key = key; this.x = p.x; this.y = p.y; this.z = p.z; this.fills++;
    leaves.count = 0; for (const l of this.all) for (const m of l) m.count = 0; const l2 = share > 0 ? Math.min(mid, hero * 1.8) ** 2 : 0, h2 = hero * hero, m2 = mid * mid;
    const dist = (d, o) => { const x = d[o] - p.x, y = d[o + 1] + 5 - p.y, z = d[o + 2] - p.z; return x * x + y * y + z * z; };
    for (const c of seen) { const d = c.trees; for (let o = 0; o < d.length; o += REC) { const q = dist(d, o), k = d[o + 9]; if (q < l2 && k >= CONIFERS) this.drop(d, o, k); if (q < h2) this.put(this.hero, k, d, o, false); else if (q < m2) this.put(this.mid, k, d, o, false); else if (k !== BUSH) this.put(this.far, k < CONIFERS ? 0 : 1, d, o, true); } }
    this.count = this.all.map(l => l.reduce((s, m) => s + m.count, 0)); for (const m of this.far) m.userData.main = m.count;
    if (this.fallen[0].count) { const m = this.fallen[0]; m.visible = true; m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    if (shadow) for (const c of seen) { const d = c.trees; for (let o = 0; o < d.length; o += REC) if (d[o + 9] !== BUSH && dist(d, o) < m2) this.put(this.far, d[o + 9] < CONIFERS ? 0 : 1, d, o, true); }
    for (const m of this.far) { m.userData.all = m.count; m.count = m.userData.main; } for (const l of this.all) for (const m of l) { const n = l === this.far ? m.userData.all : m.count; m.visible = n > 0; m.castShadow = l === this.far && shadow; if (!n) continue; for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * w); a.needsUpdate = true; } }
  }
}
