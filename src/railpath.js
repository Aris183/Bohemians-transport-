// Kudy povede tah kolejí, který nemíří přesně rovně ani přesně pod 45°: rovná a šikmá část za sebou tak, aby trať skončila přesně pod prstem.
// Tak se ze šikmé koleje přejde do rovné a obě hotové tratě se napojí i těsně za hranou svahu. Simulace, nezná obrazovku. Volá buildings.js (planPath).
import { inMap, isRailPassable, dgLinks, railJoined } from './world.js';

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], sgn = Math.sign;
const arms = (x, y) => inMap(x, y) && isRailPassable(x, y) ? [...SIDES.filter(d => railJoined(x, y, ...d)), ...dgLinks(x, y)] : [];
// Jak ostře trať zahne, když do pole přijde hotovou kolejí a odejde směrem d: 0 = rovně, 1 = o 45°, 2 = o 90°, 3 a 4 = zpátky.
function turn(x, y, d) {
  const l = arms(x, y); if (!l.length) return -1;
  return Math.min(...l.map(a => Math.round(Math.acos(Math.max(-1, Math.min(1, -(a[0] * d[0] + a[1] * d[1]) / Math.hypot(...a) / Math.hypot(...d)))) / (Math.PI / 4))));
}
const COST = [0, 1, 6, 40, 60], bend = t => t < 0 ? 0 : COST[t];
// Konec tahu na volném poli těsně před koncem hotové trati: míří na něj čelem?
const ahead = (b, d) => d[0] && d[1] || !inMap(b.x + d[0], b.y + d[1]) ? false : turn(b.x + d[0], b.y + d[1], d) === 0;
const walk = (a, parts) => { const out = [{ x: a.x, y: a.y }]; let p = a; for (const [d, n] of parts) for (let i = 0; i < n; i++) { p = { x: p.x + d[0], y: p.y + d[1] }; out.push(p); } return out; };
const gapTo = (tiles, trace) => tiles.reduce((s, t) => s + Math.min(...trace.map(q => Math.hypot(q.x - t.x, q.y - t.y))), 0) / tiles.length;

// Vrací pole tahu z a do b za sebou, nebo null (stačí obyčejná rovná nebo šikmá čára). trace = kudy vedl prst, test(tiles) → pokuta za výšky a překážky (0 = jde celé).
export function railPath(a, b, trace, test) {
  const dx = b.x - a.x, dy = b.y - a.y, big = Math.max(Math.abs(dx), Math.abs(dy)), m = Math.min(Math.abs(dx), Math.abs(dy)), k = big - m; if (!m || !k) return null;
  const s = Math.abs(dx) > Math.abs(dy) ? [sgn(dx), 0] : [0, sgn(dy)], g = [sgn(dx), sgn(dy)];
  const near = d => ahead(b, d), rail = isRailPassable(b.x, b.y) || near(s) || near([g[0] - s[0], g[1] - s[1]]);
  if (!rail && (m * 2 <= big || k < Math.max(2, Math.round(big * 0.25)))) return null;   // jen nepřesný rovný nebo šikmý tah
  const list = []; for (let i = 0; i <= k; i++) list.push([[s, i], [g, m], [s, k - i]]); for (let i = 1; i < m; i++) list.push([[g, i], [s, k], [g, m - i]]);
  const best = list.map(l => {
    const p = l.filter(q => q[1]), first = p[0][0], last = p[p.length - 1][0], t0 = turn(a.x, a.y, first), t1 = turn(b.x, b.y, [-last[0], -last[1]]); let c = bend(t0) + bend(t1) + (p.length - 1) + (p.length > 2 && p[1][1] < 2 ? 1.5 : 0);
    if (t1 < 0 && near(last)) c -= 1.5; const tiles = walk(a, p); if (trace && trace.length > 2) c += gapTo(tiles, trace) * 1.5; if (p.length === 2 && Math.min(p[0][1], p[1][1]) < 2) c += 0.4; return { tiles, c };
  }).sort((p, q) => p.c - q.c);
  let win = null; const tries = Math.max(3, Math.min(14, Math.floor(260 / big)));   // dlouhý tah: míň pokusů, ať náhled neškube
  for (let i = 0; i < best.length && i < tries; i++) { const q = best[i]; if (win && q.c >= win.c) break; q.c += test(q.tiles); if (!win || q.c < win.c) win = q; }
  win.tiles.path = true; return win.tiles;
}
