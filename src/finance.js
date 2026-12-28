// Účetní kniha firmy (jako přehled financí v OpenTTD): každý příjem a výdaj se zapíše do kategorie za aktuální měsíc.
// Příjmy jsou kladné, výdaje záporné. Simulace jen volá book(); nic dalšího o obrazovce neví.
import { state } from './state.js';

export const FIN_INCOME = [['wood', '🪵 Dřevo'], ['planks', '🚛 Prkna'], ['coal', '⚫ Uhlí'], ['stone', '🪨 Kámen'], ['sand', '🏖️ Písek'], ['bricks', '🧱 Cihly'], ['grain', '🌾 Obilí'], ['food', '🍞 Jídlo'], ['ore', '🟤 Ruda'], ['steel', '🔩 Ocel'], ['goods', '📦 Výrobky'], ['water', '💧 Voda'], ['hops', '🌿 Chmel'], ['beer', '🍺 Pivo'], ['wine', '🍷 Víno'], ['jobs', '📦 Zakázky'], ['story', '📖 Odměny za úkoly'], ['subs', '🚂 Dotace'], ['pax', '🚌 Cestující'], ['city', '🚏 Městská doprava'], ['mail', '✉️ Pošta'], ['fuel', '☢️ Jaderné palivo'], ['power', '⚡ Prodej elektřiny'], ['sale', '💰 Prodej vozidel'], ['scrap', '♻️ Výkup železa (bourání)'], ['divIn', '🏢 Dividendy z podílů'], ['stakeSell', '🏢 Prodej podílů']];
export const FIN_EXPENSE = [['run', '🚚 Provoz vozidel'], ['service', '🔧 Servis vozidel'], ['infra', '🛣️ Údržba cest a kolejí'], ['airport', '✈️ Údržba letišť'], ['interest', '🏦 Úroky z půjčky'], ['vehicles', '🛒 Nákup vozidel'], ['build', '🏗️ Stavby a terén'], ['crash', '💥 Pokuty za srážky'], ['sabot', '🧨 Nálože a pokuty za ně'], ['divOut', '🏢 Podíl konkurence na zisku'], ['stakeBuy', '🏢 Nákup podílů']];
export const newFin = () => ({ cur: {}, hist: [], total: {} });   // cur = běžný měsíc, hist = uzavřené měsíce (nejnovější první), total = od začátku hry
export const HIST_MONTHS = 12;

export function book(cat, amount) {
  if (!amount || state.asCo) return;   // stavba soupeře (owner.js) do účetnictví hráče nepatří
  const f = state.fin || (state.fin = newFin());
  f.cur[cat] = (f.cur[cat] || 0) + amount; f.total[cat] = (f.total[cat] || 0) + amount;
}
// Rozpis součtového řádku (z čeho se skládá provoz a údržba): řádky se jen ukazují pod ním, do součtů se nepočítají. Starší měsíce je nemají.
export const DETAIL = { run: [['rTrain', '🚂 vlaky'], ['rBus', '🚌 autobusy'], ['rRoad', '🚚 auta'], ['rAir', '✈️ letadla a vrtulníky'], ['rShip', '🚢 lodě']], infra: [['iRoad', '🛣️ silnice a mosty'], ['iRail', '🛤️ koleje'], ['iWire', '⚡ trolej a vedení'], ['iPort', '⚓ přístavy a zdymadla']] };
// Roční součty (TTD má v přehledu taky roky): [{ y, rec }], nejnovější první. Starší hra je nemá, první se poskládá z uložených měsíců.
export const KEEP_YEARS = 10, bookYear = day => state.startYear + Math.floor(day / 360);
const add = (a, b) => { for (const k in b) a[k] = (a[k] || 0) + b[k]; return a; };
function yearsOf(f) {
  if (!f.years) { f.years = []; f.hist.forEach((m, i) => { const y = bookYear(state.day - 1 - i * 30 - (state.day % 30)), o = f.years.find(q => q.y === y); if (y < state.startYear) return; if (o) add(o.rec, m); else f.years.push({ y, rec: add({}, m) }); }); }
  return f.years;
}
// Poslední tři roky včetně běžného: [{ y, rec }].
export function lastYears() { const f = state.fin || newFin(), l = yearsOf(f), y = bookYear(state.day); return [0, 1, 2].map(i => ({ y: y - i, rec: add(add({}, (l.find(q => q.y === y - i) || { rec: {} }).rec), i ? {} : f.cur) })); }
// Uzavře běžný měsíc (volá se jednou za měsíc po všech platbách).
export function closeMonth() {
  const f = state.fin || (state.fin = newFin());
  const l = yearsOf(f), y = bookYear(state.day - 1), o = l.find(q => q.y === y); if (o) add(o.rec, f.cur); else l.unshift({ y, rec: add({}, f.cur) }); l.length = Math.min(l.length, KEEP_YEARS);
  f.hist.unshift(f.cur); f.hist.length = Math.min(f.hist.length, HIST_MONTHS); f.cur = {};
}
export const sumOf = (rec, rows) => rows.reduce((s, [k]) => s + (rec[k] || 0), 0);
