// Výměna starých aut a autobusů za nové. Simulace, nezná obrazovku. k.swap = 1: vozidlo má objednanou výměnu, zajede do svého depa (jako do servisu) a tam se vymění.
// Číslo, trasa, náklad i dosavadní výdělek zůstávají, mění se model, stáří a stav. Platí se až při výměně: cena nového minus prodejní cena starého.
import { state, notify } from './state.js';
import { newestIn } from './eras.js';
import { book } from './finance.js';
import { spend } from './buildings.js';
import { currentYear, isOld, isPlane, isHeli, isTrain, modelOf, modelPrice, sellPrice, sendToService, vehName } from './trucks.js';
import { isEv } from './ebus.js';

// Model, za který jde vozidlo vyměnit, nebo null. Nafta se mění za naftu, elektřina za elektřinu, malý autobus za malý. Dosloužilé vozidlo jde vyměnit i za tentýž model.
export function swapModel(k) {
  if (isTrain(k) || isPlane(k) || isHeli(k) || k.ship) return null;
  const old = modelOf(k), m = newestIn(currentYear(), old.kind, isEv(k)); return m && (m.from > old.from || isOld(k)) ? m : null;
}
export const swapPrice = k => modelPrice(swapModel(k)) - sellPrice(k);
export const swapFix = k => k.dead || k.sink || k.drive || k.returning;   // teď nejde objednat (vrak, řídí hráč, jede do depa zaparkovat)
// Vozidla k výměně, nejstarší první; money = na kolik z nich jsou peníze (kdo už má výměnu objednanou, počítá se jako první)
export function swapPlan(list = state.trucks) {
  const all = list.filter(k => swapModel(k) && !swapFix(k)), due = state.trucks.filter(k => k.swap && swapModel(k)).reduce((a, k) => a + swapPrice(k), 0), free = all.filter(k => !k.swap).sort((a, b) => (a.built || 0) - (b.built || 0));
  let left = state.money - due; const can = []; for (const k of free) { const p = swapPrice(k); if (p <= left) { left -= p; can.push(k); } }
  return { all: free, can, cost: can.reduce((a, k) => a + swapPrice(k), 0), due: all.length - free.length };
}
export function swapNow(k) {   // vozidlo stojí v depu
  const m = swapModel(k); delete k.swap; if (!m) return false; const p = modelPrice(m), back = sellPrice(k);
  if (state.money < p - back) { notify('♻️ ' + vehName(k) + ' se nevyměnilo, chybí peníze (' + (p - back) + ' Kč).'); return false; }
  state.money += back; book('sale', back); spend(p, k.home.x, k.home.y, false, 'vehicles');
  Object.assign(k, { model: m.id, price: p, built: state.day, cond: 100, broken: 0, breaks: 0, odo: 0, load: Math.min(k.load || 0, m.cap) }); if (k.firstOut != null) k.firstOut = state.day; if (m.electric) k.bat = 1; state.hudDirty = true; state.redraw = true; return true;
}
// Objedná výměnu: v depu hned, na cestě si pro ni vozidlo zajede. Vrací, jestli se povedlo.
export function orderSwap(k) { if (!swapModel(k) || swapFix(k)) return false; if (!k.out) return swapNow(k); k.swap = 1; if (!k.service) sendToService(k); return true; }
export function cancelSwap(k) { delete k.swap; }
