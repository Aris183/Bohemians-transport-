// Náhodné vytvoření podniků při vzniku mapy: lesní těžba (3×3, zdroj dřeva) a pila (4×4, cíl dopravy).
import { INDUSTRY_COUNTS, IRON_END, mapSide, N, NY, T, B, SIZE, IND_PAIRS, IND_MIN_DIST, IND_MAX_DIST, IND_SPACING, COAL_PAIRS, COAL_RESERVE, QUARRY_PAIRS, FARM_PAIRS, IRON_PAIRS, WELL_PER_MAP, INDUSTRY_TYPES } from './config.js';
import { state } from './state.js';
import { reserved } from './zones.js';
import { setBuilding, flattenArea, smoothHeights, tileCorners } from './world.js';
import { fresh as crops } from './brewery.js';

const dist = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// Dá se na čtverec s×s postavit (bez vody a jiných budov)?
function tilesOk(x, y, s, allowForest) {
  for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) {
    const a = x + i, b = y + j;
    if (a >= N || b >= NY || state.bld[b][a] || reserved(a, b)) return false;
    const t = state.map[b][a];
    if (t === T.WATER || (t === T.FOREST && !allowForest)) return false;
  }
  return true;
}
// Kolik polí daného terénu je v okolí čtverce s×s (do vzdálenosti r)?
function count(x, y, s, type, r) {
  let c = 0;
  for (let b = y - r; b < y + s + r; b++) for (let a = x - r; a < x + s + r; a++)
    if (a >= 0 && b >= 0 && a < N && b < NY && state.map[b][a] === type && !state.bld[b][a]) c++;
  return c;
}
// Postaví podnik a vyčistí kolem něj pás lesa o šířce 1 pole (místo na zastávky).
function place(x, y, code) {
  const s = SIZE[code];
  for (let b = y - 1; b <= y + s; b++) for (let a = x - 1; a <= x + s; a++)
    if (a >= 0 && b >= 0 && a < N && b < NY && state.map[b][a] === T.FOREST) { state.map[b][a] = T.GRASS; state.stock[b][a] = 0; }
  for (let b = y; b < y + s; b++) for (let a = x; a < x + s; a++) { state.map[b][a] = T.GRASS; state.stock[b][a] = 0; }
  setBuilding(x, y, code);
}

export function generateIndustries(rng, level = 'many') {
  const thin = mapSide() > 256 ? (256 / mapSide()) ** 0.9 : 1;   // na velkých mapách jsou podniky řidší (512 asi polovina, 1024 necelá třetina), jinak by jich byly tisíce
  const amount = per => Math.max(1, Math.round(per * (INDUSTRY_COUNTS[level] || INDUSTRY_COUNTS.many).k * thin * N * NY / (64 * 64)));   // počet podniků (dvojic) podle plochy mapy a volby Průmysl, od každého druhu aspoň jeden
  // Celkový počet podniků je stejný jako před chmelnicí, pivovarem a vinohradem (total); řetězce se o něj dělí: nejdřív každý jeden, pak po řadě ORDER, dokud zbývá místo.
  const ironMine = state.startYear < IRON_END, SIZE_OF = { well: 1, lumber: 2, farm: 2, coal: 2, vine: 1, hop: 2, quarry: 2, iron: ironMine ? 3 : 2 }, ORDER = ['well', 'lumber', 'farm', 'coal', 'vine', 'hop', 'well', 'quarry', 'iron'];
  const total = 2 * (amount(IND_PAIRS) + amount(COAL_PAIRS) + amount(QUARRY_PAIRS) + amount(FARM_PAIRS)) + 3 * amount(IRON_PAIRS) + amount(WELL_PER_MAP), plan = {};
  let used = 0; const more = k => { plan[k] = (plan[k] || 0) + 1; used += SIZE_OF[k]; }; Object.keys(SIZE_OF).forEach(more);
  for (let go = true; go;) { go = false; for (const k of ORDER) if (used + SIZE_OF[k] <= total) { more(k); go = true; } }
  const all = [], rnd = s => ({ x: Math.floor(rng() * (N - s + 1)), y: Math.floor(rng() * (NY - s + 1)) });
  let gap = IND_SPACING, loose = false;   // na ostrovech bývá málo místa: když se železný důl s hutí nevejde, smí stát podniky blíž u sebe a s menším volným okolím
  const spaced = (p, others) => others.every(o => dist(o, p) >= gap);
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
  const findPartner = (anchor, s) => {
    for (const [minD, grass] of [[IND_MIN_DIST, 45], [10, 30], [8, 16], [5, 10], ...(loose ? [[gap, 4]] : [])]) {
      for (let k = 0; k < 600; k++) {
        const p = mapSide() > 256 && !loose ? { x: Math.max(0, Math.min(N - s, anchor.x + Math.round((rng() * 2 - 1) * IND_MAX_DIST))), y: Math.max(0, Math.min(NY - s, anchor.y + Math.round((rng() * 2 - 1) * IND_MAX_DIST))) } : rnd(s), d = dist(p, anchor);   // na velké mapě hledá rovnou v dojezdu, jinak by většina pokusů minula
        if (d >= minD && (d <= IND_MAX_DIST || loose) && tilesOk(p.x, p.y, s, false) && spaced(p, all) && d >= gap && count(p.x, p.y, s, T.GRASS, 3) >= grass) return p;
      }
    }
    return null;
  };
  const findSawmill = lum => findPartner(lum, SS);

  const pairs = plan.lumber;   // počet dvojic podle plochy mapy
  for (let pair = 0; pair < pairs; pair++) {
    let done = false;
    for (const minForest of [20, 12, 4]) {
      for (let attempt = 0; attempt < 60 && !done; attempt++) {
        const lum = findLumber(minForest); if (!lum) break;
        const saw = findSawmill(lum); if (!saw) continue;   // pro tuto těžbu se pila nenašla, zkus jiné místo
        place(lum.x, lum.y, B.LUMBER); state.inds.lumber.push({ x: lum.x, y: lum.y, lv: 1 }); all.push(lum);
        place(saw.x, saw.y, B.SAWMILL); state.inds.sawmill.push({ x: saw.x, y: saw.y, lv: 1, n: 0, wood: 0, planks: 0 }); all.push(saw);
        done = true;
      }
      if (done) break;
    }
  }
  // uhelný důl (na trávě) a elektrárna daleko od něj
  const CS = SIZE[B.COAL], PS = SIZE[B.POWER], coalPairs = plan.coal;
  for (let pair = 0; pair < coalPairs; pair++) {
    let done = false;
    for (let attempt = 0; attempt < 300 && !done; attempt++) {
      const mine = rnd(CS);
      if (!tilesOk(mine.x, mine.y, CS, false) || !spaced(mine, all) || count(mine.x, mine.y, CS, T.GRASS, 3) < 20) continue;
      all.push(mine);   // zatím jen rezervuje místo, aby se elektrárna nepostavila na důl
      const pw = findPartner(mine, PS);
      if (!pw) { all.pop(); continue; }
      place(mine.x, mine.y, B.COAL); state.inds.coal.push({ x: mine.x, y: mine.y, lv: 1, coal: 0, reserve: COAL_RESERVE, mined: 0 });
      place(pw.x, pw.y, B.POWER); state.inds.power.push({ x: pw.x, y: pw.y, lv: 1, coal: 0, n: 0, mwh: 0 }); all.push(pw);
      done = true;
    }
  }
  // lom (na trávě) a cihelna daleko od něj
  const QS = SIZE[B.QUARRY], BS = SIZE[B.BRICK], quarryPairs = plan.quarry;
  for (let pair = 0; pair < quarryPairs; pair++) {
    let done = false;
    for (let attempt = 0; attempt < 300 && !done; attempt++) {
      const q = rnd(QS);
      if (!tilesOk(q.x, q.y, QS, false) || !spaced(q, all) || count(q.x, q.y, QS, T.GRASS, 3) < 20) continue;
      all.push(q);
      const br = findPartner(q, BS);
      if (!br) { all.pop(); continue; }
      place(q.x, q.y, B.QUARRY); state.inds.quarry.push({ x: q.x, y: q.y, lv: 1, stone: 0, mined: 0 });
      place(br.x, br.y, B.BRICK); state.inds.brick.push({ x: br.x, y: br.y, lv: 1, n: 0, stone: 0, sand: 0, bricks: 0 }); all.push(br);
      done = true;
    }
  }
  // farma (na trávě) a mlýn daleko od ní
  const FS = SIZE[B.FARM], MS = SIZE[B.MILL], farmPairs = plan.farm;
  for (let pair = 0; pair < farmPairs; pair++) {
    let done = false;
    for (let attempt = 0; attempt < 300 && !done; attempt++) {
      const f = rnd(FS);
      if (!tilesOk(f.x, f.y, FS, false) || !spaced(f, all) || count(f.x, f.y, FS, T.GRASS, 3) < 20) continue;
      all.push(f);
      const ml = findPartner(f, MS);
      if (!ml) { all.pop(); continue; }
      place(f.x, f.y, B.FARM); state.inds.farm.push({ x: f.x, y: f.y, lv: 1, grain: 0, mined: 0 });
      place(ml.x, ml.y, B.MILL); state.inds.mill.push({ x: ml.x, y: ml.y, lv: 1, n: 0, grain: 0, food: 0 }); all.push(ml);
      done = true;
    }
  }
  // chmelnice (na trávě) a pivovar daleko od ní
  const add = (key, code, p) => { place(p.x, p.y, code); state.inds[key].push({ x: p.x, y: p.y, lv: 1, ...crops[key] }); };
  for (let pair = 0; pair < plan.hop; pair++) for (let attempt = 0; attempt < 500; attempt++) {
    const h = rnd(SIZE[B.HOPYARD]);
    if (!tilesOk(h.x, h.y, SIZE[B.HOPYARD], false) || !spaced(h, all) || count(h.x, h.y, SIZE[B.HOPYARD], T.GRASS, 3) < 20) continue;
    all.push(h); const br = findPartner(h, SIZE[B.BREWERY]); if (!br) { all.pop(); continue; }
    all.push(br); add('hopyard', B.HOPYARD, h); add('brewery', B.BREWERY, br); break;
  }
  // vinohrad: nejradši v jižní (teplejší) polovině mapy ve svahu, pak kdekoli na jihu, nakonec kdekoli
  const VS = SIZE[B.VINEYARD], hilly = p => { const h = [[-2, -2], [VS + 1, -2], [-2, VS + 1], [VS + 1, VS + 1]].map(([i, j]) => tileCorners(Math.max(0, Math.min(N - 1, p.x + i)), Math.max(0, Math.min(NY - 1, p.y + j)))[0]); return Math.max(...h) > Math.min(...h); };
  for (let v = 0; v < plan.vine; v++) for (let attempt = 0; attempt < 900; attempt++) {
    const p = rnd(VS); if (attempt < 600 && p.y < NY / 2 || attempt < 300 && !hilly(p)) continue;
    if (!tilesOk(p.x, p.y, VS, false) || !spaced(p, all) || count(p.x, p.y, VS, T.GRASS, 3) < 16) continue;
    all.push(p); add('vineyard', B.VINEYARD, p); break;
  }
  // studny: samostatně po mapě na trávě, nejdřív poblíž vody, když se nedaří, kdekoli
  const WS = SIZE[B.WELL], wells = plan.well;
  for (let w = 0; w < wells; w++) {
    let done = false;
    for (const nearWater of [true, false]) {
      for (let attempt = 0; attempt < 200 && !done; attempt++) {
        const q = rnd(WS);
        if (!tilesOk(q.x, q.y, WS, false) || !spaced(q, all) || count(q.x, q.y, WS, T.GRASS, 2) < 10 || (nearWater && count(q.x, q.y, WS, T.WATER, 6) < 3)) continue;
        place(q.x, q.y, B.WELL); state.inds.well.push({ x: q.x, y: q.y, lv: 1, water: 0, mined: 0 }); all.push(q); done = true;
      }
      if (done) break;
    }
  }
  // železný důl (na trávě), huť daleko od něj a továrna daleko od hutě
  const IS = SIZE[B.IRON], SMS = SIZE[B.SMELTER], FCS = SIZE[B.FACTORY], ironPairs = plan.iron;
  for (let pair = 0; pair < ironPairs; pair++) {
    let done = false;
    for (let attempt = 0; attempt < (pair ? 300 : 900) && !done; attempt++) {
      if (attempt === 300) { loose = true; gap = Math.min(IND_SPACING, 5); }   // první trojice musí na mapě být vždy
      const m = rnd(IS);
      if (!tilesOk(m.x, m.y, IS, false) || !spaced(m, all) || count(m.x, m.y, IS, T.GRASS, 3) < (loose ? 6 : 20)) continue;
      all.push(m);
      const sm = findPartner(m, SMS);
      if (!sm) { all.pop(); continue; }
      all.push(sm);
      const fc = findPartner(sm, FCS);
      if (!fc) { all.pop(); all.pop(); continue; }
      if (ironMine) { place(m.x, m.y, B.IRON); state.inds.iron.push({ x: m.x, y: m.y, lv: 1, ore: 0, mined: 0 }); }   // od roku IRON_END jen huť a továrna, ruda je z dovozu
      place(sm.x, sm.y, B.SMELTER); state.inds.smelter.push({ x: sm.x, y: sm.y, lv: 1, n: 0, ore: 0, coal: 0, steel: 0 });
      place(fc.x, fc.y, B.FACTORY); state.inds.factory.push({ x: fc.x, y: fc.y, lv: 1, n: 0, steel: 0, goods: 0 }); all.push(fc);
      done = true;
    }
    loose = false; gap = IND_SPACING;
  }
  // podniky i pás kolem nich (místo na zastávky) stojí na rovině; opakuje se, protože srovnání okolí může snížit sousední podnik
  const list = [].concat(...Object.keys(state.inds).map(t => state.inds[t].map(m => [m, SIZE[INDUSTRY_TYPES[t].code]])));
  for (let round = 0; round < 4; round++) {
    list.forEach(([m, s]) => flattenArea(Math.max(0, m.x - 1), Math.max(0, m.y - 1), s + 2));
    smoothHeights();
  }
}
