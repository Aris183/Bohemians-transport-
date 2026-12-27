// Hospodaření letišť a heliportů: jízdné, údržba, měsíční výsledek každého letiště a rady, proč prodělává. Simulace, nezná obrazovku.
// Poměry údržby jsou podle OpenTTD (placená infrastruktura): malé letiště 7, dopravní heliport 7, mezinárodní letiště 42, největší 72 dílů. Čísla ladí tools/measure-economy.js (volba air) a hlídá tools/smoke-airbalance.js.
//
// Výsledky letiště: st.bk = [[jízdné, provoz letadel, údržba], …] po měsících, nejnovější první, nejvýš 12; st.inc = jízdné v tomto měsíci (z každého letu polovina odletovému a polovina příletovému letišti).
import { lockList } from './locks.js';
import { czk } from './currency.js';
import { SHIP, AIR, HELI, RATE, COST, STATION_TYPES, priceOf } from './config.js';
import { state, notify } from './state.js';
import { running, truckMonthCost } from './economy.js';
import { catchment, paxPerMonth, townReach } from './passengers.js';

const flies = st => st.air || st.heli, sizeKey = o => o.heli ? 'heli' : o.big ? 'big' : 'small';
// Jízdné za jednoho cestujícího (kus pošty) na vzdálenost dist. Letadlo má vyšší nástupní částku a nižší sazbu za pole, ať se vyplatí i střední trasa a dlouhá nezbohatne sama.
export function airFare(k, dist) {
  if (k.heli) return k.cargo === 'mail' ? (RATE.mailBase + RATE.mailTile * dist) * HELI.mailFare : (RATE.paxBase + RATE.paxTile * dist) * HELI.fare;
  return RATE.paxBase * AIR.fareBase + RATE.paxTile * AIR.fareTile * dist;
}
// Měsíční údržba letiště (nebo typu stavby ze STATION_TYPES). Počítá se v „polích silnice“, takže na ni platí Provozní náklady i inflace.
export const airportUpkeep = o => priceOf(Math.round(AIR.upkeep[sizeKey(o)] / 10 * running().road));
export const airportsMonthCost = () => state.stations.reduce((a, st) => a + (flies(st) ? airportUpkeep(st) : 0), 0);

// Přístav: malá pevná údržba nábřeží a jeřábu, ve stejných jednotkách jako letiště.
export const portUpkeep = () => priceOf(Math.round(SHIP.upkeep / 10 * running().road));
// Zdymadla (locks.js) stojí malou měsíční údržbu.
export const lockUpkeep = () => priceOf(Math.round(SHIP.lock / 10 * running().road)), locksMonthCost = () => lockList().length * lockUpkeep();
export const portsMonthCost = () => state.stations.filter(st => st.port).length * portUpkeep();

// Letadlo nebo vrtulník k právě vydělal gain na trase z letiště na poli from do st.
export function noteFlight(k, st, from, gain) {
  const a = from && state.stations.find(s => flies(s) && s.x === from.x && s.y === from.y);
  [a, st].forEach(s => { if (s) s.inc = (s.inc || 0) + gain / 2; });
}
// Konec měsíce: zaplatí údržbu všech letišť (vrací celkem) a zapíše výsledek každého. Volá economy.js před vynulováním ujetých polí.
export function closeAirMonth() {
  const run = new Map();
  state.trucks.forEach(k => { if (!k.air && !k.heli) return; const ids = [...new Set((k.orders || []).map(o => o.id))]; ids.forEach(id => run.set(id, (run.get(id) || 0) + truckMonthCost(k) / ids.length)); });
  state.stations.forEach(st => { if (!flies(st)) return; st.bk = [[Math.round(st.inc || 0), Math.round(run.get(st.id) || 0), airportUpkeep(st)], ...(st.bk || [])].slice(0, 12); st.inc = 0; });
  return airportsMonthCost();
}
// Součet posledních měsíců: { n, inc, run, up, net }.
export function airportYear(st) { const b = st.bk || [], s = i => b.reduce((a, q) => a + q[i], 0); return { n: b.length, inc: s(0), run: s(1), up: s(2), net: s(0) - s(1) - s(2) }; }

const kc = v => Math.round(v).toLocaleString('cs-CZ') + ' ' + czk(), MID = 40;   // MID = délka střední trasy pro odhad
const estimate = c => paxPerMonth(c) * (RATE.paxBase * AIR.fareBase + RATE.paxTile * AIR.fareTile * MID);
// Řádky panelu letiště: údržba proti výdělku a proč prodělává.
export function airportBooks(st) {
  const y = airportYear(st), c = townReach(st), up = airportUpkeep(st), out = ['<b>Údržba:</b> ' + kc(up) + ' měsíčně'];
  if (!y.n) return [...out, 'Výsledek se ukáže na konci měsíce.'];
  const [i, r, u] = st.bk[0], used = state.trucks.some(k => (k.air || k.heli) && k.out && (k.orders || []).some(o => o.id === st.id));
  out.push('<b>Minulý měsíc:</b> jízdné ' + kc(i) + ' − provoz ' + kc(r) + ' − údržba ' + kc(u), '<b>Za ' + (y.n === 1 ? 'měsíc' : y.n < 5 ? y.n + ' měsíce' : y.n + ' měsíců') + ':</b> <b class="' + (y.net < 0 ? 'neg' : 'pos') + '">' + (y.net < 0 ? 'prodělává ' : 'vydělává ') + kc(Math.abs(y.net)) + '</b>');
  if (y.net < 0) out.push('<small>' + (!used ? 'Nic odtud nelétá, platí se jen údržba.' : estimate(c) < up * 1.5 ? 'V dosahu bydlí jen ' + c.pop + ' lidí, na tuto údržbu je to málo.' + (st.big ? ' Pro malé město stačí malé letiště.' : st.heli ? '' : ' Vyplatí se až s růstem města.') : y.inc < y.run ? 'Letadla létají poloprázdná nebo krátkou trasu. Zkus menší letadlo nebo vzdálenější město.' : 'Lidí je tu dost: pomůže další letadlo nebo delší trasa.') + '</small>');
  return out;
}
// Poznámka k náhledu a po postavení: údržba, případně varování, že se letiště tady nejspíš neuživí (stavbě nebrání).
export function airportAdvice(mode, x, y) {
  const ty = STATION_TYPES[mode], c = catchment(x, y, ty.size, ty.sizeH || ty.size, AIR.reach[sizeKey(ty)]), up = airportUpkeep(ty), est = estimate(c) * (ty.heli ? 0.8 : 1);
  return ' Údržba <b>' + kc(up) + ' měsíčně</b>.' + (up && est < up * 1.5 ? ' ⚠️ <b>Tady nejspíš prodělá:</b> zdejší lidé zaplatí měsíčně nejvýš asi ' + kc(est) + (ty.big ? '. Pro malé město stačí malé letiště.' : '.') : '');
}
// Starší hra: letiště v ní ještě nemají záznam výsledků (bk). Hráč se jednou dozví, že se odteď platí údržba.
export function tellOldGame() {
  const old = state.stations.filter(st => flies(st) && !st.bk); if (!old.length) return;
  old.forEach(st => { st.bk = []; });
  notify('✈️ <b>Letiště teď stojí měsíční údržbu.</b> Tvoje letiště (' + old.length + ') budou stát celkem <b>' + kc(airportsMonthCost()) + ' měsíčně</b>. Výsledek každého uvidíš klepnutím na něj. Do malých měst se nově hodí malá letadla.');
}
