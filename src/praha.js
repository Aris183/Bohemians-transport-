// Praha: na každé nové mapě s městy stojí právě jednou a jako první. Kolem Staroměstského náměstí a na Hradčanech má poznatelné stavby (SIGHTS v sights.js).
// Pražské stavby se umisťují dřív než boční ulice, takže nestojí v osách hlavních ulic. Co se nevejde, vynechá se (Hrad a Týn se staví vždy první).
import { floorAt } from './hraze.js';
import { mapSide, NY, N, T } from './config.js';
import { state } from './state.js';
import { inMap, isFlat, tileCorners } from './world.js';
import { bareTile, levelled, midLevel, placeSight, sightDef, spanOf, terrace } from './sights.js';
import { fronts, pave, putAt, squareSide, wayTo } from './squares.js';

export const PRAHA = 'Praha', prahaR = () => mapSide() < 100 ? 10 : 12;
const wetNear = (x, y, r) => { for (let b = y - r; b <= y + r; b++) for (let a = x - r; a <= x + r; a++) if (inMap(a, b) && state.map[b][a] === T.WATER) return true; return false; };
// Místa pro střed Prahy od nejlepšího: hodně souše bez podniků, voda do 5 polí, svah poblíž, spíš uprostřed mapy.
export function prahaSites(near) {   // near = jen poblíž tohoto místa (skutečná mapa)
  const R = prahaR(), out = [];
  const R0 = 9, lo = c => near ? Math.max(7, c - R0) : 7, hi = (c, n) => near ? Math.min(n - 7, c + R0) : n - 7;
  for (let y = lo(near && near.y); y < hi(near && near.y, NY); y += 2) for (let x = lo(near && near.x); x < hi(near && near.x, N); x += 2) {
    let free = 0, all = 0, top = 0, wet = false; for (let b = y - R; b <= y + R; b += 2) for (let a = x - R; a <= x + R; a += 2) { all++; if (!inMap(a, b)) continue; if (state.map[b][a] === T.WATER) { if (Math.max(Math.abs(a - x), Math.abs(b - y)) < 6) wet = true; continue; } if (!state.bld[b][a]) free++; top = Math.max(top, state.hgt[b][a]); }
    let ok = true; for (let b = y - 3; b <= y + 3 && ok; b++) for (let a = x - 3; a <= x + 3; a++) if (!bareTile(a, b)) { ok = false; break; } if (!ok) continue;
    out.push({ x, y, s: free / all * 6 + (wet ? 1.2 : 0) + Math.min(2, top - state.hgt[y][x]) * 0.35 - Math.hypot(x - N / 2, y - NY / 2) / mapSide() * 2.5 });
  }
  return out.sort((a, b) => b.s - a.s);
}
const dist = (r, x, y) => Math.hypot(r.x + r.w / 2 - x - 0.5, r.y + r.h / 2 - y - 0.5);
// Po náměstí a hlavních ulicích: Týn, radnice s orlojem, Hradčany, Prašná brána, most.
export function prahaCore(t, roads) {
  const f = fronts(t.sq[0]), id = t.id; putAt('tyn', f, p => (p.d === 2 ? 0 : 5) + p.mid, id); putAt('orloj', f, p => (p.d === 0 ? 0 : 5) + p.mid, id);
  const bridge = stoneBridge(t, roads), c = castleHill(t, bridge), by = c && ((x, y) => x >= c.x - 1 && x <= c.x + c.w && y >= c.y - 1 && y <= c.y + c.h && !((x < c.x || x >= c.x + c.w) && (y < c.y || y >= c.y + c.h)));
  if (c) { const way = wayTo(roads, by, 300); if (way) pave(way, roads); }
  putAt('prasna', f, p => (p.d === 3 ? 0 : 3) - p.mid, id);
}
// Hradčany 5 × 2 na kopci (nebo za řekou) 5 až 9 polí od náměstí, průčelím k městu; k bráně dovede ulice.
function castleHill(t, bridge) {
  const list = []; for (let far = 9; far <= 12 && !list.length; far += 3) for (let y = t.y - far; y <= t.y + far; y++) for (let x = t.x - far; x <= t.x + far; x++) for (let d = 0; d < 4; d++) {
    const [w, h] = spanOf('hradcany', d), r = { x, y, w, h }, q = dist(r, t.x, t.y); if (q < 5 || q > far) continue; const vx = t.x - x - w / 2, vy = t.y - y - h / 2; if ((Math.abs(vx) > Math.abs(vy)) !== (d % 2 === 0) || (d % 2 ? Math.sign(vy) !== (d === 1 ? 1 : -1) : Math.sign(vx) !== (d === 0 ? 1 : -1))) continue;
    let ok = true; for (let b = y; b < y + h && ok; b++) for (let a = x; a < x + w; a++) if (!bareTile(a, b)) { ok = false; break; } if (!ok) continue;
    let over = 0; if (bridge) { const m = bridge.w > bridge.h ? 'x' : 'y'; over = m === 'x' ? ((x + w / 2 - bridge.x) * (t.x - bridge.x) < 0 ? 1.5 : 0) : (y + h / 2 - bridge.y) * (t.y - bridge.y) < 0 ? 1.5 : 0; }
    list.push({ ...r, d, s: midLevel(x, y, w, h) + over - Math.abs(q - 7) * 0.1 });
  }
  list.sort((a, b) => b.s - a.s);
  for (const r of list) { const L = midLevel(r.x, r.y, r.w, r.h), run = terrace(r.x, r.y, r.w, r.h, L + 1, 90) || levelled(r.x, r.y, r.w, r.h, 90); if (run) { run(); return placeSight('hradcany', r.x, r.y, r.d, t.id); } }
  return null;
}
// Teče pod mostem řeka? Voda musí od mostu pokračovat aspoň o FLOW polí na obě strany (ne rybník ani konec zátoky).
const FLOW = 10;
function flows(a, dx, dy, n) {
  return [1, -1].every(side => {
    const q = [], seen = new Set(); for (let i = 1; i <= n; i++) q.push([a.x + dx * i, a.y + dy * i]);
    for (let i = 0; i < q.length && q.length < 900; i++) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = q[i][0] + u, y = q[i][1] + v, off = ((x - a.x) * dy + (y - a.y) * dx) * side; if (off <= 0 || seen.has(x + ',' + y) || !inMap(x, y) || state.map[y][x] !== T.WATER) continue;
      if (off >= FLOW) return true; seen.add(x + ',' + y); q.push([x, y]);
    }
    return false;
  });
}
// Karlův most: jeden silniční most města přes řeku širokou 2 až 8 polí do 9 polí od náměstí, spojený s ulicemi. Bez vhodné řeky na mapě není.
function stoneBridge(t, roads) {
  const list = [], land = (x, y, ax) => bareTile(x, y) && isFlat(x, y) && state.hgt[y][x] === floorAt(x, y) && ax;
  for (const [dx, dy, ax] of [[1, 0, 'x'], [0, 1, 'y']]) for (let y = t.y - 9; y <= t.y + 9; y++) for (let x = t.x - 9; x <= t.x + 9; x++) {
    if (!land(x, y, ax)) continue; let n = 0; while (inMap(x + dx * (n + 1), y + dy * (n + 1)) && state.map[y + dy * (n + 1)][x + dx * (n + 1)] === T.WATER && n < 9) n++;
    const e = { x: x + dx * (n + 1), y: y + dy * (n + 1) }; if (n < 2 || n > 8 || !land(e.x, e.y, ax) || !flows({ x, y }, dx, dy, n)) continue; const a = { x, y }, near = Math.hypot(x - t.x, y - t.y) < Math.hypot(e.x - t.x, e.y - t.y) ? a : e; list.push({ a, e, n, dx, dy, near, far: near === a ? e : a, s: Math.hypot(near.x - t.x, near.y - t.y) + n * 0.4 });
  }
  list.sort((p, q) => p.s - q.s);
  for (const q of list.slice(0, 24)) {
    const s = q.near === q.a ? 1 : -1, d = q.dx ? (s > 0 ? 0 : 2) : s > 0 ? 1 : 3, way = wayTo(roads, (x, y, k) => x === q.near.x && y === q.near.y && k === d, 200); if (!way) continue; pave(way, roads);
    for (let i = 1; i <= q.n; i++) { const x = q.a.x + q.dx * i, y = q.a.y + q.dy * i; state.bridge[y][x] = 2; state.fnd[y][x] = 0; }
    let p = q.far; for (let i = 0; i < 5 && bareTile(p.x, p.y) && isFlat(p.x, p.y); i++) { pave([{ x: p.x, y: p.y }], roads); p = { x: p.x + q.dx * s, y: p.y + q.dy * s }; }
    const m = { id: state.sights.reduce((k, z) => Math.max(k, z.id), 0) + 1, k: 'karluv', x: q.a.x + q.dx, y: q.a.y + q.dy, w: q.dx ? q.n : 1, h: q.dy ? q.n : 1, d: 0, town: t.id }; state.sights.push(m); return m;
  }
  return null;
}
// Po ulicích, před domy: divadlo u vody, rozhledna na kopci, vysílač na východním okraji a kostely navíc. church(x, y) = postaví kostel.
export function prahaEdge(t, spots, church) {
  const id = t.id, open = () => spots.filter(s => bareTile(s.x, s.y) && squareSide(s.x, s.y) < 0).map(s => ({ ...s, d: streetDir(s.x, s.y) }));
  const free = open(); putAt('vysilac', free.filter(s => s.x > t.x && s.d < 4 && s.dist > 0.55 * t.r), p => -(p.x - t.x) + Math.abs(p.y - t.y) * 0.6, id);
  const hrad = state.sights.find(q => q.town === id && q.k === 'hradcany'); putAt('petrin', open(), p => (hrad && dist(hrad, p.x, p.y) < 5 ? 9 : 0) - tileCorners(p.x, p.y)[0] * 3 + Math.abs(p.dist - 0.6 * t.r), id); putAt('divadlo', open(), p => (wetNear(p.x, p.y, 2) ? 0 : 20) + p.dist, id);
  if (state.real) putAt('veletrh', open().filter(s => s.d < 4), p => (p.y < t.y ? 0 : 8) + Math.abs(p.dist - 0.7 * t.r), id);   // Holešovice: na severní straně města
  const put = []; for (const s of open().filter(s => s.dist > 3).sort((a, b) => ((a.x * 31 + a.y * 17) % 23) - ((b.x * 31 + b.y * 17) % 23))) { if (put.length > 3) break; if (put.some(q => Math.hypot(q.x - s.x, q.y - s.y) < 4) || state.sights.some(q => q.town === id && !q.k.startsWith('kar') && dist(q, s.x, s.y) < 3.2)) continue; put.push(s); church(s); }
}
const streetDir = (x, y) => [[1, 0], [0, 1], [-1, 0], [0, -1]].findIndex(([dx, dy]) => inMap(x + dx, y + dy) && !!state.road[y + dy][x + dx]);
// Most města (Karlův, v Suchdole): hráč za něj neplatí údržbu a nezbourá ho.
const bridgeAt = (x, y) => state.bridge[y][x] ? (state.sights || []).find(s => sightDef(s).bridge && x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h) : null;
export const cityBridge = (x, y) => !!bridgeAt(x, y), cityBridgeName = (x, y) => sightDef(bridgeAt(x, y)).name, isKarluv = (x, y) => (bridgeAt(x, y) || {}).k === 'karluv';
export const cityBridgeTiles = () => (state.sights || []).reduce((n, s) => n + (sightDef(s).bridge ? s.w * s.h : 0), 0);
