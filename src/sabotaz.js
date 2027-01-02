// Sabotáž: hráč pěšky nastraží nálož na vozidlo, zastávku, nádraží, depo nebo most soupeře, uteče a po 15 s to bouchne. Simulace, nezná obrazovku (tlačítko: lab/world3d/walkui.js, záblesk: moving.js).
// Pravidla: lidem se nikdy nic nestane (vozidlo je prázdné), okolí zůstane celé, na vlastní věci, města a podniky to nejde. Soupeř škodu zaplatí sám: vozidlo koupí znovu, stavbu postaví znovu.
// state.bomb = { t: kolik kroků zbývá, co: firma, k: číslo vozidla, nebo x, y stavby, what: název, risk } se neukládá. Vypínač a paměť, kolikrát už to hráč udělal, jsou v state.rivals (off, heat), takže platí pro celou hru.
import { B, COST, SIZE, bridgeType } from './config.js';
import { state, notify } from './state.js';
import { czk } from './currency.js';
import { asFirm } from './owner.js';
import { stW, stH } from './world.js';
import { razeBuilding, razeBridge, bridgeRun } from './buildings.js';
import { roadOwner, railOwner } from './owner.js';
import { isTrain, vehName } from './trucks.js';
import { trainPoints } from './traffic.js';
import { yearOf } from './eras.js';
import { change, ratingOf, ratingName } from './rating.js';
import { book } from './finance.js';
import { destroyVehicle, playSound } from './wreck.js';
import { storyOn } from './story.js';
import { firmById, controlled, rivalNews } from './rivals.js';
import { distTo, placeOf } from './walk.js';

export const SAB = { fuse: 300, reach: 0.4, look: 4, base: 0.08, house: 0.015, houses: 0.4, car: 0.04, cars: 0.2, again: 0.12, close: 2.5, closeUp: 0.25, max: 0.9, forget: 120, rate: 150 };   // fuse = kroků do výbuchu (20 za s), forget = za kolik dní se na jeden pokus zapomene, close = blíž než tolik polí hráče vidí spíš
const kc = v => v.toLocaleString('cs-CZ') + ' ' + czk(), war = () => { const y = yearOf(state.day, state.startYear); return y >= 1939 && y <= 1945; };
export const sabotageOn = () => !!state.rivals && !state.rivals.off && !storyOn() && !war();   // za války se nálože ve hře nepoužívají
const heat = () => { const h = state.rivals.heat; return h ? Math.max(0, h.n - Math.floor((state.day - h.day) / SAB.forget)) : 0; };
const rect = (o, w, h, x, y) => Math.hypot(Math.max(0, o.x - 0.5 - x, x - o.x - w + 0.5), Math.max(0, o.y - 0.5 - y, y - o.y - h + 0.5));
const foe = co => { const f = co && firmById(co); return f && !controlled(f) ? f : null; };
// Jak pravděpodobně hráče někdo uvidí: domy a provoz v okolí a nedávné pokusy.
export function riskAt(x, y) {
  const X = Math.round(x), Y = Math.round(y), R = SAB.look; let homes = 0; for (let b = Y - R; b <= Y + R; b++) for (let a = X - R; a <= X + R; a++) if (state.bld[b] && state.bld[b][a] === B.HOUSE) homes++;
  const cars = state.trucks.filter(k => k.out && !k.air && Math.abs(k.x - x) < R && Math.abs(k.y - y) < R).length;
  return Math.round(Math.min(SAB.max, SAB.base + Math.min(SAB.houses, homes * SAB.house) + Math.min(SAB.cars, Math.max(0, cars - 1) * SAB.car) + heat() * SAB.again) * 20) / 20;
}
// Co má hráč na dosah: { co, k | x, y, what, risk, cost }, nebo null. Vozidlo má přednost před stavbou.
export function bombTarget() {
  const W = state.walk; if (!W || W.swim || state.bomb || !sabotageOn()) return null; let best = null, bd = SAB.reach;
  for (const k of state.trucks) {
    if (!k.co || !k.out || !foe(k.co) || Math.abs(k.x - W.x) > 9 || Math.abs(k.y - W.y) > 9) continue;
    const d = isTrain(k) ? Math.min(...trainPoints(k).map(p => Math.hypot(p.x - W.x, p.y - W.y))) - 0.15 : distTo(k, W.x, W.y); if (d <= bd) { bd = d; best = { co: k.co, k: k.id, what: vehName(k), at: k }; }
  }
  if (!best) for (const s of state.stations) if (foe(s.co)) { const d = rect(s, stW(s), stH(s), W.x, W.y); if (d <= bd) { bd = d; best = { co: s.co, x: s.x, y: s.y, what: (s.rail ? 'Nádraží' : 'Zastávka') + ' firmy ' + foe(s.co).name, at: s }; } }
  if (!best) for (const o of state.depots) if (foe(o.co)) { const z = SIZE[state.bld[o.y][o.x]] || 1, d = rect(o, z, z, W.x, W.y); if (d <= bd) { bd = d; best = { co: o.co, x: o.x, y: o.y, what: 'Depo firmy ' + foe(o.co).name, at: o }; } }
  if (!best) for (let y = Math.round(W.y) - 1; y <= Math.round(W.y) + 1; y++) for (let x = Math.round(W.x) - 1; x <= Math.round(W.x) + 1; x++) {   // most: nálož patří na pole, u kterého hráč stojí
    const co = state.bridge[y] && state.bridge[y][x] && (railOwner(x, y) || roadOwner(x, y)); if (!foe(co)) continue;
    const d = rect({ x, y }, 1, 1, W.x, W.y); if (d <= bd) { bd = d; best = { co, x, y, bridge: true, what: 'Most firmy ' + foe(co).name, at: { x, y } }; }
  }
  if (!best) return null; const { at, ...q } = best; return { ...q, risk: riskAt(at.x, at.y), cost: COST.charge };
}
// Nastraží nálož na to, co je na dosah. Vrací zprávu pro hráče.
export function plantBomb() {
  const q = bombTarget(); if (!q) return 'Na dosah není nic, co patří soupeři.'; if (state.money < q.cost) return 'Nálož stojí ' + kc(q.cost) + ', nemáš dost peněz.';
  state.money -= q.cost; book('sabot', -q.cost); state.bomb = { ...q, t: SAB.fuse }; state.hudDirty = true; playSound('door'); return '🧨 Nálož je nastražená. Uteč co nejdál!';
}
// Kde nálož právě je (jede s vozidlem), nebo null, když už není co ničit.
export function bombAt() {
  const b = state.bomb; if (!b) return null; if (b.k) { const k = state.trucks.find(t => t.id === b.k && t.co === b.co); return k && k.out ? { ...(isTrain(k) ? { x: k.x, y: k.y } : placeOf(k)), o: k } : null; }
  if (b.bridge) return state.bridge[b.y][b.x] ? { x: b.x, y: b.y, o: { x: b.x, y: b.y } } : null;
  const o = state.stations.find(s => s.co === b.co && s.x === b.x && s.y === b.y), d = state.depots.find(s => s.co === b.co && s.x === b.x && s.y === b.y), z = d && SIZE[state.bld[d.y][d.x]] || 1; return o ? { x: o.x + stW(o) / 2 - 0.5, y: o.y + stH(o) / 2 - 0.5, o } : d ? { x: d.x + z / 2 - 0.5, y: d.y + z / 2 - 0.5, o: d } : null;
}
// Každý krok simulace. luck = náhoda 0–1 (test si ji určí sám).
export function bombStep(luck = Math.random) {
  const b = state.bomb; if (!b) return; if (--b.t > 0) { if (b.t % (b.t > 100 ? 20 : 8) === 0) playSound('tick'); return; }
  const p = bombAt(), f = firmById(b.co), W = state.walk;
  if (b.bridge && p && vehicleOn(bridgeRun(b.x, b.y))) { b.t = 1; return; }   // lidem se nic nestane: počká, až bude most prázdný
  state.bomb = null; if (!p || !f) return notify('🧨 <b>Nálož nevybuchla.</b> ' + b.what + ': našli ji dřív, než se stačilo něco stát.');
  const near = W && Math.hypot(W.x - p.x, W.y - p.y) < SAB.close, risk = Math.min(SAB.max, b.risk + (near ? SAB.closeUp : 0)), seen = luck() < risk; let loss = 0;
  if (b.k) { loss = p.o.price || 0; destroyVehicle(p.o, { quiet: true, pop: '💥' }); } else if (b.bridge) {
    const run = bridgeRun(b.x, b.y); loss = run.length * bridgeType(state.bridge[b.y][b.x]).cost; f.infra = Math.max(0, f.infra - loss); asFirm(f, () => razeBridge(b.x, b.y));
    for (const l of f.lines) if (l.ready === true) { l.ready = false; l.tries = 0; if (l.kind === 'train') l.i = 0; }   // linky firmy si cestu projdou a opraví, co chybí
    for (const q of run) state.pops.push({ x: q.x, y: q.y, t: 0, text: '💥', color: '#ff6b5c' });
  } else {
    const s = p.o, rail = s.rail; loss = s.orders || s.kind ? (rail ? COST.railStation * (s.len || 1) : COST.stop) : rail ? COST.railDepot : COST.depot;
    f.infra = Math.max(0, f.infra - loss); asFirm(f, () => razeBuilding(b.x, b.y)); for (const l of f.lines) if (l.ready === true && brokenBy(f, l, s)) { l.ready = false; l.tries = 0; l.i = 0; } state.pops.push({ x: b.x, y: b.y, t: 0, text: '💥', color: '#ff6b5c' });
  }
  state.rivals.heat = { n: heat() + 1, day: state.day }; (state.booms || (state.booms = [])).push({ x: p.x, y: p.y, big: !b.k }); playSound('boom'); state.hudDirty = true; state.redraw = true;
  const town = state.towns.reduce((a, t) => { const d = Math.hypot(t.x - p.x, t.y - p.y); return !a || d < a.d ? { t, d } : a; }, null); let end = ' Nikdo tě neviděl.';
  if (seen) { state.money -= COST.caught; book('sabot', -COST.caught); end = ' <b>Někdo tě ale poznal' + (near ? ', stál jsi moc blízko' : '') + '.</b> Pokuta ' + kc(COST.caught); if (town) { change(town.t, -SAB.rate); end += ' a horší hodnocení v <b>' + town.t.name + '</b>: ' + ratingName(town.t) + ' (' + ratingOf(town.t) + ')'; } end += '.'; }
  rivalNews(f, (b.k ? 'někdo odpálil prázdné vozidlo' : b.bridge ? 'někdo odpálil prázdný most' : 'někdo odpálil prázdnou stavbu') + ', škoda ' + kc(loss) + '. Nikdo nebyl zraněn.');
  notify('💥 <b>' + b.what + '</b>: zničeno. ' + (b.k ? 'Vozidlo bylo prázdné' : b.bridge ? 'Na mostě nikdo nebyl' : 'Uvnitř nikdo nebyl') + ', nikomu se nic nestalo.' + end); return { seen, near, loss };
}
// Je na některém z polí run vozidlo (u vlaku kterákoli část)?
const vehicleOn = run => state.trucks.some(k => k.out && !k.air && !k.ship && (isTrain(k) ? trainPoints(k) : [placeOf(k)]).some(p => run.some(q => Math.abs(p.x - q.x) < 0.75 && Math.abs(p.y - q.y) < 0.75)));
// Patří zničená zastávka nebo depo k lince? Pak linka stojí, dokud ji firma neopraví.
const brokenBy = (f, l, s) => s.kind ? Object.keys(f.stops || {}).some(key => f.stops[key] === s.id && (key === String(l.a) || key === String(l.b) || (l.kind === 'train' && (key === 'v' + l.a || key === 'v' + l.b)))) : s.rail ? !!l.plan && l.plan.d[0] === s.x && l.plan.d[1] === s.y : l.kind !== 'train';
