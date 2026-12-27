// Plocha zastávky u cesty: vjezd se od silnice rozšiřuje, kolem je chodník s obrubníkem. Mezi poli téže plochy chodník není.
import { state } from '../../src/state.js';
import { FINE, MID } from './buf.js';
import { LAY } from './tex.js';
import { M, groundY, roadArms } from './land.js';
const IN = 3.54 / M, W = 0.85 / M, DEEP = 2.4 / M, H = 0.15, TONE = '#bdb8aa', KERB = '#9b978c', LINE = '#ece9df';   // půlka vozovky, šířka chodníku, délka rozšíření (v polích); výška chodníku (m)
export function apron(b, x, y) {
  const g = groundY(x + 0.5, y + 0.5), P = (p, h) => [(x + 0.5 + p[0]) * M, g + h, (y + 0.5 + p[1]) * M], arms = roadArms(x, y), was = b.sec;
  const kind = (u, v) => arms.some(a => a[0] === u && a[1] === v) ? (state.road[y + v][x + u] ? 'road' : 'yard') : 'edge';
  const slab = (l, p, q) => {   // l = obrys, p–q = hrana k vozovce
    b.sec = MID; b.poly(l.map(o => P(o, H)), [0, 1, 0], TONE, LAY.concrete); const nx = -(q[1] - p[1]), ny = q[0] - p[0], n = Math.hypot(nx, ny) || 1, cx = l.reduce((s, o) => s + o[0], 0) / l.length, cy = l.reduce((s, o) => s + o[1], 0) / l.length, s = (nx * (p[0] - cx) + ny * (p[1] - cy)) > 0 ? 1 / n : -1 / n, k = [nx * s, ny * s];
    b.sec = FINE; b.poly([P(p, 0), P(q, 0), P(q, H), P(p, H)], [k[0], 0, k[1]], KERB, LAY.concrete);
    const o = (e, d) => [e[0] + k[0] * d / M, e[1] + k[1] * d / M]; b.poly([P(o(p, 0.12), 0.03), P(o(q, 0.12), 0.03), P(o(q, 0.27), 0.03), P(o(p, 0.27), 0.03)], [0, 1, 0], LINE, LAY.plain);
  };
  for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const me = kind(u, v), at = (o, t) => u ? [u * o, t] : [t, v * o]; if (me === 'yard') continue;
    const near = s => u ? kind(0, s) : kind(s, 0);
    if (me === 'road') { for (const s of [1, -1]) { const i = near(s) === 'edge' ? 0.5 - W : 0.5; slab([at(0.5, s * IN), at(0.5, s * 0.5), at(0.5 - DEEP, s * 0.5), at(0.5 - DEEP, s * i)], at(0.5, s * IN), at(0.5 - DEEP, s * i)); } continue; }
    const end = s => { const n = near(s); return s * (n === 'road' ? 0.5 - DEEP : n === 'edge' && v ? 0.5 - W : 0.5); }, a = end(-1), c = end(1);
    slab([at(0.5, a), at(0.5, c), at(0.5 - W, c), at(0.5 - W, a)], at(0.5 - W, a), at(0.5 - W, c));
  }
  b.sec = was;
}
