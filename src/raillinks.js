// Spojení kolejí (jako v OpenTTD): nová kolej se spojí jen podél tahu, s kolejí vedle sebe ne. Simulace, nezná obrazovku.
// Přerušené spoje drží mřížka state.cut (bit 1 = není spojeno s východním sousedem, bit 2 = s jižním; 0 = spojeno, tak jsou i všechny koleje ze starších her).
// Jestli se dvě sousední pole spojují, říká jediná funkce railJoined ve world.js. Tady se spoje jen nastavují: po stavbě joinRails, po nádraží joinStation, při bourání clearCuts a splitStation.
import { B } from './config.js';
import { state } from './state.js';
import { inMap, isRailPassable, railJoined, railLaneAxis, doorFaces, dgLinks } from './world.js';

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], keyOf = t => t.x + ',' + t.y;
// Pole, které se umí spojovat s rovnými sousedy. Depo sem nepatří: má jediná vrata a spojí se vždy s kolejí, na kterou míří.
const track = (x, y) => inMap(x, y) && !!isRailPassable(x, y) && state.rail[y][x] !== 2 && state.bld[y][x] !== B.RDEPOT;
function setCut(x, y, dx, dy, on) { const r = state.cut[dy < 0 ? y - 1 : y], a = dx < 0 ? x - 1 : x, bit = dx ? 1 : 2; if (r && a >= 0) r[a] = on ? r[a] | bit : r[a] & ~bit; }
const cutAround = tiles => tiles.forEach(({ x, y }) => { if (track(x, y)) SIDES.forEach(([dx, dy]) => { if (track(x + dx, y + dy)) setCut(x, y, dx, dy, true); }); });

// Spojí se konec tahu s polem (x, y), které leží hned před ním ve směru (dx, dy)? Jen čelně: vrata depa, nádraží, most nebo tunel v téže ose, trať, která dál vede stejným směrem, nebo volný konec koleje.
// strict = klepnutí na jedno pole a konec šikmé čáry: s průběžnou tratí ani s výhybkou v oblouku ne.
function faces(x, y, dx, dy, strict) {
  if (!inMap(x, y) || !isRailPassable(x, y) || state.rail[y][x] === 2) return false;
  if (state.bld[y][x] === B.RDEPOT) return doorFaces(x, y, -dx, -dy);
  const lane = railLaneAxis(x, y); if (lane) return lane === (dx ? 'x' : 'y');
  const side = [[dy, dx], [-dy, -dx]].filter(d => railJoined(x, y, ...d)).length, bend = dgLinks(x, y).some(g => g[0] * dx + g[1] * dy < 0);
  if (railJoined(x, y, dx, dy)) return !strict || (side < 2 && !bend);
  return !side && !bend;
}
// Spojí pole čáry za sebou a její konce s tím, na co míří čelem. fresh = množina „x,y“ polí s novou kolejí. Vrací, kolik spojů vzniklo mezi kolejemi, které tu už byly.
function linkLine(line, fresh) {
  let made = 0; const join = (t, d) => { const was = railJoined(t.x, t.y, ...d); setCut(t.x, t.y, ...d, false); if (!was && railJoined(t.x, t.y, ...d)) made++; };
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], d = [b.x - a.x, b.y - a.y];
    if (Math.abs(d[0]) + Math.abs(d[1]) === 1 && track(a.x, a.y) && track(b.x, b.y)) join(a, d);
  }
  const front = (t, d, strict) => { if (fresh.has(keyOf(t)) && track(t.x + d[0], t.y + d[1]) && faces(t.x + d[0], t.y + d[1], ...d, strict)) setCut(t.x, t.y, ...d, false); };
  if (line.length === 1) { SIDES.filter(d => faces(line[0].x + d[0], line[0].y + d[1], ...d, true)).forEach(d => { if (fresh.has(keyOf(line[0]))) setCut(line[0].x, line[0].y, ...d, false); }); return made; }
  [line, [...line].reverse()].forEach(l => {
    let i = l.length - 1; while (i >= 0 && !track(l[i].x, l[i].y)) i--; if (i < 0) return;   // konec tahu, který nešel postavit, se nepočítá
    const p = i ? l[i - 1] : l[0], q = i ? l[i] : l[1], dx = q.x - p.x, dy = q.y - p.y;
    if (dx && dy) { front(l[i], [dx, 0], true); front(l[i], [0, dy], true); } else front(l[i], [dx, dy]);
  });
  return made;
}
// Po položení kolejí, mostu nebo tunelu. line = pole tahu za sebou, laid = pole, na kterých před tahem kolej nebyla.
export function joinRails(line, laid) { cutAround(laid); return linkLine(line.filter((t, i) => !i || keyOf(t) !== keyOf(line[i - 1])), new Set(laid.map(keyOf))); }
// Nádraží p (plán z planStation): koleje se spojí podél, na koncích čelně s tratí a u širokého nádraží s rozjezdy (sloupec koleje napříč). Dvě tratě, které tudy už vedly odděleně, zůstanou oddělené.
export function joinStation(p, laid) {
  cutAround(laid); const fresh = new Set(laid.map(keyOf)), X = p.axis === 'x', at = (i, r) => X ? { x: p.o.x + i, y: p.o.y + r } : { x: p.o.x + r, y: p.o.y + i }, rows = [...Array(p.tracks).keys()];
  rows.forEach(r => linkLine([...Array(p.len).keys()].map(i => at(i, r)), fresh));
  if (p.tracks > 1) [-1, p.len].forEach(i => {
    const col = rows.map(r => at(i, r)), s = i < 0 ? 1 : -1; if (!col.every(t => track(t.x, t.y) && !state.bld[t.y][t.x])) return;
    col.forEach((t, r) => { setCut(t.x, t.y, X ? s : 0, X ? 0 : s, false); if (r && (fresh.has(keyOf(t)) || fresh.has(keyOf(col[r - 1])))) setCut(t.x, t.y, X ? 0 : -1, X ? -1 : 0, false); });
    if (col.every(t => fresh.has(keyOf(t)))) linkLine(col, fresh);   // nový rozjezd se svými konci napojí i na trať, která na něj míří
    col.forEach(t => { const dx = X ? -s : 0, dy = X ? 0 : -s; if (fresh.has(keyOf(t)) && faces(t.x + dx, t.y + dy, dx, dy)) setCut(t.x, t.y, dx, dy, false); });
  });
}
// Bourání: na prázdném poli žádné přerušení nezůstane.
export const clearCuts = tiles => tiles.forEach(t => SIDES.forEach(d => setCut(t.x, t.y, ...d, false)));
// Po zbourání nádraží jeho koleje zůstanou: dál jsou každá zvlášť, i když nádraží pochází ze starší hry.
export function splitStation(st, w, h) {
  const d = st.axis === 'y' ? [1, 0] : [0, 1];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (const s of [1, -1]) { const x = st.x + i, y = st.y + j; if (track(x + d[0] * s, y + d[1] * s)) setCut(x, y, d[0] * s, d[1] * s, true); }
}
