// Tvary stromů po druzích ve třech stupních: podrobný (pár desítek metrů kolem kamery), střední a zjednodušený z dálky, společný pro jehličnany a pro listnáče.
// Kreslí se jako instance, barvu každého stromu mírně mění odstín instance. Blízké stromy skládá grove.js, vzdálené chunks.js.
import { BufferGeometry, BufferAttribute } from '../vendor/three.min.js';
import { LAY } from './tex.js';

function geo() { const p = [], n = [], c = [], t = []; return { p, n, c, t,
  v(x, y, z, nx, ny, nz, col, k) { const L = Math.hypot(nx, ny, nz) || 1; p.push(x, y, z); n.push(nx / L, ny / L, nz / L); c.push(col[0] * k, col[1] * k, col[2] * k); return p.length / 3 - 1; },
  done() { const g = new BufferGeometry(), N = p.length / 3, C = new Uint8Array(N * 4), U = new Float32Array(N * 3); for (let i = 0; i < N; i++) { for (let j = 0; j < 3; j++) C[i * 4 + j] = Math.max(0, Math.min(255, c[i * 3 + j])); C[i * 4 + 3] = 255; U[i * 3] = Math.atan2(p[i * 3 + 2], p[i * 3]) * 0.6; U[i * 3 + 1] = p[i * 3 + 1] / 8; U[i * 3 + 2] = LAY.forest; }
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); g.setAttribute('color', new BufferAttribute(C, 4, true)); g.setAttribute('uvl', new BufferAttribute(U, 3)); g.setIndex(new BufferAttribute(new Uint16Array(t), 1)); g.computeBoundingSphere(); return g; } }; }
// Kužel s mírně převislým okrajem: y0 = okraj, y1 = vrchol, r = poloměr; k0, k1 = světlost dole a nahoře
function cone(q, y0, y1, r, n, col, k0, k1, turn = 0) { const top = q.v(0, y1, 0, 0, 1, 0, col, k1), i0 = q.p.length / 3; for (let i = 0; i < n; i++) { const a = (i + turn) / n * 6.2832, w = r * (i % 2 ? 0.9 : 1.06), c = Math.cos(a), s = Math.sin(a); q.v(c * w, y0 + (i % 2 ? 0.25 : 0), s * w, c * 1.2, 0.62, s * 1.2, col, k0); } for (let i = 0; i < n; i++) q.t.push(top, i0 + (i + 1) % n, i0 + i); }
// Chomáč koruny: pokřivený dvacetistěn s hladkým stínováním, dole tmavší
const PHI = 1.618, ICO = [[-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]].map(v => v.map(c => c / 1.902));
const IT = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
function puff(q, x, y, z, r, ry, col, seed) { const i0 = q.p.length / 3; ICO.forEach(([a, b, c], i) => { const w = 0.88 + ((i * 37 + seed * 17) % 11) / 38; q.v(x + a * r * w, y + b * ry * w, z + c * r * w, a, b * 0.9 + 0.12, c, col, 0.72 + (b + 1) * 0.2 + ((i * 53 + seed) % 7) * 0.012); }); for (let i = 0; i < IT.length; i++) q.t.push(i0 + IT[i]); }
function dome(q, x, y, z, r, ry, col, n = 5) { const top = q.v(x, y + ry, z, 0, 1, 0, col, 1.1), i0 = q.p.length / 3; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = (i + k * 0.5) / n * 6.2832, c = Math.cos(a), s = Math.sin(a), w = k ? 0.55 : 1; q.v(x + c * r * w, y + (k ? -ry * 0.8 : ry * 0.1), z + s * r * w, c, k ? -0.4 : 0.5, s, col, k ? 0.72 : 0.94); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; q.t.push(top, i0 + j, i0 + i, i0 + i, i0 + j, i0 + n + i, i0 + j, i0 + n + j, i0 + n + i); } }

// Větev nebo kmen mezi dvěma body (n boků), k = světlost dole a nahoře
function limb(q, a, b, r0, r1, col, n = 4, k0 = 0.85, k1 = 0.7) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, ux = dx / L, uy = dy / L, uz = dz / L, sx = Math.abs(uy) > 0.95 ? 1 : -uz, sz = Math.abs(uy) > 0.95 ? 0 : ux, m = Math.hypot(sx, sz) || 1, px = sx / m, pz = sz / m, wx = uy * pz, wy = uz * px - ux * pz, wz = -uy * px, i0 = q.p.length / 3;
  for (let i = 0; i < n; i++) { const t = i / n * 6.2832, c = Math.cos(t), s = Math.sin(t), x = px * c + wx * s, y = wy * s, z = pz * c + wz * s; q.v(a[0] + x * r0, a[1] + y * r0, a[2] + z * r0, x, y, z, col, k0); q.v(b[0] + x * r1, b[1] + y * r1, b[2] + z * r1, x, y, z, col, k1); }
  for (let i = 0; i < n; i++) { const e = i0 + i * 2, f = i0 + (i + 1) % n * 2; q.t.push(e, f, e + 1, f, f + 1, e + 1); }
}
let RICH = false;   // ultra kvalita: bohatší podrobné stromy
const rnd = s => () => (s = (s * 48271) % 2147483647) / 2147483647;
// Olistění: volné plošky (větvičky s listím) rozprostřené po elipsoidu koruny; obrys je díky nim roztřepený. n = počet, w = velikost plošky, R = [rx, ry, rz], d = jak moc visí dolů
function sprigs(q, x, y, z, R, n, w, col, seed, d = 0) {
  if (RICH) { n = Math.round(n * 2.6); w *= 0.68; }   // ultra: víc menších větviček
  const r = rnd(seed * 7919 + 13); for (let i = 0; i < n; i++) {
    const v = 1 - (i + 0.5) / n * 1.8, a = i * 2.39996 + r() * 0.7, h = Math.sqrt(Math.max(0, 1 - v * v)), nx = Math.cos(a) * h, nz = Math.sin(a) * h, e = 0.86 + r() * 0.3, cx = x + nx * R[0] * e, cy = y + v * R[1] * e, cz = z + nz * R[2] * e, s = w * (0.75 + r() * 0.6), t = a + 1.5708, tx = Math.cos(t), tz = Math.sin(t), k = (0.72 + (v + 1) * 0.2) * (0.86 + r() * 0.3), up = v * 0.9 + 0.2, L = -d * s, ox = nx * s * 0.45, oz = nz * s * 0.45;
    const i0 = q.v(cx - tx * s * 0.75 - ox * 0.4, cy + s * 0.3, cz - tz * s * 0.75 - oz * 0.4, nx, up, nz, col, k * 0.96); q.v(cx + tx * s * 0.75 - ox * 0.4, cy + s * 0.2, cz + tz * s * 0.75 - oz * 0.4, nx, up, nz, col, k); q.v(cx + ox * 1.2 + tx * s * 0.2, cy - s * 0.55 + L, cz + oz * 1.2 + tz * s * 0.2, nx, up - 0.25, nz, col, k * 0.8); q.t.push(i0, i0 + 1, i0 + 2);
  }
}
// Patro smrku: hvězda větví svěšených dolů, mezi nimi zářezy až ke kmeni
function tier(q, y, r, drop, rise, n, col, k0, k1, turn) {
  const top = q.v(0, y + rise, 0, 0, 1, 0, col, k1), i0 = q.p.length / 3; for (let i = 0; i < n * 2; i++) { const a = (i + turn) / (n * 2) * 6.2832, tip = i % 2 === 0, h = ((i * 37 + turn * 100) % 7) / 7, w = r * (tip ? 0.9 + h * 0.24 : 0.52), c = Math.cos(a), s = Math.sin(a); q.v(c * w, y - (tip ? drop * (0.8 + h * 0.4) : -rise * 0.12), s * w, c * 1.1, tip ? 0.75 : 0.5, s * 1.1, col, tip ? k0 * 1.14 : k0 * 0.8); }
  for (let i = 0; i < n * 2; i++) q.t.push(top, i0 + (i + 1) % (n * 2), i0 + i);
}

const FIR = [44, 78, 62], LARCH = [128, 158, 72], BEECH = [78, 122, 48], SPRUCE = [52, 88, 56], PINE = [74, 106, 66], LEAF = [92, 130, 54], OAK = [84, 118, 50], LIME = [100, 140, 58], BIRCH = [120, 152, 70], POPLAR = [90, 132, 58], FRUIT = [98, 138, 60], BUSH = [86, 120, 54], BARK = [104, 84, 64], WARM = [168, 104, 66], WHITE = [226, 222, 212], GREY = [122, 112, 98];
export const SPECIES = ['spruce', 'pine', 'fir', 'larch', 'birch', 'oak', 'lime', 'poplar', 'fruit', 'beech', 'bush'], CONIFERS = 4;   // první čtyři druhy jsou jehličnany; pořadí platí i ve forest.js
// Zjednodušený tvar je jen jeden pro jehličnany a jeden pro listnáče; do podoby druhu ho protáhne měřítko: [do šířky, do výšky], základ je vysoký 12,2 a 11 m.
export const STRETCH = [[1, 1.04], [0.95, 0.92], [1.05, 1.1], [0.88, 1.02], [0.64, 1.02], [1.22, 0.98], [1.0, 1.16], [0.42, 1.55], [0.62, 0.5], [1.12, 1.15], [0.42, 0.2]];
const crown = (q, list, col, near) => list.forEach(([x, y, z, r, ry, n], i) => { sprigs(q, x, y, z, near ? [r, ry, r] : [r * 0.96, ry * 0.96, r * 0.96], near ? Math.round(n * 1.7) : 9, r * (near ? 0.36 : 0.5), col, i + 3); puff(q, x, y, z, r * (near ? 0.88 : 1), ry * (near ? 0.88 : 1), col, i * 4 + 1); });
const SHAPE = {
  spruce(q, near) {
    limb(q, [0, -0.4, 0], [0, near ? 11.6 : 3, 0], 0.3, 0.05, BARK, near ? 6 : 4); if (!near) { [[2.1, 2.7, 3.2], [4.7, 2.15, 3], [7.4, 1.5, 4.9]].forEach(([y, r, h], i) => tier(q, y, r, 0.5, h, 5, SPRUCE, 0.68 + i * 0.09, 1 + i * 0.12, i * 0.8)); return; }
    const N = RICH ? 15 : 9, E = RICH ? 3 : 0; for (let i = 0; i < N; i++) { const t = i / (N - 1); tier(q, 1.7 + 8.6 * Math.pow(t, 0.94), 2.75 * (1 - t) + 0.42, 0.75 * (1 - t * 0.7), (2.1 - t * 0.35) * (RICH ? 0.75 : 1), 8 + E - (t > 0.5 ? 2 : 0) - (t > 0.8 ? 1 : 0), SPRUCE, 0.62 + t * 0.34, 0.86 + t * 0.4, i * 0.73); }
  },
  fir(q, near) {   // jedle: hladký šedý kmen, patra vodorovně a nahoře ploché „čapí hnízdo“
    limb(q, [0, -0.4, 0], [0, near ? 12 : 3, 0], 0.34, 0.1, GREY, near ? 6 : 4); if (!near) { [[2.4, 2.6, 3], [5, 2.3, 2.9], [7.8, 1.9, 3], [10.6, 1.5, 1.6]].forEach(([y, r, h], i) => tier(q, y, r, 0.2, h, 5, FIR, 0.7 + i * 0.08, 1 + i * 0.09, i * 0.8)); return; }
    const N = RICH ? 14 : 9, E = RICH ? 3 : 0; for (let i = 0; i < N; i++) { const t = i / (N - 1); tier(q, 2.4 + 8.2 * t, 2.5 * (1 - t * 0.5) + 0.2, 0.22, (1.5 - t * 0.5) * (RICH ? 0.75 : 1), (t > 0.6 ? 6 : 7) + E, FIR, 0.62 + t * 0.34, 0.88 + t * 0.36, i * 0.61); } tier(q, 11.4, 1.35, 0.1, 0.45, 6, FIR, 0.98, 1.22, 0.3);
  },
  larch(q, near) {   // modřín: světlý a řídký, je vidět kmen
    limb(q, [0, -0.4, 0], [0, near ? 12 : 3, 0], 0.28, 0.04, WARM, near ? 6 : 4, 0.6, 0.75); if (!near) { [[2.8, 2.2, 3.2], [5.6, 1.75, 3], [8.4, 1.2, 3.8]].forEach(([y, r, h], i) => tier(q, y, r, 0.3, h, 4, LARCH, 0.8 + i * 0.07, 1 + i * 0.1, i * 1.1)); return; }
    const N = RICH ? 12 : 7, E = RICH ? 3 : 0; for (let i = 0; i < N; i++) { const t = i / (N - 1); tier(q, 2.8 + 7.8 * t, 2.35 * (1 - t) + 0.4, 0.55 * (1 - t * 0.6), RICH ? 1 : 1.35, (t > 0.6 ? 5 : 6) + E, LARCH, 0.74 + t * 0.26, 0.96 + t * 0.3, i * 1.37); }
  },
  beech(q, near) {   // buk: vysoký hladký stříbrošedý kmen a hustá široká klenba
    limb(q, [0, -0.4, 0], [0, near ? 4.6 : 6, 0], 0.4, 0.28, GREY, near ? 7 : 4, 0.95, 1.1); if (near) [[1.9, 8, 0.5], [-1.8, 8.2, -0.6], [0.2, 10, 0.2], [-0.3, 7.4, 1.9], [0.4, 7.6, -1.9]].forEach(e => limb(q, [0, 4.2, 0], e, 0.2, 0.06, GREY, 4, 1, 0.8));
    crown(q, near ? [[0, 10.4, 0, 2.1, 1.8, 28], [1.9, 8.4, 0.6, 1.9, 1.7, 26], [-1.9, 8.2, -0.7, 2.0, 1.7, 26], [-0.4, 7.6, 1.9, 1.9, 1.5, 24], [0.5, 7.8, -1.9, 1.9, 1.5, 24], [0, 8.8, 0, 2.2, 1.9, 22]] : [[0, 10, 0, 2.3, 2.1], [1.2, 7.8, 0.5, 2.2, 1.8], [-1.3, 7.7, -0.6, 2.2, 1.8]], BEECH, near);
  },
  pine(q, near) {   // vysoký rezavý kmen, koruna až nahoře v plochých chomáčích
    limb(q, [0, -0.4, 0], [0.12, 4.6, 0.05], 0.32, 0.24, BARK, near ? 6 : 4, 0.75, 0.95); limb(q, [0.12, 4.6, 0.05], [-0.15, 9.4, 0.1], 0.24, 0.12, WARM, near ? 6 : 4, 0.95, 1);
    const L = [[0.1, 10.3, 0, 1.75, 1.0, 20], [1.5, 8.8, 0.5, 1.5, 0.75, 16], [-1.45, 8.3, -0.6, 1.55, 0.75, 16], [0.2, 7.5, -1.5, 1.35, 0.65, 14], [-0.4, 7.0, 1.4, 1.25, 0.6, 14]]; if (near) L.slice(1).forEach(([x, y, z]) => limb(q, [0, y - 0.9, 0], [x * 0.8, y - 0.2, z * 0.8], 0.09, 0.04, WARM, 3)); crown(q, near ? L : [L[0], [1.3, 8.6, 0.4, 1.7, 0.9, 0], [-1.3, 8.0, -0.6, 1.75, 0.9, 0]], PINE, near);
  },
  birch(q, near) {
    limb(q, [0, -0.4, 0], [0.15, 3.4, 0], 0.2, 0.16, WHITE, near ? 6 : 4, 0.86, 1); limb(q, [0.15, 3.4, 0], [0, 9.6, 0.1], 0.16, 0.04, WHITE, near ? 5 : 3, 1, 0.9);
    if (near) { const r = rnd(77); for (let i = 0; i < 7; i++) { const a = r() * 6.28, y = 0.1 + r() * 3.4, c = Math.cos(a) * 0.2, s = Math.sin(a) * 0.2, i0 = q.v(c * 1.02 - s * 0.45, y, s * 1.02 + c * 0.45, c, 0, s, [48, 44, 42], 1); q.v(c * 1.02 + s * 0.45, y + 0.03, s * 1.02 - c * 0.45, c, 0, s, [48, 44, 42], 1); q.v(c * 1.05, y + 0.16, s * 1.05, c, 0, s, [48, 44, 42], 1); q.t.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 1); } [[1.3, 6.6, 0.5], [-1.2, 6, -0.6], [0.3, 7.6, -1.1], [-0.3, 5.2, 1.2]].forEach(e => limb(q, [0.08, e[1] - 1.6, 0], e, 0.06, 0.02, WHITE, 3, 0.85, 0.6)); }
    crown(q, near ? [[0, 9.2, 0, 1.15, 1.7, 22], [0.6, 7.2, 0.4, 1.45, 1.5, 24], [-0.6, 6.6, -0.5, 1.5, 1.5, 24], [0.2, 5.2, -0.2, 1.6, 1.3, 26]] : [[0, 8.3, 0, 1.4, 2.4], [0.1, 6.3, 0.1, 1.85, 2.3]], BIRCH, near); if (near) sprigs(q, 0, 5.9, 0, [1.9, 2.5, 1.9], 26, 0.62, BIRCH, 41, 0.9);
  },
  oak(q, near) {   // krátký tlustý kmen a široká koruna
    limb(q, [0, -0.4, 0], [0, near ? 2.7 : 5, 0], 0.55, 0.42, BARK, near ? 7 : 4); const E = [[2.3, 5.4, 0.7], [-2.2, 5.2, 1.0], [0.4, 6.6, -2.1], [-0.6, 7.2, 0.4], [0.7, 5, 2.3]]; if (near) E.forEach(e => { limb(q, [0, 2.5, 0], e, 0.27, 0.1, BARK, 4, 0.7, 0.62); limb(q, e, [e[0] * 1.35, e[1] + 1.7, e[2] * 1.35], 0.09, 0.03, BARK, 3, 0.62, 0.55); });
    crown(q, near ? [[0, 7.6, 0, 2.6, 2.1, 30], [2.4, 6.1, 0.8, 2.0, 1.6, 24], [-2.3, 5.9, 1.1, 2.1, 1.6, 24], [0.5, 6.0, -2.4, 2.1, 1.7, 24], [0.8, 5.4, 2.5, 1.9, 1.4, 22], [-1.5, 7.3, -1.3, 1.8, 1.5, 18]] : [[0, 7.2, 0, 2.9, 2.4], [2.1, 5.8, 0.9, 2.2, 1.7], [-1.9, 5.8, -0.9, 2.4, 1.8]], OAK, near);
  },
  lime(q, near) {   // hustá vysoká srdčitá koruna
    limb(q, [0, -0.4, 0], [0, near ? 3 : 4.6, 0], 0.42, 0.3, GREY, near ? 6 : 4); if (near) [[1.2, 6.6, 0.4], [-1.1, 6.8, -0.5], [0.1, 9.5, 0.1], [-0.2, 6.2, 1.3]].forEach(e => limb(q, [0, 2.8, 0], e, 0.2, 0.06, GREY, 4, 0.75, 0.6));
    crown(q, near ? [[0, 10.4, 0, 1.6, 1.9, 24], [0.9, 8.2, 0.5, 2.0, 1.9, 26], [-0.9, 7.8, -0.5, 2.1, 1.9, 26], [0.2, 5.4, 0.9, 2.3, 1.7, 26], [-0.3, 5.2, -1.0, 2.3, 1.7, 26]] : [[0, 9.6, 0, 2.0, 2.6], [0, 5.9, 0, 2.8, 2.4]], LIME, near);
  },
  poplar(q, near) {
    limb(q, [0, -0.4, 0], [0, near ? 14 : 2.4, 0], 0.34, 0.06, GREY, near ? 6 : 4); crown(q, near ? [[0, 14.4, 0, 0.75, 2.2, 20], [0.1, 11.2, 0.1, 1.1, 2.4, 26], [-0.1, 7.8, 0, 1.3, 2.5, 28], [0, 4.4, -0.1, 1.2, 2.4, 26]] : [[0, 11, 0, 1.15, 5.2], [0, 6.8, 0, 1.4, 4.6]], POPLAR, near);
  },
  fruit(q, near) {
    limb(q, [0, -0.4, 0], [0.05, near ? 1.5 : 2.6, 0], 0.16, 0.12, BARK, near ? 5 : 3); if (near) [[0.9, 3, 0.3], [-0.8, 3.1, -0.4], [0, 3.5, 0.8], [0.1, 3.4, -0.8]].forEach(e => limb(q, [0.05, 1.4, 0], e, 0.08, 0.03, BARK, 3)); crown(q, near ? [[0, 3.9, 0, 1.35, 1.1, 26], [0.8, 3.2, 0.3, 1.05, 0.85, 20], [-0.7, 3.2, -0.4, 1.1, 0.85, 20]] : [[0, 3.5, 0, 1.7, 1.35]], FRUIT, near);
  },
  bush(q, near) { crown(q, near ? [[0.2, 0.7, 0, 1.05, 0.95, 22], [-0.8, 0.55, 0.4, 0.8, 0.7, 16]] : [[0, 0.65, 0, 1.2, 0.95]], BUSH, near); },
};
// Spadané listí pod stromem: hrst plošek na trávě do 2,8 m od kmene. Barvu dostane od druhu stromu.
export function litterShape() { const q = geo(), r = rnd(9973); for (let i = 0; i < 18; i++) { const a = i * 2.39996, d = 0.5 + 2.4 * Math.sqrt(i / 18), s = 0.28 + r() * 0.3, t = r() * 6.28, y = 0.07 + r() * 0.08, x = Math.cos(a) * d, z = Math.sin(a) * d, k = 0.8 + r() * 0.35, i0 = q.v(x + Math.cos(t) * s, y, z + Math.sin(t) * s, 0, 1, 0, [200, 200, 200], k); q.v(x + Math.cos(t + 2.2) * s, y, z + Math.sin(t + 2.2) * s, 0, 1, 0, [200, 200, 200], k); q.v(x + Math.cos(t + 4) * s, y, z + Math.sin(t + 4) * s, 0, 1, 0, [200, 200, 200], k); q.t.push(i0, i0 + 2, i0 + 1); } return q.done(); }
export const LITTER = [[0.62, 0.4, 0.22], [0.95, 0.75, 0.22], [0.86, 0.6, 0.2], [0.8, 0.36, 0.16]];
// { hero, mid } po druzích a far: [jehličnan, listnáč]
export function treeShapes(rich = false) {
  const make = (k, near) => { const q = geo(); RICH = rich && near; SHAPE[k](q, near); if (RICH && k !== 'bush') for (let i = 0; i < 5; i++) { const a = i * 2.4, c = Math.cos(a), s = Math.sin(a); limb(q, [0, 0.35, 0], [c * 0.75, -0.15, s * 0.75], 0.14, 0.03, BARK, 3, 0.7, 0.6); } RICH = false; return q.done(); }, a = geo(), b = geo(); cone(a, 1.4, 12.2, 2.5, 5, SPRUCE, 0.74, 1.2); dome(b, 0, 6.6, 0, 3.0, 4.4, LEAF); limb(b, [0, -0.3, 0], [0, 3.4, 0], 0.3, 0.3, BARK, 3);
  return { hero: SPECIES.map(k => make(k, true)), mid: SPECIES.map(k => make(k, false)), far: [a.done(), b.done()] };
}
// Odstín instance podle druhu a čísla 0 až 1: [r, g, b] kolem 1. Ovocné stromy a kvetoucí keře mají k modré přičtenou osmičku, podle ní je materiál v květnu obarví květem (tex.js).
export const BLOOM = 8, TONE = [[1, 1, 1], [1.3, 1.16, 1.08], [0.9, 0.93, 1.06], [1.9, 1.6, 1.15], [1.3, 1.17, 1.28], [0.92, 0.91, 0.94], [1.08, 1.08, 1.06], [0.98, 1.02, 1.06], [1.06, 1.06, 1.1], [0.88, 0.96, 0.92], [0.94, 0.93, 1]];   // TONE = barva druhu z dálky proti společnému tvaru
export function shade(kind, h, o) { if (kind < CONIFERS) { o.r = 0.8 + h * 0.4; o.g = 0.86 + h * 0.28; o.b = 0.9 + h * 0.2; } else { const w = h * h; o.r = 0.74 + w * 0.6; o.g = 0.85 + w * 0.28; o.b = 0.8 + (1 - h) * 0.32; } if (kind === 8 || kind === 10 && h > 0.72) o.b += BLOOM; if (kind >= CONIFERS) o.r += 4 * FALL[kind]; }
// Podzimní barva druhu (přičtená čtyřka k červené, čte ji tex.js): 0 dub hnědne, 1 bříza a topol žloutnou, 2 lípa zlátne, 3 ovocné stromy a keře zčervenají.
export const FALL = [0, 0, 0, 0, 1, 0, 2, 1, 3, 0, 3];
