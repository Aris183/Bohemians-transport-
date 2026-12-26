// Vrtulník a heliport: plochy, let, čekání na volnou plochu, nákup a kontrola trasy. Simulace, nezná obrazovku (kresba je v heliart.js).
// Vrtulník má k.heli = true (NE k.air, aby se nepletl do řízení letišť v airtraffic.js) a létá jen mezi heliporty (st.heli). Cestující vozí jako autobus (type 'bus'), poštu jako poštovní auto (cargo 'mail').
//
// Vrtulník na cestě (k.out) má fázi k.ph:
//   hangar = čeká uvnitř na volnou plochu (nekreslí se) · roll = vytahují ho na plochu · stand = stojí na ploše (nakládá) · back = zatahují ho do hangáru
//   spin = roztáčí rotor · up = stoupá svisle · cruise = letí · circle = krouží kolem obsazeného heliportu · land = visí nad plochou a svisle klesá
// k.pad = { id, n } plocha, kterou drží (zamluvená, nebo na ní stojí), k.from = plocha, ze které právě odlétá. Obsazení se počítá jen z vrtulníků samotných, prodaný tak nic nezablokuje.
//
// Proč se provoz nezablokuje: z plochy se odlétá bez ohledu na cíl a ve vzduchu je místa dost. Když někdo dlouho krouží nebo čeká v hangáru, vrtulník, který stojí nejdéle, odletí i nenaplněný (mustHurry).
import { czk } from './currency.js';
import { HELI } from './config.js';
import { state } from './state.js';
import { spend } from './buildings.js';
import { groundAt, tileBase } from './world.js';
import { VEHICLES, PACE } from './eras.js';
import { flyStep } from './fly.js';
import { currentYear, curStop, modelOf, modelPrice, nextStop, ordersOf, resolveOrders, stationById } from './trucks.js';

export const PADS = [[0.52, 1.42], [1.48, 1.42]];   // středy ploch v polích od levého horního rohu heliportu; vzadu (y 0–0,75) stojí hangár
const DOOR_Y = 0.9, HURRY = 500, HANGAR_MAX = 3000;   // odkud vrtulník vyjíždí; po kolika krocích čekání (20 = 1 s při ×1) se začne spěchat; po kolika má hangár stejná práva jako kroužící
const TURN = 0.045, SPIN = 0.012;                   // otáčení (rad za krok), roztáčení rotoru
const port = id => state.stations.find(s => s.id === id && s.heli);
const out = () => state.trucks.filter(t => t.heli && t.out);
const centre = st => ({ x: st.x + 0.5, y: st.y + 0.92 });
export const padPos = (st, n) => ({ x: st.x + PADS[n][0] - 0.5, y: st.y + PADS[n][1] - 0.5 });
export const freePads = (st, me) => PADS.map((_, n) => n).filter(n => !out().some(t => t !== me && [t.pad, t.from].some(p => p && p.id === st.id && p.n === n)));
export const waitingAir = st => out().filter(t => t.ph === 'circle' && t.toId === st.id);
const inHangar = st => out().filter(t => t.ph === 'hangar' && t.home.x === st.x && t.home.y === st.y);
export const homeOf = k => state.stations.find(s => s.heli && s.x === k.home.x && s.y === k.home.y);
export const helisIn = year => VEHICLES.filter(v => v.kind === 'heli' && year >= v.from && (v.to == null || year <= v.to)).sort((a, b) => b.from - a.from);   // co se v roce prodává (nejnovější první)

const go = (k, ph) => { k.ph = ph; k.tw = 0; state.hudDirty = true; };
const spin = (k, want) => { k.rpm = Math.max(0, Math.min(1, (k.rpm || 0) + Math.max(-SPIN, Math.min(SPIN, want - (k.rpm || 0))))); };
const turn = (k, want) => { const d = Math.atan2(Math.sin(want - k.hd), Math.cos(want - k.hd)); k.hd += Math.max(-TURN, Math.min(TURN, d * 0.12)); };
// Smí si vrtulník ve vzduchu zamluvit plochu? Kdo krouží déle, má přednost.
function claim(k, st) {
  const free = freePads(st, k); if (!free.length || waitingAir(st).some(t => t !== k && (t.hold || 0) > (k.ph === 'circle' ? k.hold || 0 : 0))) return false;
  k.pad = { id: st.id, n: free[0] }; if (k.from && k.from.id === st.id && k.from.n === free[0]) k.from = null;   // vrací se na plochu, ze které právě vzlétl
  return true;
}
// Musí vrtulník k uvolnit plochu? Někdo dlouho čeká a k tu stojí nejdéle.
export function mustHurry(k, st) {
  if (k.drive && k.drive.go) { k.drive.go = 0; return true; }   // hráč v kabině nechce čekat na naložení (fly.js)
  if (freePads(st).length || !waitingAir(st).some(t => t.hold > HURRY) && !inHangar(st).some(t => t.tw > HURRY)) return false;
  return !out().some(t => t !== k && t.ph === 'stand' && t.apt === st.id && (t.stay || 0) > (k.stay || 0));
}

// ---- pohyb ----
// Vodorovný let k bodu (x, y): rychlost se mění jen o malý kousek za krok, takže se plynule rozjíždí, zatáčí i brzdí. slow = nejvyšší rychlost, stop = u bodu zastaví. Vrací vzdálenost.
function flyTo(k, m, x, y, slow, stop) {
  const dx = x - k.x, dy = y - k.y, d = Math.hypot(dx, dy), a = m.speed / HELI.accel, vm = stop ? Math.min(slow, Math.sqrt(1.3 * a * d), d * 0.08 + 0.0004) : slow;
  const wx = d > 1e-6 ? dx / d * vm : 0, wy = d > 1e-6 ? dy / d * vm : 0; let ax = wx - (k.vx || 0), ay = wy - (k.vy || 0); const l = Math.hypot(ax, ay); if (l > a) { ax *= a / l; ay *= a / l; }
  k.vx = (k.vx || 0) + ax; k.vy = (k.vy || 0) + ay; k.x += k.vx; k.y += k.vy; k.v = Math.hypot(k.vx, k.vy); k.odo = (k.odo || 0) + k.v; k.driven = (k.driven || 0) + k.v;
  if (k.v > m.speed * 0.06) turn(k, Math.atan2(k.vy, k.vx));
  const c = Math.cos(k.hd), s = Math.sin(k.hd), f = k.v / m.speed;   // náklon (jen pro kreslení): dopředu při letu a rozjezdu, dozadu při brzdění, do strany v zatáčce
  k.pt = (k.pt || 0) + (-0.09 * f - 0.13 * (ax * c + ay * s) / a - (k.pt || 0)) * 0.08; k.bk = (k.bk || 0) + (0.3 * (ay * c - ax * s) / a - (k.bk || 0)) * 0.08;
  return d;
}
function hover(k, x, y) { k.x += (x - k.x) * 0.12; k.y += (y - k.y) * 0.12; k.vx = k.vy = k.v = 0; k.pt = (k.pt || 0) * 0.92; k.bk = (k.bk || 0) * 0.92; }
// Výška k hodnotě want, plynule (nejvýš HELI.climb za krok).
function climb(k, want) { const lim = HELI.climb * PACE; k.vz = (k.vz || 0) + (Math.max(-lim, Math.min(lim, (want - k.z) * 0.06)) - (k.vz || 0)) * 0.08; k.z = Math.max(0, k.z + k.vz); }
// Hladina pod vrtulníkem (od ní se měří výška): u heliportu jeho výška, cestou nejvyšší terén kousek dopředu, takže kopce přeletí.
function steerGround(k) {
  const st = k.apt != null && port(k.apt); if (st) { k.g = tileBase(st.x, st.y); return; }
  const to = k.pad && port(k.pad.id), x = k.x + 0.5, y = k.y + 0.5, hx = Math.cos(k.hd), hy = Math.sin(k.hd), w = Math.max(groundAt(x, y), groundAt(x + hx * 1.5, y + hy * 1.5), groundAt(x + hx * 3, y + hy * 3));
  const want = to && Math.hypot(k.x - padPos(to, k.pad.n).x, k.y - padPos(to, k.pad.n).y) < 1 ? tileBase(to.x, to.y) : w; k.g = k.g == null ? want : k.g + (want - k.g) * 0.07;
}

// Jeden krok pohybu. next() = další cíl, když ten dosavadní zmizel. Vrací true, dokud se vrtulník hýbe nebo čeká; false = stojí na ploše (řídí ho stepHeli).
function move(k, m, home, next) {
  if (!k.ph) { Object.assign(k, { ph: 'hangar', tw: 0, z: 0, pad: null, from: null, apt: null }); }
  k.tw = (k.tw || 0) + 1;
  if (k.ph === 'hangar') {   // čeká na plochu; ti ve vzduchu mají přednost
    k.v = 0; if (k.returning) { k.parked = true; return true; } if (k.tw % 5) return true;
    const free = freePads(home, k); if (!free.length || waitingAir(home).length && k.tw < HANGAR_MAX) return true;
    k.pad = { id: home.id, n: free[0] }; k.apt = home.id; k.loc = home.id; k.x = padPos(home, free[0]).x; k.y = home.y + DOOR_Y - 0.5; k.z = 0; k.hd = Math.PI / 2; k.rpm = 0; go(k, 'roll');
  }
  steerGround(k);
  const at = k.apt != null && port(k.apt), pad = k.pad && port(k.pad.id) ? padPos(port(k.pad.id), k.pad.n) : null;
  switch (k.ph) {
    case 'roll': k.v = 0; spin(k, 0); k.y = Math.min(pad.y, k.y + HELI.tow * PACE); if (k.y >= pad.y) { k.stay = 0; go(k, 'stand'); } return true;
    case 'back': {   // rotor se zastaví, příď se otočí k ploše a vrtulník zajede pozadu do hangáru
      k.v = 0; spin(k, 0); if (k.rpm > 0.05) return true; turn(k, Math.PI / 2); if (Math.abs(Math.sin((k.hd - Math.PI / 2) / 2)) > 0.03) return true;
      k.y -= HELI.tow * PACE; if (k.y <= at.y + DOOR_Y - 0.5) k.parked = true; return true; }
    case 'stand': k.v = 0; k.z = 0; k.vz = 0; k.stay = (k.stay || 0) + 1; spin(k, k.stay < 240 ? 0.35 : 0); k.pt = 0; k.bk = 0; return false;   // při krátké zastávce rotor běží na volnoběh
    case 'spin': k.v = 0; spin(k, 1); if (k.rpm >= 1) go(k, 'up'); return true;
    case 'up': {
      const to = port(k.toId); spin(k, 1); hover(k, pad.x, pad.y); climb(k, HELI.hoverZ + 0.3); if (to && k.z > 0.4) turn(k, Math.atan2(centre(to).y - k.y, centre(to).x - k.x));
      if (k.z >= HELI.hoverZ) { k.from = k.pad; k.pad = null; k.apt = null; k.loc = null; k.hold = 0; go(k, 'cruise'); } return true; }
    case 'land': {
      spin(k, 1); if (!pad) { k.pad = null; k.apt = null; go(k, 'cruise'); return true; }
      hover(k, pad.x, pad.y); turn(k, Math.PI / 2); climb(k, k.tw < 25 ? k.z : -0.05);
      if (k.z <= 0.015) { k.z = 0; k.vz = 0; k.x = pad.x; k.y = pad.y; k.loc = k.apt; k.stay = 0; k.wait = 0; go(k, 'stand'); } return true; }
  }
  // cruise, circle: let k cíli
  spin(k, 1); if (k.from) { const f = port(k.from.id), q = f && padPos(f, k.from.n); if (!q || Math.hypot(k.x - q.x, k.y - q.y) > 0.75) k.from = null; }
  let to = k.returning ? home : port(k.toId) || next() || home; if (to.id !== k.toId || k.pad && k.pad.id !== to.id) { k.toId = to.id; k.pad = null; k.hold = 0; if (k.ph !== 'cruise') go(k, 'cruise'); }
  const c = centre(to), dc = Math.hypot(k.x - c.x, k.y - c.y);
  if (!k.pad && dc < HELI.claim && k.tw % 5 === 0) claim(k, to);
  if (k.pad) {
    if (k.ph === 'circle') { k.hold = 0; go(k, 'cruise'); }
    const q = padPos(to, k.pad.n), d = flyTo(k, m, q.x, q.y, m.speed, true); climb(k, d < 3 ? HELI.hoverZ + 0.35 * d : HELI.cruiseZ);
    if (d < 0.05) { k.apt = to.id; go(k, 'land'); }
  } else if (dc > HELI.ring + 0.5) { flyTo(k, m, c.x, c.y, Math.min(m.speed, Math.max(m.speed * 0.4, Math.sqrt(1.3 * m.speed / HELI.accel * (dc - HELI.ring)))), false); climb(k, HELI.cruiseZ); }
  else {   // obsazeno: pomalu krouží kolem, každý v jiné výšce
    if (k.ph !== 'circle') { const used = waitingAir(to).map(t => t.lev || 0); k.lev = 0; while (used.includes(k.lev)) k.lev++; k.hold = 0; go(k, 'circle'); }
    k.hold = (k.hold || 0) + 1; const an = Math.atan2(k.y - c.y, k.x - c.x) + 0.55; flyTo(k, m, c.x + Math.cos(an) * HELI.ring, c.y + Math.sin(an) * HELI.ring, m.speed * 0.35, false); climb(k, HELI.cruiseZ + k.lev * 0.45);
  }
  return true;
}

// Jeden krok vrtulníku. Nakládku (atStop = busAtStop) a posun v příkazech (advance) půjčí trucks.js, aby platila stejná pravidla jako pro autobus.
export function stepHeli(k, atStop, advance) {
  const m = modelOf(k), home = homeOf(k); if (!home) { k.wait = 20; return; }
  if (k.drive && k.drive.fly && flyStep(k)) return;   // řídí hráč (fly.js)
  const next = () => { resolveOrders(k); const s = curStop(k); return s && s.heli ? s : null; };
  if ((k.ph === 'cruise' || k.ph === 'circle' || k.ph === 'spin' || k.ph === 'up') && !k.returning) { const s = curStop(k); if (s && s.heli && s.id !== k.toId) k.toId = s.id; }   // trasa se za letu změnila: letí jinam
  const moving = move(k, m, home, next);
  if (k.parked) { const p = padPos(home, 0); Object.assign(k, { ph: 'hangar', tw: 0, pad: null, from: null, apt: null, loc: undefined, parked: false, x: p.x, y: home.y, z: 0, v: 0, vx: 0, vy: 0, vz: 0, rpm: 0, bk: 0, pt: 0, load: 0, at: null, out: false, returning: false }); state.hudDirty = true; state.redraw = true; return; }
  if (moving) return;
  const here = stationById(k.apt) || home, leave = to => { k.toId = to.id; k.at = null; k.wait = 0; go(k, 'spin'); };
  if (k.returning) { if (here !== home) return leave(home); k.load = 0; k.at = null; return go(k, 'back'); }
  if (k.wait > 0) { k.wait--; return; }
  if (heliProblem(k)) { if (mustHurry(k, here)) k.returning = true; else k.wait = 20; return; }   // bez trasy stojí na ploše a nevzlétne; když někomu dlouho překáží, uklidí se do hangáru
  resolveOrders(k); const st = curStop(k); if (!st || !st.heli) { k.wait = 20; return; }
  if (st.id !== here.id) return leave(st);
  if (k.at === st.id && mustHurry(k, st)) { k.at = null; advance(k); } else atStop(k, st, nextStop(k) || st);
  const to = curStop(k); if (to && to.heli && to.id !== here.id) leave(to);
}

// ---- nákup, trasa, bourání, panel ----
export function buyHeli(d, m, mail) {
  if (!d || !d.heli) return 'Vrtulník koupíš na <b>heliportu</b>.';
  m = m || helisIn(currentYear())[0]; if (!m) return 'Vrtulníky se ještě neprodávají (od roku ' + HELI.year + ').';
  const price = modelPrice(m); if (state.money < price) return 'Vrtulník stojí ' + price + ' ' + czk() + ', nemáš dost peněz.';
  spend(price, d.x, d.y, false, 'vehicles'); const p = padPos(d, 0);
  const k = { id: state.nextTruckId++, type: mail ? 'truck' : 'bus', heli: true, model: m.id, cargo: mail ? 'mail' : null, x: p.x, y: d.y, z: 0, hd: Math.PI / 2, path: [], orders: [], oi: 0, load: 0, wait: 0, face: 0, ph: 'hangar', pad: null, from: null, apt: null, rpm: 0,
    out: false, returning: false, home: { x: d.x, y: d.y }, built: state.day, price, v: 0, odo: 0, driven: 0, earned: 0, costs: 0, cond: 100, broken: 0, breaks: 0, service: false };
  resolveOrders(k); state.trucks.push(k); state.hudDirty = true;
  return 'Vrtulník <b>' + k.id + '</b> (' + m.name + (mail ? ', pošta' : '') + ') koupen a stojí v hangáru heliportu. ' + (ordersOf(k).length > 1 ? 'Zkontroluj trasu a pošli ho na cestu.' : 'Postav druhý heliport v jiném městě, nastav trasu a pošli ho na cestu.');
}
// Proč vrtulník nemůže na trasu (null = může).
export function heliProblem(k) {
  const all = state.stations.filter(s => s.heli), o = ordersOf(k).map(q => stationById(q.id)).filter(Boolean);
  if (all.length < 2) return 'Vrtulník potřebuje aspoň <b>dva heliporty</b> v různých městech. Na letiště nelétá.';
  if (o.some(s => !s.heli)) return 'Vrtulník přistává jen na <b>heliportu</b>. Změň trasu.';
  if (new Set(o).size < 2) return 'Vrtulník potřebuje v trase aspoň dva různé heliporty – změň příkazy.';
  return null;
}
// Je na heliportu (nebo těsně nad ním) vrtulník, kvůli kterému ho nejde zbourat?
export const heliportUsed = st => out().some(t => [t.pad, t.from].some(p => p && p.id === st.id) || t.apt === st.id || t.ph === 'hangar' && t.home.x === st.x && t.home.y === st.y);
// Co vrtulník právě dělá (pro panel), null = stojí a nakládá.
export function heliNote(k) {
  const to = port(k.toId), name = to ? to.name : 'heliport';
  switch (k.ph) {
    case 'hangar': return '🅿️ čeká v hangáru na volnou plochu';
    case 'roll': return '🚁 vytahují ho na plochu';
    case 'back': return '🔴 zatahují ho do hangáru';
    case 'spin': return '🚁 roztáčí rotor';
    case 'up': return '🚁 stoupá, poletí na ' + name;
    case 'cruise': return '🚁 letí ' + (k.returning ? 'zpět do hangáru' : 'na ' + name);
    case 'circle': return '🔄 krouží u ' + name + ', obě plochy jsou obsazené';
    case 'land': return '🚁 přistává na ' + name;
  }
  return null;
}
export function heliportLines(st) {
  const mine = state.trucks.filter(k => k.heli && k.home.x === st.x && k.home.y === st.y), inside = mine.filter(k => !k.out).length, n = waitingAir(st).length;
  return ['<b>Vrtulníků tohoto hangáru:</b> ' + mine.length + ' (v hangáru ' + inside + ', na lince ' + (mine.length - inside) + ')', '<b>Plochy:</b> obsazeno ' + (PADS.length - freePads(st).length) + ' z ' + PADS.length + (n ? ', čeká ve vzduchu ' + n : ''), 'Létají odtud jen vrtulníky, na jiné heliporty. Letadla sem nesmějí.'];
}
