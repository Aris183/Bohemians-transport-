// Podniky pro Test 3D. Tvary se nepíšou podruhé: popisy budov v metrech jsou v src/factoryart.js (PLANTS) a tahle stavebnice z nich místo obrázku postaví tělesa.
// Každá stěna, střecha a dvůr dostane kousek jedné společné textury, do kterého se domaluje přesně to, co ve 2D (cihly, okna, vrata); šambrány, římsy a pilíře navíc vystupují ven.
// Celý podnik je proto jen jedno těleso + dvůr (dvě volání grafiky). Osy: X = x mapy, Z = y mapy, Y = nahoru, počátek uprostřed pozemku.
import { THREE, mat } from './common.js';
import { build, plantOf } from '../../src/factoryart.js';
import { SIZE } from '../../src/config.js';

const PX = 16 * Math.SQRT2 / 12, EL = PX;   // pixelů mapy na metr do stran
const nop = () => NOP, NOP = new Proxy({}, { get: () => nop, set: () => true });   // plátno, které nic nekreslí (první průchod jen měří)
const C = new THREE.Color(), memo = new Map();
function rgb(c) {   // barva z 2D popisu ('#…' nebo 'rgb(…)') → lineární složky pro 3D
  let o = memo.get(c); if (o) return o; const n = c[0] === '#' ? null : c.match(/[\d.]+/g); if (n) C.setRGB(n[0] / 255, n[1] / 255, n[2] / 255, THREE.SRGBColorSpace); else C.set(c); memo.set(c, o = [C.r, C.g, C.b]); return o;
}
const mix = (a, k) => a.map(v => v * k), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const ATLAS = 2048, PAD = 3, WHITE = [1, 1, 1];

class Kit {
  constructor(mx, my, size) { this.mx = mx; this.my = my; this.size = size; this.none = NOP; this.res = 8; this.lift = 0; this.reg = []; this.pass = 0; this.start(); }
  start() { this.i = 0; this.cur = null; this.sd = 5; this.pos = []; this.nor = []; this.uv = []; this.col = []; }
  rnd() { return (this.sd = this.sd * 16807 % 2147483647) / 2147483647; }
  rr(a, b) { return a + (b - a) * this.rnd(); }
  at(p) { return [p[0] - this.mx, p[2] + this.lift, p[1] - this.my]; }   // metry podniku → 3D

  // ---- textura: po prvním průchodu se plochy srovnají do jednoho obrázku ----
  pack() {
    const L = this.reg.map((r, i) => ({ r, i })).filter(q => q.r).sort((a, b) => b.r.h - a.r.h), area = L.reduce((s, q) => s + q.r.w * q.r.h, 0) + this.size ** 2 * 0.5; let S = Math.min(17, Math.sqrt(ATLAS * ATLAS * 0.95 / Math.max(1, area))), W, H;
    for (; ; S *= 0.94) { let x = 8, y = 0, row = 0; W = area * S * S < 9e5 ? 1024 : ATLAS; const G = this.size ? Math.ceil(this.size * S * 0.7) : 0; let ok = G < W; this.ground = { X: 8, Y: PAD, s: S * 0.7, w: this.size, h: this.size, a0: 0, b0: 0, flat: true }; if (G) { x = G + 16; row = 0; }
      // dvůr je vlevo nahoře, ostatní v řadách vpravo od něj a pak pod ním
      for (const { r } of L) { const w = Math.ceil(r.w * S) + 2 * PAD, h = Math.ceil(r.h * S) + 2 * PAD; if (w > W - 16) { ok = false; break; } if (x + w > W) { y += row; row = 0; x = y < G + 2 * PAD ? G + 16 : 8; if (x + w > W) { y = G + 2 * PAD; x = 8; } } r.X = x + PAD; r.Y = y + PAD; r.s = S; x += w; row = Math.max(row, h); if (y + row > W) { ok = false; break; } }
      if (ok) { H = Math.max(y + row, G + 2 * PAD); break; } }
    H = Math.min(W, Math.ceil(H / 128) * 128);
    this.cv = document.createElement('canvas'); this.cv.width = W; this.cv.height = H; this.g = this.cv.getContext('2d'); this.g.fillStyle = '#fff'; this.g.fillRect(0, 0, 6, 6); this.res = Math.max(4, Math.round(S)); this.pass = 1; this.start();
  }
  region(r) { const g = this.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(r.X - PAD, r.Y - PAD, r.w * r.s + 2 * PAD, r.h * r.s + 2 * PAD); g.clip(); if (r.flat) g.setTransform(r.s, 0, 0, r.s, r.X, r.Y); else g.setTransform(r.s, 0, 0, -r.s, r.X - r.a0 * r.s, r.Y + (r.b0 + r.h) * r.s); return g; }
  tex(r, a, b) { return [(r.X + (a - r.a0) * r.s) / this.cv.width, 1 - (r.flat ? r.Y + b * r.s : r.Y + (r.b0 + r.h - b) * r.s) / this.cv.height]; }

  // ---- trojúhelníky ----
  tri(a, b, c, n, col = WHITE, ua, ub, uc) {   // n = směr ven, nebo tři normály vrcholů
    const f = cross(sub(b, a), sub(c, a)); if (Math.hypot(...f) < 1e-7) return; const m = Array.isArray(n && n[0]) ? n : null, o = m ? m[0] : n || f; if (dot(f, o) < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; if (m) n = [m[0], m[2], m[1]]; }
    const N = m ? n : (q => [q, q, q])(norm(n || f)); this.pos.push(...a, ...b, ...c); this.nor.push(...N[0], ...N[1], ...N[2]); for (let i = 0; i < 3; i++) { const k = 1.2 - 0.4 * Math.max(0, N[i][1]); this.col.push(col[0] * k, col[1] * k, col[2] * k); }   // střechy a dvůr dostávají moc světla, stěny málo (srovnané podle 2D)
    const w = [3 / this.cv.width, 1 - 3 / this.cv.height]; this.uv.push(...(ua || w), ...(ub || w), ...(uc || w));
  }
  quad(a, b, c, d, n, col, ua, ub, uc, ud) { this.tri(a, b, c, n, col, ua, ub, uc); this.tri(a, c, d, n && Array.isArray(n[0]) ? [n[0], n[2], n[3]] : n, col, ua, uc, ud); }

  // ---- rovinné plochy (stěny, střechy) ----
  open(o, u, v) { const i = this.i++, flat = o[2] < 0.05 && !u[2] && !v[2] && this.size, q = this.cur = { i, o, u, v, T: [], R: [], flat };
    if (!this.pass) return NOP; if (flat) { const g = this.region(this.ground); g.transform(u[0], u[1], v[0], v[1], o[0], o[1]); return g; }
    q.r = this.reg[i]; return q.r ? this.region(q.r) : NOP; }
  face(pts, g, fill) { const q = this.cur; if (!q || q.flat || q.pts) return; q.pts = pts;
    if (!this.pass) { const a = pts.map(p => p[0]), b = pts.map(p => p[1]), a0 = Math.min(...a), b0 = Math.min(...b); this.reg[q.i] = { a0, b0, w: Math.max(...a) - a0, h: Math.max(...b) - b0 }; return; }
    const r = q.r; g.fillStyle = fill; g.fillRect(r.a0 - 1, r.b0 - 1, r.w + 2, r.h + 2); for (let i = 2; i < pts.length; i++) q.T.push([[...pts[0], 0], [...pts[i - 1], 0], [...pts[i], 0], [0, 0, 1]]); }
  close() { const q = this.cur; this.cur = null; if (!this.pass) return q; if (q.flat || q.r) this.g.restore(); this.cur = q; for (const r of q.R) this.lump(...r); this.cur = null; if (q.r) this.emit(q, q.o, q.u, q.v); return q; }
  basis(o, u, v, mirror) { const d = p => [p[0], p[2], p[1]], U = d(u), V = d(v); let N = norm(cross(U, V)); if (N[1] < -0.001) N = mix(N, -1); if (mirror) N = mix(N, -1); const O = this.at(o); return { N, w: (a, b, c) => [0, 1, 2].map(i => O[i] + a * U[i] + b * V[i] + c * N[i]), n: n => [0, 1, 2].map(i => n[0] * U[i] + n[1] * V[i] + n[2] * N[i]) }; }
  emit(q, o, u, v, mirror) { const B = this.basis(o, u, v, mirror); q.B = q.B || B; for (const [a, b, c, n, fix] of q.T) { const t = p => this.tex(q.r, ...(fix || p)); this.tri(B.w(...a), B.w(...b), B.w(...c), B.n(n), WHITE, t(a), t(b), t(c)); } }
  again(q, o, u, v, mirror) { if (this.pass && q && q.r) this.emit(q, o, u, v, mirror); }   // odvrácená strana budovy: stejná stěna na jiném místě
  put(a, b, c, d, n, fix) { const T = this.cur.T; T.push([a, b, c, n, fix], [a, c, d, n, fix]); }
  raise(...r) { if (this.pass && this.cur && this.cur.r) this.cur.R.push(r); }   // pás na stěně [podél, výška, šířka, výška pásu, vystouplost]
  hole(a, b, w, h) { const q = this.cur, A = a + w, B = b + h, cut = ([x, y, p, t, d]) => { if (x >= A || x + p <= a || y >= B || y + t <= b) return [[x, y, p, t, d]]; return [[x, y, a - x, t, d], [A, y, x + p - A, t, d], [Math.max(x, a), B, Math.min(x + p, A) - Math.max(x, a), y + t - B, d]].filter(r => r[2] > 0.05 && r[3] > 0.05); }; q.R = q.R.flatMap(cut); }   // okno nebo vrata přeruší pilíř a podezdívku
  lump(a, b, w, h, d) { const A = a + w, B = b + h, m = 0.04; this.put([a, b, d], [A, b, d], [A, B, d], [a, B, d], [0, 0, 1]);   // vystupující pás (římsa, pilíř, parapet)
    this.put([a, b, 0], [a, B, 0], [a, B, d], [a, b, d], [-1, 0, 0], [a + m, b + h / 2]); this.put([A, b, 0], [A, B, 0], [A, B, d], [A, b, d], [1, 0, 0], [A - m, b + h / 2]); this.put([a, B, 0], [A, B, 0], [A, B, d], [a, B, d], [0, 1, 0], [a + w / 2, B - m]); this.put([a, b, 0], [A, b, 0], [A, b, d], [a, b, d], [0, -1, 0], [a + w / 2, b + m]); }
  frame(o, i, d) { if (!this.pass || !this.cur || !this.cur.r) return;   // rám okna nebo vrat: vystupuje, sklo zůstává vzadu
    this.hole(...o);
    const P = ([a, b, w, h, R]) => { const p = [[a, b], [a + w, b]]; if (!R) return [...p, [a + w, b + h], [a, b + h]]; const t = b + h, y = t - R, m = a + w / 2, q = (x0, y0, x1, y1, x2, y2, k) => [(1 - k) ** 2 * x0 + 2 * k * (1 - k) * x1 + k * k * x2, (1 - k) ** 2 * y0 + 2 * k * (1 - k) * y1 + k * k * y2]; for (const k of [0, 0.5, 1]) p.push(q(a + w, y, a + w, t, m, t, k)); for (const k of [0.5, 1]) p.push(q(m, t, a, t, a, y, k)); return p; };
    const O = P(o), I = P(i), n = O.length; for (let k = 0; k < n; k++) { const l = (k + 1) % n, a = O[k], b = O[l], c = I[l], e = I[k], f = [(a[0] + b[0] + c[0] + e[0]) / 4, (a[1] + b[1] + c[1] + e[1]) / 4]; this.put([...a, d], [...b, d], [...c, d], [...e, d], [0, 0, 1]); const s = (p, q, z) => this.put([...p, 0], [...q, 0], [...q, d], [...p, d], [z * (q[1] - p[1]), -z * (q[0] - p[0]), 0], f); s(a, b, 1); s(e, c, -1); } }
  slab(list, t, c) { if (!this.pass) return; const col = rgb(c); for (const q of list) if (q && q.r) { const P = q.pts, B = q.B, n = P.length; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; this.quad(B.w(...a, 0), B.w(...b, 0), B.w(...b, -t), B.w(...a, -t), B.n([b[1] - a[1], a[0] - b[0], 0]), col); if (i > 1) this.tri(B.w(...P[0], -t), B.w(...P[i - 1], -t), B.w(...a, -t), mix(B.N, -1), mix(col, 0.6)); } } }   // tloušťka střechy

  // ---- tělesa jedné barvy ----
  hexa(p, c, top) { const f = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], m = [0, 1, 2].map(i => p.reduce((s, q) => s + q[i], 0) / 8), out = (...k) => sub(mix(k.map(i => p[i]).reduce((a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]), 0.25), m); for (const k of f) this.side(k.map(i => p[i]), out(...k), c); if (top !== null) this.side([4, 5, 6, 7].map(i => p[i]), out(4, 5, 6, 7), top || c); this.side([0, 1, 2, 3].map(i => p[i]), out(0, 1, 2, 3), c); }
  side([a, b, c, d], o, col) { let n = cross(sub(b, a), sub(c, a)); if (Math.hypot(...n) < 1e-9) n = o; if (dot(n, o) < 0) n = mix(n, -1); this.quad(a, b, c, d, n, col); }
  box(x, y, w, d, z, h, c, top) { if (!this.pass) return; const p = [z, z + h].flatMap(e => [[x, y, e], [x + w, y, e], [x + w, y + d, e], [x, y + d, e]].map(q => this.at(q))); this.hexa(p, rgb(c), top === null ? null : rgb(top || c)); }
  bar(p, q, c, w = 0.3) { if (!this.pass) return; const a = this.at(p), b = this.at(q), D = norm(sub(b, a)), S = Math.abs(D[1]) > 0.95 ? [1, 0, 0] : norm(cross(D, [0, 1, 0])), T = cross(S, D), h = Math.max(0.03, w * 0.42), col = rgb(c), e = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [0, 1, 2].map(k => (S[k] * i + T[k] * j) * h)), add = (u, v) => [u[0] + v[0], u[1] + v[1], u[2] + v[2]];
    for (let i = 0; i < 4; i++) { const f = e[i], g = e[(i + 1) % 4]; this.quad(add(a, f), add(b, f), add(b, g), add(a, g), add(f, g), col); } if (w > 0.4) { this.quad(...e.map(v => add(b, v)), D, col); this.quad(...e.map(v => add(a, v)), mix(D, -1), col); } }
  line(a, b, c, w) { if (!this.pass || !a.p || /,\.[0-3]\d*\)$/.test(c)) return; if (b.p) this.bar(a.p, b.p, c, Math.max(0.06, w / 1.6)); else if (Math.abs(a[0] - b[0]) < 0.01) this.bar(a.p, [a.p[0], a.p[1], a.p[2] + (a[1] - b[1]) / 1.667], c, w / 1.6); }
  sheet(p, c) { if (!this.pass) return; const q = p.map(v => this.at(v)), n = cross(sub(q[1], q[0]), sub(q[2], q[0])); this.quad(...q, n, rgb(c)); this.quad(...q, mix(n, -1), mix(rgb(c), 0.7)); }
  // rotační těleso: prof = [[poloměr, výška], …]; T = plocha textury (polovina obvodu, druhá je zrcadlově)
  turn(x, y, z, prof, col, seg, T, flat) { const O = this.at([x, y, z]), c = typeof col === 'function' ? col : () => col, P = (i, k) => { const a = i / seg * Math.PI * 2; return [O[0] + Math.cos(a) * prof[k][0], O[1] + prof[k][1], O[2] + Math.sin(a) * prof[k][0]]; };
    for (let k = 0; k + 1 < prof.length; k++) { const dr = prof[k][0] - prof[k + 1][0], dh = prof[k + 1][1] - prof[k][1], n = i => { const a = i / seg * Math.PI * 2; return norm([Math.cos(a) * dh, dr, Math.sin(a) * dh]); }, half = seg / 2, t = (i, k) => { const j = i <= half ? i : seg - i; return this.tex(T, j / half * T.w, prof[k][1]); };
      for (let i = 0; i < seg; i++) { const N = flat ? n(i + 0.5) : [n(i), n(i + 1), n(i + 1), n(i)]; this.quad(P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1), N, c(i, k), ...(T ? [t(i, k), t(i + 1, k), t(i + 1, k + 1), t(i, k + 1)] : [])); } } }
  disc(x, y, z, r, c, seg, r0 = 0, up = 1) { const O = this.at([x, y, z]), P = (a, q) => [O[0] + Math.cos(a) * q, O[1], O[2] + Math.sin(a) * q]; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2; if (r0) this.quad(P(a, r0), P(a, r), P(b, r), P(b, r0), [0, up, 0], c); else this.tri(O, P(a, r), P(b, r), [0, up, 0], c); } }
  cyl(x, y, z, h, r0, r1, c, o = {}) {
    const R = o.prof ? q => o.prof(q) / EL : q => r0 + (r1 - r0) * q, big = Math.max(r0, r1), seg = big < 0.6 ? 8 : big < 1.2 ? 14 : big < 3 ? 24 : 36, skin = o.rows && big > 0.5 && h > 0.8, i = skin ? this.i++ : -1, W = Math.PI * big;
    if (!this.pass) { if (skin) this.reg[i] = { a0: 0, b0: 0, w: W, h }; return; }
    let T = null; const col = rgb(c); if (skin) { T = this.reg[i]; this.skin(this.region(T), W, h, c, o); this.g.restore(); }
    const n = o.prof ? 14 : 1, P = []; for (let k = 0; k <= n; k++) P.push([R(k / n), h * k / n]); this.turn(x, y, z, P, T ? WHITE : col, seg, T);
    if (o.top !== null) { const r = R(1), t = rgb(o.top || c); if (o.hole) { const q = r * 0.74, D = typeof o.hole === 'string' && h < 3 ? 0.2 : Math.min(h * 0.6, r * 1.6), k = typeof o.hole === 'string' ? rgb(o.hole) : rgb('#14110f'); this.disc(x, y, z + h, r, t, seg, q); const O = this.at([x, y, z + h]); for (let i = 0; i < seg; i++) { const e = a => [O[0] + Math.cos(a) * q, O[2] + Math.sin(a) * q], a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2, [u, v] = [e(a), e(b)]; this.quad([u[0], O[1], u[1]], [v[0], O[1], v[1]], [v[0], O[1] - D, v[1]], [u[0], O[1] - D, u[1]], [-Math.cos(a), 0, -Math.sin(a)], mix(t, 0.35)); } this.disc(x, y, z + h - D, q, k, seg); } else this.disc(x, y, z + h, r, t, seg); }
    if (o.after) o.after(0, 0, q => R(q) * EL);
  }
  skin(g, W, h, c, o) {   // plášť komínu, nádrže nebo věže: cihly nebo plechy se spárami
    const n = c.slice(1).match(/../g).map(v => parseInt(v, 16)), tone = k => 'rgb(' + n.map(v => Math.min(255, Math.round(v * k))).join(',') + ')', bar = (a, b, w, d, f) => { g.fillStyle = f; g.fillRect(a, b, w, d); }; bar(-1, -1, W + 2, h + 2, c);
    if (o.rows <= 0.8) { const H = 0.42, w = 0.9; for (let j = 0; j * H < h; j++) { for (let a = -(j % 2) * w / 2; a < W; a += w) bar(a, j * H, w, H, tone(this.rr(0.86, 1.14))); bar(0, j * H, W, 0.06, 'rgba(20,10,8,.35)'); } }
    else { for (let b = o.rows; b < h - 0.1; b += o.rows) { bar(0, b, W, 0.09, 'rgba(15,10,8,' + (n[1] > 150 ? 0.2 : 0.4) + ')'); bar(0, b + 0.09, W, 0.07, 'rgba(255,240,225,.2)'); } for (let i = 0; i < W * 1.5; i++) { const a = this.rnd() * W, d = this.rr(0.6, 0.4 * h); bar(a, this.rnd() * (h - d), this.rr(0.08, 0.3), d, 'rgba(60,40,30,.08)'); } }
    for (let i = 1; i < (o.joints || 0) * 1; i++) bar(W * i / o.joints, 0, 0.07, h, 'rgba(15,12,12,.28)');
    (o.bands || []).forEach(([a, b, f]) => { bar(0, a, W, b - a, f); bar(0, a - 0.08, W, 0.08, 'rgba(0,0,0,.35)'); });
    if (o.soot) { const q = g.createLinearGradient(0, h, 0, h - o.soot); q.addColorStop(0, 'rgba(15,12,12,.65)'); q.addColorStop(1, 'rgba(15,12,12,0)'); g.fillStyle = q; g.fillRect(0, h - o.soot, W, o.soot); }
  }
  cone(x, y, z, h, r, c, o = {}) { if (!this.pass) return; const col = rgb(c), seg = o.ribs ? Math.max(12, o.ribs * 2) : r < 1 ? 10 : 20; this.turn(x, y, z, [[r, 0], [0, h]], i => mix(col, o.ribs && i % 2 ? 0.78 : 0.95), seg, null, !!o.ribs); this.disc(x, y, z, r, mix(col, 0.5), seg, 0, -1); }
  dome(x, y, z, r, h, c) { if (!this.pass) return; const P = []; for (let i = 0; i <= 6; i++) P.push([r * Math.cos(i * Math.PI / 12), h * Math.sin(i * Math.PI / 12)]); this.turn(x, y, z, P, rgb(c), 24); }
  blob(x, y, z, r, c, k = 1) {   // kus uhlí, kámen, trs listí: nepravidelný osmistěn
    const O = this.at([x, y, z]), a = this.rnd() * 3, v = [[Math.cos(a), 0, Math.sin(a)], [0, k, 0], [-Math.sin(a), 0, Math.cos(a)], [-Math.cos(a), 0, -Math.sin(a)], [0, -k, 0], [Math.sin(a), 0, -Math.cos(a)]].map(p => { const s = r * this.rr(0.7, 1.25); return [O[0] + p[0] * s, O[1] + p[1] * s, O[2] + p[2] * s]; });
    for (const i of [0, 3]) for (const j of [1, 4]) for (const l of [2, 5]) { const m = mix([0, 1, 2].map(q => v[i][q] + v[j][q] + v[l][q]), 1 / 3); this.tri(v[i], v[j], v[l], this.flat(v[i], v[j], v[l], sub(m, O)), c); } }
  flat(a, b, c, o) { const n = cross(sub(b, a), sub(c, a)); return dot(n, o) < 0 ? mix(n, -1) : n; }
  heap(x, y, rx, ry, h, cols, lump = 0.45, sd = 7, z0 = 0) {
    if (!this.pass) return; this.sd = sd * 131 + 17; const L = cols.map(rgb), N = 30, K = 8, R = [], tone = t => { t = Math.max(0, Math.min(1.99, t)); const i = t | 0; return L[i].map((v, k) => v + (L[i + 1][k] - v) * (t - i)); }, pick = (a, b) => tone(this.rr(a, b)), f = (a, q) => [x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, z0 + h * Math.max(0, Math.cos(Math.min(1, q) * 1.5708)) ** 1.15];
    const side = (i, c) => { const a = (i + 0.5) / N * 6.2832; return mix(c, 1 + 0.45 * (Math.sin(a) - Math.cos(a)) * Math.SQRT1_2); };   // strana ke slunci světlejší, odvrácená tmavší jako ve 2D
    const nm = (a, q) => norm([Math.cos(a) * h / rx * 1.4 * Math.min(1, q * 2), 1, Math.sin(a) * h / ry * 1.4 * Math.min(1, q * 2)]);
    for (let k = 0; k <= K; k++) R.push(Array.from({ length: N }, (_, i) => { const a = i / N * 6.2832, q = k / K * (k === K ? this.rr(0.95, 1.06) : 1), p = f(a, q), e = k && k < K ? Math.min(0.12, h * 0.05) : 0; return { p: this.at([p[0] + this.rr(-e, e), p[1] + this.rr(-e, e), p[2] + this.rr(-e, e)]), n: nm(a, q) }; }));
    for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { const a = R[k][i], b = R[k][(i + 1) % N], c = R[k + 1][(i + 1) % N], d = R[k + 1][i]; if (k) this.tri(a.p, b.p, c.p, [a.n, b.n, c.n], side(i, pick(0.55, 1.15))); this.tri(a.p, c.p, d.p, [a.n, c.n, d.n], side(i, pick(0.55, 1.15))); }
    const n = Math.min(900, 40 + rx * ry * 30); for (let i = 0; i < n; i++) { const p = f(this.rnd() * 6.2832, Math.sqrt(this.rnd()) * 1.03); this.blob(...p, lump * this.rr(0.16, 0.44), pick(0.1, 1.7), 0.7); }
    for (let i = 0; i < 20 && !z0; i++) { const a = this.rnd() * 6.2832, q = this.rr(1.03, 1.2); this.blob(x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q, 0.05, lump * this.rr(0.15, 0.35), pick(0.3, 1.6), 0.7); }
  }
  tube(p, q, r, c, seg, cap) { const a = this.at(p), b = this.at(q), D = norm(sub(b, a)), S = Math.abs(D[1]) > 0.95 ? [1, 0, 0] : norm(cross(D, [0, 1, 0])), T = cross(S, D), e = i => { const t = i / seg * 6.2832; return [0, 1, 2].map(k => S[k] * Math.cos(t) + T[k] * Math.sin(t)); }, on = (o, n, s) => [o[0] + n[0] * s, o[1] + n[1] * s, o[2] + n[2] * s];
    for (let i = 0; i < seg; i++) { const m = e(i), n = e(i + 1); this.quad(on(a, m, r), on(b, m, r), on(b, n, r), on(a, n, r), [m, m, n, n], c); for (const [o, d] of [[a, -1], [b, 1]]) { const N = mix(D, d); if (cap) { this.quad(on(o, m, r), on(o, n, r), on(o, n, r * 0.84), on(o, m, r * 0.84), N, c); this.tri(o, on(o, m, r * 0.84), on(o, n, r * 0.84), N, i % 2 ? cap : mix(cap, 0.93)); } else this.tri(o, on(o, m, r), on(o, n, r), N, c); } } }
  log(p, q, r, c) { if (this.pass) this.tube(p, q, r, mix(rgb(c), 0.72), 9, mix(rgb('#dcb27a'), 1.7)); }
  wheel(x, y, z, r, gauge) { if (this.pass) for (const s of [-1, 1]) this.tube([x, y + s * gauge / 2 - 0.06, z], [x, y + s * gauge / 2 + 0.06, z], r, rgb('#2a2726'), 12); }
  spokes(x, y, z, r) { if (!this.pass) return; const p = (a, q) => [x + Math.cos(a) * q, y, z + Math.sin(a) * q]; for (let i = 0; i < 12; i++) this.bar(p(i * 0.5236, r), p((i + 1) * 0.5236, r), '#4a3422', 0.16); for (let i = 0; i < 5; i++) this.bar(p(i * 0.628, r), p(i * 0.628 + 3.1416, r), '#6b4e34', 0.1); }
  sack(x, y, z, c) { if (!this.pass) return; const P = []; for (let i = 0; i <= 5; i++) { const a = -1.5708 + i * 0.6283; P.push([Math.cos(a) * 0.56, 0.36 + Math.sin(a) * 0.36]); } this.turn(x, y, z, P, mix(rgb(c), this.rr(0.85, 1.05)), 8); }
  planks(x, y, L, ax, h, c) { if (!this.pass) return; const X = ax === 'x', b = (a, w, z, t, d, s, k) => X ? this.box(x + a, y + s, w, d, z, t, k) : this.box(x + s, y + a, d, w, z, t, k), col = k => { const n = c.slice(1).match(/../g).map(v => Math.round(parseInt(v, 16) * k)); return 'rgb(' + n + ')'; };
    for (let a = 0, i = 0; a < L - 0.1; a += 0.42, i++) b(a, Math.min(0.27, L - a), 0.1, h - 0.2, 0.05, 0, col(i % 3 ? 0.9 : 1.05)); for (const z of [0.3, 0.78]) b(0, L, h * z - 0.06, 0.12, 0.06, 0.05, col(0.6)); const n = Math.max(1, Math.round(L / 3)); for (let i = 0; i <= n; i++) b(L * i / n - 0.11, 0.22, 0, h + 0.15, 0.22, -0.05, col(0.62)); }   // stejné rozteče jako ve 2D: laťky po 0,42 m, sloupky po 3 m
  bush(x, y, r) { if (!this.pass) return; this.sd = Math.round(x * 31 + y * 7) + 11; const G = ['#38662f', '#4d8240', '#5f9449', '#6fa556'].map(rgb), n = Math.round(50 + 40 * r); for (let i = 0; i < n; i++) { const u = this.rnd(), a = i * 2.4, s = Math.sqrt(1 - u * u) * r * 1.05, z = r * (0.1 + u * 1.25); this.blob(x + Math.cos(a) * s, y + Math.sin(a) * s, z, r * this.rr(0.2, 0.36), G[Math.min(3, (u * 2.4 + this.rnd() * 1.4) | 0)], 0.8); } }
  rough(sd, amp) { const q = this.cur, r = q && q.r; if (!this.pass || !r) return; this.sd = sd * 97 + 3; const U = Math.max(2, Math.round(r.w / 1.3)), V = Math.max(2, Math.round(r.h / 1.15)), P = [];   // rovnou plochu změní na hrbolatou, malovaný obrázek zůstává
    for (let j = 0; j <= V; j++) P.push(Array.from({ length: U + 1 }, (_, i) => { const e = i && j && i < U && j < V, z = -amp * this.rnd() ** 1.5; return [r.a0 + r.w * i / U + (e ? this.rr(-0.4, 0.4) : 0), r.b0 + r.h * j / V + (e ? this.rr(-0.35, 0.35) : 0), e ? z : 0]; }));
    q.T = []; const add = (a, b, c) => { const n = cross(sub(b, a), sub(c, a)); q.T.push([a, b, c, n[2] < 0 ? mix(n, -1) : n]); }; for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const [a, b, c, e] = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]]; if ((i + j) % 2) { add(a, b, c); add(a, c, e); } else { add(a, b, e); add(b, c, e); } } }
  scree(x, y, w, d, sd) { if (!this.pass) return; this.sd = sd * 57 + 11; const C = ['#a39c8d', '#8f8879', '#b5ae9f', '#7e776a'].map(rgb); for (let i = 0; i < (w + d) * 1.4; i++) { const s = this.rnd() < w / (w + d); this.blob(s ? x + this.rnd() * w : x + w + this.rr(0, 1), s ? y + d + this.rr(0, 1) : y + this.rnd() * d, 0.15, this.rr(0.15, 0.5), C[i % 4], 0.8); } }   // suť pod stěnou
  vault(x, y, w, d, t, h) { if (!this.pass) return; const p = q => [x - 0.4 + (w + 0.8) * q, t + h * Math.sin(Math.PI * (0.12 + 0.76 * q)) - h * 0.37]; for (let i = 0; i < 10; i++) { const a = p(i / 10), b = p((i + 1) / 10); this.sheet([[a[0], y + d + 0.6, a[1]], [b[0], y + d + 0.6, b[1]], [b[0], y - 0.6, b[1]], [a[0], y - 0.6, a[1]]], i % 2 ? '#85705f' : '#8d7867'); } }
  walk(x, y, z, r) { if (!this.pass) return; this.disc(x, y, z, r, rgb('#4b4744'), 28, r - 1.1); this.disc(x, y, z - 0.12, r, rgb('#2c2a28'), 28, r - 1.1, -1); const p = (i, h) => [x + Math.cos(i * 0.2618) * r, y + Math.sin(i * 0.2618) * r, z + h]; for (let i = 0; i < 24; i++) { this.bar(p(i, 0), p(i, 1.1), '#696c6e', 0.1); for (const h of [0.55, 1.1]) this.bar(p(i, h), p(i + 1, h), '#696c6e', 0.1); } }   // lávka se zábradlím
  stilts(x, y, z, r, h) { if (!this.pass) return; this.turn(x, y, z, [[r * 0.86, 0], [r * 0.86, h]], rgb('#2f3132'), 28); const p = (a, q, e) => [x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, z + e]; for (let i = 0; i < 22; i++) for (const s of [-0.14, 0.14]) this.bar(p(i * 0.2856, 1.02, 0), p(i * 0.2856 + s, 0.97, h), '#b9b6ac', 0.3); }   // šikmé nohy chladicí věže
  plate(x, y, z, R, a, w, h, d, c) { const D = [Math.cos(a), Math.sin(a)], t = [-D[1], D[0]], O = [x + D[0] * R, y + D[1] * R], P = [-1, 1], e = (s, q, k) => this.at([O[0] + t[0] * w / 2 * s + D[0] * k, O[1] + t[1] * w / 2 * s + D[1] * k, z + q]); this.hexa([...P.map(s => e(s, 0, -0.4)), ...P.slice().reverse().map(s => e(s, 0, d)), ...P.map(s => e(s, h, -0.4)), ...P.slice().reverse().map(s => e(s, h, d))], rgb(c)); }
  port(x, y, z, R, a, w, h, c, sur, arch) { if (!this.pass) return; const q = Math.atan2(Math.sin(a) - Math.cos(a), Math.cos(a) + Math.sin(a)); this.plate(x, y, z - 0.1, R, q, w + 0.5, h + 0.5, 0.1, sur); if (arch) this.plate(x, y, z + h + 0.2, R - 0.05, q, w * 0.6, arch + 0.15, 0.13, sur); this.plate(x, y, z + 0.1, R, q, w, h, 0.14, c); if (c !== '#5b4630') { this.plate(x, y, z + 0.1, R, q, 0.09, h, 0.18, '#e4dcc8'); this.plate(x, y, z + h * 0.55, R, q, w, 0.09, 0.18, '#e4dcc8'); } }   // okno nebo dveře v kulaté stěně
  gauge(x, y, z, R, q) { if (!this.pass) return; const a = 1.05; this.plate(x, y, z, R, a, 1.2, 4.2, 0.12, '#2f373c'); this.plate(x, y, z + 0.2, R, a, 0.8, 3.8, 0.16, '#eceadf'); if (q) this.plate(x, y, z + 0.2, R, a, 0.8, 3.8 * q, 0.2, '#2f7fb8'); this.plate(x, y, z + 0.1 + 3.8 * q, R, a, 1.2, 0.22, 0.26, '#c0392b'); }   // vodoznak
  stook(x, y, r) { if (!this.pass) return; this.sd = Math.round(x * 13 + y) + 5; const S = ['#cda54c', '#d8b25a', '#c19a42', '#e2c068'].map(rgb); this.turn(x, y, 0, [[r * 0.92, 0], [r * 1.02, r * 0.5], [r, r * 0.95], [r * 0.72, r * 1.35], [r * 0.38, r * 1.75], [0, r * 2.05]], (i, k) => mix(S[(i * 7 + k * 3) % 4], 0.92 + 0.1 * (i % 2)), 26); for (let i = 0; i < 150; i++) { const u = this.rnd(), a = this.rnd() * 6.28, q = r * (u < 0.46 ? 1.02 : 1.02 - (u - 0.46) * 1.75), z = r * 2 * u, p = (k, e) => [x + Math.cos(a + k) * q * 1.02, y + Math.sin(a + k) * q * 1.02, Math.max(0.1, z + e)]; this.bar(p(0, 0), p(0.12, -0.7), i % 3 ? '#e8cc7c' : '#a37c34', 0.08); } this.bar([x, y, r * 2], [x, y, r * 2 + 0.8], '#7a5838', 0.14); }   // stoh slámy

  // ---- hotový model ----
  mesh() {
    const g = new THREE.Group(), t = new THREE.CanvasTexture(this.cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.onUpdate = () => { this.cv.width = this.cv.height = 1; }; const geo = (p, n, u, c) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); if (c) q.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return q; };
    const m = new THREE.Mesh(geo(this.pos, this.nor, this.uv, this.col), new THREE.MeshLambertMaterial({ color: 0xe4e4e4, map: t, vertexColors: true })); m.castShadow = m.receiveShadow = true; g.add(m);
    if (this.size) { const s = this.size / 2, r = this.ground, [u0, v0] = this.tex(r, 0, 0), [u1, v1] = this.tex(r, r.w, r.h), y = 0.03, G = new THREE.Mesh(geo([-s, y, -s, -s, y, s, s, y, s, -s, y, -s, s, y, s, s, y, -s], Array(6).fill([0, 1, 0]).flat(), [u0, v0, u0, v1, u1, v1, u0, v0, u1, v1, u1, v0]), mat(0xb8b8b8, 0.95, 0, { map: t, transparent: true, depthWrite: false })); G.receiveShadow = true; g.add(G); }
    g.userData.free = () => { t.dispose(); g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); };   // plátno s texturou se uvolní hned po nahrání do grafiky (onUpdate)
    return { group: g, tris: this.pos.length / 9 + (this.size ? 2 : 0), update() {} };
  }
}
export function make(mx, my, size, fn) { const k = new Kit(mx, my, size); build(k, () => fn(k)); k.pack(); build(k, () => fn(k)); return k.mesh(); }   // první průchod změří plochy, druhý maluje a staví

// Budovy a dvůr podniku na úrovni lv.
export function buildPlant(code, lv) {
  const P = plantOf(code), n = SIZE[code], m = make(n * 6, n * 6, n * 12, () => { P.ground(lv); P.body(lv); });
  return Object.assign(m, { half: (n * 16 + (P.right || 16)) / PX, up: (n * 8 + P.up) / PX + 1, down: n * 8 / PX + 1.5, reach: n * 12 * 0.74 + 8 });
}
// Zásoby na dvoře (samostatný malý obrázek); fn a box jsou z popisu podniku.
export function buildStock(fn, [x, y, w, d, h]) {
  const m = make(x + w / 2, y + d / 2, 0, fn), r = (w + d) / 2 * Math.SQRT1_2; return Object.assign(m, { half: r + 2.5, up: r / 2 + h + 3, down: r / 2 + 2, reach: Math.max(13, r + 6) });
}
