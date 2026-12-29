// Cestující: domy v dosahu osobní zastávky posílají na zastávku lidi, kteří chtějí do jiného města.
// Na zastávce čekají podle cíle (st.pax = { číslo města: počet }). Odvezou je autobusy (trucks.js).
// Kam chtějí: do ostatních měst, víc do velkých a blízkých (váha = obyvatelé / vzdálenost²).
import { AIR, NEAR, B, DAY_TICKS, PAX_PER_POP, PAX_WAIT_MAX, MAIL_PER_POP, MAIL_WAIT_MAX } from './config.js';
import { state } from './state.js';
import { inMap, stW, stH, boxOf, roomFactor } from './world.js';
import { housePop } from './towns.js';
import { adBoost } from './townwork.js';
import { castles } from './sights.js';
import { asPlace, castleHome, castleOf, touristStep } from './castles.js';
import { rivalTakes, rivalOverflow, rivalPart } from './rivals.js';
import { bonus, ratingOf } from './stoprating.js';
import { dailyCity } from './mhd.js';

export const townById = id => id < 0 ? (c => c ? asPlace(c) : null)(castles().find(c => c.id === -id)) : state.towns.find(t => t.id === id) || null;   // záporné číslo = hrad (castles.js)

// Domy v dosahu NEAR polí od zastávky (x, y) velikosti s. Vrací { houses, pop, town }:
// town = číslo města, které má v dosahu nejvíc obyvatel (null = v dosahu nejsou domy).
export function catchment(x, y, s, h = s, R = NEAR) {
  const cs = castleOf(x, y, s, h, R); if (cs && cs.d <= 1) return { houses: 0, pop: 0, town: -cs.c.id };   // zastávka hned u hradu patří hradu
  let houses = 0, pop = 0, town = null, best = 0; const per = {};
  for (let b = y - R; b < y + h + R; b++) for (let a = x - R; a < x + s + R; a++) {
    if (!inMap(a, b) || state.bld[b][a] !== B.HOUSE) continue;
    const v = state.house[b][a], type = v % 8, id = Math.floor(v / 8);
    if (type === 5) continue;   // v kostele nikdo nebydlí
    const p = housePop(a, b, type); houses++; pop += p; per[id] = (per[id] || 0) + p;
  }
  for (const id in per) if (per[id] > best) { best = per[id]; town = +id; }
  if (town === null && cs) town = -cs.c.id;   // bez domů v dosahu patří zastávka hradu
  return { houses, pop, town };
}
// Totéž pro postavenou zastávku; na letiště se chodí z větší dálky.
export const reachOf = st => st.air ? st.big ? AIR.reach.big : AIR.reach.small : NEAR;
export const townReach = st => { const q = boxOf(st); return catchment(q.x, q.y, q.w, q.h, reachOf(st)); };
// Kolik cestujících měsíčně zastávka (přibližně) dostane.
export const paxPerMonth = c => Math.round(c.pop / PAX_PER_POP * DAY_TICKS);   // měsíc má DAY_TICKS× víc ekonomických kroků
export const waitingTotal = (st, pool = 'pax') => Object.values(st[pool] || {}).reduce((s, n) => s + n, 0);
// Dva druhy „nákladu“ měst, který čeká na osobních zastávkách podle cílového města: cestující a pošta.
export const POOLS = { pax: { per: PAX_PER_POP, max: PAX_WAIT_MAX, acc: 'paxAcc' }, mail: { per: MAIL_PER_POP, max: MAIL_WAIT_MAX, acc: 'mailAcc' } };

// Cílová města pro cestující z města home s váhami (velká a blízká města víc).
function destinations(home, served) {   // jen města z množiny served, v pořadí seznamu měst
  return state.towns.filter(t => t.id !== home.id && served.has(t.id)).map(t => ({ id: t.id, w: t.pop / Math.max(8, Math.hypot(t.x - home.x, t.y - home.y)) ** 2 }));
}

// Která města jsou ze zastávky st obsluhovaná: některé vozidlo (autobus, poštovní auto, vlak) má v trase st a zároveň zastávku v tom městě.
// Lidé (pošta) chtějí jen tam, kam něco jezdí; jinak by čekali věčně a zaplnili zastávku těm, které autobus odveze.
// near(st) = domy v dosahu zastávky, lines = vozidla podle zastávky (připraví dailyPassengers jednou za krok, domy ani trasy se během něj nemění).
function servedTowns(st, pool, near, lines) {
  const out = new Set();
  (lines.get(st.id) || []).forEach(k => {
    const ok = k.type === 'train' || (pool === 'pax' ? k.type === 'bus' : k.type !== 'bus' && k.cargo === 'mail');
    if (!ok || k.orders.every(o => o.id !== st.id || o.nl)) return;
    k.orders.forEach(o => { const t = !o.nu && lines.stop(o.id); if (t && t.id !== st.id) { const id = near(t).town; if (id !== null && id !== undefined) out.add(id); } });
  });
  return out;
}
// Jednou za den: na každou osobní zastávku přijdou noví cestující. Na plnou zastávku (PAX_WAIT_MAX) už další nepřijdou.
export function dailyPassengers() {
  const reach = new Map(), near = st => { let c = reach.get(st); if (!c) reach.set(st, c = townReach(st)); return c; };
  const lines = new Map(), stops = new Map(state.stations.map(s => [s.id, s])); lines.stop = id => stops.get(id);
  state.trucks.forEach(k => new Set((k.orders || []).map(o => o.id)).forEach(id => { const l = lines.get(id); if (l) l.push(k); else lines.set(id, [k]); }));
  state.stations.forEach(st => {
    if (st.kind !== 'pax' && st.kind !== 'rail') return;   // osobní zastávky a nádraží
    const c = near(st);
    st.town = c.town;   // město zastávky (pro panel a pro autobusy)
    st.pax = st.pax || {}; st.mail = st.mail || {};
    if (c.town < 0) { const h = castles().find(q => q.id === -c.town); st.mail = {}; if (h) castleHome(st, h, servedTowns(st, 'pax', near, lines), PAX_WAIT_MAX * roomFactor(st)); return; }
    const home = townById(c.town);
    if (!home || state.towns.length < 2) return;
    const boost = adBoost(home, st);   // reklama ve městě přivede víc lidí i pošty
    Object.entries(POOLS).forEach(([pool, P]) => {
      const served = servedTowns(st, pool, near, lines), list = destinations(home, served), dest = st.co ? list.map(d => ({ id: d.id, w: d.w * rivalPart(st.co, home.id, d.id) })) : list, sum = dest.reduce((q, d) => q + d.w, 0);   // na zastávku soupeře přijde jen jeho díl lidí
      for (const id of Object.keys(st[pool])) if (!served.has(+id)) delete st[pool][id];   // kam nic nejezdí, tam nikdo nečeká (uvolní se místo na zastávce)
      if (!sum) return;
      st[P.acc] = (st[P.acc] || 0) + c.pop / P.per / 30 * boost * (st.air ? 1 : bonus(ratingOf(st, pool))) * (st.co ? sum / list.reduce((q, d) => q + d.w, 0) : 1);
      let n = Math.floor(st[P.acc]); if (!n) return;
      const asked = n, rival = !st.co && pool === 'pax' && !!state.rivals; st[P.acc] -= n; n = Math.min(n, P.max * roomFactor(st) - waitingTotal(st, pool)); if (rival) rivalOverflow(home.id, dest, sum, asked - Math.max(0, n));
      for (; n > 0; n--) {   // každý cestující (kus pošty) si vylosuje cíl podle vah
        let r = Math.random() * sum, d = 0;
        while (d < dest.length - 1 && r >= dest[d].w) { r -= dest[d].w; d++; }
        if (rival && rivalTakes(home.id, dest[d].id)) continue;   // jede s konkurencí
        st[pool][dest[d].id] = (st[pool][dest[d].id] || 0) + 1;
      }
    });
  });
  dailyCity(near, lines.stop);   // cesty po městě (mhd.js)
  if (castles().length) { const all = state.stations.filter(st => !st.co && (st.kind === 'pax' || st.kind === 'rail') && near(st).town > 0).map(st => ({ st, pop: near(st).pop, town: near(st).town, to: servedTowns(st, 'pax', near, lines) })); touristStep(c => all.filter(q => q.town !== c.town && q.to.has(-c.id)), st => PAX_WAIT_MAX * roomFactor(st)); }
}
// Popis čekajících pro panel: „45 – Tábor 20, Písek 15, jinam 10“ (jména měst se neskloňují).
export function waitingText(st, pool = 'pax') {
  const total = waitingTotal(st, pool), max = POOLS[pool].max * roomFactor(st);
  if (!total) return '0';
  const list = Object.entries(st[pool]).sort((a, b) => b[1] - a[1]), top = list.slice(0, 3), rest = total - top.reduce((s, e) => s + e[1], 0);
  return total + (total >= max ? ' (plno)' : '') + ' – ' + top.map(([id, n]) => (townById(+id) || { name: '?' }).name + ' ' + n).join(', ') + (rest ? ', jinam ' + rest : '');
}
