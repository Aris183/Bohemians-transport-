// ČSD 363 (ES 499.1) „Eso“ v modrém nátěru se žlutým výstražným pruhem.
// Ze stránky řady (cs.wikipedia.org): délka 16 740 mm, uspořádání Bo´Bo´, hranatá skříň s prolisy i na bocích stanovišť, na jednom boku rozsáhlé žaluzie, na druhém čtyři kulatá okna, dva polopantografy.
// BEZ POROVNÁNÍ S FOTKOU: fotografie se zatím nepodařilo stáhnout. Tvar čela, výšky, rozvor, odstíny a výstroj střechy jsou odhad.
import { buildElektro } from './elektro.js';

export const buildCsd363 = (number = '363 001') => buildElektro({
  number, L: 16.74, W: 1.47, EY: 3.5, pow: 5, BC: 8.3, WB: 3.2, R: 0.625, panto: 5.3,
  ROW: [[1.12, 7.62, 7.52], [1.95, 7.86, 7.72], [2.3, 7.86, 7.7], [2.42, 7.8, 7.62], [3.42, 7.3, 7.14], [3.5, 7.28, 7.12], [3.98, 7.08, 7.0]],
  colors: { main: 0x1f4f8f, stripe: 0xe8b416, low: 0x5d646b, roof: 0x868c91 }, bands: [[1.12, 1.35, 'low'], [1.35, 3.5, 'main']], faceBands: [[1.12, 1.35, 'low'], [1.35, 1.7, 'main'], [1.7, 2.1, 'stripe'], [2.1, 3.5, 'main'], [3.5, 3.98, 'main']],
  ribs: [1.42, 2.3, 0.11], cabWin: [6.62, 7.45, 2.5, 3.28, 0.42], door: [5.75, 6.45], screen: [2.46, 3.4, 1.38, 1.3], post: 0.1, topLamp: [3.72, 0], lights: [[1.52, 1.12, 0.46, 0.2, 'lamp']],
  louvres: [-4.6, -3.05, -1.5, 0.05, 1.6, 3.15].map(a => [a, a + 1.45, 2.42, 3.38]), louvreMat: 'main', ports: [-3.9, -1.3, 1.3, 3.9].map(x => [x, 2.9, 0.25]), plateBg: '#c9cdd0', plateFg: '#1b1d20', plateY: 1.86, facePlateY: 1.52, plough: 'low',
  top: [[-1.47, 3.48], [1.47, 3.48], [1.12, 3.98], [-1.12, 3.98]], roofY: 3.98, topW: 1.12, roofEnd: 0.25, boxes: [[-1.7, 1.7, 0.45]],
  roofIn: ({ M, box, cylY, cylX, ins, pipe, both, zb, RY }) => { box(-3.4, 3.4, RY, RY + 0.32, -0.95, 0.95, M.roof); both(s => { for (let i = 0; i < 10; i++) box(-3.3 + i * 0.67, -2.72 + i * 0.67, RY + 0.06, RY + 0.26, ...zb(s, 0.95, 0.97), M.dark); }); for (const x of [-2.4, -0.8, 0.8, 2.4]) { box(x - 0.55, x + 0.55, RY + 0.32, RY + 0.38, -0.6, 0.6, M.roof); cylY(0.4, RY + 0.38, RY + 0.4, x, 0, M.dark, 24); } for (const x of [3.8, -3.8]) ins(x, 0.6, RY); pipe([[5.2, RY + 0.34, 0.6], [3.8, RY + 0.4, 0.6], [3.4, RY + 0.42, 0.7], [-3.4, RY + 0.42, 0.7], [-3.8, RY + 0.4, 0.6], [-5.2, RY + 0.34, 0.6]], 0.02, M.copper); both(s => cylX(0.03, 6.5, 6.95, RY + 0.08, s * 0.5, M.steel, 10, undefined, 0.07)); },
});
