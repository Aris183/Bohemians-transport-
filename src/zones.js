// Údolí budoucích přehrad na skutečné mapě: která pole jednou zaplaví voda a jestli se na nich ještě smí stavět. Jen čte stav; ohlášení a napouštění je v dams.js.
// state.dams = [{ name, year, due: den, kdy se začne napouštět, run: pole jako začátek+délka (číslo pole = y·N + x), st: 0 zatím o ní nikdo neví, 1 ohlášená, 2 napouští se, 3 hotová, left: pole, která zůstala suchá, told: počet připomínek }]; mimo skutečnou mapu null.
import { N } from './config.js';
import { state } from './state.js';

export function tilesOf(d) { const out = []; for (const t of d.run.split(',')) { const [a, n] = t.split('+').map(Number); for (let k = a; k < a + n; k++) out.push(k); } return out; }
let of = null, map = new Map();
export function zoneAt(x, y) {
  if (!state.dams) return null; if (of !== state.dams) { of = state.dams; map = new Map(); for (const d of of) for (const k of tilesOf(d)) map.set(k, d); }
  return map.get(y * N + x) || null;
}
const left = (d, x, y) => !!d.left && d.left.includes(y * N + x);
// Hráč tu už nesmí stavět (přehrada je ohlášená); město a nové podniky se údolí vyhýbají od začátku hry.
export const doomed = (x, y) => { const d = zoneAt(x, y); return !!d && (d.st === 1 || d.st === 2 || left(d, x, y)); };
export const reserved = (x, y) => { const d = zoneAt(x, y); return !!d && (d.st < 3 || left(d, x, y)); };
export const dayText = d => (d % 30 + 1) + '. ' + (Math.floor(d % 360 / 30) + 1) + '. ' + (state.startYear + Math.floor(d / 360));
export const zoneNote = (x, y) => { const d = doomed(x, y) && zoneAt(x, y); return d ? 'tady bude <b>přehrada ' + d.name + '</b>, stavět se tu už nesmí' : ''; };
