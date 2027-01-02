// Pomocné funkce pro práci s mapou (bez kreslení).
import { landShut } from './land.js';
import { bridgeTypeId, isRailBridge, N, NY, T, B, SIZE, bldH, isStationBld, isRoadBld, isRailBld, nearOf } from './config.js';
import { state } from './state.js';
import { doomed, crownAt } from './zones.js';
import { railOwner } from './owner.js';

export const inMap = (x, y) => x >= 0 && y >= 0 && x < N && y < NY;
// Kolik polí mřížky není prázdných (only = jen pole s touto hodnotou). Obyčejná smyčka: volá se na celou mapu každý měsíc.
let counts = null;   // během jednoho vyúčtování se stejná mřížka počítá jen jednou
export function sameCounts(fn) { if (counts) return fn(); counts = new Map(); try { return fn(); } finally { counts = null; } }
export function countTiles(grid, only) {
  const old = counts && counts.get(grid); if (old && only in old) return old[only]; const n = tally(grid, only); if (counts) counts.set(grid, { ...old, [only]: n }); return n;
}
function tally(grid, only) {
  let n = 0; const any = only === undefined; for (let y = 0; y < grid.length; y++) { const r = grid[y], w = r.length; if (any) { for (let x = 0; x < w; x++) if (r[x]) n++; } else for (let x = 0; x < w; x++) if (r[x] === only) n++; }
  return n;
}

// ---- výšky terénu ----
// Každý roh pole má výšku (hladinu). Rohy pole (x, y): 0 = horní (x, y), 1 = pravý (x+1, y), 2 = dolní (x+1, y+1), 3 = levý (x, y+1).
const hg = (x, y) => (state.hgt[y] && state.hgt[y][x]) || 0;
export const rawCorners = (x, y) => [hg(x, y), hg(x + 1, y), hg(x + 1, y + 1), hg(x, y + 1)];   // skutečné výšky rohů terénu
// Základ (jako v OpenTTD): stavba na svahu stojí na rovné plošině ve výšce nejvyššího rohu. Platí, jen když na poli něco stojí.
export const foundLevel = (x, y) => { const f = state.fnd && state.fnd[y] && state.fnd[y][x]; return f && f < SLOPED && (state.road[y][x] || state.rail[y][x] || state.bld[y][x]) && !state.bridge[y][x] && !state.tunnel[y][x] ? f - 1 : -1; };
// Šikmý násep pod kolejí (NAVRH-sikme-svahy.md): v téže mřížce fnd je číslo od SLOPED výš a v něm tvar jízdní plochy: SLOPED × (druh + 1) + 64 × h1 + h2, výšky po půl hladině.
// Druh 0 = rampa po x, 1 = po y, 2 = úhlopříčka roh 0 → 2, 3 = roh 1 → 3, 4 až 7 = roh (druh − 4) ve výšce h1, ostatní rohy h2 (zlom z rovné koleje do šikmé, konec, výhybka).
export const SLOPED = 4096;
export const rampCode = (kind, h1, h2) => SLOPED * (kind + 1) + 64 * h1 + h2;
export const isRamp = (x, y) => { const r = state.fnd[y]; return !!r && r[x] >= SLOPED && r[x] < WALLED && !!state.rail[y][x] && !state.bld[y][x]; };
// Opěrná stěna pod silnicí nebo kolejí do svahu: jízdní plocha drží ve své výšce, i když se hlína pod ní odkopala (wallCode v terraform.js). Nese ji zeď po celém poli, ne násep.
// Silnice má druh 0 nebo 1, kolej druh 8 nebo 9 (tvar jako 0 a 1), aby se odlišila od hliněného náspu. Jinak se pole chová jako obyčejný svah.
export const WALLED = SLOPED * 9;
export const isWallRamp = (x, y) => { const r = state.fnd[y]; return !!r && r[x] >= SLOPED && !state.bld[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && (state.rail[y][x] ? r[x] >= WALLED : !!state.road[y][x]); };
export function rampCorners(f) {
  const k = (Math.floor(f / SLOPED) - 1) % 8, a = (f >> 6 & 63) / 2, b = (f & 63) / 2, m = (a + b) / 2;
  return k === 0 ? [a, b, b, a] : k === 1 ? [a, a, b, b] : k === 2 ? [a, m, b, m] : k === 3 ? [m, a, m, b] : [0, 1, 2, 3].map(i => i === k - 4 ? a : b);
}
// Vjezd tunelu je zářez ve svahu: pole je rovné ve výšce svého nejnižšího rohu, terén kolem (state.hgt) zůstává, jaký byl.
export const isMouth = (x, y) => !!(state.tunnel[y] && state.tunnel[y][x]) && !!(state.road[y][x] || state.rail[y][x]);
export const tileCorners = (x, y) => { if (isMouth(x, y)) { const m = Math.min(...rawCorners(x, y)); return [m, m, m, m]; } if (isRamp(x, y) || isWallRamp(x, y)) return rampCorners(state.fnd[y][x]); const f = state.fnd && state.fnd[y] && state.fnd[y][x] ? foundLevel(x, y) : -1; return f >= 0 ? [f, f, f, f] : rawCorners(x, y); };
// Totéž pro kreslení země: násep pod kolejí se na ni kreslí zvlášť, terén pod ním zůstává, jaký je.
export const landCorners = (x, y) => isRamp(x, y) ? rawCorners(x, y) : tileCorners(x, y);
// Výška koleje (v hladinách) na šikmém náspu v bodě na ose koleje, jinde null. V rohu, kterým šikmý spoj přechází na další pole, platí výška koleje, ne terénu vedle.
export function rampLevel(fx, fy) {
  const X = Math.round(fx), Y = Math.round(fy);
  if (Math.abs(fx - X) < 1e-3 && Math.abs(fy - Y) < 1e-3) for (let i = 0; i < 4; i++) {   // i = který roh pole to je
    const x = X - (i === 1 || i === 2 ? 1 : 0), y = Y - (i > 1 ? 1 : 0); if (inMap(x, y) && state.dg[y][x] & [4, 2, 1, 8][i]) return tileCorners(x, y)[i];
  }
  const x = Math.floor(fx), y = Math.floor(fy); return inMap(x, y) && isRamp(x, y) ? onRamp(rampCorners(state.fnd[y][x]), fx - x, fy - y) : null;
}
export const inTile = ([a, b, c, d], u, v) => a * (1 - u) * (1 - v) + b * u * (1 - v) + c * u * v + d * (1 - u) * v;   // výška uvnitř pole mezi jeho rohy
// Totéž pro jízdní plochu náspu: pole s jedním jiným rohem (zlom, konec, výhybka) je do poloviny úplně rovné a teprve od středu se láme k tomu rohu, takže rovná kolej i výhybka leží vodorovně.
export function onRamp(c, u, v) {
  for (let i = 0; i < 4; i++) { const e = c[(i + 1) % 4]; if (c[i] !== e && c[(i + 2) % 4] === e && c[(i + 3) % 4] === e) return e + (c[i] - e) * Math.max(0, 1 - (i === 1 || i === 2 ? 1 - u : u) - (i > 1 ? 1 - v : v)); }
  return inTile(c, u, v);
}
// Výška hrany pole směrem (dx, dy), nebo NaN, když hrana není vodorovná.
export function edgeLevel(x, y, dx, dy) {
  const h = bridgeBase(x, y); if (h) return h; const c = tileCorners(x, y), [p, q] = dx > 0 ? [1, 2] : dx < 0 ? [0, 3] : dy > 0 ? [2, 3] : [0, 1]; return c[p] === c[q] ? c[p] : NaN;
}
// Dá se pole srovnat základem? (tráva nebo les, bez mostu a tunelu, rohy se liší nejvýš o 2 výšky)
export function canFound(x, y) {
  if (!inMap(x, y) || (state.map[y][x] !== T.GRASS && state.map[y][x] !== T.FOREST) || state.bridge[y][x] || state.tunnel[y][x] || isRamp(x, y) || isWallRamp(x, y)) return false;
  const c = rawCorners(x, y); return Math.max(...c) - Math.min(...c) <= 2;   // rovina, svah, roh i šikmý svah: platforma ve výšce nejvyššího rohu (rozdíl nejvýš 2 výšky)
}
// Cena základu pole pro plošinu ve výšce level (po rozích, které se zvedají).
export const foundCost = (x, y, level, unit) => rawCorners(x, y).reduce((s, h) => s + Math.max(0, level - h), 0) * unit;
export const isFlat = (x, y) => { const c = tileCorners(x, y); return c[0] === c[1] && c[1] === c[2] && c[2] === c[3]; };
export const tileBase = (x, y) => Math.min(...tileCorners(x, y));   // nejnižší roh pole
// Svah pole: null = rovina, 'x' = stoupá/klesá ve směru osy x (rovný svah), 'y' = ve směru y, 'bad' = jiný (šikmý) svah.
export function slopeAxis(x, y) {
  const [a, b, c, d] = tileCorners(x, y);
  if (a === b && b === c && c === d) return null;
  if (a === d && b === c) return 'x';
  if (a === b && d === c) return 'y';
  return 'bad';
}
// Smí na poli (x, y) vést silnice ve směru axis? Na rovině ano, na svahu jen po jeho směru.
export const roadSlopeOk = (x, y, axis) => { const s = slopeAxis(x, y); return s === null || s === axis; };
// Výška terénu (v hladinách) v libovolném bodě mapy (fx, fy v polích), plynule mezi rohy.
export function groundAt(fx, fy) {
  const r = rampLevel(fx, fy); if (r !== null) return r;
  const x = Math.max(0, Math.min(N - 1, Math.floor(fx))), y = Math.max(0, Math.min(NY - 1, Math.floor(fy)));
  const u = Math.max(0, Math.min(1, fx - x)), v = Math.max(0, Math.min(1, fy - y)), [a, b, c, d] = tileCorners(x, y);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * u * v + d * (1 - u) * v;
}
// Totéž bez náspů pod kolejí: skutečná zem (kam až sahá svah náspu, kde stojí sloupek vedle trati).
export function landAt(fx, fy) { const x = Math.max(0, Math.min(N - 1, Math.floor(fx))), y = Math.max(0, Math.min(NY - 1, Math.floor(fy))); return inTile(landCorners(x, y), Math.max(0, Math.min(1, fx - x)), Math.max(0, Math.min(1, fy - y))); }
// Srovná terén tak, aby se sousední rohy (i úhlopříčně) lišily nejvýš o 1. Jen snižuje, takže voda (0) zůstane.
// Nejvyšší výška na mapě. Počítá se znovu jen po nové mapě, nahrání hry nebo po heightsChanged() (úprava terénu).
let mhRef = null, mhVal = 0;
export function maxHeight() {
  if (mhRef !== state.hgt) { mhRef = state.hgt; mhVal = 0; for (const r of state.hgt) for (const v of r) if (v > mhVal) mhVal = v; }
  return mhVal;
}
export const heightsChanged = () => { mhRef = null; };
export function smoothHeights() {
  for (let changed = true, pass = 0; changed && pass < 40; pass++) {
    changed = false;
    for (let y = 0; y <= NY; y++) for (let x = 0; x <= N; x++) {
      let m = Infinity;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && y + dy >= 0 && x + dx >= 0 && y + dy <= NY && x + dx <= N) m = Math.min(m, state.hgt[y + dy][x + dx]);
      if (state.hgt[y][x] > m + 1) { state.hgt[y][x] = m + 1; changed = true; }
    }
  }
}
// Srovná čtverec s×s polí od (x, y) na výšku jeho nejnižšího rohu.
export function flattenArea(x, y, s) {
  let h = Infinity;
  for (let j = 0; j <= s; j++) for (let i = 0; i <= s; i++) if (y + j <= NY && x + i <= N) h = Math.min(h, state.hgt[y + j][x + i]);
  for (let j = 0; j <= s; j++) for (let i = 0; i <= s; i++) if (y + j <= NY && x + i <= N) state.hgt[y + j][x + i] = h;
}

// Je oblast s x s polí s levým horním rohem v (x, y) volná? (tráva nebo les, ten se při stavbě vykácí – viz woodCost v buildings.js)
export function freeArea(x, y, s, found, h = s) {
  for (let i = 0; i < s; i++) for (let j = 0; j < h; j++) {
    const a = x + i, b = y + j;
    if (!inMap(a, b) || doomed(a, b) || landShut(a, b) || state.map[b][a] === T.WATER || state.bld[b][a] || state.road[b][a] || state.rail[b][a] || state.bridge[b][a] || state.tunnel[b][a]) return false;
    if ((!isFlat(a, b) && !(found && canFound(a, b))) || (!found && tileBase(a, b) !== tileBase(x, y))) return false;   // budova stojí na rovině (nebo na základu)
  }
  return true;
}

// Zapíše budovu do všech jejích polí a zapamatuje její levý horní roh.
export function setBuilding(x, y, code) {
  const s = SIZE[code], h = bldH(code);
  for (let i = 0; i < s; i++) for (let j = 0; j < h; j++) { state.bld[y + j][x + i] = code; state.org[y + j][x + i] = { x, y }; }
}
export function clearBuilding(x, y) {
  const s = SIZE[state.bld[y][x]], h = bldH(state.bld[y][x]);
  for (let i = 0; i < s; i++) for (let j = 0; j < h; j++) { state.bld[y + j][x + i] = 0; state.org[y + j][x + i] = null; }
}

// Směr mostu na poli (x, y): 'x' nebo 'y'. Most vede tím směrem, kde má na obou stranách most nebo silnici
// (konce mostu jsou vždy na silnici). U starých uložených her bez silnic na koncích stačí souš.
export function bridgeAxis(x, y) {
  const rail = isRailBridge(state.bridge[y][x]), own = rail ? state.rail : state.road;   // železniční most navazuje na koleje, silniční na silnice
  const link = (a, b, landOk) => inMap(a, b) && !isCut(x, y, a - x, b - y, !rail) && ((state.bridge[b][a] && (isRailBridge(state.bridge[b][a])) === rail) || own[b][a] || (landOk && state.map[b][a] !== T.WATER));
  for (const landOk of [false, true]) {
    if (link(x - 1, y, landOk) && link(x + 1, y, landOk)) return 'x';
    if (link(x, y - 1, landOk) && link(x, y + 1, landOk)) return 'y';
  }
  return 'x';
}

// Depo (silniční i železniční) má jedna vrata: směr 0 = +x, 1 = +y, 2 = −x, 3 = −y (depot.face). Jen tudy se do depa vjíždí a z něj vyjíždí.
export const DOORS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export function depotDoor(x, y) {
  const b = state.bld[y][x]; if (b !== B.DEPOT && b !== B.RDEPOT) return null;
  const d = state.depots.find(o => o.x === x && o.y === y); return DOORS[d && d.face >= 0 ? d.face : 1];
}
// Míří vrata depa na poli (x, y) ve směru (dx, dy)?
export const doorFaces = (x, y, dx, dy) => { const d = depotDoor(x, y); return !!d && d[0] === dx && d[1] === dy; };
// Po čem mohou jezdit auta: silnice, mosty, depo a zastávky.
export function isPassable(x, y) {
  const b = state.bld[y][x];
  return state.road[y][x] || (state.bridge[y][x] && !isRailBridge(state.bridge[y][x])) || (state.tunnel[y][x] && state.tunnel[y][x] < 3) || isRoadBld(b) || (state.deep !== null && layer(false, x, y) > 0);
}
// Tunel na poli (x, y): hodnota v mřížce = 1 silniční po x, 2 silniční po y, 3 železniční po x, 4 železniční po y.
export const tunnelAxis = (x, y) => { const v = state.tunnel[y][x] || deepAt(x, y); return v ? (v % 2 ? 'x' : 'y') : null; };
// Vnitřek tunelu (pod kopcem): pole tunelu bez silnice a koleje (vjezdy mají silnici nebo kolej).
export const inTunnel = (x, y) => !!state.tunnel[y][x] && !state.road[y][x] && !state.rail[y][x];
// ---- tunel pod silnicí, kolejí nebo domem (deep.js) ----
export const deepAt = (x, y) => state.deep ? state.deep[y * N + x] || 0 : 0;   // hodnota jako v mřížce tunnel, 0 = nic
export const tubeAt = (x, y) => inMap(x, y) ? state.tunnel[y][x] || deepAt(x, y) : 0;   // tunel na poli, ať nad ním něco je, nebo ne
export const inTube = (x, y) => inTunnel(x, y) || deepAt(x, y) > 0;   // vnitřek tunelu, i pod domem nebo silnicí
// Vede po povrchu pole silnice (rail = kolej)? Pak pod ní může být v tunelu druhá a tyhle dvě spolu nesouvisejí.
export const onTop = (rail, x, y) => !!(rail ? state.rail[y][x] || isRailBridge(state.bridge[y][x]) || isRailBld(state.bld[y][x]) : state.road[y][x] || (state.bridge[y][x] && !isRailBridge(state.bridge[y][x])) || isRoadBld(state.bld[y][x]));
// Tunel, který je na poli v síti silnic (rail = kolejí) sám; 0 = pole patří povrchu.
const layer = (rail, x, y) => { const v = state.tunnel[y][x] || (onTop(rail, x, y) ? 0 : deepAt(x, y)); return v && v > 2 === !!rail ? v : 0; };
const split = (rail, x, y, a, b) => { const p = layer(rail, x, y), q = layer(rail, a, b); return p ? !q && deepAt(a, b) === p : !!q && deepAt(x, y) === q; };   // tunel se nespojí se silnicí, která vede nad ním
// Tunel z pole (x, y) směrem (dx, dy) pokračuje pod jinou silnicí nebo kolejí: první pole za ní, nebo null.
export function hop(rail, x, y, dx, dy) {
  const v = layer(rail, x, y); if (!v || (v % 2 === 1) !== !!dx) return null; let a = x + dx, b = y + dy; if (!inMap(a, b) || deepAt(a, b) !== v || !onTop(rail, a, b)) return null;
  while (inMap(a, b) && deepAt(a, b) === v && onTop(rail, a, b)) { a += dx; b += dy; } return tubeAt(a, b) === v ? { x: a, y: b } : null;
}
// Zastávka, které patří pole (x, y) (nástupiště nádraží má víc polí, všechna ukazují na první), jinak undefined.
export function stationAtTile(x, y) {
  const o = state.org[y][x]; return o ? state.stations.find(s => s.x === o.x && s.y === o.y) || state.stations.find(s => s.more && s.more.some(q => q.x === o.x && q.y === o.y)) : undefined;
}
// Rozměr zastávky v polích: nádraží je dlouhé len polí po své ose, ostatní zastávky size × size.
// Nádraží: len polí po ose × tracks kolejí vedle sebe (tracks = 1 u obyčejného nádraží).
export const stW = st => st.rail ? (st.axis !== 'y' ? (st.len || 1) : (st.tracks || 1)) : (st.size || 2);
// Rozšířená silniční zastávka: st = první pole, st.more = další pole [{ x, y, axis }]. Obdélník kolem všech polí je její dosah.
// Kolikrát víc lidí, pošty a zboží se na zastávku vejde než na jedno pole: každé pole přidá celý díl, u nádraží každá dvě pole nástupišť. Letiště a přístavy mají pevný limit.
export const roomFactor = st => st.air || st.heli || st.port ? 1 : st.rail ? Math.max(1, Math.floor((st.len || 1) * (st.tracks || 1) / 2)) : stopTiles(st).length;
export const stopTiles = st => st.more ? [st, ...st.more] : [st];
export const boxOf = st => { if (!st.more || !st.more.length) return { x: st.x, y: st.y, w: stW(st), h: stH(st) }; const l = stopTiles(st), x = Math.min(...l.map(q => q.x)), y = Math.min(...l.map(q => q.y)); return { x, y, w: Math.max(...l.map(q => q.x)) - x + 1, h: Math.max(...l.map(q => q.y)) - y + 1 }; };
export const stH = st => st.rail ? (st.axis === 'y' ? (st.len || 1) : (st.tracks || 1)) : (st.sizeH || st.size || 2);
// Průjezdná zastávka na poli (x, y): směr silnice 'x' nebo 'y'; jinde null.
export function stopAxis(x, y) {
  if (state.bld[y][x] !== B.STOP && state.bld[y][x] !== B.RSTOP) return null;
  const s = stationAtTile(x, y);
  return s ? (s.more && s.more.find(q => q.x === x && q.y === y) || s).axis : 'x';
}
// Směr, kterým se smí vjet na pole (x, y) a z něj (most a průjezdná zastávka jen po své délce), jinak null.
// Po čem mohou jezdit vlaky: koleje, železniční depo a nádraží.
// Šikmé koleje (45°): state.dg[y][x] je maska spojů do čtyř diagonálních sousedů (bit i = DG[i]); pole jen s šikmou kolejí má rail === 2 (s rovnými sousedy se nespojuje).
export const DG = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
export const dgBit = (dx, dy) => DG.findIndex(d => d[0] === dx && d[1] === dy);
export const dgLinks = (x, y) => { const m = state.dg[y][x]; return m ? DG.filter((d, i) => m & (1 << i) && isMag(x, y) === isMag(x + d[0], y + d[1])) : []; };
// Maglev (mag.js): žlab je kolej s příznakem. S obyčejnou kolejí se nespojí.
export const isMag = (x, y) => !!(state.mag[y] && state.mag[y][x]);
export const axisRail = (x, y) => state.rail[y][x] === 1;   // kolej, která se spojuje s rovnými sousedy
export const isRailPassable = (x, y) => state.rail[y][x] || isRailBridge(state.bridge[y][x]) || state.tunnel[y][x] > 2 || isRailBld(state.bld[y][x]) || (state.deep !== null && layer(true, x, y) > 0);
// Trolej: state.wire[y][x] = 1 (jen na polích, po kterých jezdí vlaky). Železniční depo se bere jako elektrifikované vždy.
export const isWired = (x, y) => state.bld[y][x] === B.RDEPOT || (!!state.wire[y][x] && !!isRailPassable(x, y));
// Směr, kterým smí vlak na poli jet: na nádraží po jeho délce, na svahu po jeho směru, jinde null (všemi směry).
export function railLaneAxis(x, y) {
  if (state.tunnel[y][x] || (state.deep && layer(true, x, y))) return tunnelAxis(x, y);
  if (isRailBridge(state.bridge[y][x])) return bridgeAxis(x, y);
  const s = stopAxis(x, y); if (s) return s;
  const sl = slopeAxis(x, y); return sl === 'x' || sl === 'y' ? sl : null;
}
// Smí z pole vést šikmý spoj? Na nádraží, mostě a v tunelu ne; na rovném svahu ano (spojka mezi souběžnými kolejemi, railslope.js).
export const dgAllowed = (x, y) => !state.tunnel[y][x] && !state.bridge[y][x] && !stopAxis(x, y);
// Je spoj z pole (x, y) k rovnému sousedovi (dx, dy) přerušený? (koleje vedle sebe, road = silnice vedle sebe; viz raillinks.js)
export function isCut(x, y, dx, dy, road) { const r = state.cut[dy < 0 ? y - 1 : y]; return !!r && (r[dx < 0 ? x - 1 : x] & (dx ? 1 : 2) << (road ? 2 : 0)) !== 0; }
// Spojuje se kolej na poli (x, y) rovně se sousedem (dx, dy)? Jediné místo s tímto pravidlem: ptá se hledání cest, semafory, kreslení i stavba. lane = osa pole (x, y), když ji volající už zná.
export function railJoined(x, y, dx, dy, lane = railLaneAxis(x, y)) {
  const a = x + dx, b = y + dy;
  if (!inMap(a, b) || !isRailPassable(a, b) || !isRailPassable(x, y) || state.rail[b][a] === 2 || state.rail[y][x] === 2 || isCut(x, y, dx, dy) || isMag(x, y) !== isMag(a, b)) return false;
  if (state.rivals && state.rivals.rails && railOwner(x, y) !== railOwner(a, b)) return false;   // koleje dvou firem se nespojí (owner.js)
  const ax = dx ? 'x' : 'y'; if (lane && lane !== ax) return false;   // na most, do tunelu, na nádraží a na svah jen po jejich ose
  const other = railLaneAxis(a, b); if (other && other !== ax) return false; if (state.deep && split(true, x, y, a, b)) return false;
  if ((isRamp(x, y) || isRamp(a, b) || isWallRamp(x, y) || isWallRamp(a, b)) && edgeLevel(x, y, dx, dy) !== edgeLevel(a, b, -dx, -dy)) return false;   // násep a kolej vedle v jiné výšce nenavazují
  return (state.bld[y][x] !== B.RDEPOT || doorFaces(x, y, dx, dy)) && (state.bld[b][a] !== B.RDEPOT || doorFaces(a, b, -dx, -dy));   // depo jen vraty
}
// Osamělý kus koleje se kreslí po ose x; má-li kolej jen po straně (nespojenou), leží s ní rovnoběžně.
export const stubY = (x, y) => (isCut(x, y, 1, 0) || isCut(x, y, -1, 0)) && !isCut(x, y, 0, 1) && !isCut(x, y, 0, -1);
// Na svahu vede silnice jen po směru svahu.
export function laneAxis(x, y) {
  if (state.tunnel[y][x] || (state.deep && layer(false, x, y))) return tunnelAxis(x, y);
  if (state.bridge[y][x] && !isRailBridge(state.bridge[y][x])) return bridgeAxis(x, y);
  const s = stopAxis(x, y); if (s) return s;
  const dam = crownAt(x, y); if (dam) return dam.ax === 'x' ? 'y' : 'x';
  const sl = slopeAxis(x, y); return sl === 'x' || sl === 'y' ? sl : null;
}

// Spojuje se silnice na poli (x, y) se sousedem (dx, dy)? Jediné místo s tímto pravidlem (jako railJoined u kolejí): ptá se hledání cest, řízení, stavba, přejezdy i kreslení. lane = osa pole (x, y), když ji volající už zná.
// Průjezdné pole a pole u cesty téže zastávky: jezdí se mezi nimi i ze strany.
const inStop = (x, y, a, b) => { const p = state.bld[y][x], q = state.bld[b][a]; return p !== q && (p === B.STOP || q === B.STOP) && isStationBld(p) && isStationBld(q) && stationAtTile(x, y) === stationAtTile(a, b); };
// Zastávka u cesty v rohu křižovatky má jediný vjezd: ze silnice vedle ní po ose x. Silnice po ose y jede dál bez vjezdu, protože se z ní za roh dostane hned přes křižovatku. Kde je jednosměrka nebo je silnice přerušená, zůstanou vjezdy oba.
const isBay = (x, y) => { const b = state.bld[y][x]; return b === B.PAX || b === B.LOAD || b === B.UNLOAD; }, plain = (x, y) => inMap(x, y) && state.road[y][x] && !state.bld[y][x] && !state.way[y][x];
const sideway = (x, y, dy) => plain(x, y + dy) && [1, -1].some(e => plain(x + e, y) && plain(x + e, y + dy) && roadJoined(x, y, e, 0) && roadJoined(x + e, y, 0, dy) && roadJoined(x + e, y + dy, -e, 0));
export function roadJoined(x, y, dx, dy, lane = laneAxis(x, y)) {
  const a = x + dx, b = y + dy;
  if (!inMap(a, b) || !isPassable(a, b) || !isPassable(x, y) || isCut(x, y, dx, dy, true)) return false;
  if (dy && (isBay(x, y) ? sideway(x, y, dy) : isBay(a, b) && sideway(a, b, -dy))) return false;
  const ax = dx ? 'x' : 'y'; if (lane && lane !== ax && !inStop(x, y, a, b)) return false;   // na most, do tunelu, na průjezdnou zastávku a na svah jen po jejich ose
  const other = laneAxis(a, b); if (other && other !== ax && !inStop(x, y, a, b)) return false; if (state.deep && split(false, x, y, a, b)) return false;
  if ((isWallRamp(x, y) || isWallRamp(a, b)) && edgeLevel(x, y, dx, dy) !== edgeLevel(a, b, -dx, -dy)) return false;   // za podepřenou silnicí může být terén už jinak vysoko
  return (state.bld[y][x] !== B.DEPOT || doorFaces(x, y, dx, dy)) && (state.bld[b][a] !== B.DEPOT || doorFaces(a, b, -dx, -dy));   // depo jen vraty
}

// Vzdálenost dvou čtverců (strany aw a bw) v polích: 1 = těsně vedle sebe.
export function rectDist(ax, ay, aw, bx, by, bw, ah = aw) {
  const dx = Math.max(0, ax - (bx + bw - 1), bx - (ax + aw - 1));
  const dy = Math.max(0, ay - (by + bw - 1), by - (ay + ah - 1));
  return Math.max(dx, dy);
}
// Stojí nějaký podnik ze seznamu (druh budovy code) dost blízko (podle úrovně podniku, 3–5 polí) čtverce w×w v (x, y)?
export function isNear(list, code, x, y, w = 2, h = w) {
  return list.some(m => rectDist(x, y, w, m.x, m.y, SIZE[code], h) <= nearOf(m));
}

// ---- tvar mostu (kreslení mapy i pohled z kabiny) ----
// Kolik polí má most přes pole (x, y) a kolikáté pole to je od začátku (kvůli lanům a nájezdům).
export function bridgeRun(x, y, dx, dy) {
  let i = 0, n = 1;
  while (inMap(x - dx * (i + 1), y - dy * (i + 1)) && state.bridge[y - dy * (i + 1)][x - dx * (i + 1)]) i++;
  while (inMap(x + dx * n, y + dy * n) && state.bridge[y + dy * n][x + dx * n]) n++;
  return { i, len: i + n };
}
// Výška mostovky (px) ve vzdálenosti u polí od začátku mostu dlouhého len polí: na obou koncích začíná na zemi (0)
// a plynule (bez schodu) stoupá po rampě dlouhé RAMP polí do plné výšky H.
const RAMP = 0.8;
export const DECK_H = [0, 5, 8, 8, 8, 8];
export function deckHeight(type, u, len, flat) {
  if (flat) return 0;   // most přes údolí: oba konce jsou ve výšce mostovky, mostovka je rovná
  const H = DECK_H[type] || 5, r = Math.max(0, Math.min(1, Math.min(u, len - u) / RAMP));
  return H * r * r * (3 - 2 * r);
}
export const btype = bridgeTypeId;   // typ mostu z čísla v mřížce (silniční i železniční)
// Výška (v hladinách), ve které leží mostovka mostu přes údolí; u mostů přes vodu 0 (hladina).
export const bridgeBase = (x, y) => state.bridge[y][x] && state.fnd[y][x] ? state.fnd[y][x] - 1 : 0;
// Hladina pod mostem (nejvyšší voda pod ním): u řeky 0, u kanálu jeho výška. Od ní se počítá průjezdná výška i oblouk mostu.
export function lowUnder(x0, y0, dx, dy, len) { let h = 0; for (let i = 0; i < len; i++) { const x = x0 + dx * i, y = y0 + dy * i; if (state.map[y][x] === T.WATER && state.hgt[y][x] > h) h = state.hgt[y][x]; } return h; }
// Leží pole hned za koncem slepé ulice, v jejím směru? Město tam dům nepostaví, aby šla ulice prodloužit a napojit na silnici hráče.
export const streetEnd = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
  const rd = (a, b) => inMap(a, b) && !!state.road[b][a], a = x - dx, b = y - dy; return rd(a, b) && rd(a - dx, b - dy) && !rd(a + dy, b + dx) && !rd(a - dy, b - dx);
});
