// Koupené pozemky (Krajina → Koupit pozemek, jako v OpenTTD): na poli hráče nestaví město ani konkurence. Hráč na něm smí stavět dál a pole mu zůstane i po zbourání.
// state.land = Set čísel polí (y * N + x), nebo null; ukládá se jen, když nějaké pole má (saves.js, údaj navíc bez změny VERSION).
import { COST, N, NY, T } from './config.js';
import { czk } from './currency.js';
import { state } from './state.js';
import { doomed } from './zones.js';

const inside = (x, y) => x >= 0 && y >= 0 && x < N && y < NY;
export const ownLand = (x, y) => !!state.land && state.land.has(y * N + x);
export const landShut = (x, y) => !!state.asCo && ownLand(x, y);   // staví právě soupeř na hráčově pozemku?
const empty = (x, y) => !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x];
export const landSign = (x, y) => ownLand(x, y) && empty(x, y);   // cedulka jen na prázdném poli
export const plotOk = t => inside(t.x, t.y) && !ownLand(t.x, t.y) && state.map[t.y][t.x] !== T.WATER && !doomed(t.x, t.y) && empty(t.x, t.y) && !state.tunnel[t.y][t.x];
export const landBack = () => Math.round(COST.land / 2);   // kolik vrátí prodej jednoho pole
// Koupí pole, na která stačí peníze. Vrací { n, cost }; platí volající (buildings.js).
export function takeLand(tiles) {
  let n = 0; for (const t of tiles) if (plotOk(t) && state.money >= (n + 1) * COST.land) { (state.land || (state.land = new Set())).add(t.y * N + t.x); n++; }
  return { n, cost: n * COST.land };
}
export function dropLand(x, y) { if (ownLand(x, y)) { state.land.delete(y * N + x); if (!state.land.size) state.land = null; } }
export const landText = n => '🪧 Pozemek koupen: <b>' + n + '</b> × ' + COST.land + ' ' + czk() + '.';
export const landOut = () => (state.land ? [...state.land] : null);
export const landIn = (l, size) => (Array.isArray(l) && l.length && l.every(v => Number.isInteger(v) && v >= 0 && v < size) ? new Set(l) : null);
