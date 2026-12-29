// Denní výroba: lesní těžby kácejí les, pily dřevo zpracují na prkna, vykácený les znovu roste.
import { N, NY, T, B, SIZE, levelOf, nearOf, MWH_PER_COAL, COAL_STOCK_MAX, QUARRY_STOCK_MAX, BRICK_STOCK_MAX, FARM_STOCK_MAX, MILL_STOCK_MAX, IRON_STOCK_MAX, STEEL_STOCK_MAX, GOODS_STOCK_MAX, WELL_STOCK_MAX, TOWER_STOCK_MAX, WATER_PER_POP, REGROW_DAYS, REGROW_STOCK } from './config.js';
import { state } from './state.js';
import { rectDist, boxOf } from './world.js';
import { noteTown } from './growth.js';
import { heatStep, workOut, WORK } from './power.js';
import { bonus, serviceOf } from './stoprating.js';
import { importStep } from './import.js';
import { nuclearStep } from './nuclear.js';
import { breweryStep } from './brewery.js';
import { brickStep, sandStep } from './sandpit.js';

// Surovinu (les, uhlí) se těží do skladu, až když u podniku stojí nakládací zastávka nebo nádraží. Do té doby nic nevzniká ani se neskladuje.
export const hasLoadStop = (m, code) => state.stations.some(st => { if ((st.kind !== 'load' && st.kind !== 'rail') || Math.abs(st.x - m.x) > 80 || Math.abs(st.y - m.y) > 80) return false; const q = boxOf(st); return rectDist(q.x, q.y, q.w, m.x, m.y, SIZE[code], q.h) <= nearOf(m); });

// Vzdálenost pole (x, y) od lesní těžby (součet vodorovné a svislé vzdálenosti od jejího okraje).
function distTo(m, x, y) {
  const s = SIZE[B.LUMBER];
  return Math.max(m.x - x, 0, x - (m.x + s - 1)) + Math.max(m.y - y, 0, y - (m.y + s - 1));
}
// Kolik polí lesa a kolik dřeva je v dosahu lesní těžby m.
export function forestNear(m) {
  const s = SIZE[B.LUMBER], R = levelOf(m).radius; let tiles = 0, wood = 0;
  for (let y = m.y - R; y < m.y + s + R; y++) for (let x = m.x - R; x < m.x + s + R; x++)
    if (x >= 0 && y >= 0 && x < N && y < NY && state.stock[y][x] > 0) { tiles++; wood += state.stock[y][x]; }
  return { tiles, wood };
}

export function dailyProduction() {
  const s = SIZE[B.LUMBER];
  state.inds.lumber.forEach(m => {
    if (!hasLoadStop(m, B.LUMBER)) return;   // bez zastávky se netěží
    const R = levelOf(m).radius;
    m.ef = (m.ef || 0) + levelOf(m).out * bonus(serviceOf(m)); let n = Math.floor(m.ef + 1e-6); m.ef = Math.round((m.ef - n) * 1000) / 1000;
    for (; n > 0; n--) {   // úroveň určuje, kolik kusů dřeva se vytěží za den
    let best = null, bd = 99;
    for (let y = m.y - R; y < m.y + s + R; y++) for (let x = m.x - R; x < m.x + s + R; x++) {
      if (x < 0 || y < 0 || x >= N || y >= NY || state.stock[y][x] <= 0) continue;
      const d = distTo(m, x, y);
      if (d < bd) { bd = d; best = { x, y }; }
    }
    if (best) {
      state.stock[best.y][best.x]--; state.bw[m.y][m.x]++;
      state.hudDirty = true; state.redraw = true;
      if (state.stock[best.y][best.x] <= 0) { state.map[best.y][best.x] = T.GRASS; state.regrow.push({ x: best.x, y: best.y, t: REGROW_DAYS }); }
    } else break;
    }
  });
  state.inds.sawmill.forEach(p => {
    const k = Math.min(workOut(p), p.wood);
    if (k > 0) { p.work = WORK; p.wood -= k; p.planks += k; state.hudDirty = true; }
  });
  state.inds.coal.forEach(m => {   // uhelný důl těží ze zásoby (ložisko); vyčerpaný důl stojí, dokud hráč nehloubí novou šachtu
    if (!hasLoadStop(m, B.COAL)) return;   // bez nakládací zastávky se netěží
    const k = Math.min(workOut(m), m.reserve, COAL_STOCK_MAX - m.coal);   // plný sklad = důl netěží, zásoba v ložisku se neplýtvá
    if (k > 0) { m.work = WORK; m.reserve -= k; m.coal += k; m.mined = (m.mined || 0) + k; state.hudDirty = true; }
  });
  state.inds.quarry.forEach(m => {   // lom těží kámen do skladu (nevyčerpatelný); plný sklad = netěží
    if (!hasLoadStop(m, B.QUARRY)) return;
    const k = Math.min(workOut(m), QUARRY_STOCK_MAX - m.stone);
    if (k > 0) { m.work = WORK; m.stone += k; m.mined = (m.mined || 0) + k; state.hudDirty = true; }
  });
  state.inds.brick.forEach(p => {   // cihelna vypaluje z kamene cihly (1 : 1); plný sklad cihel ji zastaví
    if (brickStep(p, workOut(p), BRICK_STOCK_MAX) > 0) { p.work = WORK; state.hudDirty = true; }   // písek je druhá možnost místo kamene (sandpit.js)
  });
  state.inds.farm.forEach(m => {   // farma pěstuje obilí do skladu (nevyčerpatelná); plný sklad = nic nepřibývá
    if (!hasLoadStop(m, B.FARM)) return;
    const k = Math.min(workOut(m), FARM_STOCK_MAX - m.grain);
    if (k > 0) { m.work = WORK; m.grain += k; m.mined = (m.mined || 0) + k; state.hudDirty = true; }
  });
  state.inds.mill.forEach(p => {   // mlýn semele obilí na jídlo (1 : 1); plný sklad jídla ho zastaví
    const k = Math.min(workOut(p), p.grain, MILL_STOCK_MAX - p.food);
    if (k > 0) { p.work = WORK; p.grain -= k; p.food += k; state.hudDirty = true; }
  });
  state.inds.iron.forEach(m => {   // železný důl těží rudu do skladu (nevyčerpatelný); plný sklad = nic nepřibývá
    if (!hasLoadStop(m, B.IRON)) return;
    const k = Math.min(workOut(m), IRON_STOCK_MAX - m.ore);
    if (k > 0) { m.work = WORK; m.ore += k; m.mined = (m.mined || 0) + k; state.hudDirty = true; }
  });
  state.inds.smelter.forEach(p => {   // huť taví rudu s uhlím na ocel (1 ruda + 1 uhlí = 1 ocel); chybí-li jedno, netaví
    const k = Math.min(workOut(p), p.ore, p.coal, STEEL_STOCK_MAX - p.steel);
    if (k > 0) { p.work = WORK; p.ore -= k; p.coal -= k; p.steel += k; state.hudDirty = true; }
  });
  state.inds.factory.forEach(p => {   // továrna vyrábí z oceli výrobky (1 : 1)
    const k = Math.min(workOut(p), p.steel, GOODS_STOCK_MAX - p.goods);
    if (k > 0) { p.work = WORK; p.steel -= k; p.goods += k; state.hudDirty = true; }
  });
  state.inds.well.forEach(m => {   // studna dává vodu do skladu (nevyčerpatelná); plný sklad = nic nepřibývá
    if (!hasLoadStop(m, B.WELL)) return;
    const k = Math.min(workOut(m), WELL_STOCK_MAX - m.water);
    if (k > 0) { m.work = WORK; m.water += k; m.mined = (m.mined || 0) + k; state.hudDirty = true; }
  });
  state.inds.tower.forEach(w => {   // vodojem: město z něj denně odebírá vodu podle počtu obyvatel; odebraná voda se počítá jako dodávka (potřeba Voda)
    w.water = Math.min(w.water, TOWER_STOCK_MAX);
    const t = state.towns.find(q => q.id === w.town); if (!t) return;
    w.frac = (w.frac || 0) + t.pop * WATER_PER_POP;
    const k = Math.min(Math.floor(w.frac), w.water);
    if (k > 0) { w.water -= k; w.frac -= k; noteTown(t.id, 'water', k); state.hudDirty = true; }
    else if (w.water <= 0) w.frac = Math.min(w.frac, 1);
  });
  state.inds.power.forEach(p => {   // elektrárna spaluje uhlí (stejně rychle, ať vlaky jezdí, nebo ne); podle toho má výkon pro trolej (power.js)
    const k = Math.min(levelOf(p).out, p.coal);
    if (k > 0) { p.coal -= k; p.mwh += k * MWH_PER_COAL; state.hudDirty = true; }
    heatStep(p, k);
  });
  sandStep(hasLoadStop); breweryStep(hasLoadStop);   // chmelnice, pivovar a vinohrad
  importStep(); nuclearStep();   // dovoz na hraniční nádraží a spotřeba paliva
  state.regrow = state.regrow.filter(r => {
    if (--r.t > 0) return true;
    if (state.map[r.y][r.x] === T.GRASS && !state.bld[r.y][r.x] && !state.road[r.y][r.x] && !state.rail[r.y][r.x]) {
      state.map[r.y][r.x] = T.FOREST; state.stock[r.y][r.x] = REGROW_STOCK; state.redraw = true;
    }
    return false;
  });
}
