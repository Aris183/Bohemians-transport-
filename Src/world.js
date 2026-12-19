// Pomocné funkce pro práci s mapou (bez kreslení).
import { N, T, B, NEAR } from './config.js';
import { state } from './state.js';

export const inMap = (x, y) => x >= 0 && y >= 0 && x < N && y < N;

// Je volná tráva pro budovu 2×2 s levým horním rohem v (x, y)?
export function free2(x, y) {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const a = x + i, b = y + j;
    if (a >= N || b >= N || state.map[b][a] !== T.GRASS || state.bld[b][a] || state.road[b][a]) return false;
  }
  return true;
}

// Zapíše budovu do všech 4 polí a zapamatuje její levý horní roh.
export function setBuilding(x, y, code) {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { state.bld[y + j][x + i] = code; state.org[y + j][x + i] = { x, y }; }
}
export function clearBuilding(x, y) {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { state.bld[y + j][x + i] = 0; state.org[y + j][x + i] = null; }
}

// Po čem mohou jezdit auta: silnice, depo a zastávky.
export function isPassable(x, y) {
  const b = state.bld[y][x];
  return state.road[y][x] || (b >= B.DEPOT && b <= B.UNLOAD);
}

// Stojí nějaký podnik ze seznamu do NEAR polí od bodu?
export function isNear(list, x, y) {
  return list.some(m => Math.max(Math.abs(m.x - x), Math.abs(m.y - y)) <= NEAR);
}
