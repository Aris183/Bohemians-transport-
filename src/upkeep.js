// Údržba: četnost poruch, výmoly podle provozu a automatické opravy. Simulace, nezná obrazovku. Čísla jsou v config.js (BREAKDOWNS, HOLES), volby v settings.js.
// Automatické opravy zapíná hráč v panelu firmy (hqui.js): state.firm.auto = true. Stojí měsíční paušál COST.autoRepair a k tomu běžnou cenu každé opravy.
import { czk } from './currency.js';
import { BREAKDOWNS, HOLES, COST } from './config.js';
import { state, notify } from './state.js';
import { settings } from './settings.js';
import { book } from './finance.js';
import { countTiles } from './world.js';
import { roadOwner } from './owner.js';
import { crossingGroup, isCrossing } from './crossing.js';

export const wearRule = () => BREAKDOWNS[settings.breakdowns] || BREAKDOWNS.low;
export const holeRule = () => HOLES[settings.holes] || HOLES.low;

// ---- výmoly ----
let fresh = [];   // výmoly od poslední zprávy
// Auto právě dojelo na pole (trucks.js). Silnice města (road 2) se o sebe stará samo, přejezdy, zastávky a mosty se nerozbíjejí.
export function roadPass(x, y) {
  const c = holeRule().pass; if (!c || state.road[y][x] !== 1 || state.hole[y][x] || state.rail[y][x] || state.bld[y][x] || roadOwner(x, y) || Math.random() >= c) return;
  state.hole[y][x] = 1; fresh.push({ x, y }); state.redraw = true;
}
// Zpráva nejvýš jednou za měsíc: u prvního výmolu a pak po každých deseti, ať neruší. S automatickými opravami mlčí.
function holeNews() {
  const l = fresh.filter(t => state.hole[t.y] && state.hole[t.y][t.x]); fresh = []; if (!l.length || autoOn()) return;
  const all = countTiles(state.hole), had = all - l.length, at = l[l.length - 1], go = ' <button data-go="' + at.x + ',' + at.y + '">📍 Ukázat</button>';
  if (!had) notify('🕳️ Na silnici vznikl <b>výmol</b> a ničí auta. Klepni na něj a oprav ho.' + go);
  else if (Math.floor(had / 10) !== Math.floor(all / 10)) notify('🕳️ Na silnicích už je <b>' + all + '</b> výmolů a auta se kvůli nim kazí. Klepni na kterýkoli a dej Opravit všechny. Ve velké firmě se vyplatí automatické opravy (📊 Přehled → Firma).' + go);
}

// ---- automatické opravy ----
export const autoOn = () => !!(state.firm && state.firm.auto);
export function setAuto(on) { state.firm.auto = !!on; if (on) autoRepair(); state.hudDirty = true; }
const pay = (c, x, y) => { state.money -= c; book('infra', -c); state.pops.push({ x, y, t: 0, text: '-' + c + ' ' + czk(), color: '#ff8d8d' }); state.firm.fixed = (state.firm.fixed || 0) + 1; state.hudDirty = true; state.redraw = true; };
// Opraví výmoly a závory, na které jsou peníze (do mínusu nikdy).
export function autoRepair() {
  if (!autoOn()) return 0; let n = 0;
  for (let y = 0; y < state.hole.length; y++) for (let x = 0; x < state.hole[y].length; x++) if (state.hole[y][x]) { if (state.money < COST.holeRepair) return n; state.hole[y][x] = 0; pay(COST.holeRepair, x, y); n++; }
  while (state.badGates.length && state.money >= COST.gateRepair) {
    const t = state.badGates[0]; if (!isCrossing(t.x, t.y)) { state.badGates.shift(); continue; }
    const g = crossingGroup(t.x, t.y); state.badGates = state.badGates.filter(q => !g.some(p => p.x === q.x && p.y === q.y)); pay(COST.gateRepair, t.x, t.y); n++;
  }
  return n;
}
// Každý herní den (gameLoop.js): opravy každý desátý den, první den měsíce paušál a zpráva o nových výmolech.
export function dailyUpkeep() {
  if (state.day % 30 === 0) { if (autoOn()) { state.money -= COST.autoRepair; book('infra', -COST.autoRepair); } holeNews(); }
  if (state.day % 10 === 0) autoRepair();
}
