// Hodnocení zastávek: jak dobře se odváží zboží, lidé a pošta (0 až 100 %). Vzor je OpenTTD, čísla jsou upravená pro tuhle hru (NAVRH-hodnoceni.md).
// Zastávka si ho drží zvlášť pro každý druh nákladu: st.rt[náklad] = { t: kroků od poslední nakládky, sp: body za rychlost, w: body za stav a stáří, ship, r: hodnocení }.
// Nad 50 % podnik vyrábí víc a na zastávku chodí víc lidí (100 % = o polovinu), pod 50 % čekající zboží a lidé ubývají. Kde se ještě nikdy nenakládalo, hodnocení není a nic se nemění.
// Letiště lidi navíc nedostávají: jejich výdělek je vyladěný zvlášť (airecon.js, tools/smoke-airbalance.js).
import { B, SIZE, STOP_RATING, PAX_WAIT_MAX, MAIL_WAIT_MAX, CITY, TRUCK_LIFE, DAY_TICKS } from './config.js';
import { state } from './state.js';
import { roomFactor } from './world.js';
import { vehiclesIn } from './eras.js';
import { SOURCE, CS_MAX, currentYear, isNearOf, modelOf, stockCount, truckAge } from './trucks.js';

const sum = o => Object.values(o || {}).reduce((s, n) => s + n, 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const isPool = c => c === 'pax' || c === 'mail';
let served = new WeakMap(), topSpeed = { year: 0, by: {} };   // podnik → nejlepší hodnocení zastávky, která z něj odváží (počítá se každý krok, neukládá se)

// Rychlost se měří vůči tomu, co se v daném roce prodává: v roce 1930 není pomalé auto trest.
function bestSpeed(kind) {
  const y = currentYear(); if (topSpeed.year !== y) topSpeed = { year: y, by: {} };
  return topSpeed.by[kind] ??= Math.max(0, ...vehiclesIn(y, kind).map(m => m.speed));
}
// Vozidlo k na zastávce st právě nakládá náklad c (počítá se, i když tam zrovna nic nečeká).
export function notePickup(st, c, k) {
  if (c === 'fuel') return;   // jaderné palivo se dováží na objednávku
  const m = modelOf(k), best = bestSpeed(m.kind), q = best ? m.speed / best : 1, o = (st.rt = st.rt || {})[c] = st.rt[c] || { r: STOP_RATING.start };
  o.t = 0; o.ship = k.ship ? 1 : 0; o.sp = Math.round(STOP_RATING.speed * clamp((q - 0.4) / 0.6, 0, 1));
  o.w = Math.round(STOP_RATING.state * (0.7 * (k.cond ?? 100) / 100 + 0.3 * clamp(1 - truckAge(k) / TRUCK_LIFE, 0, 1)));
}
// Body podle času od poslední nakládky (v krocích = sekundách); lodě mají čtyřnásobek času.
function freqPoints(o) {
  const t = o.t / (o.ship ? 4 : 1), L = STOP_RATING.often; if (t <= L[0][0]) return L[0][1];
  for (let i = 1; i < L.length; i++) if (t <= L[i][0]) { const [a, p] = L[i - 1], [b, q] = L[i]; return p + (q - p) * (t - a) / (b - a); }
  return 0;
}
const sourcesOf = (st, c) => c === 'wood' ? state.inds.lumber.filter(m => isNearOf(m, B.LUMBER, st)) : SOURCE[c] ? (state.inds[SOURCE[c][0]] || []).filter(m => isNearOf(m, SOURCE[c][1], st)) : [];
const stockOf = (m, c) => c === 'wood' ? state.bw[m.y][m.x] : m[SOURCE[c][2]] || 0;
const takeFrom = (m, c, n) => { if (c === 'wood') state.bw[m.y][m.x] -= n; else m[SOURCE[c][2]] -= n; };
// Jak je zastávka plná (0 až 1): lidé a pošta podle místa na ní, zboží podle skladu podniku a skladu překládky.
function fullness(st, c, src) {
  const f = roomFactor(st);
  if (c === 'mail') return sum(st.mail) / (MAIL_WAIT_MAX * f);
  if (c === 'pax') return Math.max(sum(st.pax) / (PAX_WAIT_MAX * f), sum(st.city) / (CITY.max * f));
  return Math.max(stockCount(st, c) / (CS_MAX * f), ...src.map(m => stockOf(m, c) / STOP_RATING.stock));
}
const waitPoints = q => Math.round(q <= 0.2 ? STOP_RATING.wait : q <= 0.7 ? STOP_RATING.wait * (0.7 - q) / 0.5 : -STOP_RATING.crowd * Math.min(1, (q - 0.7) / 0.3));
// Z čeho se hodnocení skládá: { often, wait, sp, w, to } (to = kam teď míří).
function parts(st, c, o, src) {
  const gone = o.t > STOP_RATING.gone * (o.ship ? 4 : 1), p = { often: Math.round(freqPoints(o)), wait: waitPoints(fullness(st, c, src)), sp: gone ? 0 : o.sp, w: gone ? 0 : o.w };
  p.to = clamp(p.often + p.wait + p.sp + p.w, 0, 100); return p;
}
// Násobek výroby a příchozích lidí pro hodnocení r (bez hodnocení 1).
export const bonus = r => r === undefined ? 1 : 1 + clamp(r - 50, 0, 50) / 100;
export const ratingOf = (st, c) => st.rt && st.rt[c] ? st.rt[c].r : undefined;
export const serviceOf = m => served.get(m);
// Kolik kusů z n se v tomto kroku ztratí (zlomek rozhodne náhoda, aby ubývalo i z malých zásob).
const lost = (n, r) => { if (!(r < 50) || n <= 0) return 0; const q = n * STOP_RATING.loss * (50 - r) / 50, k = Math.floor(q); return Math.min(n, k + (Math.random() < q - k ? 1 : 0)); };
function dropPool(pool, r) { for (let n = lost(sum(pool), r); n > 0; n--) { const id = Object.keys(pool).sort((a, b) => pool[b] - pool[a])[0]; if (!--pool[id]) delete pool[id]; } }

// Jeden ekonomický krok (před výrobou): hodnocení se pomalu posune a tam, kde je pod 50 %, něco ubude.
export function ratingStep() {
  served = new WeakMap(); const all = new Map();
  for (const st of state.stations) for (const c in st.rt || {}) {
    const o = st.rt[c]; if (++o.t > STOP_RATING.forget) { delete st.rt[c]; continue; }
    const src = isPool(c) ? [] : sourcesOf(st, c), d = parts(st, c, o, src).to - o.r;
    o.r = Math.round((o.r + clamp(d, -STOP_RATING.pace, STOP_RATING.pace)) * 100) / 100;
    if (c === 'pax') { if (st.pax) dropPool(st.pax, o.r); if (st.city) dropPool(st.city, o.r); }
    else if (c === 'mail') { if (st.mail) dropPool(st.mail, o.r); }
    else { const l = (st.cs || {})[c]; for (let n = lost(l ? stockCount(st, c) : 0, o.r); n > 0;) { const g = l[0], k = Math.min(n, g.n); g.n -= k; n -= k; if (!g.n) l.shift(); } }
    for (const m of src) if (!(served.get(m) >= o.r)) { served.set(m, o.r); all.set(m, c); }   // podnik se řídí tou nejlepší zastávkou u sebe
  }
  for (const [m, c] of all) { const n = lost(stockOf(m, c), served.get(m)); if (n) takeFrom(m, c, n); }
}

// ---- texty panelů ----
const mark = r => r >= 70 ? '🟢' : r >= 50 ? '🟡' : '🔴', sg = n => (n < 0 ? '−' : '+') + Math.abs(n);
const effect = (r, people, air) => r >= 51 && air ? 'na letišti lidi nepřidává' : r >= 51 ? (people ? 'chodí o ' : 'vyrábí se o ') + Math.round(r - 50) + ' % víc' : r >= 50 ? 'beze změny' : people ? 'část lidí to vzdá' : 'čekající zboží ubývá';
const ago = t => { const d = Math.floor(t / DAY_TICKS); return d < 1 ? 'dnes' : 'před ' + d + (d === 1 ? ' dnem' : ' dny'); };
export function ratingLines(st, nameOf) {
  return Object.keys(st.rt || {}).map(c => {
    const o = st.rt[c], p = parts(st, c, o, isPool(c) ? [] : sourcesOf(st, c)), r = Math.round(o.r), trend = p.to > o.r + 1 ? ' ↗' : p.to < o.r - 1 ? ' ↘' : '';
    return '<b>Hodnocení, ' + nameOf(c) + ':</b> ' + mark(r) + ' ' + r + ' %' + trend + ' – ' + effect(r, isPool(c), st.air) + ' <small>(nakládka ' + ago(o.t) + ' ' + sg(p.often) + ', čekající ' + sg(p.wait) + ', rychlost ' + sg(p.sp) + ', stav vozidla ' + sg(p.w) + ')</small>';
  });
}
export const serviceLine = m => { const r = served.get(m); return r === undefined ? [] : ['<b>Odvoz:</b> ' + mark(Math.round(r)) + ' hodnocení zastávky ' + Math.round(r) + ' % – ' + effect(Math.round(r), false)]; };
