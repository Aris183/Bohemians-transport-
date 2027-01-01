// Výhled firmy: co a za co se bude platit příští měsíc, jak dlouho vydrží peníze a která vozidla prodělávají. Jen počítá ze stavu hry, nezná obrazovku.
import { foreignRoads, foreignRails, myTrucks } from './owner.js';
import { lockList } from './locks.js';
import { czk } from './currency.js';
import { priceOf } from './config.js';
import { level } from './difficulty.js';
import { state, notify } from './state.js';
import { running, truckMonthCost, monthlyInterest, wireTiles } from './economy.js';
import { cityBridgeTiles } from './praha.js';
import { countTiles } from './world.js';
import { powerUpkeepTiles } from './power.js';
import { airportsMonthCost, portsMonthCost, locksMonthCost } from './airecon.js';
import { FIN_INCOME, book, sumOf } from './finance.js';
import { closeYear } from './vehyear.js';

const KINDS = [['🚂 Vlaky', k => k.type === 'train', 'rTrain'], ['✈️ Letadla a vrtulníky', k => !!(k.air || k.heli), 'rAir'], ['🚢 Lodě', k => !!k.ship, 'rShip'], ['🚌 Autobusy', k => k.type === 'bus', 'rBus'], ['🚚 Auta', () => true, 'rRoad']];
// Náklad vozidla za celý měsíc: ujetá pole podle minulého měsíce, dokud v tomhle neujelo víc.
export const fullMonth = k => truckMonthCost({ ...k, driven: Math.max(k.driven || 0, k.out ? k.d1 || 0 : 0) });
// Položky příštího vyúčtování: [co, za kolik čeho, Kč, klíč rozpisu ve finance.js DETAIL], jen to, co hráč opravdu má.
export function monthBill(cost = fullMonth) {
  const sum = new Map(KINDS.map(q => [q, [0, 0]])); myTrucks().forEach(k => { if (k.fun) return; const t = sum.get(KINDS.find(q => q[1](k))); t[0]++; t[1] += cost(k); });
  const out = KINDS.filter(q => sum.get(q)[0]).map(q => [q[0], sum.get(q)[0] + ' ks', sum.get(q)[1], q[2]]);
  const way = (name, n, key) => { if (n > 0) out.push([name, Math.round(n) + (Math.round(n) < 5 ? ' pole' : ' polí'), priceOf(Math.round(n / 10 * running().road)), key]); };
  way('🛣️ Silnice a mosty', countTiles(state.road, 1) + countTiles(state.bridge) - cityBridgeTiles() - foreignRoads() - foreignRails('bridge'), 'iRoad'); way('🛤️ Koleje', countTiles(state.rail) - foreignRails('rail'), 'iRail'); way('⚡ Trolej a vedení', wireTiles() + powerUpkeepTiles(), 'iWire');
  const ports = state.stations.filter(s => s.port).length, air = state.stations.filter(s => s.air || s.heli).length; if (ports) out.push(['⚓ Přístavy', ports + ' ks', portsMonthCost(), 'iPort']); const locks = locksMonthCost(); if (locks) out.push(['🚪 Zdymadla', lockList().length + ' ks', locks, 'iPort']); if (air) out.push(['🛫 Letiště', air + ' ks', airportsMonthCost()]);
  if (state.loan) out.push(['🏦 Úrok z půjčky', 'z ' + state.loan + ' ' + czk(), monthlyInterest()]);
  return out;
}
// Zapíše rozpis provozu a údržby za končící měsíc (volá economy.js před stržením).
export function bookDetails() { monthBill(truckMonthCost).forEach(q => { if (q[3]) book(q[3], -q[2]); }); }
export const billSum = l => l.reduce((s, q) => s + q[2], 0);
// Běžné hospodaření bez nákupů a staveb: průměr z uzavřených měsíců, nejvýš tří. null = ještě žádný neskončil.
const REGULAR = ['run', 'service', 'infra', 'airport', 'interest', 'crash', 'divOut'].map(k => [k]);
export function trend() { const l = ((state.fin || {}).hist || []).slice(0, 3); return l.length ? Math.round(l.reduce((s, m) => s + sumOf(m, FIN_INCOME) + sumOf(m, REGULAR), 0) / l.length) : null; }
// Za kolik měsíců při tomhle hospodaření dojdou peníze (null = nedojdou).
export function monthsLeft() { const t = trend(); return t === null || t >= 0 || state.money < 0 ? null : Math.floor(state.money / -t); }
// Vozidla, která za poslední měsíce (nejvýš půl roku) prodělávají, od nejhoršího. Nové vozidlo a dlouhá trasa mívají měsíce bez výplaty, proto se čeká aspoň na 4 měsíce.
export const vehAvg = k => (k.mh && k.mh.length > 3 ? Math.round(k.mh.reduce((a, b) => a + b, 0) / k.mh.length) : null);
export const losers = () => myTrucks().filter(k => vehAvg(k) < 0).sort((a, b) => vehAvg(a) - vehAvg(b));
// Vozidla se stejným cílem: stejné zastávky v rozpisu a stejný druh.
const lineKey = k => (k.orders && k.orders.length > 1 && !k.lost ? k.type + (k.cargo || '') + ':' + [...new Set(k.orders.filter(o => !o.dep).map(o => o.id))].sort((a, b) => a - b) : null);
export const sameLine = k => { const key = lineKey(k); return key ? state.trucks.filter(q => lineKey(q) === key) : [k]; };
// Proč vozidlo prodělává (krátká rada pro hráče).
export function whyLoss(k) {
  if (!k.out) return 'Stojí v depu a platí se za něj dál. Pošli ho na cestu, nebo ho prodej.'; const n = sameLine(k).length;
  if (n > 1) return 'Na stejné trase jezdí ' + n + (n < 5 ? ' vozidla' : ' vozidel') + ' a není pro ně dost nákladu. Zkus některé prodat nebo poslat jinam.';
  return k.type === 'bus' ? 'Veze málo lidí. Pomůže zastávka blíž k domům, větší město nebo delší trasa.' : 'Veze málo nákladu, nebo dlouho čeká. Zkontroluj trasu a jestli u zastávky něco je.';
}
// Přeplněná linka: aspoň polovina z nejméně dvou vozidel na stejné trase prodělává. Zpráva nejvýš jednou za půl roku.
export function crowded() { const l = losers().find(k => { const g = sameLine(k); return k.out && g.length > 1 && g.filter(q => vehAvg(q) < 0).length * 2 >= g.length; }); return l ? sameLine(l) : null; }
function tellCrowded() {
  if (state.day - (state.firm.crowdAt ?? -999) < 180) return; const g = crowded(); if (!g) return; state.firm.crowdAt = state.day;
  const at = [...new Set(g[0].orders.map(o => (state.stations.find(s => s.id === o.id) || {}).name).filter(Boolean))].slice(0, 2).join(' – '), sum = g.reduce((a, k) => a + (vehAvg(k) || 0), 0);
  notify('🚏 <b>Moc vozidel na jedné trase' + (at ? ' (' + at + ')' : '') + '.</b> Jezdí jich tam ' + g.length + ', není pro ně dost nákladu a dohromady měsíčně ' + (sum < 0 ? 'prodělávají ' + -sum : 'vydělají jen ' + sum) + ' ' + czk() + '. Některá prodej, nebo je pošli jinam.');
}
// Uzavření měsíce pro jednotlivá vozidla (economy.js, po stržení provozu): m1 = zisk za skončený měsíc, m0 = celkový zisk na jeho konci, d1 = ujetá pole.
export function closeVehicle(k) { const net = (k.earned || 0) - (k.costs || 0); if (k.m0 !== undefined) { k.m1 = net - k.m0; k.mh = [k.m1, ...(k.mh || [])].slice(0, 6); } k.m0 = net; k.d1 = k.driven || 0; closeYear(k, net); }
// Včasné varování, dřív než firma spadne do mínusu; nejvýš jednou za čtvrt roku.
export function warnAhead() {
  tellCrowded();
  const n = monthsLeft(); if (n === null || n >= 4 || state.day - (state.firm.warned ?? -999) < 90) return; state.firm.warned = state.day;
  const l = losers(); notify('📉 <b>Firma měsíčně prodělává ' + -trend() + ' ' + czk() + '.</b> Peníze takhle dojdou ' + (n < 1 ? 'už příští měsíc' : 'asi za ' + n + (n === 1 ? ' měsíc' : ' měsíce')) + ' a po ' + level().red + ' měsících v mínusu firma zkrachuje.' + (l.length ? ' Prodělává vozidel: ' + l.length + '.' : '') + ' Rozpis je po klepnutí na peníze.');
}
