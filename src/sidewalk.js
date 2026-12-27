// Chodníky v centru města: ulice, kolem které je hustá zástavba. Počítá se jen z mapy (nic se neukládá), takže s růstem města přibývají samy.
import { B, N, NY } from './config.js';
import { state } from './state.js';
import { crownAt } from './zones.js';
import { bendAt } from './roadbend.js';
const NEAR = 2, NEED = 9, TOWN = new Set([B.HOUSE, B.PLAZA, B.SIGHT]);   // okolí 5 × 5 polí a kolik staveb města v něm musí být
export function builtUp(x, y) {
  let n = 0; for (let b = Math.max(0, y - NEAR); b <= Math.min(NY - 1, y + NEAR); b++) for (let a = Math.max(0, x - NEAR); a <= Math.min(N - 1, x + NEAR); a++) if (TOWN.has(state.bld[b][a]) && ++n >= NEED) return true;
  return false;
}
// Má pole silnice chodníky? Zastávka, přejezd, most, tunel a velký oblouk ne.
export const pavedAt = (x, y) => !!state.road[y][x] && !state.bld[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !bendAt(x, y) && !crownAt(x, y) && builtUp(x, y);
