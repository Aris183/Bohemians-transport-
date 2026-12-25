// Výhled firmy: co a za co se bude platit příští měsíc, jak dlouho vydrží peníze a která vozidla prodělávají. Jen počítá ze stavu hry, nezná obrazovku.
import { priceOf } from './config.js';
import { level } from './difficulty.js';
import { state, notify } from './state.js';
import { running, truckMonthCost, monthlyInterest, wireTiles } from './economy.js';
import { cityBridgeTiles } from './praha.js';
import { countTiles } from './world.js';
import { powerUpkeepTiles } from './power.js';
import { airportsMonthCost, portsMonthCost } from './airecon.js';
import { FIN_INCOME, sumOf } from './finance.js';

const KINDS = [['🚂 Vlaky', k => k.type === 'train'], ['✈️ Letadla a vrtulníky', k => !!(k.air || k.heli)], ['🚢 Lodě', k => !!k.ship], ['🚌 Autobusy', k => k.type === 'bus'], ['🚚 Auta', () => true]];
// Náklad vozidla za celý měsíc: ujetá pole podle minulého měsíce, dokud v tomhle neujelo víc.
export const fullMonth = k => truckMonthCost({ ...k, driven: Math.max(k.driven || 0, k.out ? k.d1 || 0 : 0) });
// Položky příštího vyúčtování: [co, za kolik čeho, Kč], jen to, co hráč opravdu má.
export function monthBill() {
  const left = [...state.trucks], out = []; for (const [name, is] of KINDS) { const l = left.filter(is); l.forEach(k => left.splice(left.indexOf(k), 1)); if (l.length) out.push([name, l.length + ' ks', l.reduce((s, k) => s + fullMonth(k), 0)]); }
  const way = (name, n) => { if (n > 0) out.push([name, Math.round(n) + (Math.round(n) < 5 ? ' pole' : ' polí'), priceOf(Math.round(n / 10 * running().road))]); };
  way('🛣️ Silnice a mosty', countTiles(state.road, 1) + countTiles(state.bridge) - cityBridgeTiles()); way('🛤️ Koleje', countTiles(state.rail)); way('⚡ Trolej a vedení', wireTiles() + powerUpkeepTiles());
  const ports = state.stations.filter(s => s.port).length, air = state.stations.filter(s => s.air || s.heli).length; if (ports) out.push(['⚓ Přístavy', ports + ' ks', portsMonthCost()]); if (air) out.push(['🛫 Letiště', air + ' ks', airportsMonthCost()]);
  if (state.loan) out.push(['🏦 Úrok z půjčky', 'z ' + state.loan + ' Kč', monthlyInterest()]);
  return out;
}
export const billSum = l => l.reduce((s, q) => s + q[2], 0);
// Běžné hospodaření bez nákupů a staveb: průměr z uzavřených měsíců, nejvýš tří. null = ještě žádný neskončil.
const REGULAR = ['run', 'service', 'infra', 'airport', 'interest', 'crash', 'divOut'].map(k => [k]);
export function trend() { const l = ((state.fin || {}).hist || []).slice(0, 3); return l.length ? Math.round(l.reduce((s, m) => s + sumOf(m, FIN_INCOME) + sumOf(m, REGULAR), 0) / l.length) : null; }
// Za kolik měsíců při tomhle hospodaření dojdou peníze (null = nedojdou).
export function monthsLeft() { const t = trend(); return t === null || t >= 0 || state.money < 0 ? null : Math.floor(state.money / -t); }
// Vozidla, která minulý měsíc prodělala, od nejhoršího.
export const losers = () => state.trucks.filter(k => k.m1 < 0).sort((a, b) => a.m1 - b.m1);
// Uzavření měsíce pro jednotlivá vozidla (economy.js, po stržení provozu): m1 = zisk za skončený měsíc, m0 = celkový zisk na jeho konci, d1 = ujetá pole.
export function closeVehicle(k) { const net = (k.earned || 0) - (k.costs || 0); if (k.m0 !== undefined) k.m1 = net - k.m0; k.m0 = net; k.d1 = k.driven || 0; }
// Včasné varování, dřív než firma spadne do mínusu; nejvýš jednou za čtvrt roku.
export function warnAhead() {
  const n = monthsLeft(); if (n === null || n >= 4 || state.day - (state.firm.warned ?? -999) < 90) return; state.firm.warned = state.day;
  const l = losers(); notify('📉 <b>Firma měsíčně prodělává ' + -trend() + ' Kč.</b> Peníze takhle dojdou ' + (n < 1 ? 'už příští měsíc' : 'asi za ' + n + (n === 1 ? ' měsíc' : ' měsíce')) + ' a po ' + level().red + ' měsících v mínusu firma zkrachuje.' + (l.length ? ' Prodělává vozidel: ' + l.length + '.' : '') + ' Rozpis je v Přehledu → Finance.');
}
