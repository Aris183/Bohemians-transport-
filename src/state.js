// Jediné místo, kde je uložený celý stav hry. Ostatní soubory ho čtou a mění.
import { START_MONEY } from './config.js';

export const state = {
  // mapa (pole [y][x]); bld = kód budovy, org = levý horní roh budovy, bw = dřevo v lesní těžbě
  map: [], stock: [], bld: [], org: [], bw: [], road: [], bridge: [],
  // objekty ve hře
  lumbers: [], sawmills: [], depots: [], stations: [], trucks: [], regrow: [], pops: [],
  seed: 0, nextStationId: 1, nextTruckId: 1,
  // peníze a čas
  money: START_MONEY, loan: 0, day: 0, speedIndex: 0, acc: 0,
  // ovládání: mode = zvolený nástroj, ghost = náhled stavby, truckSel = vybrané auto, infoSel = budova s otevřeným panelem
  mode: null, sel: null, ghost: null, line: null, truckSel: null, infoSel: null,
  paused: true,   // true, dokud je otevřené menu
  // příznaky: simulace jimi říká rozhraní a grafice, že se něco změnilo
  hudDirty: true, redraw: true,
};

// Vrátí peníze, čas a ovládání na začátek (před vytvořením nové mapy).
export function resetGame() {
  Object.assign(state, {
    money: START_MONEY, loan: 0, day: 0, speedIndex: 0, acc: 0,
    mode: null, sel: null, ghost: null, line: null, truckSel: null, infoSel: null, pops: [], hudDirty: true, redraw: true,
  });
}
