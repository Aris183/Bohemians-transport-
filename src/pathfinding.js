// Hledání nejkratší cesty po silnici (prohledávání do šířky).
import { N } from './config.js';
import { state } from './state.js';
import { isPassable, laneAxis, isRailPassable, isWired, railLaneAxis, depotDoor, dgLinks } from './world.js';

// Vrací seznam polí od startu k nejbližšímu poli, pro které isGoal(x, y) platí, nebo null.
// rail = true: hledá po kolejích (vlak), jinak po silnicích.
// avoid = množina "x,y" polí, kterými se neprojde; elec = jen po kolejích s trolejí (elektrická lokomotiva); gate(x, y, dx, dy) = smí se z pole tímto směrem? (jednosměrné semafory, viz traffic.js)
export function bfs(sx, sy, isGoal, rail, avoid, elec, gate) {
  const pass = rail && elec ? isWired : rail ? isRailPassable : isPassable, lane = rail ? railLaneAxis : laneAxis;
  const s0 = sx + ',' + sy, q = [[sx, sy]], prev = {}, seen = { [s0]: 1 };
  for (let i = 0; i < q.length; i++) {
    const c = q[i];
    if (!(c[0] === sx && c[1] === sy) && isGoal(c[0], c[1])) {
      const path = []; let k = c[0] + ',' + c[1];
      while (k !== s0) { const a = k.split(','); path.unshift({ x: +a[0], y: +a[1] }); k = prev[k]; }
      return path;
    }
    const moves = rail ? [[1, 0], [-1, 0], [0, 1], [0, -1], ...dgLinks(c[0], c[1])] : [[1, 0], [-1, 0], [0, 1], [0, -1]];   // vlak jede i po šikmých spojích (45°)
    for (const d of moves) {
      const x = c[0] + d[0], y = c[1] + d[1];
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      const k = x + ',' + y;
      if (seen[k] || !pass(x, y) || (avoid && avoid.has(k)) || (gate && i && !gate(c[0], c[1], d[0], d[1]))) continue;
      const diag = d[0] && d[1];
      if (rail && !diag && (state.rail[y][x] === 2 || state.rail[c[1]][c[0]] === 2)) continue;   // pole jen se šikmou kolejí se s rovnými sousedy nespojuje
      if (diag) { if (lane(x, y) || lane(c[0], c[1])) continue;   // šikmo se nevjíždí na nádraží, most ani do tunelu
        seen[k] = 1; prev[k] = c[0] + ',' + c[1]; q.push([x, y]); continue; }
      const dc = depotDoor(c[0], c[1]), dn = depotDoor(x, y);   // do depa a z něj jen vraty
      if ((dc && (dc[0] !== d[0] || dc[1] !== d[1])) || (dn && (dn[0] !== -d[0] || dn[1] !== -d[1]))) continue;
      const ax = d[0] ? 'x' : 'y';   // na most a průjezdnou zastávku se jezdí jen po jejich délce, ne ze strany
      const a1 = lane(x, y), a0 = lane(c[0], c[1]);
      if ((a1 && a1 !== ax) || (a0 && a0 !== ax)) continue;
      seen[k] = 1; prev[k] = c[0] + ',' + c[1]; q.push([x, y]);
    }
  }
  return null;
}
