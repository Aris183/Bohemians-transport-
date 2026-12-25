// Účetní kniha firmy (jako přehled financí v OpenTTD): každý příjem a výdaj se zapíše do kategorie za aktuální měsíc.
// Příjmy jsou kladné, výdaje záporné. Simulace jen volá book(); nic dalšího o obrazovce neví.
import { state } from './state.js';

export const FIN_INCOME = [['wood', '🪵 Dřevo'], ['planks', '🚛 Prkna'], ['coal', '⚫ Uhlí'], ['stone', '🪨 Kámen'], ['sand', '🏖️ Písek'], ['bricks', '🧱 Cihly'], ['grain', '🌾 Obilí'], ['food', '🍞 Jídlo'], ['ore', '🟤 Ruda'], ['steel', '🔩 Ocel'], ['goods', '📦 Výrobky'], ['water', '💧 Voda'], ['hops', '🌿 Chmel'], ['beer', '🍺 Pivo'], ['wine', '🍷 Víno'], ['jobs', '📦 Zakázky'], ['pax', '🚌 Cestující'], ['city', '🚏 Městská doprava'], ['mail', '✉️ Pošta'], ['fuel', '☢️ Jaderné palivo'], ['power', '⚡ Prodej elektřiny'], ['sale', '💰 Prodej vozidel'], ['scrap', '♻️ Výkup železa (bourání)'], ['divIn', '🏢 Dividendy z podílů'], ['stakeSell', '🏢 Prodej podílů']];
export const FIN_EXPENSE = [['run', '🚚 Provoz vozidel'], ['service', '🔧 Servis vozidel'], ['infra', '🛣️ Údržba cest a kolejí'], ['airport', '✈️ Údržba letišť'], ['interest', '🏦 Úroky z půjčky'], ['vehicles', '🛒 Nákup vozidel'], ['build', '🏗️ Stavby a terén'], ['crash', '💥 Pokuty za srážky'], ['divOut', '🏢 Podíl konkurence na zisku'], ['stakeBuy', '🏢 Nákup podílů']];
export const newFin = () => ({ cur: {}, hist: [], total: {} });   // cur = běžný měsíc, hist = uzavřené měsíce (nejnovější první), total = od začátku hry
export const HIST_MONTHS = 12;

export function book(cat, amount) {
  if (!amount) return;
  const f = state.fin || (state.fin = newFin());
  f.cur[cat] = (f.cur[cat] || 0) + amount; f.total[cat] = (f.total[cat] || 0) + amount;
}
// Uzavře běžný měsíc (volá se jednou za měsíc po všech platbách).
export function closeMonth() {
  const f = state.fin || (state.fin = newFin());
  f.hist.unshift(f.cur); f.hist.length = Math.min(f.hist.length, HIST_MONTHS); f.cur = {};
}
export const sumOf = (rec, rows) => rows.reduce((s, [k]) => s + (rec[k] || 0), 0);
