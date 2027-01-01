// Přehradní hráz ve 3D: betonová tížná zeď, přelivy se stavidly a padající vodou, vývar, strojovna u paty (jen vzhled) a cesta na koruně. Kde stojí a jak je vysoká, říká src/hraze.js.
// q = { x, z: střed koruny na návodní straně (m), dx, dz: směr toku, half: polovina délky, river: šířka řeky (m), lo, hi: dolní a horní hladina (m) }. Místní osy: a = po proudu, s = napříč, h = výška.
import { InstancedMesh, Object3D, PlaneGeometry, MeshLambertMaterial, DoubleSide, DynamicDrawUsage } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { damStage, damPart, BUILD, piersOf, PIER } from '../../src/hraze.js';
import { M, LEV, WATER_Y, groundY, hash } from './land.js';
import { BASE, FINE } from './buf.js';
import { LAY } from './tex.js';

const T = 11.4, FREE = LEV - WATER_Y;   // šířka koruny (m), po které vede silnice ze hry, a o kolik je nad horní hladinou: jako okolní země, o úroveň výš
const C = '#b4b1a7', DARK = '#8f8c83', LIGHT = '#cbc8bd', RAIL = '#3a3f46', W = '#eef5f7', W2 = '#cfe2ea', STEEL = '#4f6470';
// Přelivná část: počet polí podle šířky řeky a podélný řez od hřebene po odrazný práh.
function shape(q) {
  const foot = q.lo - 3, H = q.hi - q.lo, top = q.hi + FREE, out = h => T + (top - 3 - h) * 0.72, bays = Math.max(1, Math.min(4, Math.floor((q.river - 8) / 10.2))), bw = 8.4, pier = 1.8, sw = bays * bw + (bays + 1) * pier, roomy = q.river > sw + 24, s0 = roomy ? -sw / 2 - 11 : -sw / 2, sill = H > 6 ? q.hi - 3.4 : q.hi - 2.2, knee = Math.min(4, (sill - q.lo) * 0.45), e = Math.max(T + 1, out(q.lo + knee));
  const prof = [[0, foot], [0, sill - 1], [1, sill - 0.2], [2.4, sill], [4.4, sill - 0.12 * (sill - q.lo)], [6.4, sill - Math.min(2.4, 0.35 * (sill - q.lo))], [e - 1, q.lo + knee], [e + 2.6, q.lo + 0.9 * Math.min(1, knee / 2)], [e + 6, q.lo + 0.3], [e + 8.4, q.lo + 1.1], [e + 9, q.lo + 1], [e + 9, foot]];
  return { bays, bw, pier, sw, s0, s1: s0 + sw, sill, knee, prof, end: e + 9, roomy, open: bays < 3 ? [bays - 1] : [1, 2].slice(0, bays - 1) };
}
export function dam(b, q) {
  const { dx, dz, half } = q, H = q.hi - q.lo, top = q.hi + FREE, foot = q.lo - 3, P = (a, s, h) => [q.x + dx * a - dz * s, h, q.z + dz * a + dx * s], N = (a, s, h) => [dx * a - dz * s, h, dz * a + dx * s];
  const face = (l, n, c, lay = LAY.concrete) => b.poly(l.map(p => P(...p)), N(...n), c, lay), B = (a0, a1, s0, s1, h0, h1, c, o) => { const p = P(a0, s0, 0), r = P(a1, s1, 0); b.box(Math.min(p[0], r[0]), Math.max(p[0], r[0]), h0, h1, Math.min(p[2], r[2]), Math.max(p[2], r[2]), c, o); };
  const conc = { lay: LAY.concrete }, out = h => T + (top - 3 - h) * 0.72, { bays, bw, pier, sw, s0, s1, sill, knee, prof, end, open: gates } = shape(q);   // out = jak daleko po proudu je vzdušní líc ve výšce h
  b.sec = BASE;
  // Těleso po blocích (dilatační spáry, každý blok o trochu jiný odstín)
  const block = (a, c, i) => {
    const col = [C, '#b0ada3', '#b8b5ab'][i % 3]; face([[0, a, foot], [0, c, foot], [0, c, top], [0, a, top]], [-1, 0, 0], col); face([[0, a, top], [0, c, top], [T, c, top], [T, a, top]], [0, 0, 1], '#7d7d7a', LAY.plain);
    face([[T, a, top], [T, c, top], [T, c, top - 3], [T, a, top - 3]], [1, 0, 0], col); face([[T, a, top - 3], [T, c, top - 3], [out(foot), c, foot], [out(foot), a, foot]], [1, 0, 0.72], col);
    face([[out(q.lo + 5), a, q.lo + 5.02], [out(q.lo + 5), c, q.lo + 5.02], [out(foot) + 0.04, c, foot], [out(foot) + 0.04, a, foot]].map(p => [p[0] + 0.05, p[1], p[2]]), [1, 0, 0.72], '#9b978c');   // vlhký pás u vody
    b.sec = FINE; face([[T + 0.03, c - 0.12, top - 3], [T + 0.03, c + 0.12, top - 3], [out(foot) + 0.08, c + 0.12, foot], [out(foot) + 0.08, c - 0.12, foot]], [1, 0, 0.72], '#77746c'); b.sec = BASE;
  };
  let i = 0; for (const [a, c] of [[-half, s0], [s1, half]]) { const n = Math.max(1, Math.round((c - a) / 13)); for (let k = 0; k < n; k++) block(a + (c - a) * k / n, a + (c - a) * (k + 1) / n, i++); }
  for (const s of [-half, half]) face([[0, s, foot], [0, s, top], [T, s, top], [T, s, top - 3], [out(foot), s, foot]], [0, Math.sign(s), 0], C);
  // Přelivná část: oblý hřeben, skluz a odrazný práh dole
  for (let k = 1; k < prof.length; k++) { const p = prof[k - 1], r = prof[k]; face([[p[0], s0, p[1]], [p[0], s1, p[1]], [r[0], s1, r[1]], [r[0], s0, r[1]]], [p[1] - r[1], 0, r[0] - p[0]], DARK); }
  for (let k = 0; k <= bays; k++) {   // pilíře a boční zdi skluzu
    const a = s0 + k * (bw + pier), side = !k || k === bays; B(-1.6, T + 1, a, a + pier, sill - 3, top, LIGHT, conc);
    const l = side ? prof.slice(3, 11) : prof.slice(3, 6), e = side ? 2.6 : 1.2; for (let j = 1; j < l.length; j++) { const p = l[j - 1], r = l[j], w = side ? pier : pier * 0.7, u = a + (pier - w) / 2; face([[p[0], u, p[1] + e], [p[0], u + w, p[1] + e], [r[0], u + w, r[1] + e], [r[0], u, r[1] + e]], [p[1] - r[1], 0, r[0] - p[0]], LIGHT); for (const [s, n] of [[u, -1], [u + w, 1]]) face([[p[0], s, p[1] - 4], [p[0], s, p[1] + e], [r[0], s, r[1] + e], [r[0], s, r[1] - 4]], [0, n, 0], C); }
    if (side) B(end - 0.6, end, a, a + pier, foot, q.lo + 0.9 + knee * 0.7, LIGHT, conc);
  }
  for (let k = 0; k < bays; k++) {   // stavidla: dvě zavřená, dvě vytažená s vodou
    const a = s0 + pier + k * (bw + pier), open = gates.includes(k), tall = Math.min(4, top - sill - 0.4), g = open ? sill + 2.2 : sill - 0.3; B(-0.9, -0.5, a, a + bw, g, g + tall, STEEL); b.sec = FINE; for (const h of [0.15, 0.5, 0.85]) B(-1.2, -0.9, a, a + bw, g + h * tall - 0.12, g + h * tall + 0.12, '#3c4d57'); b.sec = BASE;
    if (!open) continue;
    for (let j = 4; j < 9; j++) { const p = prof[j - 1], r = prof[j], n = 9; for (let m = 0; m < n; m++) { const u = a + bw * m / n, w = a + bw * (m + 1) / n, y = 0.35 + (m * 7 % 5) * 0.09; face([[p[0], u, p[1] + y], [p[0], w, p[1] + y], [r[0], w, r[1] + y], [r[0], u, r[1] + y]], [p[1] - r[1], 0, r[0] - p[0]], (m * 5 + j) % 3 ? W : W2, LAY.plain); } }
  }
  for (const g of gates) for (let k = 0; k < 13; k++) { const s = s0 + pier + g * (bw + pier) + ((k * 37) % 100) / 100 * bw, a = end + 0.6 + ((k * 53) % 100) / 100 * 9, w = 0.8 + (k * 17 % 10) / 8 * (1 - (a - end) / 14), h = q.lo + 0.05 + 0.008 * k; face(Array.from({ length: 12 }, (_, t) => [a + Math.cos(t * 0.5236) * w * (1.8 + (t * k % 3) * 0.2), s + Math.sin(t * 0.5236) * w, h]), [0, 0, 1], k % 3 ? W : W2, LAY.plain); }   // pěna pod přelivem
  // Koruna: silnice, mostovka přes přelivy, zábradlí, lampy a dvě věže se zdviží stavidel
  B(0, T, s0, s1, top - 0.9, top, LIGHT, { ...conc, top: '#7d7d7a', topLay: LAY.plain }); for (const a of [0, T]) B(a - 0.35, a + 0.35, -half, half, top, top + 0.35, LIGHT, conc);
  b.sec = FINE; for (const a of [0, T]) { for (let s = -half; s <= half; s += 3) B(a - 0.05, a + 0.05, s - 0.05, s + 0.05, top + 0.35, top + 1.3, RAIL); for (const h of [0.8, 1.25]) B(a - 0.04, a + 0.04, -half, half, top + h, top + h + 0.08, RAIL); } 
  for (let s = -half + 8; s < half; s += 18) { B(T - 0.1, T + 0.1, s - 0.1, s + 0.1, top, top + 6, RAIL); B(T - 1.8, T + 0.1, s - 0.12, s + 0.12, top + 5.9, top + 6.1, RAIL); } b.sec = BASE;
  for (const s of [s0 + pier / 2, s1 - pier / 2]) { B(-4.6, -0.4, s - 2.4, s + 2.4, foot, top + 5, LIGHT, { ...conc, top: '#6d6a63' }); B(-5, 0, s - 2.8, s + 2.8, top + 5, top + 5.5, DARK, conc); b.sec = FINE; for (const e of [-1.1, 1.1]) B(-0.4, -0.33, s + e - 0.6, s + e + 0.6, top + 1.4, top + 3.6, '#2f4452'); b.sec = BASE; }
  // Strojovna elektrárny u paty hráze s výtoky z turbín
  if (H < 6) return; const p0 = s1 + 2.5, p1 = p0 + 26, a0 = out(q.lo + 3) - 3, a1 = a0 + 11, h1 = q.lo + Math.min(10, H * 0.85); B(a0 - 6, a1 + 2, p0 - 1, p1 + 1, foot, q.lo + 1.6, DARK, conc); B(a0, a1, p0, p1, q.lo + 1.6, h1, '#c9c2b0', { lay: LAY.plain, top: '#6a6d6e' }); B(a0 - 0.4, a1 + 0.5, p0 - 0.4, p1 + 0.4, h1, h1 + 0.7, '#8d887b');
  for (let k = 0; k < 6; k++) { const s = p0 + 2 + k * 3.95; B(a1, a1 + 0.12, s, s + 2.3, q.lo + 3.4, h1 - 1.2, '#36505f'); b.sec = FINE; for (let h = 5; h < h1 - q.lo - 1.4; h += 1.6) B(a1 + 0.12, a1 + 0.2, s, s + 2.3, q.lo + h - 0.06, q.lo + h + 0.06, '#d8d4c6'); b.sec = BASE; }
  for (let k = 0; k < 3; k++) { const s = p0 + 3 + k * 8; B(a1 + 1.9, a1 + 2.1, s, s + 4.6, foot, q.lo + 0.7, '#23282b'); face([[a1 + 2.2, s, q.lo + 0.06], [a1 + 2.2, s + 4.6, q.lo + 0.06], [a1 + 9, s + 5.4, q.lo + 0.06], [a1 + 9, s - 0.8, q.lo + 0.06]], [0, 0, 1], W2, LAY.plain); }
}

// ---------- hráze na mapě ----------
// Rozměry v metrech ze záznamu state.walls.
const cache = new WeakMap();
export function damSpec(w) {
  let q = cache.get(w); if (q) return q; const X = w.ax === 'x', a = (X ? w.x : w.y) + (w.d > 0 ? 0 : 1), s = (X ? w.y : w.x) + w.n / 2;
  q = { x: (X ? a : s) * M, z: (X ? s : a) * M, dx: X ? w.d : 0, dz: X ? 0 : w.d, half: w.n * M / 2, river: (w.w1 - w.w0 + 1) * M, lo: w.lo * LEV + WATER_Y, hi: w.hi * LEV + WATER_Y }; cache.set(w, q); return q;
}
// Zeď, která patří do bloku krajiny (podle svého středu).
// Podoba hráze podle roku: peřeje, rostoucí zeď, hotová přehrada.
export function damAt(b, w) { const q = damSpec(w), s = damStage(w); if (s > BUILD) { dam(b, q); for (const m of piersOf(w)) pier(b, m, (m.up ? w.hi : w.lo) * LEV); return; } rapids(b, w.deep ? { ...q, hi: q.lo } : q, w, s > 0); if (s) works(b, q, w); }
// Dřevěné molo pro loďky: prkna na pilotách, uvazovací sloupky, žebřík a cedule.
function pier(b, m, y) {
  const L = PIER.len * M, H = PIER.half * M, X = (m.x + 0.5 - m.dx * 0.5) * M, Z = (m.y + 0.5 - m.dy * 0.5) * M, P = (u, v) => [X + m.dx * u + m.dy * v, Z + m.dy * u - m.dx * v], B = (u0, u1, v0, v1, h0, h1, c) => { const p = P(u0, v0), r = P(u1, v1); b.box(Math.min(p[0], r[0]), Math.max(p[0], r[0]), y + h0, y + h1, Math.min(p[1], r[1]), Math.max(p[1], r[1]), c, { lay: LAY.wood }); };
  b.sec = BASE; B(-0.8, L, -H, H, -0.16, 0.04, '#9a7650'); b.sec = FINE; for (let u = -0.7, i = 0; u < L - 0.3; u += 0.42, i++) B(u, u + 0.36, -H - 0.06, H + 0.06, 0.04, 0.09, ['#b08a60', '#a57f56', '#ba946a'][i % 3]);
  for (const u of [0.9, L * 0.55, L - 0.25]) for (const v of [-H, H]) B(u - 0.11, u + 0.11, v - 0.11, v + 0.11, -2.6, u > L * 0.8 ? 0.85 : 0.1, '#6b4c33');
  for (const h of [-0.35, -0.65, -0.95]) B(L + 0.02, L + 0.1, -0.35, 0.35, h - 0.04, h + 0.04, '#5b6168'); for (const v of [-0.38, 0.38]) B(L, L + 0.1, v - 0.04, v + 0.04, -1.3, 0.7, '#5b6168');
  B(-0.5, -0.38, H + 0.15, H + 0.27, 0, 2, '#6b4c33'); B(-0.56, -0.5, H - 0.35, H + 0.75, 1.35, 1.95, '#2f5d8a'); b.sec = BASE;
}
const ROCK = ['#8c867a', '#7d776c', '#9a9486', '#6f6a61'], RUN = 23;
const axes = q => ({ P: (a, s, h) => [q.x + q.dx * a - q.dz * s, h, q.z + q.dz * a + q.dx * s], N: (a, s, h) => [q.dx * a - q.dz * s, h, q.dz * a + q.dx * s] });
function stone(b, P, a, s, h, r, t, c) {   // balvan: nepravidelný pětiboký komolý jehlan
  const ring = (k, y) => Array.from({ length: 5 }, (_, i) => P(a + Math.cos(i * 1.2566 + t) * r * k * (0.8 + (i * t * 7 % 1) * 0.4), s + Math.sin(i * 1.2566 + t) * r * k, y)), lo = ring(1, h - r * 0.7), hi = ring(0.55, h + r * 0.6), m = P(a, s, 0); b.poly(hi, [0, 1, 0], c);
  for (let i = 0; i < 5; i++) { const j = (i + 1) % 5, x = (lo[i][0] + lo[j][0]) / 2 - m[0], z = (lo[i][2] + lo[j][2]) / 2 - m[2]; b.poly([lo[i], lo[j], hi[j], hi[i]], [x, r * 0.5, z], c); }
}
// Peřeje: řeka padá po kamenných stupních z horní hladiny na dolní, po stranách skalnatý sráz.
function rapids(b, q, w, dug) {
  const { P, N } = axes(q), H = q.hi - q.lo, n = Math.max(3, Math.round(H / 1.6)), r = q.river / 2, seed = w.x * 13 + w.y * 7; b.sec = BASE;
  // Pruhy napříč řekou, každý má stupně jinde a jinak vysoké, takže hrana peřejí není rovná.
  const lanes = Math.max(4, Math.round(q.river / 3.2)), lw = q.river / lanes; for (let l = 0; l < lanes; l++) {
    const s0 = -r + l * lw, s1 = s0 + lw, cut = [0]; for (let i = 1; i < n; i++) cut.push((i + (hash(seed + l * 5, i) - 0.5) * 0.85) / n); cut.push(1); let h = q.hi - 0.04;
    for (let i = 0; i < n; i++) { const a0 = RUN * cut[i], a1 = RUN * cut[i + 1], g = i === n - 1 ? q.lo + 0.03 : q.hi - H * (i + 0.7 + hash(l, seed + i) * 0.6) / n, e = Math.max(a0 + 0.3, a1 - (1.1 + hash(l * 3, i) * 1.5)), k = hash(seed + l, i * 7), deep = k < 0.4 ? '#5b8aa3' : k < 0.75 ? '#6795ab' : '#84adbf', white = k < 0.35 ? '#dfebef' : k < 0.7 ? W2 : '#b4cfda';
      b.poly([P(a0, s0, h), P(a0, s1, h), P(e, s1, h - 0.15), P(e, s0, h - 0.15)], [0, 1, 0], deep); b.poly([P(e, s0, h - 0.15), P(e, s1, h - 0.15), P(a1, s1, g), P(a1, s0, g)], N(h - g, 0, a1 - e), white);
      for (const [s, d] of [[s0, -1], [s1, 1]]) b.poly([P(a0, s, h), P(e, s, h - 0.15), P(a1, s, g), P(a1, s, g - 3), P(a0, s, h - 3)], N(0, d, 0), ROCK[1]); h = g; }
  }
  for (const s of [-r, r]) b.poly([P(0, s, q.hi), P(RUN, s, q.lo), P(RUN, s, q.lo - 3), P(0, s, q.lo - 3)], N(0, Math.sign(s), 0), ROCK[1]);
  for (let k = 0, m = Math.round(q.river * RUN / 20); k < m; k++) { const a = hash(seed + k * 3, 1) * RUN, s = (hash(seed + k * 7, 2) * 2 - 1) * r; stone(b, P, a, s, q.hi - H * a / RUN + 0.2, 0.6 + hash(k, seed) ** 2 * 2.4, k * 1.7 + 0.3, ROCK[k % 4]); }
  const E = dug ? 0.5 : 1, G = (a, s) => { const p = P(a, s, 0); return groundY(p[0] / M, p[2] / M); };   // skála na srázu vedle řeky
  for (let s = -q.half; s < q.half; s += 4) { if (Math.abs(s + 2) < r) continue; const u = [s, s + 4].map(v => G(-0.6, v)), d = [s, s + 4].map(v => G(12.6, v)); if (Math.max(u[0] - d[0], u[1] - d[1]) < 3) continue; const o = dug ? -1.6 : 0.8 + hash(seed, s) * 1.6, c = dug ? ['#8a6f4e', '#947856', '#7f6547', '#8f7451'][Math.floor(hash(s, seed) * 4)] : ROCK[Math.floor(hash(s, seed) * 4)], mid = i => (u[i] + d[i]) / 2; b.poly([P(-0.6, s, u[0] + 0.1), P(-0.6, s + 4, u[1] + 0.1), P(7 + o, s + 4, mid(1) + E), P(7 + o, s, mid(0) + E)], N(1, 0, 1), c); b.poly([P(7 + o, s, mid(0) + E), P(7 + o, s + 4, mid(1) + E), P(12.8, s + 4, d[1] - 0.2), P(12.8, s, d[0] - 0.2)], N(1.6, 0, 0.8), c); }
}
// Staveniště: zeď po blocích roste od krajů, voda zatím odtéká prostředkem; bednění, jeřáby a cesta pro materiál.
function works(b, q, w) {
  const rise = 0.4 + 0.6 * Math.round(damPart(w) * 12) / 12;
  const { P } = axes(q), foot = q.lo - 3, top = q.hi + FREE, r = q.river / 2, SH = 2.5, box = (a0, a1, s0, s1, h0, h1, c, o) => { const p = P(a0, s0, 0), e = P(a1, s1, 0); b.box(Math.min(p[0], e[0]), Math.max(p[0], e[0]), h0, h1, Math.min(p[2], e[2]), Math.max(p[2], e[2]), c, o); };
  const n = Math.max(4, Math.round(q.half * 2 / 9)), W0 = q.half * 2 / n; b.sec = BASE;
  for (let i = 0; i < n; i++) {
    const a = -q.half + i * W0, mid = Math.abs(a + W0 / 2) < Math.max(5, r * 0.4), h = mid ? foot : Math.min(top, foot + (top - foot) * (rise + hash(i, w.x) * 0.14 - 0.05)); if (h <= foot + 0.5) continue;
    for (let y = foot, k = 0; y < h; y += 3, k++) { const y1 = Math.min(h, y + 3), B1 = T + Math.max(0, top - 3 - y1) * 0.72; box(0, B1 + SH, a + 0.05, a + W0 - 0.05, y, y1, k % 2 ? C : LIGHT, { lay: LAY.concrete }); }
    const B1 = T + Math.max(0, top - 3 - h) * 0.72; if (h < top - 0.1) { b.sec = FINE; for (const e of [0, B1 + SH]) box(e - 0.12, e + 0.12, a + 0.2, a + W0 - 0.2, h - 0.6, h + 1.5, '#b98d58', { lay: LAY.wood }); for (let u = 1; u < W0; u += 1.3) for (const e of [1, B1 - 1]) box(e - 0.05, e + 0.05, a + u, a + u + 0.1, h, h + 0.9, '#6b4a34'); b.sec = BASE; }
  }
  for (const s of [-q.half * 0.55, q.half * 0.5]) { const y = top + 13, p = (a, v, h) => P(a, s + v, h), beam = (u, v, t, c) => b.beam(...u, ...v, t, c); beam(p(-3, 0, foot), p(-3, 0, y), 1.1, '#c98a2b'); beam(p(-9, 0, y - 1.5), p(19, 0, y - 1.5), 0.8, '#c98a2b'); box(-9.5, -7, s - 1, s + 1, y - 3.6, y - 1.6, DARK); b.sec = FINE; beam(p(-3, 0, y + 3), p(17, 0, y - 1.2), 0.15, RAIL); beam(p(-3, 0, y + 3), p(-8, 0, y - 1.2), 0.15, RAIL); beam(p(-3, 0, y), p(-3, 0, y + 3), 0.4, '#c98a2b'); beam(p(11, 0, y - 1.5), p(11, 0, top + 4), 0.1, RAIL); box(10, 12, s - 0.8, s + 0.8, top + 2.4, top + 4, LIGHT); b.sec = BASE; }
}
export const damsIn = (x0, y0, x1, y1) => (state.walls || []).filter(w => { const X = w.ax === 'x', x = X ? w.x : w.x + (w.n >> 1), y = X ? w.y + (w.n >> 1) : w.y; return x >= x0 && x < x1 && y >= y0 && y < y1; });

// Tekoucí voda: světlé pruhy sjíždějí po skluzu a mizí v pěně. Jen u hrází blízko kamery.
const PER = 26, NEAR = 700, dummy = new Object3D();
export class Falls {
  constructor(scene) { this.t = 0; const m = this.mesh = new InstancedMesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, side: DoubleSide, depthWrite: false }), PER * 8); m.count = 0; m.frustumCulled = false; m.renderOrder = 6; m.instanceMatrix.setUsage(DynamicDrawUsage); scene.add(m); }
  frame(dt, cam) {
    const l = state.walls, m = this.mesh; m.visible = false; if (!l) return; if (!state.paused) this.t += Math.min(0.1, dt); let n = 0;
    for (const w of l) {
      const q = damSpec(w); if (Math.hypot(cam.x - q.x, cam.z - q.z) > NEAR) continue; if (damStage(w) <= BUILD) continue; const f = shape(q), P = f.prof;
      for (const g of f.open) for (let i = 0; i < PER && n < PER * 8; i++) {
        const u = (this.t * 0.55 + i * 0.6180339) % 1, z = 3 + u * u * 0.3 * 5 + u * 0.7 * 5, k = Math.min(7, Math.floor(z)), r = z - k, a = P[k][0] + (P[k + 1][0] - P[k][0]) * r, h = P[k][1] + (P[k + 1][1] - P[k][1]) * r + 0.95, s = f.s0 + f.pier + g * (f.bw + f.pier) + 0.5 + (i * 0.7548776 % 1) * (f.bw - 1);
        dummy.position.set(q.x + q.dx * a - q.dz * s, h, q.z + q.dz * a + q.dx * s); dummy.rotation.set(0, Math.atan2(-q.dz, q.dx), Math.atan2(P[k + 1][1] - P[k][1], P[k + 1][0] - P[k][0]), 'YXZ'); dummy.scale.set(1.6 + (i % 4) * 0.5, 1, 0.22 + (i % 3) * 0.1); dummy.updateMatrix(); m.setMatrixAt(n++, dummy.matrix);
      }
    }
    m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true;
  }
}
