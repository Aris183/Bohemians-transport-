// Skládání úsporných modelů staveb (domy, kostely, hrady, pražské stavby) rovnou do trojúhelníků. Souřadnice v metrech: a = dopředu (k ulici), l = doprava, y = výška.
// Okna jsou v textuře zdi (vrstvy fac, pan, band, arc, shop v tex.js), takže celá stěna má 2 trojúhelníky. Podrobnosti jen zblízka: s.fine(() => …).
// tint = 1 u zdí: jejich barvu lze při vložení násobit (oprýskané fasády 1950–1989).
import { Buf, BASE, FINE, MID } from './buf.js';
import { LAY } from './tex.js';

const work = new Buf(8192), GLASS = '#5d7280';
// Kde má díl průčelí (128 × 128 bodů, facade.js) okno i s rámem: [vlevo, vpravo, shora, zdola]. Podle toho dveře zazdí okno, přes které by jinak vedly.
const HOLE = { [LAY.fac]: [26, 102, 15, 118], [LAY.got]: [44, 98, 8, 122], [LAY.pan]: [15, 113, 30, 97] };
export class Shape {
  constructor(b) { this.b = b; this.tint = []; this.top = 0; this.fronts = []; }
  // Rovinná plocha; out = přibližný směr ven, o = { uv, t } (t = 1: zeď)
  face(P, out, c, lay = LAY.plain, uv, t = 0) {
    const [p, q, r] = P, u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]]; let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (Math.hypot(...n) < 1e-6 && P.length > 3) { const w = [P[3][0] - p[0], P[3][1] - p[1], P[3][2] - p[2]]; n = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]]; }
    if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0) n = n.map(k => -k);
    const i0 = this.b.n; this.b.poly(P, n, c, lay, uv); for (let i = i0; i < this.b.n; i++) { this.tint[i] = t; const y = this.b.pos[i * 3 + 1]; if (y > this.top) this.top = y; }
  }
  fine(fn) { const k = this.b.sec; this.b.sec = FINE; fn(); this.b.sec = k; }
  // Stěny nad obdélníkem. o: f, b, s (přední, zadní, boční) = [vrstva, počet oken, počet podlaží]; lay = vrstva holé zdi; top = barva vršku; ta, tl = o kolik je vršek užší (zkosení); skip = 'fbs'; t = 0 nenásobit
  walls(a0, a1, l0, l1, y0, y1, c, o = {}) {
    const ta = o.ta || 0, tl = o.tl ?? ta, lay = o.lay ?? LAY.plaster, t = o.t ?? 1, skip = o.skip || ''; if (o.f && !skip.includes('f') && !ta && HOLE[o.f[0]]) this.fronts.push({ a: a1, l0, l1, y0, y1, q: o.f, c: o.f[3] || c, lay, t });
    const side = (k, q, P, out) => { if (skip.includes(k)) return; const uv = q ? [[0, q[2] / 2], [q[1] / 2, q[2] / 2], [q[1] / 2, 0], [0, 0]] : undefined; this.face(P, out, q && q[3] || c, q ? q[0] : lay, uv, t); };
    side('f', o.f, [[a1, y0, l0], [a1, y0, l1], [a1 - ta, y1, l1 - tl], [a1 - ta, y1, l0 + tl]], [1, 0, 0]); side('b', o.b, [[a0, y0, l0], [a0, y0, l1], [a0 + ta, y1, l1 - tl], [a0 + ta, y1, l0 + tl]], [-1, 0, 0]);
    side('s', o.s, [[a0, y0, l1], [a1, y0, l1], [a1 - ta, y1, l1 - tl], [a0 + ta, y1, l1 - tl]], [0, 0, 1]); side(o.s2 ? 'q' : 's', o.s2 || o.s, [[a0, y0, l0], [a1, y0, l0], [a1 - ta, y1, l0 + tl], [a0 + ta, y1, l0 + tl]], [0, 0, -1]);
    if (o.top) this.face([[a0 + ta, y1, l0 + tl], [a1 - ta, y1, l0 + tl], [a1 - ta, y1, l1 - tl], [a0 + ta, y1, l1 - tl]], [0, 1, 0], o.top, o.topLay ?? LAY.gravel);
  }
  box(a0, a1, l0, l1, y0, y1, c, o = {}) { this.walls(a0, a1, l0, l1, y0, y1, c, { lay: LAY.plain, t: 0, top: c, topLay: LAY.plain, ...o }); }
  // Sedlová střecha: dir 'l' = hřeben podél ulice (okap k ulici), 'a' = štít do ulice. wall = barva štítů, front = false: přední štít nekreslit (je tam plate)
  gable(a0, a1, l0, l1, y, r, dir, c, wall, o = {}) {
    const ov = o.ov ?? 0.4, og = o.og ?? 0.25, lay = o.lay ?? LAY.roof, along = dir === 'l', P = (s, d, h) => along ? [d, h, s] : [s, h, d], s0 = along ? l0 : a0, s1 = along ? l1 : a1, d0 = along ? a0 : l0, d1 = along ? a1 : l1, m = (d0 + d1) / 2, k = r / ((d1 - d0) / 2), e = y - ov * k;
    const up = s => along ? [s, 0.5, 0] : [0, 0.5, s]; this.face([P(s0 - og, d0 - ov, e), P(s1 + og, d0 - ov, e), P(s1 + og, m, y + r), P(s0 - og, m, y + r)], up(-1), c, lay); this.face([P(s0 - og, d1 + ov, e), P(s1 + og, d1 + ov, e), P(s1 + og, m, y + r), P(s0 - og, m, y + r)], up(1), c, lay);
    for (const [s, q] of [[s0, -1], [s1, 1]]) { if (o.front === false && q > 0 && !along) continue; this.face([P(s, d0, y), P(s, d1, y), P(s, m, y + r)], along ? [0, 0, q] : [q, 0, 0], wall, o.wl ?? LAY.plaster, undefined, o.wt ?? 1); }
  }
  // Valbová střecha (rl = délka hřebene, 0 = jehlan)
  hip(a0, a1, l0, l1, y, r, rl, dir, c, o = {}) {
    const ov = o.ov ?? 0.4, A0 = a0 - ov, A1 = a1 + ov, L0 = l0 - ov, L1 = l1 + ov, am = (a0 + a1) / 2, lm = (l0 + l1) / 2, h = rl / 2, p = dir === 'l' ? [am, y + r, lm - h] : [am - h, y + r, lm], q = dir === 'l' ? [am, y + r, lm + h] : [am + h, y + r, lm], lay = o.lay ?? LAY.roof, f = (P, n) => this.face(P, n, c, lay);
    if (dir === 'l') { f([[A1, y, L0], [A1, y, L1], q, p], [1, 0.3, 0]); f([[A0, y, L0], [A0, y, L1], q, p], [-1, 0.3, 0]); f([[A0, y, L0], [A1, y, L0], p], [0, 0.3, -1]); f([[A0, y, L1], [A1, y, L1], q], [0, 0.3, 1]); }
    else { f([[A0, y, L0], [A1, y, L0], q, p], [0, 0.3, -1]); f([[A0, y, L1], [A1, y, L1], q, p], [0, 0.3, 1]); f([[A0, y, L0], [A0, y, L1], p], [-1, 0.3, 0]); f([[A1, y, L0], [A1, y, L1], q], [1, 0.3, 0]); }
  }
  // Rotační těleso: prof = [[poloměr, výška, barva], …]; n stěn, turn = pootočení, win = [vrstva, oken dokola, podlaží] pro první díl
  lathe(a, l, prof, n, c, o = {}) {
    const at = (r, i, y) => { const t = (i + (o.turn ?? 0.5)) / n * 6.28318; return [a + Math.cos(t) * r, y, l + Math.sin(t) * r]; };
    for (let j = 0; j + 1 < prof.length; j++) { const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], cap = r1 < 0.06, col = prof[j][2] || cap && prof[j + 1][2] || c, w = o.win && j === (o.at || 0) ? o.win : null, lay = w ? w[0] : prof[j][3] ?? (cap ? prof[j + 1][3] : undefined) ?? o.lay ?? LAY.plaster; for (let i = 0; i < n; i++) {
      const m = (i + 0.5 + (o.turn ?? 0.5)) / n * 6.28318, out = [Math.cos(m) * (y1 - y0 || 1e-3), Math.max(-1, Math.min(1, r0 - r1)) * 2, Math.sin(m) * (y1 - y0 || 1e-3)], u0 = w ? i * w[1] / n / 2 : 0, u1 = w ? (i + 1) * w[1] / n / 2 : 0;
      if (r1 < 0.02) this.face([at(r0, i, y0), at(r0, i + 1, y0), at(r1, i, y1)], out, col, lay, undefined, o.t ?? 0); else this.face(r0 < 0.02 ? [at(r0, i, y0), at(r1, i + 1, y1), at(r1, i, y1)] : [at(r0, i, y0), at(r0, i + 1, y0), at(r1, i + 1, y1), at(r1, i, y1)], out, col, lay, w ? [[u0, w[2] / 2], [u1, w[2] / 2], [u1, 0], [u0, 0]] : undefined, o.t ?? 0); } }
  }
  // Štít stojící nad průčelím: prof = [[půlka šířky, výška], …] odspodu, l = střed; d = tloušťka (vidět i zezadu)
  plate(a, l, prof, c, d = 0.4) {
    for (let j = 0; j + 1 < prof.length; j++) { const [w0, y0] = prof[j], [w1, y1] = prof[j + 1]; if (y1 - y0 < 1e-3) continue; const P = q => w1 < 0.02 ? [[q, y0, l - w0], [q, y0, l + w0], [q, y1, l]] : [[q, y0, l - w0], [q, y0, l + w0], [q, y1, l + w1], [q, y1, l - w1]]; this.face(P(a), [1, 0, 0], c, LAY.plaster, undefined, 1); this.face(P(a - d), [-1, 0, 0], c, LAY.plaster, undefined, 1); }
  }
  rect(side, x0, x1, y0, y1, at, c) {   // obdélník na zdi: side 'f' (přední, x = l), 'b', 'r' (pravý bok, x = a), 'q' (levý); at = kde stěna leží
    if (side === 'f' && x1 - x0 >= 1.2 && y1 - y0 > 1) this.seal(x0, x1, y0, y1, at, 0.15);
    const e = 0.05, f = side === 'f' || side === 'b', s = side === 'f' || side === 'r' ? 1 : -1, p = (x, y) => f ? [at + s * e, y, x] : [x, y, at + s * e]; this.face([p(x0, y0), p(x1, y0), p(x1, y1), p(x0, y1)], f ? [s, 0, 0] : [0, 0, s], c);
  }
  disc(side, x, y, r, at, c, n = 10) { const e = 0.09, f = side === 'f' || side === 'b', s = side === 'f' || side === 'r' ? 1 : -1; this.face(Array.from({ length: n }, (_, i) => { const t = i / n * 6.28318, u = x + Math.cos(t) * r, v = y + Math.sin(t) * r; return f ? [at + s * e, v, u] : [u, v, at + s * e]; }), f ? [s, 0, 0] : [0, 0, s], c); }
  win(side, x, y, w, h, at, c = GLASS) { this.rect(side, x - w / 2 - 0.12, x + w / 2 + 0.12, y - 0.12, y + h + 0.12, at, '#f1ebdc'); const k = at + (side === 'f' || side === 'r' ? 0.03 : -0.03); this.rect(side, x - w / 2, x + w / 2, y, y + h, k, c); }
  // Okna průčelí, přes která by vedly dveře, brána nebo široký pás (l0–l1, y0–y1), se zazdí. Jinak z nich kolem dveří kouká kus skla a v noci svítí. Vrací true u gotického okna.
  seal(l0, l1, y0, y1, a, least = 0) {
    let got = false;
    for (const f of this.fronts) if (a > f.a - 0.05 && a < f.a + 0.4 && f.y0 < y1 && f.y1 > y0 && l1 > f.l0 && l0 < f.l1) {
      const [, n, m] = f.q, [x0, x1, b1, b0] = HOLE[f.q[0]].map(k => k / 128), W = (f.l1 - f.l0) / n, H = (f.y1 - f.y0) / m;
      for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
        const p = f.l0 + (i + x0) * W, q = f.l0 + (i + x1) * W, u = f.y0 + (j + 1 - b0) * H, v = f.y0 + (j + 1 - b1) * H, w = Math.min(l1, q) - Math.max(l0, p), h = Math.min(y1, v) - Math.max(y0, u); if (w <= 0 || h <= 0 || w * h < least * (q - p) * (v - u)) continue;
        this.face([[f.a + 0.02, u, p], [f.a + 0.02, u, q], [f.a + 0.02, v, q], [f.a + 0.02, v, p]], [1, 0, 0], f.c, f.lay, undefined, f.t); got = got || f.q[0] === LAY.got;
      }
    }
    return got;
  }
  // Dveře v průčelí; nad vchodem do kostela je kamenný oblouk
  door(l, a, w = 1.2, h = 2.2, c = '#5e3d26') {
    if (this.seal(l - w / 2, l + w / 2, 0, h, a)) this.fine(() => { const k = w / 2 + 0.3, P = (r, y) => [a + 0.035, y, l + r]; this.face([P(-k, 0), P(k, 0), P(k, h), P(k * 0.62, h + w * 0.55), P(0, h + w * 0.95), P(-k * 0.62, h + w * 0.55), P(-k, h)], [1, 0, 0], '#e2ded4'); });
    this.rect('f', l - w / 2, l + w / 2, 0, h, a, c);
  }
  cross(a, l, y, h = 1.4, c = '#d8bd6a') { this.b.beam(a, y, l, a, y + h, l, 0.14, c); this.b.beam(a, y + h * 0.68, l - h * 0.27, a, y + h * 0.68, l + h * 0.27, 0.14, c); }
}
// Díly společné památkám a stavbám měst: hodiny na čtyřech stranách věže, štíhlý jehlan, řada opěrných pilířů.
export const clock = (s, a0, a1, l0, l1, y, r = 1) => s.fine(() => { const a = (a0 + a1) / 2, l = (l0 + l1) / 2; for (const [q, x, at] of [['f', l, a1], ['b', l, a0], ['r', a, l1], ['q', a, l0]]) { s.disc(q, x, y, r, at, '#f7f3e4'); const e = q === 'f' || q === 'r' ? 0.05 : -0.05; s.rect(q, x - 0.08, x + 0.08, y, y + r * 0.8, at + e, '#2c2a28'); s.rect(q, x, x + r * 0.55, y - 0.08, y + 0.08, at + e, '#2c2a28'); } });
export const spike = (s, a, l, r, y, h, c) => s.lathe(a, l, [[r, y], [0.03, y + h]], 4, c, { turn: 0, lay: 0 });
export const butt = (s, a0, a1, n, l, y, c) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + 0.5) / n; for (const k of [1, -1]) s.box(a - 0.35, a + 0.35, k > 0 ? l : -l - 1.1, k > 0 ? l + 1.1 : -l, 0, y, c); } };
// Úzké trojúhelníky (římsy, komíny, dveře, okna; výška do 1 m) z velké dálky nejsou vidět: oddíl MID.
function split(b) {
  const big = [], small = [], p = b.pos, d = b.idx[BASE];
  for (let i = 0; i < b.ni[BASE]; i += 3) {
    const [q, r, s] = [d[i] * 3, d[i + 1] * 3, d[i + 2] * 3], e = (m, n) => [p[m] - p[n], p[m + 1] - p[n + 1], p[m + 2] - p[n + 2]], u = e(r, q), v = e(s, q), w = e(s, r);
    const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]), l = Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(...w)); (area / l < 1 ? small : big).push(d[i], d[i + 1], d[i + 2]);
  }
  return [null, Uint32Array.from(big), b.idx[FINE].slice(0, b.ni[FINE]), Uint32Array.from(small)];
}
// Hotový model ve stejném tvaru jako compile() v model.js (vkládá ho Buf.model).
export function make(fn) {
  const b = work.reset(), s = new Shape(b); b.sec = BASE; fn(s, b); const n = b.n; for (let i = 0; i < n; i++) s.tint[i] = s.tint[i] || 0;
  return { n, pos: b.pos.slice(0, n * 3), nor: b.nor.slice(0, n * 4), col: b.col.slice(0, n * 4), uvl: b.uvl.slice(0, n * 3), idx: split(b), tint: s.tint.slice(0, n), H: s.top };
}
