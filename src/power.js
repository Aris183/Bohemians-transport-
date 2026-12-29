// Napájení troleje: elektrárna → vedení na stožárech → měnírna u trati → trolej. Simulace, nezná obrazovku (kreslení je v powerart.js).
// Vedení: mřížka state.pline[y][x] = maska spojů do čtyř sousedů (bit i = směr DOORS[i]: +x, +y, −x, −y), 0 = žádné. Stožáry se neukládají, dopočítají se.
// Měnírny: state.subs = [{ x, y }] (budova B.SUBST, 1×1). Měnírna napájí trolej, která visí na sousedním poli.
// Hraniční rozvodny: state.exports = [{ x, y, mwh, last }] (budova B.EXPORT, 1×1 na okraji mapy). Prodávají přebytek sousedům, viz „prodej sousedům“ níže.
// Odběratelé: podniky (POWER_USE v config.js) a města. Vedení končí přímo u podniku, nebo u kteréhokoli domu města (připojí celé město). Viz „spotřeba podniků a měst“ níže.
// Co je s čím spojené, se počítá jen po změně staveb (mezipaměť s podpisem), výkon a spotřeba jednou za ekonomický krok (1 s při ×1).
import { bonus, serviceOf } from './stoprating.js';   // dobře obsluhovaná zastávka = větší výroba
import { czk } from './currency.js';
import { state, notify } from './state.js';
import { N, NY, T, B, SIZE, COST, DEMOLISH_COST, POWER, EXPORT, RATE, RENEW, renewOf, MWH_PER_COAL, POWER_USE, DAY_TICKS, INDUSTRY_TYPES, industryOfCode, levelOf } from './config.js';
import { DOORS, inMap, depotDoor, dgLinks, rectDist, countTiles } from './world.js';
import { isElectric, locoOf } from './trucks.js';
import { chargeMW, chargeStep, evOn } from './ebus.js';
import { spend } from './buildings.js';
import { book } from './finance.js';
import { nuclearMW, nuclearMax } from './nuclear.js';
import { noteTown } from './growth.js';
import { renewMW, renewMax, renewAt, calmText, canGive, canTake, runStores, windNow, sunNow } from './renew.js';

const has = (x, y, i) => !!(state.pline[y][x] & (1 << i));
const PLANTS = [B.POWER, B.NUCLEAR, B.WIND, B.SOLAR], isPlant = b => PLANTS.includes(b), plantList = () => [...state.inds.power, ...state.inds.nuclear, ...state.renew.filter(r => r.kind !== 'store')], storeList = () => state.renew.filter(r => r.kind === 'store');   // elektrárny; další druh se přidá sem a do plantMW, plantBase a plantMax
const nuke = p => !!p.id;   // jaderná (má jméno: Dukovany, Temelín), jinak uhelná
const green = p => !!p.kind, coalP = p => !nuke(p) && !green(p);   // vítr nebo slunce (renew.js); uhelná elektrárna
const useKind = b => { const k = b && industryOfCode(b); return POWER_USE[k] ? k : null; };   // podnik, který bere proud
const townAt = (x, y) => state.bld[y][x] === B.HOUSE ? state.towns.find(t => t.id === Math.floor(state.house[y][x] / 8)) || null : null;
const isStation = b => b === B.SUBST || b === B.EXPORT, isDepot = b => b === B.DEPOT, roadDepots = () => state.depots.filter(d => !d.co && !d.rail && !d.air && !d.heli), isBig = b => isPlant(b) || b === B.STORE || !!useKind(b);   // isBig = velká budova, vedení z ní vychází portálem
const termAtTile = (x, y) => { const b = state.bld[y][x]; return isBig(b) || isStation(b) || isDepot(b) || (b === B.HOUSE && !!townAt(x, y)); };   // na těchto budovách vedení začíná a končí
const bits = m => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1) + (m >> 3 & 1);
const straight = m => m === 5 || m === 10;            // vedení polem jen prochází po ose x nebo y

// ---- výkon a spotřeba (v MW) ----
// Kotle elektrárny: p.heat = plynulý průměr spalovaného uhlí (ks za krok). Rychle se roztopí a pomalu chladne, aby proud mezi dvěma dodávkami uhlí nekolísal.
export function heatStep(p, burned) {
  const h = p.heat || 0, d = burned - h;
  p.heat = Math.abs(d) < 0.025 ? burned : Math.round((h + d / (d > 0 ? POWER.heatUp : POWER.heatDown)) * 1000) / 1000;
}
const plantBase = p => coalP(p) ? POWER.base : 0;                                 // záložní výkon uhelné elektrárny bez uhlí: stačí na pomalý vlak, neprodává se. Jaderná bez paliva stojí
export const plantMW = p => green(p) ? renewMW(p) : nuke(p) ? nuclearMW(p) : POWER.base + (p.heat || 0) * MWH_PER_COAL;
export const plantMax = p => green(p) ? renewMax(p) : nuke(p) ? nuclearMax(p) : POWER.base + levelOf(p).out * MWH_PER_COAL;   // s dostatkem uhlí nebo paliva
const starved = p => plantMW(p) - plantBase(p) < (plantMax(p) - plantBase(p)) * 0.5 || !plantMax(p);   // elektrárně chybí uhlí nebo palivo (nebo se teprve staví)
export const locoMW = k => Math.round(locoOf(k).power * POWER.loco * 10) / 10;   // odběr jedoucí lokomotivy

// ---- sítě ----
// Ostrov = všechno, co je vodivě spojené: { plants, stores, subs, exports, gen (výkon elektráren), avail (výkon i s tím, co umí přidat úložiště), supply (výkon i s tím, co úložiště právě přidává), take (nabíjení úložišť), sale (kolik MW se právě prodává), demand, trains, moving, level }, level: 'ok' | 'weak' (málo proudu) | 'none' (bez elektrárny, nebo jen s jadernou, která stojí).
let cache = null, steps = 0, warned = -999;
export const touchPower = () => { cache = null; };   // zavolej po každé změně troleje, vedení a měníren
const occupied = (x, y) => !!(state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.bridge[y][x]);
// Na velké mapě se pole procházejí po kouskách během 20 kroků (scan), aby se hra jednou za vteřinu nezastavila.
let scan = null;   // rozdělaný otisk { ref: sítě, ke kterým patří, y: další řádek, h }
const START = () => N + (NY - N) * 65536;
function rows(h, from, to) {
  const add = v => { h = Math.imul(h ^ v, 16777619); };
  for (let y = from; y < to; y++) { const w = state.wire[y], l = state.pline[y]; for (let x = 0; x < N; x++) if (w[x] || l[x]) add((y * N + x) * 64 + (w[x] ? 1 : 0) + 2 * l[x] + (l[x] && occupied(x, y) ? 32 : 0)); }
  return h;
}
function signature(h = rows(START(), 0, NY)) {   // otisk všeho, na čem sítě a poloha stožárů závisí; h = hotová část za pole mapy
  const add = v => { h = Math.imul(h ^ v, 16777619); };
  state.subs.forEach(s => add(s.y * N + s.x + 7e6)); state.exports.forEach(s => add(s.y * N + s.x + 9e6)); plantList().forEach(p => add(p.y * N + p.x + 8e6)); state.renew.forEach(r => add(r.y * N + r.x + 4e6)); state.towns.forEach(t => add(t.id + 6e6)); state.depots.forEach(d => { if (!d.rail && !d.air) add(d.y * N + d.x + 3e6); }); Object.keys(POWER_USE).forEach(k => add((state.inds[k] || []).length + 5e6));
  return h;
}
function build() {
  const S = N * NY, wireNet = new Int32Array(S).fill(-1), lineNet = new Int32Array(S).fill(-1), up = [];
  const node = () => up.push(up.length) - 1, root = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, join = (a, b) => { up[root(a)] = root(b); };
  const terms = [], users = Object.keys(POWER_USE).flatMap(k => state.inds[k] || []), nodes = (list, kind) => list.map(o => { const q = { o, kind, id: node(), isl: null }; terms.push(q); return q; });
  const plants = nodes(plantList(), 'plants'), stores = nodes(storeList(), 'stores'), subs = nodes(state.subs, 'subs'), exps = nodes(state.exports, 'exports'), find = o => terms.find(q => q.o.x === o.x && q.o.y === o.y);
  nodes(users, 'inds'); nodes(roadDepots(), 'depots'); const towns = nodes(state.towns, 'towns'), byObj = new Map(terms.map(q => [q.o, q]));
  const termId = (x, y) => { const t = townAt(x, y); if (t) return towns.find(q => q.o === t).id; const o = state.org[y][x], f = o && termAtTile(x, y) && find(o); return f ? f.id : -1; };
  const flood = (net, x0, y0, next) => { const id = node(), q = [[x0, y0]]; net[y0 * N + x0] = id; for (let i = 0; i < q.length; i++) for (const [x, y] of next(q[i][0], q[i][1])) if (inMap(x, y) && net[y * N + x] < 0) { net[y * N + x] = id; q.push([x, y]); } };
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) {
    if (state.wire[y][x] && wireNet[y * N + x] < 0) flood(wireNet, x, y, (a, b) => [...DOORS, ...dgLinks(a, b)].map(d => [a + d[0], b + d[1]]).filter(([u, v]) => inMap(u, v) && state.wire[v][u]));   // sousední pole s trolejí jsou spojená, i když se koleje nespojují: souběžné tratě napájí jedna měnírna
    if (state.pline[y][x] && lineNet[y * N + x] < 0) flood(lineNet, x, y, (a, b) => DOORS.filter((d, i) => has(a, b, i)).map(d => [a + d[0], b + d[1]]));
  }
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) if (state.pline[y][x] && termAtTile(x, y)) { const t = termId(x, y); if (t >= 0) join(lineNet[y * N + x], t); }
  [...subs, ...exps].forEach(({ o: s, kind, id }) => DOORS.forEach(([dx, dy]) => {   // měnírna pustí proud do sousední troleje; měnírna a rozvodna těsně vedle elektrárny vedení nepotřebují
    const x = s.x + dx, y = s.y + dy; if (!inMap(x, y)) return;
    if (kind === 'subs' && state.wire[y][x]) join(id, wireNet[y * N + x]);
    if (isPlant(state.bld[y][x])) { const t = termId(x, y); if (t >= 0) join(id, t); }
  }));
  const all = [...plants, ...stores], side = o => SIZE[state.bld[o.y][o.x]] || 1;   // vítr, slunce a úložiště se s blízkým zdrojem propojí samy kabelem v zemi
  all.forEach((q, i) => all.slice(0, i).forEach(r => { if ((green(q.o) || green(r.o)) && rectDist(q.o.x, q.o.y, side(q.o), r.o.x, r.o.y, side(r.o)) <= RENEW.near) join(q.id, r.id); }));
  const isl = new Map(), of = id => { const r = root(id); if (!isl.has(r)) isl.set(r, { plants: [], stores: [], gen: 0, avail: 0, give: 0, take: 0, subs: [], exports: [], inds: [], towns: [], depots: [], chNeed: 0, chUsed: 0, indNeed: 0, indUsed: 0, townNeed: 0, townUsed: 0, supply: 0, sale: 0, demand: 0, trains: 0, moving: 0, level: 'none', fresh: true }); return isl.get(r); };
  terms.forEach(q => { q.isl = of(q.id); q.isl[q.kind].push(q.o); });
  cache = { grid: state.wire, n: N, ny: NY, sig: signature(), islands: isl, wireAt: (x, y) => { const i = wireNet[y * N + x]; return i < 0 ? null : of(i); }, lineAt: (x, y) => { const i = lineNet[y * N + x]; return i < 0 ? null : of(i); },
    termAt: o => { const q = byObj.get(o) || find(o); return q ? q.isl : null; }, get subAt() { return this.termAt; }, get plantAt() { return this.termAt; }, ...layPoles() };
  wireNet.forEach(i => { if (i >= 0) of(i); });
  measure();
  return cache;
}
export function powerNet() { return cache && cache.grid === state.wire && cache.n === N && cache.ny === NY ? cache : build(); }   // jiná mřížka = nová nebo nahraná hra
// Trolej (nebo depo: rozhoduje trolej před jeho vraty) na poli (x, y) → ostrov, null = žádná trolej.
function islandAt(x, y) {
  if (state.bld[y][x] === B.RDEPOT) { const d = depotDoor(x, y); x += d[0]; y += d[1]; if (!inMap(x, y)) return null; }
  return powerNet().wireAt(x, y);
}
// Místo pro další zdroje a odběratele: zdroj = další druh budovy v PLANTS a jeho výkon v plantMW, odběratel (podnik, město, nabíjení) = uzel v terms a jeho díl v share().
function measure() {
  const now = new Map();
  cache.islands.forEach(i => { i.trains = 0; i.moving = 0; i.chNeed = 0; i.gen = i.plants.reduce((a, p) => a + plantMW(p), 0); i.avail = i.gen + (i.plants.length ? i.stores.reduce((a, r) => a + canGive(r), 0) : 0); now.set(i, 0); });
  state.trucks.forEach(k => {
    const c = chargeMW(k); if (c) { const i = cache.termAt(k.home); if (i) i.chNeed += c; }   // auta a autobusy na nabíječce
    if (!k.out || !isElectric(k)) return;
    const i = islandAt(Math.round(k.x), Math.round(k.y)); if (!i) return;
    i.trains++; if (k.v > 0) { i.moving++; now.set(i, (now.get(i) || 0) + locoMW(k)); }
  });
  cache.islands.forEach(i => {
    i.demand = i.fresh ? now.get(i) : i.demand + (now.get(i) - i.demand) * 0.25; i.fresh = false; if (Math.abs(i.demand - now.get(i)) < 0.05) i.demand = now.get(i);   // vlaky stojící v zastávce chvilku „doznívají“, ať rychlost neskáče
    const was = i.level; i.level = !i.plants.length || i.avail < 0.05 ? 'none' : i.avail < POWER.min || i.demand > i.avail + 0.05 ? 'weak' : 'ok';
    share(i); storeFlow(i); i.sale = saleMW(i);
    if (i.level !== 'ok' && was === 'ok' && i.moving && state.powerRule && Math.abs(state.day - warned) > 60) { warned = state.day; notify(i.level === 'weak' ? '⚡ <b>Málo proudu:</b> ' + whyWeak(i) + '. Elektrické vlaky v této síti jedou jen na půl rychlosti.' : '⚡ <b>Výpadek proudu:</b> ' + whyWeak(i) + '. Elektrické vlaky v této síti dojedou pomalu do nádraží a počkají.'); }
  });
}
const BIG = 250000;   // od kolika polí se otisk počítá po kouskách
function scanStep(to = Math.ceil(NY / 19)) { const net = powerNet(); if (!scan || scan.ref !== net) scan = { ref: net, y: 0, h: START() }; const end = Math.min(NY, scan.y + to); scan.h = rows(scan.h, scan.y, end); scan.y = end; }
function scanEnd() { scanStep(NY); const h = scan.h; scan = null; return h; }   // zbytek mapy (po stavbě vedení se začíná znovu) a konec
// Volá se po každém kroku vozidel; počítá jen jednou za 20 kroků (1 s při ×1).
export function powerStep() {
  const big = N * NY > BIG; if (++steps % 20) { if (big) scanStep(); return; }
  if (powerNet().sig !== signature(big ? scanEnd() : undefined)) build(); else measure();
  cache.islands.forEach(i => { if (i.stores.length) runStores(i.stores, i.give, i.take); i.plants.forEach(p => { if (green(p)) p.mwh = Math.round((p.mwh + plantMW(p)) * 1000) / 1000; }); });
  Object.keys(POWER_USE).forEach(k => (state.inds[k] || []).forEach(m => { if (m.work > 0) m.work--; }));
  state.trucks.forEach(k => { if (k.bat !== undefined && !k.out) { const i = cache.termAt(k.home); chargeStep(k, i && i.chNeed ? i.chUsed / i.chNeed : 0); } });
  cache.islands.forEach(i => i.towns.forEach(t => { if (i.townUsed <= 0) return; noteTown(t.id, 'power', 100 / (30 * DAY_TICKS) * i.townUsed / i.townNeed); t.mwh = Math.round(((t.mwh || 0) + townMW(t) * i.townUsed / i.townNeed) * 1000) / 1000; }));   // potřeba Elektřina se počítá v procentech: 100 za měsíc = město mělo celý měsíc plný proud
  cache.islands.forEach(i => i.exports.forEach(e => { e.mwh = Math.round((e.mwh + i.sale / i.exports.length) * 1000) / 1000; }));   // 20 kroků = 1 ekonomický krok = 1 „hodina“: prodané MW jsou rovnou MWh
}

// ---- spotřeba podniků a měst ----
// Pořadí: vlaky → podniky → města → nabíjení aut a autobusů → úložiště → prodej sousedům. Nabíjení je malé a počká; města navíc nikdy nevezmou záložní výkon uhelné elektrárny, takže na něj vždycky něco zbude.
// Podniky a města berou jen to, co zbude po vlacích, takže vlakům proud nikdy nevezmou.
// Podnik bere proud, jen když pracuje. Bez proudu (nebo při jeho nedostatku) jede pomaleji, ale nikdy se nezastaví. Město proud platí a rychleji roste.
export const WORK = 5;   // m.work: tolik kroků po poslední výrobě se podnik počítá jako pracující
const yearNow = () => state.startYear + state.day / 360;
const steamGone = () => Math.max(0, Math.min(1, (yearNow() - state.powerFrom) / POWER.bareYears));   // 0 = podniky mají parní stroje, 1 = už žádný
export const bareRate = () => 1 - (1 - POWER.bare) * steamGone();   // rychlost podniku bez proudu: během let plynule klesá z 1 na POWER.bare
const useMW = m => { const k = industryOfCode(state.bld[m.y][m.x]); return (POWER_USE[k] || 0) * levelOf(m).out / 2; };   // odběr podniku podle úrovně (úroveň 1 = údaj v tabulce)
export const townMW = t => t.pop / POWER.popPerMW;
function share(i) {
  i.indNeed = i.inds.reduce((a, m) => a + (m.work > 0 ? useMW(m) : 0), 0); i.townNeed = i.towns.reduce((a, t) => a + townMW(t), 0);
  const left = Math.max(0, i.avail - i.demand), base = i.plants.reduce((a, p) => a + plantBase(p), 0);
  i.indUsed = Math.min(left, i.indNeed);
  i.townUsed = Math.min(i.townNeed, Math.max(0, left - i.indUsed), i.avail - base);   // záložní výkon elektrárny bez uhlí městům neprodáme, podnikům pomůže
  i.chUsed = Math.min(i.chNeed, Math.max(0, left - i.indUsed - Math.max(0, i.townUsed)));
}
// Úložiště: co elektrárny nestačí, přidá; přebytek (kromě záložního výkonu bez uhlí) nabíjí dřív, než se prodá sousedům. Kvůli prodeji se nikdy nevybíjí.
function storeFlow(i) {
  const use = Math.min(i.demand, i.avail) + i.indUsed + i.townUsed + i.chUsed, over = Math.min(i.gen - use, i.plants.reduce((a, p) => a + plantMW(p) - plantBase(p), 0));
  i.give = Math.max(0, Math.min(i.avail - i.gen, use - i.gen)); i.take = i.plants.length ? Math.max(0, Math.min(over, i.stores.reduce((a, r) => a + canTake(r), 0))) : 0; i.supply = i.gen + i.give;
}
const got = (i, m) => { const left = Math.max(0, i.avail - i.demand), need = m.work > 0 ? i.indNeed : i.indNeed + useMW(m); return !i.plants.length || !need ? 0 : Math.min(1, left / need); };   // díl proudu, který podnik dostane (0 až 1)
export const fullRate = () => 1 + POWER.early * (1 - steamGone());   // rychlost podniku s plným proudem: v době parních strojů s bonusem
export function workRate(m) { const b = bareRate(), i = powerNet().termAt(m); return i ? b + (fullRate() - b) * got(i, m) : b; }
// Kolik kusů podnik v tomto kroku zvládne; zlomky se střádají v m.ef.
export function workOut(m) {
  const n = levelOf(m).out, r = workRate(m) * bonus(serviceOf(m)); if (r === 1) return n;
  const e = (m.ef || 0) + n * r, k = Math.floor(e + 1e-6); m.ef = Math.round((e - k) * 1000) / 1000; return k;
}
const pctOf = v => Math.round(v * 100) + ' %';
const HOW = 'Infrastruktura → Vedení: táhni od elektrárny ';
export function useLines(m) {   // řádek do panelu podniku
  const i = powerNet().termAt(m), r = workRate(m), s = i ? got(i, m) : 0, idle = !(m.work > 0);
  if ((!i || !i.plants.length) && bareRate() >= 1) return ['<b>Proud:</b> ⚪ nepotřebuje, pracuje naplno na vlastní parní stroj (do roku ' + Math.ceil(state.powerFrom) + '). S vedením z elektrárny by vyráběl o ' + pctOf(POWER.early) + ' víc.'];
  if (!i || !i.plants.length) return ['<b>Proud:</b> 🔴 nepřipojeno, pracuje na ' + pctOf(r) + (bareRate() > POWER.bare + 0.001 ? ' (do roku ' + Math.ceil(state.powerFrom + POWER.bareYears) + ' klesne na ' + pctOf(POWER.bare) + ')' : '') + '. ' + HOW + 'k podniku.'];
  return ['<b>Proud:</b> ' + (s >= 0.995 ? '🟢 připojeno, ' + (idle ? 'teď stojí a nic nebere' : 'bere ' + mw(useMW(m)) + ' MW a pracuje ' + (r > 1.004 ? 'na ' + pctOf(r) : 'naplno')) : s > 0.005 ? '🟡 málo proudu, pracuje na ' + pctOf(r) : '🔴 elektrárna nic nedává, pracuje na ' + pctOf(r))];
}
export function townPower(t) {   // stav proudu ve městě pro panel domu
  const i = powerNet().termAt(t), s = i && i.townNeed ? i.townUsed / i.townNeed : 0, last = t.paid ? ' · minulý měsíc zaplatilo ' + kcText(t.paid) : '';
  if (!i || !i.plants.length) return ['<b>Proud:</b> 🔴 nepřipojeno, chce ' + mw(townMW(t)) + ' MW. ' + HOW + 'ke kterémukoli domu, připojí se celé město.'];
  return ['<b>Proud:</b> ' + (s >= 0.995 ? '🟢 bere ' + mw(townMW(t)) + ' MW' : s > 0.005 ? '🟡 dostává ' + mw(townMW(t) * s) + ' z ' + mw(townMW(t)) + ' MW' : '🔴 na město nic nezbývá, chce ' + mw(townMW(t)) + ' MW') + last];
}
const usersText = i => [i.inds.length && 'podniky: ' + i.inds.length + (i.indNeed ? ' (' + mw(i.indUsed) + ' z ' + mw(i.indNeed) + ' MW)' : ' (teď nepracují)'), i.towns.length && 'města: ' + i.towns.map(t => t.name).join(', ') + ' (' + mw(i.townUsed) + ' z ' + mw(i.townNeed) + ' MW)', i.depots.length && 'nabíjení v depu: ' + (i.chNeed ? mw(i.chUsed) + ' z ' + mw(i.chNeed) + ' MW' : 'teď nic nebere')].filter(Boolean).join('<br>');
const linked = i => i.stores.length || i.subs.length || i.exports.length || i.inds.length || i.towns.length || i.depots.length;
// Barva vedení, které nenapájí žádnou měnírnu: podle toho, jak jsou spokojení odběratelé.
export const lineLevel = i => i.subs.length || !i.plants.length || !(i.inds.length || i.towns.length || i.depots.length) ? i.level : i.avail < 0.05 ? 'none' : i.indUsed + 0.05 < i.indNeed || i.townUsed + 0.05 < i.townNeed || i.chUsed + 0.05 < i.chNeed ? 'weak' : 'ok';

// ---- pravidla pro vlaky ----
// Staré uložené hry s trolejí mají powerRule = false: tam trolej funguje i bez elektrárny jako dřív.
export function powerFactor(k) {   // násobek rychlosti elektrické lokomotivy pod trolejí
  if (!state.powerRule) return 1;
  const i = islandAt(Math.round(k.x), Math.round(k.y));
  return !i || i.level === 'ok' ? 1 : i.level === 'weak' ? POWER.weak : POWER.coast;   // výpadek za jízdy: pomalu dojede do zastávky (nebo do depa), nezablokuje trať
}
export const unpowered = (x, y) => { if (!state.powerRule) return false; const i = islandAt(x, y); return !!i && i.level === 'none'; };
const mw = v => (Math.round(v * 10) / 10).toLocaleString('cs-CZ');
const missing = i => i.plants.every(green) ? calmText(i.plants) : missingFuel({ plants: i.plants.filter(p => !green(p)) });
const missingFuel = i => i.plants.every(p => nuke(p) && !p.run) ? 'elektrárna se teprve staví' : 'elektrárně chybí ' + (i.plants.every(nuke) ? 'jaderné palivo' : i.plants.some(nuke) ? 'uhlí nebo jaderné palivo' : 'uhlí');
const whyWeak = i => i.plants.every(starved) ? missing(i) + ' (dodává ' + mw(i.supply) + ' MW)' : 'elektrárna nestačí (dodává ' + mw(i.supply) + ' MW, vlaky chtějí ' + mw(i.demand) + ' MW)';
export const UNPOWERED_FIX = i => i && i.plants.length ? missing(i) : i && i.subs.length ? 'spoj měnírnu vedením s elektrárnou (Infrastruktura → Vedení)' : 'postav u trati měnírnu a spoj ji vedením s elektrárnou (Infrastruktura → Měnírna, Vedení)';
export const waitText = k => { const i = islandAt(Math.round(k.x), Math.round(k.y)); return '⚡ <b class="neg">čeká: ' + (i && i.plants.length ? 'elektrárna nedává proud' : 'trolej není připojená k elektrárně') + '</b> – ' + UNPOWERED_FIX(i); };
export function powerNote(k) {   // doplněk stavu jedoucího elektrického vlaku
  if (!state.powerRule || !k.out) return '';
  const i = islandAt(Math.round(k.x), Math.round(k.y)); if (!i || i.level === 'ok') return '';
  return i.level === 'none' ? ' · ⚡ <b class="neg">trolej je bez proudu</b>, dojíždí pomalu' : ' · ⚡ <b class="neg">málo proudu: jede na půl rychlosti</b>, ' + whyWeak(i);
}
export const levelName = l => l === 'ok' ? '🟢 <b>pod proudem</b>' : l === 'weak' ? '🟡 <b>málo proudu</b> (vlaky jedou na půl rychlosti)' : '🔴 <b class="neg">bez proudu</b>';
const balance = i => '<b>Výkon:</b> ' + mw(i.supply) + ' MW · <b>odběr vlaků:</b> ' + mw(i.demand) + ' MW<br><b>Elektrických vlaků v síti:</b> ' + i.trains + ' (jede ' + i.moving + ')';
const OLD_RULE = '<small>Hra je uložená ze starší verze: vlaky tu jezdí pod trolejí i bez elektrárny.</small>';
export function subLines(o) {
  const i = powerNet().subAt(o); if (!i) return [];
  const wired = DOORS.some(([dx, dy]) => inMap(o.x + dx, o.y + dy) && state.wire[o.y + dy][o.x + dx]);
  return ['Mění proud z elektrárny a pouští ho do troleje, u které stojí.', '<b>Stav:</b> ' + levelName(i.level) + (i.level === 'weak' ? '<br>' + whyWeak(i) : ''),
    ...(i.level === 'none' && i.plants.length ? ['<b>Co chybí:</b> ' + missing(i) + '.', balance(i)] : i.level === 'none' ? ['<b>Co chybí:</b> spojení s elektrárnou. Infrastruktura → Vedení, táhni prstem od elektrárny k měnírně.'] : [balance(i)]),
    ...(wired ? [] : ['<b>Vedle měnírny nevisí trolej</b>, proud nemá kam jít. Natáhni ji (Železnice → Trolej).']), ...(state.powerRule ? [] : [OLD_RULE])];
}
const flow = (g, t) => g > 0.05 ? '🟡 dává ' + mw(g) + ' MW' : t > 0.05 ? '🟢 nabíjí se ' + mw(t) + ' MW' : 'čeká';
export function renewLines(o) {   // panel větrníku, solárního pole a úložiště
  const r = renewAt(o); if (!r) return []; const i = powerNet().termAt(r), pc = v => Math.round(v * 100) + ' %';
  if (r.kind !== 'store') return ['<b>' + (r.kind === 'wind' ? 'Vítr:</b> ' + pc(windNow()) + ' (v zimě fouká víc)' : 'Slunce:</b> ' + pc(sunNow()) + ' (v létě svítí víc)'), ...plantLines(r), '<b>Vyrobeno celkem:</b> ' + mwhText(r.mwh)];
  return ['<b>Nabito:</b> ' + mw(r.charge) + ' z ' + RENEW.store.mwh + ' MWh', '<b>Teď:</b> ' + flow(Math.max(0, r.out), Math.max(0, -r.out)) + ' <small>(nejvýš ' + RENEW.store.mw + ' MW)</small>',
    ...(!i || !i.plants.length ? ['<b>Není připojené k elektrárně.</b> Postav ho nejvýš ' + RENEW.near + ' pole od ní, nebo je spoj vedením (Infrastruktura → Vedení).'] : ['Bere přebytek a vrací ho, když elektrárny nestačí. Nabíjí se dřív, než se proud prodá sousedům.', ...(i.subs.length ? ['<b>Trolej:</b> ' + levelName(i.level)] : [])])];
}
export function plantLines(p) {
  const i = powerNet().plantAt(p), out = ['<b>Výkon:</b> ' + mw(plantMW(p)) + ' z ' + mw(plantMax(p)) + ' MW' + (starved(p) && coalP(p) ? ' – <b>víc uhlí = víc proudu</b>' : '')];
  if (!i || !linked(i)) out.push('<b>Proud zatím nikam nejde.</b> Vedením (Infrastruktura → Vedení) ji spoj s <b>podnikem</b>, <b>městem</b>, <b>měnírnou</b> u trati, nebo s <b>rozvodnou</b> na okraji mapy.');
  if (i && i.stores.length) out.push('<b>Úložiště v síti:</b> ' + mw(i.stores.reduce((a, r) => a + (r.charge || 0), 0)) + ' z ' + i.stores.length * RENEW.store.mwh + ' MWh, ' + flow(i.give, i.take));
  if (i && usersText(i)) out.push('<b>Odběratelé</b> – ' + usersText(i));
  if (i && i.exports.length) out.push('<b>Prodej sousedům:</b> ' + mw(i.sale) + ' MW (rozvoden: ' + i.exports.length + ')');
  if (i && i.subs.length) out.push('<b>Měníren v síti:</b> ' + i.subs.length + ' · ' + levelName(i.level), i.plants.length > 1 ? '<b>Celá síť</b> (počet elektráren: ' + i.plants.length + '): ' + balance(i) : balance(i).replace(/^.*? · <b>odběr/, '<b>Odběr'));
  return out;
}
// Krátký údaj ke klepnutí na pole.
export function tileNote(x, y) {
  const w = state.wire[y][x] ? powerNet().wireAt(x, y) : null, l = state.pline[y][x] ? powerNet().lineAt(x, y) : null;
  return (w ? ' · trolej' + (state.powerRule ? ' ' + levelName(w.level) : '') : '') + (l ? ' · vedení ' + (!l.plants.length ? 'bez elektrárny' : linked(l) ? 'z elektrárny ' + [l.subs.length && 'do měnírny', l.inds.length && 'k podnikům', l.towns.length && 'do města', l.depots.length && 'do depa', l.exports.length && 'k sousedům'].filter(Boolean).join(', ') : 'z elektrárny (zatím nikam)') : '');
}
export const powerUpkeepTiles = () => countTiles(state.pline) * POWER.lineUpkeep + (state.subs.length + state.exports.length) * POWER.subUpkeep + state.renew.reduce((a, r) => a + RENEW[r.kind].upkeep, 0);   // v „polích silnice“ (economy.js)

// ---- stožáry a dráty ----
// Stožár smí stát na trávě nebo v lese bez cesty, kolejí a budovy. Dráty smějí nad vším kromě budov (nad zastávkou a nádražím ano).
const poleOk = (x, y) => inMap(x, y) && state.map[y][x] !== T.WATER && !occupied(x, y);
const overOk = (x, y) => inMap(x, y) && (!state.bld[y][x] || state.bld[y][x] === B.STOP || state.bld[y][x] === B.RSTOP);
// Pevné body (konce, rohy, odbočky) mají stožár vždy, na rovném úseku stojí po POWER.step polích tam, kde je místo. Když tam hráč něco postaví, stožár si popojde.
function layPoles() {
  const poles = new Map(), spans = [], gantry = new Map(), at = (x, y) => {
    const key = y * N + x; if (poles.has(key)) return poles.get(key);
    const m = state.pline[y][x], b = state.bld[y][x], free = poleOk(x, y), L = DOORS.filter((d, i) => m & (1 << i));
    let arm = m === 5 || (m & 5 && !(m & 10)) ? [0, 1] : m === 10 || (m & 10 && !(m & 5)) ? [1, 0] : L.length === 2 ? [(L[0][0] + L[1][0]) * 0.71, (L[0][1] + L[1][1]) * 0.71] : (m & 5) === 5 ? [0, 1] : [1, 0];
    const q = { x, y, term: termAtTile(x, y) ? b : 0, px: x + (free || b ? 0.5 : 0.1), py: y + (free || b ? 0.5 : 0.1), arm }; poles.set(key, q); return q;
  };
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) {
    const m = state.pline[y][x], b = state.bld[y][x]; if (!m || (straight(m) && !termAtTile(x, y))) continue;
    at(x, y);
    if (b === B.EXPORT) at(x, y).arm = exportOut(x, y)[0] ? [0, 1] : [1, 0];   // portál stojí napříč k hranici
    if (isBig(b)) DOORS.forEach(([dx, dy], i) => { if (m & (1 << i)) { const k = (y + dy) * N + x + dx; gantry.set(k, [...(gantry.get(k) || []), { x, y, dx, dy }]); } });
    [0, 1].forEach(i => {
      if (!(m & (1 << i))) return;
      const [dx, dy] = DOORS[i]; let L = 1; while (straight(state.pline[y + dy * L][x + dx * L]) && !termAtTile(x + dx * L, y + dy * L)) L++;
      let last = 0, a = at(x, y); const ok = s => poleOk(x + dx * s, y + dy * s);
      while (L - last > POWER.step) {
        const want = last + Math.ceil((L - last) / Math.ceil((L - last) / POWER.step)); let s = want; while (s > last && !ok(s)) s--;
        if (s <= last) { s = want + 1; while (s < L && !ok(s)) s++; if (s >= L) break; }
        const c = at(x + dx * s, y + dy * s); spans.push({ a, b: c, dx, dy }); a = c; last = s;
      }
      spans.push({ a, b: at(x + dx * L, y + dy * L), dx, dy });
    });
  }
  return { poles, spans, gantry };
}
// Vadí vedení nové budově o straně s? Rovný úsek ne (stožár si popojde), rohový stožár a velká budova (letiště) ano.
export function lineBlocks(x, y, s, h = s) {
  for (let j = 0; j < h; j++) for (let i = 0; i < s; i++) if (inMap(x + i, y + j)) { const m = state.pline[y + j][x + i]; if (m && (s > 1 || !straight(m))) return s > 1 ? 'Nad tímto místem vede <b>elektrické vedení</b>. Vyber jiné místo, nebo vedení zbourej.' : 'Tady stojí <b>rohový stožár vedení</b>. Posuň stavbu o pole vedle.'; }
  return null;
}

// ---- stavba vedení tahem ----
const sameOrg = (a, b) => { const t = townAt(a.x, a.y); if (t) return t === townAt(b.x, b.y); const p = state.org[a.y][a.x], q = state.org[b.y][b.x]; return !!p && !!q && p.x === q.x && p.y === q.y; };
// Konec tahu se přichytí k měnírně nebo elektrárně na sousedním poli (prst na telefonu není přesný).
function snap(t) {
  if (!inMap(t.x, t.y) || state.pline[t.y][t.x] || termAtTile(t.x, t.y)) return t;
  for (const fits of [isStation, isPlant, isBig, ...(evOn() ? [isDepot] : [])]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (inMap(t.x + dx, t.y + dy) && fits(state.bld[t.y + dy][t.x + dx])) return { x: t.x + dx, y: t.y + dy };
  return t;
}
const tilesOf = t => { if (!termAtTile(t.x, t.y)) return [t]; const w = townAt(t.x, t.y); if (w) return homesOf(w); const o = state.org[t.y][t.x], s = SIZE[state.bld[t.y][t.x]], out = []; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) out.push({ x: o.x + i, y: o.y + j }); return out; };
// Všechny domy města: vedení skončí u toho, ke kterému je to nejblíž.
function homesOf(w) {
  const out = []; for (let y = Math.max(0, w.y - w.r - 3); y <= Math.min(NY - 1, w.y + w.r + 3); y++) for (let x = Math.max(0, w.x - w.r - 3); x <= Math.min(N - 1, w.x + w.r + 3); x++) if (townAt(x, y) === w) out.push({ x, y });
  return out;
}
// Najde trasu vedení: co nejkratší, s co nejméně rohy; rohy jen tam, kde se vejde stožár, a mezi stožáry nejvýš POWER.span polí bez místa.
function route(a, b) {
  const starts = tilesOf(a), goals = tilesOf(b), key = (x, y) => y * N + x, goal = new Set(goals.map(t => key(t.x, t.y))), term = termAtTile(b.x, b.y);
  const M = 12, x0 = Math.min(a.x, b.x) - M, x1 = Math.max(a.x, b.x) + M, y0 = Math.min(a.y, b.y) - M, y1 = Math.max(a.y, b.y) + M;
  const xs = goals.map(t => t.x), ys = goals.map(t => t.y), g0 = { x: Math.min(...xs), y: Math.min(...ys) }, g1 = { x: Math.max(...xs), y: Math.max(...ys) }, h = (x, y) => 10 * (Math.max(g0.x - x, 0, x - g1.x) + Math.max(g0.y - y, 0, y - g1.y));
  const best = new Map(), from = new Map(), buckets = []; let count = 0;
  const push = (f, s) => { (buckets[f] || (buckets[f] = [])).push(s); };
  const corner = (x, y) => poleOk(x, y) || (state.pline[y][x] && !straight(state.pline[y][x]));   // tady smí být roh nebo odbočka
  if (!term && !poleOk(b.x, b.y) && !state.pline[b.y][b.x]) return null;
  starts.forEach(t => { if (termAtTile(t.x, t.y) || poleOk(t.x, t.y) || state.pline[t.y][t.x]) { const id = key(t.x, t.y) * 5 + 4; best.set(id, 0); push(h(t.x, t.y), { x: t.x, y: t.y, d: 4, run: 0, g: 0, id }); } });
  for (let f = 0; f < buckets.length; f++) for (const q = buckets[f] || []; q.length;) {
    const c = q.pop(); if (best.get(c.id) < c.g) continue;
    if (goal.has(key(c.x, c.y)) && c.d !== 4) { const out = []; for (let i = c.id; i !== undefined; i = from.get(i)) { const t = (i - i % 5) / 5; out.unshift({ x: t % N, y: Math.floor(t / N) }); } return out; }
    if (++count > 60000) return null;
    for (let d = 0; d < 4; d++) {
      if (c.d !== 4 && ((c.d + 2) % 4 === d || (d !== c.d && !corner(c.x, c.y)))) continue;
      const x = c.x + DOORS[d][0], y = c.y + DOORS[d][1]; if (!inMap(x, y) || x < x0 || y < y0 || x > x1 || y > y1) continue;
      const end = goal.has(key(x, y)), pole = poleOk(x, y); if (!end && !overOk(x, y)) continue;
      const run = pole || end ? 0 : c.run + 1; if (run > POWER.span) continue;
      const g = c.g + (has(c.x, c.y, d) ? 10 : 12) + (c.d !== 4 && d !== c.d ? 20 : 0) + (pole || end ? 0 : state.map[y][x] === T.WATER ? 3 : 8), id = key(x, y) * 5 + d;
      if (best.has(id) && best.get(id) <= g) continue;
      best.set(id, g); from.set(id, c.id); push(g + h(x, y), { x, y, d, run, g, id });
    }
  }
  return null;
}
// Cesta po už postaveném vedení (pro odstranění a hlášku „už je spojené“).
function along(a, b) {
  const goal = new Set(tilesOf(b).map(t => t.y * N + t.x)), prev = new Map(), q = tilesOf(a).filter(t => state.pline[t.y][t.x]); q.forEach(t => prev.set(t.y * N + t.x, null));
  for (let i = 0; i < q.length; i++) {
    const c = q[i], k = c.y * N + c.x; if (goal.has(k)) { const out = []; for (let j = k; j !== null; j = prev.get(j)) out.unshift({ x: j % N, y: Math.floor(j / N) }); return out; }
    DOORS.forEach(([dx, dy], d) => { const n = { x: c.x + dx, y: c.y + dy }; if (has(c.x, c.y, d) && !prev.has(n.y * N + n.x)) { prev.set(n.y * N + n.x, k); q.push(n); } });
  }
  return null;
}
const endName = t => { const b = state.bld[t.y][t.x]; const w = townAt(t.x, t.y); return renewOf(b) ? RENEW[renewOf(b)].name.toLowerCase() : isPlant(b) ? 'elektrárna' : b === B.SUBST ? 'měnírna' : b === B.EXPORT ? 'rozvodna' : isDepot(b) ? 'depo' : w ? 'město ' + w.name : useKind(b) ? INDUSTRY_TYPES[useKind(b)].name.toLowerCase() : null; };
export function planPline(a0, b0) {
  const fail = (msg, t = b0) => ({ mode: 'pline', tiles: [{ x: t.x, y: t.y, ok: false }], cost: 0, ok: 0, msg });
  if (!inMap(a0.x, a0.y) || !inMap(b0.x, b0.y)) return fail('Mimo mapu.');
  const tap = a0.x === b0.x && a0.y === b0.y, a = snap(a0), b = tap ? a : snap(b0), termA = termAtTile(a.x, a.y), termB = termAtTile(b.x, b.y);
  if (tap && (termA || !state.pline[a.y][a.x])) return fail('<b>Vedení</b> přivede proud: táhni prstem <b>od elektrárny k podniku, domu ve městě, depu, měnírně nebo rozvodně</b> (nebo od stojícího stožáru). Trasu a stožáry si hra najde sama.');
  if (termA && sameOrg(a, b)) return fail('Táhni dál, až k <b>podniku</b>, <b>městu</b>, <b>měnírně</b> nebo <b>rozvodně</b> (nebo na volnou trávu a příště pokračuj).');
  const old = tap ? [a] : along(a, b);
  if (old && termA && termB) return { ...fail('Tyhle dvě stavby už vedení <b>spojuje</b>. Kus vedení odstraníš tahem po stožárech.'), tiles: old.map(t => ({ ...t, ok: true })) };
  if (old) {   // tah po stojícím vedení ho odstraní
    const cut = old.filter(t => !termAtTile(t.x, t.y)), cost = cut.length * DEMOLISH_COST.pline;
    return { mode: 'pline', tiles: cut.map(t => ({ ...t, ok: true })), cost, ok: cut.length, remove: true, need: cut, msg: '<b>Odstranit vedení:</b> ' + cut.length + ' polí, výkup drátu +' + (-cost) + ' ' + czk() + '. Pusť prst.' };
  }
  const path = route(a, b);
  if (!path) return fail(!termB && !poleOk(b.x, b.y) ? 'Vedení musí končit na <b>volné trávě</b>, u podniku, domu ve městě, měnírny, rozvodny nebo elektrárny (stojí tam stožár).' : 'Tudy vedení neprojde: nad <b>budovami</b> vést nejde a mezi dvěma stožáry smí být nejvýš <b>' + POWER.span + ' polí</b> vody, silnic nebo kolejí. Zkus kratší tah jiným směrem.');
  const need = path.filter(t => !state.pline[t.y][t.x] && !termAtTile(t.x, t.y)), cost = need.length * COST.pline, rich = state.money >= cost, ends = [a, b].map(endName);
  return { mode: 'pline', tiles: path.map(t => ({ ...t, ok: rich })), cost, ok: rich ? path.length : 0, path, need,
    msg: !rich ? 'Na vedení chybí peníze (' + cost + ' ' + czk() + ').' : '<b>Vedení:</b> ' + need.length + ' polí za ' + cost + ' ' + czk() + (ends[0] && ends[1] ? ', spojí se: ' + ends[0] + ' + ' + ends[1] : '') + '. Pusť prst a postaví se.' };
}
function cutLine(x, y) {   // odstraní vedení z pole i spoje sousedů na něj
  DOORS.forEach(([dx, dy], i) => { if (has(x, y, i) && inMap(x + dx, y + dy)) state.pline[y + dy][x + dx] &= ~(1 << (i + 2) % 4); });
  state.pline[y][x] = 0;
}
export function commitPline(a, b) {
  const p = planPline(a, b); if (!p.ok) return p.msg;
  const last = p.tiles[p.tiles.length - 1];
  if (p.remove) { p.need.forEach(t => cutLine(t.x, t.y)); state.money -= p.cost; book('scrap', -p.cost); state.pops.push({ x: last.x, y: last.y, t: 0, text: '+' + (-p.cost) + ' ' + czk() }); }
  else {
    for (let i = 1; i < p.path.length; i++) { const s = p.path[i - 1], t = p.path[i], d = DOORS.findIndex(q => q[0] === t.x - s.x && q[1] === t.y - s.y); state.pline[s.y][s.x] |= 1 << d; state.pline[t.y][t.x] |= 1 << (d + 2) % 4; }
    if (p.cost) spend(p.cost, last.x, last.y);
  }
  touchPower(); state.hudDirty = true; state.redraw = true;
  if (p.remove) return 'Vedení odstraněno (' + p.need.length + ' polí).';
  return 'Vedení postaveno: ' + p.need.length + ' polí za ' + p.cost + ' ' + czk() + '. ' + afterBuild(powerNet().lineAt(last.x, last.y));
}
// Co teď síti ještě chybí (po stavbě vedení nebo měnírny).
function afterBuild(i) {
  if (!i) return '';
  if (!i.plants.length) return linked(i) ? 'Teď ho dotáhni k <b>elektrárně</b>.' : 'Zatím nikam nevede: spoj jím elektrárnu s <b>podnikem</b>, <b>městem</b>, <b>měnírnou</b> u trati, nebo s <b>rozvodnou</b> na okraji mapy.';
  if (!linked(i)) return 'Teď ho dotáhni k <b>podniku</b>, <b>městu</b>, <b>měnírně</b> u trati, nebo k <b>rozvodně</b> na okraji mapy.';
  const users = i.inds.length || i.towns.length || i.depots.length ? (i.avail < 0.05 ? '🔴 Připojeno, ale <b>' + missing(i) + '</b>.' : '⚡ <b>Připojeno</b> – ' + usersText(i).replace(/<br>/g, ', ') + '.') : '';
  const sale = i.exports.length ? i.sale > 0.05 ? '🟢 <b>Přebytek se prodává sousedům</b> (' + mw(i.sale) + ' MW).' : '🟡 Zatím se nic neprodává: ' + noSale(i) + '.' : '';
  if (!i.subs.length) return [users, sale].filter(Boolean).join(' ');
  return (users ? users + ' ' : '') + (sale ? sale + ' ' : '') + (i.level === 'none' ? '🔴 Trolej je připojená, ale <b>' + missing(i) + '</b>: vlaky počkají, až pojede.' : i.avail < POWER.min ? '🟡 Trolej je připojená, ale <b>' + missing(i) + '</b>: vlaky zatím pojedou na půl rychlosti.' : '🟢 <b>Trolej je pod proudem</b> (' + mw(i.avail) + ' MW).');
}

// ---- vítr, slunce a úložiště ----
export const RENEW_HELP = {
  wind: '<b>Větrná elektrárna</b> nepotřebuje palivo, ale výkon kolísá podle větru.', solar: '<b>Solární elektrárna</b> nepotřebuje palivo. V létě dává hodně, v zimě málo.',
  store: '<b>Úložiště</b> si schová přebytek proudu a vrátí ho, když elektrárny nestačí.',
};
export function addRenew(kind, x, y) {
  state.renew.push({ x, y, kind, mwh: 0, ...(kind === 'store' ? { charge: 0, out: 0 } : {}) }); if (SIZE[RENEW[kind].code] === 1) joinEnds(x, y); touchPower();
  const i = powerNet().termAt({ x, y }), only = i.plants.length + i.stores.length < 2;
  return '<b>' + RENEW[kind].name + ' postavena.</b> '.replace('postavena', kind === 'store' ? 'postaveno' : 'postavena') + (kind === 'store' && !i.plants.length ? 'Teď ho spoj s elektrárnou: Infrastruktura → <b>Vedení</b>.' : (only ? '' : 'S blízkými zdroji se propojila sama. '.replace('propojila sama', kind === 'store' ? 'propojilo samo' : 'propojila sama')) + (i.subs.length || i.exports.length || i.inds.length || i.towns.length || i.depots.length ? afterBuild(i) : 'Teď vedení dotáhni k <b>podniku</b>, <b>městu</b>, <b>měnírně</b> nebo <b>rozvodně</b>.'));
}
export function removeRenew(x, y) { const s = SIZE[RENEW[renewAt({ x, y }).kind].code]; state.renew = state.renew.filter(r => !(r.x === x && r.y === y)); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) cutLine(x + i, y + j); touchPower(); }

// ---- měnírna ----
const besideWire = (x, y) => DOORS.some(([dx, dy]) => inMap(x + dx, y + dy) && state.wire[y + dy][x + dx]);
export const subSpot = (x, y) => besideWire(x, y) ? null : 'Měnírna musí stát <b>hned vedle koleje s trolejí</b> (stačí jedna strana).' + (state.wire.some(r => r.some(Boolean)) ? '' : ' Nejdřív natáhni trolej (Železnice → Trolej).');
// Klepnutí na kolej (nebo kousek vedle) posune náhled na nejbližší vhodné pole; canPut = ověření místa z buildings.js.
export function snapSub(t, canPut) {
  let best = t, bd = 99;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = t.x + dx, y = t.y + dy, d = Math.abs(dx) + Math.abs(dy) + (dx + dy > 0 ? 0.1 : 0); if (d < bd && inMap(x, y) && besideWire(x, y) && canPut(x, y)) { bd = d; best = { x, y }; } }
  return best;
}
export const SUB_HELP = '<b>Měnírna</b> bere proud z elektrárny a pouští ho do troleje, u které stojí. Bez ní elektrické vlaky nevyjedou.';
export function addSub(x, y) {
  state.subs.push({ x, y }); joinEnds(x, y);
  const isl = powerNet().subAt({ x, y });
  return '<b>Měnírna postavena.</b> ' + (isl.plants.length ? afterBuild(isl) : 'Teď ji spoj s elektrárnou: Infrastruktura → <b>Vedení</b> a táhni prstem od elektrárny k měnírně.');
}
function joinEnds(x, y) {
  DOORS.forEach(([dx, dy], i) => { const u = x + dx, v = y + dy; if (inMap(u, v) && !termAtTile(u, v) && bits(state.pline[v][u]) === 1 && !has(x, y, i)) { state.pline[y][x] |= 1 << i; state.pline[v][u] |= 1 << (i + 2) % 4; } });   // volný konec vedení vedle se připojí sám
  touchPower();
}
export function removeSub(x, y) { state.subs = state.subs.filter(s => !(s.x === x && s.y === y)); cutLine(x, y); touchPower(); }
export function removeLineAt(x, y) { cutLine(x, y); touchPower(); }

// ---- prodej sousedům: hraniční rozvodna na okraji mapy ----
// Prodává se jen přebytek: výkon sítě minus odběr vlaků, podniků a měst, nejvýš EXPORT.cap MW na jednu rozvodnu; víc rozvoden v síti si ho rozdělí rovným dílem.
// Na výkon pro vlaky (level) to nemá vliv, takže prodej nikdy nezpůsobí „málo proudu“. Záložní výkon uhelné elektrárny bez uhlí se neprodává.
const saleMW = i => i.exports.length ? Math.max(0, Math.min(i.gen - i.demand - i.indUsed - i.townUsed - i.chUsed - i.take, i.plants.reduce((a, p) => a + plantMW(p) - plantBase(p), 0) - i.take, i.exports.length * EXPORT.cap)) : 0;
const noSale = i => !i.plants.length ? 'chybí spojení s elektrárnou' : i.plants.every(p => plantMW(p) - plantBase(p) < 0.05) ? missing(i) + (i.plants.some(coalP) ? ' (záložní výkon ' + POWER.base + ' MW se neprodává)' : '') : i.take > 0.05 ? 'přebytek teď nabíjí úložiště' : 'všechen proud spotřebují vlaky, podniky a města';
const saleKc = mwh => Math.round(mwh * RATE.power);
// Směr z pole na okraji mapy ven: která strana (rohové pole má dvě, vezme se první).
export const exportOut = (x, y) => x === 0 ? [-1, 0] : y === 0 ? [0, -1] : x === N - 1 ? [1, 0] : y === NY - 1 ? [0, 1] : null;
// Soused podle strany mapy (jen text). Sever je na obrazovce nahoře, a to je roh (0, 0): strana x = 0 je severozápad, y = 0 severovýchod, x = N−1 jihovýchod, y = NY−1 jihozápad.
export function neighbour(x, y) {
  const o = exportOut(x, y), year = state.startYear + Math.floor(state.day / 360), split = year >= 1949 && year <= 1990; if (!o) return null; if (year < EXPORT.abroad) return 'sousední kraj';
  if (state.real === 'sk') {   // Slovensko: hranice jsou přibližně tam, kde doopravdy
    const u = (o[0] ? y : x) / (o[0] ? NY : N), east = year >= 1992 ? 'Ukrajina' : year >= 1945 ? 'Sovětský svaz' : 'soused na východě';
    const cz = year >= 1993 ? 'Česko' : 'česká část republiky';
    if (o[0] < 0) return u < 0.46 ? cz : 'Rakousko'; if (o[1] < 0) return u < 0.32 ? cz : 'Polsko'; if (o[1] > 0) return u < 0.07 ? 'Rakousko' : 'Maďarsko'; return u < 0.28 ? 'Polsko' : east;
  }
  if (state.real === 'csr') {   // Československo: sever je strana y = 0 (cesko.js); hranice jsou podle délky přibližně tam, kde doopravdy
    const w = x / N; if (o[0] < 0) return split ? 'NSR' : 'Německo'; if (o[1] < 0) return w < 0.28 ? (split ? 'NDR' : 'Německo') : 'Polsko'; if (o[1] > 0) return w < 0.12 ? (split ? 'NSR' : 'Německo') : w < 0.48 ? 'Rakousko' : 'Maďarsko'; return year >= 1992 ? 'Ukrajina' : year >= 1945 ? 'Sovětský svaz' : 'soused na východě';
  }
  if (o[0] < 0) return split ? 'NDR' : 'Německo';                                       // Sasko
  if (o[1] < 0) return 'Polsko';
  if (o[1] > 0 && x < N / 2) return split ? 'NSR' : 'Německo';                          // Bavorsko
  if (o[1] > 0 || y >= NY / 2) return 'Rakousko';
  return year >= 1993 ? 'Slovensko' : 'soused na východě';                              // za Československa hranice se SSSR nebo Maďarskem, neurčujeme
}
export const exportSpot = (x, y) => exportOut(x, y) ? null : 'Hraniční rozvodna musí stát na <b>krajním poli mapy</b>. Klepni blízko okraje.';
// Klepnutí poblíž okraje posune náhled na nejbližší vhodné krajní pole.
export function snapExport(t, canPut) {
  const R = EXPORT.snap; let best = t, bd = 99;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const x = t.x + dx, y = t.y + dy, d = Math.hypot(dx, dy); if (d < bd && inMap(x, y) && exportOut(x, y) && canPut(x, y)) { bd = d; best = { x, y }; } }
  return best;
}
export const EXPORT_HELP = '<b>Hraniční rozvodna</b> prodává přebytečný proud sousedům. Vlaky, podniky a města mají vždy přednost.';
export const exportHint = (x, y) => ' Odběratel: <b>' + neighbour(x, y) + '</b>, nejvýš ' + EXPORT.cap + ' MW.';
export function addExport(x, y) {
  state.exports.push({ x, y, mwh: 0, last: null }); joinEnds(x, y); const isl = powerNet().termAt({ x, y });
  return '<b>Hraniční rozvodna postavena</b> (' + neighbour(x, y) + '). ' + (isl.plants.length ? afterBuild(isl) : 'Teď ji spoj s elektrárnou: Infrastruktura → <b>Vedení</b> a táhni prstem od elektrárny k rozvodně.');
}
export function removeExport(x, y) { const e = state.exports.find(s => s.x === x && s.y === y); if (e) payOne(e); state.exports = state.exports.filter(s => s !== e); cutLine(x, y); touchPower(); }   // co už prodala, se doplatí
function payOne(e) {
  const kc = saleKc(e.mwh); e.last = { mwh: Math.round(e.mwh), kc }; e.mwh = 0; if (!kc) return;
  state.money += kc; book('power', kc); state.pops.push({ x: e.x, y: e.y, t: 0, text: '+' + kc + ' ' + czk() }); state.hudDirty = true;
}
function payTown(t) {   // město zaplatí za proud, který za měsíc odebralo (stejná cena jako u sousedů)
  const kc = saleKc(t.mwh || 0); t.paid = kc; t.mwh = 0; if (!kc) return;
  state.money += kc; book('power', kc); state.pops.push({ x: t.x, y: t.y, t: 0, text: '⚡ +' + kc + ' ' + czk() }); state.hudDirty = true;
}
export const payExport = () => { state.exports.forEach(payOne); state.towns.forEach(payTown); };   // jednou za měsíc, před uzavřením účetního měsíce
const kcText = v => v.toLocaleString('cs-CZ') + ' ' + czk(), mwhText = v => Math.round(v).toLocaleString('cs-CZ') + ' MWh';
export function exportLines(o) {
  const e = state.exports.find(s => s.x === o.x && s.y === o.y), i = powerNet().termAt(o); if (!e || !i) return [];
  return ['Prodává přebytečný proud sousedům (' + neighbour(o.x, o.y) + '). Vlaky, podniky a města mají vždy přednost.',
    '<b>Teď prodává:</b> ' + (i.sale > 0.05 ? '🟢 ' + mw(i.sale / i.exports.length) + ' z nejvýš ' + EXPORT.cap + ' MW' : '🟡 nic – ' + noSale(i)) + (i.exports.length > 1 ? ' <small>(přebytek dělí ' + i.exports.length + ' rozvodny)</small>' : ''),
    ...(i.plants.length ? [] : ['<b>Co chybí:</b> Infrastruktura → Vedení, táhni prstem od elektrárny k rozvodně.']),
    '<b>Tento měsíc:</b> ' + mwhText(e.mwh) + ', zatím ' + kcText(saleKc(e.mwh)) + ' <small>(výplata na konci měsíce)</small>',
    '<b>Minulý měsíc:</b> ' + (e.last ? mwhText(e.last.mwh) + ', ' + kcText(e.last.kc) : 'zatím nic')];
}
