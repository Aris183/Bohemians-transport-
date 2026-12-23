// Hledání nejkratší cesty po silnici (prohledávání do šířky).
import { N } from './config.js';
import { state } from './state.js';
import { isPassable, laneAxis, isRailPassable, isWired, railLaneAxis, railJoined, depotDoor, dgLinks } from './world.js';

// Vrací seznam polí od startu k nejbližšímu poli, pro které isGoal(x, y) platí, nebo null.
// rail = true: hledá po kolejích (vlak), jinak po silnicích.
// avoid = množina "x,y" polí, kterými se neprojde; elec = jen po kolejích s trolejí (elektrická lokomotiva); gate(x, y, dx, dy) = smí se z pole tímto směrem? (jednosměrné semafory, viz traffic.js)
// Navštívená pole se značí číslem hledání do připravených polí (index = y * N + x), takže se nic nemaže a netvoří se texty „x,y“ (na velké mapě několikrát rychlejší).
let seen = new Int32Array(0), prev = seen, queue = seen, run = 0;
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export function bfs(sx, sy, isGoal, rail, avoid, elec, gate) {
  if (seen.length !== N * N) { seen = new Int32Array(N * N); prev = new Int32Array(N * N); queue = new Int32Array(N * N); run = 0; }
  const pass = rail && elec ? isWired : rail ? isRailPassable : isPassable, lane = rail ? railLaneAxis : laneAxis;
  const s0 = sy * N + sx; let len = 1; queue[0] = s0; seen[s0] = ++run;
  for (let i = 0; i < len; i++) {
    const c = queue[i], cx = c % N, cy = (c - cx) / N;
    if (c !== s0 && isGoal(cx, cy)) {
      const path = []; for (let k = c; k !== s0; k = prev[k]) path.push({ x: k % N, y: Math.floor(k / N) });
      return path.reverse();
    }
    const moves = rail && state.dg[cy][cx] ? [...SIDES, ...dgLinks(cx, cy)] : SIDES;   // vlak jede i po šikmých spojích (45°)
    let a0;   // osa pole, ze kterého se jede (stačí zjistit jednou)
    for (const d of moves) {
      const x = cx + d[0], y = cy + d[1];
      if (x < 0 || y < 0 || x >= N || y >= N) continue;
      const k = y * N + x;
      if (seen[k] === run || !pass(x, y) || (avoid && avoid.has(x + ',' + y)) || (gate && i && !gate(cx, cy, d[0], d[1]))) continue;
      const diag = d[0] && d[1];
      if (a0 === undefined) a0 = lane(cx, cy);
      if (diag) { if (lane(x, y) || a0) continue; }   // šikmo se nevjíždí na nádraží, most ani do tunelu
      else if (rail) { if (!railJoined(cx, cy, d[0], d[1], a0)) continue; }   // spojené koleje (world.js): i nádraží, most, tunel a vrata depa
      else {
        const dc = depotDoor(cx, cy), dn = depotDoor(x, y);   // do depa a z něj jen vraty
        if ((dc && (dc[0] !== d[0] || dc[1] !== d[1])) || (dn && (dn[0] !== -d[0] || dn[1] !== -d[1]))) continue;
        const ax = d[0] ? 'x' : 'y', a1 = lane(x, y);   // na most a průjezdnou zastávku se jezdí jen po jejich délce, ne ze strany
        if ((a1 && a1 !== ax) || (a0 && a0 !== ax)) continue;
      }
      seen[k] = run; prev[k] = c; queue[len++] = k;
    }
  }
  return null;
}
