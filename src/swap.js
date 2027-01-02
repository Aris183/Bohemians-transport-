// Výměna starých aut, autobusů a lokomotiv za nové. Simulace, nezná obrazovku. k.swap = 1: vozidlo má objednanou výměnu, zajede do svého depa (jako do servisu) a tam se vymění.
// Číslo, trasa, náklad i dosavadní výdělek zůstávají, mění se model, stáří a stav. U vlaku se mění jen lokomotiva, vagóny zůstávají. Platí se až při výměně: cena nového minus prodejní cena starého.
import { czk } from './currency.js';
import { state, notify } from './state.js';
import { newestIn } from './eras.js';
import { LOCOS } from './config.js';
import { book } from './finance.js';
import { spend } from './buildings.js';
import { currentYear, isOld, isPlane, isHeli, isTrain, locoOf, maxWagons, modelOf, modelPrice, sellPrice, sendToService, valueShare, vehName, wagCount, wagList } from './trucks.js';
import { isEv } from './ebus.js';
import { myTrucks } from './owner.js';
import { yardFor } from './lodenice.js';
import { saleStop } from './valka.js';

// Model, za který jde vozidlo vyměnit, nebo null. Nafta se mění za naftu, elektřina za elektřinu, malý autobus za malý. Dosloužilé vozidlo jde vyměnit i za tentýž model.
// Nová lokomotiva: aspoň tak silná a rychlá jako stará, stejný druh proudu (elektrická za elektrickou, pára i nafta za páru nebo naftu); z těch, co jsou v běžném prodeji, nejlevnější.
function swapLoco(k) {
  const old = locoOf(k), y = currentYear(), same = l => (l.kind === 'maglev') === (old.kind === 'maglev') && (l.kind === 'electric') === (old.kind === 'electric') && !!l.unit === !!old.unit;
  return LOCOS.filter(l => y >= l.year && (l.to == null || y <= l.to) && same(l) && l.power >= old.power && l.speed >= old.speed && (l.year > old.year || (l.id === old.id && isOld(k)))).sort((a, b) => a.cost - b.cost || b.year - a.year)[0] || null;
}
export function swapModel(k) {
  if (isTrain(k)) return swapLoco(k); if (isPlane(k) || isHeli(k) || (k.ship ? !yardFor(k) : saleStop())) return null;   // loď vymění jen loděnice
  const old = modelOf(k), m = newestIn(currentYear(), old.kind, isEv(k)); return m && (m.from > old.from || isOld(k)) ? m : null;
}
const wagPaid = k => wagList(k).reduce((a, w) => a + (w.price || 0), 0), newPrice = (k, m) => isTrain(k) ? m.cost : modelPrice(m);
const oldValue = k => isTrain(k) ? Math.round(Math.max(0, (k.price || 0) - wagPaid(k)) * valueShare(k)) : sellPrice(k);   // u vlaku jen lokomotiva
export const oldModel = k => isTrain(k) ? locoOf(k) : modelOf(k);
export const swapPrice = k => newPrice(k, swapModel(k)) - oldValue(k);
export const swapFix = k => k.dead || k.sink || k.drive || k.returning;   // teď nejde objednat (vrak, řídí hráč, jede do depa zaparkovat)
// Vozidla k výměně, nejstarší první; money = na kolik z nich jsou peníze (kdo už má výměnu objednanou, počítá se jako první)
export function swapPlan(list = myTrucks()) {
  const all = list.filter(k => swapModel(k) && !swapFix(k)), due = state.trucks.filter(k => !k.co && k.swap && swapModel(k)).reduce((a, k) => a + swapPrice(k), 0), free = all.filter(k => !k.swap).sort((a, b) => (a.built || 0) - (b.built || 0));
  let left = state.money - due; const can = []; for (const k of free) { const p = swapPrice(k); if (p <= left) { left -= p; can.push(k); } }
  return { all: free, can, cost: can.reduce((a, k) => a + swapPrice(k), 0), due: all.length - free.length };
}
export function swapNow(k) {   // vozidlo stojí v depu
  const m = swapModel(k); delete k.swap; if (!m) return false; const p = newPrice(k, m), back = oldValue(k);
  if (state.money < p - back) { notify('♻️ ' + vehName(k) + ' se nevyměnilo, chybí peníze (' + (p - back) + ' ' + czk() + ').'); return false; }
  state.money += back; book('sale', back); spend(p, k.home.x, k.home.y, false, 'vehicles');
  if (isTrain(k)) {   // vagóny zestárly: jejich hodnota zůstane stejná, i když se stáří vlaku počítá znovu
    const share = valueShare(k); wagList(k).forEach(w => { w.price = Math.round((w.price || 0) * share); }); Object.assign(k, { loco: m.id, price: p + wagPaid(k), built: state.day, cond: 100, broken: 0, breaks: 0, odo: 0 }); if (k.firstOut != null) k.firstOut = state.day; state.hudDirty = true; state.redraw = true;
    if (wagCount(k) > maxWagons(k)) notify('♻️ ' + vehName(k) + ': nová lokomotiva je delší, na nástupiště se vejde o vagón míň. Prodluž nádraží.'); return true;
  }
  Object.assign(k, { model: m.id, price: p, built: state.day, cond: 100, broken: 0, breaks: 0, odo: 0, load: Math.min(k.load || 0, m.cap) }); if (k.firstOut != null) k.firstOut = state.day; if (m.electric) k.bat = 1; state.hudDirty = true; state.redraw = true; return true;
}
// Objedná výměnu: v depu hned, na cestě si pro ni vozidlo zajede. Vrací, jestli se povedlo.
export function orderSwap(k) { if (!swapModel(k) || swapFix(k)) return false; if (!k.out) return swapNow(k); k.swap = 1; if (!k.service) sendToService(k); return true; }
export function cancelSwap(k) { delete k.swap; }
