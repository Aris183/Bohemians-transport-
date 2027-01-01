// Města: vznikají s novou mapou. Každé má jméno, střed, ulice (silnice města) a domy.
// Roste je growth.js (potřeby města); pravidla růstu viz config.js → NEEDS.
// Silnice města mají v mapě silnic hodnotu 2 (hráčova silnice = 1): hráč je nezbourá a neplatí za ně údržbu.
// Dům: bld = B.HOUSE, v mřížce house je číslo města * 8 + typ domu (typy viz HOUSE_NAMES v config.js).
import { ownLand } from './land.js';
import { mapSide, N, NY, T, B, TOWN_COUNTS, TOWN_SIZES, HOUSE_POP } from './config.js';
import { state } from './state.js';
import { reserved } from './zones.js';
import { DOORS, inMap, isFlat, roadSlopeOk, setBuilding, tileCorners, streetEnd } from './world.js';
import { placeSight } from './sights.js';
import { makeRng } from './generation.js';
import { dress, laySquare, lowerTown, mains, planOf, squareSide } from './squares.js';
import { foundSuchdol, keptFree, SUCHDOL } from './suchdol.js';
import { placeTowns } from './cesko.js';
import { CITIES, cityCore, cityEdge, namer } from './cities.js';
import { estateHouse, flatPop, flatYear, greenAt, inEstate, pickSites, wantSites } from './estates.js';
import { PRAHA, prahaCore, prahaEdge, prahaSites } from './praha.js';

// Skutečná česká města (jména se na mapě rozdělí náhodně podle velikosti, další jména a vesnice má cities.js).
const TOWN_NAMES = ['Kolín', 'Tábor', 'Písek', 'Beroun', 'Kladno', 'Mělník', 'Benešov', 'Příbram', 'Rakovník', 'Slaný',
  'Kutná Hora', 'Čáslav', 'Nymburk', 'Poděbrady', 'Mladá Boleslav', 'Jičín', 'Hořice', 'Nová Paka', 'Semily', 'Turnov',
  'Liberec', 'Jablonec nad Nisou', 'Česká Lípa', 'Děčín', 'Ústí nad Labem', 'Litoměřice', 'Roudnice nad Labem', 'Louny', 'Žatec', 'Most',
  'Chomutov', 'Kadaň', 'Teplice', 'Bílina', 'Karlovy Vary', 'Sokolov', 'Cheb', 'Mariánské Lázně', 'Tachov', 'Stříbro',
  'Plzeň', 'Rokycany', 'Klatovy', 'Domažlice', 'Sušice', 'Horažďovice', 'Strakonice', 'Vimperk', 'Prachatice', 'Český Krumlov',
  'České Budějovice', 'Třeboň', 'Jindřichův Hradec', 'Soběslav', 'Pelhřimov', 'Humpolec', 'Jihlava', 'Třebíč', 'Telč', 'Dačice',
  'Znojmo', 'Mikulov', 'Břeclav', 'Hodonín', 'Kyjov', 'Uherské Hradiště', 'Uherský Brod', 'Zlín', 'Kroměříž', 'Holešov',
  'Vsetín', 'Valašské Meziříčí', 'Rožnov pod Radhoštěm', 'Nový Jičín', 'Příbor', 'Frýdek-Místek', 'Opava', 'Krnov', 'Bruntál', 'Šumperk',
  'Zábřeh', 'Mohelnice', 'Litovel', 'Olomouc', 'Prostějov', 'Přerov', 'Hranice', 'Lipník nad Bečvou', 'Vyškov', 'Boskovice',
  'Blansko', 'Tišnov', 'Kuřim', 'Brno', 'Ivančice', 'Hustopeče', 'Žďár nad Sázavou', 'Nové Město na Moravě', 'Bystřice nad Pernštejnem', 'Polička',
  'Svitavy', 'Litomyšl', 'Vysoké Mýto', 'Ústí nad Orlicí', 'Česká Třebová', 'Lanškroun', 'Žamberk', 'Rychnov nad Kněžnou', 'Dobruška', 'Náchod',
  'Trutnov', 'Dvůr Králové nad Labem', 'Jaroměř', 'Hradec Králové', 'Pardubice', 'Chrudim', 'Hlinsko', 'Havlíčkův Brod', 'Chotěboř', 'Ledeč nad Sázavou',
  'Vlašim', 'Votice', 'Sedlčany', 'Milevsko', 'Blatná', 'Nepomuk', 'Přeštice', 'Kralovice', 'Lysá nad Labem', 'Brandýs nad Labem'];

// Počet obyvatel domu typu type na poli (x, y): základ z HOUSE_POP, každý dům trochu jiný (± 20 %).
const vary = (x, y) => { const h = Math.sin(x * 91.7 + y * 37.3) * 15731.743; return h - Math.floor(h); };
export const housePop = (x, y, type, t) => Math.round((type === 4 ? flatPop(x, y, t) : HOUSE_POP[type]) * (0.8 + 0.4 * vary(x, y)));   // t = město (jen dokud není v seznamu měst)
export const houseType = (x, y) => (state.house[y] && state.house[y][x] || 0) % 8;
export const townOfHouse = (x, y) => state.towns.find(t => t.id === Math.floor((state.house[y][x] || 0) / 8)) || null;
// Rok stavby domu (mřížka hyr = rok − 1700). Podle něj má dům podobu své doby (houseart.js), na počet obyvatel ani růst nemá vliv.
export const houseYear = (x, y) => (state.hyr[y] && state.hyr[y][x] || 0) + 1700;
export const setHouseYear = (x, y, year) => { state.hyr[y][x] = Math.max(1, year - 1700); };
// Domy, které stojí už na začátku hry: rok mezi obvyklým začátkem daného typu a rokem before (jen podle polohy, stejná mapa vyjde vždy stejně).
const OLDEST = [1800, 1800, 1868, 1825, 1875, 1730];
export function bornBefore(x, y, type, before) {
  const h = Math.sin(x * 57.3 + y * 113.9 + 4.1) * 24634.6345, r = h - Math.floor(h), a = Math.min(OLDEST[type] || 1800, before - 1);
  return Math.min(before - 1, a + Math.floor((before - a) * (type === 5 ? r * r : Math.pow(r, 0.75))));   // kostely bývají starší, domy spíš mladší
}
// Kolik měst se vytvoří: podle volby (na každých 64 × 64 polí) a plochy mapy.
// Na mapách nad 256 polí je jich o něco méně (1024 × 1024: asi o třetinu), aby měla kam růst.
export const townCount = level => Math.round((TOWN_COUNTS[level] || TOWN_COUNTS.mid).n * N * NY / (64 * 64) * (mapSide() > 256 ? (256 / mapSide()) ** 0.3 : 1));

const isIndustry = b => b === B.LUMBER || b === B.SAWMILL;
// Je v okolí d polí (čtverec) lesní těžba nebo pila?
function nearIndustry(x, y, d) {
  for (let b = y - d; b <= y + d; b++) for (let a = x - d; a <= x + d; a++) if (inMap(a, b) && isIndustry(state.bld[b][a])) return true;
  return false;
}
// Smí město na poli (x, y) postavit cokoli? (ne voda, budova, most a ne těsně u podniku)
export const usable = (x, y) => inMap(x, y) && !reserved(x, y) && !ownLand(x, y) && state.map[y][x] !== T.WATER && !state.bld[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.rail[y][x] && !nearIndustry(x, y, 2);
const clearForest = (x, y) => { if (state.map[y][x] === T.FOREST) { state.map[y][x] = T.GRASS; state.stock[y][x] = 0; } };

// Ulice z pole (x, y) ve směru (dx, dy), nejvýš len polí. Končí u překážky; křížit jinou ulici smí jen na rovině.
// strict = ulice růstu: zastaví se, kdyby nové pole sousedilo (po straně) s jinou silnicí, aby nevznikaly 2×2 bloky silnice.
export function street(x, y, dx, dy, len, tiles, strict = false) {
  const axis = dx ? 'x' : 'y';
  for (let i = 1; i <= len; i++) {
    const a = x + dx * i, b = y + dy * i;
    if (!usable(a, b)) return;
    if (state.road[b][a]) { if (!isFlat(a, b)) return; continue; }   // křižovatka jen na rovině
    if (!roadSlopeOk(a, b, axis)) return;
    if (strict && state.towns.some(t => t.lost && t.lost.some(q => q.x === a && q.y === b))) return;   // ulice, kterou hráč zboural: město ji obnoví až později (townwork.js)
    if (strict && keptFree(a, b)) return;   // volný pruh pro trať (suchdol.js)
    if (strict && (state.road[b + dx]?.[a + dy] || state.road[b - dx]?.[a - dy])) return;
    state.road[b][a] = 2; clearForest(a, b); tiles.push({ x: a, y: b });
  }
}

// Typ domu podle velikosti města (kind 0–3) a vzdálenosti od středu (t = 0 střed až 1 okraj).
export function pickType(kind, t, rng) {
  const r = rng();
  if (kind === 3) return t < 0.35 ? (r < 0.7 ? 4 : 3) : t < 0.7 ? (r < 0.6 ? 3 : 2) : (r < 0.7 ? 2 : 1);
  if (kind === 2) return t < 0.35 ? (r < 0.4 ? 4 : 3) : t < 0.75 ? (r < 0.5 ? 3 : 2) : (r < 0.6 ? 2 : 1);
  if (kind === 1) return t < 0.45 ? (r < 0.6 ? 3 : 2) : (r < 0.5 ? 2 : 1);
  return r < 0.6 ? 1 : 2;
}

// Postaví město se středem (cx, cy). Vrací záznam města, nebo null, když se nepostavil žádný dům.
// opt.plan = půdorys (squares.js); bez něj, nebo když se náměstí nevejde, má město kříž ulic jako dřív (tak ho staví i Testovací svět). opt.praha = Praha.
export function buildTown(id, name, kind, cx, cy, rng, opt = {}) {
  const dens = TOWN_SIZES[kind].dens, r = opt.r || TOWN_SIZES[kind].r, roads = [], back = opt.plan ? remember(cy, r + 14) : null, stub = { id, name, kind, r, x: cx, y: cy, plan: opt.plan };
  const sq = opt.plan && opt.plan !== 2 ? laySquare(opt.plan, kind, cx, cy, rng, roads, opt.praha ? [3, 3] : null) : null; if (opt.praha && !sq) return null;
  if (sq) { cx = stub.x = sq.x + (sq.w >> 1); cy = stub.y = sq.y + (sq.h >> 1); stub.sq = [sq]; } else roads.push({ x: cx, y: cy });
  for (let b = cy - r; b <= cy + r; b++) for (let a = cx - r; a <= cx + r; a++)   // les ve městě se vykácí
    if (inMap(a, b) && Math.hypot(a - cx, b - cy) <= r + 0.5 && !nearIndustry(a, b, 2)) clearForest(a, b);
  if (!sq) state.road[cy][cx] = 2;
  // hlavní ulice do čtyř směrů (vesnice jen jedna ulice skrz), pak boční ulice každé 3 pole
  const dirs = kind === 0 ? (rng() < 0.5 ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]) : [[1, 0], [-1, 0], [0, 1], [0, -1]];
  if (sq) {   // hlavní ulice z rohů okružní ulice, pak velké stavby a boční ulice po 3 polích
    const arms = mains(sq, kind).map(([x, y, dx, dy]) => { const l = []; street(x, y, dx, dy, Math.max(2, r - Math.abs(dx ? x - cx : y - cy)), l); roads.push(...l); return { x, y, dx, dy, l }; });
    if (opt.plan === 5) { const low = lowerTown(sq, r, roads); if (low) stub.sq.push(low); }
    cityCore(stub);
    if (opt.praha) prahaCore(stub, roads); else if (dress(stub, kind, rng)) stub.church = true;
    if (kind > 0) for (const m of arms) for (const p of m.l) {
      const k = Math.abs(m.dx ? p.x - m.x : p.y - m.y); if (k % 3 || !isFlat(p.x, p.y)) continue;
      const u = m.dx ? p.x - cx : p.y - cy, side = Math.floor(Math.sqrt(Math.max(0, r * r - u * u))); if (side < 2) continue;
      for (const g of [1, -1]) { const toSq = m.dx ? g === Math.sign(cy - m.y) : g === Math.sign(cx - m.x); street(p.x, p.y, m.dx ? 0 : g, m.dx ? g : 0, toSq ? Math.min(side, sq.w + 4) : side - 2, roads, k > 3 && toSq); }
    }
  } else dirs.forEach(([dx, dy]) => street(cx, cy, dx, dy, r, roads));
  if (kind > 0 && !sq) for (const main of roads.slice()) {
    const k = main.x - cx || main.y - cy;
    if (!k || Math.abs(k) % 3 || !isFlat(main.x, main.y)) continue;
    const side = Math.floor(Math.sqrt(r * r - k * k)), alongX = main.y === cy;   // boční ulice napříč hlavní, kratší k okraji (kruh)
    if (alongX) { street(main.x, main.y, 0, 1, side, roads); street(main.x, main.y, 0, -1, side, roads); }
    else { street(main.x, main.y, 1, 0, side, roads); street(main.x, main.y, -1, 0, side, roads); }
  }
  // domy podél ulic: blíž ke středu hustěji a vyšší
  const spots = [];
  for (let b = cy - r - 1; b <= cy + r + 1; b++) for (let a = cx - r - 1; a <= cx + r + 1; a++) {
    const d = Math.hypot(a - cx, b - cy);
    if (d > r + 0.5 || !usable(a, b) || state.road[b][a]) continue;
    const c = tileCorners(a, b); if (Math.max(...c) - Math.min(...c) > 1) continue;   // dům smí i na mírný svah (stojí na podezdívce)
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => inMap(a + dx, b + dy) && state.road[b + dy][a + dx] === 2)) continue;
    const side = sq ? squareSide(a, b) : -1; if (side < 0 && streetEnd(a, b)) continue;   // konec ulice zůstane volný
    spots.push({ x: a, y: b, d, dist: d, side });
  }
  spots.sort((p, q) => p.d - q.d);
  let pop = 0, houses = 0; const late = opt.plan && state.startYear > 1958 && kind >= 2;
  if (late) stub.est = pickSites(stub, spots.filter(s => s.side < 0).map(s => ({ ...s, w: 1 })), wantSites({ kind, houses: spots.length * dens }), 1957);   // hra začíná v době sídlišť: kus už jich stojí
  const put = (s, type) => { if (state.bld[s.y][s.x]) return; clearForest(s.x, s.y); setBuilding(s.x, s.y, B.HOUSE); state.house[s.y][s.x] = id * 8 + type; const born = s.side >= 0 && type !== 5 ? squareYear(s.x, s.y, kind) : bornBefore(s.x, s.y, type, state.startYear); setHouseYear(s.x, s.y, type === 4 ? flatYear(inEstate(stub, s.x, s.y), s.x, s.y, born, state.startYear) : born); pop += housePop(s.x, s.y, type, stub); houses++; };
  let church = null;
  if (opt.praha) prahaEdge(stub, spots, s => put(s, 5));
  else if (opt.plan && !sq && spots.length && kind === 0) { const s = spots.find(q => isFlat(q.x, q.y)); if (s) placeSight('kaplicka', s.x, s.y, DOORS.findIndex(([dx, dy]) => state.road[s.y + dy] && state.road[s.y + dy][s.x + dx]), id); }
  const churchKind = opt.plan ? 1 : 2; if (kind >= churchKind && spots.length && !stub.church) { const i = sq ? Math.max(0, spots.findIndex(q => q.side >= 0 && atCorner(sq, q))) : 0; church = spots[i]; spots.splice(i, 1); put(church, 5); }   // větší město má u středu kostel
  if (sq) spots.filter(s => s.side >= 0).forEach(s => put(s, kind ? 3 : 1));   // strany náměstí jsou zastavěné celé, řadovými domy
  spots.forEach(s => { if (s.side >= 0) return; const t = s.d / r; const est = late && inEstate(stub, s.x, s.y); if (rng() < dens * (1 - 0.45 * t)) { const type = pickType(kind, t, rng); if (!est) put(s, type); else if (!greenAt(s.x, s.y)) put(s, estateHouse(s.x, s.y, state.startYear) ? 4 : Math.min(3, type)); } else if (est && estateHouse(s.x, s.y, state.startYear)) put(s, 4); });
  const real = houses < 6 ? 0 : houses < 14 ? 1 : houses < 28 ? 2 : 3;   // druh města podle toho, kolik domů opravdu vzniklo (v horách bývá menší, než se vylosovalo)
  if ((houses < 2 || real < (opt.least || 0)) && back) { back(); return null; }   // město bez domů zase zmizí i s náměstím a ulicemi
  if (houses < 2) {   // bez domů město nevznikne (vrátí se ulice i osamělý dům)
    roads.forEach(t => { state.road[t.y][t.x] = 0; });
    spots.forEach(s => { if (state.house[s.y][s.x]) { state.bld[s.y][s.x] = 0; state.org[s.y][s.x] = null; state.house[s.y][s.x] = 0; state.hyr[s.y][s.x] = 0; } });
    return null;
  }
  if (opt.plan) { cityEdge(stub, roads); if ((CITIES[stub.name] || {}).more) cityEdge(stub, roads, CITIES[stub.name].more); }   // Ještěd, Petrov, Vítkovice a další stavby na kraji
  if (church && real < churchKind) { state.house[church.y][church.x] = id * 8 + 3; pop += housePop(church.x, church.y, 3); }   // kostel jen ve městě
  return { id, name, x: cx, y: cy, r, kind: opt.praha ? Math.max(2, real) : real, pop, houses, got: {}, last: {}, gp: 0, ...(opt.plan ? { plan: opt.plan } : {}), ...(sq ? { sq: stub.sq } : {}), ...(stub.est && stub.est.length ? { est: stub.est } : {}) };
}

const squareYear = (x, y, kind) => { const h = Math.sin(x * 71.3 + y * 29.7 + 1.7) * 9217.31, r = h - Math.floor(h); return kind ? 1701 + Math.floor(r * 179) : Math.min(state.startYear - 1, 1820 + Math.floor(r * 75)); };   // domy u náměstí jsou staré
const atCorner = (sq, s) => { const dx = Math.min(Math.abs(s.x - sq.x), Math.abs(s.x - sq.x - sq.w + 1)), dy = Math.min(Math.abs(s.y - sq.y), Math.abs(s.y - sq.y - sq.h + 1)); return s.x < sq.x || s.x >= sq.x + sq.w ? dy === 0 : dx === 0; };
// Zapamatuje si řady kolem města a vrátí funkci, která je dá přesně zpátky. (Dřív se mazal celý čtverec a s ním i kus sousedního města.)
const LAYERS = ['bld', 'org', 'house', 'hyr', 'road', 'map', 'stock'];
function remember(cy, R) {
  const hgt = state.hgt.map(q => q.slice()), n = (state.sights || []).length, y0 = Math.max(0, cy - R), y1 = Math.min(NY, cy + R + 1), old = LAYERS.map(k => state[k].slice(y0, y1).map(q => q.slice()));
  return () => { state.hgt = hgt; state.sights.length = n; LAYERS.forEach((k, i) => old[i].forEach((q, j) => { state[k][y0 + j] = q; })); };
}

// Vytvoří města na nové mapě (po podnicích). level = klíč z TOWN_COUNTS.
export function generateTowns(rng, level) {
  state.towns = []; if (townCount(level)) { foundPraha(rng); const t = foundSuchdol(state.towns.length + 1, rng, { housePop, setHouseYear, bornBefore }); if (t) state.towns.push(t); }   // Praha je vždy první a právě jedna, hned po ní Suchdol (ten je navíc, ať nebere místo ostatním městům)
  const names = TOWN_NAMES.slice();
  for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
  const pick = namer(names, makeRng(1 + TOWN_NAMES.indexOf(names[0]) * 131 + TOWN_NAMES.indexOf(names[1])));   // velká města dostanou velká jména, vesnice jména vesnic
  const want = townCount(level) + (state.towns.length > 1 ? 1 : 0), wsum = TOWN_SIZES.reduce((s, z) => s + z.w, 0);
  for (let n = state.towns.length; n < want; n++) {
    let roll = rng() * wsum, kind = 0;
    while (kind < TOWN_SIZES.length - 1 && roll >= TOWN_SIZES[kind].w) { roll -= TOWN_SIZES[kind].w; kind++; }
    for (; kind >= 0; kind--) {   // když se velké město nevejde, zkusí se menší
      const site = findSite(kind, rng, want);
      if (!site) continue;
      const id = state.towns.length + 1, { name, take } = pick(kind), t = buildTown(id, name, kind, site.x, site.y, rng, { plan: planOf(kind, name, rng) });
      if (t) { take(); state.towns.push(t); break; }
    }
  }
}
// Skutečná mapa: každé město na svých souřadnicích (cesko.js).
export function generateReal(rng, level) {
  state.towns = []; return placeTowns(level, (p, x, y, least) => {
    const id = state.towns.length + 1; let t = null;
    if (p.name === PRAHA) { foundPraha(rng, { x, y }); return state.towns.length; }
    if (p.name === SUCHDOL) t = foundSuchdol(id, rng, { housePop, setHouseYear, bornBefore }, { x, y });
    t = t || buildTown(id, p.name, p.size, x, y, rng, { plan: p.plan, least }); if (t) state.towns.push(t); return t;
  });
}
function foundPraha(rng, near) {
  for (const r of [mapSide() < 100 ? 10 : 12, 9, 7]) for (const s of prahaSites(near).slice(0, 40)) { const t = buildTown(1, PRAHA, 3, s.x, s.y, rng, { plan: 3, praha: true, r }); if (t) { state.towns.push(t); return; } }
}
// Najde střed města: rovné místo na trávě (nebo v lese), daleko od podniků a jiných měst; z několika pokusů to s nejvíc rovinou.
// Na mapách od 256 polí se města rozestoupí: středy jsou od sebe aspoň SPREAD průměrné vzdálenosti; když už takové místo není, stačí postupně méně.
const SPREAD = 0.74;
function findSite(kind, rng, want) {
  if (mapSide() >= 256) for (const k of [1, 0.88, 0.76]) { const s = siteFor(kind, rng, SPREAD * k * Math.sqrt(N * NY / want)); if (s) return s; }
  return siteFor(kind, rng, 0);
}
function siteFor(kind, rng, far) {
  const r = TOWN_SIZES[kind].r, m = r + 1;
  if (Math.min(N, NY) - 2 * m <= 0) return null;
  let best = null;
  for (let k = 0; k < 80; k++) {
    const x = m + Math.floor(rng() * (N - 2 * m)), y = m + Math.floor(rng() * (NY - 2 * m));
    if (state.map[y][x] === T.WATER || state.bld[y][x] || !isFlat(x, y)) continue;
    if (state.towns.some(t => Math.hypot(t.x - x, t.y - y) < Math.max(far, t.r + r + 3))) continue;
    if (nearIndustry(x, y, r + 7)) continue;   // les lesní těžby (do 5 polí) zůstane mimo město
    let score = 0;
    for (let b = y - r; b <= y + r; b++) for (let a = x - r; a <= x + r; a++) if (inMap(a, b) && state.map[b][a] !== T.WATER && isFlat(a, b)) score++;
    if (!best || score > best.score) best = { x, y, score };
  }
  return best;
}
