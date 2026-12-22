// Řada 380 (Škoda 109E) – čtyřsystémová elektrická lokomotiva, modrostříbrný nátěr prototypu.
// Předloha: fotografie stroje 380.002-6 (cs.wikipedia.org, soubor „380.002-6 Škoda 109E 1.jpg“; v projektu není). Nápisy a znaky jsou vynechané.
// Ze stránky: délka 18 000 mm, šířka 3 080 mm, výška se staženými sběrači 3 905 mm, kola 1 250 mm, rozvor podvozku 2 500 mm. Odhad: vzdálenost podvozků, výstroj střechy a druhý bok.
import { buildElektro } from './elektro.js';

export const buildCsd380 = (number = '380 002') => buildElektro({
  number, L: 18, W: 1.54, EY: 3.22, pow: 2.6, BC: 8.7, WB: 2.5, R: 0.625, panto: 5.6, pantoBase: 0.12, pantoColor: 0x5d6268, frame: 0x34383d,
  ROW: [[1.0, 8.12, 7.86], [1.3, 8.38, 8.08], [2.1, 8.42, 8.1], [2.4, 8.36, 8.02], [3.22, 7.93, 7.6], [3.42, 7.72, 7.42], [3.58, 7.4, 7.2]],
  colors: { blue: 0x2257bd, silver: 0xc3c8cc, low: 0x9aa0a6, roof: 0x2257bd }, bands: [[1.0, 1.42, 'blue'], [1.42, 2.55, 'silver'], [2.55, 3.22, 'blue']], faceBands: [[1.0, 1.2, 'blue'], [1.2, 2.32, 'silver'], [2.32, 3.58, 'blue']],
  ribs: [1.46, 2.86, 0.115], ribsCab: false, ribMat: 'silver', cabWin: [6.95, 7.4, 2.6, 3.1, 0.16], door: [6.05, 6.7], screen: [2.4, 3.18, 1.36, 1.26], post: 0.012, topLamp: [3.4, 0], lights: [[1.75, 1.06, 0.46, 0.22, 'lamp']],
  louvres: [], louvreMat: 'silver', ports: [], plateBg: '#2257bd', plateFg: '#f0f0ee', plateY: 1.2, facePlateY: 1.42, plough: 'low',
  top: [[-1.54, 3.2], [1.54, 3.2], [1.5, 3.52, 1.2, 3.58], [-1.2, 3.58], [-1.5, 3.52, -1.54, 3.2]], roofY: 3.58, topW: 1.22, roofEnd: 0.6, boxes: [[-2.1, 2.1, 0.35]],
  roofIn: ({ M, box, cylY, cylX, ins, pipe, both, zb, RY }) => { both(s => { box(-6.6, 6.6, RY - 0.12, RY + 0.24, ...zb(s, 1.26, 1.32), M.roof); for (let i = 0; i < 8; i++) box(-3.4 + i * 0.86, -2.7 + i * 0.86, RY, RY + 0.18, ...zb(s, 1.32, 1.33), M.dark); box(-5.94, 5.94, 2.52, 2.9, ...zb(s, 1.54, 1.548), M.silver); }); for (const x of [-2.7, -0.9, 0.9, 2.7]) { box(x - 0.75, x + 0.75, RY, RY + 0.2, -0.9, 0.9, M.low); cylY(0.42, RY + 0.2, RY + 0.22, x, 0, M.dark, 24); } for (const x of [4.1, -4.1]) ins(x, 0.6, RY - 0.1); pipe([[5.2, RY + 0.14, 0.6], [4.1, RY + 0.22, 0.6], [3.6, RY + 0.24, 1.05], [-3.6, RY + 0.24, 1.05], [-4.1, RY + 0.22, 0.6], [-5.2, RY + 0.14, 0.6]], 0.02, M.copper); },
});
