// Města: vznikají s novou mapou. Každé má jméno, střed, ulice (silnice města) a domy.
// Roste je growth.js (potřeby města); pravidla růstu viz config.js → NEEDS.
// Silnice města mají v mapě silnic hodnotu 2 (hráčova silnice = 1): hráč je nezbourá a neplatí za ně údržbu.
// Dům: bld = B.HOUSE, v mřížce house je číslo města * 8 + typ domu (typy viz HOUSE_NAMES v config.js).
import { N, T, B, TOWN_COUNTS, TOWN_SIZES, HOUSE_POP } from './config.js';
import { state } from './state.js';
import { inMap, isFlat, roadSlopeOk, setBuilding, tileCorners } from './world.js';

// Skutečná česká města (jména se na mapě náhodně rozdělí).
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
export const housePop = (x, y, type) => Math.round(HOUSE_POP[type] * (0.8 + 0.4 * vary(x, y)));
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
export const townCount = level => Math.round((TOWN_COUNTS[level] || TOWN_COUNTS.mid).n * N * N / (64 * 64));

const isIndustry = b => b === B.LUMBER || b === B.SAWMILL;
// Je v okolí d polí (čtverec) lesní těžba nebo pila?
function nearIndustry(x, y, d) {
  for (let b = y - d; b <= y + d; b++) for (let a = x - d; a <= x + d; a++) if (inMap(a, b) && isIndustry(state.bld[b][a])) return true;
  return false;
}
// Smí město na poli (x, y) postavit cokoli? (ne voda, budova, most a ne těsně u podniku)
export const usable = (x, y) => inMap(x, y) && state.map[y][x] !== T.WATER && !state.bld[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.rail[y][x] && !nearIndustry(x, y, 2);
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
export function buildTown(id, name, kind, cx, cy, rng) {
  const { r, dens } = TOWN_SIZES[kind], roads = [{ x: cx, y: cy }];
  for (let b = cy - r; b <= cy + r; b++) for (let a = cx - r; a <= cx + r; a++)   // les ve městě se vykácí
    if (inMap(a, b) && Math.hypot(a - cx, b - cy) <= r + 0.5 && !nearIndustry(a, b, 2)) clearForest(a, b);
  state.road[cy][cx] = 2;
  // hlavní ulice do čtyř směrů (vesnice jen jedna ulice skrz), pak boční ulice každé 3 pole
  const dirs = kind === 0 ? (rng() < 0.5 ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]) : [[1, 0], [-1, 0], [0, 1], [0, -1]];
  dirs.forEach(([dx, dy]) => street(cx, cy, dx, dy, r, roads));
  if (kind > 0) for (const main of roads.slice()) {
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
    spots.push({ x: a, y: b, d });
  }
  spots.sort((p, q) => p.d - q.d);
  let pop = 0, houses = 0;
  const put = (s, type) => { clearForest(s.x, s.y); setBuilding(s.x, s.y, B.HOUSE); state.house[s.y][s.x] = id * 8 + type; setHouseYear(s.x, s.y, bornBefore(s.x, s.y, type, state.startYear)); pop += housePop(s.x, s.y, type); houses++; };
  let church = null;
  if (kind >= 2 && spots.length) { church = spots.shift(); put(church, 5); }   // větší město má u středu kostel
  spots.forEach(s => { const t = s.d / r; if (rng() < dens * (1 - 0.45 * t)) put(s, pickType(kind, t, rng)); });
  if (houses < 2) {   // bez domů město nevznikne (vrátí se ulice i osamělý dům)
    roads.forEach(t => { state.road[t.y][t.x] = 0; });
    spots.forEach(s => { if (state.house[s.y][s.x]) { state.bld[s.y][s.x] = 0; state.org[s.y][s.x] = null; state.house[s.y][s.x] = 0; state.hyr[s.y][s.x] = 0; } });
    return null;
  }
  // druh města podle toho, kolik domů opravdu vzniklo (v horách bývá menší, než se vylosovalo)
  const real = houses < 6 ? 0 : houses < 14 ? 1 : houses < 28 ? 2 : 3;
  if (church && real < 2) { state.house[church.y][church.x] = id * 8 + 3; pop += housePop(church.x, church.y, 3); }   // kostel jen ve městě
  return { id, name, x: cx, y: cy, r, kind: real, pop, houses, got: {}, last: {}, gp: 0 };
}

// Vytvoří města na nové mapě (po podnicích). level = klíč z TOWN_COUNTS.
export function generateTowns(rng, level) {
  state.towns = [];
  const names = TOWN_NAMES.slice();
  for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [names[i], names[j]] = [names[j], names[i]]; }
  const want = townCount(level), wsum = TOWN_SIZES.reduce((s, z) => s + z.w, 0);
  for (let n = 0; n < want; n++) {
    let roll = rng() * wsum, kind = 0;
    while (kind < TOWN_SIZES.length - 1 && roll >= TOWN_SIZES[kind].w) { roll -= TOWN_SIZES[kind].w; kind++; }
    for (; kind >= 0; kind--) {   // když se velké město nevejde, zkusí se menší
      const site = findSite(kind, rng);
      if (!site) continue;
      const id = state.towns.length + 1, t = buildTown(id, names[(id - 1) % names.length], kind, site.x, site.y, rng);
      if (t) { state.towns.push(t); break; }
    }
  }
}
// Najde střed města: rovné místo na trávě (nebo v lese), daleko od podniků a jiných měst; z několika pokusů to s nejvíc rovinou.
function findSite(kind, rng) {
  const r = TOWN_SIZES[kind].r, m = r + 1;
  if (N - 2 * m <= 0) return null;
  let best = null;
  for (let k = 0; k < 80; k++) {
    const x = m + Math.floor(rng() * (N - 2 * m)), y = m + Math.floor(rng() * (N - 2 * m));
    if (state.map[y][x] === T.WATER || state.bld[y][x] || !isFlat(x, y)) continue;
    if (state.towns.some(t => Math.hypot(t.x - x, t.y - y) < t.r + r + 3)) continue;
    if (nearIndustry(x, y, r + 7)) continue;   // les lesní těžby (do 5 polí) zůstane mimo město
    let score = 0;
    for (let b = y - r; b <= y + r; b++) for (let a = x - r; a <= x + r; a++) if (inMap(a, b) && state.map[b][a] !== T.WATER && isFlat(a, b)) score++;
    if (!best || score > best.score) best = { x, y, score };
  }
  return best;
}
