// Prostorový tvar přístavu z jednoduchých dílů (cab3d.js); lodě jsou v boat3d.js. Používá je 3D krajina (lab/world3d) i pohled z kabiny (cabview.js).
import { TILE_M } from './config.js';
import { block, loft, post, deco, mark } from './cab3d.js';
import { DOORS } from './world.js';
export { boatModel } from './boat3d.js';

const T = TILE_M, cache = new Map(), once = (key, fn) => { let m = cache.get(key); if (!m) cache.set(key, m = fn()); return m; };
const done = (parts, a, l, h, extra = {}) => ({ parts, ha: a / 2 / T, hl: l / 2 / T, H: h / T, shadow: [-a / 2 / T, a / 2 / T, -l / 2 / T, l / 2 / T], ...extra });

// Přístav 2×2: [podél břehu, od pevniny k vodě, tvar, plochý]. Osa a je podél břehu, l míří k vodě; rozmístění jako portArt ve 2D. Plochý = podlaha, pohled z kabiny ji vynechá.
const parts = () => once('port', () => {
  const ware = block(-7.2, 7.2, -4.8, 4.8, 0, 6.2, '#b0634a'), hut = block(-2.4, 2.4, -3.2, 3.2, 0, 4.3, '#e8dcb8'), S = ['left', 'right'];
  S.forEach(s => { [-4.6, 0, 4.6].forEach(x => mark(ware, s, x - 1.3, x + 1.3, 0, 4, '#4d3a2c')); deco(ware, s, 0, 1, 0.8, 0.87, '#e6dcc4'); mark(hut, s, -1.8, -0.4, 1.5, 3.2, '#5a7f92'); mark(hut, s, 0.6, 1.8, 0, 3, '#5a4030'); }); ['front', 'back'].forEach(s => { mark(hut, s, -2.2, -0.5, 1.5, 3.2, '#4a6b7c'); mark(hut, s, 0.5, 2.2, 1.5, 3.2, '#4a6b7c'); });
  const roof = block(-7.6, 7.6, -5.3, 5.3, 6.2, 10.6, '#5c626b', { end: '#a85c45', tl: [0, 0] }), Y = '#d8a42a', bolls = [-10.6, -3.6, 3.6, 10.6].map(a => post(a, 3.6, 0.9, 1.7, 0.35, '#2c2e31'));
  const legs = [[-1.3, -1.3], [1.3, -1.3], [1.3, 1.3], [-1.3, 1.3]].map(([a, l]) => block(a - 0.18, a + 0.18, l - 0.18, l + 0.18, 1.8, 10.5, Y, { ta: [a * 0.45 - 0.15, a * 0.45 + 0.15], tl: [l * 0.45 - 0.15, l * 0.45 + 0.15] }));
  const jib = loft(-2, [[-0.4, 12.4], [-0.4, 13], [0.4, 13], [0.4, 12.4]], 8, [[1.6, 17.4], [1.6, 17.8], [2, 17.8], [2, 17.4]], Y);   // rameno šikmo podél břehu a nad vodu
  return [[1, 0.6, done([block(-11.9, 11.9, -7.2, 7.2, -0.3, 0.14, '#aba38f')], 24, 14.4, 0.2), 1], [1, 1.6, done([block(-12, 12, -4.8, 4.8, -3.2, 0.9, '#8f8a7e', { top: '#c2bcae' }), ...bolls], 24, 9.6, 1.7), 1],
    [0.7, 0.52, done([ware, roof], 15, 10.6, 10.6)], [1.68, 0.47, done([hut, block(-2.9, 2.9, -3.7, 3.7, 4.3, 5.1, '#a85a44', { bottom: true })], 5.8, 7.4, 5.1)],
    [1.46, 1.5, done([block(-1.7, 1.7, -1.7, 1.7, 0.9, 1.9, '#6a7076'), ...legs, block(-1.3, 1.3, -1.1, 1.1, 10.4, 12.9, '#c23a2e'), jib, block(7.7, 7.8, 1.7, 1.8, 10, 17.4, '#3a3d40'), block(7.3, 8.2, 1.3, 2.2, 9.2, 10, '#3a3d40')], 10, 4, 17.8)],
    [0.42, 1.36, done([block(-1.5, 1.5, -1.4, 1.4, 0.9, 3.2, '#b0803f'), block(-1.1, 0.7, -0.9, 0.9, 3.2, 4.8, '#96683a')], 3, 2.8, 4.8)]];
});
// Díly přístavu st na mapě: [x, y (pole), natočení, tvar, plochý].
export function portParts(st) { const [dx, dy] = DOORS[st.face], ang = Math.atan2(dy, dx) - Math.PI / 2; return parts().map(([u, v, md, flat]) => { const w = dx + dy > 0 ? v : 2 - v; return [st.x + (dx ? w : u), st.y + (dx ? u : w), ang, md, !!flat]; }); }
