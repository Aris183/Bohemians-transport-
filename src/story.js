// Příběh: úkoly starého výpravčího na skutečné mapě. Kapitola 1 První republika (1918–1938) je tady, kapitola 2 Válka a obnova (od 1938) ve story2.js a valka.js. Jen data a čtení stavu, nezná obrazovku (okno: lab/world3d/story3.js). Návrh celého příběhu: NAVRH-pribeh.md.
// state.firm.story = { on: true, když je hra založená jako Příběh; done: [id], skip: [id], miss: [id propadlých staveb], best: { id: nejlepší dosažený stav }, sites: stavby (sites.js), seen: okno už bylo otevřené, end: den dokončení kapitoly, told: závěr už byl ukázaný, ch: 2 = kapitola 2 (chybí = 1), base: { id: stav při zadání úkolu s fresh }, end2, told2: totéž pro kapitolu 2, due: { id: den termínu opravy }, got, said, food, hub, mats, shut, raids: viz valka.js a story2.js }.
// Čas běží normálně. Běžné úkoly nepropadají: vidět jsou první tři nesplněné, další přijde hned po splnění a na rok (from) čeká jen to, co k němu patří. Splněné zůstane splněné, i když linka zanikne.
// Velké stavby běží vedle nich ve svých skutečných letech a mají termín: kdo ho nestihne, nemá odměnu, ale stavba stojí (story.miss).
import { czk } from './currency.js';
import { state } from './state.js';
import { priceOf } from './config.js';
import { isBus, isTrain, currentYear, ordersOf, stationById, townOfStop } from './trucks.js';
import { castles } from './sights.js';
import { book } from './finance.js';
import { firmNews } from './hq.js';
import { SITES, lateSites, openSite, siteGot, siteHere, siteLeft, siteList, siteRec, siteSize, skipSite, storyGame } from './sites.js';
import { myTrucks } from './owner.js';
import { warTasks } from './story2.js';
import { dayAt, warNews } from './valka.js';
import { raidsDaily } from './raids.js';
import { repairShut, shutCost, shutDaily, shutInfo } from './zavrel.js';
import { tileAt } from './cesko.js';

export const GUIDE = 'Starý výpravčí', CHAPTERS = { 1: 'První republika', 2: 'Válka a obnova' }, ACTIVE = 3, GIFT = 'wikov_kapka', GIFTS = { 1: GIFT, 2: 'skoda_tudor' }, MAX_SKIP = 5;   // za kapitolu s nejvýš pěti nesplněnými úkoly je sběratelské auto
const END = 20 * 360 + 9 * 30 + 27;   // kapitola se uzavírá nejdřív 28. října 1938, na dvacáté výročí republiky
const story = () => state.firm.story || (state.firm.story = { done: [] });
export const storyOn = () => !!state.real && !!(state.firm && state.firm.story);
// Nová hra: příběh začíná dnem vzniku republiky, 28. října 1918.
// Kapitola 2 od začátku: 28. října 1938 (state.startYear nastaví volající ještě před vznikem mapy), velké stavby první kapitoly stojí a firma má trojnásobek peněz, protože jezdí proti silnějšímu času.
export const startStory = ch => { state.day = 9 * 30 + 27; state.firm.story = { on: true, done: [], skip: [], miss: [], best: {}, sites: {} }; if (ch !== 2) return; state.firm.story.ch = 2; state.money *= 3; for (const k of Object.keys(SITES)) state.firm.story.sites[k] = { a: 0, b: 0, done: true }; };
export const chapter = () => story().ch || 1;
// Druhá kapitola navazuje na dokončenou první, dokud válka neskončila. Později ji jde hrát jen z menu.
export const canGoOn = () => storyGame() && chapter() === 1 && chapterEnd() && currentYear() < 1945;
export function goOn() { if (!canGoOn()) return; const s = story(); s.ch = 2; s.seen = false; }
const near = (l, p) => l.reduce((b, m) => { const d = Math.abs(m.x - p.x) + Math.abs(m.y - p.y); return !b || d < b.d ? { m, d } : b; }, null);
const town = name => state.towns.find(t => t.name === name) || null, home = () => state.firm.hq || town('Praha') || { x: 0, y: 0 }, karlstejn = () => castles().find(c => c.k === 'karlstejn') || null, inds = k => state.inds[k] || [];
const cityName = m => { const t = near(state.towns.filter(q => !q.castle), m); return t ? t.m.name : ''; }, at = m => m && { x: m.x, y: m.y };
// Dvojice podniků pro převoz: hlavně blízko u sebe (delší silnice je drahá), teprve pak blízko domova firmy. { m, e, d: polí mezi nimi }
function pair(a, b) { const p = home(); let r = null; for (const m of inds(a)) { const e = near(b === 'town' ? state.towns.filter(t => !t.castle) : inds(b), m); if (!e) continue; const w = e.d * 4 + Math.hypot(m.x - p.x, m.y - p.y); if (!r || w < r.w) r = { m, e: e.m, d: e.d, w }; } return r; }
const from = (q, what, to) => q ? ' ' + what + ' je u města ' + cityName(q.m) + ', ' + to + ' ' + q.d + ' polí od něj.' : '';
const total = c => ((state.fin || {}).total || {})[c] || 0, sum = f => state.trucks.filter(k => !k.fun && !k.co && f(k)).reduce((s, k) => s + (k.earned || 0), 0), kc = n => priceOf(n);
const road = k => isBus(k) && !k.air && !k.heli && !k.ship, plane = k => !!k.air && !k.heli;
const townsOf = k => { const l = new Set(ordersOf(k).map(o => { const s = stationById(o.id), t = s && townOfStop(s); return t ? t.id : null; })); l.delete(null); return l; };
const toPraha = k => { const p = town('Praha'), l = townsOf(k); return !!p && l.has(p.id) && l.size > 1; };
// Městský autobus: aspoň tři různé zastávky, všechny v Praze.
const inPraha = k => { const p = town('Praha'), l = new Set(ordersOf(k).filter(o => !o.dep).map(o => o.id)); return !!p && road(k) && l.size > 2 && [...l].every(i => { const s = stationById(i), t = s && townOfStop(s); return t && t.id === p.id; }); };
// Města, kam firma vozí lidi nebo poštu: vozidlo už vydělalo a spojuje aspoň dvě.
const linked = () => { const all = new Set(); for (const k of myTrucks()) if (!k.fun && k.earned > 0 && (isBus(k) || isTrain(k) || k.cargo === 'mail')) { const l = townsOf(k); if (l.size > 1) l.forEach(t => all.add(t)); } return all.size; };
const airPraha = k => { const p = town('Praha'); return plane(k) && !!p && ordersOf(k).some(o => { const s = stationById(o.id); return s && Math.hypot(s.x - p.x, s.y - p.y) <= 30; }); };
const paxTrain = k => isTrain(k) && (k.wagons || []).some(w => w.cargo === 'pax'), fleet = () => state.trucks.filter(k => !k.fun && !k.co).length;
// Úkol postavit stavbu z materiálu (sites.js).
const build = (k, q) => ({ site: k, from: SITES[k].from, can: () => storyGame() && !!siteHere(k), have: () => [siteGot(k), siteSize(k), 'kusů'],
  ask: () => q.why + ' Do města ' + SITES[k].town + ' dovez: ' + siteList(k) + '.', place: () => { const s = state.sights.find(z => z.k === k), t = town(SITES[k].town); return s && !SITES[k].dam ? { x: s.x + (s.w >> 1), y: s.y + (s.h >> 1) } : at(t); }, ...q });
const cargo = (c, a, b, kcs, q) => ({ can: () => !!pair(a, b), have: () => [total(c), kc(kcs), czk()], place: () => { const p = pair(a, b); return p && at(p.m); }, ...q });

// have() = [kolik je hotovo, kolik je potřeba, jednotka], ask() = zadání, place() = pole na mapě, pay = odměna v cenách roku 1930, from = od kterého roku, can() = jde na téhle mapě splnit.
// after = kousek historie po splnění. Každý údaj má zdroj (seznam v NAVRH-pribeh.md); kde zdroj není, je to jen řeč výpravčího bez letopočtu.
export const TASKS = [
  { id: 'uhli', icon: '⚫', name: 'První fůra', pay: 1500, have: () => [total('coal') > 0 ? 1 : 0, 1, 'fůra'], can: () => !!pair('coal', 'power'), ask: () => { const q = pair('coal', 'power'); return 'Odvez fůru uhlí do elektrárny.' + (q ? ' Důl: ' + cityName(q.m) + ', elektrárna je ' + q.d + ' polí od něj.' : ''); },
    place: () => { const q = pair('coal', 'power'); return q && at(q.m); }, after: 'Nákladní Pragu L vyráběla pražská Libeň v letech 1912 až 1936.' },
  { id: 'praha', icon: '🚌', name: 'Autobus do Prahy', pay: 2000, ask: () => 'Spoj autobusem Prahu s jiným městem a vydělej na cestujících.', have: () => [sum(k => road(k) && toPraha(k)), kc(1000), czk()], place: () => at(town('Praha')), after: 'Dřív jsme do Prahy chodili pěšky k vlaku. Teď lidem autobus zastaví skoro u vrat.' },
  { id: 'karlstejn', icon: '🏰', name: 'Na Karlštejn!', pay: 2000, can: () => !!karlstejn(), ask: () => 'Postav zastávku hned u hradu a přivez na Karlštejn turisty z města.', have: () => [(karlstejn() || {}).total || 0, 100, 'turistů'], place: () => { const c = karlstejn(); return c && { x: c.x + 1, y: c.y + 1 }; }, after: 'Karlštejn založil okolo roku 1348 Karel IV. a dal tu ukládat říšské korunovační klenoty.' },
  { id: 'sidlo', icon: '🏢', name: 'Vlastní střecha', pay: 2000, ask: () => 'Postav firmě sídlo, kde chceš. Klepni nahoře na ředitele 🙂 a dej Postavit sídlo.', have: () => [state.firm.hq ? 1 : 0, 1, 'sídlo'], place: () => at(town('Praha')), after: 'Pořádná firma má mít dveře, na které jde zaklepat. A vzadu garáž, ta se ti bude hodit.' },
  cargo('planks', 'lumber', 'sawmill', 600, { id: 'prkna', icon: '🪵', name: 'Z lesa do města', pay: 2500, ask: () => 'Voz dřevo na pilu a prkna do města.' + from(pair('lumber', 'sawmill'), 'Les', 'pila'), after: 'Republika staví. Prkna jsou potřeba na každém lešení a jedno velké lešení už na tebe čeká.' }),
  { id: 'posta', icon: '✉️', name: 'Pošta jede', pay: 2000, ask: () => 'Kup poštovní vozidlo, pusť ho mezi dvě města a vydělej na poště.', have: () => [total('mail'), kc(500), czk()], place: () => at(town('Praha')), after: 'Dopis nepočká. Kdo vozí poštu včas, tomu lidé svěří i sebe.' },
  build('hradcany', { id: 'vit', icon: '⛪', name: 'Dostavba Svatého Víta', pay: 4000, why: 'Katedrála na Hradě se dostavuje a chybí dřevo na lešení.', after: 'Katedrála sv. Víta byla dostavěná a slavnostně otevřená v září 1929, při svatováclavském miléniu.' }),
  { id: 'koleje', icon: '🚂', name: 'Vlastní koleje', pay: 5000, ask: () => 'Polož trať, postav nádraží na obou koncích a vydělej prvním vlakem.', have: () => [sum(isTrain), kc(1500), czk()], place: () => { const q = pair('coal', 'power'); return q ? at(q.m) : at(town('Praha')); }, after: 'Československé státní dráhy vznikly ve stejný den jako republika, 28. října 1918.' },
  { id: 'mesto', icon: '🚏', name: 'Velká Praha', from: 1922, pay: 3000, ask: () => 'Postav v Praze městskou linku: jeden autobus, aspoň tři zastávky.', have: () => [sum(inPraha), kc(400), czk()], place: () => at(town('Praha')), after: 'K Praze se 1. ledna 1922 připojily okolní obce a vznikla Velká Praha. Autobusy se do pražských ulic vrátily 21. června 1925 linkou A z Vršovic do Záběhlic.' },
  cargo('beer', 'hopyard', 'brewery', 600, { id: 'pivo', icon: '🍺', name: 'Chmel a pivo', pay: 3500, ask: () => 'Dovez chmel do pivovaru a pivo do města.' + from(pair('hopyard', 'brewery'), 'Chmelnice', 'pivovar'), after: 'Žatecký chmel má chráněné označení původu a jeho krajina je od roku 2023 na seznamu UNESCO.' }),
  { id: 'letadlo', icon: '✈️', name: 'První let', from: 1923, pay: 6000, ask: () => 'Postav dvě letiště, kup Aero A-10 a vydělej první peníze ve vzduchu.', have: () => [sum(plane), kc(500), czk()], place: () => at(town('Praha')), after: 'První let Československých státních aerolinií vedl 29. října 1923 z pražských Kbel do Bratislavy.' },
  build('veletrh', { id: 'veletrh', icon: '🏗️', name: 'Veletržní palác', pay: 6000, why: 'V Praze roste palác pro veletrhy a potřebuje cihly.', after: 'Palác architektů Oldřicha Tyla a Josefa Fuchse otevřeli roku 1928 k desátému výročí republiky. Dnes je v něm Národní galerie.' }),
  cargo('steel', 'iron', 'smelter', 1000, { id: 'ocel', icon: '🔩', name: 'Železo a ocel', pay: 4500, ask: () => 'Voz rudu a uhlí do hutě a ocel do továrny.' + from(pair('iron', 'smelter'), 'Důl', 'huť'), after: 'Ve Vítkovicích zapálili první vysokou pec roku 1836. Jako první v monarchii v ní vyráběli železo pomocí koksu.' }),
  { id: 'vyroci', icon: '🎆', name: 'Deset let republiky', from: 1928, pay: 5000, ask: () => 'K výročí spoj linkami pro lidi nebo poštu aspoň pět měst.', have: () => [linked(), 5, 'měst'], place: () => at(town('Praha')), after: 'Republika vznikla 28. října 1918. V den desátého výročí jsem si vzal sváteční čepici a vypravil vlak o minutu dřív.' },
  build('novaradnice', { id: 'radnice', icon: '🏛️', name: 'Nová radnice v Ostravě', pay: 7000, why: 'Ostrava roste a staví si novou radnici s vysokou věží.', after: 'Novou radnici v Ostravě otevřeli 28. října 1930. Její věž měří skoro 86 metrů.' }),
  { id: 'hrady', icon: '🏰', name: 'Výletní sezona', pay: 4500, can: () => castles().length > 2, ask: () => 'Přivez aspoň po 50 turistech na tři různé hrady. Nejvíc se jezdí od dubna do října.', have: () => [castles().filter(c => (c.total || 0) >= 50).length, 3, 'hrady'], place: () => { const c = near(castles().filter(q => (q.total || 0) < 50), home()); return c && { x: c.m.x + 1, y: c.m.y + 1 }; }, after: 'Na hradě se nejlíp pozná, kdo umí jízdní řád: ráno všichni nahoru, večer všichni dolů.' },
  cargo('wine', 'vineyard', 'town', 500, { id: 'vino', icon: '🍷', name: 'Víno z vinic', pay: 3500, ask: () => 'Odvez víno z vinice do města.' + from(pair('vineyard', 'town'), 'Vinice', 'město je'), after: 'Bedny s vínem se nakládají pomalu a vykládají rychle. To jsem za čtyřicet let nikdy nepochopil.' }),
  { id: 'krize', icon: '💰', name: 'Těžké časy', from: 1931, pay: 3000, ask: () => 'Přišla hospodářská krize. Splať celou půjčku a drž v pokladně rezervu.', have: () => [state.loan ? 0 : Math.max(0, state.money), kc(20000), czk()], place: () => null, after: 'Ke krizi třicátých let patřila obrovská nezaměstnanost a krachy firem, které neměly dost peněz. Ty máš.' },
  { id: 'svetlo', icon: '💡', name: 'Světlo do oken', pay: 3500, ask: () => 'Natáhni vedení z elektrárny do města a prodej mu proud.', have: () => [total('power'), kc(200), czk()], place: () => { const q = near(inds('power'), home()); return q && at(q.m); }, after: 'Zákon o elektrizaci platil od roku 1919. Trvalo ale roky, než se rozsvítilo i na vesnicích.' },
  build('vranov', { id: 'vranov', icon: '🌊', name: 'Přehrada Vranov', pay: 8000, why: 'Na Dyji se staví přehrada s elektrárnou. Voda přijde, až bude hotovo.', after: 'Vranovská přehrada vznikla v letech 1929 až 1933 a bylo to tehdy největší přehradní dílo v Československu. Koukni, jak se údolí napouští!' }),
  { id: 'rychlik', icon: '🚄', name: 'Rychlíkem', from: 1933, pay: 6000, ask: () => 'Vydělej vlakem s osobními vagóny, který vozí lidi mezi městy.', have: () => [sum(paxTrain), kc(6000), czk()], place: () => at(town('Praha')), after: 'Od července 1936 jezdila mezi Prahou a Bratislavou Slovenská strela, motorový vlak z kopřivnické Tatry.' },
  build('bata21', { id: 'bata', icon: '🏢', name: 'Baťův mrakodrap', pay: 9000, why: 'Baťa chce ve Zlíně kancelář až do nebe.', after: 'Budova číslo 21 od architekta Vladimíra Karfíka měří 77,5 metru. Ve své době byla nejvyšší v Československu.' }),
  { id: 'ruzyne', icon: '🛫', name: 'Nové letiště', from: 1937, pay: 6000, ask: () => 'Vydělávej letadly, která létají z Prahy.', have: () => [sum(airPraha), kc(6000), czk()], place: () => at(town('Praha')), after: 'Letiště v Ruzyni otevřeli v dubnu 1937 po čtyřech letech stavby.' },
  { id: 'dvacet', icon: '🎖️', name: 'Dvacet let na cestě', from: 1938, pay: 8000, ask: () => 'Ukaž, co firma dokázala: měj 20 vozidel najednou.', have: () => [fleet(), 20, 'vozidel'], place: () => null, after: 'Dvacet let republiky, dvacet let tvojí firmy. Na tenhle jízdní řád budeme oba vzpomínat.' },
];
const TASKS2 = warTasks({ pair, near, home, from, total, kc, townsOf, czk, any: k => state.inds[k].length > 0, tileAt: (a, b) => tileAt(a, b), paxTrain, shut: () => shutInfo(), repairShut: () => repairShut(), shutCost: () => shutCost(), people: k => road(k) || paxTrain(k) }), tasks = () => (chapter() === 2 ? TASKS2 : TASKS);
export const allTasks = () => [...TASKS, ...TASKS2];
export const isDone = t => story().done.includes(t.id), isSkipped = t => (story().skip || []).includes(t.id), isMissed = t => (story().miss || []).includes(t.id);
const open = t => !isDone(t) && !isSkipped(t) && !isMissed(t), fits = t => !t.can || t.can(), due = t => !t.from || currentYear() >= t.from;
export const inGame = () => tasks().filter(t => !open(t) || fits(t));   // úkoly, které na téhle mapě jsou
const plain = () => { const l = []; for (const t of tasks()) { if (l.length >= ACTIVE) break; if (!t.site && open(t) && due(t) && fits(t)) l.push(t); } return l; };
export const activeTasks = () => [...tasks().filter(t => t.site && open(t) && fits(t) && siteRec(t.site)), ...plain()];   // rozestavěné stavby a k nim nejvýš tři běžné úkoly
const dueDay = t => (story().due || {})[t.id];   // termín opravy (until): zapíše se, když se úkol ukáže
export const daysLeft = t => t.site && siteRec(t.site) ? siteLeft(t.site) : t.until && dueDay(t) !== undefined ? Math.max(0, dueDay(t) - state.day) : null;
export const nextLater = () => tasks().filter(t => open(t) && !due(t) && fits(t)).sort((a, b) => a.from - b.from)[0] || null;
const best = t => (story().best || {})[t.id] || 0;   // prodané vozidlo nebo zrušená linka postup nesníží
// Stav úkolu; u fresh jen to, co přibylo od zadání. Prodané vozidlo počátek sníží, ať se nezačíná v mínusu.
function now(t) { const h = t.have(); if (!t.fresh) return h; const b = story().base || {}; return [b[t.id] === undefined ? 0 : Math.max(0, h[0] - b[t.id]), h[1], h[2]]; }
export const progress = t => { const [n, need, unit] = now(t), m = t.id === 'krize' ? n : Math.max(n, best(t)); return { n: Math.min(need, Math.floor(m)), need, unit, part: Math.max(0, Math.min(1, m / need)) }; };
export const reward = t => Math.round(priceOf(t.pay) / 50) * 50;
export const firstLook = () => !story().seen, looked = () => { story().seen = true; };
const key = k => chapter() === 2 ? k + '2' : k;   // konec každé kapitoly zvlášť: end, told a end2, told2
export const chapterEnd = () => !!story()[key('end')], endTold = () => !!story()[key('told')], tellEnd = () => { story()[key('told')] = true; };
export const gift = () => GIFTS[chapter()], hasGift = () => !!(state.firm.garage && state.firm.garage.own.includes(gift()));
export const events = [];   // co se právě stalo, pro oznámení na obrazovce: { t: úkol, a k tomu pay = odměna, start = začala stavba, soon = blíží se termín, miss = termín propadl }; do uložené hry nepatří
function openSites() { if (storyGame()) for (const t of tasks()) if (t.site && open(t) && due(t) && fits(t) && !siteRec(t.site)) { openSite(t.site); events.push({ t, start: true }); } }
export function skipTask(t) { const s = story(); if (!open(t)) return; (s.skip = s.skip || []).push(t.id); if (t.site) skipSite(t.site); openSites(); finish(); }
function finish() {
  const s = story(), e = key('end'), last = chapter() === 2 ? dayAt(1949, 11, 1) : END; if (!s.on || s[e] !== undefined || state.day < last || inGame().some(open)) return; s[e] = state.day; firmNews('Firma dokončila kapitolu ' + CHAPTERS[chapter()] + '.');
  if (tasks().filter(t => isSkipped(t) || isMissed(t)).length <= MAX_SKIP) { const g = state.firm.garage || (state.firm.garage = { own: [] }); if (!g.own.includes(gift())) g.own.push(gift()); }
}
// Jednou za herní den: co je nově splněné.
export function storyDaily() {
  if (!storyOn()) return; const s = story(); openSites(); if (!s.best) s.best = {}; raidsDaily(); events.push(...warNews(), ...shutDaily());
  for (const t of activeTasks()) {
    if (t.until && dueDay(t) === undefined) (s.due || (s.due = {}))[t.id] = Math.max(dayAt(...t.until), state.day + 540);   // kdo začne pozdě, má aspoň rok a půl
    if (t.fresh) { const v = t.have()[0], b = s.base || (s.base = {}); b[t.id] = Math.min(b[t.id] ?? v, v); }
    const [n, need] = now(t); if (t.id !== 'krize' && n > best(t)) s.best[t.id] = n; if ((t.id === 'krize' ? n : Math.max(n, best(t))) < need) continue;
    const pay = reward(t); s.done.push(t.id); state.money += pay; book('story', pay); events.push({ t, pay }); if (t.site) firmNews(t.name + ': materiál na stavbu dovezla naše firma.'); state.hudDirty = true;
  }
  if (storyGame()) for (const k of lateSites()) { const t = TASKS.find(q => q.site === k); if (open(t)) { (s.miss = s.miss || []).push(t.id); events.push({ t, miss: true }); } }
  for (const t of activeTasks()) if (t.until) { const d = dueDay(t) - state.day; if (d <= 0) { (s.miss = s.miss || []).push(t.id); events.push({ t, miss: true }); } else if (d === 180) events.push({ t, soon: true }); }
  if (storyGame()) for (const t of activeTasks()) if (t.site && siteLeft(t.site) === 180) events.push({ t, soon: true });
  openSites(); finish();
}
