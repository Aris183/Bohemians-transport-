// ČSD 475.1 „Šlechtična“ s tendrem 935.0. Předloha: fotografie stroje 475.111 (cs.wikipedia.org, soubor „CSD 475.111.jpg“; v projektu není).
// Ze stránky: délka lokomotivy bez tendru 15 250 mm, kola 1 750 / 880 / 1 150 mm, válce 530 × 680 mm, uspořádání 2´D 1´, tendr se čtyřmi nápravami. Odhad podle fotografie: rozvor, výšky, plechy, dómy, budka a délka tendru.
import { buildSkoda, seats } from './skoda.js';

const L = 23.7;
export const LEN_475 = L, PARTS_475 = seats(L, [7.6, 3.6, 10.7], [19.4, 17.35, 21.35]);
export const buildCsd475 = (number = '475.111') => buildSkoda({
  number, L, parts: PARTS_475, paint: 0x1d2024, wheels: 0x202225, stripe: true, bandLine: true, bands: 5, spokes: 15,
  R: 0.875, crank: 0.34, rod: 3.05, AX: [6.15, 7.98, 9.81, 11.64], drive: 1, FRONT: [[2.3, 0.44], [4.5, 0.44]], REAR: [[13.85, 0.575]],
  CYL: [2.95, 3.95], cylY: 0.9, valveY: 1.56, pipeS: 3.5, link: [6.35, 1.95, 0.55], air: [8.2, 10.6], sand: 5,
  BY: 3.28, RB: 2.62, BX: [2.45, 5.5, 10.5, 12.85], rBox: 0.94, rBar: 0.9, rFire: 0.98, chim: [3.55, 4.2], chimH: 0.22, domes: [[6.75, 1.05, 0.95, 0.42], [8.0, 0.72, 0.8, 0.33]],
  defl: { front: 1.65, knee: 3.15, back: 6.1, slope: 0, topF: 1.95, topB: 5.45, H: 4.45, lean: 0.24, badge: 4.3 },
  C0: 12.85, C1: 15.05, cabY: 1.72, cabTop: 4.42, T0: 15.4, T1: 23.0, deck: 2.9, bunkTop: 4.3, bunkEnd: 21.6, BOGIES: [[17.35, 1.9], [21.35, 1.9]], rT: 0.5,
});
