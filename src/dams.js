// Přehrady, které na skutečné mapě vzniknou až během hry (Lipno, Orlík, Orava…): dva roky předem zpráva a zákaz stavby v údolí, pak se údolí po částech napustí. Simulace, nezná obrazovku.
// Co v údolí stojí, voda zatím nezboří: pole zůstane suché jako ostrůvek a zaplaví se, až ho někdo uklidí. Území a zákaz stavby jsou v zones.js, seznam přehrad v datech mapy (cesko.js).
import { N, NY, T } from './config.js';
import { state, notify } from './state.js';
import { waterChanged } from './ships.js';
import { touchPower } from './power.js';
import { layCrowns } from './hraze.js';
import { tilesOf, dayText, wallAt } from './zones.js';
import { DEEP_DAYS, inValley, levelNow, soak } from './udoli.js';
import { czk } from './currency.js';

export const NOTICE = 720, FILL_DAYS = 30, FILL_STEP = 5;   // kolik dní předem se přehrada ohlásí; za kolik dní se napustí a po kolika dnech voda stoupne
const fields = n => n + (n === 1 ? ' pole' : n < 5 ? ' pole' : ' polí');
// Seznam pro novou hru: jen přehrady mladší než její začátek.
export const futureDams = lakes => lakes.filter(([, year, run]) => run && year > state.startYear).map(([name, year, run]) => ({ name, year, due: (year - state.startYear) * 360, run, st: 0 }));
// Starší uložená hra o budoucích přehradách neví: co už mělo stát, ohlásí se teď a napustí za dva roky.
export function lateDams(lakes) { state.dams = futureDams(lakes); for (const d of state.dams) if (tilesOf(d).some(k => state.map[Math.floor(k / N)][k % N] === T.WATER)) d.st = 3; else d.due = Math.max(d.due, state.day + NOTICE); }

const built = (x, y) => !!(state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.tunnel[y][x] || state.pline[y][x]);
export const inWay = d => tilesOf(d).filter(k => built(k % N, Math.floor(k / N))).length;
function canFlood(k, levels) {
  const x = k % N, y = Math.floor(k / N), h = state.hgt, w = state.walk; if (built(x, y) || [h[y][x], h[y][x + 1], h[y + 1][x], h[y + 1][x + 1]].some((v, i, l) => v !== l[0] || !levels.has(v))) return false;
  return !state.trucks.some(q => q.out && Math.abs(q.x - x) < 1.5 && Math.abs(q.y - y) < 1.5) && !(w && Math.abs(w.x - x) < 1.5 && Math.abs(w.y - y) < 1.5);   // auto v poli, chodec
}
function flood(keys) {
  if (!keys.length) return; const set = new Set(keys); for (const k of keys) { const x = k % N, y = Math.floor(k / N); state.map[y][x] = T.WATER; state.stock[y][x] = 0; state.fnd[y][x] = 0; state.hole[y][x] = 0; }
  state.regrow = state.regrow.filter(r => !set.has(r.y * N + r.x)); waterChanged(); touchPower(); state.redraw = true;
}
// Pole v pořadí, jak voda stoupá: od řeky (nebo už napuštěné části) do krajů.
function rising(all) {
  const own = new Set(all), wet = k => state.map[Math.floor(k / N)][k % N] === T.WATER, near = k => { const x = k % N, y = Math.floor(k / N); return [x > 0 && k - 1, x < N - 1 && k + 1, y > 0 && k - N, y < NY - 1 && k + N].filter(q => q !== false); };
  const out = [], seen = new Set(all.filter(wet)); let edge = all.filter(k => !seen.has(k) && near(k).some(wet));
  for (;;) { if (!edge.length) { const q = all.find(k => !seen.has(k)); if (q === undefined) return out; edge = [q]; } edge.forEach(k => seen.add(k)); out.push(...edge); edge = [...new Set(edge.flatMap(near))].filter(k => own.has(k) && !seen.has(k)); }
}
// Pole údolí bez hráze a výšky, ve kterých tu voda je (řeka nad starší přehradou teče výš než v nule).
const area = d => tilesOf(d).filter(k => !wallAt(k % N, Math.floor(k / N)));
const levelsOf = (all, d) => { const s = levelsNow(all, d); if (!s.size) s.add(Math.min(...all.map(k => state.hgt[Math.floor(k / N)][k % N]))); return s; };   // nádrž bez hráze a bez řeky (Zemplínska šírava, Jesenice): hladina = nejnižší místo
const levelsNow = (all, d) => new Set((state.walls || []).filter(w => w.name === d.name).flatMap(w => [w.lo, w.hi]).concat(all.filter(k => state.map[Math.floor(k / N)][k % N] === T.WATER).map(k => state.hgt[Math.floor(k / N)][k % N])));
function step(d) {
  const go = state.day - d.due, all = area(d), lv = levelsOf(all, d);
  if (go < FILL_DAYS) { const list = rising(all), done = all.length - list.length, want = Math.ceil(all.length * (go + FILL_STEP) / FILL_DAYS); flood(list.filter(k => canFlood(k, lv)).slice(0, Math.max(0, want - done))); return; }
  const list = rising(all); flood(list.filter(k => canFlood(k, lv))); d.left = all.filter(k => state.map[Math.floor(k / N)][k % N] !== T.WATER); d.st = 3; const n = d.left.length; if (!n) delete d.left;
  notify('🌊 <b>Přehrada ' + d.name + ' je napuštěná.</b>' + (n ? ' Suchých polí zůstalo ' + n + ': něco tam stojí, nebo je terén výš. Až se místo uvolní, zaplaví se taky.' : ' Mohou po ní jezdit lodě.'));
}
// Příběh: materiál je na místě, údolí se začne napouštět hned.
export function damNow(name) { const d = (state.dams || []).find(q => q.name === name); if (d && d.st < 2) { d.st = 1; d.told = 2; d.due = state.day; state.redraw = true; } }
// Hluboké údolí (udoli.js): voda stoupá každý den a co v údolí zůstalo, zničí.
function rise(d) {
  const v = levelNow(d), s = soak(d, v), sum = d.took || (d.took = { n: 0, moved: 0, sold: 0, home: 0 }); for (const k in sum) sum[k] += s[k] || 0;
  if (s.n || s.sold) notify('🌊 Voda přehrady <b>' + d.name + '</b> zničila v údolí, co tam zůstalo (' + fields(s.n) + ').' + (s.home ? ' Vozidla odtud stojí v depu.' : '') + (s.moved ? ' Vozidla ze zatopeného depa mají nové.' : '') + (s.sold ? ' Prodaná vozidla bez depa: ' + s.sold + ' (+' + s.money.toLocaleString('cs-CZ') + ' ' + czk() + ').' : ''));
  if (state.day - d.due < DEEP_DAYS) return; d.st = 3; delete d.took; notify('🌊 <b>Přehrada ' + d.name + ' je napuštěná.</b> Mohou po ní jezdit lodě.');
}
// Jednou za herní den.
export function damsDaily() {
  if (state.walls) layCrowns(); if (!state.dams) return;
  for (const d of state.dams) {
    const to = d.due - state.day, count = () => d.deep ? inValley(d) : inWay(d);
    if (d.deep && d.st >= 2) { if (d.st === 2) rise(d); else if (state.day % 30 === 0) soak(d, levelNow(d)); continue; }
    if (d.st === 3) { if (d.left && state.day % 30 === 0) { { const lv = levelsOf(area(d), d); flood(d.left.filter(k => canFlood(k, lv))); } d.left = d.left.filter(k => state.map[Math.floor(k / N)][k % N] !== T.WATER); if (!d.left.length) delete d.left; } continue; }
    if (d.st === 0 && (to <= NOTICE || d.site)) {
      d.st = 1; d.told = 0; state.redraw = true; const n = count();
      notify('🌊 <b>Postaví se přehrada ' + d.name + '.</b> Údolí (' + fields(tilesOf(d).length) + ') se začne zaplavovat ' + dayText(d.due) + '. Hranice je vyznačená v krajině i na mapě a stavět se tam už nesmí.' + (n ? ' Polí, na kterých teď něco stojí: <b>' + n + '</b>. ' + (d.deep ? 'Voda to zničí, přelož to včas jinam.' : 'Přelož to včas jinam.') : ''));
    }
    if (d.st === 1 && to > 0 && ((d.told === 0 && to <= 360) || (d.told === 1 && to <= 60))) { d.told = to <= 60 ? 2 : 1; const n = count(); notify('🌊 Do zaplavení údolí přehrady <b>' + d.name + '</b> zbývá ' + (to > 60 ? 'rok' : to + ' dní') + '.' + (n ? ' Polí, na kterých pořád něco stojí: <b>' + n + '</b>.' + (d.deep ? ' Voda všechno zničí.' : '') : ' Údolí je prázdné.')); }
    if (d.st === 1 && to <= 0) { d.st = 2; notify('🌊 Přehrada <b>' + d.name + '</b> se začíná napouštět.' + ((state.walls || []).some(w => w.name === d.name) ? ' Po hrázi vede silnice, stačí na ni na obou koncích navázat.' : '')); }
    if (d.st === 2 && !d.deep && -to % FILL_STEP === 0) step(d);
  }
}
