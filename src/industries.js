// Náhodné vytvoření podniků při vzniku mapy: lesní těžba (3×3, zdroj dřeva) a pila (4×4, cíl dopravy).
import { N, T, B, SIZE, IND_PAIRS, IND_MIN_DIST, IND_MAX_DIST, IND_SPACING } from './config.js';
import { state } from './state.js';
import { setBuilding, flattenArea, smoothHeights } from './world.js';

const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// Dá se na čtverec s×s postavit (bez vody a jiných budov)?
function tilesOk(x, y, s, allowForest) {
  for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) {
    const a = x + i, b = y + j;
    if (a >= N || b >= N || state.bld[b][a]) return false;
    const t = state.map[b][a];
    if (t === T.WATER || (t === T.FOREST && !allowForest)) return false;
  }
  return true;
}
// Kolik polí daného terénu je v okolí čtverce s×s (do vzdálenosti r)?
function count(x, y, s, type, r) {
  let c = 0;
  for (let b = y - r; b < y + s + r; b++) for (let a = x - r; a < x + s + r; a++)
    if (a >= 0 && b >= 0 && a < N && b < N && state.map[b][a] === type && !state.bld[b][a]) c++;
  return c;
}
// Postaví podnik a vyčistí kolem něj pás lesa o šířce 1 pole (místo na zastávky).
function place(x, y, code) {
  const s = SIZE[code];
  for (let b = y - 1; b <= y + s; b++) for (let a = x - 1; a <= x + s; a++)
    if (a >= 0 && b >= 0 && a < N && b < N && state.map[b][a] === T.FOREST) { state.map[b][a] = T.GRASS; state.stock[b][a] = 0; }
  for (let b = y; b < y + s; b++) for (let a = x; a < x + s; a++) { state.map[b][a] = T.GRASS; state.stock[b][a] = 0; }
  setBuilding(x, y, code);
}

export function generateIndustries(rng) {
  const all = [], rnd = s => ({ x: Math.floor(rng() * (N - s + 1)), y: Math.floor(rng() * (N - s + 1)) });
  const spaced = (p, others) => others.every(o => dist(o, p) >= IND_SPACING);
  const LS = SIZE[B.LUMBER], SS = SIZE[B.SAWMILL];

  // lesní těžba: uprostřed lesa, s trochou trávy na zastávky
  const findLumber = minForest => {
    for (let k = 0; k < 400; k++) {
      const p = rnd(LS);
      if (tilesOk(p.x, p.y, LS, true) && spaced(p, all) && count(p.x, p.y, LS, T.FOREST, 5) >= minForest && count(p.x, p.y, LS, T.GRASS, 3) >= 6) return p;
    }
    return null;
  };
  // pila: na trávě, daleko od lesní těžby; požadavky se postupně uvolňují (vzdálenost, množství volné trávy)
  const findSawmill = lum => {
    for (const [minD, grass] of [[IND_MIN_DIST, 45], [10, 30], [8, 16], [5, 10]]) {
      for (let k = 0; k < 600; k++) {
        const p = rnd(SS), d = dist(p, lum);
        if (d >= minD && d <= IND_MAX_DIST && tilesOk(p.x, p.y, SS, false) && spaced(p, all) && d >= IND_SPACING && count(p.x, p.y, SS, T.GRASS, 3) >= grass) return p;
      }
    }
    return null;
  };

  const pairs = Math.max(1, Math.round(IND_PAIRS * N * N / (64 * 64)));   // počet dvojic podle plochy mapy
  for (let pair = 0; pair < pairs; pair++) {
    let done = false;
    for (const minForest of [20, 12, 4]) {
      for (let attempt = 0; attempt < 60 && !done; attempt++) {
        const lum = findLumber(minForest); if (!lum) break;
        const saw = findSawmill(lum); if (!saw) continue;   // pro tuto těžbu se pila nenašla, zkus jiné místo
        place(lum.x, lum.y, B.LUMBER); state.lumbers.push({ x: lum.x, y: lum.y, lv: 1 }); all.push(lum);
        place(saw.x, saw.y, B.SAWMILL); state.sawmills.push({ x: saw.x, y: saw.y, lv: 1, n: 0, wood: 0, planks: 0 }); all.push(saw);
        done = true;
      }
      if (done) break;
    }
  }
  // podniky i pás kolem nich (místo na zastávky) stojí na rovině; opakuje se, protože srovnání okolí může snížit sousední podnik
  const list = [...state.lumbers.map(m => [m, SIZE[B.LUMBER]]), ...state.sawmills.map(m => [m, SIZE[B.SAWMILL]])];
  for (let round = 0; round < 4; round++) {
    list.forEach(([m, s]) => flattenArea(Math.max(0, m.x - 1), Math.max(0, m.y - 1), s + 2));
    smoothHeights();
  }
}
