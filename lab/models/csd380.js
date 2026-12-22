// Řada 380 (Škoda 109E) – čtyřsystémová elektrická lokomotiva s oblým aerodynamickým čelem, modrý nátěr.
// Ze stránky řady (cs.wikipedia.org): délka 18 000 mm, šířka 3 080 mm, výška se staženými sběrači 3 905 mm, kola 1 250 mm, rozvor podvozku 2 500 mm.
// BEZ POROVNÁNÍ S FOTKOU: fotografie se zatím nepodařilo stáhnout. Tvar čela, okna, rozdělení barev a výstroj střechy jsou odhad. Bez nápisů a znaků dopravce.
import { buildElektro } from './elektro.js';

export const buildCsd380 = (number = '380 001') => buildElektro({
  number, L: 18, W: 1.54, EY: 3.2, pow: 2.3, BC: 8.7, WB: 2.5, R: 0.625, panto: 5.6,
  ROW: [[1.0, 8.1, 7.75], [1.35, 8.42, 7.95], [1.75, 8.52, 8.0], [2.15, 8.44, 7.92], [2.35, 8.3, 7.8], [3.2, 7.52, 7.18], [3.42, 7.24, 6.95], [3.55, 6.95, 6.7]],
  colors: { blue: 0x1d3f8c, light: 0x5fa9dc, low: 0x3b4046, roof: 0xc9cdd1 }, bands: [[1.0, 1.25, 'low'], [1.25, 2.55, 'blue'], [2.55, 3.2, 'light']].map(b => b), faceBands: [[1.0, 1.25, 'low'], [1.25, 2.3, 'blue'], [2.3, 3.55, 'light']],
  ribs: null, cabWin: [6.55, 7.25, 2.56, 3.05, 0.3], door: [5.65, 6.35], screen: [2.4, 3.17, 1.32, 1.24], post: 0.02, topLamp: [3.38, 0], lights: [[1.72, 1.08, 0.5, 0.2, 'lamp']],
  louvres: [], louvreMat: 'blue', ports: [], plateBg: '#1d3f8c', plateFg: '#f0f0ee', plateY: 1.8, facePlateY: 1.45, plough: 'low',
  top: [[-1.54, 3.18], [1.54, 3.18], [1.5, 3.5, 1.2, 3.55], [-1.2, 3.55], [-1.5, 3.5, -1.54, 3.18]], roofY: 3.55, topW: 1.22, roofEnd: 0.8, boxes: [[-2.1, 2.1, 0.35]],
  roofIn: ({ M, box, cylY, cylX, ins, pipe, both, zb, RY }) => { both(s => { box(-6.5, 6.5, RY - 0.12, RY + 0.32, ...zb(s, 1.3, 1.36), M.roof); for (let i = 0; i < 8; i++) box(-3.4 + i * 0.86, -2.7 + i * 0.86, RY - 0.02, RY + 0.24, ...zb(s, 1.36, 1.37), M.dark); }); for (const x of [-2.7, -0.9, 0.9, 2.7]) { box(x - 0.75, x + 0.75, RY, RY + 0.24, -0.9, 0.9, M.roof); cylY(0.42, RY + 0.24, RY + 0.26, x, 0, M.dark, 24); } for (const x of [4.1, -4.1]) ins(x, 0.6, RY); pipe([[5.2, RY + 0.34, 0.6], [4.1, RY + 0.33, 0.6], [3.6, RY + 0.33, 1.05], [-3.6, RY + 0.33, 1.05], [-4.1, RY + 0.33, 0.6], [-5.2, RY + 0.34, 0.6]], 0.02, M.copper); },
});
