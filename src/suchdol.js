// Suchdol nad Lužnicí: na každé nové mapě s městy právě jednou, místo se mu vybírá hned po Praze. Má vlastní půdorys podle skutečné mapy, zjednodušený do mřížky.
// Sever hry je roh (0, 0) mapy, takže ulice, které ve skutečnosti vedou na severovýchod, jdou ve hře proti ose y a jihovýchod je ve směru osy x.
// Místní souřadnice (i, j) od křižovatky u kostela: hlavní ulice i = 0 vede od kostela (j = 0) na severovýchod (j < 0) ke škole, souběžně s ní rovná ulice s domky (i = 3), za ní volný pruh pro trať, louky a řeka.
// U školy odbočuje silnice (j = J) přes pruh pro trať k mostu na Tušť, před mostem je kaple. Silnice od kostela na Jílovice (i < 0) lemují dvorce, vedle radnice je místo 2 × 2 pro sídlo firmy.
// Když terén nedovolí, celý plán se otočí nebo zrcadlí, vztahy mezi stavbami zůstanou. Volný pruh a místo pro sídlo město nezastaví: t.free = { to: rok, l: [[x, y, šířka, výška], …] } se ukládá s městem.
import { floorAt } from './hraze.js';
import { B, INDUSTRY_TYPES, mapSide, N, NY, SIZE, T } from './config.js';
import { state } from './state.js';
import { DOORS, clearBuilding, inMap, isFlat, roadSlopeOk, setBuilding } from './world.js';
import { yearOf } from './eras.js';
import { bareTile, levelled, midLevel, placeSight, terrace } from './sights.js';

export const SUCHDOL = 'Suchdol nad Lužnicí';
export const FREE_YEARS = 40;      // jak dlouho město nechává pruh a místo pro sídlo volné
export const GLASS_END = 1945;     // ODHAD: sklárna zanikla ve 40. letech 20. století, přesný rok neznáme
// W = délka silnice na Jílovice, J = kde odbočuje silnice k mostu, top a bot = konce plánu, sx a sw = kde začíná a jak široký je pruh pro trať, E = kolik polí luk za ním se srovná, r = poloměr města
const FULL = { W: 6, J: -12, top: -15, bot: 2, sx: 5, sw: 3, E: 3, r: 9 }, SMALL = { W: 5, J: -9, top: -11, bot: 2, sx: 5, sw: 2, E: 2, r: 7 };
// Natočení plánu [a, b, c, e]: x = a·i + b·j, y = c·i + e·j. První je skutečné, další tři jen otočené, poslední čtyři zrcadlené.
const TURNS = [[1, 0, 0, 1], [0, -1, 1, 0], [-1, 0, 0, -1], [0, 1, -1, 0], [1, 0, 0, -1], [0, 1, 1, 0], [-1, 0, 0, 1], [0, -1, -1, 0]];
const spot = (q, i, j) => [q.x + q.g[0] * i + q.g[1] * j, q.y + q.g[2] * i + q.g[3] * j];
// Obdélník polí mapy pro místní obdélník i0..i1 × j0..j1: [x, y, šířka, výška]
const area = (q, i0, j0, i1, j1) => { const [a, b] = spot(q, i0, j0), [c, d] = spot(q, i1, j1); return [Math.min(a, c), Math.min(b, d), Math.abs(a - c) + 1, Math.abs(b - d) + 1]; };
const water = (x, y) => inMap(x, y) && state.map[y][x] === T.WATER;
// Silnice k mostu za srovnanou plochou: po kolika polích souše (nejvýš 8) začne voda a jak je široká (2 až 8), za ní rovný břeh. null = tudy to nejde.
function crossing(q, P) {
  let m = P.sx + P.sw + P.E, gap = 0, n = 0; const at = k => spot(q, m + k, P.J); while (gap < 9 && bareTile(...at(gap))) gap++; if (gap > 8) return null; while (n < 9 && water(...at(gap + n))) n++; if (n < 2 || n > 8) return null;
  const [x, y] = at(gap + n); return bareTile(x, y) && isFlat(x, y) && state.hgt[y][x] === floorAt(x, y) ? { gap, n } : null;
}
// Možné polohy křižovatky u kostela od nejlepší: volná plocha, co nejméně kopání, řeka tam, kde má být, a skutečné natočení.
// loose = pole podniků nevadí, jen zhoršují pořadí (podniky se pak přestěhují).
function sites(P, loose, near) {   // near = { x, y }: jen poblíž (skutečná mapa)
  const W = N + 1, S = [0, 1, 2, 3, 4].map(() => new Float64Array(W * (NY + 1))), out = [], step = mapSide() > 100 ? 2 : 1;   // součty: překážky, výšky, čtverce výšek, voda, podniky
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) { const h = state.hgt[y][x], ind = loose && plantAt(x, y), v = [bareTile(x, y) || ind ? 0 : 1, h, h * h, water(x, y) ? 1 : 0, ind ? 1 : 0]; for (let k = 0; k < 5; k++) S[k][(y + 1) * W + x + 1] = v[k] + S[k][y * W + x + 1] + S[k][(y + 1) * W + x] - S[k][y * W + x]; }
  const sum = (k, x, y, a, b) => { const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(N, x + a), y1 = Math.min(NY, y + b); return S[k][y1 * W + x1] - S[k][y0 * W + x1] - S[k][y1 * W + x0] + S[k][y0 * W + x0]; };
  TURNS.forEach((g, turn) => { for (let y = near ? Math.max(3, near.y - 16) : 3; y < (near ? Math.min(NY - 3, near.y + 16) : NY - 3); y += step) for (let x = near ? Math.max(3, near.x - 16) : 3; x < (near ? Math.min(N - 3, near.x + 16) : N - 3); x += step) {
    const q = { x, y, g, turn }, [X, Y, w, h] = area(q, -P.W, P.top, P.sx + P.sw + P.E - 1, P.bot); if (X < 2 || Y < 2 || X + w > N - 2 || Y + h > NY - 2 || sum(0, X, Y, w, h)) continue;
    const [cx, cy] = spot(q, 0, P.top >> 1); if (state.towns.some(t => Math.hypot(t.x - cx, t.y - cy) < t.r + P.r + (loose ? -1 : 2))) continue;
    const n = w * h, avg = sum(1, X, Y, w, h) / n, rough = Math.sqrt(Math.max(0, sum(2, X, Y, w, h) / n - avg * avg)), way = sum(3, X - 9, Y - 9, w + 18, h + 18) ? crossing(q, P) : null;
    out.push({ ...q, way, s: (way ? 6 - way.gap * 0.2 : 0) + (sum(3, X - 4, Y - 4, w + 8, h + 8) ? 0.6 : 0) + (turn ? turn < 4 ? 0.4 : 0 : 3) - rough * 2.5 - avg * 0.2 - sum(4, X, Y, w, h) * 0.12 - (near ? Math.hypot(cx - near.x, cy - near.y) * 0.1 : Math.hypot(cx - N / 2, cy - NY / 2) / mapSide()) });
  } });
  return out.sort((a, b) => b.s - a.s);
}
// Postaví městečko. tools = { housePop, setHouseYear, bornBefore } z towns.js (ať se soubory neimportují do kruhu). Vrací záznam města, nebo null, když není kde.
export function foundSuchdol(id, rng, tools, near) {
  for (const P of mapSide() < 100 ? [SMALL] : [FULL, SMALL]) {
    const all = sites(P, false, near), some = all.slice(0, 40).concat(all.filter((q, i) => i >= 40 && i % 40 === 0).slice(0, 40));
    for (const [cap, must] of [[320, true], [320, false], [900, false]]) for (const q of some) {
      if (must && !q.way) continue; const r = area(q, -P.W, P.top, P.sx + P.sw + P.E - 1, P.bot), m = midLevel(...r); let run = null; for (const L of new Set([m, m - 1, m + 1, 0])) if ((run = terrace(...r, L, cap))) break; if (!run) continue;
      const old = must ? state.hgt.map(l => l.slice()) : null; run(); q.way = wayDone(q, P); if (must && !q.way) { state.hgt = old; q.way = null; continue; } return build(id, P, q, rng, tools);
    }
  }
  if (near) return null;
  for (const P of [FULL, SMALL]) for (const q of mapSide() < 100 && P === FULL ? [] : sites(P, true).slice(0, 150)) {   // malá nebo hornatá mapa: podniky v cestě se přestěhují jinam
    const r = area(q, -P.W, P.top, P.sx + P.sw + P.E - 1, P.bot), old = { hgt: state.hgt.map(l => l.slice()), bld: state.bld.map(l => l.slice()), org: state.org.map(l => l.slice()) }, moved = [];
    if (clearPlants(r, moved)) { q.way = wayDone(q, P); return build(id, P, q, rng, tools); }
    Object.assign(state, old); moved.forEach(([o, x, y]) => { o.x = x; o.y = y; });
  }
  return null;
}
const plantAt = (x, y) => { const b = state.bld[y][x]; return b > 0 && Object.values(INDUSTRY_TYPES).some(t => t.code === b); };
// Uvolní a srovná obdélník: podniky z něj (nejvýš tři) dostanou jiné rovné místo. Vrací, zda se to povedlo; změněné podniky zapíše do moved, ať jdou vrátit.
function clearPlants([X, Y, w, h], moved) {
  const list = Object.values(state.inds).flat().filter(o => { const s = SIZE[state.bld[o.y][o.x]]; return o.x < X + w && o.x + s > X && o.y < Y + h && o.y + s > Y; }); if (list.length > 3) return false;
  const codes = list.map(o => state.bld[o.y][o.x]); list.forEach(o => { moved.push([o, o.x, o.y]); clearBuilding(o.x, o.y); }); const m = midLevel(X, Y, w, h); let run = null; for (const L of new Set([m, m - 1, m + 1, m - 2, 0])) if ((run = terrace(X, Y, w, h, L, 1400))) break; if (!run) return false; run();
  const lock = v => { for (let y = Y; y < Y + h; y++) for (let x = X; x < X + w; x++) if (!state.bld[y][x] || state.bld[y][x] === B.PLAZA) state.bld[y][x] = v; }, others = Object.values(state.inds).flat().filter(o => !list.includes(o)); lock(B.PLAZA);
  const ok = list.every((o, n) => { const s = SIZE[codes[n]]; let best = null;
    for (let y = 2; y < NY - s - 2; y++) for (let x = 2; x < N - s - 2; x++) {
      if (x < X + w + 2 && x + s > X - 2 && y < Y + h + 2 && y + s > Y - 2 || others.some(q => Math.max(Math.abs(q.x - x), Math.abs(q.y - y)) < 6) || state.towns.some(t => Math.hypot(t.x - x, t.y - y) < t.r + s)) continue; const far = Math.hypot(x - moved[n][1], y - moved[n][2]); if (best && far >= best.far) continue;
      const run = levelled(x - 1, y - 1, s + 2, s + 2, 140); if (run) best = { x, y, far, run };
    }
    if (!best) return false; best.run(); o.x = best.x; o.y = best.y; for (let y = o.y - 1; y <= o.y + s; y++) for (let x = o.x - 1; x <= o.x + s; x++) if (state.map[y][x] === T.FOREST && codes[n] !== B.LUMBER) { state.map[y][x] = T.GRASS; state.stock[y][x] = 0; } setBuilding(o.x, o.y, codes[n]); others.push(o); return true; });
  lock(0); return ok;
}
function wayDone(q, P) {   // vede silnice k mostu po srovnání opravdu všude po rovině nebo rovně do svahu?
  const c = crossing(q, P), ax = q.g[0] ? 'x' : 'y'; if (!c) return null; for (let k = 0; k < c.gap; k++) if (!roadSlopeOk(...spot(q, P.sx + P.sw + P.E + k, P.J), ax)) return null;
  const [x, y] = spot(q, P.sx + P.sw + P.E + c.gap - 1, P.J); return isFlat(x, y) && state.hgt[y][x] === floorAt(x, y) ? c : null;
}
function build(id, P, q, rng, { housePop, setHouseYear, bornBefore }) {
  const year = yearOf(state.day, state.startYear), clear = (x, y) => { if (state.map[y][x] === T.FOREST) { state.map[y][x] = T.GRASS; state.stock[y][x] = 0; } }, road = (i, j) => { const [x, y] = spot(q, i, j); if (state.road[y][x]) return; clear(x, y); state.road[y][x] = 2; };
  const e0 = P.sx + P.sw, e1 = e0 + P.E, face = d => { const [a, b] = DOORS[d], v = [q.g[0] * a + q.g[1] * b, q.g[2] * a + q.g[3] * b]; return DOORS.findIndex(([m, n]) => m === v[0] && n === v[1]); };
  const put = (k, i0, j0, i1, j1, d) => { const [x, y, w, h] = area(q, i0, j0, i1, j1); for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) if (!bareTile(a, b) || !isFlat(a, b)) return null; return placeSight(k, x, y, face(d), id); };
  { const [x, y, w, h] = area(q, -P.W, P.top, e1 - 1, P.bot); for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) clear(a, b); }
  // ulice: hlavní, silnice na Jílovice a jeho protější konec, náměstí u radnice, souběžná ulice s domky, silnice k mostu
  for (let j = P.top; j <= 0; j++) road(0, j); for (let i = -P.W; i < P.sx; i++) road(i, 0); for (let i = -3; i <= 0; i++) { road(i, -5); road(i, -2); } for (let j = -5; j <= -2; j++) road(-3, j); for (let j = P.J; j <= -2; j++) road(3, j); for (let i = 0; i < e1; i++) road(i, P.J);
  const [sx, sy] = area(q, -2, -4, -1, -3), sq = { x: sx, y: sy, w: 2, h: 2, ax: 'x', plan: 3 }; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { state.bld[sy + j][sx + i] = B.PLAZA; state.org[sy + j][sx + i] = { x: sx + i, y: sy + j }; }
  if (q.way) { for (let j = P.J - 3; j <= P.bot; j++) for (let i = e1; i < e1 + q.way.gap; i++) { const [x, y] = spot(q, i, j); if (inMap(x, y)) clear(x, y); } river(q, P, road, id); }   // mezi městem a řekou jsou louky
  put('mikulas', 1, 1, 3, 2, 2); put('uradsuchdol', -2, -1, -1, -1, 3); put('kino', -2, -6, -1, -6, 1); put('skola', -1, P.J, -1, P.J + 1, 0); { const j = P === FULL ? P.top + 1 : P.J + 1; put('hotel', 1, j, 1, j + 1, 2); }
  if (year < GLASS_END) put('sklarna', e0, P.J - 2, e0 + 1, P.J - 1, 1); const last = e1 - 1 + (q.way ? q.way.gap : 0); if (!put('nepomuk', last, P.J - 1, last, P.J - 1, 1)) put('nepomuk', e1 - 1, P.J + 1, e1 - 1, P.J + 1, 3);
  for (let i = 1; i <= P.W; i++) { put('dvorec', -i, 1, -i, 1, 3); if (i > 2) put('dvorec', -i, -1, -i, -1, 1); }
  const [x, y] = spot(q, 0, P.top >> 1), free = [area(q, P.sx, P.top, e0 - 1, P.bot), area(q, -5, -4, -4, -3)], t = { id, name: SUCHDOL, x, y, r: P.r, kind: 1, pop: 0, houses: 0, got: {}, last: {}, gp: 0, plan: 3, sq: [sq], free: { to: year + FREE_YEARS, l: free } };
  // domy po obou ulicích, víc jich přibude růstem (hra začíná jako městys)
  const spots = []; for (let j = P.top; j < 0; j++) for (const i of [-1, 1, 2, 4]) { const [a, b] = spot(q, i, j); if (bareTile(a, b) && !inFree(t, a, b)) spots.push({ a, b, k: rng(), row: i > 1 ? 1 : 0, j }); }
  spots.sort((m, n) => m.k - n.k); const main = spots.filter(s => !s.row).slice(0, P === FULL ? 10 : 7), low = spots.filter(s => s.row).slice(0, P === FULL ? 12 : 7);
  for (const s of [...main, ...low]) { const type = s.row ? (s.k < 0.12 ? 2 : 1) : s.k < 0.2 ? 3 : 2; setBuilding(s.a, s.b, B.HOUSE); state.house[s.b][s.a] = id * 8 + type; setHouseYear(s.a, s.b, bornBefore(s.a, s.b, type, year)); t.pop += housePop(s.a, s.b, type); t.houses++; }
  return t;
}
function river(q, P, road, id) {   // silnice loukami, most přes Lužnici a kousek cesty na Tušť
  const m = P.sx + P.sw + P.E, { gap, n } = q.way; for (let k = 0; k < gap; k++) road(m + k, P.J); for (let k = gap; k < gap + n; k++) { const [x, y] = spot(q, m + k, P.J); state.bridge[y][x] = 2; state.fnd[y][x] = 0; }
  for (let k = gap + n; k < gap + n + 3; k++) { const [x, y] = spot(q, m + k, P.J); if (!bareTile(x, y) || !isFlat(x, y)) break; road(m + k, P.J); }
  const [x, y, w, h] = area(q, m + gap, P.J, m + gap + n - 1, P.J); state.sights.push({ id: state.sights.reduce((a, s) => Math.max(a, s.id), 0) + 1, k: 'mostsuchdol', x, y, w, h, d: 0, town: id });
}
const inFree = (t, x, y) => t.free.l.some(([a, b, w, h]) => x >= a && y >= b && x < a + w && y < b + h);
// Pole, které má zůstat volné pro hráče: město na něm nestaví domy ani ulice (hráč může cokoli).
let towns = null, count = 0, kept = [];   // města s volným pruhem (jen pár z mnoha), hledají se znovu jen když přibude město
export function keptFree(x, y) { if (towns !== state.towns || count !== towns.length) { towns = state.towns; count = towns.length; kept = towns.filter(t => t.free); } for (const t of kept) if (inFree(t, x, y) && yearOf(state.day, state.startYear) < t.free.to) return true; return false; }
// Jednou za měsíc: zaniklá sklárna uvolní místo (tráva, kde může růst město).
export function suchdolMonth() {
  if (yearOf(state.day, state.startYear) < GLASS_END) return; const i = (state.sights || []).findIndex(s => s.k === 'sklarna' && s.town); if (i < 0) return; const [s] = state.sights.splice(i, 1);
  for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) { state.bld[y][x] = 0; state.org[y][x] = null; } state.redraw = true;
}
