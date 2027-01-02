// Příběh: úkoly starého výpravčího na skutečné mapě. Kapitola 1 První republika (1918–1938) je tady, kapitola 2 Válka a obnova (od 1938) ve story2.js a valka.js, kapitola 3 Velké stavby (od 1949) v budovani.js, kapitola 4 Sídliště a dálnice (od 1969) v sidliste.js, kapitoly 5 a 6 (od 1989 a 2004) v svoboda.js. Jen data a čtení stavu, nezná obrazovku (okno: lab/world3d/story3.js). Návrh celého příběhu: NAVRH-pribeh.md.
// state.firm.story = { on: true, když je hra založená jako Příběh; done: [id], skip: [id], miss: [id propadlých staveb], best: { id: nejlepší dosažený stav }, sites: stavby (sites.js), seen: okno už bylo otevřené, end: den dokončení kapitoly, told: závěr už byl ukázaný, ch: 2 nebo 3 = kapitola (chybí = 1), base: { id: stav při zadání úkolu s fresh }, end2, told2: totéž pro kapitolu 2, at: { id: den zadání }, sent: co kam firma dovezla (tally.js), due: { id: den termínu opravy }, got, said, food, hub, mats, shut, raids: viz valka.js a story2.js }.
// Čas běží normálně. Běžné úkoly nepropadají: vidět jsou první tři nesplněné, další přijde hned po splnění a na rok (from) čeká jen to, co k němu patří. Splněné zůstane splněné, i když linka zanikne.
// Velké stavby běží vedle nich ve svých skutečných letech a mají termín: kdo ho nestihne, nemá odměnu, ale stavba stojí (story.miss).
import { industryName } from './names2.js';
import { czk } from './currency.js';
import { state } from './state.js';
import { CARGO, INDUSTRY_TYPES, START_MONEY, priceOf } from './config.js';
import { isBus, isTrain, currentYear, ordersOf, stationById, townOfStop, locoOf } from './trucks.js';
import { CASTLES, castles } from './sights.js';
import { guests } from './castles.js';
import { sent } from './tally.js';
import { book } from './finance.js';
import { firmNews } from './hq.js';
import { SITES, lateSites, openSite, siteGot, siteHas, siteHere, siteLeft, siteList, siteRec, siteSize, skipSite, storyGame } from './sites.js';
import { myTrucks } from './owner.js';
import { warTasks } from './story2.js';
import { buildNews, buildTasks, openDams, buildUp } from './budovani.js';
import { roadNews, roadTasks } from './sidliste.js';
import { freeNews, freeTasks, todayTasks } from './svoboda.js';
import { dayAt, warNews } from './valka.js';
import { raidsDaily } from './raids.js';
import { repairShut, shutCost, shutDaily, shutInfo } from './zavrel.js';
import { tileAt } from './cesko.js';

export const GUIDE = 'Starý výpravčí', CHAPTERS = { 1: 'První republika', 2: 'Válka a obnova', 3: 'Velké stavby', 4: 'Sídliště a dálnice', 5: 'Svobodná doba', 6: 'Dnešek a zítřek' }, STARTS = { 1: 1918, 2: 1938, 3: 1949, 4: 1969, 5: 1989, 6: 2004 }, ACTIVE = 3, GIFT = 'wikov_kapka', GIFTS = { 1: GIFT, 2: 'skoda_tudor', 3: 'kabriolet_59', 4: 'tatra_613', 5: 'skoda_octavia', 6: 'bohemia_elektro' }, MAX_SKIP = 5;   // za kapitolu s nejvýš pěti nesplněnými úkoly je sběratelské auto
const END = 20 * 360 + 9 * 30 + 27;   // kapitola se uzavírá nejdřív 28. října 1938, na dvacáté výročí republiky
const story = () => state.firm.story || (state.firm.story = { done: [] });
export const storyOn = () => !!state.real && !!(state.firm && state.firm.story);
// Nová hra: příběh začíná dnem vzniku republiky, 28. října 1918.
// Kapitola 2 od začátku: 28. října 1938 (state.startYear nastaví volající ještě před vznikem mapy), velké stavby první kapitoly stojí a firma má trojnásobek peněz, protože jezdí proti silnějšímu času.
export const PURSE = 0.7;   // příběh začíná s menší pokladnou než volná hra, nejmíň ale se START_MONEY: v první hodině se má vybírat, co postavit dřív
export const startStory = (ch = 1) => { state.day = [297, 297, 300, 0, 316, 120][ch - 1]; state.money = Math.max(START_MONEY, Math.round(state.money * PURSE / 1000) * 1000); state.firm.story = { on: true, done: [], skip: [], miss: [], best: {}, sites: {} }; if (!(ch > 1)) return; state.firm.story.ch = ch; state.money *= [1, 3, 5, 8, 10, 12][ch - 1]; for (const k of Object.keys(SITES)) state.firm.story.sites[k] = { a: 0, b: 0, done: true }; };
export const chapter = () => story().ch || 1;
// Další kapitola navazuje na dokončenou předchozí, dokud na ni není pozdě (druhá do konce války, třetí do roku 1958, čtvrtá do roku 1975, pátá do 1995, šestá do 2012). Později ji jde hrát jen z menu.
const GO_ON = { 1: 1945, 2: 1958, 3: 1975, 4: 1995, 5: 2012 };
export const canGoOn = () => storyGame() && chapterEnd() && currentYear() < (GO_ON[chapter()] || 0);
export function goOn() { if (!canGoOn()) return; const s = story(); s.ch = chapter() + 1; s.seen = false; }
const near = (l, p) => l.reduce((b, m) => { const d = Math.abs(m.x - p.x) + Math.abs(m.y - p.y); return !b || d < b.d ? { m, d } : b; }, null);
const town = name => state.towns.find(t => t.name === name) || null, home = () => state.firm.hq || town('Praha') || { x: 0, y: 0 }, karlstejn = () => castles().find(c => c.k === 'karlstejn') || null, inds = k => state.inds[k] || [];
const at = m => m && { x: m.x, y: m.y };
// Dvojice podniků pro převoz: hlavně blízko u sebe (delší silnice je drahá), teprve pak blízko domova firmy. { m, e, d: polí mezi nimi }
function pair(a, b) { const p = home(); let r = null; for (const m of inds(a)) { const e = near(b === 'town' ? state.towns.filter(t => !t.castle) : inds(b), m); if (!e) continue; const w = e.d * 4 + Math.hypot(m.x - p.x, m.y - p.y); if (!r || w < r.w) r = { m, e: e.m, d: e.d, w }; } return r; }
// Odkud kam: konce spojení { x, y, name } a řádky úkolu { icon, what, a, b, d: polí mezi nimi, n: hotovo, need (0 = jen co je k tomu potřeba), any: počítá se kterékoli město }. Jediné místo, kde úkoly pojmenovávají podniky.
export const indName = (key, m) => industryName(m) || INDUSTRY_TYPES[key].name;   // stejné jméno jako na mapě (names2.js)
const endI = (key, m) => ({ x: m.x + 1, y: m.y + 1, name: indName(key, m) }), endT = t => ({ x: t.x, y: t.y, name: t.name }), endC = c => ({ x: c.x + (c.w >> 1), y: c.y + (c.h >> 1), name: CASTLES[c.k].name });
const ICONS = { wood: '🪵', planks: '🪚', coal: '⚫', bricks: '🧱', stone: '🪨', sand: '🏖️', grain: '🌾', food: '🍞', ore: '🟤', steel: '🔩', goods: '📦', hops: '🌿', beer: '🍺', wine: '🍷' }, up = q => q[0].toUpperCase() + q.slice(1);
const row = (what, icon, a, b, o) => a && b ? [{ what, icon, a, b, d: Math.abs(a.x - b.x) + Math.abs(a.y - b.y), n: 0, need: 0, ...o }] : [];
const big = (min = 200) => state.towns.filter(t => !t.castle && t.pop >= min), nextTo = (p, min) => { const c = p && near(big(min).filter(t => t.name !== p.name), p); return c && c.m; };
const flyTo = () => { const p = town('Praha'), c = p && near(big(700).filter(t => Math.abs(t.x - p.x) + Math.abs(t.y - p.y) > 90), p); return c && c.m; };   // větší město, kam se už vyplatí letět
const lines = (what, icon, a, b) => a && b ? row(what, icon, endT(a), endT(b)) : [];
// Řádek pro zboží: z podniku src (záznam m) k cíli b; n = kolik se už dovezlo.
const haul = (c, key, m, b, n, need, o) => m ? row(up(CARGO[c].name), ICONS[c], endI(key, m), b, { cargo: c, n: Math.min(n, need), need, ...o }) : [];
// Řetězec: chain([zboží, odkud, kam, kusů], …). Podniky na sebe navazují: další zboží jede z podniku, kam se vezlo to předchozí, a do nejbližšího odběratele.
function chain(...l) {
  const first = pair(l[0][1], l[0][2]), at = {}, out = []; if (!first) return out; at[l[0][1]] = first.m; at[l[0][2]] = first.e;
  for (const [c, a, b, need] of l) { if (!at[a]) { const q = at[b] && near(inds(a), at[b]); if (q) at[a] = q.m; } const m = at[a]; if (!m) continue; if (b !== 'town' && !at[b]) { const q = near(inds(b), m); if (q) at[b] = q.m; } const t = b === 'town' ? near(big(1), m) : null; out.push(...haul(c, a, m, b === 'town' ? t && endT(t.m) : at[b] && endI(b, at[b]), sent(c, b), need, b === 'town' ? { any: true } : {})); }
  return out;
}
const count = l => { const q = l.filter(r => r.need); return [q.reduce((s, r) => s + r.n, 0), q.reduce((s, r) => s + r.need, 0), 'kusů']; };
const total = c => ((state.fin || {}).total || {})[c] || 0, sum = f => state.trucks.filter(k => !k.fun && !k.co && f(k)).reduce((s, k) => s + (k.earned || 0), 0), kc = n => Math.max(50, Math.round(priceOf(n) / 50) * 50);
const road = k => isBus(k) && !k.air && !k.heli && !k.ship, plane = k => !!k.air && !k.heli;
const townsOf = k => { const l = new Set(ordersOf(k).map(o => { const s = stationById(o.id), t = s && townOfStop(s); return t ? t.id : null; })); l.delete(null); return l; };
const toPraha = k => { const p = town('Praha'), l = townsOf(k); return !!p && l.has(p.id) && l.size > 1; };
// Městský autobus: aspoň tři různé zastávky, všechny v Praze.
const inPraha = k => { const p = town('Praha'), l = new Set(ordersOf(k).filter(o => !o.dep).map(o => o.id)); return !!p && road(k) && l.size > 2 && [...l].every(i => { const s = stationById(i), t = s && townOfStop(s); return t && t.id === p.id; }); };
// Města, kam firma vozí lidi nebo poštu: vozidlo už vydělalo a spojuje aspoň dvě.
const linked = () => { const all = new Set(); for (const k of myTrucks()) if (!k.fun && k.earned > 0 && (isBus(k) || isTrain(k) || k.cargo === 'mail')) { const l = townsOf(k); if (l.size > 1) l.forEach(t => all.add(t)); } return all.size; };
const linkedBus = () => { const all = new Set(); for (const k of myTrucks()) if (!k.fun && road(k) && k.earned > 0) { const l = townsOf(k); if (l.size > 1) l.forEach(t => all.add(t)); } return all.size; };   // města s autobusem, který už vydělal
const trains = kind => state.trucks.filter(k => isTrain(k) && !k.co && !k.fun && locoOf(k).kind === kind && k.earned > 0).length;
const airPraha = k => { const p = town('Praha'); return plane(k) && !!p && ordersOf(k).some(o => { const s = stationById(o.id); return s && Math.hypot(s.x - p.x, s.y - p.y) <= 30; }); };
const paxTrain = k => isTrain(k) && (k.wagons || []).some(w => w.cargo === 'pax'), fleet = () => state.trucks.filter(k => !k.fun && !k.co).length;
// Úkol postavit stavbu z materiálu (sites.js).
const build = (k, q) => ({ site: k, from: SITES[k].from, can: () => storyGame() && !!siteHere(k), have: () => [siteGot(k), siteSize(k), 'kusů'],
  ask: () => q.why + ' Do města ' + SITES[k].town + ' dovez: ' + siteList(k) + '.', way: () => { const s = state.sights.find(z => z.k === k), t = town(SITES[k].town), b = t && { ...(s && !SITES[k].dam ? { x: s.x + (s.w >> 1), y: s.y + (s.h >> 1) } : at(t)), name: t.name }; return b ? Object.entries(SITES[k].need).flatMap(([c, n]) => bring(c, b, siteHas(k, c), n)) : []; }, ...q });
// Zboží c do daného místa b z podniku, který je mu nejblíž.
const bring = (c, b, n, need) => { const key = [].concat(CARGO[c].from)[0], q = near(inds(key), b); return q ? haul(c, key, q.m, b, n, need) : []; };
const goods = (steps, q) => ({ can: () => !!pair(steps[0][1], steps[0][2]), way: () => chain(...steps), have: () => count(chain(...steps)), ...q });

// have() = [kolik je hotovo, kolik je potřeba, jednotka], ask() = krátké zadání, way() = řádky odkud kam (viz row), pay = odměna v cenách roku 1930, from = od kterého roku, can() = jde na téhle mapě splnit.
// after = kousek historie po splnění. Každý údaj má zdroj (seznam v NAVRH-pribeh.md); kde zdroj není, je to jen řeč výpravčího bez letopočtu.
export const TASKS = [
  goods([['coal', 'coal', 'power', 1]], { id: 'uhli', icon: '⚫', name: 'První fůra', pay: 1000, ask: () => 'Odvez uhlí z dolu do elektrárny.', after: 'Nákladní Pragu L vyráběla pražská Libeň v letech 1912 až 1936.' }),
  { id: 'praha', icon: '🚌', name: 'Autobus do Prahy', pay: 1200, ask: () => 'Spoj autobusem Prahu s kterýmkoli městem a vydělej jízdným.', have: () => [sum(k => road(k) && toPraha(k)), kc(1000), czk()], way: () => lines('Autobus', '🚌', nextTo(town('Praha'), 250), town('Praha')), any: true, after: 'Dřív jsme do Prahy chodili pěšky k vlaku. Teď lidem autobus zastaví skoro u vrat.' },
  { id: 'karlstejn', icon: '🏰', name: 'Na Karlštejn!', pay: 1200, can: () => !!karlstejn(), ask: () => 'Přivez lidi z kteréhokoli města na Karlštejn.', tip: 'Počítá se zastávka do 10 polí od hradu. Turisté ale ve městech čekají, jen když zastávka stojí hned u hradu.', have: () => [karlstejn() ? guests(karlstejn()) : 0, 100, 'lidí'], way: () => { const c = karlstejn(), t = c && near(big(400), c); return t ? row('Turisté', '🧳', endT(t.m), endC(c)) : []; }, any: true, after: 'Karlštejn založil okolo roku 1348 Karel IV. a dal tu ukládat říšské korunovační klenoty.' },
  { id: 'sidlo', icon: '🏢', name: 'Vlastní střecha', pay: 1000, ask: () => 'Postav sídlo firmy.', have: () => [state.firm.hq ? 1 : 0, 1, 'sídlo'], after: 'Pořádná firma má mít dveře, na které jde zaklepat. A vzadu garáž, ta se ti bude hodit.' },
  goods([['wood', 'lumber', 'sawmill', 40], ['planks', 'sawmill', 'town', 40]], { id: 'prkna', icon: '🪵', name: 'Z lesa do města', pay: 1500, ask: () => 'Voz dřevo na pilu a prkna do kteréhokoli města.', after: 'Republika staví. Prkna jsou potřeba na každém lešení a jedno velké lešení už na tebe čeká.' }),
  { id: 'posta', icon: '✉️', name: 'Pošta jede', pay: 1200, ask: () => 'Poštovní auto nebo vagón mezi dvěma městy, která si vybereš.', have: () => [total('mail'), kc(500), czk()], way: () => { const c = near(big(400), home()), a = c && c.m; return lines('Pošta', '✉️', a, nextTo(a, 250)); }, any: true, after: 'Dopis nepočká. Kdo vozí poštu včas, tomu lidé svěří i sebe.' },
  build('hradcany', { id: 'vit', icon: '⛪', name: 'Dostavba Svatého Víta', pay: 2500, why: 'Katedrála na Hradě se dostavuje a chybí dřevo na lešení.', after: 'Katedrála sv. Víta byla dostavěná a slavnostně otevřená v září 1929, při svatováclavském miléniu.' }),
  { id: 'koleje', icon: '🚂', name: 'Vlastní koleje', pay: 3000, ask: () => 'Vydělej vlakem. Je jedno, kudy jede a co veze.', have: () => [sum(isTrain), kc(1500), czk()], way: () => { const q = pair('coal', 'power'); return q ? row('Třeba uhlí', '🚂', endI('coal', q.m), endI('power', q.e)) : []; }, any: true, after: 'Československé státní dráhy vznikly ve stejný den jako republika, 28. října 1918.' },
  { id: 'mesto', icon: '🚏', name: 'Velká Praha', from: 1922, pay: 2000, ask: () => 'Autobus, který má aspoň tři zastávky a všechny v Praze.', have: () => [sum(inPraha), kc(400), czk()], place: () => endT(town('Praha')), after: 'K Praze se 1. ledna 1922 připojily okolní obce a vznikla Velká Praha. Autobusy se do pražských ulic vrátily 21. června 1925 linkou A z Vršovic do Záběhlic.' },
  goods([['hops', 'hopyard', 'brewery', 30], ['grain', 'farm', 'brewery', 30], ['beer', 'brewery', 'town', 30]], { id: 'pivo', icon: '🍺', name: 'Chmel a pivo', pay: 2500, ask: () => 'Chmel a obilí do pivovaru, pivo do kteréhokoli města.', after: 'Žatecký chmel má chráněné označení původu a jeho krajina je od roku 2023 na seznamu UNESCO.' }),
  { id: 'letadlo', icon: '✈️', name: 'První let', from: 1923, pay: 4000, ask: () => 'Dvě letiště u kterýchkoli měst a letadlo mezi nimi.', have: () => [sum(plane), kc(500), czk()], way: () => lines('Letadlo', '✈️', town('Praha'), flyTo()), any: true, after: 'První let Československých státních aerolinií vedl 29. října 1923 z pražských Kbel do Bratislavy.' },
  build('veletrh', { id: 'veletrh', icon: '🏗️', name: 'Veletržní palác', pay: 4000, why: 'V Praze roste palác pro veletrhy a potřebuje cihly.', after: 'Palác architektů Oldřicha Tyla a Josefa Fuchse otevřeli roku 1928 k desátému výročí republiky. Dnes je v něm Národní galerie.' }),
  goods([['ore', 'iron', 'smelter', 30], ['coal', 'coal', 'smelter', 30], ['steel', 'smelter', 'factory', 30]], { id: 'ocel', icon: '🔩', name: 'Železo a ocel', pay: 3000, ask: () => 'Ruda a uhlí do hutě, ocel do továrny.', after: 'Ve Vítkovicích zapálili první vysokou pec roku 1836. Jako první v monarchii v ní vyráběli železo pomocí koksu.' }),
  { id: 'vyroci', icon: '🎆', name: 'Deset let republiky', from: 1928, pay: 3500, ask: () => 'Autobusy, vlaky a pošta mají jezdit aspoň do pěti měst.', have: () => [linked(), 5, 'měst'], place: () => endT(town('Praha')), after: 'Republika vznikla 28. října 1918. V den desátého výročí jsem si vzal sváteční čepici a vypravil vlak o minutu dřív.' },
  build('novaradnice', { id: 'radnice', icon: '🏛️', name: 'Nová radnice v Ostravě', pay: 4500, why: 'Ostrava roste a staví si novou radnici s vysokou věží.', after: 'Novou radnici v Ostravě otevřeli 28. října 1930. Její věž měří skoro 86 metrů.' }),
  { id: 'hrady', icon: '🏰', name: 'Výletní sezona', pay: 3000, can: () => castles().length > 2, ask: () => 'Na tři různé hrady přivez po 50 lidech.', tip: 'Počítá se zastávka do 10 polí od hradu. Nejvíc turistů jezdí od dubna do října.', have: () => [castles().filter(c => guests(c) >= 50).length, 3, 'hrady'], way: () => { const c = near(castles().filter(q => guests(q) < 50), home()), t = c && near(big(400), c.m); return t ? row('Turisté', '🧳', endT(t.m), endC(c.m)) : []; }, any: true, after: 'Na hradě se nejlíp pozná, kdo umí jízdní řád: ráno všichni nahoru, večer všichni dolů.' },
  goods([['wine', 'vineyard', 'town', 40]], { id: 'vino', icon: '🍷', name: 'Víno z vinic', pay: 2500, ask: () => 'Víno z vinohradu do kteréhokoli města.', after: 'Bedny s vínem se nakládají pomalu a vykládají rychle. To jsem za čtyřicet let nikdy nepochopil.' }),
  { id: 'krize', icon: '💰', name: 'Těžké časy', from: 1931, pay: 2000, ask: () => 'Splať celou půjčku a měj v pokladně rezervu.', have: () => [state.loan ? 0 : Math.max(0, state.money), kc(20000), czk()], after: 'Ke krizi třicátých let patřila obrovská nezaměstnanost a krachy firem, které neměly dost peněz. Ty máš.' },
  { id: 'svetlo', icon: '💡', name: 'Světlo do oken', pay: 2500, ask: () => 'Vedení z elektrárny do kteréhokoli města.', tip: 'Elektrárna svítí, jen když má uhlí.', have: () => [total('power'), kc(200), czk()], way: () => { const q = near(inds('power'), home()), t = q && near(big(200), q.m); return t ? row('Proud', '💡', endI('power', q.m), endT(t.m)) : []; }, any: true, after: 'Zákon o elektrizaci platil od roku 1919. Trvalo ale roky, než se rozsvítilo i na vesnicích.' },
  build('vranov', { id: 'vranov', icon: '🌊', name: 'Přehrada Vranov', pay: 5000, why: 'Na Dyji se staví přehrada s elektrárnou. Voda přijde, až bude hotovo.', after: 'Vranovská přehrada vznikla v letech 1929 až 1933 a bylo to tehdy největší přehradní dílo v Československu. Koukni, jak se údolí napouští!' }),
  { id: 'rychlik', icon: '🚄', name: 'Rychlíkem', from: 1933, pay: 4000, ask: () => 'Vydělej vlakem s osobními vagóny mezi kterýmikoli městy.', have: () => [sum(paxTrain), kc(6000), czk()], way: () => lines('Osobní vlak', '🚄', town('Praha'), nextTo(town('Praha'), 700)), any: true, after: 'Od července 1936 jezdila mezi Prahou a Bratislavou Slovenská strela, motorový vlak z kopřivnické Tatry.' },
  build('bata21', { id: 'bata', icon: '🏢', name: 'Baťův mrakodrap', pay: 6000, why: 'Baťa chce ve Zlíně kancelář až do nebe.', after: 'Budova číslo 21 od architekta Vladimíra Karfíka měří 77,5 metru. Ve své době byla nejvyšší v Československu.' }),
  { id: 'ruzyne', icon: '🛫', name: 'Nové letiště', from: 1937, pay: 4000, ask: () => 'Letadla z letiště do 30 polí od Prahy, kamkoli.', have: () => [sum(airPraha), kc(6000), czk()], way: () => lines('Letadlo', '🛫', town('Praha'), flyTo()), any: true, after: 'Letiště v Ruzyni otevřeli v dubnu 1937 po čtyřech letech stavby.' },
  { id: 'dvacet', icon: '🎖️', name: 'Dvacet let na cestě', from: 1938, pay: 5000, ask: () => 'Měj 20 vozidel najednou.', have: () => [fleet(), 20, 'vozidel'], after: 'Dvacet let republiky, dvacet let tvojí firmy. Na tenhle jízdní řád budeme oba vzpomínat.' },
];
const HELP = { pair, near, home, chain, haul, row, bring, lines, endT, endI, nextTo, sent, total, kc, townsOf, czk, linkedBus, trains, any: k => state.inds[k].length > 0, tileAt: (a, b) => tileAt(a, b), paxTrain, shut: () => shutInfo(), repairShut: () => repairShut(), shutCost: () => shutCost(), people: k => road(k) || paxTrain(k), sum, road, inPraha, fleet }, TASKS2 = warTasks(HELP), TASKS3 = buildTasks(HELP), TASKS4 = roadTasks(HELP), TASKS5 = freeTasks(HELP), TASKS6 = todayTasks(HELP), tasks = () => [TASKS, TASKS2, TASKS3, TASKS4, TASKS5, TASKS6][chapter() - 1];
export const allTasks = () => [...TASKS, ...TASKS2, ...TASKS3, ...TASKS4, ...TASKS5, ...TASKS6];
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
const key = k => chapter() > 1 ? k + chapter() : k;   // konec každé kapitoly zvlášť: end, told, end2, told2…
export const chapterEnd = () => !!story()[key('end')], endTold = () => !!story()[key('told')], tellEnd = () => { story()[key('told')] = true; };
export const gift = () => GIFTS[chapter()], hasGift = () => !!(state.firm.garage && state.firm.garage.own.includes(gift()));
export const events = [];   // co se právě stalo, pro oznámení na obrazovce: { t: úkol, a k tomu pay = odměna, start = začala stavba, soon = blíží se termín, miss = termín propadl }; do uložené hry nepatří
function openSites() { if (storyGame()) for (const t of tasks()) if (t.site && open(t) && due(t) && fits(t) && !siteRec(t.site)) { openSite(t.site); events.push({ t, start: true }); } }
export function skipTask(t) { const s = story(); if (!open(t)) return; (s.skip = s.skip || []).push(t.id); if (t.site) skipSite(t.site); openSites(); finish(); }
function finish() {
  const s = story(), e = key('end'), last = [END, dayAt(1949, 11, 1), dayAt(1968, 12, 30), dayAt(1988, 12, 30), dayAt(2003, 12, 30), dayAt(2026, 12, 30)][chapter() - 1];
  if (!s.on || s[e] !== undefined || state.day < last || inGame().some(open)) return; s[e] = state.day; firmNews('Firma dokončila kapitolu ' + CHAPTERS[chapter()] + '.');
  if (tasks().filter(t => isSkipped(t) || isMissed(t)).length <= MAX_SKIP) { const g = state.firm.garage || (state.firm.garage = { own: [] }); if (!g.own.includes(gift())) g.own.push(gift()); }
}
// Starší hra počítala tyhle úkoly v korunách. Kusy se odhadnou z toho, co firma za zboží dostala, ať hráč nezačíná od nuly.
function catchUp(s) { s.sent = {}; for (const [c, b] of [['wood', 'sawmill'], ['planks', 'town'], ['coal', 'power'], ['hops', 'brewery'], ['beer', 'town'], ['ore', 'smelter'], ['steel', 'factory'], ['wine', 'town']]) { const n = Math.floor(total(c) / kc(15)); if (n > 0) s.sent[c + '>' + b] = n; } for (const id of ['prkna', 'pivo', 'ocel', 'vino', 'topeni', 'zima45', 'uhli']) { delete s.best[id]; if (s.base) delete s.base[id]; } }
// Kdy úkol přišel a do kdy platí (null = bez termínu).
export const givenDay = t => t.site && siteRec(t.site) ? siteRec(t.site).a : (story().at || {})[t.id] ?? null;
export const endDay = t => t.site && siteRec(t.site) ? siteRec(t.site).b : t.until ? dueDay(t) ?? null : null;
export const dateText = d => { const n = Math.floor(d), y = Math.floor(n / 360), r = n - y * 360; return r % 30 + 1 + '. ' + (Math.floor(r / 30) + 1) + '. ' + (state.startYear + y); };
// Řádky odkud kam a místo na mapě: nejdřív to, co ještě není hotové.
export const wayOf = t => (t.way ? t.way() : []);
export const placeOf = t => { const l = wayOf(t), q = l.find(r => r.need && r.n < r.need) || l[0]; return q ? q.a : t.place ? t.place() : null; };
// Jednou za herní den: co je nově splněné.
export function storyDaily() {
  if (!storyOn()) return; const s = story(); openSites(); if (chapter() === 3) openDams(); if (!s.best) s.best = {}; if (!s.sent) catchUp(s); if (!s.at) s.at = {}; raidsDaily(); events.push(...warNews(), ...buildNews(), ...roadNews(), ...freeNews(), ...shutDaily());
  for (const t of activeTasks()) {
    if (s.at[t.id] === undefined) s.at[t.id] = state.day;
    if (t.until && dueDay(t) === undefined) (s.due || (s.due = {}))[t.id] = Math.max(dayAt(...t.until), state.day + 540);   // kdo začne pozdě, má aspoň rok a půl
    if (t.fresh) { const v = t.have()[0], b = s.base || (s.base = {}); b[t.id] = Math.min(b[t.id] ?? v, v); }
    const [n, need] = now(t); if (t.id !== 'krize' && n > best(t)) s.best[t.id] = n; if ((t.id === 'krize' ? n : Math.max(n, best(t))) < need) continue;
    const pay = reward(t); s.done.push(t.id); state.money += pay; book('story', pay); events.push({ t, pay }); if (t.site) firmNews(t.name + ': materiál na stavbu dovezla naše firma.'); state.hudDirty = true;
  }
  if (storyGame()) for (const k of lateSites()) { const t = TASKS.find(q => q.site === k); if (open(t)) { (s.miss = s.miss || []).push(t.id); events.push({ t, miss: true }); } }
  for (const t of activeTasks()) if (t.until) { const d = dueDay(t) - state.day; if (d <= 0) { (s.miss = s.miss || []).push(t.id); events.push({ t, miss: true }); } else if (d === 180) events.push({ t, soon: true }); }
  if (storyGame()) for (const t of activeTasks()) if (t.site && siteLeft(t.site) === 180) events.push({ t, soon: true });
  if (chapter() === 3) for (const t of TASKS3) if (s.at[t.id] !== undefined) buildUp(t, progress(t).part);
  openSites(); finish();
}
