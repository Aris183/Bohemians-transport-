// Vytvoření mapy (šum -> voda, les, tráva) a podniků. Každá mapa má své "semínko" (seed), podle něj se dá znovu vytvořit.
import { raisePeaks } from './hory.js';
import { layAreal } from './areal.js';
import { healAll } from './roadslope.js';
import { nuclearStart } from './nuclear.js';
import { raiseDams, floorAt, resetBase, layCrowns } from './hraze.js';
import { carveValleys } from './udoli.js';
import { nameAll } from './names2.js';
import { damData, tileAt, dryDams, layReal, isRealKind, placeIndustries } from './cesko.js';
import { fresh as crops } from './brewery.js';
import { mapSide, N, NY, T, FOREST_STOCK, TERRAINS, WATER_COUNTS } from './config.js';
import { generateReal, generateTowns } from './towns.js';
import { generateCastles } from './castles.js';
import { state } from './state.js';
import { generateSandpits } from './sandpit.js';
import { generateIndustries } from './industries.js';
import { smoothHeights, heightsChanged, inMap } from './world.js';

export function hash(x, y) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }

// Jednoduchý generátor náhodných čísel, který dá pro stejný seed stejnou řadu čísel.
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// Řeka přes celou mapu (na velkých mapách i přítok napříč), aby lodě měly vždy kudy plout. Je 2 až 3 pole široká, klikatí se a kolem má nivu:
// rovný pruh u hladiny, kam se vejde přístav. Má vlastní náhodná čísla, takže zbytek mapy vyjde pro stejný seed jako dřív.
function rivers(seed) {
  const r = makeRng(seed ^ 0x51f15e), first = r() < 0.5, count = mapSide() >= 192 ? 2 : 1;
  for (let i = 0; i < count; i++) {
    const down = first === (i === 0), L = down ? NY : N, A = down ? N : NY, base = A * (0.3 + 0.4 * r()), a = A * (0.05 + 0.05 * r()), b = 2 + 2 * r(), p = r() * 6.28, q = r() * 6.28, u = 1 + r() * 0.8, v = L / (14 + 8 * r()), nw = r() * 1000;
    const at = s => base + a * Math.sin(p + s / L * 6.28 * u) + b * Math.sin(q + s / L * 6.28 * v), put = (s, c, fn) => { if (c >= 0 && s >= 0 && c <= A && s <= L) down ? fn(c, s) : fn(s, c); };
    for (let s = 0; s <= L; s++) {
      const lo = Math.round(Math.min(at(s), at(s + 1))), hi = Math.round(Math.max(at(s), at(s + 1))) + 1 + (noise(s / 6 + nw, 3) > 0.55 ? 1 : 0), side = 2 + Math.round(noise(s / 9, nw) * 3);
      for (let c = lo; c <= hi; c++) put(s, c, (x, y) => { if (x < N && y < NY) { state.map[y][x] = T.WATER; state.stock[y][x] = 0; } });
      for (let c = lo - side; c <= hi + 1 + side; c++) put(s, c, (x, y) => { state.hgt[y][x] = 0; });
    }
  }
}

// Řeky a jezera leží vždy aspoň o výšku níž než krajina: voda zůstane na hladině 0 a co bylo v její výšce, zvedne se o jednu. Pole u vody je tak svažitý břeh.
// Dělá se až nakonec, takže rozmístění měst a podniků vyjde stejně jako dřív. Domy a ulice hned u vody drží na úrovni města opěrná stěna (nábřeží) a mosty měst se zvednou s nimi.
export function raiseLand() {
  const wet = (x, y) => inMap(x, y) && state.map[y][x] === T.WATER, h = state.hgt;
  for (let y = 0; y <= NY; y++) for (let x = 0; x <= N; x++) if (!h[y][x] && !wet(x, y) && !wet(x - 1, y) && !wet(x, y - 1) && !wet(x - 1, y - 1)) h[y][x] = 1;
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) { if (state.fnd[y][x] > 1) continue; if (state.bridge[y][x]) state.fnd[y][x] = 2; else if ((state.bld[y][x] || state.road[y][x]) && !wet(x, y) && (state.fnd[y][x] || !(h[y][x] && h[y][x + 1] && h[y + 1][x] && h[y + 1][x + 1]))) state.fnd[y][x] = 2; }
  heightsChanged();
}
// Zvedne rohy z up. Rovná plocha města (sousední stavby a ulice ve stejné výšce) se zvedne vždy celá, jinak by se náměstí rozlámalo do schodů, a okolní krajina k ní dosvahuje. Rohy u vody zůstanou.
function raiseWhole(up, used, wet) {
  const h = state.hgt, W = N + 1, flat = [...used].filter(([, t]) => t === 'f').map(([k]) => k), left = new Set(flat), of = new Map(), groups = [], corners = k => { const x = k % N, y = Math.floor(k / N); return [y * W + x, y * W + x + 1, (y + 1) * W + x, (y + 1) * W + x + 1]; }, get = k => h[Math.floor(k / W)][k % W], shore = k => { const x = k % W, y = Math.floor(k / W); return wet(x, y) || wet(x - 1, y) || wet(x, y - 1) || wet(x - 1, y - 1); };
  for (const s of flat) { if (!left.delete(s)) continue; const list = [s], pts = new Set(), L = get(corners(s)[0]); for (let i = 0; i < list.length; i++) { corners(list[i]).forEach(c => pts.add(c)); const x = list[i] % N; for (const n of [x && list[i] - 1, x < N - 1 && list[i] + 1, list[i] - N, list[i] + N]) if (n && left.has(n) && get(corners(n)[0]) === L) { left.delete(n); list.push(n); } } groups.push(pts); pts.forEach(c => of.set(c, (of.get(c) || []).concat(groups.length - 1))); }
  // Plocha, která by zvednutím udělala u vody sráz, zůstane celá, kde je (stay), a zkusí se to znovu bez ní.
  const old = new Map(), stay = new Set(), fixed = k => (of.get(k) || []).some(g => stay.has(g)), set = (k, v) => { if (!old.has(k)) old.set(k, get(k)); h[Math.floor(k / W)][k % W] = v; };
  for (let again = true, n = 0; again && n < 30; n++) {
    again = false; old.forEach((v, k) => { h[Math.floor(k / W)][k % W] = v; }); old.clear(); const queue = up.map(([x, y, v]) => [y * W + x, v, -1]), halt = g => { if (g >= 0 && !stay.has(g)) { stay.add(g); again = true; } };
    for (let i = 0; i < queue.length; i++) {
      const [k, v, src] = queue[i], x = k % W, y = Math.floor(k / W); if (get(k) >= v) continue; if (shore(k) || fixed(k)) { if (src >= 0 && get(k) < v) halt(src); continue; }
      set(k, v); const own = of.get(k) || [], from = own.length ? own[0] : src; own.forEach(g => groups[g].forEach(c => { if (get(c) < v && !shore(c)) queue.push([c, v, g]); }));
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (x + a >= 0 && y + b >= 0 && x + a <= N && y + b <= NY && h[y + b][x + a] < v - 1) queue.push([(y + b) * W + x + a, v - 1, from]);
    }
    const down = [...old.keys()];   // co po zvednutí přečnívá nad sousedem o víc než jednu výšku, zase klesne (nejvýš tam, kde bylo)
    for (let i = 0; i < down.length; i++) {
      const k = down[i], x = k % W, y = Math.floor(k / W); let m = 99; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (x + a >= 0 && y + b >= 0 && x + a <= N && y + b <= NY) m = Math.min(m, h[y + b][x + a]);
      const v = Math.max(old.get(k), m + 1); if (v >= get(k)) continue; h[y][x] = v; (of.get(k) || []).forEach(halt); for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = k + b * W + a; if (old.has(q)) down.push(q); }
    }
  }
}
// Totéž u zvednuté řeky nad přehradou (hraze.js): místo výšky 0 platí hladina v okolí, floorAt.
function raiseBanks() {
  const wet = (x, y) => inMap(x, y) && state.map[y][x] === T.WATER, h = state.hgt, B = (x, y) => [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].map(([a, b]) => h[b][a]), even = c => c.every(v => v === c[0]), used = new Map(), up = [];
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) if ((state.bld[y][x] || state.road[y][x] || state.rail[y][x]) && !state.bridge[y][x]) { const c = B(x, y), ax = state.fnd[y][x] ? 'n' : c[0] === c[3] && c[1] === c[2] ? 'x' : c[0] === c[1] && c[2] === c[3] ? 'y' : ''; used.set(y * N + x, ax !== 'n' && even(c) ? 'f' : ax); }   // n = už má základ (raiseLand)
  for (let y = 0; y <= NY; y++) for (let x = 0; x <= N; x++) { const f = floorAt(x, y); if (f && h[y][x] <= f && !wet(x, y) && !wet(x - 1, y) && !wet(x, y - 1) && !wet(x - 1, y - 1)) up.push([x, y, f + 1]); }
  const was0 = h.map(r => r.slice()), moved = (x, y) => [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]].some(([a, b]) => h[b][a] !== was0[b][a]); raiseWhole(up, used, wet);
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) if (state.bridge[y][x] && floorAt(x, y) && wet(x, y)) state.fnd[y][x] = floorAt(x, y) + 2;
  // stavba, která stála na rovině (nebo rovně do svahu) a teď ne, dostane základ; celá budova stejný
  const lift = new Map(); for (const [k, was] of used) { const x = k % N, y = Math.floor(k / N); if (wet(x, y) || !moved(x, y)) continue; const c = B(x, y); if (was === 'n' ? Math.max(...c) < state.fnd[y][x] : was === 'f' ? even(c) : !was || even(c) || c[0] === c[3] && c[1] === c[2] || c[0] === c[1] && c[2] === c[3]) continue; const o = state.org[y][x], id = o ? o.y * N + o.x : k; lift.set(id, Math.max(lift.get(id) || 0, ...c)); }
  if (lift.size) for (const [k] of used) { const x = k % N, y = Math.floor(k / N), o = state.org[y][x], id = o ? o.y * N + o.x : k; if (lift.has(id)) { let t = lift.get(id); if (o) for (const [q] of used) { const p = state.org[Math.floor(q / N)][q % N]; if (p && p.y * N + p.x === id) t = Math.max(t, ...B(q % N, Math.floor(q / N))); } state.fnd[y][x] = t + 1; } }
  heightsChanged();
}

// terrain = 'flat' (rovina), 'hills' (mírné kopce) nebo 'mountains' (hory), viz TERRAINS v config.js
// towns = počet měst: 'none', 'few', 'mid' nebo 'many' (viz TOWN_COUNTS)
export function generateWorld(...a) { makeWorld(...a); healAll(); nameAll(); }   // po vší úpravě výšek: ulice bez schodů; pak jména podniků
function makeWorld(seed = Math.floor(Math.random() * 1e9), terrain = 'hills', towns = 'mid', industry = 'many', water = 'mid') {
  const { level, size } = WATER_COUNTS[water] || WATER_COUNTS.mid;
  state.seed = seed; resetBase();
  const rng = makeRng(seed), wx = rng() * 1000, wy = rng() * 1000, fx = rng() * 1000, fy = rng() * 1000, hx = rng() * 1000, hy = rng() * 1000;
  const maxH = (TERRAINS[terrain] || TERRAINS.hills).max;
  state.inds = { lumber: [], sawmill: [], coal: [], power: [], quarry: [], brick: [], farm: [], mill: [], well: [], tower: [], iron: [], smelter: [], factory: [], hopyard: [], brewery: [], vineyard: [], sandpit: [], border: [], nuclear: [] }; state.depots = []; state.stations = []; state.buoys = []; state.renew = []; state.trucks = []; state.regrow = []; state.pops = []; state.signals = []; state.wrecks = []; state.sights = []; state.subs = []; state.exports = [];
  state.nextStationId = 1; state.nextTruckId = 1;
  // nová pole (mapa mohla mít předtím jinou velikost)
  state.map = []; state.stock = []; state.bld = []; state.bw = []; state.road = []; state.rail = []; state.dg = []; state.cut = []; state.way = []; state.mag = []; state.wire = []; state.pline = []; state.hyr = []; state.bridge = []; state.tunnel = []; state.org = []; state.hole = []; state.fnd = []; state.house = [];
  for (let y = 0; y < NY; y++) {
    state.map[y] = []; state.stock[y] = []; state.bld[y] = []; state.bw[y] = []; state.road[y] = []; state.rail[y] = []; state.dg[y] = []; state.cut[y] = []; state.way[y] = []; state.mag[y] = []; state.wire[y] = []; state.pline[y] = []; state.hyr[y] = []; state.bridge[y] = []; state.tunnel[y] = []; state.org[y] = []; state.hole[y] = []; state.fnd[y] = []; state.house[y] = [];
    for (let x = 0; x < N; x++) {
      const w = noise(x / size + wx, y / size + wy), f = noise(x / 5 + fx, y / 5 + fy);
      const t = w < level ? T.WATER : (f > 0.58 ? T.FOREST : T.GRASS);
      state.map[y][x] = t;
      state.stock[y][x] = t === T.FOREST ? FOREST_STOCK : 0;
      state.bld[y][x] = 0; state.bw[y][x] = 0; state.road[y][x] = 0; state.rail[y][x] = 0; state.dg[y][x] = 0; state.cut[y][x] = 0; state.way[y][x] = 0; state.mag[y][x] = 0; state.wire[y][x] = 0; state.pline[y][x] = 0; state.hyr[y][x] = 0; state.bridge[y][x] = 0; state.tunnel[y][x] = 0; state.org[y][x] = null; state.hole[y][x] = 0; state.fnd[y][x] = 0; state.house[y][x] = 0;
    }
  }
  // výšky rohů: čím dál od vody (šum vody), tím výš; druhý, větší šum dělá kopce a roviny
  state.hgt = [];
  for (let y = 0; y <= NY; y++) {
    state.hgt[y] = [];
    for (let x = 0; x <= N; x++) {
      const w = noise((x - 0.5) / size + wx, (y - 0.5) / size + wy), k = noise(x / 11 + hx, y / 11 + hy);
      const far = Math.max(0, Math.min(1, (w - level) / 0.45));
      state.hgt[y][x] = Math.max(0, Math.min(maxH, Math.round(far * (0.3 + 1.1 * k) * maxH)));
    }
  }
  if (isRealKind(terrain)) {   // skutečná mapa: nejdřív města na svých místech, pak průmysl kolem nich (cesko.js; data musí být předem načtená)
    layReal(terrain, noise, [fx, fy, hx, hy]); smoothHeights(); raiseDams(damData(), tileAt); generateReal(rng, towns); placeIndustries(industry, crops); generateCastles(makeRng(seed ^ 0x4a7d3)); nuclearStart(); raisePeaks(); layAreal(); raiseLand(); if (state.walls) raiseBanks(); dryDams(); if (terrain.endsWith('2')) carveValleys(); layCrowns(); return;
  }
  if (water !== 'none') rivers(seed);   // „Skoro žádná“ voda je bez řeky, tam lodě nejsou potřeba
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++)   // voda je vždy na hladině 0
    if (state.map[y][x] === T.WATER) { state.hgt[y][x] = 0; state.hgt[y][x + 1] = 0; state.hgt[y + 1][x] = 0; state.hgt[y + 1][x + 1] = 0; }
  smoothHeights();
  generateIndustries(rng, industry);
  generateTowns(rng, towns);
  generateCastles(makeRng(seed ^ 0x4a7d3));
  generateSandpits(makeRng(seed ^ 0x5a2d91), industry);
  nuclearStart();   // nová hra po roce 1975 (Dukovany) nebo 1987 (Temelín) už elektrárny má
  raiseLand();
}
