// Skutečné podloubí: oblouky na pilířích, za nimi chodba hluboká 2 m se stropem, dlažbou a výkladci v zadní stěně. Stín do ní vrhá slunce samo, tmavší odstín stěn ho doplní i bez stínů.
import { LAY } from './tex.js';
const K = [0.3827, 0.7071, 0.9239];   // body oblouku (22,5°, 45°, 67,5°)
const dim = (c, k) => { const n = parseInt(c.slice(1), 16); return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, '0')).join(''); };
// Průčelí v rovině a = a1 od l0 do l1, výška h, n oblouků, c = barva domu. Přízemí domu má končit o DEEP dřív. Sousední domy v řadě na sebe navazují, takže se podloubím dá projít.
export const DEEP = 2;
export function arcade(s, a1, l0, l1, h, n, c, trim = '#f3eee2') {
  const W = (l1 - l0) / n, pier = Math.min(0.42, W * 0.16), T = 0.55, a2 = a1 - T, dark = dim(c, 0.62);
  for (let i = 0; i < n; i++) {
    const m = l0 + W * (i + 0.5), r = W / 2 - pier, y0 = Math.max(1.2, h - 0.45 - r * 0.9), ry = h - 0.45 - y0, arc = []; for (const [u, v] of [[-1, 0], [-K[2], K[0]], [-K[1], K[1]], [-K[0], K[2]], [0, 1], [K[0], K[2]], [K[1], K[1]], [K[2], K[0]], [1, 0]]) arc.push([m + u * r, y0 + v * ry]);
    for (const [p, q] of [[l0 + W * i, m - r], [m + r, l0 + W * (i + 1)]]) s.face([[a1, 0, p], [a1, 0, q], [a1, h, q], [a1, h, p]], [1, 0, 0], c, LAY.plaster, undefined, 1);
    for (let k = 0; k < 8; k++) { const [p, u] = arc[k], [q, v] = arc[k + 1]; s.face([[a1, u, p], [a1, v, q], [a1, h, q], [a1, h, p]], [1, 0, 0], c, LAY.plaster, undefined, 1); s.face([[a1, u, p], [a1, v, q], [a2, v, q], [a2, u, p]], [0, -0.6, m - (p + q) / 2], dark, LAY.plaster, undefined, 1); }
    for (const g of [-1, 1]) s.face([[a1, 0, m + g * r], [a2, 0, m + g * r], [a2, y0, m + g * r], [a1, y0, m + g * r]], [0, 0, -g], dark, LAY.plaster, undefined, 1);
    s.fine(() => { for (let k = 0; k < 8; k++) { const [p, u] = arc[k], [q, v] = arc[k + 1], o = ([e, f]) => [m + (e - m) * 1.13, y0 + (f - y0) * 1.13]; const [P, U] = o(arc[k]), [Q, V] = o(arc[k + 1]); s.face([[a1 + 0.04, u, p], [a1 + 0.04, v, q], [a1 + 0.04, V, Q], [a1 + 0.04, U, P]], [1, 0, 0], trim); } for (const g of [-1, 1]) { const e = m + g * (r + pier / 2); s.box(a2, a1 + 0.08, e - pier / 2 - 0.02, e + pier / 2 + 0.02, y0 - 0.12, y0 + 0.08, trim); } });
  }
  s.face([[a1 - DEEP, h - 0.02, l0], [a1, h - 0.02, l0], [a1, h - 0.02, l1], [a1 - DEEP, h - 0.02, l1]], [0, -1, 0], dim(c, 0.5), LAY.plaster, undefined, 1);
  s.face([[a1 - DEEP, 0.07, l0], [a1 + 0.1, 0.07, l0], [a1 + 0.1, 0.07, l1], [a1 - DEEP, 0.07, l1]], [0, 1, 0], '#a49c8c', LAY.stone); for (const [l, g] of [[l0, -1], [l1, 1]]) s.face([[a2, 0, l], [a1, 0, l], [a1, h, l], [a2, h, l]], [0, 0, g], c, LAY.plaster, undefined, 1);   // na koncích je chodba otevřená
}
export const shade = c => dim(c, 0.78);
