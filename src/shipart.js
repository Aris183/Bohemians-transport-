// Kresba lodí a přístavů. Nic nemění, jen kreslí; kreslicí funkce (P, box, …) dostane od renderer.js jako první parametr (PW).
// Loď je malý prostorový model v polích (a = dopředu, l = doprava, u = nahoru v pixelech) promítnutý stejně jako mapa, takže se otáčí plynule do všech směrů.
import { DOORS } from './world.js';
import { snowOn } from './seasons.js';

const tint = (hex, f) => { const n = parseInt(hex.slice(1), 16), q = v => Math.max(0, Math.min(255, Math.round(v * f))); return 'rgb(' + q(n >> 16) + ',' + q(n >> 8 & 255) + ',' + q(n & 255) + ')'; };
// Podoby lodí: L délka, W šířka (v polích, kvůli úzkým řekám zmenšené), hull/deck barvy, fb = výška boku prázdné lodi (px),
// holds = nákladové prostory [od, do] po délce, house = nástavby [od, do, šířka, z, výška, barva, střecha], fun = komín [poloha, výška, poloměr, barva, pruh], paddle = kolesa po stranách, tug = tlačí pontony před sebou (mezera mezi nimi).
export const SHIPS = {
  parni:   { L: 1.7, W: 0.3, hull: '#2f3136', band: '#8a2f26', deck: '#9a7a52', fb: 5, holds: [[0.08, 0.68]], house: [[-0.42, -0.2, 0.2, 0, 5, '#c9b48a', '#6a4a30'], [-0.17, -0.03, 0.16, 0, 7.5, '#e6e0cf', '#5a4030']], fun: [-0.33, 12, 0.045, '#26272a', '#c23a2e'], mast: 0.76 },
  motor:   { L: 1.8, W: 0.32, hull: '#28506e', band: '#a8382c', deck: '#8b8f92', fb: 5, holds: [[-0.36, 0.16], [0.2, 0.7]], house: [[-0.84, -0.44, 0.24, 0, 4.5, '#eceae2', '#d8d6cc'], [-0.66, -0.46, 0.19, 4.5, 4.5, '#eceae2', '#3f6a86']], fun: [-0.76, 8, 0.03, '#28506e', '#e0b030'], mast: 0.8 },
  tlacny:  { L: 1.95, W: 0.36, hull: '#3a4a3c', band: '#26282a', deck: '#7d8285', fb: 5, holds: [[-0.38, 0.22], [0.3, 0.88]], tug: [-0.5, 0.26], tugHull: '#1f4f8a', house: [[-0.92, -0.56, 0.28, 0, 4, '#f0f0ec', '#dadad2'], [-0.76, -0.58, 0.22, 4, 6.5, '#f0f0ec', '#c23a2e']], fun: [-0.86, 8, 0.03, '#1f4f8a', '#e0b030'] },
  kolesovy:{ L: 1.8, W: 0.26, hull: '#eef0ee', band: '#a8382c', deck: '#c79a62', fb: 4.5, house: [[-0.62, 0.52, 0.22, 0, 4, '#f4f2ea', '#d8b98a'], [-0.28, 0.2, 0.19, 4, 4, '#f4f2ea', '#efe9da'], [0.24, 0.36, 0.13, 4, 4.5, '#b98a52', '#efe9da']], win: 1, fun: [0.0, 17, 0.045, '#e9dfb8', '#26272a'], paddle: 1, mast: 0.68, flag: 1 },
  vyletni: { L: 1.7, W: 0.32, hull: '#f4f6f7', band: '#2a62a8', deck: '#c9b48a', fb: 4, house: [[-0.62, 0.42, 0.27, 0, 4.5, '#f4f6f7', '#e6eaec'], [0.12, 0.3, 0.2, 4.5, 4, '#f4f6f7', '#2a62a8']], win: 1, awn: [-0.58, 0.06], flag: 1, mast: 0.6 },
};
const UNIT = 22.627;

// Pěna za lodí: poslední místa, kudy proplula (jen vzhled, proto se nikam neukládá). Drží se skutečné dráhy, takže nikdy nevede přes břeh.
const trails = new WeakMap();
function trailOf(k, x, y) {
  let t = trails.get(k); if (!t) trails.set(k, t = []); const l = t[t.length - 1];
  if (l && Math.hypot(l[0] - x, l[1] - y) > 1.5) t.length = 0;
  if (!t.length || Math.hypot(t[t.length - 1][0] - x, t[t.length - 1][1] - y) > 0.07) { t.push([x, y]); if (t.length > 46) t.shift(); }
  return t;
}
function wake(PW, k, m, x, y, w, t) {
  const l = trailOf(k, x, y), ctx = PW.ctx; if (w < 0.05 || l.length < 5) return;
  const n = l.length, back = m.L / 2; let done = 0; const L = [], R = [];
  for (let i = n - 1; i > 0; i--) {
    const [ax, ay] = l[i], [bx, by] = l[i - 1], d = Math.hypot(ax - bx, ay - by) || 1e-6, ux = (ax - bx) / d, uy = (ay - by) / d; done += d; if (done < back * 0.75) continue;
    const s = done - back * 0.75, g = Math.min(0.2, 0.06 + s * 0.09), a = w * Math.max(0, 1 - s / 2.2) * 0.5; if (a <= 0.01) break;
    const wob = Math.sin(done * 14 - t * 5) * 0.015; L.push([PW.P(bx - uy * (g + wob), by + ux * (g + wob)), a]); R.push([PW.P(bx + uy * (g - wob), by - ux * (g - wob)), a]);
  }
  const seg = (A, i, wd, c) => { ctx.beginPath(); ctx.moveTo(A[i][0][0], A[i][0][1]); ctx.lineTo(A[i + 1][0][0], A[i + 1][0][1]); ctx.strokeStyle = 'rgba(' + c + ',' + A[i][1].toFixed(2) + ')'; ctx.lineWidth = wd; ctx.stroke(); };
  for (let i = 0; i + 1 < L.length; i++) { PW.poly([L[i][0], L[i + 1][0], R[i + 1][0], R[i][0]], 'rgba(205,232,246,' + (L[i][1] * 0.5).toFixed(2) + ')'); seg(L, i, 0.9, '240,250,255'); seg(R, i, 0.9, '240,250,255'); }
}

// Nakreslí loď. pose = { x, y (střed na mapě v polích), hd, load (0 až 1), v (0 až 1 rychlost), t (čas), cargo: barvy nákladu, lod }.
export function shipArt(PW, look, pose, k) {
  const m = SHIPS[look] || SHIPS.parni, ctx = PW.ctx, ch = Math.cos(pose.hd), sh = Math.sin(pose.hd), H = m.L / 2, W = m.W / 2, t = pose.t || 0;
  const S = (a, l, u) => { const p = PW.P(pose.x + a * ch - l * sh, pose.y + a * sh + l * ch); return [p[0], p[1] - u]; };
  const fb = Math.max(2, m.fb * (1 - 0.4 * (pose.load || 0)) + (t ? Math.sin(t * 1.3 + pose.x) * 0.25 : 0)), depth = (a, l) => a * (ch + sh) + l * (ch - sh);
  if (k && !pose.lod) wake(PW, k, m, pose.x, pose.y, pose.v || 0, t);
  // trup: půdorys (pravá půlka se zrcadlí), boky přivrácené k divákovi a paluba
  const hullOf = (a0, a1, blunt) => { const r = [[a0, W * 0.7], [a0 + 0.08, W]]; if (blunt) r.push([a1 - 0.05, W], [a1, W * 0.86]); else r.push([a1 - 0.36, W], [a1 - 0.16, W * 0.72], [a1 - 0.04, W * 0.28], [a1, 0.01]); return [...r, ...r.slice().reverse().map(([a, l]) => [a, -l])]; };
  const hull = (a0, a1, blunt, col) => {
    const o = hullOf(a0, a1, blunt); PW.poly(o.map(([a, l]) => S(a * 1.03 + 0.02, l * 1.12 + 0.03, -1.5)), 'rgba(8,28,44,.28)');   // stín na vodě
    if (pose.lod) { PW.poly(o.map(([a, l]) => S(a, l, 1)), tint(col, 0.75)); PW.poly(o.map(([a, l]) => S(a, l, fb)), m.deck); return; }
    o.forEach(([a, l], i) => { const [b, q] = o[(i + 1) % o.length], na = -(q - l), nl = b - a, L = Math.hypot(na, nl) || 1, wx = (na * ch - nl * sh) / L, wy = (na * sh + nl * ch) / L; if (wx + wy <= 0.02) return;
      const f = 0.62 + 0.26 * Math.max(0, wy); PW.poly([S(a, l * 0.96, 0), S(b, q * 0.96, 0), S(b, q, fb), S(a, l, fb)], tint(col, f)); PW.poly([S(a, l * 0.96, 0), S(b, q * 0.96, 0), S(b, q * 0.97, 1.1), S(a, l * 0.97, 1.1)], tint(m.band, f + 0.1)); });
    PW.poly(o.map(([a, l]) => S(a, l, fb)), tint(col, 1.12)); PW.poly(o.map(([a, l]) => S(a * 0.975 + (a0 + a1) / 2 * 0.025, l * 0.82, fb)), m.deck);
  };
  // hranol na palubě natočený s lodí
  const obox = (a0, a1, w, z, h, col, top) => {
    const q = [[a0, -w / 2], [a1, -w / 2], [a1, w / 2], [a0, w / 2]], b = fb + z;
    q.forEach(([a, l], i) => { const [c, e] = q[(i + 1) % 4], na = e - l, nl = -(c - a), L = Math.hypot(na, nl) || 1, wx = (na * ch - nl * sh) / L, wy = (na * sh + nl * ch) / L; if (wx + wy <= 0.02) return; PW.poly([S(a, l, b), S(c, e, b), S(c, e, b + h), S(a, l, b + h)], tint(col, 0.66 + 0.26 * Math.max(0, wy)));
      if (m.win && a1 - a0 > 0.3 && Math.abs(a - c) > 0.1) for (let j = 0, n = Math.round((a1 - a0) / 0.13); j < n; j++) { const f = (j + 0.2) / n, g = (j + 0.75) / n; PW.poly([S(a + (c - a) * f, l, b + h * 0.35), S(a + (c - a) * g, l, b + h * 0.35), S(a + (c - a) * g, l, b + h * 0.8), S(a + (c - a) * f, l, b + h * 0.8)], '#42606f'); } });
    PW.poly(q.map(([a, l]) => S(a * 1 + (a > (a0 + a1) / 2 ? 0.015 : -0.015), l * 1.08, b + h)), snowOn(top, 0.85));
  };
  const parts = [], add = (d, fn) => parts.push([d, fn]);
  const deckOf = (a0, a1, w) => [[a0, -w / 2], [a1, -w / 2], [a1, w / 2], [a0, w / 2]];
  if (m.tug) { const [e, s] = m.tug, tug = () => hull(-H, e, true, m.tugHull), barge = [() => hull(e + 0.03, s, true, m.hull), () => hull(s + 0.03, H, true, m.hull)]; (ch + sh > 0 ? [tug, ...barge] : [...barge.reverse(), tug]).forEach(f => f()); }
  else hull(-H, H, false, m.hull);
  if (m.paddle) [-1, 1].forEach(s => add(depth(0, s * W), () => { const a = 0.17, w0 = s * W * 0.95, w1 = s * (W + 0.085), top = []; for (let i = 0; i <= 8; i++) { const q = Math.PI * i / 8; top.push([Math.cos(q) * a, Math.sin(q) * 7]); }   // kolesník: oblouková skříň na boku
    const out = depth(0, w1) > depth(0, 0) ? w1 : w0; PW.poly([...top.map(([p, u]) => S(p, w0, u)), ...top.slice().reverse().map(([p, u]) => S(p, w1, u))], '#dfe3e2'); PW.poly(top.map(([p, u]) => S(p, out, u)), out === w1 ? '#f0f2ef' : '#d5d9d6');
    if (out === w1) { ctx.lineWidth = 0.7; ctx.strokeStyle = '#a8382c'; for (let i = 1; i < 6; i++) { const q = Math.PI * i / 6, A = S(0, w1, 0.6), B = S(Math.cos(q) * a * 0.86, w1, Math.sin(q) * 6); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); } } }));
  (m.holds || []).forEach(([a, b]) => add(depth((a + b) / 2, 0), () => {
    const w = m.W * 0.66, c = pose.cargo, ld = pose.load || 0; obox(a, b, w, 0, 1.6, '#6d7276', '#55595c'); const z = fb + 1.6, q = deckOf(a + 0.02, b - 0.02, w * 0.86); PW.poly(q.map(([p, l]) => S(p, l, z - 0.3)), '#24272a');
    if (!c || ld <= 0.02) return;
    if (c.log) { for (let r = 0; r < 1 + Math.round(ld * 2); r++) for (let i = 0; i < 4 - r; i++) { const l = (i - (3 - r) / 2) * w * 0.22, A = S(a + 0.04, l, z + r * 1.5), B = S(b - 0.04, l, z + r * 1.5); PW.line(A, B, i % 2 ? '#8b5a2b' : '#a06a36', 2); } return; }
    const h = 0.6 + ld * 3.4, n = Math.max(2, Math.round((b - a) / 0.26)), st = (b - a - 0.06) / n;   // hromady nákladu
    for (let i = 0; i < n; i++) { const o = ch + sh > 0 ? i : n - 1 - i, p0 = a + 0.03 + o * st, p1 = p0 + st, pm = (p0 + p1) / 2, e = deckOf(p0, p1, w * 0.84), tp = S(pm, 0, z + h); e.forEach((g, j) => { const f = e[(j + 1) % 4]; PW.poly([S(g[0], g[1], z - 0.2), S(f[0], f[1], z - 0.2), tp], tint(c.top || c.color, [0.78, 0.7, 0.92, 1.04][j])); }); }
  }));
  if (pose.lod) { parts.sort((p, q) => p[0] - q[0]).forEach(p => p[1]()); m.house.forEach(h => obox(...h)); return; }
  m.house.forEach(h => add(depth((h[0] + h[1]) / 2, 0) + h[3] * 0.001, () => {
    obox(...h); if (!m.win && h[4] > 4.2) { const [a0, a1, w, z, hh] = h, b = fb + z + hh * 0.45, f = ch + sh > 0 ? a1 : a0, s = ch - sh > 0 ? w / 2 : -w / 2; [[S(f, -w * 0.36, b), S(f, w * 0.36, b)], [S(a0 + (a1 - a0) * 0.18, s, b), S(a0 + (a1 - a0) * 0.82, s, b)]].forEach(([A, B]) => PW.poly([A, B, [B[0], B[1] - hh * 0.32], [A[0], A[1] - hh * 0.32]], '#3c5a6a')); }
  }));
  if (m.awn) add(depth(m.awn[0], 0) + 0.01, () => { const [a, b] = m.awn, z = fb + m.house[0][4], w = m.house[0][2]; [[a, -1], [a, 1], [b, -1], [b, 1]].forEach(([p, s]) => PW.line(S(p, s * w * 0.45, z), S(p, s * w * 0.45, z + 4), '#8d9598', 0.7)); const n = 5; for (let i = 0; i < n; i++) PW.poly(deckOf(a + (b - a) * i / n, a + (b - a) * (i + 1) / n, w).map(([p, l]) => S(p, l, z + 4)), i % 2 ? '#e9eef0' : '#4a86c0'); });
  if (m.mast) add(depth(m.mast, 0), () => { const A = S(m.mast, 0, fb), B = S(m.mast, 0, fb + 10); PW.line(A, B, '#6a6256', 0.9); PW.circle(B[0], B[1], 0.8, '#ffe9a0'); });
  if (m.flag) add(depth(-H, 0), () => { const A = S(-H + 0.05, 0, fb), B = S(-H + 0.05, 0, fb + 8), w = 5 * (ch - sh > 0 ? -1 : 1), y = B[1], s = Math.sin(t * 4) * 0.6; PW.line(A, B, '#7a7266', 0.7); PW.poly([B, [B[0] + w, y + s], [B[0] + w, y + 1.9 + s], [B[0], y + 1.9]], '#f4f4f0'); PW.poly([[B[0], y + 1.9], [B[0] + w, y + 1.9 + s], [B[0] + w, y + 3.8 + s], [B[0], y + 3.8]], '#d0332a'); PW.poly([B, [B[0] + w * 0.45, y + 1.9 + s * 0.5], [B[0], y + 3.8]], '#23468c'); });
  if (m.fun) add(depth(m.fun[0], 0) + 0.02, () => { const [a, h, r, c, s] = m.fun, z = fb + 3, p = S(a, 0, z), w = r * UNIT; const seg = (z0, z1, col) => { ctx.fillStyle = tint(col, 0.8); ctx.fillRect(p[0] - w, p[1] - z1, 2 * w, z1 - z0); ctx.fillStyle = tint(col, 1.15); ctx.fillRect(p[0] - w, p[1] - z1, w * 0.8, z1 - z0); };
    PW.ellipse(p[0], p[1], w, w * 0.5, tint(c, 0.8)); seg(0, h, c); seg(h * 0.62, h * 0.8, s); PW.ellipse(p[0], p[1] - h, w, w * 0.5, '#17181a');
    if (pose.smoke && t) for (let i = 0; i < 5; i++) { const q = (t * 0.45 + i / 5) % 1, sp = pose.v || 0; ctx.globalAlpha = 0.42 * (1 - q); PW.circle(p[0] - (ch - sh) * q * 14 * sp + q * 3, p[1] - h - 2 - q * 15 - (ch + sh) * q * -7 * sp, 1.3 + q * 4, '#7f8286'); ctx.globalAlpha = 1; } });
  parts.sort((p, q) => p[0] - q[0]).forEach(p => p[1]());
  if ((pose.v || 0) > 0.15) { const f = Math.min(1, pose.v); [1, -1].forEach(s => PW.line(S(m.tug ? H : H - 0.02, s * W * 0.3, 0.4), S(H - 0.3, s * (W + 0.05), 0.2), 'rgba(240,250,255,' + (0.75 * f).toFixed(2) + ')', 1.3)); }   // příďová vlna
}

// ---- přístav 2×2 ----
// Souřadnice v místním rozměru: u podél břehu, v od pevniny (0) k vodě (2); W(u0, v0, u1, v1) je převede na obdélník mapy podle strany face.
export function portArt(PW, ox, oy, face, info, t) {
  const [dx, dy] = DOORS[face], ctx = PW.ctx;
  const R = (u0, v0, u1, v1) => { const f = v => (dx + dy > 0 ? v : 2 - v), [a, b] = [f(v0), f(v1)].sort((p, q) => p - q); return dx ? [ox + a, oy + u0, b - a, u1 - u0] : [ox + u0, oy + a, u1 - u0, b - a]; };
  const flat = (r, c, z = 0) => { const [x, y, w, d] = r; PW.poly([PW.P(x, y), PW.P(x + w, y), PW.P(x + w, y + d), PW.P(x, y + d)].map(p => [p[0], p[1] - z]), c); };
  // plocha: štěrk, dlážděné nábřeží s kamennou hranou, spáry
  flat(R(0, 0, 2, 2), snowOn('#a39b88', 0.8)); flat(R(0.04, 0.04, 1.96, 1.2), snowOn('#b0a893', 0.8)); PW.box(...R(0, 1.2, 2, 2), 0, 1.6, '#8f8a7e', snowOn('#c2bcae', 0.55));
  const Q = (u, v, z = 1.6) => { const r = R(u, v, u, v), p = PW.P(r[0], r[1]); return [p[0], p[1] - z]; };
  for (let i = 1; i < 8; i++) PW.line(Q(i / 4, 1.24), Q(i / 4, 1.9), 'rgba(90,84,74,.35)', 0.5); PW.line(Q(0, 1.55), Q(2, 1.55), 'rgba(90,84,74,.35)', 0.5); PW.line(Q(0, 1.9), Q(2, 1.9), '#ddd8cb', 1.4);
  [0.12, 0.7, 1.3, 1.88].forEach(u => { const p = Q(u, 1.82); PW.ellipse(p[0], p[1], 1.5, 0.8, '#2c2e31'); PW.ellipse(p[0], p[1] - 1.6, 1.8, 0.9, '#44474b'); });   // pachole na uvazování
  const parts = [], add = (u0, v0, u1, v1, fn) => { const r = R(u0, v0, u1, v1); parts.push([r[0] + r[2] / 2 + r[1] + r[3] / 2, () => fn(r)]); };
  // skladiště: cihlové zdi, vrata, sedlová střecha s hřebenem podél břehu
  add(0.1, 0.12, 1.3, 0.92, ([x, y, w, d]) => {
    PW.box(x, y, w, d, 0, 10, '#b0634a', '#8a4a38'); const L = w > d;
    for (const [a, b] of [[0.08, 0.26], [0.41, 0.59], [0.74, 0.92]]) (L ? PW.wallL : PW.wallR)(x, y, w, d, a, b, 0, 6.6, '#4d3a2c');
    (L ? PW.wallL : PW.wallR)(x, y, w, d, 0, 1, 7.6, 8.4, '#e6dcc4');
    const e = 0.06, h = 9, p = (a, b, z) => { const q = PW.P(a, b); return [q[0], q[1] - z]; }, X0 = x - e, X1 = x + w + e, Y0 = y - e, Y1 = y + d + e, z = 10;
    if (L) { const m = y + d / 2; PW.poly([p(x + w, y, z), p(x + w, y + d, z), p(x + w, m, z + h)], '#8f4c39'); PW.poly([p(X0, Y0, z), p(X1, Y0, z), p(X1, m, z + h), p(X0, m, z + h)], snowOn('#4c5058', 1, 0.88)); PW.poly([p(X0, Y1, z), p(X1, Y1, z), p(X1, m, z + h), p(X0, m, z + h)], snowOn('#6b7079', 1, 1)); for (let i = 1; i < 8; i++) PW.line(p(X0 + (X1 - X0) * i / 8, Y1, z), p(X0 + (X1 - X0) * i / 8, m, z + h), 'rgba(40,44,50,.35)', 0.5); PW.line(p(X0, m, z + h), p(X1, m, z + h), '#878d96', 1); }
    else { const m = x + w / 2; PW.poly([p(x, y + d, z), p(x + w, y + d, z), p(m, y + d, z + h)], '#a85c45'); PW.poly([p(X0, Y0, z), p(X0, Y1, z), p(m, Y1, z + h), p(m, Y0, z + h)], snowOn('#6b7079', 1, 1)); PW.poly([p(X1, Y0, z), p(X1, Y1, z), p(m, Y1, z + h), p(m, Y0, z + h)], snowOn('#50545c', 1, 0.88)); for (let i = 1; i < 8; i++) PW.line(p(X1, Y0 + (Y1 - Y0) * i / 8, z), p(m, Y0 + (Y1 - Y0) * i / 8, z + h), 'rgba(40,44,50,.35)', 0.5); PW.line(p(m, Y0, z + h), p(m, Y1, z + h), '#878d96', 1); }
  });
  // přístavní domek s čekárnou a vlajkou
  add(1.48, 0.2, 1.88, 0.74, r => { PW.box(...r, 0, 7, '#e8dcb8', '#d8caa2'); PW.wallL(...r, 0.15, 0.42, 2.6, 5.4, '#5a7f92'); PW.wallL(...r, 0.58, 0.86, 0, 5.2, '#5a4030'); PW.wallR(...r, 0.2, 0.44, 2.6, 5.4, '#4a6b7c'); PW.wallR(...r, 0.58, 0.82, 2.6, 5.4, '#4a6b7c'); PW.box(r[0] - 0.05, r[1] - 0.05, r[2] + 0.1, r[3] + 0.1, 7, 1.4, '#8a4a38', snowOn('#a85a44'));
    const p = PW.P(r[0] + r[2] / 2, r[1] + r[3] / 2), y = p[1] - 19, s = Math.sin((t || 0) * 3) * 0.7; PW.line([p[0], p[1] - 8], [p[0], y], '#d8d8d2', 0.8); PW.poly([[p[0], y], [p[0] + 7, y + 1 + s], [p[0] + 7, y + 4 + s], [p[0], y + 4]], '#2a62a8'); PW.poly([[p[0] + 2, y + 2 + s * 0.3], [p[0] + 5, y + 2 + s * 0.6], [p[0] + 5, y + 3 + s * 0.6], [p[0] + 2, y + 3 + s * 0.3]], '#f4f4f0'); });
  // zboží na nábřeží: podle skladu překládky, jinak pár beden
  const goods = info.goods && info.goods.length ? info.goods : [null];
  [[0.2, 1.3], [0.5, 1.34], [0.3, 1.02]].forEach(([u, v], i) => { const g = goods[i % goods.length]; if (i && !g && i > 1) return; add(u, v, u + 0.24, v + 0.22, r => { const c = g || { color: '#a9793f', top: '#c39556' }, z = v > 1.2 ? 1.6 : 0; PW.box(...r, z, g ? 3.4 : 4, c.color, c.top || c.color); if (!g) PW.box(r[0] + 0.04, r[1] + 0.04, r[2] * 0.6, r[3] * 0.6, z + 4, 2.6, '#8f6231', '#b38449'); }); });
  // otočný jeřáb: patka, věž, kabina a šikmé rameno, které se při nakládce otáčí mezi lodí a břehem
  add(1.32, 1.36, 1.6, 1.64, r => {
    const cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2, b = PW.P(cx, cy), Y = b[1] - 1.6; PW.box(...r, 1.6, 3, '#5a5f64', '#7b8187');
    [[-3, 0], [3, 0], [0, 1.6]].forEach(([a, c]) => PW.line([b[0] + a, Y - 3 + c], [b[0] + a * 0.35, Y - 17], '#d8a42a', 1.3)); for (let i = 0; i < 4; i++) { const f = i / 4, w = 3 * (1 - 0.65 * f); PW.line([b[0] - w, Y - 3 - 14 * f], [b[0] + w * 0.75, Y - 6.5 - 14 * f], '#b8861c', 0.7); }
    const base = Math.atan2(dy, dx), a = base + (info.busy && t ? Math.sin(t * 0.5) * 1.5 : 0.35), L = 0.62, tip = PW.P(cx + Math.cos(a) * L, cy + Math.sin(a) * L), bk = PW.P(cx - Math.cos(a) * 0.2, cy - Math.sin(a) * 0.2), tp = [tip[0], tip[1] - 28], hub = [b[0], Y - 18];
    PW.poly([[bk[0] - 2, bk[1] - 23], [bk[0] + 2, bk[1] - 23], [bk[0] + 2, bk[1] - 19], [bk[0] - 2, bk[1] - 19]], '#6d7276'); PW.line(hub, [bk[0], bk[1] - 21], '#c8941f', 1.6); PW.line(hub, tp, '#d8a42a', 1.8); PW.line([hub[0], hub[1] - 6], tp, '#8f959b', 0.6); PW.line(hub, [hub[0], hub[1] - 6], '#d8a42a', 1.2);
    PW.poly([[b[0] - 2.4, Y - 20.5], [b[0] + 2.4, Y - 20.5], [b[0] + 2.4, Y - 16], [b[0] - 2.4, Y - 16]], '#c23a2e'); PW.poly([[b[0] - 1.6, Y - 19.6], [b[0] + 1.6, Y - 19.6], [b[0] + 1.6, Y - 18], [b[0] - 1.6, Y - 18]], '#bcd6e2');
    const d = 9 + (info.busy && t ? Math.sin(t * 0.9) * 4 : 0); PW.line(tp, [tp[0], tp[1] + d], '#3a3d40', 0.6); PW.circle(tp[0], tp[1] + d + 1, 1.3, '#3a3d40');
  });
  parts.sort((a, b) => a[0] - b[0]).forEach(p => p[1]());
}
// Malá barevná silueta lodi pro seznamy a ikony (šířka 64).
export function shipIcon(g, pax) {
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, P = (pts, c) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = c; g.fill(); };
  if (pax) { R(14, 26, 32, 8, '#f4f2ea'); [16, 22, 28, 34, 40].forEach(x => R(x, 28, 4, 3, '#42606f')); R(20, 20, 16, 6, '#f4f2ea'); R(27, 6, 5, 14, '#e9dfb8'); R(27, 6, 5, 4, '#26272a'); P([[6, 34], [60, 34], [53, 45], [11, 45]], '#eef0ee'); R(9, 42, 45, 3, '#a8382c'); }
  else { R(8, 20, 12, 14, '#e6e0cf'); R(10, 23, 8, 4, '#42606f'); R(12, 8, 5, 12, '#26272a'); R(12, 11, 5, 3, '#c23a2e'); P([[24, 34], [29, 27], [35, 31], [41, 26], [48, 34]], '#45454a'); P([[4, 34], [61, 32], [53, 46], [9, 46]], '#3a3d42'); R(8, 43, 46, 3, '#8a2f26'); }
}
