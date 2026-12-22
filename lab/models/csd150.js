// ČSD 150 (E 499.2) „Banán“ ve žlutozeleném nátěru.
// Ze stránky řady (cs.wikipedia.org): délka 16 740 mm, uspořádání Bo´Bo´, skříň se dvěma stanovišti, odporník elektrodynamické brzdy na střeše, původní nátěr zelený se žlutou.
// BEZ POROVNÁNÍ S FOTKOU: fotografie se zatím nepodařilo stáhnout. Tvar čela, okna, žaluzie, rozdělení barev, výšky a rozvor jsou odhad.
import { buildElektro } from './elektro.js';

export const buildCsd150 = (number = 'E499 2001') => buildElektro({
  number, L: 16.74, W: 1.48, EY: 3.55, pow: 3.4, BC: 8.3, WB: 3.2, R: 0.625, panto: 5.35,
  ROW: [[1.1, 7.6, 7.44], [1.9, 7.8, 7.6], [2.42, 7.82, 7.6], [2.54, 7.76, 7.52], [3.44, 7.36, 7.12], [3.55, 7.34, 7.1], [4.0, 7.02, 6.9]],
  colors: { green: 0x2f6b3a, yellow: 0xe6c23a, low: 0x4f565c, roof: 0x7f868b }, bands: [[1.1, 1.3, 'low'], [1.3, 1.75, 'green'], [1.75, 2.35, 'yellow'], [2.35, 3.55, 'green']], faceBands: [[1.1, 1.3, 'low'], [1.3, 1.75, 'green'], [1.75, 2.35, 'yellow'], [2.35, 4.0, 'green']],
  ribs: [1.38, 2.36, 0.12], cabWin: [6.7, 7.4, 2.55, 3.3, 0.22], door: [5.8, 6.5], screen: [2.6, 3.42, 1.33, 1.27], post: 0.14, topLamp: [3.75, 0], lights: [[1.55, 1.02, 0.28, 0.28, 'lamp']],
  louvres: [-4.7, -2.75, -0.8, 1.15, 3.1].map(a => [a, a + 1.6, 2.75, 3.4]), louvreMat: 'green', ports: [-4.2, -2.1, 0, 2.1, 4.2].map(x => [x, 3.0, 0.22]), plateBg: '#b3221c', plateFg: '#ececea', plateY: 2.55, facePlateY: 1.52, plough: 'low',
  top: [[-1.48, 3.53], [1.48, 3.53], [1.44, 3.85, 1.0, 4.0], [-1.0, 4.0], [-1.44, 3.85, -1.48, 3.53]], roofY: 4.0, topW: 1.08, roofEnd: 0.3, boxes: [[-2.3, -0.3, 0.5], [0.1, 1.9, 0.5]],
  roofIn: ({ M, box, cylY, cylX, ins, pipe, both, zb, RY }) => { for (const [a, b] of [[-3.3, -0.2], [0.2, 3.3]]) { box(a, b, RY + 0.1, RY + 0.42, -0.8, 0.8, M.roof); both(s => { for (let x = a + 0.1; x < b - 0.1; x += 0.2) box(x, x + 0.11, RY + 0.14, RY + 0.38, ...zb(s, 0.8, 0.815), M.dark); }); for (let x = a + 0.15; x < b - 0.1; x += 0.24) box(x, x + 0.12, RY + 0.42, RY + 0.43, -0.7, 0.7, M.dark); } for (const x of [3.9, -3.9]) { ins(x, 0.6, RY); ins(x, -0.6, RY); } pipe([[5.2, RY + 0.34, 0.6], [3.9, RY + 0.36, 0.6], [3.4, RY + 0.36, 0.92], [-3.4, RY + 0.36, 0.92], [-3.9, RY + 0.36, 0.6], [-5.2, RY + 0.34, 0.6]], 0.02, M.copper); both(s => cylX(0.03, 6.4, 6.85, RY + 0.08, s * 0.55, M.steel, 10, undefined, 0.07)); },
});
