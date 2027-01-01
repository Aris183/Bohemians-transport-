// Jaderné elektrárny Dukovany a Temelín, na mapě Československa i Jaslovské Bohunice a Mochovce (state.inds.nuclear). Staví je hra sama podle skutečných let: staveniště, po letech první blok, pak další bloky.
// Místo hledá na volné souši, nejradši u vody a na jihu mapy. Nikdy kvůli nim nezbourá nic hráčova ani dům; když místo není, zkusí to další Nový rok.
// Palivo vozí vlaky z hraničního nádraží (import.js). Bez paliva reaktor bezpečně stojí a dává 0 MW; nehody nejsou. Rozvod a prodej proudu řeší power.js.
// Elektrárna = { id, x, y, lv, start: den začátku stavby, shift: o kolik dní je proti skutečnosti opožděná, run: kolik bloků už běží, fuel, n: dodáno, frac, heat: 0–1 (rozjezd výkonu), mwh }.
import { isReal, onCzechia, onSlovakia, realMap, tileAt } from './cesko.js';
import { N, NY, T, B, SIZE, IMPORT, NUCLEAR, DAY_TICKS, nearOf } from './config.js';
import { state, notify } from './state.js';
import { rawCorners, setBuilding, inMap } from './world.js';
import { siteLevel, siteRoom, prepareSite } from './import.js';
import { plantLines, touchPower } from './power.js';

const S = SIZE[B.NUCLEAR], YEAR = 360, steps = () => YEAR * DAY_TICKS;
// start = začátek stavby, units = první připojení bloků k síti [rok, měsíc, den], at = kde na mapě asi leží (díl šířky mapy; sever je roh 0, 0). Data: cs.wikipedia.org (viz NAVRH-jadro-dovoz-vyvoz.md).
export const PLANT_SITES = {
  dukovany: { name: 'Dukovany', mw: NUCLEAR.mw.dukovany, start: 1975, units: [[1985, 2, 24], [1986, 1, 30], [1986, 11, 14], [1987, 6, 11]], at: [0.85, 0.65], geo: [49.085, 16.149] },
  temelin:  { name: 'Temelín',  mw: NUCLEAR.mw.temelin,  start: 1987, units: [[2000, 12, 21], [2003, 4, 18]], at: [0.6, 0.9], geo: [49.180, 14.376] },   // 2. blok: komerční provoz
  // Slovenské stejného typu jako Dukovany, jen na mapě Československa. Roky a polohy z obecné znalosti (NAVRH-slovenske-stavby.md). Bohunice = V1 a V2 (odstavení V1 hra nezná), čtvrtý blok Mochovců tu není
  bohunice: { name: 'Jaslovské Bohunice', real: 'csr', mw: NUCLEAR.mw.bohunice, start: 1972, units: [[1978, 12, 17], [1980, 3, 26], [1984, 8, 20], [1985, 12, 18]], geo: [48.494, 17.682] },
  mochovce: { name: 'Mochovce', real: 'csr', mw: NUCLEAR.mw.mochovce, start: 1983, units: [[1998, 7, 4], [1999, 12, 20], [2023, 1, 31]], geo: [48.264, 18.457] },
};
const sites = () => Object.keys(PLANT_SITES).filter(id => (PLANT_SITES[id].real ? onSlovakia() : onCzechia()));   // elektrárny, které na tuhle mapu patří
const dayOf = (y, m = 1, d = 1) => (y - state.startYear) * YEAR + (m - 1) * 30 + Math.min(d, 30) - 1;
const yearNow = () => state.startYear + Math.floor(state.day / YEAR);
const list = () => state.inds.nuclear || [];
export const siteOf = p => PLANT_SITES[p.id];
const unitDay = (p, i) => dayOf(...siteOf(p).units[i]) + p.shift;                      // den, kdy se připojí blok i
export const shiftFor = (id, i, day) => day - dayOf(...PLANT_SITES[id].units[i]);   // posun, při kterém se blok i připojí v daný den (Testovací svět)
const unitsNow = p => siteOf(p).units.filter((u, i) => state.day >= unitDay(p, i)).length;
export const progress = p => p.run ? 1 : Math.max(0, Math.min(1, (state.day - p.start) / Math.max(1, unitDay(p, 0) - p.start)));   // jak daleko je stavba, 0 až 1
export const takesFuel = p => state.day >= unitDay(p, 0) - NUCLEAR.fuelAhead;          // palivo se začne zavážet rok před spuštěním: hráč má čas postavit trať
export const fuelCap = p => takesFuel(p) ? IMPORT.storeMax : 0;
// ---- výkon (MW), čte ho power.js ----
export const nuclearMax = p => siteOf(p).mw * p.run / siteOf(p).units.length;
export const nuclearMW = p => nuclearMax(p) * (p.heat || 0);

// ---- umístění ----
const NEAR_WATER = 6, HOME = 4;   // do kolika polí se hledá voda; tolik polí od domů zůstane volných, ať má město kam růst
function waterDist(x, y) {
  for (let r = 1; r <= NEAR_WATER; r++) for (let i = -r; i < S + r; i++) for (const [a, b] of [[x + i, y - r], [x + i, y + S - 1 + r], [x - r, y + i], [x + S - 1 + r, y + i]]) if (inMap(a, b) && state.map[b][a] === T.WATER) return r;
  return NEAR_WATER + 2;
}
function nearHouse(x, y) {
  for (let b = y - HOME; b < y + S + HOME; b++) for (let a = x - HOME; a < x + S + HOME; a++) if (inMap(a, b) && state.bld[b][a] === B.HOUSE) return true;
  return false;
}
export function findSite(id) {
  const real = isReal(), [ax, ay] = real ? tileAt(...PLANT_SITES[id].geo).map((v, i) => v / (i ? NY : N)) : PLANT_SITES[id].at, pull = real ? 25 : 0.9; let best = null, far = 0;
  const scan = (min, R) => {   // R = jen do tolika dílů strany mapy od cíle
    const [x0, x1] = [Math.max(2, Math.floor((ax - R) * N) - S), Math.min(N - S - 2, Math.ceil((ax + R) * N))], [y0, y1] = [Math.max(2, Math.floor((ay - R) * NY) - S), Math.min(NY - S - 2, Math.ceil((ay + R) * NY))];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const lv = siteLevel(x, y, true, S); if (lv === null || nearHouse(x, y)) continue;
      const r = siteRoom(x, y, S); if (r < min) continue;
      const flat = siteLevel(x, y, false, S) !== null, w = waterDist(x, y);
      const score = (flat ? 0.5 : 0) + (1 - w / (NEAR_WATER + 2)) * 0.9 + r * 0.3 - (far = Math.hypot((x + S / 2) / N - ax, (y + S / 2) / NY - ay)) * pull;
      if (!best || score > best.score) best = { x, y, lv, score, far };
    }
  };
  for (const min of [0.6, 0.35]) {   // kolik okolí má být volná souš: k elektrárně musí jít dovést kolej a vedení
    // Skutečná mapa: ostatní přednosti dají nejvýš 1,7 bodu, tedy 0,068 strany. Co je do 0,03 od cíle, nepřebije nic za 0,1, a velká mapa se nemusí procházet celá.
    if (real) scan(min, 0.1); if (!best || best.far > 0.03) { best = null; scan(min, 2); } if (best) break;
  }
  return best;
}
// Postaví elektrárnu (staveniště) s rohem (x, y); lv = výška plošiny, start a shift viz nahoře.
export function placePlant(id, x, y, lv, start, shift) {
  prepareSite(x, y, lv, S); setBuilding(x, y, B.NUCLEAR);
  const p = { id, x, y, lv: 1, start, shift, run: 0, fuel: 0, n: 0, frac: 0, heat: 0, mwh: 0 };
  p.run = unitsNow(p); if (p.run) { p.fuel = IMPORT.start; p.heat = 1; }
  list().push(p); touchPower(); state.redraw = true; return p;
}
// Nová hra: elektrárny, které už mají stát (nebo se už stavět), jsou na mapě od začátku.
export function nuclearStart() {
  for (const id of sites()) if (state.startYear >= PLANT_SITES[id].start) { const q = findSite(id); if (q) placePlant(id, q.x, q.y, q.lv, dayOf(PLANT_SITES[id].start), 0); }
}
// 1. ledna: je čas začít stavět? Když se začne pozdě (nebylo místo, starší uložená hra), trvá stavba aspoň NUCLEAR.minYears.
export function nuclearYear() {
  const y = yearNow();
  for (const id of sites()) {
    const s = PLANT_SITES[id]; if (y < s.start || list().some(p => p.id === id)) continue;
    const q = findSite(id);
    if (!q) { if (y === s.start) notify('🏗️ Pro jadernou elektrárnu <b>' + s.name + '</b> se nenašlo volné místo. Stavbaři to zkusí zase za rok.'); continue; }
    const p = placePlant(id, q.x, q.y, q.lv, state.day, Math.max(0, state.day + NUCLEAR.minYears * YEAR - dayOf(...s.units[0])));
    state.pops.push({ x: p.x + S / 2, y: p.y + S / 2, t: 0, text: 'Staveniště ' + s.name });
    notify('🏗️ Začala stavba jaderné elektrárny <b>' + s.name + '</b> ' + whereIs(p) + '. První proud má dát v roce ' + yearOfDay(unitDay(p, 0)) + '. Tvoje stavby zůstaly na místě.');
  }
}
const yearOfDay = d => state.startYear + Math.floor(d / YEAR);
// Kde na mapě stojí, slovy (sever je roh 0, 0; na mapě Československa horní dlouhá strana).
function whereIs(p) {
  const half = (N + NY) / 2, flat = isReal() && !!realMap().view.flat, e = flat ? (p.x + S / 2) / N * 2 - 1 : (p.x - p.y - (N - NY) / 2) / half, s = flat ? (p.y + S / 2) / NY * 2 - 1 : (p.x + p.y + S) / half - 1, ns = s > 0.25 ? 'jihu' : s < -0.25 ? 'severu' : '', ew = e > 0.2 ? 'východě' : e < -0.2 ? 'západě' : '';
  return ns && ew ? 'na ' + ns.replace(/u$/, 'o') + ew + ' mapy' : ns || ew ? 'na ' + (ns || ew) + ' mapy' : 'uprostřed mapy';
}

// ---- provoz: jeden krok výroby ----
export function nuclearStep() {
  list().forEach(p => {
    const s = siteOf(p), run = unitsNow(p);
    if (run > p.run) {
      const first = !p.run; p.run = run; state.hudDirty = true;
      if (first) p.fuel = Math.min(IMPORT.storeMax, p.fuel + IMPORT.start);   // první zavážka je součást stavby
      notify(first ? '☢️ Jaderná elektrárna <b>' + s.name + '</b> dala první proud. Zásoba paliva: ' + p.fuel + ' ks, další voz vlakem z hraničního nádraží.' : '☢️ <b>' + s.name + ':</b> běží další blok (' + run + ' z ' + s.units.length + '), výkon až ' + nuclearMax(p) + ' MW.');
    }
    if (!p.run) return;
    const on = p.fuel > 0;
    p.heat = Math.round(Math.max(0, Math.min(1, p.heat + (on ? 1 : -1) / NUCLEAR.ramp)) * 1000) / 1000; p.mwh += nuclearMW(p);
    if (!on) return;
    p.frac += IMPORT.useYear / steps() * p.run / s.units.length;
    if (p.frac >= 1) { p.frac--; p.fuel--; state.hudDirty = true; if (!p.fuel) notify('☢️ <b>' + s.name + ':</b> <b>došlo palivo</b>, reaktor je bezpečně odstavený a elektrárna nedává proud. Přivez palivo vlakem z hraničního nádraží a rozjede se sama.'); }
  });
}

// Podoba pro pohled z kabiny (cabtown.js): 0 staveniště, 1 a 2 Dukovany, 3 a 4 Temelín; sudá = z věží jde pára.
export const cabLook = p => !p.run ? 0 : (p.id === 'temelin' ? 3 : 1) + (p.heat > 0 ? 1 : 0);

// ---- texty ----
export const plantTitle = p => 'Jaderná elektrárna ' + siteOf(p).name + (p.run ? '' : ' (staveniště)');
export function nuclearInfo(p) {
  const s = siteOf(p), date = i => { const d = unitDay(p, i); return (Math.floor(d % YEAR / 30) + 1) + '/' + yearOfDay(d); };
  const fuel = '<b>Palivo:</b> ' + p.fuel + ' / ' + IMPORT.storeMax + ' ks' + (p.fuel >= IMPORT.storeMax ? ' (plný sklad)' : '');
  if (!p.run) return { title: plantTitle(p), lines: ['<b>Staví se od roku ' + yearOfDay(p.start) + ':</b> hotovo asi ' + Math.floor(progress(p) * 100) + ' %', '<b>První blok začne dávat proud:</b> ' + date(0) + ', postupně až ' + s.mw + ' MW',
    takesFuel(p) ? fuel + '. Zavážka už běží.' : 'Rok před spuštěním vznikne na okraji mapy hraniční nádraží, odkud se palivo vozí vlakem.', 'Vedení (Infrastruktura → Vedení) sem můžeš natáhnout už teď.'] };
  return { title: plantTitle(p), lines: [
    '<b>Bloky v provozu:</b> ' + p.run + ' z ' + s.units.length + (p.run < s.units.length ? ', další ' + date(p.run) : ''),
    fuel + (p.fuel ? '' : ' – <b class="neg">reaktor bezpečně stojí</b>, přivez palivo'),
    '<b>Spotřeba:</b> ' + Math.round(IMPORT.useYear * p.run / s.units.length) + ' ks za rok, nádraží smí stát do ' + nearOf(p) + ' polí. Vozí se jen vlakem z hraničního nádraží.',
    ...plantLines(p), '<b>Dodáno paliva celkem:</b> ' + p.n + ' ks', '<b>Vyrobeno celkem:</b> ' + Math.round(p.mwh).toLocaleString('cs-CZ') + ' MWh'] };
}
