// Podrobný model auta nebo autobusu (lab/models) převedený na holá pole čísel. Stavba trvá desítky ms, proto běží ve vedlejším vlákně (roadworker.js);
// soubor nesmí používat stránku ani stav hry.
import { Vector3, Matrix3, SRGBColorSpace } from '../vendor/three.min.js';
import { CARGO } from '../../src/config.js';
import { buildTruck, TRUCK_LEN } from '../models/trucks3d.js';
import { buildBus, BUS_LEN } from '../models/buses3d.js';
import { THREE, helpers } from '../models/common.js';
import { paint } from '../models/road.js';
import { bodyTest, liveryColor } from '../models/livery.js';

export { TRUCK_LEN, BUS_LEN };
// s = { id, truck, cargo, full, paint = barva firmy nebo null }, far = pole jednoduchého modelu téhož auta. Vrací { pos, nor, col, idx } podrobného modelu a far = barvy pro jednoduchý.
export function roadArrays(s, far) {
  const out = modelArrays(s, (s.truck ? buildTruck(s.id, s.cargo, s.full, CARGO[s.cargo] || CARGO.wood) : buildBus(s.id)).group); out.far = paintFar(far, out.pos, out.col, out.idx);
  if (s.gas) { const b = modelArrays({ id: s.id }, boiler((TRUCK_LEN[s.id] || BUS_LEN[s.id]) / 2)), n = out.pos.length / 3; for (const k of ['pos', 'nor', 'col', 'whl']) out[k] = joined(out[k], b[k]); out.idx = joined(out.idx, b.idx.map(i => i + n)); }   // až po barvách pro dálku, ať se jednoduchý model nenatáhne přes kotel
  return out;
}
const joined = (a, b) => { const r = new a.constructor(a.length + b.length); r.set(a); r.set(b, a.length); return r; };
// Vyvíječ dřevoplynu na zádi (kapitola 2 příběhu, src/valka.js): kotel na plošině, víko, menší chladič a potrubí. Tvar je odhad, ne podle jednoho skutečného typu.
function boiler(half) {
  const g = new THREE.Group(), h = helpers(g), x = -half - 0.3, D = paint(0x3a3d40, 0.8), R = paint(0x5c4a3e, 0.9); h.box(x - 0.36, -half + 0.05, 0.52, 0.6, -0.75, 0.75, D);
  h.cylY(0.3, 0.6, 1.95, x, -0.32, D, 14); h.cylY(0.31, 0.6, 0.86, x, -0.32, R, 14); h.cylY(0.33, 1.95, 2.02, x, -0.32, R, 14); h.cylY(0.12, 2.02, 2.1, x, -0.32, R, 10); h.cylY(0.18, 0.6, 1.6, x, 0.42, D, 12); h.cylZ(0.055, -0.1, 0.42, x, 1.72, R, 8); h.cylY(0.055, 1.58, 1.76, x, 0.42, R, 8); return g;
}
function modelArrays(s, root) {
  root.updateMatrixWorld(true); const pos = [], nor = [], col = [], idx = [], whl = [], v = new Vector3(), nm = new Matrix3(), c = { r: 0, g: 0, b: 0 }, isBody = s.paint ? bodyTest(s.id) : null, own = s.paint && liveryColor(s.paint);
  root.traverse(o => {
    if (!o.isMesh) return; const p = o.geometry.attributes.position, n = o.geometry.attributes.normal, base = pos.length / 3, q = o.geometry.index, cnt = q ? q.count : p.count, flip = o.matrixWorld.determinant() < 0; nm.getNormalMatrix(o.matrixWorld); (isBody && isBody(o.material) ? own : o.material.color).getRGB(c, SRGBColorSpace); let w = o; while (w && w.name !== 'kolo') w = w.parent; const W = w ? [w.matrixWorld.elements[12], w.matrixWorld.elements[13], 1 / w.matrixWorld.elements[13], 1] : [0, 0, 0, 0];   // střed a poloměr kola (stojí na zemi)
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x * 127, v.y * 127, v.z * 127, 0); col.push(c.r * 255, c.g * 255, c.b * 255, 255); whl.push(...W); }
    for (let i = 0; i < cnt; i += 3) { const a = q ? q.getX(i) : i, b = q ? q.getX(i + 1) : i + 1, d = q ? q.getX(i + 2) : i + 2; idx.push(base + a, base + (flip ? d : b), base + (flip ? b : d)); } o.geometry.dispose();
  });
  // Plný disk bez šroubů a paprsků by se točil neviditelně: dostane na každé straně pět tmavých otvorů.
  root.traverse(o => {
    if (o.name !== 'kolo' || !o.userData.full) return; const e = o.matrixWorld.elements, cx = e[12], cy = e[13], out = o.userData.full;
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const b = pos.length / 3, a = i / 5 * 6.2832; for (const [q, k] of [[0.36, -0.2], [0.52, -0.2], [0.52, 0.2], [0.36, 0.2]]) { pos.push(cx + Math.cos(a + k) * cy * q, cy + Math.sin(a + k) * cy * q, e[14] + s * out); nor.push(0, 0, s * 127, 0); col.push(34, 35, 38, 255); whl.push(cx, cy, 1 / cy, 1); } idx.push(b, b + (s > 0 ? 1 : 2), b + (s > 0 ? 2 : 1), b, b + (s > 0 ? 2 : 3), b + (s > 0 ? 3 : 2)); }
  });
  return { pos: new Float32Array(pos), nor: new Int8Array(nor), col: new Uint8Array(col), whl: new Float32Array(whl), idx: new Uint32Array(idx) };
}
const bounds = p => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], p[i + k]); b[k + 3] = Math.max(b[k + 3], p[i + k]); } return b; };
// Trojúhelníky jako střed, normála a plocha: 7 čísel na každý.
function tris(p, idx) {
  const o = new Float32Array(idx.length / 3 * 7); for (let i = 0, q = 0; i < idx.length; i += 3, q += 7) { const a = idx[i] * 3, b = idx[i + 1] * 3, c = idx[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, L = Math.hypot(x, y, z) || 1;
    for (let k = 0; k < 3; k++) o[q + k] = (p[a + k] + p[b + k] + p[c + k]) / 3; o[q + 3] = x / L; o[q + 4] = y / L; o[q + 5] = z / L; o[q + 6] = L / 2; } return o;
}
// Jednoduchý model převezme barvy z podrobného: každá ploška dostane průměr podrobných plošek kolem sebe, které míří stejným směrem. Auto pak při přepnutí podoby nemění barvu.
function paintFar(far, pos, col, idx) {
  const out = far.col.slice(), A = bounds(far.pos), B = bounds(pos), k = [0, 1, 2].map(i => (B[i + 3] - B[i]) / (A[i + 3] - A[i] || 1)), P = far.pos.map((v, i) => B[i % 3] + (v - A[i % 3]) * k[i % 3]), f = tris(P, far.idx), d = tris(pos, idx);
  for (let i = 0, q = 0; q < f.length; i += 3, q += 7) {
    const r2 = Math.max(0.05, f[q + 6] * 0.5), nx = f[q + 3], ny = f[q + 4], nz = f[q + 5]; let R = 0, G = 0, U = 0, W = 0;
    for (let j = 0, t = 0; t < d.length; j += 3, t += 7) { const s = nx * d[t + 3] + ny * d[t + 4] + nz * d[t + 5]; if (s < 0.6) continue; const x = d[t] - f[q], y = d[t + 1] - f[q + 1], z = d[t + 2] - f[q + 2], h = x * nx + y * ny + z * nz, e = (x * x + y * y + z * z - h * h) / r2 + h * h * 25; if (e > 12) continue; const w = d[t + 6] * Math.exp(-e), c = idx[j] * 4; R += col[c] * w; G += col[c + 1] * w; U += col[c + 2] * w; W += w; }
    if (W < 1e-6) continue; for (let m = 0; m < 3; m++) { const c = far.idx[i + m] * 4; out[c] = R / W; out[c + 1] = G / W; out[c + 2] = U / W; }
  }
  return out;
}
