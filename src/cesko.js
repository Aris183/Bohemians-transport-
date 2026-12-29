// Skutečná mapa: Česko (1024 × 1024), Slovensko (1024 × 512) nebo Československo (2048 × 1024), ve starších hrách Česko 512 × 512 a Československo 1024 × 512 s opravdovým terénem, řekami, městy a průmyslem. state.real říká, která to je.
// Terén a voda jsou v ceskodata.js a csrdata.js (stáhnou se, až když si mapu hráč vybere), česká města v places.js, slovenská města a podniky v slovensko.js.
// Česko má sever v rohu mapy, Československo podél delší strany. Místo, kde podnik stál, je jen přibližné a z obecné znalosti (neověřeno); za hranicí nic nestojí, stavět se tam ale smí.
import { INDUSTRY_COUNTS, IRON_END, N, NY, T, SIZE, INDUSTRY_TYPES, COAL_RESERVE, FOREST_STOCK, TOWN_SIZES } from './config.js';
import { state } from './state.js';
import { inMap, setBuilding } from './world.js';
import { PLACES, CESKO, CSR, SLOVENSKO, BORDER, inside, toMap, toGeo } from './places.js';
import { SLOVAK, SLOVAK_REAL, CSR_BORDER, SK_BORDER } from './slovensko.js';
import { bareTile, levelled } from './sights.js';
import { freshPit } from './sandpit.js';
import { futureDams, lateDams } from './dams.js';
import { tilesOf, wallAt } from './zones.js';

let D = null;
export const REAL_MAPS = {
  cesko: { name: 'Česko', size: 512, view: CESKO, ring: BORDER, places: PLACES, load: () => import('./ceskodata.js') },
  csr: { name: 'Československo', size: '1024x512', view: CSR, ring: CSR_BORDER, places: PLACES.concat(SLOVAK), load: () => import('./csrdata.js') },
  csr2: { name: 'Československo', size: '2048x1024', view: CSR, ring: CSR_BORDER, places: PLACES.concat(SLOVAK), load: () => import('./csr2data.js') },   // jen jiná velikost: ve hře je state.real = 'csr' a velikost říká N
  cesko2: { name: 'Česko', size: 1024, view: CESKO, ring: BORDER, places: PLACES, load: () => import('./cesko2data.js') },   // nové hry; ve hře je state.real = 'cesko' a velikost říká N
  sk: { name: 'Slovensko', size: '1024x512', view: SLOVENSKO, ring: SK_BORDER, places: SLOVAK, load: () => import('./skdata.js') },
};
export const isReal = () => !!state.real, isRealKind = k => Object.hasOwn(REAL_MAPS, k), realMap = () => REAL_MAPS[state.real] || REAL_MAPS.cesko;
export const onSlovakia = () => state.real === 'csr' || state.real === 'sk', onCzechia = () => state.real !== 'sk';   // co na mapu patří: slovenské a české stavby
const bySize = kind => kind === 'csr' && N === 2048 ? 'csr2' : kind === 'cesko' && N === 1024 ? 'cesko2' : kind;   // která data patří k rozehrané mapě
export async function loadReal(kind) { D = await REAL_MAPS[kind].load(); return D; }   // musí doběhnout před generateWorld(…, kind)
export const spotOf = (lat, lon) => toMap(lat, lon, N, realMap().view), tileAt = (lat, lon) => { const m = spotOf(lat, lon); return [Math.floor(m.x), Math.floor(m.y)]; };
// Leží pole doma (v Česku, v Československu)? Mřížka se spočítá jednou pro velikost mapy (i po načtení uložené hry, kdy data terénu nejsou potřeba).
let land = null; export function home(x, y) {
  const M = realMap(); if (!land || land.n !== N || land.M !== M) { const n = Math.ceil(N / 4), r = Math.ceil(NY / 4), g = new Uint8Array(n * r); for (let b = 0; b < r; b++) for (let a = 0; a < n; a++) { const q = toGeo(a * 4 + 2, b * 4 + 2, N, M.view); g[b * n + a] = inside(M.ring, q.lat, q.lon) ? 1 : 0; } land = { n: N, M, w: n, g }; }
  return inMap(x, y) && land.g[(y >> 2) * land.w + (x >> 2)] === 1;
}

// ---------- terén ----------
export function layReal(kind, noise, w) {   // w = čtyři náhodná čísla pro lesy
  state.real = kind === 'csr2' ? 'csr' : kind === 'cesko2' ? 'cesko' : kind; let i = 0; const W = N + 1;
  for (const t of D.HGT.split(',')) { const [v, n] = t.split('*'); for (let k = n ? +n : 1; k > 0; k--, i++) state.hgt[Math.floor(i / W)][i % W] = +v; }
  const wet = s => { if (s) for (const t of s.split(',')) { const [a, n] = t.split('+').map(Number); for (let k = a; k < a + n; k++) state.map[Math.floor(k / N)][k % N] = T.WATER; } };
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) {   // lesa přibývá s výškou: v nížině pole, v horách hvozd
    const h = state.hgt[y][x], f = noise(x / 5 + w[0], y / 5 + w[1]) * 0.7 + noise(x / 17 + w[2], y / 17 + w[3]) * 0.3; state.map[y][x] = f > 0.66 - Math.min(6, h) * 0.045 ? T.FOREST : T.GRASS; state.stock[y][x] = state.map[y][x] === T.FOREST ? FOREST_STOCK : 0;
  }
  // Údolí budoucích přehrad je při rozmisťování měst a podniků taky pod vodou, ať v něm nic nevznikne; dryDams() ho pak vysuší.
  state.dams = futureDams(D.LAKES); trees = new Set(state.dams.flatMap(tilesOf).filter(k => state.map[Math.floor(k / N)][k % N] === T.FOREST)); for (const [, , s] of D.LAKES) wet(s); state.dams.forEach(d => wet(d.run)); river = new Set(); rivers(D.RIVERS);
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) if (state.map[y][x] === T.WATER) state.stock[y][x] = 0;
}

let trees = new Set(), river = new Set(); const rivers = s => { for (const t of s.split(',')) { const [a, n] = t.split('+').map(Number); for (let k = a; k < a + n; k++) { river.add(k); state.map[Math.floor(k / N)][k % N] = T.WATER; } } };
export const damData = () => D.LAKES;
// Nad každou budoucí hrází musí téct řeka: kde ji mapa nemá (nádrž je na horním konci toku), zůstane v údolí koryto široké 2 pole od hráze k nejbližší řece, nebo na konec údolí.
function streams() {
  for (const w of state.walls || []) {
    const d = state.dams.find(q => q.name === w.name); if (!d) continue; const own = new Set(tilesOf(d)), x = w.ax === 'x', start = []; for (let i = w.w0; i <= w.w1; i++) { const k = x ? (w.y + i) * N + w.x - w.d : (w.y - w.d) * N + w.x + i; if (river.has(k) || own.has(k)) start.push(k); }
    if (!start.length || start.some(k => river.has(k))) continue; const s = start[start.length >> 1], from = new Map([[s, -1]]), q = [s]; let end = s;
    for (let i = 0; i < q.length; i++) { end = q[i]; if (river.has(end)) break; for (const v of [1, -1, N, -N]) { const k = end + v; if (!from.has(k) && (own.has(k) || river.has(k)) && !wallAt(k % N, Math.floor(k / N))) { from.set(k, end); q.push(k); } } }
    for (let k = end; k >= 0; k = from.get(k)) { river.add(k); for (const v of [1, N]) if (own.has(k + v) && !wallAt((k + v) % N, Math.floor((k + v) / N))) river.add(k + v); }
  }
}
export function dryDams() { streams(); for (const d of state.dams) for (const k of tilesOf(d)) if (!river.has(k) && !wallAt(k % N, Math.floor(k / N))) { const y = Math.floor(k / N), x = k % N, wood = trees.has(k); state.map[y][x] = wood ? T.FOREST : T.GRASS; state.stock[y][x] = wood ? FOREST_STOCK : 0; } trees = river = new Set(); }
// Hra uložená před zavedením budoucích přehrad: seznam se doplní, jakmile se stáhnou data mapy.
export function fillDams() { const kind = state.real; if (kind && !state.dams) loadReal(bySize(kind)).then(() => { if (state.real === kind && !state.dams) lateDams(D.LAKES); }, () => {}); }

// ---------- města ----------
// level: 'mid' všechna, 'few' jen větší, 'apart' = kolem každého zůstane aspoň APART polí volna, menší soused se vynechá.
const APART = 16;
// Od největších; co se nevejde na své místo, uhne nejvýš o pár polí, nebo se vynechá. build(místo, x, y, least) postaví město aspoň druhu least a vrátí jeho záznam (dodá towns.js).
export function placeTowns(level, build) {
  const pick = { none: () => false, few: p => p.size > 1, mid: () => true, apart: () => true, many: () => true }[level] || (() => true), left = [], gap = level === 'apart' ? APART : 2;
  const list = realMap().places.filter(pick).sort((a, b) => (b.name === 'Praha') - (a.name === 'Praha') || (b.name.startsWith('Suchdol')) - (a.name.startsWith('Suchdol')) || b.size - a.size || b.pop - a.pop);
  // Na jemných mapách Česka a Slovenska jsou údolí strmější: přednost má rovnější okolí, jinak by z města (Český Krumlov) zbyla vesnice.
  const fine = N === 1024 && state.real !== 'csr', rough = (x, y) => { let n = 0; for (let b = y - 3; b <= y + 3; b++) for (let a = x - 3; a <= x + 3; a++) if (!inMap(a, b) || state.map[b][a] === T.WATER || state.hgt[b][a] !== state.hgt[b][a + 1] || state.hgt[b][a] !== state.hgt[b + 1][a] || state.hgt[b][a] !== state.hgt[b + 1][a + 1]) n++; return n / 49; };
  for (const p of list) {
    const [X, Y] = tileAt(p.lat, p.lon), r = TOWN_SIZES[p.size].r, spots = []; let done = false;
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const x = X + i, y = Y + j, d = Math.hypot(i, j); if (d > 6.5 || !inMap(x, y) || !bareTile(x, y) || state.towns.some(t => Math.hypot(t.x - x, t.y - y) < t.r + r + gap)) continue; const c = [state.hgt[y][x], state.hgt[y][x + 1], state.hgt[y + 1][x], state.hgt[y + 1][x + 1]]; /* střed na šikmém svahu jen v nouzi, ulice by z něj nevedly */ const skew = !(c[0] === c[1] && c[2] === c[3] || c[0] === c[2] && c[1] === c[3]); spots.push({ x, y, d: d + (Math.max(...c) - Math.min(...c)) * 2 + (skew ? 8 : 0) + (fine ? rough(x, y) * 10 : 0) }); }
    spots.sort((a, b) => a.d - b.d); for (const least of fine && p.size > 1 ? [p.size - 1, 0] : [0]) for (const s of spots.slice(0, 14)) if (!done && build(p, s.x, s.y, least)) done = true; if (!done) left.push(p.name);
  }
  return left;
}

// ---------- průmysl ----------
// Kraje a místa, kde se to opravdu dělalo. [šířka, délka, místo]; pořadí = důležitost (volba Málo vezme jen začátek seznamu).
const REAL = {
  coal: [[50.52, 13.62, 'Most'], [49.82, 18.33, 'Ostrava'], [50.16, 12.62, 'Sokolov'], [50.17, 14.12, 'Kladno'], [49.84, 18.50, 'Karviná'], [50.62, 13.72, 'Duchcov'], [50.45, 13.38, 'Chomutov'], [50.60, 16.02, 'Žacléř a Trutnov'], [49.13, 16.35, 'Rosice a Oslavany'], [49.71, 13.23, 'Nýřany'], [48.90, 17.08, 'Hodonín (lignit)'], [50.10, 13.72, 'Rakovník']],
  power: [[50.40, 13.40, 'Tušimice'], [49.90, 18.38, 'Dětmarovice'], [50.42, 14.42, 'Mělník'], [50.55, 13.75, 'Ledvice'], [50.18, 12.72, 'Tisová'], [50.09, 14.18, 'Kladno'], [50.03, 15.62, 'Opatovice a Chvaletice'], [48.86, 17.12, 'Hodonín'], [50.55, 15.95, 'Poříčí'], [49.17, 16.45, 'Oslavany']],
  smelter: [[49.79, 18.27, 'Ostrava'], [49.66, 18.62, 'Třinec'], [50.15, 14.05, 'Kladno'], [49.95, 14.02, 'Králův Dvůr'], [49.72, 13.43, 'Plzeň'], [49.58, 15.92, 'Žďár nad Sázavou']],
  iron: [[50.02, 14.23, 'Nučice'], [49.76, 13.55, 'Ejpovice'], [49.88, 13.90, 'Zdice'], [49.93, 17.55, 'Horní Benešov'], [49.95, 14.82, 'Chrustenice'], [50.42, 12.90, 'Jáchymov']],
  sandpit: [[48.93, 14.90, 'Suchdol nad Lužnicí a Halámky'], [48.96, 17.27, 'Bzenec-Přívoz'], [50.45, 14.28, 'Roudnice nad Labem'], [50.50, 15.25, 'Střeleč'], [50.18, 14.75, 'Lysá nad Labem'], [49.63, 17.08, 'Náklo'], [49.32, 17.44, 'Hulín'], [50.62, 14.60, 'Provodín'], [49.33, 14.73, 'Veselí nad Lužnicí']],
  quarry: [[49.95, 14.10, 'Český kras'], [49.55, 17.75, 'Hranice'], [49.60, 18.12, 'Štramberk'], [49.62, 15.33, 'Lipnice (žula)'], [50.30, 17.10, 'Žulová'], [49.29, 16.73, 'Moravský kras'], [50.48, 15.42, 'Železnice'], [48.83, 16.62, 'Mikulov'], [49.50, 14.15, 'Blatná (žula)'], [50.00, 15.78, 'Prachovice'], [50.55, 14.05, 'České středohoří'], [49.27, 13.55, 'Rabí'], [48.85, 14.30, 'Český Krumlov']],
  brick: [[49.17, 16.68, 'Brno'], [50.05, 14.55, 'Praha'], [50.10, 13.72, 'Rakovník'], [48.95, 14.55, 'České Budějovice'], [49.45, 17.42, 'Hranice'], [49.70, 13.30, 'Plzeň'], [50.18, 15.85, 'Hradec Králové'], [49.05, 17.40, 'Uherské Hradiště'], [50.50, 14.20, 'Terezín']],
  hopyard: [[50.32, 13.55, 'Žatec'], [50.22, 13.72, 'Rakovník'], [50.36, 13.85, 'Louny'], [50.48, 14.32, 'Úštěk'], [49.45, 17.30, 'Tršice']],
  brewery: [[49.76, 13.40, 'Plzeň'], [49.00, 14.48, 'České Budějovice'], [50.06, 14.41, 'Praha'], [50.34, 13.60, 'Žatec'], [49.60, 17.20, 'Litovel a Olomouc'], [49.02, 14.80, 'Třeboň'], [49.21, 16.58, 'Brno'], [50.10, 13.60, 'Krušovice'], [50.18, 15.05, 'Nymburk'], [49.70, 14.70, 'Velké Popovice'], [49.68, 18.36, 'Nošovice'], [49.40, 15.58, 'Jihlava'], [50.00, 15.76, 'Pardubice']],
  vineyard: [[48.80, 16.66, 'Mikulov'], [48.86, 16.08, 'Znojmo'], [48.95, 16.80, 'Velké Pavlovice'], [48.98, 17.18, 'Strážnice a Kyjov'], [50.35, 14.50, 'Mělník'], [49.05, 17.45, 'Uherské Hradiště'], [50.55, 14.12, 'Litoměřice'], [48.86, 16.95, 'Čejkovice']],
  factory: [[50.42, 14.93, 'Mladá Boleslav'], [49.74, 13.36, 'Škoda Plzeň'], [50.10, 14.50, 'ČKD Praha'], [49.60, 18.14, 'Tatra Kopřivnice'], [49.21, 16.64, 'Zbrojovka Brno'], [49.23, 17.67, 'Baťa Zlín'], [50.77, 15.07, 'Liberec'], [50.04, 15.76, 'Pardubice'], [50.65, 14.05, 'Ústí nad Labem'], [48.97, 14.47, 'České Budějovice'], [49.46, 17.45, 'Přerov'], [50.41, 16.15, 'Náchod'], [49.38, 13.29, 'Klatovy'], [49.26, 13.92, 'Strakonice'], [49.40, 14.67, 'Tábor'], [49.95, 16.45, 'Česká Třebová'], [49.34, 18.00, 'Vsetín'], [49.22, 15.88, 'Třebíč']],
  farm: [[50.12, 15.10, 'Polabí'], [49.35, 17.25, 'Haná'], [50.30, 14.10, 'Podřipsko'], [48.95, 16.35, 'Znojemsko'], [49.95, 15.35, 'Čáslavsko'], [50.25, 15.60, 'Hradecko'], [49.70, 17.10, 'Olomoucko'], [49.95, 17.75, 'Opavsko'], [49.60, 15.45, 'Vysočina'], [49.05, 14.30, 'Budějovicko'], [49.50, 13.20, 'Plzeňsko'], [49.12, 16.95, 'Slavkov'], [49.05, 15.45, 'Telč'], [50.40, 15.30, 'Jičínsko'], [49.45, 14.95, 'Pelhřimovsko'], [48.90, 17.35, 'Slovácko'], [50.05, 12.45, 'Chebsko'], [49.30, 14.20, 'Písecko'], [49.87, 16.30, 'Litomyšlsko']],
  mill: [[50.04, 15.70, 'Pardubice'], [49.58, 17.30, 'Olomouc'], [50.10, 14.46, 'Praha'], [49.18, 16.60, 'Brno'], [50.35, 14.35, 'Roudnice'], [49.45, 17.10, 'Prostějov'], [48.90, 16.10, 'Znojmo'], [49.93, 17.88, 'Opava'], [49.32, 14.12, 'Písek'], [49.60, 15.60, 'Havlíčkův Brod'], [49.72, 13.50, 'Plzeň'], [49.03, 15.50, 'Telč']],
  lumber: [[49.05, 13.45, 'Šumava'], [50.15, 17.20, 'Jeseníky'], [49.45, 18.35, 'Beskydy'], [50.70, 15.45, 'Krkonoše'], [50.40, 12.75, 'Krušné hory'], [48.75, 14.75, 'Novohradské hory'], [49.95, 13.85, 'Křivoklátsko'], [49.62, 13.80, 'Brdy'], [48.85, 13.95, 'Boubín a Lipno'], [49.65, 15.95, 'Žďárské vrchy'], [50.80, 15.25, 'Jizerské hory'], [49.95, 12.60, 'Slavkovský les'], [50.35, 16.40, 'Orlické hory'], [49.30, 18.20, 'Javorníky'], [49.12, 15.10, 'Jindřichohradecko'], [50.60, 14.70, 'Ralsko'], [49.40, 16.65, 'Drahanská vrchovina'], [49.12, 17.75, 'Bílé Karpaty']],
  sawmill: [[49.15, 13.60, 'Sušice'], [49.70, 15.80, 'Ždírec nad Doubravou'], [49.73, 18.30, 'Paskov'], [49.95, 12.75, 'Planá'], [49.90, 15.40, 'Čáslav'], [49.00, 14.00, 'Prachatice'], [50.05, 17.00, 'Šumperk'], [50.60, 15.62, 'Vrchlabí'], [49.38, 18.05, 'Vsetín'], [49.15, 15.00, 'Jindřichův Hradec'], [49.65, 13.95, 'Příbram'], [50.75, 15.10, 'Liberec'], [50.12, 16.30, 'Ústí nad Orlicí']],
  well: [[49.96, 12.70, 'Mariánské Lázně'], [50.22, 12.88, 'Karlovy Vary'], [49.42, 16.10, 'Vysočina'], [48.98, 14.75, 'Třeboňsko'], [50.55, 14.80, 'Ralsko'], [49.95, 16.20, 'Vysoké Mýto'], [49.12, 17.70, 'Luhačovice'], [49.65, 16.10, 'Polička'], [50.03, 14.90, 'Poděbrady'], [49.50, 18.10, 'Rožnov'], [49.55, 14.40, 'Sedlčany'], [49.35, 13.10, 'Domažlice'], [50.10, 17.35, 'Karlova Studánka'], [50.42, 15.80, 'Dvůr Králové']],
};
const FRESH = {
  lumber: {}, sawmill: { n: 0, wood: 0, planks: 0 }, coal: { coal: 0, reserve: COAL_RESERVE, mined: 0 }, power: { coal: 0, n: 0, mwh: 0 }, quarry: { stone: 0, mined: 0 }, brick: { n: 0, stone: 0, sand: 0, bricks: 0 }, farm: { grain: 0, mined: 0 }, mill: { n: 0, grain: 0, food: 0 },
  iron: { ore: 0, mined: 0 }, smelter: { n: 0, ore: 0, coal: 0, steel: 0 }, factory: { n: 0, steel: 0, goods: 0 }, well: { water: 0, mined: 0 },
};
const NEXT = [['lumber', 'sawmill'], ['coal', 'power'], ['quarry', 'brick'], ['sandpit', 'brick'], ['farm', 'mill'], ['hopyard', 'brewery'], ['smelter', 'factory'], ['iron', 'smelter']], REACH = 45;   // odkud se vozí kam a do kolika polí má cíl být
const span = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
// Nejbližší místo k (X, Y), kam se podnik s okrajem na zastávky vejde. Vrací pole, nebo null.
function seat(key, X, Y, from, to) {
  const s = SIZE[INDUSTRY_TYPES[key].code], all = Object.values(state.inds).flat(), list = []; const forest = key === 'lumber', wood = (x, y) => { let n = 0; for (let b = y - 4; b < y + s + 4; b++) for (let a = x - 4; a < x + s + 4; a++) if (inMap(a, b) && state.map[b][a] === T.FOREST) n++; return n; };
  for (let j = -to; j <= to; j++) for (let i = -to; i <= to; i++) {
    const x = X + i, y = Y + j, d = Math.hypot(i, j); if (d < from || d > to || x < 3 || y < 3 || x + s > N - 3 || y + s > NY - 3 || !home(x, y) || !home(x + s, y + s)) continue;
    if (all.some(o => span(o, { x, y }) < s + 5) || state.towns.some(t => Math.hypot(t.x - x - s / 2, t.y - y - s / 2) < t.r + s / 2 + 2)) continue;
    let ok = true, lo = 99, hi = 0; for (let b = y - 1; ok && b <= y + s; b++) for (let a = x - 1; a <= x + s; a++) if (!bareTile(a, b)) { ok = false; break; } else { lo = Math.min(lo, state.hgt[b][a]); hi = Math.max(hi, state.hgt[b][a]); } if (!ok) continue;
    list.push({ x, y, q: d + (hi - lo) * 1.5 - (forest ? Math.min(40, wood(x, y)) * 0.3 : 0) });
  }
  list.sort((a, b) => a.q - b.q); for (const p of list.slice(0, 40)) { const run = levelled(p.x - 1, p.y - 1, s + 2, s + 2, 260); if (run) { run(); return p; } } return null;
}
function found(key, X, Y, from, to) {
  const p = seat(key, X, Y, from, to); if (!p) return null; const { code } = INDUSTRY_TYPES[key], s = SIZE[code];
  for (let b = p.y - 1; b <= p.y + s; b++) for (let a = p.x - 1; a <= p.x + s; a++) if (state.map[b][a] === T.FOREST) { state.map[b][a] = T.GRASS; state.stock[b][a] = 0; }   // pruh na zastávky
  setBuilding(p.x, p.y, code); const m = key === 'sandpit' ? freshPit(p.x, p.y) : { x: p.x, y: p.y, lv: 1, ...FRESH[key] }; state.inds[key].push(m); return m;
}
// crops = počáteční záznamy chmelnice, pivovaru a vinohradu (industries.js). Volba Průmysl: Málo = první polovina míst, Středně = všechna, Hodně = u každého místa ještě jeden podnik.
export function placeIndustries(level, crops) {
  Object.assign(FRESH, crops); const mode = INDUSTRY_COUNTS[level] ? level : 'mid', lost = [];
  for (let i = 0; i < 24; i++) for (const src of [...(onCzechia() ? [REAL] : []), ...(onSlovakia() ? [SLOVAK_REAL] : [])]) for (const key of Object.keys(src)) {
    const l = src[key], q = l[i]; if (!q || (key === 'iron' && state.startYear >= IRON_END) || (mode === 'few' && i >= Math.ceil(l.length / 2))) continue;
    const [X, Y] = tileAt(q[0], q[1]); if (!found(key, X, Y, 0, 12)) lost.push(key + ' ' + q[2]); else if (mode === 'many' && key !== 'nuclear') found(key, X, Y, 4, 18);
  }
  for (const [a, b] of NEXT) for (const m of state.inds[a].slice()) if (!state.inds[b].some(o => span(o, m) <= REACH)) found(b, m.x, m.y, 14, 34);   // každý důl, les a pole má kam vozit
  return lost;
}
