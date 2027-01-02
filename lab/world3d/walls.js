// Co na poli opravdu stojí v cestě: zdi a komíny podniků a domů a kmeny stromů. Bere se to z tvarů, které svět kreslí, takže betonový dvůr průjezdný je.
// Jen dodává tvary řízení (src/drive.js), nic nekreslí.
import { state } from '../../src/state.js';
import { B, SIZE, TILE_M } from '../../src/config.js';
import { industryModel } from '../../src/cabtown.js';
import { setSolids } from '../../src/drive.js';
import { INDS, plantLevel, frontOf } from './objects.js';
import { homeAt } from './houses3d.js';
import { treeSpots, ITEM } from './treespots.js';
import { BUSH } from './grove.js';
import { M } from './land.js';

const codes = new Map(INDS.map(([k, c]) => [c, k])), spots = [];
// Obdélníky podniku v metrech od jeho středu: díly, do kterých auto narazí nárazníkem (ne desky na zemi, ne věci vysoko nad autem).
const cache = new Map();
function plantRects(code, lv) {
  const id = code + '_' + lv; let r = cache.get(id);
  if (!r) cache.set(id, r = industryModel(code, lv).parts.map(p => p.bb.map(v => v * TILE_M)).filter(b => b[5] > 0.5 && b[4] < 1.4));
  return r;
}
function shapesAt(x, y) {
  const b = state.bld[y][x], out = [];
  if (b === B.HOUSE) {
    const o = homeAt(x, y), e = o.md.ext; if (!e || e[0] > e[1]) return null;
    const a = frontOf(x, y, o), c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a)), l0 = o.mirror ? -e[3] : e[2], l1 = o.mirror ? -e[2] : e[3];
    const p = [[e[0], l0], [e[1], l1]].map(([u, v]) => [x + 0.5 + (u * c - v * s) / M, y + 0.5 + (u * s + v * c) / M]);
    out.push({ x0: Math.min(p[0][0], p[1][0]) - 0.5, x1: Math.max(p[0][0], p[1][0]) - 0.5, y0: Math.min(p[0][1], p[1][1]) - 0.5, y1: Math.max(p[0][1], p[1][1]) - 0.5 });
  } else if (b === B.DEPOT) {   // otevřená dílna: pevná je zadní stěna a boky (tvar: cabtown.js)
    const d = state.depots.find(q => q.x === x && q.y === y && !q.rail && !q.air && !q.heli && !q.port); if (!d) return null;
    const [c, s] = [[1, 0], [0, 1], [-1, 0], [0, -1]][d.face >= 0 ? d.face : 1];
    for (const [a0, a1, l0, l1] of [[-5.4, -4.9, -4.4, 4.4], [-5.4, 4.6, 3.9, 4.4], [-5.4, 4.6, -4.4, -3.9]]) { const p = [[a0, l0], [a1, l1]].map(([a, l]) => [x + (a * c - l * s) / M, y + (a * s + l * c) / M]); out.push({ x0: Math.min(p[0][0], p[1][0]), x1: Math.max(p[0][0], p[1][0]), y0: Math.min(p[0][1], p[1][1]), y1: Math.max(p[0][1], p[1][1]) }); }
    return out;
  } else if (b) {
    const key = codes.get(b), o = state.org[y][x]; if (!key || !o || b === B.SANDPIT) return null;   // ostatní stavby: celé pole
    const m = (state.inds[key] || []).find(q => q.x === o.x && q.y === o.y); if (!m) return null;
    const cx = m.x + SIZE[b] / 2, cy = m.y + SIZE[b] / 2;
    for (const r of plantRects(b, plantLevel(b, m))) { const q = { x0: cx + r[0] / M - 0.5, x1: cx + r[1] / M - 0.5, y0: cy + r[2] / M - 0.5, y1: cy + r[3] / M - 0.5 }; if (q.x1 > x - 0.5 && q.x0 < x + 0.5 && q.y1 > y - 0.5 && q.y0 < y + 0.5) out.push(q); }
  }
  treeSpots(spots, x, y, x + 1, y + 1);   // kmeny (keřem se projede)
  for (let i = 0; i < spots.length; i += ITEM) if (spots[i + 6] !== BUSH) out.push({ x: spots[i] / M - 0.5, y: spots[i + 2] / M - 0.5, r: 0.018 + 0.012 * spots[i + 3] });
  return out;
}
setSolids(shapesAt);
