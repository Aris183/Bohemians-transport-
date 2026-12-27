// Chodníky v centru měst (sidewalk.js říká kde): dlažba od asfaltu až k domům, s obrubníkem. Zakrývají krajnici silnice.
import { twins } from '../../src/oneway.js';
import { FINE, MID } from './buf.js';
import { LAY } from './tex.js';
import { M, groundY, roadArms } from './land.js';
const IN = 3.54 / M, H = 0.21, LOW = 0.08, TONE = '#c4bfb2', KERB = '#9b978c', UPN = [0, 1, 0], E = 1e-4;   // kde končí asfalt (od osy, v polích), výška chodníku, spodek obrubníku (m)
export function pavement(b, x, y) {
  const arms = roadArms(x, y), open = (u, v) => arms.some(a => a[0] === u && a[1] === v), cl = v => Math.max(E, Math.min(1 - E, v)), P = (u, v, h = H) => [(x + 0.5 + u) * M, groundY(x + cl(0.5 + u), y + cl(0.5 + v)) + h, (y + 0.5 + v) * M];
  // Z velké dálky se chodník nekreslí, obrubník jen zblízka: na velké mapě by to byly desetitisíce trojúhelníků, které nejsou vidět.
  const part = (sec, l, n, c) => { const s = b.sec; b.sec = sec; b.poly(l, n, c, LAY.concrete); b.sec = s; }, top = l => part(MID, l.map(q => P(q[0], q[1])), UPN, TONE), kerb = (p, q, nx, ny) => part(FINE, [P(p[0], p[1], LOW), P(q[0], q[1], LOW), P(q[0], q[1]), P(p[0], p[1])], [nx, 0, ny], KERB);
  const [p, q] = arms; if (arms.length === 2 && p[0] * q[0] + p[1] * q[1] === 0) {   // ostrá zatáčka: vnitřní roh a pás kolem vnějšího oblouku
    const cx = (p[0] + q[0]) / 2, cy = (p[1] + q[1]) / 2, n = 6, at = (i, r) => { const t = i / n * Math.PI / 2, u = -q[0] * Math.cos(t) - p[0] * Math.sin(t), v = -q[1] * Math.cos(t) - p[1] * Math.sin(t); return [cx + u * r, cy + v * r, u, v]; }, r0 = 0.5 - IN, r1 = 0.5 + IN;
    top([[cx, cy], ...Array.from({ length: n + 1 }, (_, i) => at(i, r0))]);
    for (let i = 0; i < n; i++) {
      const a = at(i, r0), c = at(i + 1, r0), d = at(i, r1), e = at(i + 1, r1), far = k => { const t = k / n * Math.PI / 2; return at(k, 1 / Math.max(Math.cos(t), Math.sin(t))); }; kerb(a, c, a[2] + c[2], a[3] + c[3]); kerb(d, e, -d[2] - e[2], -d[3] - e[3]); top([d, e, far(i + 1), far(i)]);
    }
    return;
  }
  const tw = twins(x, y), off = (u, v) => tw.some(t => (t.d[0] && t.d[0] === u) || (t.d[1] && t.d[1] === v));   // vedle je druhá vozovka: chodník jen na vnější straně
  for (const su of [1, -1]) for (const sv of [1, -1]) {   // čtyři rohy pole
    if (off(su, sv)) continue;
    const cut = open(su, 0) && open(0, sv), k = 0.075, a = [su * IN, sv * IN]; if (cut) { const l = [[su * (IN + k), sv * IN], [su * (IN + k * 0.3), sv * (IN + k * 0.3)], [su * IN, sv * (IN + k)]]; top([l[0], [su * 0.5, sv * IN], [su * 0.5, sv * 0.5], [su * IN, sv * 0.5], l[2], l[1]]); kerb(l[0], l[1], -su, -sv); kerb(l[1], l[2], -su, -sv); } else top([a, [su * 0.5, sv * IN], [su * 0.5, sv * 0.5], [su * IN, sv * 0.5]]);
    if (open(su, 0)) kerb([su * (cut ? IN + k : IN), sv * IN], [su * 0.5, sv * IN], 0, -sv); if (open(0, sv)) kerb([su * IN, sv * (cut ? IN + k : IN)], [su * IN, sv * 0.5], -su, 0);
  }
  for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!open(u, v) && !off(u, v)) { const l = u ? [[u * IN, -IN], [u * 0.5, -IN], [u * 0.5, IN], [u * IN, IN]] : [[-IN, v * IN], [-IN, v * 0.5], [IN, v * 0.5], [IN, v * IN]]; top(l); kerb(l[0], l[3], -u, -v); }
}
