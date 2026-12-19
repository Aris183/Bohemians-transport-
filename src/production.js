// Denní výroba: lesní těžby kácejí les, vykácený les znovu roste.
import { N, T, LUMBER_RADIUS, REGROW_DAYS, REGROW_STOCK } from './config.js';
import { state } from './state.js';

export function dailyProduction() {
  state.lumbers.forEach(m => {
    let best = null, bd = 99;
    for (let dy = -LUMBER_RADIUS; dy <= LUMBER_RADIUS; dy++) for (let dx = -LUMBER_RADIUS; dx <= LUMBER_RADIUS; dx++) {
      const x = m.x + dx, y = m.y + dy;
      if (x < 0 || y < 0 || x >= N || y >= N || state.stock[y][x] <= 0) continue;
      const d = Math.abs(dx) + Math.abs(dy);
      if (d < bd) { bd = d; best = { x, y }; }
    }
    if (best) {
      state.stock[best.y][best.x]--; state.bw[m.y][m.x]++;
      state.hudDirty = true; state.redraw = true;
      if (state.stock[best.y][best.x] <= 0) { state.map[best.y][best.x] = T.GRASS; state.regrow.push({ x: best.x, y: best.y, t: REGROW_DAYS }); }
    }
  });
  state.regrow = state.regrow.filter(r => {
    if (--r.t > 0) return true;
    if (state.map[r.y][r.x] === T.GRASS && !state.bld[r.y][r.x] && !state.road[r.y][r.x]) {
      state.map[r.y][r.x] = T.FOREST; state.stock[r.y][r.x] = REGROW_STOCK; state.redraw = true;
    }
    return false;
  });
}
