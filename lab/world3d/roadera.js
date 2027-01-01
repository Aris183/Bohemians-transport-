// Povrch silnic podle doby (jen vzhled; jízda ani ceny se nemění). Do roku 1927 prašný štěrk bez čar, od 1928
// (program Státního silničního fondu) postupně bezprašné asfaltky, podélná čára uprostřed až od vyhlášky 141/1960.
// Ve městech je do té doby dlažba.
import { state } from '../../src/state.js';
import { yearOf } from '../../src/eras.js';
import { builtUp } from '../../src/sidewalk.js';
import { LAY } from './tex.js';

export const DUSTLESS = 1928, LINES = 1961;
export const roadEra = () => { const y = yearOf(state.day, state.startYear); return y < DUSTLESS ? 0 : y < LINES ? 1 : 2; };
// Vrstvy textury pro pole: road = pás silnice, cross = střed křižovatky, lined = čáry.
const KINDS = [['gravroad', 'gravcross'], ['asfroad', 'asfcross'], ['road', 'cross'], ['cobroad', 'cobcross']];
export function surf(x, y) {
  const e = roadEra(), k = KINDS[e < 2 && builtUp(x, y) ? 3 : e];
  return { road: LAY[k[0]], cross: LAY[k[1]], lined: e === 2 };
}
// Plocha u zastávky a výplň mezi jednosměrkami: [vrstva, barva]. Do roku 1960 štěrk, ve městě dlažba, mimo města od 1928 asfalt.
export function padOf(x, y) { const e = roadEra(); return e < 2 && builtUp(x, y) ? ['padcob', '#969089'] : e === 0 ? ['padgrav', '#ad9f81'] : ['asphalt', '#77787a']; }
