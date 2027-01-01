// ČSD 140 (E 499.0) „Bobina“ v původním modro-krémovém nátěru.
// Ze stránky řady (cs.wikipedia.org, 1. 1. 2027): délka 15 740 mm, uspořádání Bo´Bo´, dvě stanoviště, šest kulatých oken na boku, odporník na střeše mezi sběrači, původní nátěr modro-krémový.
// BEZ POROVNÁNÍ S FOTKOU: tvar čela, okna, rozdělení barev, výšky a rozvor jsou odhad.
import { buildElektro } from './elektro.js';

export const buildCsd140 = (number = 'E499 001') => buildElektro({
  number, L: 15.74, W: 1.47, EY: 3.5, pow: 3.4, BC: 7.9, WB: 3.2, R: 0.625, panto: 4.9,
  ROW: [[1.1, 7.18, 6.86], [1.5, 7.24, 6.9], [2.2, 7.22, 6.86], [2.45, 7.12, 6.78], [3.3, 6.84, 6.5], [3.5, 6.76, 6.4], [3.95, 6.4, 6.1]],
  colors: { blue: 0x27496f, cream: 0xe2d8b8, low: 0x2c3036, roof: 0x8b9094 }, bands: [[1.1, 1.3, 'low'], [1.3, 2.2, 'blue'], [2.2, 3.5, 'cream']], faceBands: [[1.1, 1.3, 'low'], [1.3, 2.2, 'blue'], [2.2, 3.95, 'cream']],
  cabWin: [6.0, 6.62, 2.5, 3.2, 0.1], door: [5.1, 5.78], screen: [2.55, 3.28, 1.15, 1.08], post: 0.16, topLamp: [3.66, 0], lights: [[1.6, 1.0, 0.32, 0.32, 'lamp']],
  louvres: [-4.1, -2.45, -0.8, 0.85, 2.5].map(a => [a, a + 1.5, 2.55, 3.2]), louvreMat: 'cream', ports: [-4.1, -2.46, -0.82, 0.82, 2.46, 4.1].map(x => [x, 2.85, 0.25]), plateBg: '#7a1f1a', plateFg: '#ececea', plateY: 1.8, facePlateY: 1.75, plough: 'low',
  top: [[-1.47, 3.48], [1.47, 3.48], [1.42, 3.82, 1.0, 3.95], [-1.0, 3.95], [-1.42, 3.82, -1.47, 3.48]], roofY: 3.95, topW: 1.05, roofEnd: 0.45, boxes: [[-2.1, -0.2, 0.5], [0.2, 2.0, 0.5]],
  roofIn: ({ M, box, ins, pipe, both, zb, RY }) => { box(-2.9, 2.9, RY + 0.08, RY + 0.46, -0.78, 0.78, M.roof); both(s => { for (let x = -2.8; x < 2.7; x += 0.22) box(x, x + 0.12, RY + 0.13, RY + 0.4, ...zb(s, 0.78, 0.795), M.dark); }); for (const x of [3.6, -3.6]) { ins(x, 0.6, RY); ins(x, -0.6, RY); } pipe([[4.8, RY + 0.34, 0.6], [3.6, RY + 0.36, 0.6], [3.1, RY + 0.36, 0.9], [-3.1, RY + 0.36, 0.9], [-3.6, RY + 0.36, 0.6], [-4.8, RY + 0.34, 0.6]], 0.02, M.copper); },
});
