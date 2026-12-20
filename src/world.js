// Pomocné funkce pro práci s mapou (bez kreslení).
import { N, T, B, NEAR, SIZE, isRoadBld } from './config.js';
import { state } from './state.js';

export const inMap = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

// Je oblast s x s polí s levým horním rohem v (x, y) volná tráva?
export function freeArea(x, y, s) {
  for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) {
    const a = x + i, b = y + j;
    if (!inMap(a, b) || state.map[b][a] !== T.GRASS || state.bld[b][a] || state.road[b][a] || state.bridge[b][a]) return false;
  }
  return true;
}

// Zapíše budovu do všech jejích polí a zapamatuje její levý horní roh.
export function setBuilding(x, y, code) {
  const s = SIZE[code];
  for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) { state.bld[y + j][x + i] = code; state.org[y + j][x + i] = { x, y }; }
}
export function clearBuilding(x, y) {
  const s = SIZE[state.bld[y][x]];
  for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) { state.bld[y + j][x + i] = 0; state.org[y + j][x + i] = null; }
}

// Směr mostu na poli (x, y): 'x' nebo 'y'. Most vede tím směrem, kde má na obou stranách most nebo silnici
// (konce mostu jsou vždy na silnici). U starých uložených her bez silnic na koncích stačí souš.
export function bridgeAxis(x, y) {
  const link = (a, b, landOk) => inMap(a, b) && (state.bridge[b][a] || state.road[b][a] || (landOk && state.map[b][a] !== T.WATER));
  for (const landOk of [false, true]) {
    if (link(x - 1, y, landOk) && link(x + 1, y, landOk)) return 'x';
    if (link(x, y - 1, landOk) && link(x, y + 1, landOk)) return 'y';
  }
  return 'x';
}

// Po čem mohou jezdit auta: silnice, mosty, depo a zastávky.
export function isPassable(x, y) {
  const b = state.bld[y][x];
  return state.road[y][x] || state.bridge[y][x] || isRoadBld(b);
}
// Průjezdná zastávka na poli (x, y): směr silnice 'x' nebo 'y'; jinde null.
export function stopAxis(x, y) {
  if (state.bld[y][x] !== B.STOP) return null;
  const s = state.stations.find(s => s.x === x && s.y === y);
  return s ? s.axis : 'x';
}
// Směr, kterým se smí vjet na pole (x, y) a z něj (most a průjezdná zastávka jen po své délce), jinak null.
export function laneAxis(x, y) {
  return state.bridge[y][x] ? bridgeAxis(x, y) : stopAxis(x, y);
}

// Vzdálenost dvou čtverců (strany aw a bw) v polích: 1 = těsně vedle sebe.
export function rectDist(ax, ay, aw, bx, by, bw) {
  const dx = Math.max(0, ax - (bx + bw - 1), bx - (ax + aw - 1));
  const dy = Math.max(0, ay - (by + bw - 1), by - (ay + aw - 1));
  return Math.max(dx, dy);
}
// Stojí nějaký podnik ze seznamu (druh budovy code) do NEAR polí od čtverce w×w v (x, y)?
export function isNear(list, code, x, y, w = 2) {
  return list.some(m => rectDist(x, y, w, m.x, m.y, SIZE[code]) <= NEAR);
}
