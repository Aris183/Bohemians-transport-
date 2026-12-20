// Hledání nejkratší cesty po silnici (prohledávání do šířky).
import { N } from './config.js';
import { state } from './state.js';
import { isPassable, bridgeAxis } from './world.js';

// Vrací seznam polí od startu k nejbližšímu poli, pro které isGoal(x, y) platí, nebo null.
export function bfs(sx, sy, isGoal) {
  const s0 = sx + ',' + sy, q = [[sx, sy]], prev = {}, seen = { [s0]: 1 };
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    if (!(c[0] === sx && c[1] === sy) && isGoal(c[0], c[1])) {
      const path = []; let k = c[0] + ',' + c[1];
      while (k !== s0) { const a = k.split(','); path.unshift({ x: +a[0], y: +a[1] }); k = prev[k]; }
      return path;
    }
    for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = c[0] + d[0], y = c[1] + d[1];
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      const k = x + ',' + y;
      if (seen[k] || !isPassable(x, y)) continue;
      const ax = d[0] ? 'x' : 'y';   // na most a z mostu se jezdí jen po jeho délce, ne ze strany
      if ((state.bridge[y][x] && bridgeAxis(x, y) !== ax) || (state.bridge[c[1]][c[0]] && bridgeAxis(c[0], c[1]) !== ax)) continue;
      seen[k] = 1; prev[k] = c[0] + ',' + c[1]; q.push([x, y]);
    }
  }
  return null;
}
