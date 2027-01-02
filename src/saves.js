// Ukládání a načítání hry do prohlížeče (localStorage), 3 pozice.
// Uloží se celý stav hry, ne jen semínko mapy. Číslo verze umožní později poznat staré uložení.
import { renameOld, nameAll } from './names2.js';
import { landIn, landOut } from './land.js';
import { healAll } from './roadslope.js';
import { isDiff, DIFF_OLD } from './difficulty.js';
import { fillDams } from './cesko.js';
import { toStore, fromStore } from './zip.js';
import { CROP_INDS } from './brewery.js';
import { tellOldGame } from './airecon.js';
import { isRailBridge, NY, N, setMapSize, STEAM_END } from './config.js';
import { state } from './state.js';
import { bornBefore } from './towns.js';
import { bodyLine } from './traffic.js';
import { handOver } from './drive.js';

export const SLOTS = 3;
const VERSION = 59, KEY = (typeof window !== 'undefined' && window.BT_LAB ? window.BT_LAB === 'svet' ? 'bohemian-transport-svet-save-' : 'bohemian-transport-lab-save-' : 'bohemian-transport-save-');   // grafická laboratoř (lab/) má vlastní uložené hry
// Starší verze, které jde ještě nahrát: chybějící údaje se doplní výchozí hodnotou.
// Každý krok převede o jednu verzi výš (3 -> 4 -> 5).
// 3 -> 4: přibylo redMonths; v mapě mostů je místo 1 číslo typu mostu, staré mosty 1 = dřevěné.
// 4 -> 5: zastávky mají velikost (staré jsou velké 2×2 nákladní).
// 5 -> 6: auta mají den nákupu, ujeté km a výdělek; přibyly náklady za minulý měsíc.
// 6 -> 7: auta mají stav, poruchy a servis; přibyla mapa výmolů.
// 7 -> 8: přibyly výšky terénu (starší hry jsou rovina).
// 8 -> 9: mapa může mít různou velikost (size); mřížky se ukládají zkráceně jako text (viz pack).
// 9 -> 10: přibyla města (towns) a mřížka domů (house); starší hry jsou bez měst.
// 16 -> 17: depa a zastávky mají rail (železniční depo / nádraží); vozidlo může být vlak (type 'train', wag = počet vagónů, wp = zaplacené ceny vagónů).
// 15 -> 16: přibyla mřížka rail (koleje: 1 = kolej).
// 14 -> 15: vozidla mají price (cena nákupu); ceny a inflace viz config.js.
// 10 -> 11: osobní zastávky mají čekající cestující (pax = { město: počet }), zatím prázdné.
const UPGRADE = {
  58: d => { d.mag = '0*' + d.size * (d.sizeY || d.size); },   // přibyl maglev (mřížka mag, mag.js): starší hra žádný nemá
  57: d => { d.buoys = []; },   // přibyly bójky (bojky.js); loděnice je depo s příznakem yard, starší hra žádnou nemá
  56: d => { d.way = '0*' + d.size * (d.sizeY || d.size); },   // přibyly jednosměrné silnice (mřížka way, oneway.js): ve starší hře zůstanou všechny obousměrné
  55: d => { d.inds.sandpit = []; (d.inds.brick || []).forEach(p => { p.sand = 0; }); },   // přibyly pískovny (sandpit.js) a písek v cihelně: ve starší hře nová pískovna sama nevznikne, aby nezabrala místo hráči
  54: () => {},   // přibyla městská doprava (city, cityAcc a cityRate u zastávek, city u autobusu, mhd.js), malé autobusy a vlastní názvy zastávek (stopname.js): ve starší hře se lidé začnou scházet sami a zastávky si jména nechají
  53: d => { d.sights = []; },   // přibyla náměstí, Praha a hrady (squares.js, sights.js): ve starší hře nic nevznikne, nesmí to zbourat, co hráč postavil
  52: () => {},   // mřížka cut nově drží i přerušené spoje silnic (bity 4 a 8, raillinks.js): ve starší hře zůstanou silnice spojené
  51: d => { d.cut = '0*' + d.size * d.size; },   // přibyly přerušené spoje kolejí (mřížka cut, raillinks.js): ve starší hře zůstane spojené, co spojené bylo
  50: d => { d.firm = { name: '', logo: 0, color: 0, hq: null, log: [] }; },   // přibyl název firmy a sídlo (hq.js): starší hra má výchozí název a sídlo si postaví
  49: d => { d.rivals = null; },   // přibyla konkurence (rivals.js): starší hra pokračuje bez ní
  48: d => { d.badGates = []; },   // přibyly zničené závory (crossing.js)
  47: d => { d.renew = []; },   // přibyly větrné a solární elektrárny a úložiště (renew.js)
  46: d => { d.powerFrom = Math.max(STEAM_END, d.startYear + Math.floor((d.day || 0) / 360)); },   // přibyla spotřeba podniků a měst (power.js): ve starší hře začne elektrizace až teď, podniky tedy nezpomalí naráz
  45: d => {   // přibyly jaderné elektrárny (nuclear.js): hra je začne stavět nejbližší Nový rok. Zkušební sklad paliva z Testovacího světa (budova 27) zmizel, zůstane po něm tráva
    d.inds.nuclear = []; delete d.inds.fuelstore; const w = d.size, b = unpack(d.bld, w), o = unpack(d.org, w, orgIn(w));
    if (b.some(r => r.includes(27))) { b.forEach((r, y) => r.forEach((v, x) => { if (v === 27) { r[x] = 0; o[y][x] = null; } })); d.bld = b; d.org = o; }
  },
  44: d => { d.inds.border = []; },   // přibyl dovoz: hraniční nádraží (import.js); hra je postaví, až bude mít dovoz odběratele
  43: d => { d.exports = []; },   // přibyl prodej proudu sousedům: hraniční rozvodny (power.js)
  42: d => {   // přibyl rok stavby domu (mřížka hyr = rok − 1700). Skutečný rok starší hry nezná: domy dostanou rok podle polohy, tři pětiny z doby před začátkem hry, zbytek mezi začátkem hry a dneškem
    const w = d.size, start = d.startYear, now = start + Math.floor((d.day || 0) / 360);
    d.hyr = unpack(d.house, w).map((row, y) => row.map((v, x) => {
      if (!v) return 0;
      const type = v % 8, h = Math.sin(x * 23.7 + y * 71.3) * 9134.17, r = h - Math.floor(h);
      return Math.max(1, (r < 0.6 || now <= start ? bornBefore(x, y, type, start) : start + Math.floor((r - 0.6) / 0.4 * (now - start + 1))) - 1700);
    }));
  },
  41: d => {   // přibylo řízení letového provozu (airtraffic.js) a velká letiště. Stará letiště zůstávají malá (4×4) a jejich letadla smějí dál létat i na ně, i když by dnes velké letadlo potřebovalo velké letiště.
    (d.trucks || []).filter(k => k.air).forEach(k => {
      k.smallOk = true; const fly = k.out && (k.fp || []).length > 0;
      k.fp = []; k.fs = 0; delete k.seg; k.ph = !k.out ? 'hangar' : fly ? 'cruise' : null;   // letící pokračuje z místa, kde je; stojící si při prvním kroku zabere stání (null)
      if (fly) { k.loc = null; k.apt = null; if (k.toId == null) k.toId = null; }
    });
  },
  40: d => { (d.signals || []).forEach(s => { s.type = 'block'; }); (d.trucks || []).forEach(k => { delete k.enter; }); },   // semafory mají typ (signals.js); starší jsou blokové
  39: d => {   // přibylo napájení troleje: vedení (mřížka pline), měnírny (subs) a pravidlo powerRule. Hra, která už trolej má, si nechá staré chování (jezdí se i bez elektrárny), jinak by vlaky zůstaly stát
    d.pline = '0*' + d.size * d.size; d.subs = [];
    d.powerRule = !(typeof d.wire === 'string' ? d.wire.split(',').some(t => t[0] !== '0') : d.wire.some(r => r.some(Boolean)));
  },
  38: d => {   // přibyly troleje (mřížka wire); kdo už má elektrickou lokomotivu, dostane koleje elektrifikované, aby mu vlaky nezůstaly stát
    const w = d.size, el = (d.trucks || []).some(k => k.type === 'train' && [6, 9, 10].includes(k.loco)), g = k => unpack(d[k], w);
    if (!el) { d.wire = '0*' + w * w; return; }
    const r = g('rail'), b = g('bridge'), t = g('tunnel'), h = g('bld'); d.wire = r.map((row, y) => row.map((v, x) => v || isRailBridge(b[y][x]) || t[y][x] > 2 || h[y][x] === 10 ? 1 : 0));
  },
  37: d => { d.startYear = 1930; },   // dřív hra začínala vždy v roce 1930; teď si rok začátku pamatuje
  36: d => { const M = { poda_n1: 'tatra_43', poda_n2: 'tatra_111', poda_n3: 'tatra_148', brada_b1: 'tatra_24b', brada_b2: 'skoda_706rto', brada_b3: 'karosa_b931' }; (d.trucks || []).forEach(k => { if (M[k.model]) k.model = M[k.model]; }); },   // modely vozidel jsou skutečné typy (eras.js)
  35: d => { (d.trucks || []).forEach(k => { if (k.type !== 'train' && !k.model) k.model = k.type === 'bus' ? 'tatra_24b' : 'tatra_43'; }); },   // silniční vozidla mají model (eras.js)
  32: d => { d.inds = d.inds || {}; ['iron', 'smelter', 'factory'].forEach(k => { d.inds[k] = d.inds[k] || []; }); },   // přibyly železné doly, hutě a továrny
  31: d => { d.inds = d.inds || {}; d.inds.well = d.inds.well || []; d.inds.tower = d.inds.tower || []; },   // přibyly studny a vodojemy
  30: d => { d.inds = d.inds || {}; d.inds.farm = d.inds.farm || []; d.inds.mill = d.inds.mill || []; },   // přibyly farmy a mlýny
  29: d => { d.dg = '0*' + d.size * d.size; },   // přibyly šikmé koleje (mřížka dg)
  28: d => { d.inds = d.inds || {}; d.inds.quarry = d.inds.quarry || []; d.inds.brick = d.inds.brick || []; },   // přibyly lomy a cihelny
  27: d => { (d.depots || []).forEach(o => { o.face = 1; }); },   // depa mají vrata (face: 0 = +x, 1 = +y, 2 = −x, 3 = −y)
  19: d => { (d.stations || []).forEach(s => { if (s.rail) s.len = 1; }); },   // nádraží mají délku (len), starší jsou jednopolová
  18: d => { d.tunnel = '0*' + d.size * d.size; },   // přibyly tunely (mřížka tunnel), starší hry je nemají
  17: d => { (d.lumbers || []).concat(d.sawmills || []).forEach(m => { m.lv = 1; }); },   // přibyly úrovně továren (lv), starší hry mají úroveň 1
  16: d => { (d.depots || []).forEach(o => { o.rail = false; }); (d.stations || []).forEach(s => { s.rail = false; }); },   // přibyla železniční depa a nádraží (rail), starší hry mají jen silniční
  15: d => { d.rail = '0*' + d.size * d.size; },   // přibyly koleje (mřížka rail), starší hry je nemají
  14: d => { (d.trucks || []).forEach(k => { k.price = k.type === 'bus' ? 250 : 150; }); },   // vozidla si pamatují cenu nákupu (prodej = polovina)
  3: d => { d.redMonths = 0; },
  4: d => { (d.stations || []).forEach(s => { s.size = 2; s.axis = null; }); },
  5: d => { (d.trucks || []).forEach(k => Object.assign(k, { built: d.day, v: 0, odo: 0, driven: 0, earned: 0, costs: 0 })); d.lastCosts = null; },
  6: d => { (d.trucks || []).forEach(k => Object.assign(k, { cond: 100, broken: 0, breaks: 0, service: false })); d.hole = d.map.map(r => r.map(() => 0)); },
  7: d => { d.hgt = []; for (let y = 0; y <= d.map.length; y++) d.hgt.push(new Array(d.map.length + 1).fill(0)); },
  8: d => { d.size = d.map.length; },   // mřížky zůstanou jako pole, unpack je nechá být
  9: d => { d.towns = []; d.house = '0*' + d.size * d.size; },
  10: d => { (d.stations || []).forEach(s => { if (s.kind === 'pax') { s.pax = {}; s.paxAcc = 0; } }); },
  13: d => { (d.trucks || []).forEach(k => { if (k.type !== 'bus') k.cargo = k.cargo || 'wood'; }); },   // nákladní auta dostala druh nákladu (dřevo / prkna)
  12: d => { (d.towns || []).forEach(t => { t.got = {}; t.last = {}; t.gp = 0; }); },   // města dostala čítače obsluhy a postup růstu
  34: d => { (d.trucks || []).forEach(k => { k.orders = [k.from, k.to].filter(id => id != null).map((id, i) => ({ id, full: !!(i ? k.waitTo : k.waitFrom) })); k.oi = k.task === 'toUnload' && k.orders.length > 1 ? 1 : 0; k.src = null; delete k.from; delete k.to; delete k.task; delete k.waitFrom; delete k.waitTo; }); },   // trasa je seznam příkazů (až 20 zastávek) místo Odkud/Kam
  33: d => { d.signals = []; d.wrecks = []; },   // přibyly semafory a vraky po srážkách vlaků
  11: d => { (d.trucks || []).forEach(k => { k.type = k.type || 'truck'; }); },   // vozidla dostala druh (auto / autobus)
};
const FIELDS = ['map', 'stock', 'bld', 'org', 'bw', 'road', 'rail', 'dg', 'cut', 'way', 'mag', 'wire', 'pline', 'bridge', 'tunnel', 'hole', 'fnd', 'hgt', 'house', 'hyr', 'towns', 'sights', 'inds', 'depots', 'stations', 'buoys', 'trucks', 'regrow', 'signals', 'wrecks', 'subs', 'exports', 'renew', 'badGates', 'powerRule', 'powerFrom',
  'seed', 'nextStationId', 'nextTruckId', 'money', 'loan', 'day', 'startYear', 'speedIndex', 'acc', 'redMonths', 'lastCosts', 'fin', 'rivals', 'firm'];

const GRIDS = ['map', 'stock', 'bld', 'org', 'bw', 'road', 'rail', 'dg', 'cut', 'way', 'mag', 'wire', 'pline', 'bridge', 'tunnel', 'hole', 'fnd', 'hgt', 'house', 'hyr'];   // mřížky [y][x], ukládají se zkráceně

// Zkrácený zápis mřížky: hodnoty po řádcích za sebou, opakování se zapíše jako „hodnota*počet“ (např. 0*50,2,2,0*7).
// Mapa je hlavně tráva a nuly, takže je uložení mnohonásobně menší a vejde se i velká mapa.
function pack(grid, conv) {
  const out = []; let last, n = 0;
  const flush = () => { if (n) out.push(n > 1 ? last + '*' + n : '' + last); };
  for (const row of grid) for (const cell of row) { const v = conv ? conv(cell) : cell; if (v === last) n++; else { flush(); last = v; n = 1; } }
  flush();
  return out.join(',');
}
// Opak pack(): text -> mřížka s šířkou w. Starší uložení (už pole) vrátí beze změny.
function unpack(text, w, conv) {
  if (typeof text !== 'string') return text;
  const flat = [];
  text.split(',').forEach(t => { const [v, n] = t.split('*'); const val = conv ? conv(+v) : +v; for (let i = 0; i < (n ? +n : 1); i++) flat.push(val); });
  const grid = []; for (let i = 0; i < flat.length; i += w) grid.push(flat.slice(i, i + w));
  return grid;
}
// org (levý horní roh budovy) se ukládá jako číslo pole y * size + x, prázdné jako -1.
const orgOut = o => o ? o.y * N + o.x : -1, orgIn = size => v => v < 0 ? null : { x: v % size, y: Math.floor(v / size) };

function read(slot, key = KEY) { try { return JSON.parse(fromStore(localStorage.getItem(key + slot))); } catch (e) { return null; } }

// Celá hra jako text (do prohlížeče i do souboru).
export function gameText() {
  const data = { version: VERSION, time: Date.now(), size: N }; if (NY !== N) data.sizeY = NY;   // výška jen u obdélníkové mapy
  FIELDS.forEach(f => { data[f] = GRIDS.includes(f) ? pack(state[f], f === 'org' ? orgOut : null) : state[f]; });
  data.trucks = state.trucks.filter(k => !k.fun).map(k => k.type === 'train' && k.out && !k.rev ? { ...k, tail: bodyLine(k).filter((p, i, l) => !i || i === l.length - 1 || (Number.isInteger(p.x) && Number.isInteger(p.y))).reverse() } : k);   // polohy vagónů od konce: po načtení musí vlak stát celou délkou tam, kde stál (kvůli semaforům)
  if (state.cam) data.cam = state.cam;   // kam se hráč díval (3D svět), ať po nahrání pokračuje na stejném místě
  if (state.dams) data.dams = state.dams;   // budoucí přehrady (dams.js): skutečná mapa a Testovací svět
  if (state.walls) data.walls = state.walls;   // hráze přehrad (hraze.js)
  data.yr = 2;   // zásoby ložisek jsou počítané na rok dlouhý 24 minut (deeper)
  if (state.land) data.land = landOut();   // koupené pozemky (land.js)
  if (state.deep) data.deep = state.deep;   // tunely pod silnicí, kolejí a domem (deep.js); starší hry údaj nemají
  data.diff = state.diff;   // obtížnost (difficulty.js); starší hry údaj nemají a zůstávají Těžké
  if (state.real) data.real = state.real;   // skutečná mapa (cesko.js); starší hry údaj nemají
  return JSON.stringify(data);
}
// Vrací true, když se uložení povedlo.
export function saveGame(slot) { try { localStorage.setItem(KEY + slot, toStore(gameText())); return true; } catch (e) { return false; } }

// Vrací text chyby, nebo null při úspěchu.
export function loadGame(slot) { const d = read(slot); return d ? restore(d) : 'Tato pozice je prázdná.'; }
// Hra ze souboru. Soubor může být od kohokoli a hra ukazuje jména z něj jako HTML, proto nesmí obsahovat značky (<) ani zapsané znaky (\u003c); uložená hra je nemá.
export function loadText(text) {
  const bad = 'Tohle není soubor s uloženou hrou Bohemian Transport.';
  if (text.length > 3e7 || /[<\\]/.test(text)) return bad;
  try { const d = JSON.parse(text.trim()); return d && typeof d === 'object' && d.version ? d.version > VERSION ? 'Hra je z novější verze. Obnov stránku, ať máš taky nejnovější.' : restore(d) : bad; } catch (e) { return bad; }
}
const goodDams = (l, size) => Array.isArray(l) && l.every(q => q && typeof q.name === 'string' && typeof q.run === 'string' && [q.year, q.due, q.st].every(Number.isFinite) && q.run.split(',').every(t => { const [a, n] = t.split('+').map(Number); return a >= 0 && n > 0 && a + n <= size; }));
const goodDeep = (q, size) => !!q && typeof q === 'object' && !Array.isArray(q) && Object.keys(q).length > 0 && Object.entries(q).every(([c, v]) => +c >= 0 && +c < size && [1, 2, 3, 4].includes(v));
const goodWalls = l => Array.isArray(l) && l.length > 0 && l.every(w => w && typeof w.name === 'string' && (w.ax === 'x' || w.ax === 'y') && Math.abs(w.d) === 1 && [w.year, w.x, w.y, w.n, w.w0, w.w1, w.lo, w.hi].every(Number.isInteger) && w.n > 0 && w.n < 60);
// Hry z doby, kdy byl rok poloviční: podniky teď vytěží za rok dvakrát tolik, zásoba v zemi proto dostane dvojnásobek a vydrží stejně let.
const deeper = i => { (i.coal || []).forEach(m => { m.reserve *= 2; }); (i.sandpit || []).forEach(m => (m.cells || []).forEach(c => { c.res *= 2; })); };
function restore(d) {
  while (UPGRADE[d.version]) { UPGRADE[d.version](d); d.version++; }
  if (d.version !== VERSION || !(d.size >= 8) || (d.sizeY !== undefined && !(d.sizeY >= 8)) || !FIELDS.every(f => f in d)) return 'Uložená hra je poškozená nebo ze starší verze.';
  if (!d.yr) deeper(d.inds);
  GRIDS.forEach(f => { d[f] = unpack(d[f], f === 'hgt' ? d.size + 1 : d.size, f === 'org' ? orgIn(d.size) : null); });
  if (d.map.length !== (d.sizeY || d.size) || d.hgt.length !== (d.sizeY || d.size) + 1) return 'Uložená hra je poškozená.';
  setMapSize(d.size, d.sizeY);   // hra se nahraje ve své velikosti mapy
  FIELDS.forEach(f => { state[f] = d[f]; }); state.stress = null; state.real = ['cesko', 'csr', 'sk'].includes(d.real) ? d.real : null; state.diff = isDiff(d.diff) ? d.diff : DIFF_OLD; state.deep = goodDeep(d.deep, d.size * (d.sizeY || d.size)) ? d.deep : null; state.dams = goodDams(d.dams, d.size * (d.sizeY || d.size)) ? d.dams : null; state.walls = goodWalls(d.walls) ? d.walls : null; fillDams(); state.land = landIn(d.land, d.size * (d.sizeY || d.size));
  const cam = d.cam; state.cam = Array.isArray(cam) && cam.length === 5 && cam.every(Number.isFinite) ? cam : null;   // [x, y, vzdálenost, natočení, sklon]
  state.bomb = null; state.booms = [];   // nastražená nálož se neukládá (sabotaz.js)
  CROP_INDS.forEach(k => { state.inds[k] = state.inds[k] || []; });   // starší hra chmelnice, pivovar a vinohrad nemá (VERSION se kvůli tomu nezvyšuje)
  state.trucks.forEach(k => { if (k.tail) { Object.defineProperty(k, 'hist', { value: k.tail, writable: true, enumerable: false }); delete k.tail; } });   // stopa, po které jedou vagóny (viz trail v trucks.js)
  state.trucks.forEach(k => handOver(k, true));   // uloženo během řízení z kabiny: po načtení jede řidič
  Object.assign(state, { keepClear: {}, mode: null, sel: null, ghost: null, line: null, truckSel: null, infoSel: null, holeSel: null, bridgePlan: null, bankrupt: false, notice: null, jump: null, walk: null, pops: [], hudDirty: true, redraw: true });
  renameOld(); nameAll();   // „Zastávka 9“ dostane jméno podle města (names2.js)
  healAll();   // schody ze starších her se přestaví na rampy (roadslope.js)
  tellOldGame();   // starší hra s letišti: jednou zpráva o údržbě
  return null;
}

// Krátké informace o pozici pro menu.
export function slotInfo(slot, key) {   // key = pozice druhého světa (gamelist.js)
  const d = read(slot, key);
  if (!d) return { empty: true };
  let v = d.version; while (UPGRADE[v]) v++;   // vede od ní převod až k dnešní verzi? (kroky 20 až 26 chybí: hry z prvních dvou dnů vývoje nejdou převést)
  if (v !== VERSION) return { empty: false, old: true };
  return { empty: false, day: d.day, startYear: d.startYear || 1930, money: d.money, size: d.size || (d.map && d.map.length), sizeY: d.sizeY, real: d.real || null, story: !!(d.firm && d.firm.story && d.firm.story.on) };
}
