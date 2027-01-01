// Prostorový tvar loděnice a bójky z jednoduchých dílů (cab3d.js): hala, skluz s rozestavěnou lodí a portálový jeřáb nad dokem. Kreslí je 3D krajina (lab/world3d).
import { TILE_M } from './config.js';
import { block, mark, post } from './cab3d.js';
import { DOORS } from './world.js';

const T = TILE_M, cache = new Map(), once = (key, fn) => { let m = cache.get(key); if (!m) cache.set(key, m = fn()); return m; };
const done = (parts, a, l, h) => ({ parts, ha: a / 2 / T, hl: l / 2 / T, H: h / T, shadow: [-a / 2 / T, a / 2 / T, -l / 2 / T, l / 2 / T] });
const Y = '#d8a42a', WOOD = '#8a6a45';
// Souřadnice dílů: a podél břehu, l k vodě (m). [podél břehu, od pevniny k vodě (pole), tvar].
const parts = () => once('yard', () => {
  const hall = block(-6.4, 6.4, -6.8, 6.8, 0, 7.2, '#7d8f9c'), roof = block(-6.9, 6.9, -7.3, 7.3, 7.2, 10.6, '#565d66', { end: '#7d8f9c', ta: [-0.3, 0.3] }); [-4.4, 0, 4.4].forEach(x => { mark(hall, 'left', x - 1.3, x + 1.3, 3, 5.6, '#4a6b7c'); mark(hall, 'right', x - 1.3, x + 1.3, 3, 5.6, '#4a6b7c'); });
  mark(hall, 'right', -4.6, 4.6, 0, 6, '#2c3238'); mark(hall, 'left', -2, 2, 0, 4, '#4d3a2c'); [-3.6, 1.8].forEach(l => { mark(hall, 'front', l, l + 2.6, 3, 5.6, '#4a6b7c'); mark(hall, 'back', l, l + 2.6, 3, 5.6, '#4a6b7c'); });
  // rozestavěná loď na skluzu, přídí k vodě
  const slip = [-1.6, 1.6].map(a => block(a - 0.25, a + 0.25, -8.6, 9.4, 0, 0.5, WOOD)), beds = [-6, -2, 2, 6].map(l => block(-2.4, 2.4, l - 0.3, l + 0.3, 0.5, 1, WOOD)), hull = [block(-1.9, 1.9, -7, 3.6, 1, 3.6, '#a5402f', { ta: [-2.3, 2.3], top: '#7a6a52' }), block(-1.9, 1.9, 3.6, 7.6, 1, 3.6, '#a5402f', { ta: [-2.3, 2.3], tl: [3.6, 8.2], top: '#7a6a52' })], cabin = block(-1.4, 1.4, -5.8, -2.6, 3.6, 5.6, '#e8e2d2', { top: '#cfc8b4' }); mark(cabin, 'right', -1, 1, 4.3, 5.2, '#4a6b7c');
  const props = [-5, 0, 4].flatMap(l => [-1, 1].map(s => block(s * 3.4 - 0.15, s * 3.4 + 0.15, l - 0.15, l + 0.15, 0.1, 3, WOOD, { ta: [s * 2.3 - 0.15, s * 2.3 + 0.15] })));
  return [[1, 1, done([block(-11.9, 11.9, -11.9, 11.9, -0.3, 0.14, '#a39b88')], 24, 24, 0.2)], [1, 1.86, done([block(-12, 12, -1.7, 1.7, -3.2, 0.9, '#8f8a7e', { top: '#c2bcae' })], 24, 3.4, 0.9)],
    [0.56, 0.72, done([hall, roof], 13.8, 14.6, 10.6)], [1.56, 1, done([...slip, ...beds, ...hull, cabin, ...props], 7, 18, 5.6)]];
});
// Portálový jeřáb nad dokem: kolej na nábřeží a na pilotách ve vodě, uprostřed kočka s hákem; mezi nohama je místo pro loď.
const crane = () => once('crane', () => {
  const leg = (a, l, z0) => block(a - 0.35, a + 0.35, l - 0.35, l + 0.35, z0, 13, Y), out = []; for (const a of [-5, 5]) out.push(leg(a, -7, 0.9), leg(a, 6.2, -3), block(a - 0.4, a + 0.4, -8.4, 8, 13, 14, Y));
  out.push(block(-5.4, 5.4, -8.2, -7.4, 13, 13.8, Y), block(-5.4, 5.4, 7, 7.8, 13, 13.8, Y), block(-5, 5, -0.9, 0.9, 14, 14.8, '#c23a2e'), block(-1.2, 1.2, -1.2, 1.2, 14.8, 16, '#6a7076'), block(-0.06, 0.06, -0.06, 0.06, 11.8, 14, '#3a3d40'), block(-0.4, 0.4, -0.3, 0.3, 11.2, 11.8, '#3a3d40'));
  return done([...out, block(-10, 10, 5.4, 7, -0.9, 0.2, WOOD, { top: '#a58a62' }), ...[-9.4, 9.4].map(a => post(a, 6.2, -3, 1.6, 0.35, '#4a3b2c'))], 20, 16.4, 16);
});
// Díly loděnice d (levé horní pole x, y, strana k vodě face, pole doku dock): [x, y (pole), natočení, tvar].
export function yardParts(d) {
  const [dx, dy] = DOORS[d.face], ang = Math.atan2(dy, dx) - Math.PI / 2, at = (u, v, md) => { const w = dx + dy > 0 ? v : 2 - v; return [d.x + (dx ? w : u), d.y + (dx ? u : w), ang, md]; };
  return [...parts().map(q => at(...q)), at((dx ? d.dock.y - d.y : d.dock.x - d.x) + 0.5, 2.45, crane())];
}
// Bójka: červený plovák s bílým pruhem, košem a kuželem nahoře; výška 0 = hladina.
export const buoyModel = () => once('buoy', () => done([
  post(0, 0, -0.7, 0.75, 1.5, '#c8321f', { n: 10, top: '#a82817' }), post(0, 0, 0.75, 1.15, 0.8, '#c8321f', { n: 8 }), ...[[-0.55, -0.55], [0.55, -0.55], [0.55, 0.55], [-0.55, 0.55]].map(([a, l]) => block(a - 0.08, a + 0.08, l - 0.08, l + 0.08, 1.1, 3.1, '#c8321f', { ta: [a * 0.55 - 0.08, a * 0.55 + 0.08], tl: [l * 0.55 - 0.08, l * 0.55 + 0.08] })),
  post(0, 0, 1.75, 2.35, 0.5, '#f4f1e6', { n: 8 }), post(0, 0, 3.1, 4.4, 0.62, '#c8321f', { n: 8, r1: 0.06 })], 3, 3, 4.4));
