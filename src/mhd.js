// Městská doprava: cesty mezi dvěma osobními zastávkami téhož města, které spojuje stejný autobus.
// Na zastávce čekají zvlášť (st.city = { číslo cílové zastávky: počet }), takže nezabírají místo lidem do jiných měst (st.pax). V autobuse jsou skupiny k.city = [{ to, n, x, y, t }]
// (kam jedou, kolik jich je, kde nastoupili a kdy), k.load je počítá dohromady s ostatními. Jezdí se jen přímo: kdo nastoupí, vystoupí ve své zastávce, nepřestupuje.
import { bonus, ratingOf } from './stoprating.js';
import { CITY, NEAR, PAX_MIN_FACTOR, PAX_ONTIME_DAYS, PAX_ONTIME_SPEED, DAY_TICKS, RATE } from './config.js';
import { state } from './state.js';
import { stW, stH, roomFactor } from './world.js';
import { noteTown } from './growth.js';
import { adBoost } from './townwork.js';

export const roadStop = st => !!st && st.kind === 'pax' && !st.rail && !st.air && !st.heli;   // osobní zastávka pro autobusy
export const cityBus = k => k.type === 'bus' && !k.air && !k.heli && !k.ship;
export const cityDist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
// Jak velká část dosahu menší zastávky leží i v dosahu druhé (0 až 1).
export function overlap(a, b) {
  const span = (p, w, q, v) => Math.max(0, Math.min(p + w, q + v) - Math.max(p, q)), R = 2 * NEAR, aw = stW(a) + R, ah = stH(a) + R, bw = stW(b) + R, bh = stH(b) + R;
  return span(a.x, aw, b.x, bw) * span(a.y, ah, b.y, bh) / Math.min(aw * ah, bw * bh);
}
// Má smysl jet mezi nimi autobusem? Zastávky kousek od sebe si lidé obejdou pěšky.
export const cityPair = (a, b) => a !== b && cityDist(a, b) >= CITY.minDist && overlap(a, b) < CITY.overlap;
export const cityFare = d => RATE.cityBase + RATE.cityTile * d;

// Zastávky, kam vozidlo z i-tého příkazu trasy (list = zastávky v pořadí) dojede, aniž opustí město nebo se vrátí na stejné místo. all = i přes návrat (pro lidi, kteří už sedí uvnitř).
// list.shut = pořadí zastávek, kde se podle trasy nevystupuje.
function ahead(list, i, townOf, all) {
  const out = [], s = list[i], n = list.length; if (!roadStop(s)) return out; const town = townOf(s); if (!(town >= 0) || town === null) return out;
  for (let j = 1; j < n; j++) { const t = list[(i + j) % n]; if (t === s) { if (out.length && !all) break; continue; } if (!roadStop(t) || townOf(t) !== town) break; if (!out.includes(t) && !list.shut.has((i + j) % n)) out.push(t); }
  return out;
}
// Zastávky trasy v pořadí (bez příkazů do depa); shut = kde se nevystupuje, mute = kde se nenastupuje.
function routeOf(k, stop) { const l = []; l.shut = new Set(); l.mute = new Set(); for (const o of k.orders || []) { const s = !o.dep && stop(o.id); if (!s) continue; if (o.nu) l.shut.add(l.length); if (o.nl) l.mute.add(l.length); l.push(s); } return l; }
const placeOf = (k, i, stop) => (k.orders || []).slice(0, i).filter(o => !o.dep && stop(o.id)).length;   // pořadí příkazu i mezi zastávkami

// ---- kolik lidí chce jet (volá passengers.js jednou za krok) ----
// near(st) = domy v dosahu, stop(id) = zastávka. Vrací mapu: zastávka → seznam zastávek, kam z ní po městě něco jezdí.
export function cityLinks(near, stop) {
  const out = new Map(), town = st => near(st).town;
  for (const k of state.trucks) if (cityBus(k) && (k.orders || []).length > 1) {
    const l = routeOf(k, stop); l.forEach((s, i) => { if (!l.mute.has(i)) for (const t of ahead(l, i, town)) if (cityPair(s, t)) { let q = out.get(s); if (!q) out.set(s, q = new Set()); q.add(t); } });
  }
  return out;
}
// Díl obyvatel, který připadne na zastávku: o domy v dosahu víc zastávek se zastávky dělí, takže přidáním další hned vedle lidé nepřibudou.
function shareOf(st, all, near) { let s = 1; for (const q of all) if (q !== st && near(q).town === near(st).town) s += overlap(st, q); return 1 / s; }
export function dailyCity(near, stop) {
  const links = cityLinks(near, stop), used = new Set(links.keys()); for (const l of links.values()) l.forEach(t => used.add(t));
  const pop = new Map(); for (const s of used) pop.set(s, near(s).pop * shareOf(s, used, near));
  for (const st of state.stations) {
    const l = links.get(st); if (!l) { delete st.city; delete st.cityAcc; delete st.cityRate; continue; }   // kam nic nejezdí, tam nikdo nečeká
    const c = st.city = st.city || {}; for (const id of Object.keys(c)) if (![...l].some(t => t.id === +id)) delete c[id];
    const dest = [...l].map(t => ({ id: t.id, w: pop.get(t) * (1 - overlap(st, t)) * Math.min(1, (cityDist(st, t) - 2) / CITY.walk) })), sum = dest.reduce((s, d) => s + d.w, 0); st.cityRate = 0; if (!sum) continue;
    const town = state.towns.find(t => t.id === near(st).town); st.cityAcc = (st.cityAcc || 0) + (st.cityRate = Math.round(pop.get(st) / CITY.perPop * sum / (sum + CITY.half) / 30 * (town ? adBoost(town, st) : 1) * bonus(ratingOf(st, 'pax')) * 1e4) / 1e4);
    let n = Math.floor(st.cityAcc); if (!n) continue; st.cityAcc -= n; n = Math.min(n, CITY.max * roomFactor(st) - cityWaiting(st));
    for (; n > 0; n--) { let r = Math.random() * sum, d = 0; while (d < dest.length - 1 && r >= dest[d].w) { r -= dest[d].w; d++; } c[dest[d].id] = (c[dest[d].id] || 0) + 1; }
  }
}
// Jezdí ze zastávky st nějaký autobus na jinou zastávku téhož města? (stop, townOf jako u nástupu)
export const hasCityLine = (st, stop, townOf) => state.trucks.some(k => cityBus(k) && routeOf(k, stop).includes(st) && routeOf(k, stop).some(t => cityPair(st, t) && townOf(t) === townOf(st)));
export const cityWaiting = st => Object.values(st.city || {}).reduce((s, n) => s + n, 0);

// ---- autobus na zastávce (volá trucks.js) ----
export const cityLoad = k => { const n = (k.city || []).reduce((s, g) => s + g.n, 0); if (n > (k.load || 0)) { delete k.city; return 0; } return n; };   // víc než je v autobuse = v depu všichni vystoupili
// Příjezd: kdo jede sem, zaplatí a vystoupí. Komu trasa jeho zastávku už neobsluhuje, vystoupí taky a čeká tu na jiný autobus. Vrací { n, gain, days, pct } za ty, kdo dojeli.
export function cityArrive(k, st, i, stop, townOf) {
  const out = { n: 0, gain: 0, days: 0, pct: 100 }; if (!cityLoad(k)) return out;
  const l = routeOf(k, stop), at = Math.max(0, l.indexOf(st, Math.min(placeOf(k, i, stop), l.length - 1))), on = ahead(l, at, townOf, true); let raw = 0;
  k.city = k.city.filter(g => {
    if (g.to === st.id) {
      const d = cityDist(g, st), days = Math.max(0.01, ((k.trip || 0) - g.t) / 20), f = Math.max(PAX_MIN_FACTOR, Math.min(1, (PAX_ONTIME_DAYS * CITY.patience + d / PAX_ONTIME_SPEED) / days));
      out.n += g.n; raw += g.n * cityFare(d); out.gain += g.n * cityFare(d) * f; out.days = Math.max(out.days, days);
    } else if (on.some(t => t.id === g.to) || k.hop && l.some((t, j) => t.id === g.to && !l.shut.has(j))) return true;   // hop: hráč zastávku přeskočil, lidé počkají, až k nim autobus zase dojede
    else if (st.city && stop(g.to) && cityPair(st, stop(g.to))) st.city[g.to] = (st.city[g.to] || 0) + g.n;
    k.load -= g.n; return false;
  });
  if (!k.city.length) delete k.city;
  if (out.n) { out.pct = Math.round(out.gain / raw * 100); out.gain = Math.round(out.gain); noteTown(townOf(st), 'pax', out.n * CITY.grow); }   // jízda po městě pomáhá růstu míň než návštěvník odjinud
  return out;
}
// Nástup: jen lidé, k jejichž zastávce autobus dojede, než opustí město nebo se sem vrátí. Když se nevejdou všichni, místa se rozdělí poměrně.
export function cityBoard(k, st, i, stop, townOf, cap) {
  const c = st.city; if (!c || k.load >= cap) return 0;
  const l = routeOf(k, stop), at = Math.max(0, l.indexOf(st, Math.min(placeOf(k, i, stop), l.length - 1))), go = ahead(l, at, townOf).filter(t => c[t.id] > 0), want = go.reduce((s, t) => s + c[t.id], 0); if (!want) return 0;
  if (!k.load) { k.trip = 0; k.dest = null; } let room = Math.min(cap - k.load, want); const all = room, part = all / want;
  const take = go.map(t => Math.floor(c[t.id] * part)); room -= take.reduce((s, n) => s + n, 0);
  go.forEach((t, j) => { while (room > 0 && take[j] < c[t.id]) { take[j]++; room--; } });
  go.forEach((t, j) => {
    const n = take[j]; if (!n) return; c[t.id] -= n; if (!c[t.id]) delete c[t.id]; k.city = k.city || [];
    const g = k.city.find(q => q.to === t.id && q.x === st.x && q.y === st.y && (k.trip || 0) - q.t < 60); if (g) g.n += n; else k.city.push({ to: t.id, n, x: st.x, y: st.y, t: Math.round(k.trip || 0) });
  });
  k.load += all; return all;
}
// Proč linka po městě nepoveze nikoho (null = v pořádku): zastávky jsou moc blízko.
export function cityProblem(stops) {
  return stops.some((a, i) => stops.some((b, j) => j > i && a.id !== b.id && cityPair(a, b))) ? null
    : 'Zastávky jsou v jednom městě moc blízko u sebe, lidé dojdou pěšky. Dej je aspoň ' + CITY.minDist + ' pole od sebe, lépe ' + (CITY.walk + 2) + ' a víc, tak aby každá měla kolem sebe jiné domy.';
}
// ---- texty pro panely ----
const nameOf = id => (state.stations.find(s => s.id === +id) || { name: '?' }).name;
export function cityText(st) {   // „12 – Tábor, náměstí 7, Tábor, nádraží 5“
  const n = cityWaiting(st), l = Object.entries(st.city || {}).filter(q => q[1] > 0).sort((a, b) => b[1] - a[1]), rest = l.slice(3).reduce((s, q) => s + q[1], 0);
  return n ? n + (n >= CITY.max * roomFactor(st) ? ' (plno)' : '') + ' – ' + l.slice(0, 3).map(([id, q]) => nameOf(id) + ' ' + q).join(', ') + (rest ? ', jinam ' + rest : '') : '0';
}
export const cityMonth = st =>   // kolik lidí měsíčně chce jet po městě (naposledy spočítáno)
  Math.round((st.cityRate || 0) * DAY_TICKS * 30);
