// Jaké stromy rostou v lese na daném místě. Na skutečné mapě podle kraje a nadmořské výšky, na vymyšlené jen podle výšky.
// Podíly jsou zjednodušené (zaokrouhlené podle paměti a souhrnů ČSÚ o jehličnanech v krajích): v českých lesích vede smrk a borovice, na Slovensku buk, na jižní Moravě a v nížinách dub.
import { N, T } from '../../src/config.js';
import { state } from '../../src/state.js';
import { realMap } from '../../src/cesko.js';
import { toGeo } from '../../src/places.js';
import { inM, hash, noise } from './land.js';

export const SPRUCE = 0, PINE = 1, FIR = 2, LARCH = 3, BIRCH = 4, OAK = 5, LIME = 6, POPLAR = 7, FRUIT = 8, BEECH = 9, BUSH = 10;   // pořadí jako SPECIES v trees.js
// [druh, podíl] – součet 1
export const MIX = {
  hory: [[SPRUCE, 0.8], [BEECH, 0.09], [FIR, 0.07], [LARCH, 0.04]],
  vrchovina: [[SPRUCE, 0.52], [PINE, 0.22], [BEECH, 0.1], [OAK, 0.07], [LARCH, 0.05], [BIRCH, 0.04]],
  nizina: [[PINE, 0.36], [SPRUCE, 0.22], [OAK, 0.22], [LIME, 0.1], [BIRCH, 0.1]],
  trebonsko: [[PINE, 0.54], [SPRUCE, 0.3], [BIRCH, 0.1], [OAK, 0.06]],
  polabi: [[PINE, 0.48], [SPRUCE, 0.14], [OAK, 0.22], [BIRCH, 0.09], [POPLAR, 0.07]],
  vysocina: [[SPRUCE, 0.76], [PINE, 0.13], [LARCH, 0.06], [BEECH, 0.05]],
  jizniMorava: [[OAK, 0.46], [PINE, 0.2], [LIME, 0.17], [BEECH, 0.1], [POPLAR, 0.07]],
  beskydy: [[SPRUCE, 0.46], [BEECH, 0.36], [FIR, 0.14], [LARCH, 0.04]],
  tatry: [[SPRUCE, 0.62], [LARCH, 0.15], [FIR, 0.13], [PINE, 0.1]],
  slovensko: [[BEECH, 0.52], [OAK, 0.16], [SPRUCE, 0.17], [FIR, 0.1], [PINE, 0.05]],
  podunaji: [[OAK, 0.6], [POPLAR, 0.2], [LIME, 0.12], [BEECH, 0.08]],
  luh: [[POPLAR, 0.32], [OAK, 0.34], [BIRCH, 0.2], [LIME, 0.14]],   // u vody v nízko položené krajině
};
const LOW = 1, HIGH = 5;   // výška pole: do LOW nížina, od HIGH hory
export function regionAt(x, y) {
  const h = state.hgt[y][x];
  if (h <= LOW && [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [0, 2]].some(([a, b]) => inM(x + a, y + b) && state.map[y + b][x + a] === T.WATER)) return 'luh';
  if (!state.real) return h >= HIGH ? 'hory' : h <= LOW ? 'nizina' : 'vrchovina';
  const { lat, lon } = toGeo(x + 0.5, y + 0.5, N, realMap().view);
  if (lon > 18.6 && lat < 49.5) return lat > 48.9 && h >= HIGH ? 'tatry' : lat < 48.4 && h <= LOW ? 'podunaji' : 'slovensko';
  if (lat < 49 && lon > 17.3 || lat < 48.6 && lon > 16.95) return h <= LOW ? 'podunaji' : 'slovensko';   // jihozápadní Slovensko
  if (lon > 17.6 && lat < 49.75) return h <= LOW ? 'jizniMorava' : 'beskydy';
  if (lat < 49.2 && lon > 15.9) return h >= HIGH ? 'vrchovina' : 'jizniMorava';
  if (h >= HIGH) return 'hory';
  if (lat < 49.25 && lat > 48.75 && lon > 14.4 && lon < 15.1) return 'trebonsko';
  if (lat > 49.25 && lat < 49.75 && lon > 15 && lon < 16.3) return 'vysocina';
  if (lat > 49.95 && lat < 50.5 && lon > 14.3 && lon < 16) return 'polabi';
  return h <= LOW ? 'nizina' : 'vrchovina';
}
// Druh j-tého stromu na poli: porosty po několika polích mají jeden převládající druh, sem tam jiný.
export function species(x, y, j) {
  const own = hash(x * 7 + j, y * 3 + j), px = Math.floor((x + noise(x / 5 + 3, y / 5) * 4) / 5), py = Math.floor((y + noise(x / 5, y / 5 + 7) * 4) / 5);
  let q = own < 0.25 ? hash(x * 5 + j * 3, y * 9 + 1) : hash(px * 13 + 2, py * 17 + 5);
  const mix = MIX[regionAt(x, y)]; for (const [k, share] of mix) { q -= share; if (q <= 0) return k; } return mix[0][0];
}
