// Jednosměrná silnice ve 3D: bílé šipky v obou pruzích; dvě vozovky vedle sebe se spojí stejným povrchem, jaký je u zastávek (roadera.js).
// Přerušovaná čára (stejný směr) a svodidla (proti sobě) až od roku s čarami; do té doby mezi protisměrnými zůstane tráva.
import { WAY, twins, wayAt } from '../../src/oneway.js';
import { state } from '../../src/state.js';
import { LAY } from './tex.js';
import { padOf, roadEra } from './roadera.js';
import { M, groundY, roadArms } from './land.js';
const UPN = [0, 1, 0], E = 1e-4, cl = v => Math.max(E, Math.min(1 - E, v)), LANE_M = 1.8;
export function oneway(b, x, y) {
  const w = wayAt(x, y); if (!w || state.bridge[y][x] || state.tunnel[y][x]) return; const [dx, dy] = WAY[w - 1];
  const P = (a, l, h) => { const u = 0.5 + (dx * a - dy * l) / M, v = 0.5 + (dy * a + dx * l) / M; return [(x + u) * M, groundY(x + cl(u), y + cl(v)) + h, (y + v) * M]; };   // a = podél směru jízdy, l = doprava (m)
  const poly = (l, h, c, lay = LAY.plain) => b.poly(l.map(q => P(q[0], q[1], h)), UPN, c, lay), arms = roadArms(x, y);
  if (arms.length === 2 && arms[0][0] === -arms[1][0] && arms[0][1] === -arms[1][1] && !state.bld[y][x] && !state.rail[y][x] && (x + y) % 2 === 0) for (const l of [-LANE_M, LANE_M]) { poly([[-2.2, l - 0.11], [0.5, l - 0.11], [0.5, l + 0.11], [-2.2, l + 0.11]], 0.115, '#e9e7dc'); poly([[0.5, l - 0.5], [2.2, l], [0.5, l + 0.5]], 0.115, '#e9e7dc'); }
  const lined = roadEra() === 2, [pl, pc] = padOf(x, y);
  for (const { d, same } of twins(x, y)) {
    if (!same && !lined) continue;
    const s = d[0] * -dy + d[1] * dx > 0 ? 1 : -1, first = d[0] + d[1] > 0, r = (p, q, h, c, lay) => poly([[-6, s * p], [6, s * p], [6, s * q], [-6, s * q]], h, c, lay);
    if (same) { r(3.05, 6, 0.105, pc, LAY[pl]); if (first && lined) for (const a of [-4.5, 1.5]) poly([[a, s * 5.94], [a + 3, s * 5.94], [a + 3, s * 6], [a, s * 6]], 0.12, '#e8e2bc'); continue; }
    r(3.5, 5.35, 0.105, '#77787a', LAY.asphalt); r(5.35, 6, 0.2, '#a9a79e', LAY.concrete); b.poly([P(-6, s * 5.35, 0.09), P(6, s * 5.35, 0.09), P(6, s * 5.35, 0.2), P(-6, s * 5.35, 0.2)], [dy * s, 0, -dx * s], '#8f8d85', LAY.concrete);
    if (first) { const c = '#c3c7ca'; for (const a of [-4.5, -1.5, 1.5, 4.5]) { const p = P(a, s * 6, 0.2); b.beam(p[0], p[1], p[2], p[0], p[1] + 0.62, p[2], 0.12, '#8d9296'); } const p = P(-6, s * 6, 0.72), q = P(6, s * 6, 0.72); b.beam(...p, ...q, 0.26, c); }
  }
}
