// Pískovna ve 3D (pravidla a stupně jámy: src/sandpit.js). Povrch jámy je kus terénu pískovny: kde klesne pod hladinu, je vidět společná vodní plocha, takže jezero nestojí nic navíc.
// Tvar vychází ze vzdálenosti od břehu (záporná = voda) s mírným šumem, na okraji koupených pozemků terén vždy navazuje na okolí. Bagr na vodě je jediný pohyblivý díl.
import { Group, InstancedMesh, Object3D, DynamicDrawUsage } from '../vendor/three.min.js';
import { B, SAND } from '../../src/config.js';
import { state } from '../../src/state.js';
import { seeOf } from '../../src/seethrough.js';
import { boatCell, pitAt, sandEra, stepOf } from '../../src/sandpit.js';
import { M, LEV, WATER_Y, BED, groundY, hash, noise } from './land.js';
import { Buf, BASE, FINE, MID } from './buf.js';
import { LAY } from './tex.js';

const S = 3, W = S * M, K = 5;   // K = na kolik dílů se dělí strana pole
const FULL = [0.34, 0.32, 0.46, 0.64, 0.8, 0.92, 1];   // velikost podle kroku; krok 0 = suchá mělká jáma
const smooth = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
// Jezírko ložiska: střed a půlky stran v metrech od rohu pískovny. Původní pískovna má vzadu dvůr s třídičkou, dokoupený pozemek se vytěží celý.
export function lakeOf(m, c) { const k = FULL[stepOf(c)], first = c === m.cells[0], X = (c.x - m.x) * M, Z = (c.y - m.y) * M; return { x: X + W / 2, z: Z + (first ? 23.6 : W / 2), w: 15.4 * k, l: (first ? 9.9 : 15.4) * k, wet: stepOf(c) > 0 }; }
const shapes = new WeakMap();   // vypočtený tvar pískovny; obnoví se, když se jáma zvětší nebo přibude pozemek
const keyOf = m => m.cells.map(c => c.x + ',' + c.y + ':' + stepOf(c)).join(';');
export const pitSig = m => { let h = m.lv * 7 + sandEra(); m.cells.forEach(c => { h = Math.imul(h, 31) + stepOf(c) + (c.res > 0 ? 10 : 0) + c.x * 7 + c.y | 0; }); return h; };
function shapeOf(m) {
  const k = keyOf(m); let s = shapes.get(m); if (s && s.k === k) return s; const own = new Set(m.cells.map(c => (c.x - m.x) / S + ',' + (c.y - m.y) / S)), lakes = m.cells.map(c => lakeOf(m, c));
  m.cells.forEach((c, i) => m.cells.forEach((e, j) => {   // velká sousední jezera se spojí průplavem (ne přes dvůr s třídičkou)
    if (j <= i || Math.abs(c.x - e.x) + Math.abs(c.y - e.y) !== S || Math.min(stepOf(c), stepOf(e)) < 5) return; const top = c.y < e.y ? c : e, low = top === c ? e : c; if (c.x === e.x && low === m.cells[0]) return;
    const a = lakes[i], b = lakes[j], ax = c.x !== e.x, x = ((c.x + e.x) / 2 - m.x) * M + W / 2, z = ((c.y + e.y) / 2 - m.y) * M + W / 2; lakes.push(ax ? { x, z: (a.z + b.z) / 2, w: 8, l: 6.5, wet: true } : { x, z, w: 6.5, l: 8, wet: true });
  }));
  shapes.set(m, s = { k, own, lakes }); return s;
}
// Vzdálenost od břehu a od kraje pozemků v bodě (X, Z) v metrech od rohu pískovny.
const R = { d: 0, dry: 0, edge: 0 };
function probe(m, X, Z) {
  const s = shapeOf(m), i = Math.floor(X / W), j = Math.floor(Z / W), u = X - i * W, v = Z - j * W; let e = 99; const no = (a, b) => !s.own.has((i + a) + ',' + (j + b));
  if (!no(0, 0)) { if (no(-1, 0)) e = Math.min(e, u); if (no(1, 0)) e = Math.min(e, W - u); if (no(0, -1)) e = Math.min(e, v); if (no(0, 1)) e = Math.min(e, W - v); if (no(-1, -1)) e = Math.min(e, Math.hypot(u, v)); if (no(1, -1)) e = Math.min(e, Math.hypot(W - u, v)); if (no(-1, 1)) e = Math.min(e, Math.hypot(u, W - v)); if (no(1, 1)) e = Math.min(e, Math.hypot(W - u, W - v)); }
  else e = 0;   // roh ležící přesně na hraně sousedního cizího pole
  let d = 99, dry = 99; for (const q of s.lakes) { const r = Math.min(q.w, q.l) * 0.72, a = Math.abs(X - q.x) - q.w + r, b = Math.abs(Z - q.z) - q.l + r, o = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; if (q.wet) d = Math.min(d, o); else dry = Math.min(dry, o); }
  const wob = (noise((X + m.x * M) / 5 + 3, (Z + m.y * M) / 5 + 8) - 0.5) * 3; R.d = Math.max(d + wob, 2.6 - e); R.dry = Math.max(dry + wob, 1 - e); R.edge = e; return R;
}
const height = (m, X, Z) => { probe(m, X, Z); if (R.d < 2.6) return R.d > 0 ? WATER_Y * (1 - R.d / 2.6) : Math.max(BED, WATER_Y + R.d * 0.62); return -0.5 * smooth(-R.dry / 3); };
// Výška povrchu pískovny v metrech (fx, fy v polích); mimo jámu obyčejný terén.
export function pitY(m, fx, fy) { return groundY(fx, fy) + height(m, (fx - m.x) * M, (fy - m.y) * M); }

const n3 = [0, 1, 0], c3 = [0, 0, 0], mix = (c, r, g, b, t) => { c[0] += (r - c[0]) * t; c[1] += (g - c[1]) * t; c[2] += (b - c[2]) * t; };
// Pole pískovny místo obyčejného dvora. grass(x, y, out) = barva trávy v rohu, aby okraj splynul s okolím.
export function sandTile(b, x, y, grass) {
  const m = pitAt(x, y); if (!m) return false; const L = state.hgt[y][x] * LEV, i0 = b.n, X0 = (x - m.x) * M, Z0 = (y - m.y) * M, T = M / K, e = 0.6, g = [0, 0, 0], lo = []; b.sec = BASE;
  for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) {
    const X = X0 + i * T, Z = Z0 + j * T, px = i === K ? X - 1e-4 : X, pz = j === K ? Z - 1e-4 : Z, h = height(m, px, pz), d = R.d, dry = R.dry, edge = R.edge, dx = (height(m, px + (i === K ? 0 : e), pz) - height(m, px - (i ? e : 0), pz)) / (i && i < K ? 2 * e : e), dz = (height(m, px, pz + (j === K ? 0 : e)) - height(m, px, pz - (j ? e : 0))) / (j && j < K ? 2 * e : e), q = Math.hypot(dx, 1, dz); n3[0] = -dx / q; n3[1] = 1 / q; n3[2] = -dz / q;
    const s = 0.94 + noise((X0 + x * M + i * T) / 3, (Z0 + y * M + j * T) / 3) * 0.12; c3[0] = 226 * s; c3[1] = 208 * s; c3[2] = 158 * s;
    if (d < 1) mix(c3, 176, 152, 104, 0.75 * smooth(1 - d)); if (d < -0.5) mix(c3, 126, 164, 150, smooth((-0.5 - d) / 2)); if (d < -2.5) mix(c3, 62, 112, 116, smooth((-2.5 - d) / 4)); if (dry < 0) mix(c3, 205, 178, 122, 0.8 * smooth(-dry / 2));   // mokrý písek, mělčina a hloubka
    const w = Math.max(0, Math.min(1, (1.5 + 2.2 * noise(X / 4 + m.x * 3 + 40, Z / 4 + m.y * 3) - edge) / 1.4)); if (w > 0 && d > 0.5) { grass(x + (i * 2 > K ? 1 : 0), y + (j * 2 > K ? 1 : 0), g); mix(c3, g[0], g[1], g[2], w); }
    b.v(X + m.x * M, L + h, Z + m.y * M, n3[0], n3[1], n3[2], c3[0], c3[1], c3[2], i / K, j / K, LAY.sand); lo.push(h);
  }
  for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const a = i0 + j * (K + 1) + i, p = K + 1; if ((i + j) % 2) { b.tri(a, a + p, a + 1); b.tri(a + 1, a + p, a + p + 1); } else { b.tri(a, a + p + 1, a + 1); b.tri(a, a + p, a + p + 1); } }
  if (L > 0) for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const a = j * (K + 1) + i; if (Math.min(lo[a], lo[a + 1], lo[a + K + 1], lo[a + K + 2]) > WATER_Y) continue; const q = (u, v) => [(x + (i + u) / K) * M, L + WATER_Y, (y + (j + v) / K) * M]; b.poly([q(0, 0), q(1, 0), q(1, 1), q(0, 1)], [0, 1, 0], '#47789f', LAY.plain); }   // pískovna výš než řeka má vlastní hladinu
  return true;
}
// Borovice v rozích pískovny; stojí jen tam, kam jáma nikdy nedosáhne.
export function pitTrees(x, y, add) {
  const m = pitAt(x, y); if (!m) return; const s = shapeOf(m), i = Math.floor((x - m.x) / S), j = Math.floor((y - m.y) / S), a = x - m.x - i * S, b = y - m.y - j * S; if (a === 1 || b === 1) return;
  const u = a ? 1 : -1, v = b ? 1 : -1; if (s.own.has((i + u) + ',' + j) || s.own.has(i + ',' + (j + v)) || (!i && !j && v < 0)) return; const h = hash(x * 3 + 7, y * 5 + 2); add(x + 0.5 + u * 0.36, y + 0.5 + v * 0.36, 0.82 + h * 0.3, h); if (h > 0.4) add(x + 0.5 + u * 0.4, y + 0.5 + v * 0.1, 0.6 + h * 0.2, 1 - h);
}

// ---------- stroje na břehu a pláž ----------
const DARK = '#3a3d40', RUST = '#8a4f36', YEL = '#d9a22c', WOOD = '#8a6a44';
function digger(b, x, y, z, era, s) {   // rypadlo; ruční období má místo něj prkennou dráhu s vozíky
  const bx = (a, c, h0, h1, l, n, col, o) => b.box(x + a * s, x + c * s, y + h0, y + h1, z + l, z + n, col, o);
  if (!era) { bx(-5, 5, 0.02, 0.14, -0.7, 0.7, WOOD, { lay: LAY.wood }); for (const a of [-3.4, 1.6]) { const p = x + a * s; b.box(p - 0.9, p + 0.9, y + 0.5, y + 1.25, z - 0.6, z + 0.6, '#6d5136', { top: '#e2cd97' }); b.sec = MID; for (const q of [-0.5, 0.5]) b.box(p + q - 0.22, p + q + 0.22, y + 0.14, y + 0.56, z - 0.7, z + 0.7, DARK); b.sec = BASE; } return; }
  for (const l of [-1.5, 0.8]) bx(-2, 2, 0, 0.8, l, l + 0.7, DARK); const body = era === 1 ? RUST : YEL; bx(-2.4, 1.5, 0.8, 3.1, -1.5, 1.5, body, { top: era === 1 ? '#4a4e54' : '#b98a22', bottom: true }); bx(0.2, 1.6, 1.4, 2.7, 0.6, 1.55, '#4c6470');
  if (era === 1) b.box(x - 1.7 * s - 0.3, x - 1.7 * s + 0.3, y + 3.1, y + 5.4, z - 0.3, z + 0.3, '#2a2826');
  b.beam(x + 1.2 * s, y + 1.4, z, x + 6.2 * s, y + 6.4, z, 0.5, era === 1 ? '#6b3f2c' : '#b98a22'); b.beam(x + 3.4 * s, y + 4.4, z, x + 7 * s, y + 1.6, z, 0.34, DARK); bx(6.3, 7.8, 0.6, 1.9, -0.8, 0.8, DARK, { bottom: true }); b.sec = FINE; b.beam(x - 1 * s, y + 3.1, z, x + 6.2 * s, y + 6.4, z, 0.07, DARK, true); b.sec = BASE;
}
const pile = (b, x, y, z, r, h) => { const n = 9, P = Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.283) * r, y, z + Math.sin(i / n * 6.283) * r]); for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], a = (i + 0.5) / n * 6.283; b.poly([p, q, [x, y + h, z]], [Math.cos(a) * h, r, Math.sin(a) * h], i % 2 ? '#e3cf9a' : '#d9c48c', LAY.sand); } };
// Vše na břehu jednoho ložiska. c.dug roste → stroj ustupuje s břehem; od kroku SAND.boat pracuje bagr na vodě a na velkém jezeře vznikne pláž s molem.
export function pitObjects(b, x0, y0, x1, y1) {
  for (const m of state.inds.sandpit || []) m.cells.forEach((c, i) => {
    if (c.x < x0 || c.y < y0 || c.x >= x1 || c.y >= y1) return; const q = lakeOf(m, c), n = stepOf(c), era = sandEra(), ox = m.x * M, oz = m.y * M, at = (X, Z) => [ox + X, pitY(m, m.x + X / M, m.y + Z / M), oz + Z]; b.sec = BASE;
    if (n < SAND.boat && c.res > 0) { const p = at(q.x - q.w - (n ? 5.6 : 1.5), q.z + (n ? 0 : 1)); digger(b, p[0], p[1], p[2], era, 1); const e = Math.min(q.x + q.w + 4.4, q.x + 13); for (const [dz, r] of [[-3.4, 2.4], [1.6, 3]]) { const s = at(e, q.z + dz); pile(b, s[0], s[1] - 0.1, s[2], r, r * 0.62); } }
    if (i && n < 5 && c.res > 0) { const s = at(q.x + 11.6, q.z - 11.8); pile(b, s[0], s[1] - 0.1, s[2], 3, 1.9); }
    if (n < 6) return; const lx = q.x + q.w * 0.66, zl = q.z + q.l, y = groundY(m.x + lx / M, m.y + (zl - 1) / M) - 0.2;   // jezero s pláží: molo, u třídičky převlékací kabinky
    b.box(ox + lx - 0.9, ox + lx + 0.9, y, y + 0.18, oz + zl - 5.4, oz + zl + 0.6, '#a98a5e', { lay: LAY.wood, bottom: true }); b.sec = MID; for (const d of [-5, -2.6, -0.4]) for (const s of [-0.75, 0.75]) b.box(ox + lx + s - 0.1, ox + lx + s + 0.1, y - 2.6, y + 0.7, oz + zl + d - 0.1, oz + zl + d + 0.1, '#6d5538'); b.sec = BASE;
    if (!i) for (let k = 0; k < 3; k++) { const a = at(4.2 + k * 2.4, 9.4); b.box(a[0] - 0.8, a[0] + 0.8, a[1] - 0.6, a[1] + 2.2, a[2] - 0.8, a[2] + 0.8, k % 2 ? '#f1ead8' : '#4f86a6', { lay: LAY.wood }); b.box(a[0] - 1, a[0] + 1, a[1] + 2.2, a[1] + 2.4, a[2] - 1, a[2] + 1, '#8c4334', { bottom: true }); }
  });
}

// ---------- plovoucí bagr ----------
const buf = new Buf(2048), dummy = new Object3D();
function boatGeo(era) {   // podél osy X; vpředu (+X) rameno, za sebou plovoucí potrubí
  const b = buf.reset(), hull = era < 2 ? '#5d4a38' : '#a8472f'; b.kind = 0; b.sec = BASE; const X = (a, c, h0, h1, l, n, col, o) => b.box(a, c, h0, h1, l, n, col, o);
  for (const l of [-2.1, 0.9]) X(-4.4, 4.2, -0.45, 0.45, l, l + 1.2, hull); X(-4.4, 3.2, 0.45, 0.62, -2.1, 2.1, '#8d8a80'); X(-3.4, 0.2, 0.62, 3.2, -1.3, 1.3, era < 2 ? '#7a5a3c' : '#e8e4d8', { top: '#55606a' }); X(-3.7, 0.5, 3.2, 3.36, -1.6, 1.6, era < 2 ? '#3c3835' : '#4f86a6', { bottom: true });
  X(-2.6, -0.8, 1.7, 2.6, -1.34, 1.34, '#39424c'); X(0.18, 0.24, 1.7, 2.6, -0.9, 0.9, '#39424c');
  if (era < 2) { X(-2.6, -2, 3.3, 5.6, -0.3, 0.3, '#2a2826'); for (const l of [-1.25, 1.25]) { b.beam(1.4, 0.6, l, 1.8, 5, l, 0.28, '#6b3f2c'); b.beam(3, 0.6, l, 1.8, 5, l, 0.28, '#6b3f2c'); } X(1.6, 2, 4.9, 5.2, -1.4, 1.4, '#6b3f2c', { bottom: true }); b.beam(1.8, 5, 0, 6, -1, 0, 0.5, '#4a4640'); for (let i = 0; i < 6; i++) { const t = (i + 0.4) / 6, x = 1.8 + 4.2 * t, y = 5.35 - 6 * t; X(x - 0.35, x + 0.35, y, y + 0.55, -0.55, 0.55, '#8a4f36', { bottom: true }); } }   // korečky
  else { for (const l of [-1, 1]) b.beam(2.2, 0.6, l, 3.4, 4.2, 0, 0.26, '#d9a22c'); b.beam(1.6, 1.1, 0, 6.6, -0.9, 0, 0.55, '#d9a22c'); X(0.8, 2.2, 0.62, 1.7, -0.7, 0.7, '#4c5a62'); b.sec = MID; b.beam(3.4, 4.2, 0, 6, -0.4, 0, 0.08, DARK, true); b.sec = BASE; }
  b.beam(-4.2, 0.55, 0, -9.4, 0.1, 0.5, 0.42, '#3f474d'); b.beam(-9.4, 0.1, 0.5, -13, 0.1, 0, 0.42, '#3f474d'); for (const [a, l] of [[-6.4, 0.3], [-9.4, 0.5], [-12.6, 0]]) X(a - 0.5, a + 0.5, -0.25, 0.35, l - 0.7, l + 0.7, '#d9742c');
  return b.geometry();
}
export class SandBoats {
  constructor(scene, mat) { this.group = new Group(); scene.add(this.group); this.mat = mat; this.mesh = null; this.era = -1; this.list = []; this.old = new Map(); }
  // Po každém průchodu krajinou: kde právě loďka plave. Rychlost se rozjíždí a zastavuje pomalu.
  scan() {
    const era = sandEra(), keep = this.old; this.list = []; this.old = new Map();
    for (const m of state.inds.sandpit || []) { const i = boatCell(m); if (i < 0) continue; const q = lakeOf(m, m.cells[i]), k = m.x + ',' + m.y, o = keep.get(k) || { t: hash(m.x, m.y) * 200, v: 0 }; Object.assign(o, { m, x: m.x * M + q.x, z: m.y * M + q.z, y: state.hgt[m.y][m.x] * LEV + WATER_Y, a: Math.max(0, q.w - 9.5), b: Math.max(0, q.l - 6.6) }); this.old.set(k, o); this.list.push(o); }
    if (era === this.era && this.mesh && this.list.length <= this.mesh.instanceMatrix.count) return; if (!this.list.length) { if (this.mesh) this.mesh.count = 0; return; }
    if (this.mesh) { this.group.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.dispose(); } this.era = era; const w = this.mesh = new InstancedMesh(boatGeo(era), this.mat, this.list.length + 4); w.frustumCulled = false; w.matrixAutoUpdate = false; w.instanceMatrix.setUsage(DynamicDrawUsage); w.count = 0; this.group.add(w);
  }
  frame(dt, go, cam, far, shadow) {
    const w = this.mesh; if (!w) return; let n = 0, near = false; const hide = seeOf('industry') > 1, end = Math.min(far * 0.55, 650);   // dál by loďka měla pár bodů, ušetří se volání
    for (const o of this.list) {
      const on = go && o.m.work > 0 ? 1 : 0; o.v += Math.max(-dt * 0.5, Math.min(dt * 0.5, on - o.v)); if (!go) o.v = 0; o.t += dt * o.v; const d = Math.hypot(o.x - cam.position.x, o.z - cam.position.z); if (hide || d > end) continue; if (d < shadow) near = true;
      const t = o.t; o.px = o.x + 1.5 + Math.sin(t * 0.075) * o.a; o.pz = o.z + Math.sin(t * 0.043 + 1) * o.b; dummy.position.set(o.px, o.y + Math.sin(t * 1.1) * 0.05, o.pz); dummy.rotation.set(0, Math.sin(t * 0.06 + 2) * 0.22 + 0.12, 0); dummy.updateMatrix(); w.setMatrixAt(n++, dummy.matrix);
    }
    w.count = n; w.visible = n > 0; w.castShadow = near; if (n) w.instanceMatrix.needsUpdate = true;
  }
}
export const isPit = (x, y) => state.bld[y][x] === B.SANDPIT;
