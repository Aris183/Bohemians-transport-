// Firma a město: bourání městských ulic, reklamní kampaně a dotace na domy. Pravidla a texty, nezná obrazovku (tlačítka jsou v townui.js). Hodnocení, stromy a úplatek jsou v rating.js, čísla v config.js (RATING, TOWN_COST, ADS, FUND).
// Vše se ukládá u města: t.ad = { lv, to: do kterého dne } kampaň, t.fund = { n: zbývá domů, next: den dalšího }, t.lost = [{ x, y, d }] zbourané ulice, t.razed = { d: začátek období, n: polí }.
import { ownLand } from './land.js';
import { smoothStreets } from './raillinks.js';
import { czk } from './currency.js';
import { ADS, FUND, N, RATING, T, TOWN_COST } from './config.js';
import { state, notify } from './state.js';
import { inMap, roadSlopeOk } from './world.js';
import { change, ratingName, ratingOf } from './rating.js';

export const months = d => d / 30 + (d < 150 ? ' měsíce' : ' měsíců');
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// ---- městské ulice ----
// Komu ulice patří: město, kterému je nejblíž (počítáno od okraje).
export const townOfStreet = (x, y) => state.towns.reduce((a, t) => { const d = Math.hypot(t.x - x, t.y - y) - t.r; return !a || d < a.d ? { t, d } : a; }, null)?.t || null;
const razedNow = t => (t.razed && state.day - t.razed.d < RATING.streetDays ? t.razed.n : 0);
// Smí se ulice zbourat? ahead = kolik polí téhož tahu už prošlo (náhled i stavba počítají stejně).
export function streetDemolition(x, y, ahead = 0) {
  const t = townOfStreet(x, y); if (!t) return { ok: true, t: null };
  const r = ratingOf(t) - ahead * RATING.street, n = '<b>' + t.name + '</b>';
  if (r < RATING.streetMin) return { ok: false, msg: n + ' ti ulici zbourat nedovolí. Hodnocení firmy je <b>' + ratingName(t) + '</b> (' + Math.round(r) + '), nejmíň musí být ' + RATING.streetMin + '. Zlepšíš ho dopravou, stromy nebo dotací (klepni na dům).' };
  if (razedNow(t) + ahead >= RATING.streetMax) return { ok: false, msg: n + ' povolí zbourat nejvýš <b>' + RATING.streetMax + ' polí ulic za ' + months(RATING.streetDays) + '</b>. Další až za ' + Math.max(1, t.razed ? t.razed.d + RATING.streetDays - state.day : RATING.streetDays) + ' dní.' };
  return { ok: true, t };
}
// Ulice právě zmizela z mapy.
export function streetGone(x, y) {
  const t = townOfStreet(x, y); if (!t) return '';
  const n = razedNow(t); t.razed = { d: n ? t.razed.d : state.day, n: n + 1 }; change(t, -RATING.street);
  t.lost = (t.lost || []).filter(q => q.x !== x || q.y !== y); t.lost.push({ x, y, d: state.day }); return ' Hodnocení v <b>' + t.name + '</b>: ' + ratingName(t) + ' (' + ratingOf(t) + ').';
}
const free = (x, y) => !ownLand(x, y) && state.map[y][x] !== T.WATER && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.pline[y][x];
// Jednou za měsíc: po RATING.mend dnech město obnoví ulici, která spojovala dvě jiné (nejvýš jednu měsíčně). Slepý konec a místo, kde hráč něco postavil, nechá být.
function mendStreet(t) {
  if (!t.lost) return;
  const i = t.lost.findIndex(q => state.day - q.d >= RATING.mend); if (i < 0) return;
  const [q] = t.lost.splice(i, 1); if (!t.lost.length) delete t.lost;
  const near = SIDES.filter(([dx, dy]) => inMap(q.x + dx, q.y + dy) && (state.road[q.y + dy][q.x + dx] || (t.lost || []).some(o => o.x === q.x + dx && o.y === q.y + dy)));
  if (near.length < 2 || !free(q.x, q.y) || !['x', 'y'].some(a => roadSlopeOk(q.x, q.y, a)) || (state.keepClear[q.y * N + q.x] || 0) > state.day) return;
  if (state.map[q.y][q.x] === T.FOREST) { state.map[q.y][q.x] = T.GRASS; state.stock[q.y][q.x] = 0; }
  state.road[q.y][q.x] = 2; smoothStreets([q]); state.redraw = true; state.trucks.forEach(k => { if (k.out && k.noRoute) k.path = []; });
  if (!t.lost) notify('🚧 <b>' + t.name + '</b> obnovilo zbourané ulice.');
}
export function monthlyTowns() { state.towns.forEach(t => { mendStreet(t); if (t.ad && t.ad.to <= state.day) { notify('📣 Reklama v <b>' + t.name + '</b> skončila.'); delete t.ad; } }); }

// ---- reklamní kampaň ----
export const adCost = (t, lv) => TOWN_COST[ADS[lv].cost] * (t.kind + 1);
export const adOf = t => (t && t.ad && t.ad.to > state.day ? ADS[t.ad.lv] : null);
const adReaches = (a, t, st) => Math.hypot(st.x - t.x, st.y - t.y) <= a.reach;
// Kolikrát víc lidí a pošty přijde na hráčovu zastávku st ve městě t.
export function adBoost(t, st) { const a = adOf(t); return a && adReaches(a, t, st) ? 1 + a.more : 1; }
// Jaký díl zákazníků, které by konkurence hráči vzala mezi městy a a b, si kampaň vezme zpátky (0 až 1).
export const adShield = (a, b) => { const p = adOf(a), q = adOf(b); return p || q ? Math.max(p ? p.shield : 0, q ? q.shield : 0) : 0; };
export const adStops = (t, lv) => state.stations.filter(s => !s.co && s.town === t.id && (s.kind === 'pax' || s.kind === 'rail') && adReaches(ADS[lv], t, s)).length;
export const adEffect = lv => { const a = ADS[lv]; return '+' + Math.round(a.more * 100) + ' % lidí a pošty na tvých zastávkách do ' + a.reach + ' polí od středu, ' + months(a.days) + (state.rivals ? ', konkurenci vezme ' + Math.round(a.shield * 100) + ' % zákazníků, které ti přebírá' : ''); };
export function advertise(t, lv) {
  const c = adCost(t, lv), n = '<b>' + t.name + '</b>', cur = adOf(t), a = ADS[lv];
  if (cur && ADS.indexOf(cur) >= lv) return { msg: 'V ' + n + ' už běží ' + cur.name + ' kampaň, ještě ' + (t.ad.to - state.day) + ' dní.' };
  if (!adStops(t, lv)) return { msg: 'V ' + n + ' nemáš do ' + a.reach + ' polí od středu žádnou osobní zastávku ani nádraží, reklama by nikoho nepřivedla.' };
  if (state.money < c) return { msg: 'Na kampaň chybí peníze (' + c + ' ' + czk() + ').' };
  t.ad = { lv, to: state.day + a.days }; return { cost: c, msg: '📣 V ' + n + ' běží <b>' + a.name + ' kampaň</b>: ' + adEffect(lv) + '.' };
}

// ---- dotace na nové domy ----
export const fundCost = t => Math.round(TOWN_COST.fund * (1 + t.kind / 2));
export const FUND_EFFECT = 'během ' + FUND.steps * FUND.gap / 30 + ' měsíců až ' + FUND.steps + ' nových nebo větších domů a +' + FUND.rate + ' hodnocení';
export function fundTown(t) {
  const c = fundCost(t), n = '<b>' + t.name + '</b>';
  if (t.fund) return { msg: 'V ' + n + ' se z tvojí dotace ještě staví (zbývá ' + t.fund.n + ').' };
  if (state.money < c) return { msg: 'Na dotaci chybí peníze (' + c + ' ' + czk() + ').' };
  t.fund = { n: FUND.steps, next: state.day + FUND.gap }; change(t, FUND.rate, RATING.bribeTop);
  return { cost: c, msg: '🏗️ ' + n + ' děkuje za dotaci: ' + FUND_EFFECT + '. Hodnocení: ' + ratingName(t) + ' (' + ratingOf(t) + ').' };
}
// Denně z growth.js: grow(t) = jeden krok růstu (true, když se něco postavilo).
export function fundStep(t, grow) {
  const f = t.fund; if (!f || state.day < f.next) return;
  grow(t); f.next = state.day + FUND.gap; if (--f.n <= 0) delete t.fund;
}
// Co ve městě právě běží (řádky do panelu domu).
export function townWorks(t) {
  const a = adOf(t), out = [];
  if (a) out.push('📣 <b>Reklama:</b> ' + a.name + ', ještě ' + (t.ad.to - state.day) + ' dní');
  if (t.fund) out.push('🏗️ <b>Dotace:</b> zbývá postavit ' + t.fund.n);
  return out;
}
