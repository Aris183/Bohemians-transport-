// Konkurence: počítačem řízené dopravní firmy (NAVRH-ai-konkurence.md, varianta A). Sídlo, zastávky, depo a silnice staví na mapě doopravdy (rivalbuild.js) a mezi dvojicemi měst jí jezdí skutečné autobusy (rivalbus.js), které vydělají, co odvezou.
// Jednou za měsíc se spočítají náklady a firma se rozhodne, co dál. Hráči ubírá část cestujících jen tam, kde vozí lidi špatně.
// Nic neví o obrazovce (panel je v rivalui.js). Vlastní náhoda (R.rng) = stejná mapa a stejná hra hráče dají stejný vývoj konkurence.
// Id firmy je číslo vlastníka (hráč = 0), linka má města a seznam vozidel se skutečnými modely.
import { czk } from './currency.js';
import { START_MONEY, BANKRUPT_MONTHS, DAY_TICKS, PAX_PER_POP, RATE, COST, LOAN, INTEREST, TRUCK_LIFE, BUS_DWELL, econ, priceOf } from './config.js';
import { state, notify } from './state.js';
import { yearOf, vehicleById } from './eras.js';
import { book, FIN_INCOME, FIN_EXPENSE, sumOf } from './finance.js';
import { running } from './economy.js';
import { noteTown } from './growth.js';
import { adShield } from './townwork.js';
import { roadModel, sellPrice } from './trucks.js';
import { buildDay, buildMonth, trimStops, dropFirm } from './rivalbuild.js';
import { myTrucks } from './owner.js';
import { busesDaily, dropBuses, dropLine, lineMonth } from './rivalbus.js';
import { isLoad, isTrainLine, placeOf, loadName, loadOffers, loadMonth } from './rivalcargo.js';
import { trainOffers, pickTrain, razeLine } from './rivalrail.js';

// Obtížnost (volí se v Nové hře). firms = firem najednou, lines / trains / cars = nejvíc silničních linek firmy / vlakových linek / vozidel na silniční lince, start = za kolik dní vznikne první firma,
// gap = za jak dlouho vznikne další (i po krachu), pause = měsíců mezi rozhodnutími, error = jak často vybere špatnou linku, money = násobek startovních peněz hráče,
// eff = jak dobře vozidla využije, take = nejvíc cestujících, které hráči na jeho lince přebere, enter = na linku hráče vstoupí, jen když jeho obsluha klesne pod tuto hodnotu, good = od jaké obsluhy hráče už nebere nic (0–1), grow = díl jejích cestujících, který pomáhá růstu měst (u tvrdé nic: rostoucí města by hráči přidala víc, než mu firma vezme), loan = díl limitu půjčky.
export const RIVAL_LEVELS = {
  off:  { name: 'vypnutá' },
  calm: { name: 'klidná', firms: 1, lines: 3, trains: 1, cars: 3, start: 720, gap: 900, pause: 6, error: 0.35, money: 1,   eff: 0.75, take: 0.25, enter: 0.35, good: 0.85, grow: 0.4, loan: 0.2 },
  hard: { name: 'tvrdá',  firms: 2, lines: 8, trains: 2, cars: 6, start: 180, gap: 540, pause: 2, error: 0.12, money: 1.5, eff: 1,    take: 0.5,  enter: 0.7,  good: 0.95, grow: 0,   loan: 0.5 },
};
export const RIVAL_DEFAULT = 'off';   // co je předvolené v Nové hře
export const RIVAL_NAMES = ['Šumavské autobusy', 'Povltavská dopravní', 'Modrá linka', 'Beskydské spoje', 'Hanácký expres', 'Polabská autodoprava', 'Krušnohorské linky', 'Vysočina Bus', 'Sokolí doprava', 'Podyjské autobusy', 'Rychlá vozba', 'Zlaté kolo'];
export const RIVAL_COLORS = ['#e07a3f', '#4f9fd8', '#c86bc0', '#d8b93c', '#5fb58a', '#d8606a'];
// Obchod s podíly: step = krok v %, rise = o kolik je dražší každý další krok, sell = kolik z ceny dostane prodávající, back = přirážka zpětného odkupu, own = nejvíc % vlastní firmy, které jde prodat,
// pay = jaká část zisku se vyplácí všem majitelům, years = kolik let zisku se počítá do hodnoty firmy, infra = díl peněz vložených do staveb.
export const STAKE = { step: 10, rise: 0.04, sell: 0.85, back: 1.2, own: 40, pay: 0.5, years: 3, infra: 0.3, floor: 5000 };
// Obsluha hráče na dvojici měst (0–1 = jaký díl lidí, kteří chtěli jet, odvezl): od good (viz obtížnost) výš konkurence nebere nic, od bad níž bere take.
const SERVICE = { bad: 0.4, start: 0.75, keep: 0.75 };
// Provoz firmy navíc k tomu, co platí hráč: kancelář, lidé na 1 autobus (Kč měsíčně, ceny začátku hry) a krize = špatné roky, kdy firmě ubude zákazníků (chance za měsíc, délka v měsících, low / high = kolik zákazníků zbude, hole = nejvyšší ztráta na začátku jako násobek pokladny).
// Díky nim firmy rostou i chudnou a některé zkrachují. cash = kolik si firma nechává v pokladně (násobek startovních peněz), zbytek vyplatí.
const FIRM = { office: 100, staff: 70, crisis: { chance: 1 / 110, min: 12, max: 36, low: 0.05, high: 0.6, hole: 1.5 }, cash: 1.2, spread: 18, accident: 0.012 };
const REACH = 0.6, OUT_SHARE = 0.03, OUT_MONTHS = 6, LOSS_MONTHS = 24, LOAD_LOSS = 10, MAX_DIST = 110, NEWS_MAX = 60;

const level = () => RIVAL_LEVELS[state.rivals.level], key = (a, b) => (a < b ? a + '-' + b : b + '-' + a);
const town = id => state.towns.find(t => t.id === id), clamp = v => Math.max(0, Math.min(1, v)), year = () => yearOf(state.day, state.startYear);
export const rivalsOn = () => !!state.rivals;
export const firmById = id => (state.rivals ? state.rivals.firms.find(f => f.id === id) : null) || null;
export const controlled = f => f.pct > 50;   // hráč má rozhodující vliv: firma mu nekonkuruje
export const lineName = l => isLoad(l) ? loadName(l) : ((town(l.a) || {}).name || '?') + ' – ' + ((town(l.b) || {}).name || '?');
function rnd() { const R = state.rivals, a = R.rng = (R.rng + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
// Zpráva o firmě: vždy do novin (rubrika v newspaper.js), důležitá i hned dole v hlášce.
function news(f, text, now) { const R = state.rivals; R.news.push({ y: year(), n: f.name, t: text }); if (R.news.length > NEWS_MAX) R.news.shift(); if (now) notify('🏢 <b>' + f.name + '</b>: ' + text); }   // v uložené hře nesmí být HTML (loadText v saves.js)

// Zapne konkurenci v nové hře. level 'off' = state.rivals zůstane null a nic dalšího se nepočítá.
export const rivalNews = (f, text) => news(f, text);
export function initRivals(lv, sabotage = true) {
  state.rivals = RIVAL_LEVELS[lv] && lv !== 'off' ? { level: lv, rng: (state.seed ^ 0x5bd1e995) >>> 0, nextId: 1, next: state.day + RIVAL_LEVELS[lv].start, firms: [], pairs: {}, sold: [], news: [], ...(sabotage ? {} : { off: 1 }) } : null;   // off = sabotáž vypnutá (sabotaz.js)
}
export function foundFirm(name) {
  const R = state.rivals, used = new Set(R.firms.map(f => f.name).concat(R.news.map(n => n.n))), free = RIVAL_NAMES.filter(n => !used.has(n)), list = free.length ? free : RIVAL_NAMES.filter(n => !R.firms.some(f => f.name === n));
  const cols = RIVAL_COLORS.filter(c => !R.firms.some(f => f.color === c)), pick = l => l[Math.floor(rnd() * l.length)];
  const f = { id: R.nextId++, name: name || pick(list), color: '', founded: state.day, money: Math.round(START_MONEY * level().money * econ.factor), loan: 0, infra: 0, lines: [], hist: [], red: 0, pct: 0, paid: 0, months: 0, mood: 1, crisis: 0, tried: [] };
  f.color = (f.name === 'Modrá linka' && cols.find(c => c === RIVAL_COLORS[1])) || cols[0] || pick(RIVAL_COLORS); R.firms.push(f); R.next = state.day + level().gap; news(f, 'vznikla nová dopravní firma.', true); return f;
}

// ---- hodnota firem a podíly ----
const goodwill = hist => Math.max(0, hist.reduce((s, v) => s + v, 0) / 12) * 12 * STAKE.years;   // zisk za poslední rok × years; chybějící měsíce mladé firmy se počítají jako nula
const carsValue = f => f.lines.reduce((s, l) => s + l.cars.reduce((a, c) => a + sellPrice(c), 0), 0);
export const rivalValue = f => Math.round(f.money - f.loan + carsValue(f) + f.infra * STAKE.infra + goodwill(f.hist));
// Provozní zisk hráče za měsíc: bez nákupu a prodeje vozidel, staveb a obchodu s podíly.
const NOT_PROFIT = ['sale', 'scrap', 'stakeSell', 'divIn', 'vehicles', 'build', 'stakeBuy', 'divOut'], rows = l => l.filter(([k]) => !NOT_PROFIT.includes(k));
export const operProfit = rec => sumOf(rec, rows(FIN_INCOME)) + sumOf(rec, rows(FIN_EXPENSE));
export function playerParts() {
  const f = state.fin || { hist: [], total: {} };
  return { money: state.money, loan: state.loan, cars: myTrucks().reduce((s, k) => s + sellPrice(k), 0), infra: Math.round(Math.max(0, -(f.total.build || 0)) * STAKE.infra),
    good: Math.round(goodwill(f.hist.map(operProfit))), stakes: state.rivals ? state.rivals.firms.reduce((s, q) => s + Math.round(Math.max(0, rivalValue(q)) * q.pct / 100), 0) : 0 };
}
export const playerValue = () => { const p = playerParts(); return p.money - p.loan + p.cars + p.infra + p.good + p.stakes; };

// Cena dalších 10 % v konkurentovi; každý další krok je o něco dražší. Prodejní cena je vždy nižší než kterýkoli nákup, takže přeprodáváním se vydělat nedá.
export const buyPrice = f => Math.round(Math.max(priceOf(STAKE.floor), rivalValue(f)) * STAKE.step / 100 * (1 + STAKE.rise * f.pct / STAKE.step));
export const sellStakePrice = f => Math.round(Math.max(0, rivalValue(f)) * STAKE.step / 100 * STAKE.sell);
// Stavba (rivalbuild.js): jednou za den kousek.
const sort = l => (isTrainLine(l) ? 'vlakovou' : isLoad(l) ? 'nákladní' : 'autobusovou'), carOf = l => roadModel(isLoad(l) ? 'truck' : 'bus');
export function rivalsDaily() {
  if (state.rivals) state.rivals.firms.slice().forEach(f => buildDay(f, (f, l) => { l.since = state.day; news(f, 'otevřela ' + sort(l) + ' linku ' + lineName(l) + '.', !!activePair(l.a, l.b)); }, (f, l) => { f.tried.push(key(l.a, l.b)); closeLine(f, l, isTrainLine(l) && !l.told ? '' : 'linku ' + lineName(l) + ' se nepodařilo postavit.'); }, (f, l) => news(f, 'začala stavět vlakovou linku ' + lineName(l) + '.', true)));
  if (state.rivals && !state.rivals.paper) state.rivals.firms.forEach(busesDaily);   // paper = jen odhad bez vozidel (dlouhé zkoušky vývoje firem)
}
export const takeoverCash = f => Math.max(0, Math.round(f.money - f.loan + carsValue(f)));   // co hráči připadne při 100 %
const dirty = () => { state.hudDirty = true; };
export function buyStake(id) {
  const f = firmById(id); if (!f) return 'Tahle firma už neexistuje.';
  const p = buyPrice(f); if (state.money < p) return 'Podíl stojí ' + p + ' ' + czk() + ', nemáš dost peněz.';
  state.money -= p; book('stakeBuy', -p); f.pct += STAKE.step; f.paid += p;   // peníze dostanou dosavadní majitelé, ne firma (jinak by se levným převzetím zadlužené firmy dalo vydělat)
  dirty();
  if (f.pct >= 100) {
    const c = takeoverCash(f); state.money += c; if (c) book('stakeSell', c); close(f, true); news(f, 'firmu převzala tvoje společnost.');
    return '<b>' + f.name + '</b> je celá tvoje. Zastávky, depa i silnice teď patří tobě, vozidla se prodala a s hotovostí ti připadlo ' + c + ' ' + czk() + '.';
  }
  if (f.pct > 50 && f.pct - STAKE.step <= 50) { news(f, 'rozhodující podíl získala tvoje společnost.'); computeCut(); return 'Máš ' + f.pct + ' % a rozhodující vliv. <b>' + f.name + '</b> ti přestala konkurovat.'; }
  return 'Koupeno za ' + p + ' ' + czk() + '. Ve firmě <b>' + f.name + '</b> máš ' + f.pct + ' %.';
}
export function sellStake(id) {
  const f = firmById(id); if (!f || !f.pct) return 'V této firmě nemáš žádný podíl.';
  const p = sellStakePrice(f); f.paid = Math.round(f.paid * (1 - STAKE.step / f.pct)); f.pct -= STAKE.step; state.money += p; book('stakeSell', p); computeCut(); dirty();
  return 'Prodáno za ' + p + ' ' + czk() + '. Ve firmě <b>' + f.name + '</b> máš ' + f.pct + ' %.';
}
// Vlastní firma: prodat jde jen v nouzi a nejvýš STAKE.own %, takže hráč nikdy nepřijde o kontrolu.
export const ownSold = () => (state.rivals ? state.rivals.sold.length * STAKE.step : 0);
export const inNeed = () => state.money < 0 || state.loan >= LOAN.max / 2;
export const ownPrice = () => { const p = playerParts(), oper = p.cars + p.infra + p.good; return Math.round(Math.max(0, oper, playerValue()) * STAKE.step / 100); };   // zadlužená firma se cení podle vozidel, staveb a zisku; dluh zůstává hráči
export const buyers = () => (state.rivals ? state.rivals.firms.filter(f => !controlled(f)) : []);
export function whyNotSellOwn() {
  if (!state.rivals) return 'Konkurence je v této hře vypnutá.';
  if (ownSold() >= STAKE.own) return 'Víc než ' + STAKE.own + ' % firmy prodat nejde, jinak bys přišel o kontrolu.';
  if (!buyers().length) return 'Teď není komu podíl prodat.';
  if (!inNeed()) return 'Podíl jde prodat jen v nouzi: v mínusu nebo s půjčkou aspoň ' + Math.round(LOAN.max / 2) + ' ' + czk() + '.';
  return ownPrice() > 0 ? null : 'Firma nemá vozidla, stavby ani zisk, takže podíl nikdo nechce.';
}
export function sellOwn(id) {
  const bad = whyNotSellOwn(); if (bad) return bad;
  const f = buyers().find(q => q.id === id) || buyers()[0], p = ownPrice(), own = Math.min(p, Math.max(0, f.money * 0.5)) / p;   // část zaplatí firma ze svého, zbytek její společníci; dividendy se dělí stejně
  f.money -= Math.round(p * own); state.rivals.sold.push({ id: f.id, paid: p / econ.factor, own }); state.money += p; book('stakeSell', p); dirty();
  news(f, 'firma koupila ' + STAKE.step + ' % tvojí společnosti.');
  return '<b>' + f.name + '</b> koupila ' + STAKE.step + ' % tvojí firmy za ' + p + ' ' + czk() + '. Bude dostávat díl zisku, dokud podíl neodkoupíš.';
}
export const backPrice = () => { const s = state.rivals && state.rivals.sold[state.rivals.sold.length - 1]; return s ? Math.round(Math.max(s.paid * econ.factor, playerValue() * STAKE.step / 100) * STAKE.back) : 0; };   // nikdy ne levněji, než za kolik se prodal
export function buyBack() {
  const R = state.rivals, p = backPrice(); if (!p) return 'Celá firma je tvoje.';
  if (state.money < p) return 'Odkup stojí ' + p + ' ' + czk() + ', nemáš dost peněz.';
  const s = R.sold.pop(), f = firmById(s.id); if (f) f.money += Math.round(p * s.own); state.money -= p; book('stakeBuy', -p); dirty();
  return 'Odkoupeno ' + STAKE.step + ' % vlastní firmy za ' + p + ' ' + czk() + '.' + (R.sold.length ? ' Ještě zbývá ' + ownSold() + ' %.' : ' Firma je zase celá tvoje.');
}
export const ownerName = id => { const f = firmById(id); return f ? f.name : 'bankovní dům'; };   // podíl zaniklé firmy drží banka

// ---- cestující ----
// Denně z passengers.js: kolik lidí z města home chtělo jet, ale na plnou zastávku se nevešli (over), rozdělí se podle vah cílů.
export function rivalOverflow(home, dest, sum, over) { if (over > 0) dest.forEach(d => { pair(home, d.id).over += over * d.w / sum; }); }
const pair = (a, b) => { const P = state.rivals.pairs, k = key(a, b); return P[k] || (P[k] = { in: 0, over: 0, got: 0, wait: 0, want: 0, done: 0, n: 0, idle: 0, cut: 0, acc: 0 }); };
// Jeden cestující z home do dest: true = jede s konkurencí a na zastávku hráče nepřijde.
export function rivalTakes(home, dest) {
  const p = pair(home, dest); p.acc += p.cut * (1 - (p.cut ? adShield(town(home), town(dest)) : 0)); if (p.acc >= 1) { p.acc--; p.got++; return true; }
  p.in++; return false;
}
export const pairService = p => (p.n < 3 || p.want < 2 ? SERVICE.start : clamp(p.done / p.want));   // první tři měsíce nové linky se nehodnotí
const activePair = (a, b) => { const p = state.rivals.pairs[key(a, b)]; return p && p.idle < 2 ? p : null; };   // jezdí tam hráč?
// Jednou za měsíc: odvezeno = přišlo na zastávky − přírůstek čekajících. Starší měsíce se počítají čím dál méně.
function measurePairs() {
  const P = state.rivals.pairs, wait = {};
  state.stations.forEach(s => { if (!s.co && s.pax && s.town != null) for (const id in s.pax) { const k = key(s.town, +id); wait[k] = (wait[k] || 0) + s.pax[id]; } });
  for (const k in P) {
    const p = P[k], w = wait[k] || 0, asked = p.in + p.over;
    p.want = p.want * SERVICE.keep + asked; p.done = p.done * SERVICE.keep + p.in - (w - p.wait); p.wait = w; p.n++; p.lost = p.got; p.idle = asked + p.got > 0 ? 0 : p.idle + 1; p.in = p.over = p.got = 0;
    if (p.idle > 12) delete P[k];
  }
}
// Jaký díl cestujících teď konkurence na každé dvojici měst hráči bere.
function computeCut() {
  const R = state.rivals; for (const k in R.pairs) R.pairs[k].cut = 0;
  R.firms.forEach(f => { if (!controlled(f)) f.lines.forEach(l => { const p = l.ready !== false && activePair(l.a, l.b); if (p) p.cut = Math.min(level().take, p.cut + Math.min(l.share, l.room ?? 1)); }); });
}
// Jaký díl lidí z města a do města b přijde na zastávku firmy id (rivalbus.js, passengers.js); v krizi jich chodí míň.
export function rivalPart(id, a, b) { const f = firmById(id), l = f && f.lines.find(l => (l.a === a && l.b === b) || (l.a === b && l.b === a)); return l && l.ready === true ? l.share * f.mood * level().eff * (activePair(a, b) ? 1 - adShield(town(a), town(b)) : 1) : 0; }
export const rivalGrow = () => (state.rivals ? level().grow : 0);
export const cutOf = (a, b) => { const p = state.rivals && activePair(a, b); return p ? p.cut : 0; };

// ---- linky ----
// Měsíční výsledek linky mezi městy a, b s n autobusy modelu m: stejné jízdné, provoz i údržba jako u hráče. Když má firma z města víc linek, lidé se mezi ně rozdělí podle vah cílů.
export function linePlan(f, a, b, n, m, share, mood = 1) {
  const D = Math.abs(a.x - b.x) + Math.abs(a.y - b.y), R = running(), lv = level(), w = (h, t) => t.pop / Math.max(8, Math.hypot(t.x - h.x, t.y - h.y)) ** 2;
  const part = (h, t) => { const own = w(h, t); let sum = own; f.lines.forEach(l => { const o = l.a === h.id ? l.b : l.b === h.id ? l.a : null, q = o != null && o !== t.id ? town(o) : null; if (q) sum += w(h, q); }); return own / sum; };
  const trips = 30 * DAY_TICKS * 20 / (D / m.speed + BUS_DWELL) * lv.eff, cap = n * m.cap * trips / 2, want = (h, t) => h.pop * REACH / PAX_PER_POP * DAY_TICKS * part(h, t);
  const pa = Math.min(cap, want(a, b) * share), pb = Math.min(cap, want(b, a) * share), income = mood * (pa + pb) * (RATE.paxBase + RATE.paxTile * D);
  const cost = priceOf(n * R.truck + n * trips * D * R.perTile + D / 20 * R.road);   // z údržby silnice platí polovinu, zbytek jsou silnice měst
  return { D, pa, pb, income: Math.round(income), cost, profit: Math.round(income - cost), full: Math.max(want(a, b), want(b, a)) * share / Math.max(1, cap), room: cap / Math.max(1, want(a, b), want(b, a)) };
}
const newCar = m => ({ model: m.id, price: priceOf(m.cost), built: state.day, firstOut: state.day });
const setupCost = (f, D) => Math.round(D * COST.road * 1.2) + 2 * COST.paxStop + COST.depot;
function openLine(f, a, b, n) {
  const m = roadModel('bus'), p = activePair(a.id, b.id), l = { a: a.id, b: b.id, kind: 'bus', since: state.day, cars: Array.from({ length: n }, () => newCar(m)), share: p ? 0 : 1, profit: 0, loss: 0, out: 0, room: 1, ready: false };
  f.money -= n * priceOf(m.cost); f.lines.push(l);   // zastávky, depo a silnici zaplatí při stavbě
  news(f, 'začala stavět autobusovou linku ' + lineName(l) + '.', !!p); return l;
}
export { openLine as openRivalLine };
function closeLine(f, l, why, part = 1) { f.lines = f.lines.filter(q => q !== l); if (isTrainLine(l)) { dropLine(l); razeLine(f, l); } f.money += Math.round(part * l.cars.reduce((s, c) => s + sellPrice(c), 0)); f.infra *= f.lines.length / (f.lines.length + 1); trimStops(f); if (why) news(f, why, !!activePair(l.a, l.b)); }
// Nákladní linka: odkud kam a co. Nabízí se, až firma vozí i lidi, a aut nemá víc linek než autobusů.
function openLoad(f, o, n = 1) {
  const m = roadModel('truck'), l = { a: o.a, b: o.b, cargo: o.cargo, kind: 'truck', since: state.day, cars: Array.from({ length: n }, () => newCar(m)), share: 1, profit: 0, loss: 0, out: 0, room: 1, pax: 0, noDepot: true, ready: false };   // noDepot = depo až po silnici
  f.money -= n * priceOf(m.cost); f.lines.push(l); news(f, 'začala stavět nákladní linku ' + lineName(l) + '.'); return l;
}
export { openLoad as openRivalLoad };
// Vlaková linka: jeden vlak, nádraží dlouhé podle něj. t = pickTrain (rivalrail.js). Otevře ji jen firma, která už vozí lidi i zboží a má našetřeno.
function openTrain(f, o) {
  const t = o.train, l = { a: o.a, b: o.b, cargo: o.cargo, kind: 'train', D: o.D, len: t.len, since: state.day, cars: [{ model: t.model, n: t.n, price: t.price, built: state.day, firstOut: state.day }], share: 1, profit: 0, loss: 0, out: 0, room: 1, pax: 0, ready: false };
  f.money -= t.price; f.lines.push(l); return l;
}
export { openTrain as openRivalTrain };
// Hledá novou linku: nejlepší poměr výdělku a ceny. Klidná firma se občas splete.
function expand(f) {
  const roads = f.lines.filter(l => !isTrainLine(l)).length < level().lines;   // je ještě místo na silniční linku?
  const lv = level(), R = state.rivals, m = roadModel('bus'), price = priceOf(m.cost), T = state.towns, list = [], taken = new Set(R.firms.flatMap(q => q.lines.map(l => key(l.a, l.b))));
  if (roads) for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const a = T[i], b = T[j], p = activePair(a.id, b.id); if (taken.has(key(a.id, b.id)) || f.tried.includes(key(a.id, b.id)) || Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > MAX_DIST) continue;
    if (p && (controlled(f) || p.n < 12 || pairService(p) >= lv.enter)) continue;   // na dobře obslouženou nebo novou linku hráče nejde
    const q = linePlan(f, a, b, 1, m, p ? lv.take : 1), cost = setupCost(f, q.D) + price; list.push({ a, b, cost, roi: (q.profit - priceOf(FIRM.staff)) * 12 / cost });
  }
  if (roads && !R.paper && f.lines.filter(l => l.kind === 'truck').length < f.lines.filter(l => !isLoad(l)).length && !controlled(f)) {
    const used = new Set(R.firms.flatMap(q => q.lines.map(l => l.a))), mt = priceOf(roadModel('truck').cost);
    const taste = {}; loadOffers(R.level === 'hard', a => used.has(a), Math.min(3, lv.cars)).forEach(o => { if (f.tried.includes(key(o.a, o.b))) return; const cost = setupCost(f, o.D) + mt, all = cost + (o.n - 1) * mt; list.push({ ...o, load: true, cost: cost * 1.15, roi: (o.profit - o.n * priceOf(FIRM.staff)) * 12 / all * (taste[o.cargo] ??= (0.5 + rnd()) * 0.45 ** f.lines.filter(l => l.cargo === o.cargo).length) }); });   // taste = na jaké zboží má firma zrovna chuť, ať všechny nevozí totéž; další linku se stejným zbožím bere nerada
  }
  if (!R.paper && !controlled(f) && f.lines.filter(isTrainLine).length < lv.trains && f.lines.filter(l => !isTrainLine(l) && l.ready !== false).length >= 2) {
    const used = new Set(R.firms.flatMap(q => q.lines.map(l => l.a)));
    trainOffers(R.level === 'hard', a => used.has(a)).forEach(o => { if (!f.tried.includes(key(o.a, o.b)) && f.money >= o.cost * 1.3) list.push({ ...o, cost: o.cost * 1.2, roi: (o.profit - priceOf(FIRM.staff)) * 12 / o.cost * 1.3 }); });   // vlak se staví na desítky let, proto má před autem přednost
  }
  if (!list.length) return;
  list.sort((p, q) => q.roi - p.roi);
  const bad = rnd() < lv.error, c = bad ? list[Math.floor(rnd() * Math.ceil(list.length / 2))] : list[0];
  if (!bad && c.roi < 0.15) return;
  if (f.money < c.cost * 1.1 && f.loan + LOAN.step <= LOAN.max * lv.loan && c.roi > 0.5) { f.loan += LOAN.step; f.money += LOAN.step; }
  if (f.money >= c.cost * 1.1) { if (c.train) openTrain(f, c); else if (c.load) openLoad(f, c); else openLine(f, c.a, c.b, 1); }
}
function close(f, take) { const R = state.rivals; dropBuses(f); dropFirm(f, take); R.firms = R.firms.filter(q => q !== f); R.next = Math.max(R.next, state.day + level().gap); R.sold.forEach(s => { if (s.id === f.id) s.id = 0; }); computeCut(); }

const renew = (f, l) => l.cars.forEach((c, i) => {
  if (isTrainLine(l)) { const t = state.day - c.built >= TRUCK_LIFE * 360 && pickTrain(l.cargo, l.D, 5, c.n); if (t && f.money >= t.price) { f.money += sellPrice(c) - t.price; l.cars[i] = { model: t.model, n: c.n, price: t.price, built: state.day, firstOut: state.day }; } return; }
  const m = carOf(l), pr = priceOf(m.cost); if (state.day - c.built >= TRUCK_LIFE * 360 && f.money >= pr) { f.money += sellPrice(c) - pr; l.cars[i] = newCar(m); } });
// Měsíc nákladní linky: vydělá jen to, co auta opravdu odvezla.
function monthLoad(f, l) {
  const a = placeOf(l.a), b = placeOf(l.b), D = Math.abs(a.x - b.x) + Math.abs(a.y - b.y), r = lineMonth(f, l, D, priceOf(D / 20 * running().road)) || { income: 0, profit: 0, dist: D }, q = loadMonth(l, r);
  l.profit = r.profit; l.pax = q.tons; l.mean = (l.mean || 0) * 0.75 + r.profit * 0.25; l.crowd = q.crowd && l.mean / l.cars.length > priceOf(roadModel('truck').cost) / 60; if (isTrainLine(l)) l.crowd = false; l.loss = r.profit < 0 ? l.loss + 1 : 0;
  if (l.loss >= LOAD_LOSS && !f.crisis) { f.tried.push(key(l.a, l.b)); closeLine(f, l, 'prodělečná ' + (isTrainLine(l) ? 'vlaková' : 'nákladní') + ' linka ' + lineName(l) + ' zrušena.'); return r; }
  renew(f, l); if (q.spare || (l.cars.length > 1 && l.mean < 0)) f.money += sellPrice(l.cars.pop()); return r;
}
const fresh = l => isLoad(l) && (l.ready === false || state.day - l.since < 180) ? 1 : 0;   // čerstvou nákladní linku prodá až jako poslední, ještě neměla čas vydělat
// Měsíc jedné firmy: výdělek a náklady linek, úrok, dividendy, obnova autobusů, rušení a otevírání linek, krach.
function monthFirm(f) {
  const lv = level(), K = FIRM.crisis; let profit = 0, had = 0; f.months++;
  if (f.crisis > 0) { if (--f.crisis === 0) { f.mood = 1; news(f, 'firma se zvedá z krize.'); } }
  else if (f.months > 24 && rnd() < K.chance) { f.crisis = K.min + Math.floor(rnd() * (K.max - K.min)); f.mood = K.low + rnd() * (K.high - K.low); f.money -= Math.round(Math.max(0, f.money) * K.hole * rnd()); news(f, 'firma má potíže, ubývají jí zákazníci.', f.pct > 0); }
  f.lines = f.lines.filter(l => isLoad(l) || (town(l.a) && town(l.b))); f.lines.filter(l => isLoad(l) && !(placeOf(l.a) && placeOf(l.b))).forEach(l => closeLine(f, l, 'nákladní linka zrušena, podnik už nestojí.')); buildMonth(f);
  f.lines.slice().forEach(l => {
    if (l.ready === false) { l.profit = l.pax = 0; return; }   // staví se, ještě nevozí
    if (isLoad(l)) { const r = monthLoad(f, l); had += r.income; profit += r.profit; return; }
    const a = town(l.a), b = town(l.b), p = activePair(l.a, l.b), goal = !p ? 1 : controlled(f) ? 0 : lv.take * clamp((lv.good - pairService(p)) / (lv.good - SERVICE.bad));
    l.share = p ? Math.min(l.share, lv.take) + (goal - Math.min(l.share, lv.take)) * 0.3 : Math.min(1, l.share + 0.25);
    const r = linePlan(f, a, b, l.cars.length, vehicleById(l.cars[0].model), l.share * (p ? 1 - adShield(a, b) : 1), f.mood), real = lineMonth(f, l, r.D, priceOf(r.D / 20 * running().road));   // real = co autobusy opravdu odjezdily; r = odhad (linka ze starší hry, než si postaví zastávky)
    if (real) { Object.assign(r, real); had += real.income; }
    l.profit = r.profit; l.room = r.room; l.pax = real ? r.pax : Math.round((r.pa + r.pb) * f.mood); profit += r.profit;
    [a, b].forEach(t => { const n = l.pax * lv.grow; if (real) return; noteTown(t.id, 'pax', n); if (n > 0) t.rv = (t.rv || 0) + n; });   // obsluhovaná města rostou i díky konkurenci (podle obtížnosti)
    l.loss = r.profit < 0 ? l.loss + 1 : 0; l.out = p && l.share < OUT_SHARE ? l.out + 1 : 0;
    if (l.out >= OUT_MONTHS) { closeLine(f, l, 'linka ' + lineName(l) + ' zrušena, cestující jezdí s tebou.'); return; }
    if (l.loss >= LOSS_MONTHS && !f.crisis) { f.tried.push(key(l.a, l.b)); closeLine(f, l, 'prodělečná linka ' + lineName(l) + ' zrušena.'); return; }
    renew(f, l);
    l.crowd = real ? real.wait > vehicleById(l.cars[0].model).cap && real.fill > 0.6 : null; if (l.cars.length > 1 && (real ? real.fill < 0.35 && real.wait < 10 : r.full * l.cars.length < (l.cars.length - 1) * 0.7)) f.money += sellPrice(l.cars.pop());   // zbytečný autobus prodá
  });
  profit -= priceOf(FIRM.office + FIRM.staff * f.lines.reduce((s, l) => s + l.cars.length, 0)) + Math.round(f.loan * INTEREST);
  if (f.lines.length && rnd() < FIRM.accident) { const c = roadModel('bus'), loss = Math.round(priceOf(c.cost) * (0.5 + rnd())), t = ['nehoda vozidla', 'stávka řidičů', 'požár v garáži'][Math.floor(rnd() * 3)]; profit -= loss; news(f, t + ', škoda ' + loss + ' ' + czk() + '.'); }
  // tržby (had) firma dostala už při jízdách
  f.money += profit - had; f.profit = profit; f.hist.unshift(profit); f.hist.length = Math.min(12, f.hist.length);
  if (profit > 0 && f.money > 0) {   // dividendy všem majitelům; bohatá firma vyplatí i přebytek
    const all = Math.min(f.money, profit * STAKE.pay + Math.max(0, f.money - START_MONEY * FIRM.cash * lv.money * econ.factor) / FIRM.spread), mine = Math.round(all * f.pct / 100); f.money -= Math.round(all); f.div = mine;
    if (mine) { state.money += mine; book('divIn', mine); dirty(); }
  } else f.div = 0;
  if (f.loan && f.money > LOAN.step * 1.5) { const r = Math.min(LOAN.step, f.loan); f.loan -= r; f.money -= r; }
  if (f.money < 0) {
    if (f.loan + LOAN.step <= LOAN.max * lv.loan) { f.loan += LOAN.step; f.money += LOAN.step; }
    else if (f.lines.length) closeLine(f, f.lines.slice().sort((p, q) => fresh(p) - fresh(q) || p.profit - q.profit)[0], 'kvůli dluhům prodala linku.', 0.5);
  }
  f.red = f.money < 0 ? f.red + 1 : 0; f.empty = f.lines.length ? 0 : (f.empty || 0) + 1;
  if (f.red >= BANKRUPT_MONTHS || f.empty > 36) { news(f, (f.red ? 'firma zkrachovala.' : 'firma ukončila činnost.') + (f.pct ? ' Tvůj podíl ' + f.pct + ' % propadl.' : ''), true); close(f); return; }
  if (f.months % lv.pause === f.id % lv.pause && f.money > 0 && !f.crisis) {
    const l = f.lines.slice().sort((p, q) => (isLoad(p) && isLoad(q) ? q.profit - p.profit : 0)).find(q => q.cars.length < lv.cars && q.profit > 0 && (q.crowd ?? q.room < 0.9) && (q.crowd || linePlan(f, town(q.a), town(q.b), q.cars.length + 1, roadModel('bus'), q.share).profit > q.profit + priceOf(roadModel('bus').cost) / 30 + priceOf(FIRM.staff))), m = l && carOf(l), pr = m ? priceOf(m.cost) : 0;
    if (f.lines.some(q => q.ready === false)) return;   // nejdřív dostaví, co začala
    if (l && f.money > pr * 1.2) { l.cars.push(newCar(m)); f.money -= pr; } else expand(f);
  }
}
// Volá se jednou za měsíc z economy.js, ještě před uzavřením účetní knihy.
export function rivalsMonthly() {
  const R = state.rivals; if (!R) return;
  measurePairs();
  if (R.sold.length) {   // díl zisku hráče cizím majitelům
    const all = Math.max(0, operProfit(state.fin.cur)) * STAKE.pay; let out = 0;
    R.sold.forEach(s => { const d = Math.round(all * STAKE.step / 100), f = firmById(s.id); out += d; if (f) f.money += Math.round(d * s.own); });
    if (out) { state.money -= out; book('divOut', -out); }
  }
  R.firms.slice().forEach(monthFirm);
  if (state.day >= R.next && state.towns.length > 1 && R.firms.filter(f => !controlled(f)).length < level().firms) foundFirm();
  computeCut();
}

// Zprávy pro noviny vydané 1. ledna roku y: nejvýš tři z loňska, bez značek.
export const firmNews = y => (state.rivals ? state.rivals.news.filter(n => n.y === y - 1).slice(-3).map(n => n.n + ': ' + n.t) : []);

// ---- texty do panelů budov ----
export function rivalTownLines(t) {
  if (!state.rivals) return [];
  return state.rivals.firms.map(f => [f, f.lines.filter(l => l.a === t.id || l.b === t.id).map(l => (town(l.a === t.id ? l.b : l.a) || {}).name)]).filter(q => q[1].length).map(([f, to]) => '🏢 <b>' + f.name + '</b> odtud vozí lidi do: ' + to.join(', '));
}
export function rivalStopLine(st) {
  if (!state.rivals || st.town == null) return [];
  const l = state.towns.map(t => [t.name, cutOf(st.town, t.id)]).filter(q => q[1] >= 0.01).map(q => q[0] + ' ' + Math.round(q[1] * 100) + ' %');
  return l.length ? ['🏢 <b>Konkurence ti bere:</b> ' + l.join(', ') + ' <small>(odvážej lidi častěji a přestane)</small>'] : [];
}
