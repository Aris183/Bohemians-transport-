// Hlavní postava hry, jediný model pro chůzi (walk3d.js), parašutistu (skydive.js) i náhled v sídle (heroview.js). Vousy, vlasy, čepici, brýle a oblečení si hráč vybírá (src/hero.js).
// Metry, vpředu = +X. Končetiny mají počátek v kloubu (kyčel, koleno, rameno, loket), ať se dají otáčet.
import { Mesh, Group } from '../vendor/three.min.js';
import { hero, heroRev } from '../../src/hero.js';
import { Buf, rgb } from './buf.js';
import { state } from '../../src/state.js';
import { yearOf } from '../../src/eras.js';
import { clothesNow } from '../../src/seasons.js';

const SHIRT = '#f3f0e6', BELT = '#4a3020', SOLE = '#1d1a18', STEEL = '#c9ccd0', GOLD = '#d9b23c', TAU = Math.PI * 2;
let SKIN, BLUSH, HAIR, COAT, COAT2, JEANS, JEANS2, SHOE, L, SN = 1, OLD = false;   // barvy podle vybraného vzhledu L; SN = oblečení 0 léto, 1 jaro a podzim, 2 zima; OLD = před rokem 1950 (sako na knoflíky, bez zipu)
// Co má na sobě dnes: v zimě kabát, rukavice, šálu a kulich, v létě krátký rukáv. Co si hráč vybral (čepice, šála, svetr, uniforma), zůstává.
function outfit() { const o = { ...hero() }; if (SN === 2) { if (o.scarf === 'none') o.scarf = 'red'; if (o.hat === 'none') { o.hat = OLD ? 'brim' : 'knit'; o.hatC = OLD ? '#4a3a2c' : '#b3202a'; } } o.tee = SN === 0 && o.coat === 'jacket'; return o; }
const mix = (a, b, k) => rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * k));
function colors() { L = outfit(); SKIN = L.skin; BLUSH = mix(SKIN, '#b8583c', 0.24); HAIR = L.hairC; COAT = L.coatC; COAT2 = mix(COAT, '#000000', 0.25); JEANS = L.legC; JEANS2 = mix(JEANS, '#ffffff', 0.16); SHOE = L.shoeC; }
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(q => q / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => a.map((q, i) => q - b[i]);
// Hladká plocha ze sítě bodů: P[řada][sloupec] = [bod, normála]; hrany se stínují plynule.
function skin(b, P, col) {
  const c = rgb(col), id = P.map(r => r.map(([p, n]) => { n = unit(n); return b.v(...p, ...n, ...c, 0, 0, 0); }));
  for (let i = 1; i < P.length; i++) for (let j = 1; j < P[0].length; j++) for (const t of [[[i - 1, j - 1], [i, j - 1], [i, j]], [[i - 1, j - 1], [i, j], [i - 1, j]]]) {
    const q = t.map(([a, e]) => P[a][e]), g = cross(minus(q[1][0], q[0][0]), minus(q[2][0], q[0][0])), s = q.reduce((m, e) => m + g[0] * e[1][0] + g[1] * e[1][1] + g[2] * e[1][2], 0), k = t.map(([a, e]) => id[a][e]); if (s < 0) b.tri(k[0], k[2], k[1]); else b.tri(k[0], k[1], k[2]);
  }
}
// Elipsoid se středem (x, y, z) a poloosami; o = výřez: a0–a1 dokola (0 = vpředu), h0–h1 od spodku (−90°) po vrch (90°), thin = k okrajům výřezu se ztenčí. Výšky výřezu smí záviset na úhlu (funkce).
function blob(b, x, y, z, rx, ry, rz, col, o = {}) {
  const n = o.n || 14, m = o.m || 9, a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, H0 = o.h0 ?? -Math.PI / 2, H1 = o.h1 ?? Math.PI / 2, val = (f, a) => typeof f === 'function' ? f(Math.abs(Math.atan2(Math.sin(a), Math.cos(a)))) : f, P = [];
  for (let i = 0; i <= m; i++) { const r = []; for (let j = 0; j <= n; j++) { const u = j / n, w = i / m, a = a0 + (a1 - a0) * u, h0 = val(H0, a), h = h0 + (val(H1, a) - h0) * w, k = o.thin ? 1 - o.thin * (1 - Math.min(1, 5 * Math.min(u, 1 - u, w, 1 - w))) : 1, d = [Math.cos(h) * Math.cos(a), Math.sin(h), Math.cos(h) * Math.sin(a)]; r.push([[x + d[0] * rx * k, y + d[1] * ry * k, z + d[2] * rz * k], [d[0] / rx, d[1] / ry, d[2] / rz]]); } P.push(r); } skin(b, P, col);
}
// Oblá trubka body [x, y, z, poloměr v ose X, poloměr napříč]; konce uzavřené.
function tube(b, pts, col, n = 14) {
  let A = [1, 0, 0]; const P = pts.map((p, i) => {   // A = směr prvního poloměru: přenáší se od bodu k bodu, ať se trubka nepřekroutí
    const q = pts[Math.max(0, i - 1)], s = pts[Math.min(pts.length - 1, i + 1)], t = unit([s[0] - q[0], s[1] - q[1], s[2] - q[2]]), L = Math.hypot(s[0] - q[0], s[1] - q[1], s[2] - q[2]), flat = v => { const d = v[0] * t[0] + v[1] * t[1] + v[2] * t[2]; return v.map((q, f) => q - d * t[f]); }, a0 = flat(A); A = unit(Math.hypot(...a0) > 0.05 ? a0 : flat([0, 1, 0])); const X = A, B = cross(t, X), ra = p[3], rb = p[4] ?? p[3], ka = -(s[3] - q[3]) / L, r = [];
    for (let j = 0; j <= n; j++) { const a = j / n * TAU, c = Math.cos(a), e = Math.sin(a); r.push([[0, 1, 2].map(f => p[f] + X[f] * c * ra + B[f] * e * rb), unit([0, 1, 2].map(f => X[f] * c * rb + B[f] * e * ra)).map((v, f) => v + t[f] * ka)]); } r.t = t; r.p = p; return r; });
  skin(b, P, col); for (const [r, s] of [[P[0], -1], [P[P.length - 1], 1]]) b.poly(r.slice(0, n).map(q => q[0]), r.t.map(v => v * s), col);
}
const ring = (b, x, y, z, r, w, col) => { let p = null; for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, q = [x, y + Math.sin(a) * r, z + Math.cos(a) * r]; if (p) b.beam(...p, ...q, w, col); p = q; } };   // obroučka brýlí
// Kreslí se pohodlně velké a pak zmenší na lidské míry: body přidané od i0 se stáhnou k ose (kx do hloubky, kz do šířky), hlava i na výšku kolem HY a sedne na krk.
function fit(b, i0, kx, kz, ky, y0 = 0, y1 = 0) { for (let i = i0 * 3; i < b.n * 3; i += 3) { b.pos[i] *= kx; b.pos[i + 2] *= kz; if (ky) b.pos[i + 1] = y1 + (b.pos[i + 1] - y0) * ky; } }
const HEAD = 0.76, HEAD_Y = 1.845, BODY = [0.76, 0.86], LIMB = 0.86;
const HY = 1.92, both = f => { for (const s of [-1, 1]) f(s); };
function face(b) {
  const y = HY, d = L.beard, full = d === 'full' || d === 'long', o = full || d === 'goatee' ? 0.014 : 0;   // o = o kolik knír vystoupí nad plnovous
  blob(b, 0.005, y, 0, 0.165, 0.2, 0.15, SKIN, { n: 22, m: 14 }); blob(b, 0.045, y - 0.115, 0, 0.115, 0.09, 0.105, SKIN, { n: 14, m: 8 });
  both(s => {
    blob(b, 0.015, y - 0.015, s * 0.16, 0.034, 0.05, 0.022, BLUSH, { n: 10, m: 6 }); blob(b, 0.118, y - 0.045, s * 0.068, 0.04, 0.035, 0.036, BLUSH, { n: 10, m: 6 });
    blob(b, 0.139, y + 0.022, s * 0.056, 0.021, 0.022, 0.025, '#ffffff', { n: 10, m: 6 }); blob(b, 0.156, y + 0.02, s * 0.053, 0.009, 0.013, 0.012, '#2a2018', { n: 8, m: 5 });
    tube(b, [[0.158, y + 0.079, s * 0.026, 0.008, 0.008], [0.15, y + 0.083, s * 0.06, 0.012, 0.012], [0.126, y + 0.062, s * 0.1, 0.006, 0.006]], HAIR, 8);
    if (d !== 'none' && d !== 'stub') tube(b, [[0.176 + o, y - 0.062, 0, 0.022, 0.021], [0.178 + o, y - 0.068, s * 0.03, 0.027, 0.027], [0.162 + o, y - 0.08, s * 0.064, 0.021, 0.021], [0.138 + o, y - 0.09, s * 0.092, 0.012, 0.012], [0.125 + o, y - 0.085, s * 0.108, 0.004, 0.004]], HAIR, 10);
  });
  blob(b, 0.178, y - 0.02, 0, 0.034, 0.036, 0.028, BLUSH, { n: 10, m: 7 }); tube(b, [[0.152, y + 0.035, 0, 0.012, 0.012], [0.178, y - 0.01, 0, 0.02, 0.018]], SKIN, 8);
  // plnovous: od kotlet přes tváře pod bradu, vpředu začíná pod nosem
  if (full) { blob(b, 0.02, y - 0.045, 0, 0.18, 0.21, 0.163, HAIR, { n: 26, m: 9, a0: -1.62, a1: 1.62, h1: a => a < 0.5 ? -0.12 : a < 1.05 ? -0.12 + (a - 0.5) * 0.1 : -0.065 + (a - 1.05) * 0.95, thin: 0.12 }); if (d === 'long') { tube(b, [[0.09, y - 0.13, 0, 0.1, 0.13], [0.115, y - 0.21, 0, 0.1, 0.125], [0.14, y - 0.3, 0, 0.085, 0.1], [0.155, y - 0.38, 0, 0.055, 0.06], [0.16, y - 0.43, 0, 0.012, 0.012]], HAIR, 16); } }
  if (d === 'goatee') blob(b, 0.03, y - 0.05, 0, 0.165, 0.205, 0.15, HAIR, { n: 14, m: 8, a0: -0.62, a1: 0.62, h0: -1.2, h1: -0.28, thin: 0.1 });
  if (d === 'stub') blob(b, 0.018, y - 0.035, 0, 0.176, 0.197, 0.155, mix(SKIN, HAIR, 0.28), { n: 24, m: 8, a0: -1.55, a1: 1.55, h1: a => a < 0.9 ? -0.16 : -0.16 + (a - 0.9) * 0.6, thin: 0.03 });
  blob(b, o ? 0.196 : d === 'stub' ? 0.182 : 0.16, y - 0.112, 0, 0.012, 0.011, 0.034, '#a8574a', { n: 8, m: 5 });
}
function hair(b) {
  const y = HY, hat = L.hat !== 'none', k = hat && (L.hair === 'short' || L.hair === 'curly') ? 'ring' : L.hair; if (k === 'none') return;   // pod čepicí jsou vidět jen vlasy kolem uší
  if (k === 'ring' || hat) blob(b, 0, y - 0.01, 0, 0.183, 0.205, 0.168, HAIR, { n: 22, m: 7, a0: 1.32, a1: TAU - 1.32, h0: -0.72, h1: 0.36, thin: 0.13 });
  else blob(b, 0, y + 0.005, 0, 0.184, 0.222, 0.17, HAIR, { n: 26, m: 9, h0: a => a < 0.9 ? 0.62 : a < 1.35 ? 0.62 - (a - 0.9) * 1.1 : a < 1.75 ? 0.125 : -0.72, thin: 0.06 });
  if (k === 'curly') for (let i = 0; i < 46; i++) { const h = Math.asin(1 - (i + 0.5) / 46 * 1.35), a = i * 2.399963, q = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); if (h < (q < 1 ? 0.55 : q < 1.75 ? 0.15 : -0.5)) continue; blob(b, Math.cos(h) * Math.cos(a) * 0.185, y + 0.01 + Math.sin(h) * 0.22, Math.cos(h) * Math.sin(a) * 0.17, 0.05, 0.05, 0.05, i % 3 ? HAIR : mix(HAIR, '#ffffff', 0.07), { n: 7, m: 5 }); }
  if (k === 'long') { blob(b, -0.075, y - 0.13, 0, 0.115, 0.23, 0.165, HAIR, { n: 18, m: 10 }); both(s => tube(b, [[0.03, y + 0.09, s * 0.155, 0.03, 0.02], [0.02, y - 0.04, s * 0.178, 0.045, 0.02], [0, y - 0.2, s * 0.165, 0.04, 0.025], [-0.01, y - 0.28, s * 0.15, 0.012, 0.01]], HAIR, 10)); }
}
function hat(b) {
  const y = HY, k = L.hat, C = L.hatC, D = mix(C, '#000000', 0.3); if (k === 'none') return;
  const dome = (h0, up, c = C, r = 1) => blob(b, 0, y + 0.03, 0, 0.187 * r, up, 0.174 * r, c, { n: 24, m: 8, h0 });
  if (k === 'cap') { dome(0.22, 0.205); tube(b, [[0, y + 0.065, 0, 0.19, 0.177], [0, y + 0.095, 0, 0.189, 0.176]], D, 24); blob(b, 0.215, y + 0.078, 0, 0.12, 0.014, 0.125, D, { n: 18, m: 6 }); blob(b, 0, y + 0.236, 0, 0.018, 0.01, 0.018, D, { n: 8, m: 5 }); }
  if (k === 'rail') { tube(b, [[0, y + 0.07, 0, 0.187, 0.174], [0, y + 0.15, 0, 0.19, 0.177]], '#24262b', 24); tube(b, [[0, y + 0.145, 0, 0.192, 0.18], [0.01, y + 0.2, 0, 0.235, 0.222], [0.012, y + 0.225, 0, 0.225, 0.212], [0.01, y + 0.235, 0, 0.18, 0.17]], C, 26); tube(b, [[0, y + 0.078, 0, 0.191, 0.178], [0, y + 0.092, 0, 0.191, 0.178]], GOLD, 24); blob(b, 0.19, y + 0.068, 0, 0.085, 0.012, 0.12, '#17181b', { n: 18, m: 6 }); blob(b, 0.192, y + 0.122, 0, 0.012, 0.026, 0.026, GOLD, { n: 10, m: 6 }); }
  if (k === 'brim') { blob(b, 0.01, y + 0.08, 0, 0.33, 0.016, 0.3, C, { n: 28, m: 6 }); tube(b, [[0, y + 0.075, 0, 0.192, 0.178], [0, y + 0.2, 0, 0.172, 0.155], [0, y + 0.25, 0, 0.15, 0.125], [0, y + 0.262, 0, 0.1, 0.08]], C, 24); tube(b, [[0, y + 0.088, 0, 0.196, 0.182], [0, y + 0.128, 0, 0.19, 0.175]], D, 24); }
  if (k === 'knit') { dome(0.15, 0.235); tube(b, [[0, y + 0.045, 0, 0.19, 0.177], [0, y + 0.06, 0, 0.206, 0.193], [0, y + 0.105, 0, 0.206, 0.193], [0, y + 0.12, 0, 0.188, 0.175]], D, 24); blob(b, 0, y + 0.29, 0, 0.055, 0.055, 0.055, SHIRT, { n: 12, m: 8 }); }
  if (k === 'hard') { dome(0.18, 0.225, C, 1.09); blob(b, 0.03, y + 0.072, 0, 0.25, 0.014, 0.215, C, { n: 26, m: 6 }); blob(b, 0, y + 0.03, 0, 0.217, 0.24, 0.028, D, { n: 24, m: 10, h0: 0.3 }); }
}
function glasses(b) {
  const y = HY + 0.022, k = L.glass; if (k === 'none') return; const c = k === 'sun' ? '#17181b' : k === 'pilot' ? '#5a3a22' : '#2b2420';
  both(s => { const z = s * 0.062; if (k === 'pilot') { blob(b, 0.15, y, z, 0.034, 0.048, 0.056, c, { n: 14, m: 8 }); blob(b, 0.174, y, z, 0.016, 0.034, 0.041, '#8fb7c4', { n: 14, m: 8 }); b.beam(0.13, y, s * 0.1, 0.02, y + 0.005, s * 0.168, 0.034, c); b.beam(0.02, y + 0.005, s * 0.168, -0.13, y + 0.01, s * 0.125, 0.034, c); b.beam(-0.13, y + 0.01, s * 0.125, -0.182, y + 0.01, 0, 0.034, c); }
    else { ring(b, 0.176, y, z, 0.041, 0.01, c); if (k === 'sun') blob(b, 0.172, y, z, 0.008, 0.04, 0.04, '#101114', { n: 14, m: 8 }); b.beam(0.176, y + 0.012, s * 0.102, 0.02, y + 0.012, s * 0.167, 0.01, c); } });
  b.beam(0.182, y + 0.008, -0.022, 0.182, y + 0.008, 0.022, 0.012, c);
}
function body() {
  const b = new Buf(8192), uni = L.coat === 'uni', knit = L.coat === 'knit', vest = L.coat === 'vest';
  // kalhoty v pase, pásek s přezkou, trup
  tube(b, [[0, 0.86, 0, 0.13, 0.2], [0, 0.94, 0, 0.17, 0.235], [0, 1.03, 0, 0.17, 0.23]], JEANS, 18); tube(b, [[0, 1.0, 0, 0.183, 0.243], [0, 1.06, 0, 0.183, 0.243]], BELT, 18); b.box(0.17, 0.2, 1.0, 1.06, -0.04, 0.04, STEEL);
  const T = [[0, 1.05, 0, 0.19, 0.25], [0.012, 1.08, 0, 0.212, 0.27], [0.025, 1.2, 0, 0.222, 0.275], [0.015, 1.36, 0, 0.212, 0.285], [0, 1.5, 0, 0.19, 0.3], [0, 1.59, 0, 0.16, 0.27], [0, 1.65, 0, 0.115, 0.18], [0, 1.68, 0, 0.085, 0.1]];
  tube(b, T, COAT, 22); if (SN === 2 && !uni && !vest) tube(b, [[-0.01, 0.72, 0, 0.225, 0.298], [0, 0.85, 0, 0.215, 0.285], [0.01, 1.08, 0, 0.215, 0.274]], COAT, 22); if (uni) tube(b, [[0, 0.9, 0, 0.212, 0.275], [0.004, 0.98, 0, 0.208, 0.268], [0.012, 1.08, 0, 0.214, 0.272]], COAT, 22); else tube(b, [[0.004, 1.05, 0, 0.2, 0.26], [0.01, 1.085, 0, 0.219, 0.277]], COAT2, 22);
  const zip = c => { b.beam(0.217, 1.09, 0, 0.246, 1.2, 0, 0.016, c); b.beam(0.246, 1.2, 0, 0.226, 1.36, 0, 0.016, c); b.beam(0.226, 1.36, 0, 0.19, 1.5, 0, 0.016, c); };
  if (vest) { tube(b, T.slice(1, 7).map(([x, y, z, a, c]) => [x, y, z, a + 0.012, c + 0.012]), '#d9e23a', 22); for (const y of [1.17, 1.3]) tube(b, [[0.02, y, 0, 0.238, 0.291], [0.02, y + 0.045, 0, 0.236, 0.293]], '#dfe3e6', 22); both(s => tube(b, [[0.225, 1.33, s * 0.13, 0.012, 0.024], [0.185, 1.5, s * 0.135, 0.012, 0.024], [0.1, 1.632, s * 0.13, 0.014, 0.024], [0, 1.662, s * 0.13, 0.014, 0.024], [-0.1, 1.632, s * 0.13, 0.014, 0.024], [-0.185, 1.5, s * 0.135, 0.012, 0.024], [-0.2, 1.33, s * 0.13, 0.012, 0.024]], '#dfe3e6', 8)); }
  else if (uni) { both(s => { for (const y of [1.12, 1.22, 1.32, 1.41]) blob(b, 0.236 - Math.abs(y - 1.2) * 0.13, y, s * 0.065, 0.012, 0.016, 0.016, GOLD, { n: 8, m: 5 }); b.beam(-0.02, 1.615, s * 0.16, -0.01, 1.565, s * 0.27, 0.045, GOLD); }); tube(b, [[0.165, 1.55, 0, 0.014, 0.022], [0.2, 1.47, 0, 0.012, 0.026], [0.214, 1.44, 0, 0.006, 0.012]], '#1c2230', 8); }
  else if (!knit && !L.tee && OLD) { for (const y of [1.14, 1.25, 1.36]) blob(b, 0.236 - Math.abs(y - 1.2) * 0.13, y, 0.012, 0.012, 0.016, 0.016, BELT, { n: 8, m: 5 }); blob(b, 0.17, 1.5, 0, 0.05, 0.1, 0.05, SHIRT, { n: 10, m: 6 }); }
  else if (!knit && !L.tee) { zip(STEEL); both(s => blob(b, 0.2, 1.37, s * 0.125, 0.025, 0.06, 0.055, COAT2, { n: 10, m: 6 })); }
  // límec nebo rolák, košile, krk
  if (knit) { for (const y of [1.655, 1.69, 1.72]) tube(b, [[0.005, y - 0.018, 0, 0.09, 0.095], [0.005, y, 0, 0.104, 0.108], [0.005, y + 0.018, 0, 0.09, 0.095]], COAT2, 16); for (const y of [1.14, 1.26, 1.38]) tube(b, [[0.02, y, 0, 0.226, 0.286], [0.02, y + 0.02, 0, 0.226, 0.288]], COAT2, 22); }
  else if (L.tee) tube(b, [[0, 1.655, 0, 0.098, 0.118], [0, 1.672, 0, 0.088, 0.1]], COAT2, 16);
  else { both(s => tube(b, [[0.14, 1.52, s * 0.03, 0.02, 0.03], [0.1, 1.63, s * 0.1, 0.025, 0.045], [0, 1.68, s * 0.13, 0.025, 0.045], [-0.09, 1.69, s * 0.05, 0.025, 0.04], [-0.1, 1.69, 0, 0.02, 0.035]], COAT2, 8)); blob(b, 0.105, 1.6, 0, 0.05, 0.08, 0.055, SHIRT, { n: 10, m: 6 }); }
  if (L.scarf !== 'none') { const c = { red: '#b3202a', blue: '#2c5aa8', green: '#3c7a42' }[L.scarf], d = mix(c, '#ffffff', 0.55); tube(b, [[0.01, 1.63, 0, 0.12, 0.13], [0.012, 1.665, 0, 0.145, 0.15], [0.01, 1.705, 0, 0.14, 0.145], [0.005, 1.74, 0, 0.1, 0.105]], c, 18); tube(b, [[0.13, 1.66, 0.06, 0.022, 0.045], [0.2, 1.52, 0.075, 0.018, 0.05], [0.238, 1.38, 0.08, 0.016, 0.052]], c, 10); tube(b, [[0.238, 1.38, 0.08, 0.017, 0.053], [0.245, 1.33, 0.08, 0.016, 0.052]], d, 10); }
  tube(b, [[0, 1.62, 0, 0.075, 0.08], [0.01, 1.8, 0, 0.075, 0.075]], SKIN, 12); fit(b, 0, ...BODY); const i0 = b.n; face(b); hair(b); hat(b); glasses(b); fit(b, i0, HEAD, HEAD, HEAD, HY, HEAD_Y); return b;
}
const HIP = [0.93, 0.1], KNEE = -0.43, ARM = [1.53, 0.268], ELBOW = -0.29;
function thigh() { const b = new Buf(512); tube(b, [[0, 0.06, 0, 0.09, 0.09], [0, 0, 0, 0.118, 0.112], [0.01, -0.2, 0, 0.1, 0.096], [0.005, KNEE, 0, 0.08, 0.078]], JEANS); fit(b, 0, LIMB, LIMB); return b; }
function shin() {
  const b = new Buf(1024); blob(b, 0.004, 0, 0, 0.081, 0.081, 0.079, JEANS, { n: 12, m: 8 }); tube(b, [[0, 0, 0, 0.08, 0.078], [-0.015, -0.16, 0, 0.082, 0.078], [0, -0.36, 0, 0.078, 0.074]], JEANS); tube(b, [[0, -0.34, 0, 0.084, 0.08], [0, -0.375, 0, 0.084, 0.08]], JEANS2);
  tube(b, [[0, -0.35, 0, 0.055, 0.05], [0, -0.45, 0, 0.065, 0.06]], SHOE, 12); blob(b, 0.055, -0.45, 0, 0.155, 0.07, 0.075, SHOE, { n: 16, m: 8, h0: -0.35 }); blob(b, 0.055, -0.475, 0, 0.165, 0.028, 0.083, SOLE, { n: 16, m: 5 }); for (const x of [0.075, 0.105]) b.beam(x, -0.387 - (x - 0.075) * 0.25, -0.03, x, -0.387 - (x - 0.075) * 0.25, 0.03, 0.012, SHIRT); fit(b, 0, LIMB, LIMB); return b;
}
function sleeve() { const b = new Buf(512); if (L.tee) { tube(b, [[0, -0.08, 0, 0.058, 0.056], [0, -0.17, 0, 0.056, 0.054], [0, ELBOW, 0, 0.047, 0.046]], SKIN); tube(b, [[0, 0.085, 0, 0.012, 0.012], [0, 0.074, 0, 0.044, 0.042], [0, 0.045, 0, 0.071, 0.068], [0, 0, 0, 0.082, 0.08], [0, -0.15, 0, 0.084, 0.08]], COAT); fit(b, 0, LIMB, LIMB); return b; } tube(b, [[0, 0.085, 0, 0.012, 0.012], [0, 0.074, 0, 0.044, 0.042], [0, 0.045, 0, 0.071, 0.068], [0, 0, 0, 0.085, 0.082], [0, -0.05, 0, 0.083, 0.08], [0, -0.15, 0, 0.076, 0.073], [0, ELBOW, 0, 0.064, 0.063]], COAT); fit(b, 0, LIMB, LIMB); return b; }
function forearm() {
  const b = new Buf(1024), HAND = SN === 2 ? '#3a2c24' : SKIN; if (L.tee) { blob(b, 0, 0, 0, 0.047, 0.05, 0.046, SKIN, { n: 12, m: 8 }); tube(b, [[0, 0, 0, 0.047, 0.046], [0.004, -0.1, 0, 0.049, 0.045], [0.008, -0.24, 0, 0.034, 0.031]], SKIN); } else { blob(b, 0, 0, 0, 0.065, 0.065, 0.064, COAT, { n: 12, m: 8 }); tube(b, [[0, 0, 0, 0.064, 0.063], [0.004, -0.12, 0, 0.061, 0.058], [0.008, -0.23, 0, 0.052, 0.05]], COAT); tube(b, [[0.008, -0.215, 0, 0.058, 0.055], [0.008, -0.25, 0, 0.058, 0.055]], COAT2); }
  tube(b, [[0.008, -0.24, 0, 0.036, 0.032], [0.01, -0.29, 0, 0.04, 0.028]], HAND, 10); blob(b, 0.015, -0.325, 0, 0.048, 0.062, 0.03, HAND, { n: 12, m: 8 }); blob(b, 0.022, -0.375, 0, 0.038, 0.04, 0.026, HAND, { n: 10, m: 6 }); tube(b, [[0.045, -0.295, 0, 0.016, 0.016], [0.075, -0.34, 0, 0.014, 0.014], [0.078, -0.365, 0, 0.006, 0.006]], HAND, 8); fit(b, 0, LIMB, LIMB); return b;
}
// Batoh s padákem a popruhy.
function pack() {
  const b = new Buf(1024), C = '#2f4a3a', D = '#22332a'; blob(b, -0.27, 1.33, 0, 0.13, 0.27, 0.21, C, { n: 16, m: 10 }); blob(b, -0.36, 1.25, 0, 0.06, 0.12, 0.14, D, { n: 12, m: 7 });
  for (const s of [-1, 1]) tube(b, [[-0.2, 1.56, s * 0.13, 0.02, 0.035], [-0.08, 1.665, s * 0.14, 0.02, 0.035], [0.06, 1.645, s * 0.14, 0.02, 0.035], [0.18, 1.5, s * 0.15, 0.02, 0.035], [0.232, 1.33, s * 0.15, 0.02, 0.035], [0.225, 1.16, s * 0.17, 0.02, 0.035], [0.1, 1.09, s * 0.27, 0.02, 0.03], [-0.12, 1.13, s * 0.25, 0.02, 0.03]], D, 8);
  b.beam(0.238, 1.33, -0.16, 0.238, 1.33, 0.16, 0.035, D); b.box(0.235, 0.268, 1.305, 1.355, -0.03, 0.03, STEEL); fit(b, 0, ...BODY); return b;
}
// Postava: { root = umístění ve světě, man = trup, legs, knees, arms, elbows = [levý, pravý] kloub }. Sítě se staví jednou pro daný vzhled a všechny postavy je sdílejí.
// Klíč oblečení: změna vzhledu, ročního období nebo doby. plain = přesně jak si hráč vybral (náhled v sídle).
const geo = new Map(); let rev = -1;
const styleKey = plain => plain ? 1 : clothesNow() + (yearOf(state.day, state.startYear) < 1950 ? 10 : 0);
const geom = (f, k) => { if (rev !== heroRev()) { for (const g of geo.values()) g.dispose(); geo.clear(); rev = heroRev(); } const id = f.name + k; let g = geo.get(id); if (!g) { SN = k % 10; OLD = k >= 10; colors(); geo.set(id, g = f().geometry()); } return g; };
export function figure(mat, chute, plain) {
  const style = styleKey(plain), root = new Group(), man = new Group(), parts = [], mesh = (f, to) => { const m = new Mesh(geom(f, style), mat); m.frustumCulled = false; m.castShadow = true; to.add(m); parts.push([m, f]); }; root.rotation.order = 'YXZ'; root.add(man); mesh(body, man); if (chute) mesh(pack, man);
  const pair = (up, low, [y, z], d) => { const u = [], l = []; for (const q of [-1, 1]) { const g = new Group(), h = new Group(); g.rotation.order = 'XZY'; g.position.set(0, y, q * z); h.position.y = d; g.add(h); man.add(g); mesh(up, g); mesh(low, h); u.push(g); l.push(h); } return [u, l]; };
  const [legs, knees] = pair(thigh, shin, HIP, KNEE), [arms, elbows] = pair(sleeve, forearm, ARM, ELBOW), f = { root, man, legs, knees, arms, elbows, parts, rev, style, plain }; pose(f, 'stand'); return f;
}
// Před kreslením: když si hráč mezitím změnil vzhled, postava se převlékne.
export function dress(f) { const k = styleKey(f.plain); if (f.rev === heroRev() && f.style === k) return; for (const q of f.parts) q[0].geometry = geom(q[1], k); f.rev = rev; f.style = k; }
// Pózy: [ruce do stran, ruce dopředu, loket do stran, loket dopředu, nohy do stran, nohy dopředu, koleno]; fall = leží břichem dolů, hlavou k +X.
const POSES = { stand: [0.1, 0, 0, 0.2, 0, 0, -0.05], fall: [1.75, -0.1, 0.75, 0.25, 0.22, -0.25, -0.85], sit: [0.35, 0.75, 0, 0.55, 0.1, 1.35, -1.1], hang: [2.7, 0.1, 0.4, 0.1, 0.07, 0.3, -0.5] };
export function pose(f, name) {
  const [a, b, c, d, e, g, h] = POSES[name]; for (const i of [0, 1]) { const s = i ? -1 : 1; f.arms[i].rotation.set(a * s, 0, b); f.elbows[i].rotation.set(c * s, 0, d); f.legs[i].rotation.set(e * s, 0, g); f.knees[i].rotation.set(0, 0, h); }
  f.man.rotation.z = name === 'fall' ? -Math.PI / 2 : 0; f.man.position.x = name === 'fall' ? -1.2 : 0;
}
