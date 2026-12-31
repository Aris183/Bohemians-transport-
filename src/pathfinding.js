// Hledání nejkratší cesty po silnici (prohledávání do šířky).
import { N, NY } from './config.js';
import { state } from './state.js';
import { mayGo } from './oneway.js';
import { shutCells } from './valka.js';   // zavřený most v příběhu
import { isPassable, laneAxis, isRailPassable, isWired, railLaneAxis, dgAllowed, railJoined, roadJoined, dgLinks, hop, inMap } from './world.js';

// Vrací seznam polí od startu k nejbližšímu poli, pro které isGoal(x, y) platí, nebo null.
// rail = true: hledá po kolejích (vlak), jinak po silnicích.
// avoid = množina "x,y" polí, kterými se neprojde; elec = jen po kolejích s trolejí (elektrická lokomotiva); gate(x, y, dx, dy) = smí se z pole tímto směrem? (jednosměrné semafory, viz traffic.js)
// Navštívená pole se značí číslem hledání do připravených polí (index = y * N + x), takže se nic nemaže a netvoří se texty „x,y“ (na velké mapě několikrát rychlejší).
let seen = new Int32Array(0), prev = seen, queue = seen, run = 0;
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Mezi poli b → a se jelo spodem: doplní vynechaná pole (u = pod zemí, viz deep.js).
function below(path, a, b) { const ax = a % N, ay = Math.floor(a / N), dx = Math.sign(b % N - ax), dy = Math.sign(Math.floor(b / N) - ay); for (let x = ax + dx, y = ay + dy; y * N + x !== b && inMap(x, y); x += dx, y += dy) path.push({ x, y, u: 1 }); }
export function bfs(sx, sy, isGoal, rail, avoid, elec, gate) {
  if (seen.length !== N * NY) { seen = new Int32Array(N * NY); prev = new Int32Array(N * NY); queue = new Int32Array(N * NY); run = 0; }
  const pass = rail && elec ? isWired : rail ? isRailPassable : isPassable, lane = rail ? railLaneAxis : laneAxis;
  const shut = shutCells(), s0 = sy * N + sx; let len = 1; queue[0] = s0; seen[s0] = ++run;
  for (let i = 0; i < len; i++) {
    const c = queue[i], cx = c % N, cy = (c - cx) / N;
    if (c !== s0 && isGoal(cx, cy)) {
      const path = []; for (let k = c; k !== s0; k = prev[k]) { path.push({ x: k % N, y: Math.floor(k / N) }); if (state.deep) below(path, k, prev[k]); }
      return path.reverse();
    }
    const moves = rail && state.dg[cy][cx] ? [...SIDES, ...dgLinks(cx, cy)] : SIDES;   // vlak jede i po šikmých spojích (45°)
    let a0;   // osa pole, ze kterého se jede (stačí zjistit jednou)
    for (const d of moves) {
      let x = cx + d[0], y = cy + d[1];
      if (x < 0 || y < 0 || x >= N || y >= NY) continue;
      const h = state.deep && !(d[0] && d[1]) ? hop(rail, cx, cy, d[0], d[1]) : null; if (h) { x = h.x; y = h.y; }   // tunel pod jinou silnicí nebo kolejí: pokračuje se až za ní
      const k = y * N + x;
      if (seen[k] === run || !pass(x, y) || (shut && shut.has(k)) || (avoid && avoid.has(x + ',' + y)) || (gate && i && !gate(cx, cy, d[0], d[1]))) continue;
      if (!rail && !mayGo(cx, cy, d[0], d[1])) continue;   // do protisměru jednosměrky ne (oneway.js)
      const diag = d[0] && d[1];
      if (a0 === undefined) a0 = lane(cx, cy);
      if (diag) { if (!dgAllowed(x, y) || !dgAllowed(cx, cy)) continue; }   // šikmo se nevjíždí na nádraží, most ani do tunelu
      else if (!h && !(rail ? railJoined : roadJoined)(cx, cy, d[0], d[1], a0)) continue;   // spojené koleje nebo silnice (world.js): i zastávka, most, tunel a vrata depa
      seen[k] = run; prev[k] = c; queue[len++] = k;
    }
  }
  return null;
}
