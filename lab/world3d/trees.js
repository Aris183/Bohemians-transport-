// Tvary stromů: podrobný (zblízka) a zjednodušený (ze střední dálky). Kreslí se jako instance, barvu každého stromu mírně mění odstín instance.
import { BufferGeometry, BufferAttribute } from '../vendor/three.min.js';
import { LAY } from './tex.js';

function geo() { const p = [], n = [], c = [], t = []; return { p, n, c, t,
  v(x, y, z, nx, ny, nz, col, k) { const L = Math.hypot(nx, ny, nz) || 1; p.push(x, y, z); n.push(nx / L, ny / L, nz / L); c.push(col[0] * k, col[1] * k, col[2] * k); return p.length / 3 - 1; },
  done() { const g = new BufferGeometry(), N = p.length / 3, C = new Uint8Array(N * 4), U = new Float32Array(N * 3); for (let i = 0; i < N; i++) { for (let j = 0; j < 3; j++) C[i * 4 + j] = Math.max(0, Math.min(255, c[i * 3 + j])); C[i * 4 + 3] = 255; U[i * 3] = Math.atan2(p[i * 3 + 2], p[i * 3]) * 0.6; U[i * 3 + 1] = p[i * 3 + 1] / 8; U[i * 3 + 2] = LAY.forest; }
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3)); g.setAttribute('color', new BufferAttribute(C, 4, true)); g.setAttribute('uvl', new BufferAttribute(U, 3)); g.setIndex(new BufferAttribute(new Uint16Array(t), 1)); g.computeBoundingSphere(); return g; } }; }
// Kužel s mírně převislým okrajem: y0 = okraj, y1 = vrchol, r = poloměr; k0, k1 = světlost dole a nahoře
function cone(q, y0, y1, r, n, col, k0, k1, turn = 0) { const top = q.v(0, y1, 0, 0, 1, 0, col, k1), i0 = q.p.length / 3; for (let i = 0; i < n; i++) { const a = (i + turn) / n * 6.2832, w = r * (i % 2 ? 0.9 : 1.06), c = Math.cos(a), s = Math.sin(a); q.v(c * w, y0 + (i % 2 ? 0.25 : 0), s * w, c * 1.2, 0.62, s * 1.2, col, k0); } for (let i = 0; i < n; i++) q.t.push(top, i0 + (i + 1) % n, i0 + i); }
function trunk(q, h, r, col, n = 4) { const i0 = q.p.length / 3; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a); q.v(c * r, -0.4, s * r, c, 0, s, col, 0.8); q.v(c * r * 0.7, h, s * r * 0.7, c, 0, s, col, 0.65); } for (let i = 0; i < n; i++) { const a = i0 + i * 2, b = i0 + (i + 1) % n * 2; q.t.push(a, a + 1, b, b, a + 1, b + 1); } }
// Chomáč koruny: pokřivený dvacetistěn s hladkým stínováním, dole tmavší
const PHI = 1.618, ICO = [[-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0], [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI], [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]].map(v => v.map(c => c / 1.902));
const IT = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
function puff(q, x, y, z, r, ry, col, seed) { const i0 = q.p.length / 3; ICO.forEach(([a, b, c], i) => { const w = 0.88 + ((i * 37 + seed * 17) % 11) / 38; q.v(x + a * r * w, y + b * ry * w, z + c * r * w, a, b * 0.9 + 0.12, c, col, 0.72 + (b + 1) * 0.2 + ((i * 53 + seed) % 7) * 0.012); }); for (let i = 0; i < IT.length; i++) q.t.push(i0 + IT[i]); }
function dome(q, x, y, z, r, ry, col, n = 5) { const top = q.v(x, y + ry, z, 0, 1, 0, col, 1.1), i0 = q.p.length / 3; for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = (i + k * 0.5) / n * 6.2832, c = Math.cos(a), s = Math.sin(a), w = k ? 0.55 : 1; q.v(x + c * r * w, y + (k ? -ry * 0.8 : ry * 0.1), z + s * r * w, c, k ? -0.4 : 0.5, s, col, k ? 0.72 : 0.94); } for (let i = 0; i < n; i++) { const j = (i + 1) % n; q.t.push(top, i0 + j, i0 + i, i0 + i, i0 + j, i0 + n + i, i0 + j, i0 + n + j, i0 + n + i); } }

const SPRUCE = [58, 96, 58], LEAF = [96, 134, 56], BARK = [104, 84, 64];
// [podrobný, jednoduchý]; za podrobným leží v téže síti i jednoduchý (userData.shade = kde), aby se z něj mohl počítat stín.
function pair(a, b) { const far = b.done(), n = a.t.length, v = a.p.length / 3; for (const k of ['p', 'n', 'c']) for (const q of b[k]) a[k].push(q); for (const i of b.t) a.t.push(i + v); const near = a.done(); near.setDrawRange(0, n); near.userData.shade = [n, b.t.length]; return [near, far]; }
export function treeShapes() {
  const a = geo(); trunk(a, 3, 0.26, BARK); cone(a, 1.7, 6.6, 2.6, 8, SPRUCE, 0.7, 1.05); cone(a, 4.4, 9.2, 2.05, 8, SPRUCE, 0.78, 1.15, 0.5); cone(a, 7.2, 12.4, 1.4, 6, SPRUCE, 0.86, 1.3);
  const b = geo(); cone(b, 1.4, 12.2, 2.45, 5, SPRUCE, 0.74, 1.2);
  const c = geo(); trunk(c, 4.4, 0.34, BARK); puff(c, 0, 6.4, 0, 3.3, 3.0, LEAF, 1); puff(c, 0.7, 9.0, -0.4, 2.3, 2.2, LEAF, 5); puff(c, -1.7, 5.3, 1.2, 1.9, 1.7, LEAF, 9);
  const d = geo(); dome(d, 0, 6.6, 0, 3.4, 4.4, LEAF);
  return { con: pair(a, b), leaf: pair(c, d) };
}
// Odstín instance podle čísla 0 až 1: [r, g, b] kolem 1.
export function shade(kind, h, o) { if (kind === 'con') { o.r = 0.8 + h * 0.4; o.g = 0.86 + h * 0.28; o.b = 0.9 + h * 0.2; } else { const w = h * h; o.r = 0.72 + w * 0.7; o.g = 0.84 + w * 0.3; o.b = 0.8 + (1 - h) * 0.35; } }
