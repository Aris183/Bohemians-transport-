// Letadla a vrtulníky ve 3D. Tvary se staví z rozměrů, podle kterých kreslí 2D mapa (PLANES v src/airart.js, HELIS v src/heliart.js), takže nový typ se tu objeví sám.
// Vrtule a rotory se točí: listy nosného rotoru jsou instance podle typu, roztočený rotor a vrtule průsvitný kotouč.
import { InstancedMesh, CircleGeometry, MeshBasicMaterial, Matrix4, DynamicDrawUsage, DoubleSide } from '../vendor/three.min.js';
import { TILE_M } from '../../src/config.js';
import { part, block, deco, loft, ring, tube, post, wheel } from '../../src/cab3d.js';
import { PLANES } from '../../src/airart.js';
import { HELIS } from '../../src/heliart.js';
import { Buf } from './buf.js';

const both = fn => [-1, 1].forEach(fn), GLASS = '#2c4257', GREY = '#8f959c', DARK = '#33373c', cache = new Map(), once = (key, fn) => { let m = cache.get(key); if (!m) cache.set(key, m = fn()); return m; };
// Stejné zvětšení jako na 2D mapě: malé stroje jsou v poměru k polím větší, aby byly vidět. Výsledek = násobek skutečných metrů.
const scale = size => TILE_M / (26 * Math.sqrt(size / 30));
// Deska mezi dvěma průřezy: root a tip = [[a přední, a zadní], l, z], th = tloušťka
function wing(root, tip, th, col) {
  const q = (s, d) => [[s[0][0], s[1], s[2] + d], [s[0][1], s[1], s[2] + d]], [a, b] = q(root, 0), [c, d] = q(tip, 0), [a1, b1] = q(root, th), [c1, d1] = q(tip, th * 0.6);
  return part([{ name: 'top', c: col, v: [a1, c1, d1, b1] }, { c: col, v: [a, c, d, b] }, { c: col, v: [a, c, c1, a1] }, { c: col, v: [b, d, d1, b1] }, { c: col, v: [c, d, d1, c1] }]);
}
// Díly v metrech od osy → model pro compile(): posun o a0 a zvětšení s
function done(parts, a0, s, L, spin) {
  const t = v => { v[0] = (v[0] - a0 / TILE_M) * s; v[1] *= s; v[2] *= s; }; for (const p of parts) for (const f of p.faces) { f.v.forEach(t); f.dec.forEach(d => d.v.forEach(t)); }
  return { parts, len: L * s / TILE_M, spin: spin.map(q => ({ ...q, a: (q.a - a0) * s, l: q.l * s, u: q.u * s, r: q.r * s })) };
}
function plane(id) {
  const d = PLANES[id] || PLANES.plane_dc3, { L, S, r } = d, z = d.gear + r, p = [], spin = [], big = L > 25, W = d.wing, T = Math.tan(W.sw * Math.PI / 180);
  const cuts = [[0, 0.16, 0.5], [L * 0.3, 0.92, 0.04], [L * 0.42, 1, 0], [L * 0.84, 1, 0], [L * 0.94, 0.74, -0.06], [L, 0.24, -0.16]], seg = [];
  for (let i = 1; i < cuts.length; i++) { const [a0, r0, u0] = cuts[i - 1], [a1, r1, u1] = cuts[i], q = loft(a0, ring(0, z + u0 * r, r0 * r), a1, ring(0, z + u1 * r, r1 * r), i === 5 && (d.nose || d.glassNose) ? '#3b3f45' : d.col); seg.push(q); p.push(q); }
  const n = big ? 14 : Math.max(4, Math.round(L / 2.6)); [[seg[1], 2], [seg[2], n - 2]].forEach(([q, m]) => { for (let i = 0; i < m; i++) { const u = (i + 0.3) / m, w = 0.45 / m; deco(q, 's1', u, u + w, 0.3, 0.8, GLASS, { fine: big }); deco(q, 's7', u, u + w, 0.2, 0.7, GLASS, { fine: big }); } deco(q, 's2', 0, 1, 0.08, 0.42, d.stripe); deco(q, 's6', 0, 1, 0.58, 0.92, d.stripe); });
  ['s0', 's9', 's8', 's1'].forEach(s => deco(seg[3], s, 0.15, 0.62, 0.06, 0.94, GLASS));                   // okna pilotů
  const aLE = l => L * (1 - W.at) - T * Math.max(0, l - r), chord = l => W.c0 + (W.c1 - W.c0) * l / (S / 2), sec = (l, s, u, k = 1) => [[aLE(l) , aLE(l) - chord(l) * k], s * l, z + u * r + W.dih * l];
  const pair = u => both(s => p.push(wing(sec(r * 0.3, s, u), sec(S / 2, s, u), W.c0 * 0.1, d.wingCol))); pair(W.u);
  if (d.bi) { const u2 = W.u + d.bi / r; pair(u2); both(s => [0.34, 0.8].forEach(q => { const l = S / 2 * q, a = aLE(l) - 0.3, zz = z + W.u * r; both(e => { const b = e < 0 ? a : a - chord(l) + 0.6; p.push(block(b - 0.07, b + 0.07, s * l - 0.04, s * l + 0.04, zz, zz + d.bi, '#5a4a36')); }); })); }
  // ocas
  const sw = d.finSw || 0.9, fz = z + r * 0.45, top = fz + d.fin; p.push(block(0.1, 0.1 + d.finC, -0.07 - r * 0.03, 0.07 + r * 0.03, fz, top, d.tailCol || d.stripe, { ta: [0.1 - sw * 0.25, 0.1 + d.finC * 0.42 - sw * 0.25] }));
  const [ts, tc, tt] = d.tail, tz = tt ? top - 0.12 : fz + 0.05; both(s => p.push(wing([[tt ? d.finC * 0.42 : tc + 0.5, tt ? d.finC * 0.42 - tc : 0.3], 0, tz], [[tt ? d.finC * 0.2 : tc * 0.7 + 0.2, tt ? d.finC * 0.2 - tc * 0.6 : 0.1], s * ts / 2, tz], tc * 0.09, d.wingCol)));
  // motory
  const wz = l => z + W.u * r + W.dih * l; for (const [l, fwd, len, rad] of d.eng || []) both(s => { const f = aLE(l) + fwd, u = wz(l) + (d.jet ? -rad * 1.15 : (d.engU || 0) * r + W.c0 * 0.05); p.push(tube(f - len, f, s * l, u, d.jet ? rad * 0.7 : rad * 0.35, d.jet ? '#c9ced4' : d.wingCol, { r1: rad, n: 8, end: '#26282c' })); if (d.jet) p.push(block(f - len * 0.9, f - len * 0.2, s * l - 0.08, s * l + 0.08, u, wz(l), '#c9ced4')); else spin.push({ a: f + 0.12, l: s * l, u, r: Math.min(l - r * 0.7, 1.15 + rad * 1.1), dir: 'a' }); });
  for (const [, len, rad, m] of d.rear || []) for (let i = 0; i < m; i++) both(s => p.push(tube(L * 0.13, L * 0.13 + len, s * (r + rad * (0.75 + i * 1.95)), z + r * 0.45, rad * 0.8, '#c9ced4', { r1: rad, n: 8, end: '#26282c' })));
  if (d.nose) spin.push({ a: L + 0.1, l: 0, u: z - 0.16 * r, r: Math.min(z - 0.35, 1.2 + r * 0.55), dir: 'a' });
  // podvozek
  const w = d.gear * 0.42, ma = d.pitch ? aLE(r) - W.c0 * 0.15 : aLE(r) - W.c0 * 0.75, ml = (d.eng && !d.jet && !d.high ? d.eng[0][0] : r * 1.25); both(s => { p.push(wheel(ma, s, ml, w, w * 0.6, '#a7a9b0'), block(ma - 0.06, ma + 0.06, s * ml - 0.06, s * ml + 0.06, w, z - r * 0.3, '#7a7d82')); }); const na = d.pitch ? 0.6 : L * 0.88; p.push(wheel(na, 1, 0.1, w * 0.8, 0.2, '#a7a9b0'), block(na - 0.05, na + 0.05, -0.05, 0.05, w, z - r * 0.3, '#7a7d82'));
  return { ...done(p, L / 2, scale(Math.max(L, S)), L, spin), pitch: d.pitch };
}
function heli(id) {
  const d = HELIS[id] || HELIS.heli_mi2, p = [], spin = [], rm = Math.max(...d.hull.map(q => q[2])), z = rm + d.gear, h = d.hull, nose = h[h.length - 1];
  const at = a => { for (let i = 1; i < h.length; i++) if (a <= h[i][0]) { const t = (a - h[i - 1][0]) / (h[i][0] - h[i - 1][0]); return [a, h[i - 1][1] + (h[i][1] - h[i - 1][1]) * t, h[i - 1][2] + (h[i][2] - h[i - 1][2]) * t]; } return nose; };
  const cut = [...h, at(d.glass)].sort((a, b) => a[0] - b[0]).filter((q, i, l) => !i || q[0] - l[i - 1][0] > 0.05), cols = Array.from({ length: 10 }, (_, i) => i === 3 || i === 4 || i === 5 ? d.col : GLASS);   // prosklená příď, břicho plné
  for (let i = 1; i < cut.length; i++) { const [a0, u0, r0] = cut[i - 1], [a1, u1, r1] = cut[i], front = a0 >= d.glass - 0.05, q = loft(a0, ring(0, z + u0, r0), a1, ring(0, z + u1, r1), d.col, front ? { cols, end: GLASS } : {}); p.push(q); if (!front) { deco(q, 's2', 0, 1, 0.05, 0.4, d.stripe); deco(q, 's6', 0, 1, 0.6, 0.95, d.stripe); } }
  if (d.win) { const [a0, a1, n] = d.win; for (let i = 0; i < n; i++) { const x0 = a0 + (a1 - a0) * (i + 0.12) / n, x1 = a0 + (a1 - a0) * (i + 0.82) / n, c = at((x0 + x1) / 2); both(s => p.push(block(x0, x1, s * c[2] * 0.93 - 0.05, s * c[2] * 0.93 + 0.05, z + c[1] + c[2] * 0.02, z + c[1] + c[2] * 0.42, GLASS))); } }
  const [b0, b1] = d.boom, fc = d.bare ? '#9aa1a7' : d.col; p.push(loft(b0[0], ring(0, z + b0[1], b0[2], 8), b1[0], ring(0, z + b1[1], b1[2], 8), fc));
  const tu = z + b0[1] + d.fin * 0.8, ta = b0[0] - d.fin * 0.35; p.push(block(b0[0] - 0.15, b0[0] + d.fin * 0.7, -0.07, 0.07, z + b0[1] - 0.1, tu + 0.35, d.stripe, { ta: [ta - 0.35, ta + 0.25] })); both(s => p.push(wing([[b0[0] + 1.9, b0[0] + 1], 0, z + b0[1]], [[b0[0] + 1.6, b0[0] + 1], s * d.fin * 1.15, z + b0[1] + 0.05], 0.08, d.col)));
  if (d.fan) p.push(post(ta, 0, 0, 0.01, 0.01, DARK)); spin.push({ a: ta, l: d.fan ? 0.1 : 0.32, u: tu, r: d.tr, dir: 'l' });
  if (d.top) { const [a0, a1, u, r] = d.top; p.push(loft(a0, ring(0, z + u, r * 0.55, 8), a0 + (a1 - a0) * 0.35, ring(0, z + u, r, 8), d.col), loft(a0 + (a1 - a0) * 0.35, ring(0, z + u, r, 8), a1, ring(0, z + u, r * 0.7, 8), d.stripe)); if (d.jets) both(s => p.push(tube(d.jets[0] - 1.6, d.jets[0], s * d.jets[1], z + u + 0.1, d.jets[2], '#b9bfc4', { n: 8, end: '#26282c' }))); }
  p.push(post(0, 0, z + rm * 0.8, z + d.mast, 0.13, '#5b6168'), post(0, 0, z + d.mast - 0.12, z + d.mast + 0.14, d.R * 0.05, '#4a4f55'));
  if (d.tanks) both(s => p.push(tube(-2, 1.6, s * rm * 1.05, z - 0.7, 0.42, '#b9bfc4', { n: 8 })));
  if (d.skid) both(s => { const [a0, a1, l] = d.skid; p.push(block(a0, a1, s * l - 0.07, s * l + 0.07, 0, 0.14, DARK)); [a0 * 0.55, a1 * 0.6].forEach(a => p.push(block(a - 0.05, a + 0.05, s * l - 0.05, s * l + 0.05, 0.1, z - rm * 0.6, GREY, { tl: [s * l * 0.4 - 0.05, s * l * 0.4 + 0.05] }))); });
  for (const [a, l] of d.legs || []) { const r = Math.max(0.3, d.gear * 0.38), s = Math.sign(l) || 1; p.push(wheel(a, s, Math.abs(l) || 0.1, r, 0.2, '#a7a9b0'), block(a - 0.06, a + 0.06, l - 0.06, l + 0.06, r, z - rm * 0.5, GREY, { tl: [l * 0.4 - 0.06, l * 0.4 + 0.06] })); }
  spin.push({ a: 0, l: 0, u: z + d.mast, r: d.R, dir: 'u', n: d.n }); return done(p, 0, scale(d.R * 2), d.R - b0[0], spin);
}
export const airModel = k => once(k.model, () => k.heli ? heli(k.model) : plane(k.model));

// ---------- točící se části ----------
function bladeGeometry(n) { const b = new Buf(256); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, c = Math.cos(a), s = Math.sin(a), at = (r, w, h) => [c * r - s * w, h, s * r + c * w]; for (const up of [1, -1]) { const q = [at(0.06, -0.036, 0), at(1, -0.036, 0), at(1, 0.036, 0), at(0.06, 0.036, 0)]; b.poly(q, [0, up, 0], '#3a3e44', 0); } } return b.geometry(); }
const P = new Matrix4(), Q = new Matrix4(), E = Q.elements;
export class Spinners {
  constructor(group, mat) {
    this.group = group; this.mat = mat; this.blades = new Map(); this.disc = this.make(new CircleGeometry(1, 24), new MeshBasicMaterial({ color: '#dfe6ec', transparent: true, opacity: 0.24, depthWrite: false, side: DoubleSide }), 32); this.disc.renderOrder = 6; this.n = 0;
  }
  make(geo, mat, cap) { const m = new InstancedMesh(geo, mat, cap); m.count = 0; m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.instanceMatrix.setUsage(DynamicDrawUsage); this.group.add(m); return m; }
  room(m, n) { if (n < m.instanceMatrix.count) return m; const k = this.make(m.geometry, m.material, m.instanceMatrix.count * 2); k.instanceMatrix.array.set(m.instanceMatrix.array); k.count = m.count; k.renderOrder = m.renderOrder; this.group.remove(m); m.dispose(); return k; }
  begin() { this.n = 0; for (const m of this.blades.values()) m.count = 0; }
  // m, o = matice stroje v poli instancí; speed 0 až 1 = otáčky, ang = úhel rotoru
  add(m, o, spin, speed, ang) {
    P.fromArray(m, o);
    for (let i = 0; i < spin.length; i++) {
      const q = spin[i], r = q.r; E.fill(0); E[15] = 1; E[12] = q.a; E[13] = q.u; E[14] = q.l;
      if (q.dir === 'u') {   // nosný rotor: listy se točí, nad nimi průsvitný kotouč
        let b = this.blades.get(q.n); if (!b) this.blades.set(q.n, b = this.make(bladeGeometry(q.n), this.mat, 8)); b = this.room(b, b.count); this.blades.set(q.n, b); const c = Math.cos(ang) * r, s = Math.sin(ang) * r; E[0] = c; E[2] = s; E[5] = 1; E[8] = -s; E[10] = c; Q.premultiply(P); b.setMatrixAt(b.count++, Q);
        E.fill(0); E[15] = 1; E[12] = q.a; E[13] = q.u; E[14] = q.l;
      }
      if (speed < 0.15) continue; this.disc = this.room(this.disc, this.n);
      if (q.dir === 'u') { E[0] = r; E[6] = r; E[9] = 1; } else if (q.dir === 'a') { E[2] = r; E[5] = r; E[8] = 1; } else { E[0] = r; E[5] = r; E[10] = 1; } Q.premultiply(P); this.disc.setMatrixAt(this.n++, Q);
    }
  }
  end() { this.disc.count = this.n; this.disc.visible = this.n > 0; if (this.n) this.disc.instanceMatrix.needsUpdate = true; for (const b of this.blades.values()) { b.visible = b.count > 0; if (b.count) b.instanceMatrix.needsUpdate = true; } }
}
