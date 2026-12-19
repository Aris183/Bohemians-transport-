// Jediné místo, kde je uložený celý stav hry. Ostatní soubory ho čtou a mění.
import { START_MONEY } from './config.js';

export const state = {
  // mapa (pole [y][x]); bld = kód budovy, org = levý horní roh budovy, bw = dřevo v lesní těžbě
  map: [], stock: [], bld: [], org: [], bw: [], road: [],
  // objekty ve hře
  lumbers: [], sawmills: [], depots: [], stations: [], trucks: [], regrow: [], pops: [],
  seed: 0, nextStationId: 1, nextTruckId: 1,
  // peníze a čas
  money: START_MONEY, loan: 0, day: 0, speedIndex: 0, acc: 0,
  // ovládání: mode = zvolený nástroj, ghost = náhled stavby, truckSel = vybrané auto
  mode: null, sel: null, ghost: null, truckSel: null,
  // příznaky: simulace jimi říká rozhraní a grafice, že se něco změnilo
  hudDirty: true, redraw: true,
};
