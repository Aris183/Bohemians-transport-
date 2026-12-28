// Elektrifikace tratí: stavba a odstranění troleje. Simulace, nezná obrazovku. Mřížka state.wire[y][x] = 1 tam, kde nad kolejí visí trolej.
// Stožáry se neukládají, dopočítají se při kreslení. Elektrická lokomotiva jezdí jen pod trolejí (pathfinding.js, trucks.js).
import { czk } from './currency.js';
import { state } from './state.js';
import { COST, DEMOLISH_COST, B } from './config.js';
import { bfs } from './pathfinding.js';
import { inMap, isRailPassable, stationAtTile, stW, stH } from './world.js';
import { spend } from './buildings.js';
import { book } from './finance.js';
import { railOwner } from './owner.js';
import { touchPower, unpowered } from './power.js';

// Kudy trolej povede: tah od koleje ke koleji jde po trati (i zatáčkami, mosty a tunely); nádraží se elektrifikuje celé.
function wirePath(a, b) {
  if (!inMap(a.x, a.y) || !isRailPassable(a.x, a.y) || railOwner(a.x, a.y)) return null;
  const p = a.x === b.x && a.y === b.y ? [] : inMap(b.x, b.y) && isRailPassable(b.x, b.y) ? bfs(a.x, a.y, (x, y) => x === b.x && y === b.y, true) : null;
  if (!p) return null;
  const seen = new Set(), out = [], add = (x, y) => { const k = x + ',' + y; if (!seen.has(k) && state.bld[y][x] !== B.RDEPOT) { seen.add(k); out.push({ x, y }); } };   // depo trolej nepotřebuje
  [{ x: a.x, y: a.y }, ...p].forEach(t => {
    const st = state.bld[t.y][t.x] === B.RSTOP ? stationAtTile(t.x, t.y) : null;
    if (st) { for (let j = 0; j < stH(st); j++) for (let i = 0; i < stW(st); i++) add(st.x + i, st.y + j); } else add(t.x, t.y);
  });
  // široké nádraží: k trase patří i oblouky z jeho dalších kolejí (nejvýš 8 polí), aby na ně elektrické vlaky dojely
  const wide = new Set(out.map(t => state.bld[t.y][t.x] === B.RSTOP ? stationAtTile(t.x, t.y) : null).filter(s => s && (s.tracks || 1) > 1)), main = new Set([a.x + ',' + a.y, ...p.map(t => t.x + ',' + t.y)]);
  wide.forEach(s => {
    const w = stW(s), h = stH(s), own = new Set(); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) own.add((s.x + i) + ',' + (s.y + j));
    const alongX = s.axis !== 'y', n = alongX ? h : w;
    for (let r = 0; r < n; r++) for (const end of [0, 1]) {
      const x = alongX ? s.x + end * (w - 1) : s.x + r, y = alongX ? s.y + r : s.y + end * (h - 1);
      const q = bfs(x, y, (u, v) => main.has(u + ',' + v) && !own.has(u + ',' + v), true, own);
      if (q && q.length <= 8) q.forEach(t => add(t.x, t.y));
    }
  });
  return out;
}
// Náhled tahu. Když už je celý úsek pod trolejí, tah ji odstraní (výkup mědi).
export function planWire(a, b) {
  const path = wirePath(a, b);
  if (!path || !path.length) return { mode: 'wire', tiles: [{ x: b.x, y: b.y, ok: false }], cost: 0, ok: 0, msg: 'Trolej se táhne <b>po kolejích</b>: začni na koleji a skonči na koleji, která s ní souvisí.' };
  const remove = path.every(t => state.wire[t.y][t.x]), need = path.filter(t => remove || !state.wire[t.y][t.x]), cost = need.length * (remove ? DEMOLISH_COST.wire : COST.wire), rich = state.money >= cost;
  return { mode: 'wire', tiles: path.map(t => ({ x: t.x, y: t.y, ok: rich })), cost, ok: rich ? path.length : 0, remove, need,
    msg: !rich ? 'Na trolej chybí peníze (' + cost + ' ' + czk() + ').' : remove ? '<b>Odstranit trolej:</b> ' + need.length + ' polí, výkup mědi +' + (-cost) + ' ' + czk() + '. Pusť prst.'
      : '<b>Trolej:</b> ' + need.length + ' polí za ' + cost + ' ' + czk() + (path.length > need.length ? ' (' + (path.length - need.length) + ' polí ji už má)' : '') + '. Pusť prst a postaví se.' };
}
export function commitWire(a, b) {
  const p = planWire(a, b); if (!p.ok) return p.msg;
  const last = p.tiles[p.tiles.length - 1];
  p.need.forEach(t => { state.wire[t.y][t.x] = p.remove ? 0 : 1; });
  if (p.cost > 0) spend(p.cost, last.x, last.y);
  else { state.money -= p.cost; book('scrap', -p.cost); state.pops.push({ x: last.x, y: last.y, t: 0, text: '+' + (-p.cost) + ' ' + czk() }); }
  state.trucks.forEach(k => { if (k.out && k.type === 'train') k.path = k.path.slice(0, 1); });   // vlaky si najdou cestu znovu
  touchPower(); state.hudDirty = true; state.redraw = true;
  return p.remove ? 'Trolej odstraněna (' + p.need.length + ' polí).' : 'Trolej natažena: ' + p.need.length + ' polí za ' + p.cost + ' ' + czk() + '. ' + (unpowered(last.x, last.y) ? '🔴 Zatím je <b>bez proudu</b>: postav u ní měnírnu (Infrastruktura → Měnírna).' : 'Pojedou po ní elektrické lokomotivy.');
}
// Po bourání: trolej bez koleje nezůstane viset.
export function dropWire(tiles) { tiles.forEach(t => { if (state.wire[t.y][t.x] && !isRailPassable(t.x, t.y)) { state.wire[t.y][t.x] = 0; touchPower(); } }); }
