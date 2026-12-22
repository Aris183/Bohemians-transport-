// ČSD 363 (ES 499.1) „Eso“ v modrém nátěru se žlutým výstražným pruhem na čele a krémovým pruhem na bocích.
// Předloha: fotografie stroje 363.068 na nádraží Praha-Smíchov (cs.wikipedia.org, soubor „Praha-Smíchov, Orient Express, lokomotiva 363.jpg“; v projektu není). Znak dopravce je vynechaný.
// Ze stránky: délka 16 740 mm, uspořádání Bo´Bo´, prolisy na bocích, na jednom boku rozsáhlé žaluzie, na druhém čtyři kulatá okna. Odhad: rozvor, kola, střecha za předním sběračem a bok se žaluziemi (na fotografii není).
import { buildElektro } from './elektro.js';

export const buildCsd363 = (number = '363 068') => buildElektro({
  number, L: 16.74, W: 1.47, EY: 3.88, pow: 7, BC: 8.3, WB: 3.2, R: 0.625, panto: 5.2, pantoColor: 0x2b2c30, frame: 0x34373b,
  ROW: [[0.98, 7.55, 7.48], [1.48, 7.64, 7.57], [1.52, 7.8, 7.72], [2.52, 7.86, 7.78], [2.95, 7.83, 7.74], [3.88, 7.55, 7.44], [4.18, 7.46, 7.38]],
  colors: { main: 0x1c57a4, yellow: 0xf0cd12, cream: 0xe6dcae, low: 0x34373b, roof: 0x4c4a4b }, bands: [[0.98, 1.9, 'main'], [1.9, 2.52, 'cream'], [2.52, 3.88, 'main']], faceBands: [[0.98, 1.9, 'main'], [1.9, 2.52, 'yellow'], [2.52, 4.18, 'main']],
  ribs: [1.5, 3.8, 0.125], cabWin: [7.0, 7.36, 3.0, 3.78, 0.12], door: [6.05, 6.7], screen: [3.0, 3.9, 1.36, 1.32], screenFrame: 'yellow', post: 0.1, topLamp: [2.72, 0], lights: [[2.72, 0.13, 0.2, 0.2, 'lamp'], [1.72, 1.02, 0.56, 0.26, 'lamp']], noTop: true,
  louvres: [-4.7, -3.1, -1.5, 0.1, 1.7, 3.3].map(a => [a, a + 1.4, 2.62, 3.72]), louvreMat: 'main', ports: [-4.9, -4.15, 4.15, 4.9].map(x => [x, 3.3, 0.27]), portMat: 'steel', plateBg: '#7d1a24', plateFg: '#e8e6e0', plateY: 2.2, facePlateY: 1.72, plough: 'yellow', ploughGap: 0.32,
  top: [[-1.47, 3.86], [1.47, 3.86], [1.22, 4.18], [-1.22, 4.18]], roofY: 4.18, topW: 1.22, roofEnd: 0.25, boxes: [[-1.7, 1.7, 0.45]],
  roofIn: ({ M, box, cylY, cylX, ins, pipe, both, zb, RY }) => { box(-3.3, 3.3, RY, RY + 0.26, -0.95, 0.95, M.roof); both(s => { for (let i = 0; i < 10; i++) box(-3.2 + i * 0.65, -2.65 + i * 0.65, RY + 0.04, RY + 0.21, ...zb(s, 0.95, 0.97), M.dark); }); for (const x of [-2.4, -0.8, 0.8, 2.4]) { box(x - 0.55, x + 0.55, RY + 0.26, RY + 0.31, -0.6, 0.6, M.roof); cylY(0.4, RY + 0.31, RY + 0.33, x, 0, M.dark, 24); }
    for (const e of [1, -1]) { box(e * 6.35, e * 7.0, RY, RY + 0.3, -0.62, 0.62, M.black); for (let y = RY + 0.04; y < RY + 0.28; y += 0.06) box(e * 7.0, e * 7.02, y, y + 0.025, -0.58, 0.58, M.roof); }   // žaluziová skříňka nad stanovištěm
    for (const x of [3.8, -3.8]) ins(x, 0.6, RY); pipe([[5.1, RY + 0.34, 0.6], [3.8, RY + 0.34, 0.6], [3.4, RY + 0.34, 0.7], [-3.4, RY + 0.34, 0.7], [-3.8, RY + 0.34, 0.6], [-5.1, RY + 0.34, 0.6]], 0.02, M.copper); },
});
