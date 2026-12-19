// Náhodné vytvoření podniků při vzniku mapy: lesní těžba (zdroj dřeva) a pila (cíl dopravy).
import { N, T, B, IND_PAIRS, IND_MIN_DIST, IND_MAX_DIST, IND_SPACING, FOREST_STOCK } from './config.js';
import { state } from './state.js';
import { setBuilding } from './world.js';

const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// Dá se na pole 2×2 postavit (bez vody a jiných budov)?
function tilesOk(x, y, allowForest) {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const a = x + i, b = y + j;
    if (a >= N || b >= N || state.bld[b][a]) return false;
    const t = state.map[b][a];
    if (t === T.WATER || (t === T.FOREST && !allowForest)) return false;
  }
  return true;
}
// Kolik polí daného terénu je v okolí (poloměr r)?
function count(x, y, type, r) {
  let c = 0;
  for (let b = y - r; b <= y + r + 1; b++) for (let a = x - r; a <= x + r + 1; a++)
    if (a >= 0 && b >= 0 && a < N && b < N && state.map[b][a] === type && !state.bld[b][a]) c++;
  return c;
}
function place(x, y, code) {
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { state.map[y + j][x + i] = T.GRASS; state.stock[y + j][x + i] = 0; }
  setBuilding(x, y, code);
}

export function generateIndustries(rng) {
  const all = [], rnd = () => ({ x: Math.floor(rng() * (N - 1)), y: Math.floor(rng() * (N - 1)) });
  const spaced = p => all.every(o => dist(o, p) >= IND_SPACING);

  for (let pair = 0; pair < IND_PAIRS; pair++) {
    // 1) lesní těžba: uprostřed lesa, s trochou trávy na zastávky
    let lum = null;
    for (const minForest of [14, 8, 3]) {
      for (let k = 0; k < 1500 && !lum; k++) {
        const p = rnd();
        if (tilesOk(p.x, p.y, true) && spaced(p) && count(p.x, p.y, T.FOREST, 5) >= minForest && count(p.x, p.y, T.GRASS, 3) >= 6) lum = p;
      }
    }
    if (!lum) continue;
    place(lum.x, lum.y, B.LUMBER); state.lumbers.push({ x: lum.x, y: lum.y }); all.push(lum);

    // 2) pila: na trávě, daleko od lesní těžby
    let saw = null;
    for (const minD of [IND_MIN_DIST, 8, 5]) {
      for (let k = 0; k < 1500 && !saw; k++) {
        const p = rnd(), d = dist(p, lum);
        if (d >= minD && d <= IND_MAX_DIST && tilesOk(p.x, p.y, false) && spaced(p) && count(p.x, p.y, T.GRASS, 3) >= 14) saw = p;
      }
    }
    if (!saw) continue;
    place(saw.x, saw.y, B.SAWMILL); state.sawmills.push({ x: saw.x, y: saw.y, n: 0 }); all.push(saw);
  }
}
