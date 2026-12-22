// ČSD 556.0 „Štokr“ s tendrem 935.2.
// Ze stránky: délka lokomotivy bez tendru 14 665 mm, kola 1 400 / 900 mm, válce 550 × 660 mm, uspořádání 1´E, kotel shodný s řadou 475.1, dvojitý komín Kylchap, prvních 80 strojů s velkými usměrňovači.
// BEZ POROVNÁNÍ S FOTKOU: fotografie se zatím nepodařilo stáhnout. Rozvor, výšky, barva kol, tvar plechů, budky a tendru jsou odhad podle příbuzné řady 475.1.
import { buildSkoda, seats } from './skoda.js';

const L = 23.2;
export const LEN_556 = L, PARTS_556 = seats(L, [7.3, 4.3, 10.2], [18.85, 16.8, 20.85]);
export const buildCsd556 = (number = '556.036') => buildSkoda({
  number, L, parts: PARTS_556, paint: 0x1d2024, wheels: 0xb0301f, stripe: false, bandLine: false, bands: 5, spokes: 13,
  R: 0.7, crank: 0.33, rod: 2.95, AX: [5.05, 6.55, 8.05, 9.55, 11.05], drive: 2, FRONT: [[2.45, 0.45]],
  CYL: [2.95, 3.95], cylY: 0.8, valveY: 1.48, pipeS: 3.5, link: [6.2, 1.78, 0.5], air: [8.2, 10.6], sand: 5,
  BY: 3.2, RB: 2.35, BX: [2.35, 5.2, 10.0, 12.2], rBox: 0.94, rBar: 0.9, rFire: 0.98, chim: [3.35, 4.0], chimH: 0.24, domes: [[6.4, 1.05, 0.95, 0.42], [7.65, 0.72, 0.8, 0.33]],
  defl: { front: 1.65, knee: 3.05, back: 5.8, slope: 0, topF: 1.95, topB: 5.2, H: 4.4, lean: 0.24 },
  C0: 12.2, C1: 14.5, cabY: 1.72, cabTop: 4.4, T0: 14.85, T1: 22.5, deck: 2.9, bunkTop: 4.25, bunkEnd: 21.1, BOGIES: [[16.8, 1.9], [20.85, 1.9]], rT: 0.5,
});
