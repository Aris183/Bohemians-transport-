// Vytvoření mapy (šum -> voda, les, tráva) a podniků. Každá mapa má své "semínko" (seed), podle něj se dá znovu vytvořit.
import { N, T, FOREST_STOCK } from './config.js';
import { state } from './state.js';
import { generateIndustries } from './industries.js';

export function hash(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }

// Jednoduchý generátor náhodných čísel, který dá pro stejný seed stejnou řadu čísel.
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function generateWorld(seed = Math.floor(Math.random() * 1e9)) {
  state.seed = seed;
  const rng = makeRng(seed), wx = rng() * 1000, wy = rng() * 1000, fx = rng() * 1000, fy = rng() * 1000;
  state.lumbers = []; state.sawmills = []; state.depots = []; state.stations = []; state.trucks = []; state.regrow = []; state.pops = [];
  state.nextStationId = 1; state.nextTruckId = 1;
  for (let y = 0; y < N; y++) {
    state.map[y] = []; state.stock[y] = []; state.bld[y] = []; state.bw[y] = []; state.road[y] = []; state.bridge[y] = []; state.org[y] = []; state.hole[y] = [];
    for (let x = 0; x < N; x++) {
      const w = noise(x / 7 + wx, y / 7 + wy), f = noise(x / 5 + fx, y / 5 + fy);
      const t = w < 0.3 ? T.WATER : (f > 0.58 ? T.FOREST : T.GRASS);
      state.map[y][x] = t;
      state.stock[y][x] = t === T.FOREST ? FOREST_STOCK : 0;
      state.bld[y][x] = 0; state.bw[y][x] = 0; state.road[y][x] = 0; state.bridge[y][x] = 0; state.org[y][x] = null; state.hole[y][x] = 0;
    }
  }
  generateIndustries(rng);
}
