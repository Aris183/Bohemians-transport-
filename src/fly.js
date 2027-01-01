// Ruční řízení letadla a vrtulníku. Simulace, nezná obrazovku: tlačítka (lab/world3d/flyui.js) jen nastaví požadavek v k.drive a krok hry podle něj letí.
//   k.drive = { fly: true, mode, gas: 0–1 (páka zůstane, kde ji hráč nechá), steer: −1 až 1, pitch: −1 až 1 (+ = stoupat), help: pomoc s přistáním, h: výška nad hladinou 0 v polích, sp: rychlost hry před převzetím }
//   mode: 'wait' = ještě řídí pilot (nakládka, pojíždění), hráč dostane řízení na dráze · 'roll' = rozjezd po dráze · 'air' = let · 'lost' = nikdo v něm není a padá (jump.js)
// Model je zjednodušený a odpouští: s puštěnou pákou letadlo drží výšku i směr, po rozjezdu samo stoupne, z přetažení se samo dostane, nad letištěm samo podrovná a na dráze samo brzdí.
// Letadlo řízené hrou nikdy nehavaruje, náraz (impact) nastává jen tady. S vypnutými škodami (settings.crashDamage) ho pilot na poslední chvíli zvedne.
import { AIR, B, HELI, N, NY, T } from './config.js';
import { state, notify } from './state.js';
import { settings } from './settings.js';
import { PACE } from './eras.js';
import { groundAt, tileBase, inMap, stW, stH } from './world.js';
import { airGeom, layoutOf, flyPath, gateOf, pen } from './air.js';
import { canLand, runwayBusy, takeStand, go } from './airtraffic.js';
import { freePads, padPos } from './heli.js';
import { begin } from './drive.js';
import { houseType } from './towns.js';
import { crashPlane } from './crash.js';
import { curStop, isHeli, isPlane, modelOf, ordersOf, stationById, stationTown, vehName } from './trucks.js';

export const HL = 4.9 / 12;                      // výška jedné hladiny terénu v polích (jako LEV ve 3D světě)
export const CEIL = 9, STALL = 0.5, SLOPE = 0.3;   // nejvyšší výška letu (pole nad terénem), pádová rychlost (část cestovní), sklon přistání
const IDLE = 1200, EDGE = 5;                     // po kolika krocích stání na dráze odletí pilot sám; o kolik polí smí letadlo za okraj mapy
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const canFly = k => (isPlane(k) || isHeli(k)) && k.out && !(k.drive && k.drive.mode === 'lost');
export const flying = k => !!(k.drive && k.drive.fly);

// ---- co je pod letadlem ----
const HOUSE = [0.5, 0.5, 0.6, 0.9, 1.5, 1.4], TALL = { [B.POWER]: 2.2, [B.NUCLEAR]: 3, [B.SMELTER]: 1.8, [B.HQ]: 1.6, [B.TOWER]: 1.3, [B.WIND]: 3.2, [B.WELL]: 0.4, [B.DEPOT]: 0.45, [B.RDEPOT]: 0.5 };
const FLAT = new Set([B.AIRPORT, B.AIRPORT_L, B.HELIPORT, B.LOAD, B.UNLOAD, B.PAX, B.STOP, B.RSTOP, B.PORT, B.YARD, B.SOLAR, B.STORE]);
// Jak vysoko nad zem sahá to, co na poli stojí (v polích).
export function tall(x, y) {
  if (!inMap(x, y)) return 0; const b = state.bld[y][x];
  if (b) return b === B.HOUSE ? HOUSE[houseType(x, y)] ?? 0.6 : TALL[b] ?? (FLAT.has(b) ? 0.15 : 1);
  return state.bridge[y][x] ? 0.6 : state.map[y][x] === T.FOREST ? 0.5 : 0;
}
const homeOfAir = k => state.stations.find(s => (s.air || s.heli) && s.x === k.home.x && s.y === k.home.y);
const portAt = (x, y, heli) => state.stations.find(s => (heli ? s.heli : s.air) && x > s.x - 1.1 && x < s.x + stW(s) - 0.3 && y > s.y - 0.9 && y < s.y + stH(s) - 0.1) || null;
const level = (x, y, st) => st ? tileBase(st.x, st.y) : groundAt(x + 0.5, y + 0.5);   // hladina země pod letadlem
function settle(k, st) { k.g = level(k.x, k.y, st); k.z = k.drive.h - k.g * HL; k.zp = k.z; }

// ---- převzetí a předání ----
export function takeFly(k) { if (!canFly(k) || flying(k)) return flying(k); begin(k); Object.assign(k.drive, { fly: true, mode: 'wait', pitch: 0, help: true }); toAir(k); return true; }
export function setStick(k, steer, pitch, gas) { const D = k.drive; if (!D || !D.fly || D.mode === 'lost') return; D.steer = clamp(steer, -1, 1); D.pitch = clamp(pitch, -1, 1); if (gas !== undefined) D.gas = clamp(gas, 0, 1); }
// Je letadlo už v místě, kde ho může hráč převzít?
function toAir(k) {
  const D = k.drive; if (k.ph !== 'cruise' && k.ph !== 'circle' && !(k.ph === 'land' && !isHeli(k) && k.z > 0.4) && !(k.ph === 'take' && k.z > 0.1)) return false;
  Object.assign(D, { mode: 'air', gas: isHeli(k) ? clamp(k.v / modelOf(k).speed, 0, 1) : clamp((k.v / modelOf(k).speed - 0.45) / 0.65, 0.3, 1), h: (k.g || 0) * HL + (k.z || 0) }); fly(k); return true;
}
const fly = k => { Object.assign(k, { ph: 'fly', fp: [], fs: 0, rw: null, stand: null, apt: null, loc: null, toHangar: false, hold: 0 }); if (isHeli(k)) k.pad = k.from = null; state.hudDirty = true; };
// Letadlo si vezme zpátky pilot, kdykoli za letu i na dráze. Bez pilota (lost) jen při načtení hry (force).
export function flyOver(k, force) {
  const D = k.drive; if (D.mode === 'lost' && !force) return true; if (D.sp >= 0) state.speedIndex = D.sp; delete k.drive; state.hudDirty = true;
  if (D.mode === 'roll') {   // dokončí rozjezd z místa, kde letadlo je
    const st = stationById(k.apt), m = modelOf(k).speed / PACE, L = layoutOf(st), u = k.x - st.x + 0.5, run = Math.max(0.3, L.lift - u), v = Math.min(m * 0.8, 0.3), p = pen(k.x, k.y, 0);
    p.line(run, { v, ac: v * v / 2 / run, z: 0.12 }).line(Math.max(0.4, L.x1 - u - run + 0.6), { v: m, ac: 0.004, z: 0.12 + AIR.gateZ * 0.3, n: 'rel' }).line(4 + m * 4, { v: m, ac: 0.004, z: AIR.gateZ, n: 'air' }); k.fp = p.list; k.fs = 0;
  } else if (D.mode === 'air' || D.mode === 'lost') {
    Object.assign(k, { ph: 'cruise', fp: [], fs: 0, toId: null, vz: 0, hold: 0 }); if (isHeli(k)) { k.vx = Math.cos(k.hd) * k.v; k.vy = Math.sin(k.hd) * k.v; k.apt = null; }
  }
  return true;
}

// ---- krok ----
// Volá stepPlane a stepHeli před vlastním krokem. true = hotovo, false = vozidlo zatím řídí hra.
export function flyStep(k) {
  const D = k.drive, m = modelOf(k);
  if (D.mode === 'lost') return lostStep(k, m);
  if (D.mode === 'wait') {
    if (toAir(k)) return true; if (isHeli(k) || k.ph !== 'take' || k.fp.length > 3) return false;
    Object.assign(D, { mode: 'roll', gas: 0, idle: 0 }); k.v = 0; k.hd = 0; k.fp = [];   // srovnané na začátku dráhy: teď řídí hráč
  }
  if (D.mode === 'roll') return rollStep(k, m);
  return isHeli(k) ? heliStep(k, m) : airStep(k, m);
}
const move = (k, d) => { k.x += Math.cos(k.hd) * d; k.y += Math.sin(k.hd) * d; k.odo = (k.odo || 0) + d; k.driven = (k.driven || 0) + d; };
// Rozjezd: letadlo se drží osy dráhy samo. Kdo nestihne vzlétnout, dobrzdí a pilot s ním zajede na stání.
function rollStep(k, m) {
  const D = k.drive, st = stationById(k.apt); if (!st) { flyOver(k); return true; }
  const L = layoutOf(st), vs = m.speed * STALL, u = k.x - st.x + 0.5, a = vs * vs / (1.1 * (L.exit - L.hold - L.r)); k.g = tileBase(st.x, st.y); k.z = 0; k.bk = 0; k.pt = (k.pt || 0) * 0.8;
  const want = D.gas > 0.04 ? m.speed * 1.1 * D.gas : 0; k.v = want > k.v ? Math.min(want, k.v + a) : Math.max(want, k.v - a * 1.5); D.idle = k.v ? 0 : D.idle + 1; if (D.idle > IDLE) { flyOver(k); return true; }
  D.ready = k.v >= vs * 1.05; move(k, k.v);
  if (k.v < vs && u > L.exit - L.r - 0.15) { notify('🛑 <b>' + vehName(k) + '</b> nemělo na vzlet dost rychlosti. Pilot s ním zajede na stání, zkus to znovu s plynem naplno.'); touch(k, st, false); return true; }
  if (D.ready && (D.pitch > 0.2 || u > L.x1 - 0.5)) { D.h = k.g * HL + 0.02; D.mode = 'air'; D.up = 26; fly(k); }   // D.up = kolik kroků po odlepení stoupá i bez páky
  return true;
}
// Přiblížení na letiště st: u = kolik polí zbývá k místu dosednutí, dy = bokem od osy, want = výška sestupové čáry, on = letadlo je v trychtýři před dráhou a míří na ni.
export function approach(k, st) {
  const L = layoutOf(st), g = airGeom(st).rw0, u = g.x + L.touch - k.x, dy = k.y - g.y, z = k.drive ? k.drive.h - tileBase(st.x, st.y) * HL : k.z || 0, hd = wrap(k.hd || 0), want = clamp(u * SLOPE, 0, 3);
  return { u, dy, z, want, off: z - want, on: u > -L.x1 + 1 && u < 12 && Math.abs(dy) < 0.9 + 0.3 * Math.max(0, u) && Math.abs(hd) < 1.05 && z < want + 2.2 };
}
// Letiště, na které se teď naviguje: to z trasy, nebo bližší, když je hráč u něj.
export function target(k) {
  const heli = isHeli(k), m = modelOf(k), all = state.stations.filter(s => heli ? s.heli : s.air && canLand(k, m, s)), goal = k.returning ? homeOfAir(k) : curStop(k), d = s => Math.hypot(s.x + stW(s) / 2 - k.x, s.y + stH(s) / 2 - k.y), near = all.slice().sort((a, b) => d(a) - d(b))[0];
  const g = all.includes(goal) ? goal : near; return !g ? null : near && near !== g && d(near) < 9 && d(g) > 16 && !heli && approach(k, near).on ? near : g;
}
function airStep(k, m) {
  const D = k.drive, vn = m.speed, vs = vn * STALL, st = target(k), A = st && approach(k, st); let s = D.steer || 0, p = D.pitch || 0, soft = false;
  D.idle = 0; D.assist = !!(A && A.on && D.help && D.gas < 0.8 && !D.up);
  if (D.up) { D.up--; if (p > -0.2) p = Math.max(p, 0.55); }
  if (D.assist) {   // pomoc s přistáním: s puštěnou pákou se srovná na osu dráhy a drží sestupovou čáru
    if (Math.abs(s) < 0.15) s = clamp(wrap(clamp(-(A.dy + Math.sin(k.hd) * k.v * 9) * 0.55, -0.75, 0.75) - k.hd) * 3, -1, 1);   // počítá s tím, kam letadlo ještě dojede, než se srovná
    if (Math.abs(p) < 0.15) { const vz = A.off < -0.12 && A.u > 0.5 ? 0 : -k.v * SLOPE * (A.u > 0 ? 1 : 0.6) - A.off * 0.06; p = clamp(Math.asin(clamp(vz / Math.max(k.v, 0.01), -0.6, 0.6)) / 0.45, -1, 1); soft = true; }
    if (!runwayBusy(st, k) && A.u < 8) k.rw = st.id;   // dráha je zamluvená, ostatní počkají
  } else k.rw = null;
  if (k.x < -EDGE || k.y < -EDGE || k.x > N + EDGE || k.y > NY + EDGE) { D.edge = 30; } if (D.edge) { const w = wrap(Math.atan2(NY / 2 - k.y, N / 2 - k.x) - k.hd); D.edge = Math.abs(w) < 0.3 ? 0 : D.edge; if (D.edge) s = clamp(w * 2, -1, 1); }   // okraj mapy letadlo otočí
  const want = vn * (0.45 + 0.65 * (D.assist ? Math.min(D.gas, 0.38) : D.gas)); k.v += clamp(want - k.v, -vn / 110, vn / 60) - Math.sin(k.pt || 0) * vn * 0.008;
  const lack = Math.max(0, (vs - k.v) / vs); D.stall = k.v < vs * 1.12;
  if (lack > 0) p = Math.min(p, -0.5);   // přetažení: příď klesne a letadlo znovu nabere rychlost
  const top = D.h - level(k.x, k.y) * HL; if (top > CEIL - 1) p = Math.min(p, CEIL - top);
  k.bk = (k.bk || 0) + (s * 0.75 - (k.bk || 0)) * 0.1; k.pt = (k.pt || 0) + (p * 0.45 - (k.pt || 0)) * (soft ? 0.2 : 0.09); k.hd = wrap(k.hd + k.bk / 0.75 * 0.036 * clamp(vn / Math.max(k.v, 0.01), 0.8, 1.4));
  let vz = k.v * Math.sin(k.pt) - lack * vn * 0.3; const over = portAt(k.x, k.y); if (over && canLand(k, m, over)) { const z = D.h - tileBase(over.x, over.y) * HL; if (z < 0.7 && D.pitch > -0.6) vz = Math.max(vz, -0.012 - z * 0.05); }   // podrovnání nad dráhou
  if (D.assist && over && over.id === st.id) k.y -= clamp(A.dy, -0.6, 0.6) * 0.06;   // nad dráhou ho jemně stáhne k ose
  D.vz = vz; D.h += vz; move(k, k.v * Math.cos(k.pt)); settle(k, over);
  if (over && k.z <= 0) return arrive(k, m, over);
  if (k.z <= tall(Math.round(k.x), Math.round(k.y)) && !over || k.z <= 0) impact(k);
  return true;
}
// Dosednutí na letišti: kdy je to přistání a kdy náraz.
function arrive(k, m, st) {
  const D = k.drive, a = Math.abs(Math.sin(k.hd)), sink = -D.vz / m.speed; k.z = 0; D.h = tileBase(st.x, st.y) * HL;
  if (!canLand(k, m, st) || sink > 0.45 || a > 0.85) { impact(k); return true; }
  if (sink > 0.24 || a > 0.6) { D.h += 0.12; k.z = 0.12; k.pt = 0.12; k.v *= 0.9; D.bounce = (D.bounce || 0) + 1; if (D.bounce < 4) { state.sfxQ.push('bump'); return true; } }   // odskočí, hráč to může srovnat
  const off = Math.abs(k.y - airGeom(st).rw0.y), n = (off < 0.36 ? 1 : 0) + (sink < 0.13 ? 1 : 0) + (D.bounce ? 0 : 1); D.grade = n; state.sfxQ.push('bump');
  notify('🛬 <b>' + vehName(k) + '</b>: ' + ['nouzové', 'tvrdé', 'dobré', 'ukázkové'][n] + ' přistání ' + '★'.repeat(n) + '☆'.repeat(3 - n) + '. Pilot zajede na stání, ' + (k.load ? 'cestující vystoupí.' : 'letadlo se naloží.')); touch(k, st, true); return true;
}
// Letadlo je na zemi: dobrzdí, sjede z dráhy a dál ho vede pilot stejně jako po každém přistání (airtraffic.js).
function touch(k, st, landed) {
  const L = layoutOf(st), X = v => st.x + v - 0.5, Y = v => st.y + v - 0.5; if (k.drive.sp >= 0) state.speedIndex = k.drive.sp; const grade = k.drive.grade; delete k.drive; if (landed) k.landed = { n: grade, at: state.tick, id: st.id };
  const p = { x: k.x, y: clamp(k.y, Y(L.rwY - 0.2), Y(L.h) - 0.1), h: k.hd }; k.y = p.y; k.stand = null; takeStand(k, st, true);
  Object.assign(k, { apt: st.id, rw: st.id, loc: null, toHangar: false, z: 0, zp: 0, bk: 0, g: tileBase(st.x, st.y) }); const run = X(L.exit) - L.r - p.x, o = { v: L.taxi, ac: clamp(k.v * k.v / 2 / Math.max(0.4, run * 0.7), 0.004, 0.03), z: 0 };   // brzdí tak, aby do odbočky zpomalilo
  if (run > 0.8 && Math.cos(k.hd) > 0.7) { const a = Math.atan2(Y(L.rwY) - p.y, run), q = pen(p.x, p.y, a).line(Math.hypot(run, Y(L.rwY) - p.y), o).turn(-Math.PI / 2 - a, L.r, o); go(k, 'land', q.line(q.y - Y(L.taxiY + L.r), o).list); }   // dojede po dráze k odbočce
  else go(k, 'land', flyPath(p, { x: X(L.exit), y: Y(L.taxiY + L.r), h: -Math.PI / 2 }, L.r, o));
  k.fp[k.fp.length - 1].n = 'rel'; order(k, st);
}
// Přistálo se jinde, než kam velela trasa: když je letiště v trase (a cestující sem jedou), platí to za obsloužení této zastávky.
function order(k, st) { const o = ordersOf(k), i = o.findIndex(q => q.id === st.id), s = curStop(k); if (i >= 0 && s && s.id !== st.id && (!k.load || k.dest === stationTown(st))) { k.oi = i; k.at = null; } }

// ---- vrtulník ----
// Plyn = rychlost dopředu, páka do stran otáčí, nahoru a dolů stoupá a klesá. S puštěnou pákou visí na místě a nad zemí se sám zastaví.
function heliStep(k, m) {
  const D = k.drive, vn = m.speed; let s = D.steer || 0; if (k.x < -EDGE || k.y < -EDGE || k.x > N + EDGE || k.y > NY + EDGE) D.edge = 30; if (D.edge) { const w = wrap(Math.atan2(NY / 2 - k.y, N / 2 - k.x) - k.hd); if (Math.abs(w) < 0.3) D.edge = 0; else s = clamp(w * 2, -1, 1); }
  const f = D.gas * vn, dv = clamp(f - k.v, -vn / 45, vn / 60); k.v = Math.max(0, k.v + dv); k.rpm = 1; D.stall = false; D.assist = false;
  D.vz = (D.vz || 0) + ((D.pitch || 0) * HELI.climb * 0.8 - (D.vz || 0)) * 0.12; const st = portAt(k.x, k.y, true), x = Math.round(k.x), y = Math.round(k.y), top = D.h - level(k.x, k.y) * HL; if (top > CEIL - 2 && D.vz > 0) D.vz = 0;
  k.bk = (k.bk || 0) + (s * 0.35 * (0.3 + k.v / vn) - (k.bk || 0)) * 0.1; k.pt = (k.pt || 0) + (-0.12 * k.v / vn - dv / vn * 2.5 - (k.pt || 0)) * 0.1; D.turn = (D.turn || 0) + (s * 0.042 - (D.turn || 0)) * 0.15; k.hd = wrap(k.hd + D.turn);
  D.h += D.vz; move(k, k.v); settle(k, st); const floor = (st ? 0 : tall(x, y)) + 0.22;
  if (k.z < floor - 0.1 && k.v > vn * 0.4 && !st) { impact(k); return true; }   // v rychlosti narazil do země, domu nebo stromů
  if (st && k.z < 0.6 && k.v < vn * 0.45 && D.vz <= 0) {   // nad heliportem klesá: dosedne na nejbližší volnou plochu
    const free = freePads(st, k).sort((a, b) => Math.hypot(padPos(st, a).x - k.x, padPos(st, a).y - k.y) - Math.hypot(padPos(st, b).x - k.x, padPos(st, b).y - k.y)); D.full = !free.length;
    if (free.length) { const sp = D.sp; if (sp >= 0) state.speedIndex = sp; delete k.drive; Object.assign(k, { pad: { id: st.id, n: free[0] }, from: null, apt: st.id, ph: 'land', tw: 0, vz: 0, landed: { n: 3, at: state.tick, id: st.id } }); order(k, st); notify('🚁 <b>' + vehName(k) + '</b> přistává na ploše.'); state.hudDirty = true; return true; }
  } else D.full = false;
  if (k.z < floor) { D.h += (floor - k.z) * 0.3; if (D.vz < 0) D.vz = 0; settle(k, st); }
  return true;
}

// ---- pád ----
function lostStep(k, m) {
  const D = k.drive; k.v += clamp(m.speed * 1.15 - k.v, -m.speed / 60, m.speed / 60); k.pt = (k.pt || 0) + (-0.62 - (k.pt || 0)) * 0.03; k.bk = (k.bk || 0) + (0.3 - (k.bk || 0)) * 0.02; k.hd = wrap(k.hd + 0.0015); D.vz = k.v * Math.sin(k.pt); D.h += D.vz; move(k, k.v * Math.cos(k.pt)); settle(k, null);
  if (k.z <= tall(Math.round(k.x), Math.round(k.y))) crashPlane(k); return true;
}
// Náraz při ručním řízení.
function impact(k) {
  if (settings.crashDamage !== false) return crashPlane(k);
  const D = k.drive; D.h += Math.max(0, 0.6 - k.z); settle(k, null); D.mode = 'air'; k.pt = 0.2; k.vz = 0.02; flyOver(k); notify('🛟 <b>Bezpečný režim:</b> pilot ' + (isHeli(k) ? 'vrtulník' : 'letadlo') + ' na poslední chvíli zvedl a letí dál sám. Nic se nestalo.');
}

// ---- údaje pro obrazovku ----
// tgt = letiště, turn = kam zatočit (rad od přídě), dist = pole; app = přiblížení (jen letadlo); warn = nejdůležitější varování.
export function flyInfo(k) {
  const D = k.drive || {}, st = target(k), out = { mode: D.mode, name: st ? st.name : null, dist: null, turn: null, app: null, warn: null, busy: false, vs: modelOf(k).speed * STALL };
  if (st) {
    const heli = isHeli(k), A = !heli && approach(k, st), g = heli ? { x: st.x + 0.5, y: st.y + 0.9 } : A.on ? { x: airGeom(st).rw0.x + 1, y: airGeom(st).rw0.y } : gateOf(st, 7); out.dist = Math.hypot((heli ? g.x : airGeom(st).rw0.x) - k.x, (heli ? g.y : airGeom(st).rw0.y) - k.y);
    out.turn = wrap(Math.atan2(g.y - k.y, g.x - k.x) - k.hd); out.app = A && A.on ? A : null; out.busy = !heli && !!out.app && runwayBusy(st, k);
  }
  if (D.mode !== 'air') return out; if (D.stall) { out.warn = 'stall'; return out; }
  if (!portAt(k.x, k.y, isHeli(k)) && !(out.app && Math.abs(out.app.off) < 0.6)) for (let i = 1; i < 6; i++) {   // co leží v příštích polích po směru letu
    const x = k.x + Math.cos(k.hd) * i, y = k.y + Math.sin(k.hd) * i, h = D.h + (D.vz || 0) / Math.max(k.v, 0.02) * i; if (k.v > 0.02 && h < level(x, y) * HL + tall(Math.round(x), Math.round(y)) + 0.15) { out.warn = 'low'; break; } }
  if (!out.warn && D.edge) out.warn = 'edge'; return out;
}
export const flyNote = k => k.drive.mode === 'lost' ? '🪂 <b class="neg">bez pilota padá</b>' : k.drive.mode === 'wait' ? '🎮 převezmeš ho na dráze' : '🎮 řídíš z kabiny';
