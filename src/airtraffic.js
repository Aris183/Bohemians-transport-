// Řízení letového provozu: pohyb letadla po úsecích z air.js, jedno letadlo na dráze, omezený počet stání, vyčkávací okruh.
// Obsazení dráhy a stání se nikde zvlášť neukládá, počítá se ze samotných letadel. Prodané nebo smazané letadlo tak nic nezablokuje.
//
// Letadlo na cestě (k.out) má fázi k.ph:
//   hangar = čeká v hangáru na volné stání (nekreslí se) · in = pojíždí na stání nebo do hangáru · stand = stojí na stání (nakládá, viz stepPlane v trucks.js)
//   home = pojíždí ze stání do hangáru svého letiště · out = pojíždí k dráze · short = čeká před dráhou · take = na dráze a stoupá · cruise = letí · circle = krouží před přistáním · land = klesá a přistává
// k.fp = úseky, které má ještě před sebou, k.fs = kolik z prvního už ujelo, k.rw = letiště, jehož dráhu drží, k.stand = { id, n } = zamluvené stání (n = −1: nouzové před hangárem).
//
// Proč se provoz nikdy nezablokuje: na dráhu smí letadlo jen tehdy, když má kam sjet (zamluvené stání, nebo hangár), takže ji vždy uvolní. Ze stání se odlétá bez ohledu na cíl.
// Na každé čekání je navíc pojistka: po GAP_MAX se nečeká na uvolnění pojezdové dráhy, po HURRY odletí letadlo, které příliš dlouho nakládá, a po HOLD_MAX přistane letadlo i bez volného stání.
import { AIR } from './config.js';
import { state } from './state.js';
import { groundAt, tileBase } from './world.js';
import { VEHICLES, PACE } from './eras.js';
import { airGeom, gateOf, segPos, flyPath, outPath, takeoffPath, landPath, inPath, homePath, rollOutPath, layoutOf, standCount, isBig } from './air.js';

const GAP_MAX = 600, HURRY = 1000, HOLD_MAX = 4800, GAP = 1.45;   // kroky (20 = 1 s při ×1) a rozestup na pojezdové dráze v polích
const st_ = id => state.stations.find(s => s.id === id && s.air);
const planes = () => state.trucks.filter(t => t.air && t.out);
const near = (t, st) => t.ph !== 'cruise' && t.ph !== 'circle' && t.apt === st.id;   // letadlo je na letišti st (nebo na něj právě přistává)
const nominal = m => m.speed / PACE;   // dráhy, zatáčky a úseky (air.js) se počítají pro tempo 1; skutečný pohyb zpomalí až advanceSeg
const radius = v => 1.2 + 4.5 * v;   // poloměr zatáčky ve vzduchu podle rychlosti
const climbOf = v => ({ len: 4 + v * 4, z: AIR.gateZ });

// ---- co kdo smí ----
// Velké proudové letadlo (big v eras.js) potřebuje velké letiště. Letadla ze starších uložených her (k.smallOk) létají i na malá.
export const canLand = (k, m, st) => !m || !m.big || !!k.smallOk || isBig(st);
// Co se dá v daném roce koupit v hangáru letiště d (nejnovější první): na velkém malá i velká letadla, na malém jen malá.
export const planesIn = (d, year) => VEHICLES.filter(v => v.kind === 'plane' && year >= v.from && (v.to == null || year <= v.to) && (!v.big || isBig(d))).sort((a, b) => b.from - a.from);
// Výchozí volba: na velkém letišti nejnovější velké letadlo, jinak nejnovější malé.
export const planeFor = (d, year) => { const l = planesIn(d, year); return l.find(v => !!v.big === isBig(d)) || l[0] || null; };
export const runwayBusy = (st, me) => planes().some(t => t !== me && t.rw === st.id);
const standsTaken = st => state.trucks.filter(t => t.out && t.stand && t.stand.id === st.id);
export const freeStands = st => { const n = standCount(st), used = standsTaken(st).map(t => t.stand.n), l = []; for (let i = 0; i < n; i++) if (!used.includes(i)) l.push(i); return l; };
export const circling = st => planes().filter(t => t.ph === 'circle' && t.toId === st.id);
export const onAirport = st => planes().filter(t => near(t, st));
export function takeStand(k, st, force) { const l = freeStands(st); if (!l.length && !force) return false; k.stand = { id: st.id, n: l.length ? l[0] : -1 }; return true; }

export function go(k, ph, fp) { k.ph = ph; k.fp = fp; k.fs = 0; k.tw = 0; state.hudDirty = true; }
// Letadlo ze starší hry (nebo právě koupené) fázi nemá: ve vzduchu pokračuje k cíli, na zemi se postaví na stání.
function setup(k) {
  k.fs = 0; k.tw = 0; k.hold = 0; k.rw = null; k.stand = null; delete k.seg; delete k.wasFlying;
  const at = st_(k.loc);
  if (k.fp && k.fp.length || (k.loc === null && k.toId != null)) { k.fp = []; k.ph = 'cruise'; k.apt = null; return; }
  k.fp = [];
  if (at) { k.apt = at.id; takeStand(k, at, true); const g = airGeom(at, k.stand.n).park; k.x = g.x; k.y = g.y; k.hd = k.stand.n < 0 ? Math.PI / 2 : -Math.PI / 2; k.ph = 'stand'; } else { k.ph = 'hangar'; k.loc = undefined; k.apt = null; }
}

// ---- pohyb po úsecích ----
function advanceSeg(k, m) {
  const s = k.fp[0], rem = s.len - k.fs, fly = k.ph === 'cruise' || k.ph === 'circle';   // za letu řídí výšku steerZ, jinak ji určují úseky
  const zz = k.zp ?? (k.z || 0); k.zp = k.z || 0;
  const ac = (s.ac || 0.004) * PACE * PACE; let v = s.v * PACE; if (s.e !== undefined) v = Math.min(v, Math.sqrt(s.e * s.e * PACE * PACE + 2 * ac * rem)); if (k.vmax) v = Math.min(v, k.vmax);
  k.v = v > k.v ? Math.min(v, (k.v || 0) + ac) : Math.max(v, k.v - ac * 3);
  let d = Math.max(k.v, 0.008 * PACE); k.driven = (k.driven || 0) + d; k.odo = (k.odo || 0) + d;
  while (k.fp.length) {
    const q = k.fp[0]; if (k.fs === 0) { k.z0 = k.z || 0; k.g0 = k.g; }
    const l = q.len - k.fs; if (d < l) { k.fs += d; break; }
    d -= l; k.fp.shift(); k.fs = 0; k.x = q.x; k.y = q.y; if (!fly) k.z = q.z; k.hd = segPos(q, q.len).h + (q.back ? Math.PI : 0);
    if (q.n === 'rel' || q.n === 'air') { k.rw = null; if (q.n === 'air') { k.apt = null; k.loc = null; } }
  }
  const q = k.fp[0]; if (q) { const p = segPos(q, k.fs), t = k.fs / q.len, e = t * t * (3 - 2 * t); k.x = p.x; k.y = p.y; k.hd = p.h + (q.back ? Math.PI : 0); if (!fly) k.z = k.z0 + (q.z - k.z0) * e; }
  k.pt = (k.pt || 0) + (((k.z || 0) - zz) / Math.max(k.v, 0.01) * 0.45 - (k.pt || 0)) * 0.1;   // sklon podle stoupání (jen pro kreslení)
  const c = q && k.z > 0.3 ? q.c : 0; k.bk = (k.bk || 0) + ((c ? Math.sign(c) * 0.5 : 0) - (k.bk || 0)) * 0.12;   // náklon v zatáčce (jen pro kreslení)
}
// Výška za letu: stoupá k cestovní hladině a včas klesá k bráně; mění se plynule.
function steerZ(k, m, zEnd) {
  const rem = k.fp.reduce((a, s) => a + s.len, 0) - k.fs, want = Math.min(AIR.cruiseZ + nominal(m) * 2, zEnd + Math.max(0, rem - 1) * 0.3), lim = 0.3 * k.v;
  k.vz = (k.vz || 0) + (Math.max(-lim, Math.min(lim, (want - k.z) * 0.15)) - (k.vz || 0)) * 0.15; k.z = Math.max(0.6, k.z + k.vz);
}
// Hladina pod letadlem: nad kopci se mění plynule, na letišti je to přesně jeho výška. Kreslí se podle ní.
function steerGround(k) {
  const a = k.apt != null && st_(k.apt);
  if (a && k.ph !== 'land') k.g = tileBase(a.x, a.y);
  else { const x = k.x + 0.5, y = k.y + 0.5, hx = Math.cos(k.hd), hy = Math.sin(k.hd), want = a ? tileBase(a.x, a.y) : Math.max(groundAt(x, y), groundAt(x + hx * 2, y + hy * 2), groundAt(x + hx * 4, y + hy * 4)); k.g = k.g === undefined || k.g === null ? want : k.g + (want - k.g) * (a ? 0.15 : 0.08); }
}
// Rozestup na pojezdové dráze: stojí někdo na západ ode mě blíž než GAP a kousek před místem, kam jedu?
function blocked(k, st) {
  if (k.toHangar) return false;
  const y = st.y + layoutOf(st).taxiY - 0.5, n = k.stand && k.stand.id === st.id ? k.stand.n : -1, tx = k.ph === 'in' ? (n < 0 ? k.x - 0.1 : airGeom(st, n).park.x) : -99;
  if (Math.abs(k.y - y) > 0.6 || k.fp[0].back || (k.ph === 'in' && k.x <= tx + 0.3)) return false;
  return planes().some(t => t !== k && t.apt === st.id && ['in', 'out', 'short', 'take'].includes(t.ph) && Math.abs(t.y - y) < 0.5 && t.x < k.x - 0.05 && k.x - t.x < GAP && t.x > tx - 0.9);
}

// ---- rozhodování ----
function planRoute(k, m, to) {   // z místa, kde letadlo je, k bráně letiště to
  const g = gateOf(to, AIR.approach); k.toId = to.id; k.hold = 0;
  k.fp = flyPath({ x: k.x, y: k.y, h: k.hd || 0 }, g, radius(nominal(m)), { v: nominal(m), ac: 0.006, z: AIR.cruiseZ }); k.fs = 0; k.ph = 'cruise'; k.rw = null; k.stand = null; state.hudDirty = true;
  if (k.fp.length) k.fp[k.fp.length - 1].e = nominal(m) * 0.75;
}
function mayLand(k, st, home) {
  if (runwayBusy(st, k)) return false;
  const all = onAirport(st), L = layoutOf(st); if (all.some(t => t.ph === 'home' || t.ph === 'in' && t.x > st.x + L.exit - 1.6)) return false;   // sjezd z dráhy není volný
  if (all.some(t => t.ph === 'short') && k.hold < HURRY) return false;                 // kdo čeká na zemi u dráhy, má přednost
  if (!home && circling(st).some(t => t !== k && !t.returning && t.hold > k.hold + 1200)) return false;   // pořadí v okruhu: předběhnout se dá jen o kousek
  return home || takeStand(k, st, k.hold > HOLD_MAX);
}
// Smí letadlo odletět ze stání? Na jednom letišti pojíždí k dráze vždy jen jedno a nesmí couvnout před letadlo, které kolem projíždí.
function mayLeave(k, st) {
  const all = onAirport(st).filter(t => t !== k); if (all.some(t => ['out', 'short', 'home'].includes(t.ph))) return false;
  k.tw += 6; if (k.tw > GAP_MAX) return true;   // ptá se jednou za 6 kroků
  return !all.some(t => t.ph === 'in' && !t.toHangar && t.x > k.x - 1.2 && (t.stand ? airGeom(st, Math.max(0, t.stand.n)).park.x <= k.x + 0.1 : true));
}
export function departTo(k, m, here, to) {
  k.at = null; k.toId = to.id;
  if (to === here) {   // do vlastního hangáru: jen když na letišti nikdo jiný nejede (po čekání se uklidí rovnou)
    if (k.stand && k.stand.n >= 0 && k.tw < GAP_MAX) { if (onAirport(here).some(t => t !== k && t.ph !== 'stand')) { k.tw += 6; k.wait = 5; return false; } k.toHangar = true; go(k, 'home', homePath(here, k.stand.n)); return true; }
    k.parked = true; return true;
  }
  if (!mayLeave(k, here)) { k.wait = 5; k.dep = to.id; return false; }
  k.dep = null; go(k, 'out', outPath(here, k.stand ? k.stand.n : -1)); return true;
}
// Letadlo na stání musí uvolnit místo: někdo už dlouho krouží a stojí tu nejdéle.
export function mustHurry(k, st) {
  if (k.drive && k.drive.go) { k.drive.go = 0; return true; }   // hráč v kabině nechce čekat na naložení (fly.js)
  if (!circling(st).some(t => t.hold > HURRY && !t.returning) || freeStands(st).length) return false;
  return !standsTaken(st).some(t => t !== k && t.ph === 'stand' && (t.stay || 0) > (k.stay || 0));
}

// Jeden krok letadla m = model. Vrací true, dokud se letadlo hýbe nebo čeká na povolení; false = stojí na stání a řídí ho stepPlane (nakládka, příkazy).
// home = letiště, kde má hangár; next() = kam má letět, když jeho cíl zmizel.
export function airStep(k, m, home, next) {
  if (!k.ph) setup(k);
  steerGround(k);
  if (k.ph === 'stand') { k.v = 0; k.z = 0; k.bk = 0; k.stay = (k.stay || 0) + 1; return false; }
  if (k.ph === 'hangar') {
    k.v = 0; k.z = 0; const g = airGeom(home, -1).park; k.x = g.x; k.y = g.y; k.tw = (k.tw || 0) + 1;
    if (k.tw % 10) return true;
    const L = layoutOf(home), lane = onAirport(home).some(t => t.ph === 'home' || (t.ph === 'in' && t.x > home.x + L.exit - 1.6) || t.ph === 'land');
    if ((lane && k.tw < HOLD_MAX) || !takeStand(k, home, k.tw > HOLD_MAX)) return true;
    k.apt = home.id; k.loc = home.id; k.toHangar = false; go(k, 'in', rollOutPath(home, k.stand.n)); return true;
  }
  if (k.ph === 'cruise' || k.ph === 'circle') {
    let to = st_(k.toId); const want = k.returning ? home : to && canLand(k, m, to) ? to : next() || home;
    if (!to || want !== to || !k.fp.length && k.ph === 'cruise' && Math.hypot(k.x - gateOf(to, AIR.approach).x, k.y - gateOf(to, AIR.approach).y) > 0.2) { planRoute(k, m, want); to = want; }
    if (k.fp.length) advanceSeg(k, m);
    if (k.ph === 'circle') k.hold++;
    steerZ(k, m, AIR.gateZ + (k.ph === 'circle' ? (k.lev || 0) * 0.9 : 0));
    if (!k.fp.length) {   // u brány: přistát, nebo (další) kolečko
      const homing = k.returning && to === home;
      if (mayLand(k, to, homing)) { k.rw = to.id; k.apt = to.id; k.toHangar = homing; go(k, 'land', landPath(to, nominal(m), AIR.approach)); }
      else {
        const r = radius(nominal(m)), g = gateOf(to, AIR.approach), used = circling(to).filter(t => t !== k).map(t => t.lev || 0);
        if (k.ph !== 'circle') { k.lev = 0; while (used.includes(k.lev)) k.lev++; }
        k.ph = 'circle'; k.fs = 0; k.fp = [{ a: g.x, b: g.y, h: 0, c: -1 / r, len: 2 * Math.PI * r, x: g.x, y: g.y, z: AIR.gateZ, v: nominal(m) * 0.75, ac: 0.006 }]; state.hudDirty = true;
      }
    }
    return true;
  }
  const st = st_(k.apt);
  if (!st) { k.ph = null; k.fp = []; k.loc = undefined; return true; }   // letiště zmizelo pod letadlem (nemělo by nastat): začne znovu z hangáru
  if (k.ph === 'short') { k.v = 0; k.tw++; if (!runwayBusy(st, k)) { k.rw = st.id; go(k, 'take', takeoffPath(st, nominal(m), climbOf(nominal(m)))); } return true; }
  if ((k.ph === 'in' || k.ph === 'out') && k.fp.length && blocked(k, st) && k.tw < GAP_MAX) { k.tw++; k.v = Math.max(0, k.v - 0.01 * PACE * PACE); if (k.v < 0.005 * PACE) { k.v = 0; return true; } k.vmax = k.v; advanceSeg(k, m); k.vmax = 0; }
  else advanceSeg(k, m);
  if (k.fp.length) return true;
  if (k.ph === 'out') { go(k, 'short', []); k.stand = null; }
  else if (k.ph === 'take') { const to = st_(k.toId); planRoute(k, m, to || next() || home); }
  else if (k.ph === 'land') { k.loc = st.id; if (k.toHangar) go(k, 'in', inPath(st, 'h')); else go(k, 'in', inPath(st, k.stand ? k.stand.n : -1)); }
  else if (k.ph === 'in' || k.ph === 'home') {
    if (k.toHangar) { k.toHangar = false; k.ph = 'hangar'; k.apt = null; k.stand = null; k.parked = true; k.v = 0; return false; }
    k.ph = 'stand'; k.v = 0; k.stay = 0; k.tw = 0; k.wait = 0; k.dep = null;
  }
  return true;
}
// Úklid v hangáru (letadlo se vrátilo, nebo odjelo ze stání rovnou do hangáru svého letiště).
export function toHangar(k, home) { const g = airGeom(home, -1).park; Object.assign(k, { ph: 'hangar', fp: [], fs: 0, tw: 0, stand: null, rw: null, apt: null, loc: undefined, dep: null, parked: false, x: g.x, y: g.y, z: 0, v: 0, hd: Math.PI / 2, bk: 0 }); }
// Je na letišti letadlo, kvůli kterému ho nejde zbourat?
export const airportUsed = st => state.trucks.some(t => t.air && t.out && (near(t, st) || t.stand && t.stand.id === st.id || t.rw === st.id || t.ph === 'hangar' && t.home.x === st.x && t.home.y === st.y || !t.ph && t.loc === st.id));

// Co letadlo právě dělá (pro panel), null = stojí na stání a nakládá.
export function planeNote(k) {
  const to = st_(k.toId), name = to ? to.name : 'letiště', at = st_(k.apt);
  switch (k.ph) {
    case 'hangar': return '🅿️ čeká v hangáru na volné stání';
    case 'out': return '🛫 pojíždí k dráze';
    case 'short': return '✋ čeká před dráhou, až bude volná';
    case 'take': return '🛫 startuje na ' + name;
    case 'circle': return '🔄 krouží nad ' + name + ': ' + (to && !freeStands(to).length && !k.returning ? 'všechna stání jsou obsazená' : 'čeká na volnou dráhu');
    case 'home': return '🔴 pojíždí do hangáru';
    case 'land': return '🛬 přistává na ' + (at ? at.name : name);
    case 'in': return k.toHangar ? '🔴 pojíždí do hangáru' : '🛬 pojíždí na stání';
    case 'stand': return k.dep != null ? '✋ čeká na povolení opustit stání' : null;
  }
  return null;
}
export function airportNote(st) {
  const n = standCount(st), f = n - freeStands(st).length, c = circling(st).length;
  return ['<b>Stání:</b> obsazeno ' + Math.max(0, f) + ' z ' + n, '<b>Dráha:</b> ' + (runwayBusy(st) ? 'obsazená' : 'volná') + (c ? ', ve vyčkávacím okruhu ' + c : '')];
}
