// Poškozené a opravované domy a kostely (kapitola 2 příběhu, src/raids.js) a krátery v lese. Žádné nové modely: Ruin je stejný stavitel jako Shape, jen místo celé střechy udělá krov a okna vybije;
// Repair nechá dům celý a obstaví ho lešením. Podoby domů v houses3d.js o tom nevědí.
import { Shape, make } from './shapes.js';
import { LAY } from './tex.js';
import { M, groundY } from './land.js';
import { yearOf } from '../../src/eras.js';
import { state } from '../../src/state.js';

const BEAM = '#5a4230', DARK = '#1d1a18', SOOT = '#3a3330', BRICK = ['#a5583f', '#8f4a36', '#b8694c'], rnd = n => { const v = Math.sin(n * 91.7) * 43758.5453; return v - Math.floor(v); };
const HOLES = { [LAY.fac]: [26, 102, 15, 118], [LAY.got]: [44, 98, 8, 122], [LAY.pan]: [15, 113, 30, 97], [LAY.band]: [4, 124, 34, 92] };   // kde má dílek průčelí okno (viz shapes.js)
class Ruin extends Shape {
  constructor(b) { super(b); this.seed = 1; this.eave = 99; this.ext = [9, -9, 9, -9]; }
  r() { return rnd(this.seed++); }
  walls(a0, a1, l0, l1, y0, y1, c, o = {}) {
    super.walls(a0, a1, l0, l1, y0, y1, c, o); const e = this.ext; if (y0 < 1) { e[0] = Math.min(e[0], a0); e[1] = Math.max(e[1], a1); e[2] = Math.min(e[2], l0); e[3] = Math.max(e[3], l1); } if (o.ta || o.tl) return;
    const side = (q, P, len) => { if (!q || !HOLES[q[0]]) return; const [x0, x1, t0, t1] = HOLES[q[0]].map(k => k / 128), W = len / q[1], H = (y1 - y0) / q[2]; for (let j = 0; j < q[2]; j++) for (let i = 0; i < q[1]; i++) {
      const u0 = (i + x0) * W, u1 = (i + x1) * W, v0 = y0 + (j + 1 - t1) * H, v1 = y0 + (j + 1 - t0) * H, k = this.r(); P(u0, u1, v0, v1, k < 0.24 ? '#7a5f42' : DARK); if (k > 0.62) P(u0 + 0.1, u1 - 0.1, v1, Math.min(y1, v1 + 0.9), SOOT); } };   // prkna, tma, saze nad oknem
    const f = (a, s, w) => (u0, u1, v0, v1, k) => this.face([[a + s * 0.04, v0, l0 + u0], [a + s * 0.04, v0, l0 + u1], [a + s * 0.04, v1, l0 + u1], [a + s * 0.04, v1, l0 + u0]], [s, 0, 0], k), g = (l, s) => (u0, u1, v0, v1, k) => this.face([[a0 + u0, v0, l + s * 0.04], [a0 + u1, v0, l + s * 0.04], [a0 + u1, v1, l + s * 0.04], [a0 + u0, v1, l + s * 0.04]], [0, 0, s], k), skip = o.skip || '';
    if (!skip.includes('f')) side(o.f, f(a1, 1), l1 - l0); if (!skip.includes('b')) side(o.b, f(a0, -1), l1 - l0); if (!skip.includes('s')) { side(o.s, g(l1, 1), a1 - a0); side(o.s2 || o.s, g(l0, -1), a1 - a0); }
    if (o.top && y0 > 1 && a1 - a0 > 4) { const a = a0 + (a1 - a0) * 0.3, l = l0 + (l1 - l0) * 0.55; this.face([[a, y1 + 0.05, l], [a + 2.6, y1 + 0.05, l - 0.6], [a + 3.1, y1 + 0.05, l + 1.7], [a + 1, y1 + 0.05, l + 2.6], [a - 0.5, y1 + 0.05, l + 1.4]], [0, 1, 0], DARK); }   // plochá střecha: propadlý kus
  }
  // Komín nad propadlou střechou stojí od půdy
  box(a0, a1, l0, l1, y0, y1, c, o) { if (y0 > this.eave && a1 - a0 < 0.8 && l1 - l0 < 0.8) y0 = this.eave; super.box(a0, a1, l0, l1, y0, y1, c, o); }
  // Sedlová střecha: krytina zbyla jen na kousku, jinde je krov
  gable(a0, a1, l0, l1, y, r, dir, c, wall, o = {}) {
    const along = dir === 'l', s0 = along ? l0 : a0, s1 = along ? l1 : a1, d0 = along ? a0 : l0, d1 = along ? a1 : l1, m = (d0 + d1) / 2, P = (s, d, h) => along ? [d, h, s] : [s, h, d], cut = s0 + (s1 - s0) * (0.32 + this.r() * 0.16); this.eave = Math.min(this.eave, y);
    super.gable(...(along ? [a0, a1, l0, cut] : [a0, cut, l0, l1]), y, r, dir, c, wall, { ...o, front: true }); if (!(o.front === false && !along)) this.face([P(s1, d0, y), P(s1, d1, y), P(s1, m + (d1 - d0) * 0.18, y + r * 0.62), P(s1, m - (d1 - d0) * 0.1, y + r * 0.5)], along ? [0, 0, 1] : [1, 0, 0], wall, LAY.plaster, undefined, 1);
    this.face([P(cut, d0, y), P(s1, d0, y), P(s1, d1, y), P(cut, d1, y)], [0, 1, 0], DARK); this.rafters(P, cut, s1, d0, d1, m, y, r);
  }
  rafters(P, s0, s1, d0, d1, m, y, r) {
    const n = Math.max(2, Math.round((s1 - s0) / 1.3)); for (let i = 1; i <= n; i++) { const s = s0 + (s1 - s0) * i / n - 0.15, k = this.r(), top = k < 0.3 ? 0.55 : 1; for (const d of [d0, d1]) if (this.r() > 0.12) this.b.beam(...P(s, d, y), ...P(s, d + (m - d) * top, y + r * top), 0.2, BEAM); this.b.beam(...P(s, d0, y + 0.1), ...P(s, d1, y + 0.1), 0.18, BEAM); }
    this.b.beam(...P(s0, m, y + r), ...P(s0 + (s1 - s0) * 0.72, m, y + r), 0.22, BEAM); for (let i = this.tint.length; i < this.b.n; i++) this.tint[i] = 0;
  }
  // Valbová střecha: zbyla jen zadní strana, zbytek krov
  hip(a0, a1, l0, l1, y, r, rl, dir, c, o = {}) {
    this.eave = Math.min(this.eave, y); const am = (a0 + a1) / 2, lm = (l0 + l1) / 2, h = dir === 'l' ? rl / 2 : 0.6; this.face([[a0, y + 0.02, l0], [a1, y + 0.02, l0], [a1, y + 0.02, l1], [a0, y + 0.02, l1]], [0, 1, 0], DARK);
    for (const q of [1, -1]) this.face([[a0 - 0.3, y, l0 - 0.3], [a0 - 0.3, y, lm + 0.6], [am, y + r, lm + 0.2], [am, y + r, lm - h]], [-q, 0.3 * q, 0], c, LAY.roof); this.face([[a0 - 0.3, y, l0 - 0.3], [a1 + 0.3, y, l0 - 0.3], [am, y + r, lm - h]], [0, 0.3, -1], c, LAY.roof);
    this.rafters((s, d, k) => [d, k, s], lm - h, l1, a0, a1, am, y, r * 0.96);
  }
  // Helmice věže: zbyl okraj a zkroucené trámy
  lathe(a, l, prof, n, c, o = {}) {
    const [r, y] = prof[0]; if (y < 8) return super.lathe(a, l, prof, n, c, o); const h = Math.min(6, (prof[prof.length - 1][1] - y) * 0.55); super.lathe(a, l, [[r, y], [r * 0.93, y + 0.9], [0.02, y + 0.7, DARK]], n, c, o);
    for (let i = 0; i < 6; i++) { const t = i / 6 * 6.283, k = 0.5 + this.r() * 0.5; this.b.beam(a + Math.cos(t) * r * 0.8, y + 0.5, l + Math.sin(t) * r * 0.8, a + Math.cos(t) * r * 0.8 * (1 - k * 0.8), y + h * k, l + Math.sin(t) * r * 0.8 * (1 - k * 0.8), 0.2, BEAM); }
  }
  cross() {}
  // Sutiny u paty domu
  rubble() { const [a0, a1, l0, l1] = this.ext; for (const [a, l, r] of [[a1 + 0.3, l0 + 1.6, 1.2], [(a0 + a1) / 2, l1 + 0.2, 1.3], [a0, l0 + (l1 - l0) * 0.6, 1.1]]) { const L = Math.max(-4.7, Math.min(4.7, l)), A = Math.max(-4.7, Math.min(4.7, a)); super.lathe(A, L, [[r, 0], [r * 0.6, 0.45], [0.02, 0.8]], 6, BRICK[Math.floor(this.r() * 3)], { turn: this.r() }); super.lathe(A + 0.5, L - 0.8, [[r * 0.6, 0], [0.02, 0.5]], 5, '#8d8478', { turn: this.r() }); this.b.beam(A - 0.8, 0.2, L, A + 0.9, 0.9, L + 0.7, 0.16, BEAM); } }
}
class Repair extends Shape {
  constructor(b) { super(b); this.ext = [9, -9, 9, -9]; this.wall = 0; }
  walls(a0, a1, l0, l1, y0, y1, c, o) { super.walls(a0, a1, l0, l1, y0, y1, c, o); if (y1 - y0 < 2) return; const e = this.ext; if (y0 < 1) { e[0] = Math.min(e[0], a0); e[1] = Math.max(e[1], a1); e[2] = Math.min(e[2], l0); e[3] = Math.max(e[3], l1); } this.wall = Math.max(this.wall, y1); }
  scaffold() {
    const [a0, a1, l0, l1] = this.ext, P = '#c9a06a', H = Math.min(15, this.wall), n = Math.max(2, Math.round((l1 - l0) / 2.6)); for (const [w, s] of [[a1, 1], [a0, -1]]) { const a = w + s * 0.75, F = w + s * 0.2; for (let i = 0; i <= n; i++) { const l = l0 + (l1 - l0) * i / n; this.b.beam(a, 0, l, a, H + 1.1, l, 0.16, P); } for (let y = 2.3; y < H + 0.5; y += 2.6) { this.box(Math.min(a, F), Math.max(a, F), l0 - 0.2, l1 + 0.2, y - 0.14, y, '#b98d58'); this.b.beam(a, y + 0.95, l0, a, y + 0.95, l1, 0.1, P); } this.b.beam(a, 0.2, l0, a, Math.min(H, 7), l0 + (l1 - l0) * 0.6, 0.1, P); }
    super.box(4.3, 5.4, -5.2, -3.6, 0, 0.9, BRICK[0]); super.box(4.4, 5.3, -3.2, -0.8, 0, 0.5, P);
  }
}
export const TINT = [0.8, 0.76, 0.73];   // začouzené zdi
export const ruin = fn => make((_, b) => { const s = new Ruin(b); fn(s); s.rubble(); for (let i = 0; i < b.n; i++) s.tint[i] = s.tint[i] || 0; Object.assign(_, { tint: s.tint, top: s.top }); });
export const repair = fn => make((_, b) => { const s = new Repair(b); fn(s); s.scaffold(); for (let i = 0; i < b.n; i++) s.tint[i] = s.tint[i] || 0; Object.assign(_, { tint: s.tint, top: s.top }); });

// Kráter po bombě: val hlíny a důlek. Za války holá hlína, od roku 1950 zarostlý.
const holes = new Map(), hole = green => { let m = holes.get(green); if (!m) holes.set(green, m = make(s => { const [r, d, w] = green ? ['#6d8a4a', '#5a7440', '#4c5f3a'] : ['#7b6146', '#5f4a36', '#3f3227']; s.lathe(0, 0, [[4, -0.1], [2.9, 0.55, r], [2.5, 0.5, d], [1.1, 0.1, w], [0.02, 0.06, w]], 12, r, { lay: LAY.plain }); })); return m; };
export const oldPits = () => yearOf(state.day, state.startYear) >= 1950;
export function pit(b, x, y) { const h = rnd(x * 7 + y * 13), k = rnd(x + y * 3), u = x + 0.4 + h * 0.2, v = y + 0.4 + k * 0.2; b.model(hole(oldPits()), u * M, groundY(u, v), v * M, h * 6, null, false); }
