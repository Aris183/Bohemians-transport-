// Ukládání a načítání hry do prohlížeče (localStorage), 3 pozice.
// Uloží se celý stav hry, ne jen semínko mapy. Číslo verze umožní později poznat staré uložení.
import { N } from './config.js';
import { state } from './state.js';

export const SLOTS = 3;
const VERSION = 8, KEY = 'bohemian-transport-save-';
// Starší verze, které jde ještě nahrát: chybějící údaje se doplní výchozí hodnotou.
// Každý krok převede o jednu verzi výš (3 -> 4 -> 5).
// 3 -> 4: přibylo redMonths; v mapě mostů je místo 1 číslo typu mostu, staré mosty 1 = dřevěné.
// 4 -> 5: zastávky mají velikost (staré jsou velké 2×2 nákladní).
// 5 -> 6: auta mají den nákupu, ujeté km a výdělek; přibyly náklady za minulý měsíc.
// 6 -> 7: auta mají stav, poruchy a servis; přibyla mapa výmolů.
// 7 -> 8: přibyly výšky terénu (starší hry jsou rovina).
const UPGRADE = {
  3: d => { d.redMonths = 0; },
  4: d => { (d.stations || []).forEach(s => { s.size = 2; s.axis = null; }); },
  5: d => { (d.trucks || []).forEach(k => Object.assign(k, { built: d.day, v: 0, odo: 0, driven: 0, earned: 0, costs: 0 })); d.lastCosts = null; },
  6: d => { (d.trucks || []).forEach(k => Object.assign(k, { cond: 100, broken: 0, breaks: 0, service: false })); d.hole = d.map.map(r => r.map(() => 0)); },
  7: d => { d.hgt = []; for (let y = 0; y <= d.map.length; y++) d.hgt.push(new Array(d.map.length + 1).fill(0)); },
};
const FIELDS = ['map', 'stock', 'bld', 'org', 'bw', 'road', 'bridge', 'hole', 'hgt', 'lumbers', 'sawmills', 'depots', 'stations', 'trucks', 'regrow',
  'seed', 'nextStationId', 'nextTruckId', 'money', 'loan', 'day', 'speedIndex', 'acc', 'redMonths', 'lastCosts'];

function read(slot) { try { return JSON.parse(localStorage.getItem(KEY + slot)); } catch (e) { return null; } }

// Vrací true, když se uložení povedlo.
export function saveGame(slot) {
  const data = { version: VERSION, time: Date.now() };
  FIELDS.forEach(f => { data[f] = state[f]; });
  try { localStorage.setItem(KEY + slot, JSON.stringify(data)); return true; } catch (e) { return false; }
}

// Vrací text chyby, nebo null při úspěchu.
export function loadGame(slot) {
  const d = read(slot);
  if (!d) return 'Tato pozice je prázdná.';
  while (UPGRADE[d.version]) { UPGRADE[d.version](d); d.version++; }
  if (d.version !== VERSION || !Array.isArray(d.map) || !FIELDS.every(f => f in d)) return 'Uložená hra je poškozená nebo ze starší verze.';
  if (d.map.length !== N) return 'Uložená hra má jinou velikost mapy a nejde načíst.';
  FIELDS.forEach(f => { state[f] = d[f]; });
  Object.assign(state, { mode: null, sel: null, ghost: null, line: null, truckSel: null, infoSel: null, holeSel: null, bridgePlan: null, bankrupt: false, notice: null, pops: [], hudDirty: true, redraw: true });
  return null;
}

// Krátké informace o pozici pro menu.
export function slotInfo(slot) {
  const d = read(slot);
  if (!d || (d.version !== VERSION && !UPGRADE[d.version])) return { empty: true };
  return { empty: false, day: d.day, money: d.money };
}
