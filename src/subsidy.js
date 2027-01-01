// Dotace: skutečné železniční tratě po úsecích a malé nabídky „spoj dvě města“. Jen data a stav, nezná obrazovku (okno: lab/world3d/story3.js). Vzor: dotace v OpenTTD (kdo první začne vozit, má rok vyšší jízdné).
// state.firm.subs = { legs: { 'trať:pořadí úseku': den }, done: { trať: den }, order: [tratě, které hráč odložil], pair: { a, b: id měst, till, pay }, next: den další nabídky, pays: [{ a, b, till }] dvojité jízdné mezi dvěma městy }
import { state } from './state.js';
import { COST, priceOf } from './config.js';
import { yearOf } from './eras.js';
import { book } from './finance.js';

// Malé nabídky jsou v každé hře, skutečné tratě jen na skutečné mapě. Zvláštní vozidla a konkurence dotace neberou.
export const subsOn = () => !!state.firm && state.towns.length > 1;

// towns = města na mapě v pořadí, jak trať opravdu vede; from = u tratí postavených za republiky rok otevření. Zdroje: NAVRH-drahy.md.
export const LINES = [
  { id: 'velenice', towns: ['Tábor', 'Veselí nad Lužnicí', 'Třeboň', 'Suchdol nad Lužnicí', 'České Velenice'], after: 'Trať z Vídně do Prahy přes Gmünd byla hotová v prosinci 1871.' },
  { id: 'budejky', towns: ['České Velenice', 'České Budějovice'], after: 'Dráha císaře Františka Josefa tudy vede od roku 1869.' },
  { id: 'plzen', towns: ['České Budějovice', 'Strakonice', 'Plzeň'], after: 'První úsek dráhy císaře Františka Josefa, otevřený roku 1868.' },
  { id: 'olomouc', towns: ['Praha', 'Kolín', 'Pardubice', 'Česká Třebová', 'Olomouc'], after: 'První parní vlak přijel do Prahy z Olomouce 20. srpna 1845.' },
  { id: 'severni', towns: ['Břeclav', 'Hodonín', 'Přerov', 'Hranice', 'Ostrava', 'Bohumín'], after: 'Severní dráha císaře Ferdinanda: do Přerova roku 1841, do Bohumína 1. května 1847.' },
  { id: 'kosice', towns: ['Bohumín', 'Třinec', 'Čadca', 'Žilina', 'Ružomberok', 'Liptovský Mikuláš', 'Poprad', 'Spišská Nová Ves', 'Košice'], after: 'Košicko-bohumínskou dráhu stavěli od roku 1867 a celá byla hotová v březnu 1872.' },
  { id: 'myjava', from: 1929, towns: ['Myjava', 'Nové Mesto nad Váhom'], after: 'Republika potřebovala spojit Moravu se Slovenskem. Trať z Veselí nad Moravou otevřeli celou 1. září 1929.' },
  { id: 'handlova', from: 1931, towns: ['Handlová', 'Turčianske Teplice'], after: 'Horskou trať z Handlové do Horní Štubně otevřeli 20. prosince 1931.' },
  { id: 'hnilec', from: 1936, towns: ['Brezno', 'Gelnica'], after: 'Trať z Červené Skaly do Margecan jezdí celá od 26. července 1936. Do kopce se otočí v Telgártské smyčce.' },
  { id: 'mladez', from: 1948, towns: ['Zvolen', 'Banská Štiavnica'], after: 'Trať mládeže z Hronské Dúbravy do Banské Štiavnice otevřeli na konci října 1949.' },
];
export const OFFERS = 2, FARE = 2;   // kolik tratí okno ukazuje; dvojnásobné jízdné
export const PART = 0.6;   // dotace zaplatí část kolejí nebo silnice, zbytek je na firmě
const YEAR = 360, PAIR_DAYS = 720, REST = 60, NEAR = [12, 90];   // malá nabídka platí dva roky, další přijde za dva měsíce; vzdálenost měst v polích
const NEW = () => ({ legs: {}, done: {}, order: [], pair: null, next: 0, pays: [] }), rec = () => state.firm.subs || (state.firm.subs = NEW());
const year = () => yearOf(state.day, state.startYear), byName = n => state.towns.find(t => t.name === n), byId = id => state.towns.find(t => t.id === id), gap = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y), round = n => Math.round(n / 50) * 50;
export const townsOn = l => l.towns.map(byName).filter(Boolean);   // město, které na mapě chybí, trať přeskočí
export const title = l => { const t = townsOn(l).length > 1 ? townsOn(l).map(q => q.name) : l.towns; return t[0] + ' – ' + t[t.length - 1]; };
const allLines = () => !state.real ? [] : LINES.filter(l => townsOn(l).length > 1), due = l => !l.from || year() >= l.from, key = (l, a, b) => l.id + ':' + a.name + '>' + b.name;
export const legs = l => { const t = townsOn(l); return t.slice(1).map((b, i) => ({ a: t[i], b, k: key(l, t[i], b), done: rec().legs[key(l, t[i], b)] !== undefined, pay: round(gap(t[i], b) * COST.rail * PART) })); };
export const lineDone = l => rec().done[l.id] !== undefined, bonus = l => round(legs(l).reduce((s, g) => s + g.pay, 0) / 4);
const base = () => state.firm.hq || state.stations.find(s => !s.co) || state.towns[0] || { x: 0, y: 0 };
// Pořadí nabídek: nejdřív rozestavěné, pak nejbližší firmě; odložené („Jiná nabídka“) až na konec.
export function offers() {
  const p = base(), rank = l => (rec().order.indexOf(l.id) + 1) * 1e6 - (legs(l).some(g => g.done) ? 1e5 : 0) + Math.min(...townsOn(l).map(t => gap(t, p)));
  return allLines().filter(l => due(l) && !lineDone(l)).sort((a, b) => rank(a) - rank(b)).slice(0, OFFERS);
}
export const waiting = () => allLines().filter(l => due(l) && !lineDone(l)).length, counts = () => [allLines().filter(lineDone).length, allLines().length], doneLines = () => allLines().filter(lineDone), later = () => allLines().filter(l => !due(l)).sort((a, b) => a.from - b.from)[0] || null;
export function putOff(l) { const o = rec().order; rec().order = [...o.filter(i => i !== l.id), l.id]; }
export const pairOffer = () => { const p = subsOn() && rec().pair, a = p && byId(p.a), b = p && byId(p.b); return a && b ? { a, b, pay: p.pay, from: p.till - PAIR_DAYS, till: p.till, left: p.till - state.day } : null; };
export const fares = () => (rec().pays || []).filter(p => p.till > state.day && byId(p.a) && byId(p.b)).map(p => ({ name: p.name, a: byId(p.a), b: byId(p.b), from: p.till - YEAR, till: p.till, left: p.till - state.day }));
export const subEvents = [];   // pro oznámení na obrazovce: { head, side, text }
const same = (p, a, b) => p.a === a && p.b === b || p.a === b && p.b === a;
const give = (pay, head, text) => { state.money += pay; book('subs', pay); subEvents.push({ head, pay, text }); state.hudDirty = true; };

// Vozidlo přivezlo platící cestující z města a do města b. path = města jeho jízdního řádu (id), rail = vlak. Vrací, kolikrát víc se platí.
export function subRide(a, b, path, rail) {
  if (!subsOn() || state.asCo || a === b || !(a > 0) || !(b > 0)) return 1; const s = rec(); let m = 1;
  if (s.pays.some(p => p.till > state.day && (p.line ? rail && p.ids.includes(a) && p.ids.includes(b) : same(p, a, b)))) m = FARE;
  if (s.pair && same(s.pair, a, b)) { const p = pairOffer(); s.pair = null; s.next = state.day + REST; if (p) { s.pays.push({ a, b, till: state.day + YEAR, name: p.a.name + ' – ' + p.b.name }); give(p.pay, 'Spojeno: ' + p.a.name + ' – ' + p.b.name, 'Rok tu máš dvojnásobné jízdné.'); } }
  if (rail) for (const l of allLines()) {
    if (!due(l) || lineDone(l)) continue; const t = townsOn(l), i = t.findIndex(q => q.id === a), j = t.findIndex(q => q.id === b); if (i < 0 || j < 0) continue;
    // Úsek se počítá, když vlak v obou jeho městech staví; cesta přes víc úseků uzná všechny, kterými projel.
    for (const g of legs(l).slice(Math.min(i, j), Math.max(i, j))) if (!g.done && path.has(g.a.id) && path.has(g.b.id)) { s.legs[g.k] = state.day; give(g.pay, 'Úsek hotový: ' + g.a.name + ' – ' + g.b.name, 'Dotace na skutečnou trať ' + title(l) + '.'); }
    if (legs(l).every(g => g.done)) { const pay = bonus(l); s.done[l.id] = state.day; s.pays.push({ line: l.id, ids: t.map(q => q.id), a: t[0].id, b: t[t.length - 1].id, till: state.day + YEAR, name: title(l) }); give(pay, 'Celá trať: ' + title(l), l.after + ' Rok tu máš dvojnásobné jízdné.'); }
  }
  return m;
}
// Jednou za herní den: malá nabídka přijde a zase zmizí, staré příplatky skončí.
export function subsDaily() {
  if (!subsOn()) return; const s = rec(); if (s.pays.length) s.pays = s.pays.filter(p => p.till > state.day);
  if (s.pair && state.day >= s.pair.till) { s.pair = null; s.next = state.day + REST; }
  if (s.pair || state.day < s.next || !state.stations.some(s => !s.co) || state.day % 10) return;
  // Jeden konec je město, kde už firma staví, druhý město, kam ještě nejezdí: nabídka tak navazuje na to, co hráč má.
  const has = new Set(state.stations.filter(q => !q.co).map(q => q.town).filter(q => q > 0)), T = state.towns.filter(t => !t.castle), l = [];
  for (const a of T) if (has.has(a.id)) for (const b of T) if (!has.has(b.id)) { const d = gap(a, b); if (d >= NEAR[0] && d <= NEAR[1]) l.push({ a, b, d }); }
  if (!l.length) { s.next = state.day + REST; return; }
  l.sort((p, q) => p.d - q.d || p.b.id - q.b.id); const q = l[(state.day / 10 + (state.seed || 0)) % Math.min(l.length, 6) | 0];
  s.pair = { a: q.a.id, b: q.b.id, till: state.day + PAIR_DAYS, pay: round((q.d * COST.road + priceOf(1000)) * PART) };
  subEvents.push({ head: 'Dotace: ' + q.a.name + ' → ' + q.b.name, text: 'Spoj města autobusem nebo vlakem do dvou let.', a: q.a, b: q.b });
}
