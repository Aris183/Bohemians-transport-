// Malé 3D kreslení pro pohled z kabiny: modely z vypuklých dílů (kvádr, zkosený kvádr, válec) promítané stejnou kamerou jako krajina. Jen kreslí, nezná stav hry.
// Souřadnice modelu jsou v metrech: a = podél (dopředu +), l = napříč (vpravo +), z = výška. Ve světě je 1 pole = TILE_M metrů.
// Díly se kreslí od nejvzdálenějšího (pořadí podle dělicích rovin), odvrácené stěny se vynechají a co je za kamerou, se ořízne blízkou rovinou.
import { look, snowHold, SNOW_RGB } from './seasons.js';
import { TILE_M } from './config.js';

const NEAR = 0.05;                                   // blízká rovina (v polích)
export const SUN = [0.72, 0.36, 0.6];                // odkud svítí slunce (stejně jako stínování terénu v cabview.js)
export const hexRgb = s => { const v = parseInt(s.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };
const rgbOf = c => typeof c === 'string' ? hexRgb(c) : c;

// ---- stavba modelů ----
// Díl ze seznamu stěn { v: [[a, l, z], …], c: barva, name }. Normály míří ven od středu dílu (díl musí být vypuklý); o.up = plocha viděná shora (paluba), normály vždy nahoru.
export function part(faces, o = {}) {
  const all = faces.flatMap(f => f.v), n = all.length, mid = [0, 1, 2].map(i => all.reduce((s, p) => s + p[i], 0) / n);
  const bb = [0, 1, 2].flatMap(i => [Math.min(...all.map(p => p[i])), Math.max(...all.map(p => p[i]))]).map(v => v / TILE_M);
  const out = [];
  faces.forEach(f => {
    let nx = 0, ny = 0, nz = 0; const v = f.v;   // Newellova metoda (funguje i pro trojúhelník ze čtyř bodů)
    for (let i = 0; i < v.length; i++) { const p = v[i], q = v[(i + 1) % v.length]; nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]); }
    const len = Math.hypot(nx, ny, nz); if (len < 1e-4) return;
    const c = [0, 1, 2].map(i => v.reduce((s, p) => s + p[i], 0) / v.length), sg = (o.up ? nz : nx * (c[0] - mid[0]) + ny * (c[1] - mid[1]) + nz * (c[2] - mid[2])) < 0 ? -1 : 1;
    out.push({ name: f.name, v: v.map(p => p.map(q => q / TILE_M)), n: [nx / len * sg, ny / len * sg, nz / len * sg], c: rgbOf(f.c), dec: [], glow: f.glow });
  });
  return { bb, faces: out, fine: !!o.fine, size: Math.max(bb[1] - bb[0], bb[3] - bb[2], bb[5] - bb[4]) };
}
// Zkosený kvádr: spodní obdélník a horní obdélník (o.ta = [zadní, přední] konec nahoře, o.tl = [levý, pravý] nahoře). o.top = barva střechy, o.bottom = i spodek.
export function block(a0, a1, l0, l1, z0, z1, col, o = {}) {
  const [b0, b1] = o.ta || [a0, a1], [m0, m1] = o.tl || [l0, l1];
  const f = [
    { name: 'left', c: o.side || col, v: [[a0, l0, z0], [a1, l0, z0], [b1, m0, z1], [b0, m0, z1]] },
    { name: 'right', c: o.side || col, v: [[a0, l1, z0], [a1, l1, z0], [b1, m1, z1], [b0, m1, z1]] },
    { name: 'back', c: o.end || col, v: [[a0, l0, z0], [a0, l1, z0], [b0, m1, z1], [b0, m0, z1]] },
    { name: 'front', c: o.end || col, v: [[a1, l0, z0], [a1, l1, z0], [b1, m1, z1], [b1, m0, z1]] },
    { name: 'top', c: o.top || col, v: [[b0, m0, z1], [b1, m0, z1], [b1, m1, z1], [b0, m1, z1]] },
  ];
  if (o.bottom) f.push({ name: 'bottom', c: o.bottom === true ? col : o.bottom, v: [[a0, l0, z0], [a1, l0, z0], [a1, l1, z0], [a0, l1, z0]] });
  const p = part(f, o); p.dim = { a0, a1, l0, l1, z0, z1 }; return p;
}
// Obdélník na stěně dílu: u, v = zlomky 0 až 1 podél spodní hrany a do výšky. o.fine = jen zblízka, o.glow = svítí (nestínuje se ani netmavne).
export function deco(p, name, u0, u1, v0, v1, col, o = {}) {
  const f = p.faces.find(q => q.name === name); if (!f) return p;
  const at = (u, v) => [0, 1, 2].map(i => (f.v[0][i] * (1 - u) + f.v[1][i] * u) * (1 - v) + (f.v[3][i] * (1 - u) + f.v[2][i] * u) * v);
  const vs = o.round ? Array.from({ length: 10 }, (_, i) => at((u0 + u1) / 2 + Math.cos(i * 0.6283) * (u1 - u0) / 2, (v0 + v1) / 2 + Math.sin(i * 0.6283) * (v1 - v0) / 2)) : [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  f.dec.push({ v: vs, c: rgbOf(col), fine: !!o.fine, glow: !!o.glow, lift: o.lift || 0 }); return p;   // lift = o kolik m víc předstoupí ve 3D krajině, když leží na jiném obdélníku
}
// Totéž v metrech: stěna 'side' = obě boční (a, z), 'front' a 'back' (l, z), 'top' (a, l).
export function mark(p, name, x0, x1, y0, y1, col, o) {
  const d = p.dim, h = z => (z - d.z0) / (d.z1 - d.z0), a = q => (q - d.a0) / (d.a1 - d.a0), l = q => (q - d.l0) / (d.l1 - d.l0);
  if (name === 'side') { deco(p, 'left', a(x0), a(x1), h(y0), h(y1), col, o); deco(p, 'right', a(x0), a(x1), h(y0), h(y1), col, o); }
  else if (name === 'top') deco(p, 'top', a(x0), a(x1), l(y0), l(y1), col, o); else deco(p, name, l(x0), l(x1), h(y0), h(y1), col, o);
  return p;
}
// Těleso mezi dvěma průřezy po ose a: s0, s1 = seznamy [l, z] se stejným počtem bodů.
export function loft(a0, s0, a1, s1, col, o = {}) {
  const n = s0.length, c = i => o.cols ? o.cols[i % o.cols.length] : col, f = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; f.push({ name: 's' + i, c: c(i), v: [[a0, ...s0[i]], [a1, ...s1[i]], [a1, ...s1[j]], [a0, ...s0[j]]] }); }
  f.push({ name: 'back', c: o.end || col, v: s0.map(q => [a0, ...q]) }, { name: 'front', c: o.end || col, v: s1.map(q => [a1, ...q]) });
  return part(f, o);
}
export const ring = (l, z, r, n = 10, rz = r) => Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n * 2 * Math.PI; return [l + Math.sin(t) * r, z + Math.cos(t) * rz]; });
export const tube = (a0, a1, l, z, r, col, o = {}) => loft(a0, ring(l, z, r, o.n), a1, ring(l, z, o.r1 ?? r, o.n), col, o);   // válec podél vozidla
export function post(a, l, z0, z1, r, col, o = {}) {   // svislý válec (komín, dóm, sloup)
  const n = o.n || 8, r1 = o.r1 ?? r, p = (q, i, z) => { const t = (i + 0.5) / n * 2 * Math.PI; return [a + Math.cos(t) * q, l + Math.sin(t) * q, z]; }, f = [];
  for (let i = 0; i < n; i++) f.push({ name: 's' + i, c: col, v: [p(r, i, z0), p(r, i + 1, z0), p(r1, i + 1, z1), p(r1, i, z1)] });
  f.push({ name: 'top', c: o.top || col, v: Array.from({ length: n }, (_, i) => p(r1, i, z1)) }); return part(f, o);
}
// Kolo: krátký válec napříč; na vnější straně ráfek a náboj. side = −1 vlevo, 1 vpravo, l = vzdálenost líce od osy vozidla.
export function wheel(a, side, l, r, thick, rim, o = {}) {
  const n = 12, L0 = side * l, L1 = side * (l - thick), z = o.z ?? r, p = (i, L, q = r) => { const t = i / n * 2 * Math.PI; return [a + Math.cos(t) * q, L, z + Math.sin(t) * q]; }, f = [];
  for (let i = 0; i < n; i++) f.push({ c: '#1b1b1d', v: [p(i, L0), p(i + 1, L0), p(i + 1, L1), p(i, L1)] });
  f.push({ name: 'face', c: '#26262a', v: Array.from({ length: n }, (_, i) => p(i, L0)) }, { name: 'in', c: '#121214', v: Array.from({ length: n }, (_, i) => p(i, L1)) });
  const w = part(f, { fine: true, ...o }), fc = w.faces.find(q => q.name === 'face');
  [[0.68, rim], [0.2, '#2a2a2e']].forEach(([q, c]) => fc.dec.push({ v: Array.from({ length: 10 }, (_, i) => { const t = i / 10 * 2 * Math.PI; return [(a + Math.cos(t) * r * q) / TILE_M, L0 / TILE_M, (z + Math.sin(t) * r * q) / TILE_M]; }), c: rgbOf(c), fine: true }));
  return w;
}

// ---- kreslení ----
// cam = { cx, cy, eye, fx, fy, rx, ry, FL, HZ, W, mix(rgb, d) → barva s mlhou }. pose = { x, y, h (výška spodku), c, s (směr), slope (stoupání), bank (náklon) }.
const P = [], order = [];
let proj = null;
function setup(cam, q) {
  const dx = q.x - cam.cx, dy = q.y - cam.cy, sl = q.slope || 0, bank = q.bank || 0;
  proj = { d0: dx * cam.fx + dy * cam.fy, da: q.c * cam.fx + q.s * cam.fy, dl: -q.s * cam.fx + q.c * cam.fy, s0: dx * cam.rx + dy * cam.ry, sa: q.c * cam.rx + q.s * cam.ry, sl: -q.s * cam.rx + q.c * cam.ry, u0: q.h - cam.eye, slope: sl, bank, FL: cam.FL, HZ: cam.HZ, W2: cam.W / 2 };
  const ca = -dx * q.c - dy * q.s, cl = dx * q.s - dy * q.c;   // kamera v souřadnicích modelu
  return [ca, cl, cam.eye - q.h - ca * sl - cl * bank];
}
function polygon(g, vs) {   // promítne mnohoúhelník a přidá ho do cesty; vrací false, když je celý za kamerou
  const n = vs.length, p = proj; let behind = 0;
  for (let i = 0; i < n; i++) {
    const v = vs[i], o = P[i] || (P[i] = [0, 0, 0]);
    o[0] = p.d0 + v[0] * p.da + v[1] * p.dl; o[1] = p.s0 + v[0] * p.sa + v[1] * p.sl; o[2] = p.u0 + v[2] + v[0] * p.slope + v[1] * p.bank; if (o[0] < NEAR) behind++;
  }
  if (behind === n) return false;
  g.beginPath(); let first = true;
  const put = (d, s, u) => { const x = p.W2 + s / d * p.FL, y = p.HZ - u / d * p.FL; if (first) { g.moveTo(x, y); first = false; } else g.lineTo(x, y); };
  if (!behind) { for (let i = 0; i < n; i++) put(P[i][0], P[i][1], P[i][2]); return true; }
  for (let i = 0; i < n; i++) {   // ořez blízkou rovinou
    const A = P[i], B = P[(i + 1) % n], ia = A[0] >= NEAR, ib = B[0] >= NEAR;
    if (ia) put(A[0], A[1], A[2]);
    if (ia !== ib) { const t = (NEAR - A[0]) / (B[0] - A[0]); put(NEAR, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
  }
  return !first;
}
// Smí díl p zakrýt díl q (při pohledu z bodu c)? Podle os, na kterých jsou od sebe oddělené.
function relation(p, q, c) {   // 1 = p se kreslí po q, −1 = před q, 0 = na pořadí nezáleží
  let pq = true, qp = true, sep = false;
  for (let i = 0; i < 3; i++) {
    const p0 = p[2 * i], p1 = p[2 * i + 1], q0 = q[2 * i], q1 = q[2 * i + 1], e = 1e-4;
    if (p1 <= q0 + e) { sep = true; if (c[i] <= q0 + e) qp = false; if (c[i] >= p1 - e) pq = false; }
    else if (q1 <= p0 + e) { sep = true; if (c[i] <= p0 + e) pq = false; if (c[i] >= q1 - e) qp = false; }
  }
  if (sep) return pq === qp ? 0 : pq ? 1 : -1;
  const m = b => Math.hypot((b[0] + b[1]) / 2 - c[0], (b[2] + b[3]) / 2 - c[1], (b[4] + b[5]) / 2 - c[2]); return m(p) < m(q) ? 1 : -1;
}
// Nakreslí model na místo pose. o.dark = ztmavení (v tunelu), o.shadow = nakreslit stín na zemi.
export function drawModel(g, cam, model, pose, o = {}) {
  const c = setup(cam, pose), dist = Math.max(0.3, Math.hypot(proj.d0, proj.s0)), ppm = cam.FL / dist / TILE_M, near = ppm > 3.2, dark = o.dark ?? 1, snow = look.snow * 0.9;   // sníh na plochách otočených nahoru
  const li = [SUN[0] * pose.c + SUN[1] * pose.s, -SUN[0] * pose.s + SUN[1] * pose.c, SUN[2]];
  if (model.shadow && !o.noShadow) {   // stín na zemi: půdorys posunutý od slunce
    const [a0, a1, l0, l1] = model.shadow, sh = 0.06; g.fillStyle = 'rgba(12,18,14,' + (0.34 * Math.min(1, 8 / dist)).toFixed(2) + ')';
    if (polygon(g, [[a0 - li[0] * sh, l0 - li[1] * sh, 0.002], [a1 - li[0] * sh, l0 - li[1] * sh, 0.002], [a1 - li[0] * sh, l1 - li[1] * sh, 0.002], [a0 - li[0] * sh, l1 - li[1] * sh, 0.002]])) g.fill();
  }
  const ps = model.parts, use = []; for (const p of ps) if (!p.fine || (near && p.size * cam.FL / dist > 3)) use.push(p);
  const n = use.length; order.length = 0;
  const wait = new Array(n).fill(0), after = use.map(() => []);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const r = relation(use[i].bb, use[j].bb, c); if (r > 0) { wait[i]++; after[j].push(i); } else if (r < 0) { wait[j]++; after[i].push(j); } }
  const done = new Array(n).fill(false);
  for (let k = 0; k < n; k++) {
    let b = -1; for (let i = 0; i < n; i++) if (!done[i] && (b < 0 || wait[i] < wait[b])) { b = i; if (!wait[i]) break; }
    done[b] = true; order.push(use[b]); after[b].forEach(i => wait[i]--);
  }
  for (const p of order) for (const f of p.faces) {
    const v = f.v[0], nn = f.n; if (nn[0] * (c[0] - v[0]) + nn[1] * (c[1] - v[1]) + nn[2] * (c[2] - v[2]) <= 0) continue;
    if (!polygon(g, f.v)) continue;
    const sn = snow ? snow * snowHold(nn[2]) : 0, L = (0.6 + 0.5 * Math.max(0, nn[0] * li[0] + nn[1] * li[1] + nn[2] * li[2])) * dark, col = q => q.glow ? cam.mix(q.c, dist * 0.4) : sn ? cam.mix(q.c.map((v, i) => (v + (SNOW_RGB[i] - v) * sn) * Math.min(1, L)), dist) : cam.mix([q.c[0] * L, q.c[1] * L, q.c[2] * L], dist);
    const s = g.fillStyle = col(f); g.fill(); if (near) { g.strokeStyle = s; g.lineWidth = 0.6; g.stroke(); }   // tenký obrys zakryje spáry mezi stěnami
    if (ppm > 1.1) for (const q of f.dec) if ((!q.fine || near) && polygon(g, q.v)) { g.fillStyle = col(q); g.fill(); }
  }
}
// Průsvitný kotouč napříč vozidlem (běžící vrtule): střed q = [a, l, z] v metrech, poloměr r.
export function drawDisc(g, cam, pose, q, r, fill) {
  setup(cam, pose); if (polygon(g, Array.from({ length: 18 }, (_, i) => [q[0] / TILE_M, (q[1] + Math.cos(i * 0.349) * r) / TILE_M, (q[2] + Math.sin(i * 0.349) * r) / TILE_M]))) { g.fillStyle = fill; g.fill(); }
}
// Bod modelu ve světě (komín, výfuk): { x, y, h }.
export const pointOf = (q, a, l, z) => ({ x: q.x + (a * q.c - l * q.s) / TILE_M, y: q.y + (a * q.s + l * q.c) / TILE_M, h: q.h + (z + a * (q.slope || 0)) / TILE_M });
// Obláčky (kouř, pára): bod, od kterého stoupají a táhnou se po větru (wx, wy v polích).
export function puffs(g, cam, p, time, o = {}) {
  const n = o.n || 5, col = o.col || '222,222,222';
  for (let i = n - 1; i >= 0; i--) {
    const ph = (time * (o.rate || 0.55) + i / n) % 1, x = p.x + (o.wx || 0) * ph, y = p.y + (o.wy || 0) * ph, h = p.h + (o.up || 0.45) * Math.sqrt(ph), d = (x - cam.cx) * cam.fx + (y - cam.cy) * cam.fy; if (d < 0.25) continue;
    const s = (x - cam.cx) * cam.rx + (y - cam.cy) * cam.ry, k = cam.FL / d; g.fillStyle = 'rgba(' + col + ',' + ((o.a || 0.5) * (1 - ph)).toFixed(2) + ')';
    g.beginPath(); g.arc(cam.W / 2 + s * k, cam.HZ - (h - cam.eye) * k, Math.max(0.6, (0.035 + ph * 0.13) * (o.size || 1) * k), 0, 7); g.fill();
  }
}
