// Klonování vozidla jako v OpenTTD: koupí do stejného depa další stejné vozidlo a dá mu stejnou trasu (vlastní kopii, nebo společnou). Simulace, nezná obrazovku. Tlačítka jsou v depotui.js (cloneRow).
// Když se model už neprodává, koupí se nejbližší novější téhož druhu; když ani ten není, klonovat nejde a hra řekne proč. Vše projde běžným nákupem v trucks.js (cena, peníze, kontroly).
import { WAGONS } from './config.js';
import { state } from './state.js';
import { czk } from './currency.js';
import { planesIn } from './airtraffic.js';
import { buyHeli, helisIn } from './heli.js';
import { isEv } from './ebus.js';
import { swapModel } from './swap.js';
import { copyFrom, mates, shareWith, sources } from './orders.js';
import { NO_SALE, saleStop } from './valka.js';
import { buyBus, buyCargo, buyEv, buyMinibus, buyPlane, buyShip, buyTrain, currentYear, depotAt, hasRoute, isMail, isBus, isTrain, locoOf, locoSold, modelOf, modelPrice, roadModel, shipModel, vehName, wagList } from './trucks.js';

const wagIds = k => wagList(k).map(w => WAGONS.find(q => q.cargo === w.cargo).id);
// Model, který se při klonování koupí, nebo null (nic podobného se neprodává).
export function cloneModel(k) {
  const y = currentYear(), d = depotAt(k.home || {});
  if (isTrain(k)) return locoSold(locoOf(k), y) ? locoOf(k) : swapModel(k);
  if (k.heli) { const l = helisIn(y); return l.find(m => m.id === k.model) || l[0] || null; }
  if (k.air) { const l = d ? planesIn(d, y) : []; return l.find(m => m.id === k.model) || l.find(m => !!m.big === !!modelOf(k).big) || null; }
  if (k.ship) return shipModel(isBus(k)) || null;
  return roadModel(modelOf(k).kind, isEv(k)) || null;   // auta a autobusy: v prodeji je vždy jen nejnovější model
}
export const cloneOther = k => cloneModel(k).id !== (isTrain(k) ? k.loco : modelOf(k).id);   // koupí se jiný model než původní
export function clonePrice(k) { const m = cloneModel(k); return !m ? 0 : isTrain(k) ? m.cost + wagIds(k).reduce((a, id) => a + WAGONS.find(w => w.id === id).cost, 0) : modelPrice(m); }
// Proč vozidlo klonovat nejde (null = jde). Peníze hlídá až nákup.
export function cloneProblem(k) {
  if (k.fun) return 'Auto z garáže klonovat nejde.';
  const d = depotAt(k.home || {}); if (!d) return 'Depo tohoto vozidla už nestojí, klon nemá kde stát.';
  if (saleStop() && !isTrain(k) && !k.air && !k.heli && !k.ship) return NO_SALE;
  if (!cloneModel(k)) return (isTrain(k) ? locoOf(k) : modelOf(k)).name + ' se už neprodává a nic podobného taky ne.';
  return null;
}
// Koupí klon. share = společná trasa, jinak vlastní kopie. Vrátí { k: nové vozidlo nebo null, text }.
export function cloneTruck(k, share = false) {
  const bad = cloneProblem(k); if (bad) return { k: null, text: bad };
  const d = depotAt(k.home), m = cloneModel(k), price = clonePrice(k), n = state.trucks.length; if (state.money < price) return { k: null, text: 'Klon stojí ' + price + ' ' + czk() + ', nemáš dost peněz.' };
  const said = isTrain(k) ? buyTrain(d, m.id, wagIds(k)) : k.heli ? buyHeli(d, m, isMail(k)) : k.air ? buyPlane(d, m) : k.ship ? buyShip(d, isBus(k) ? 'pax' : k.cargo)
    : isEv(k) ? buyEv(d, isBus(k) ? 'bus' : k.cargo, m) : isBus(k) ? (m.kind === 'minibus' ? buyMinibus(d) : buyBus(d)) : buyCargo(d, k.cargo);
  const c = state.trucks[n]; if (!c) return { k: null, text: said };
  const route = hasRoute(k), fits = route && sources(c).includes(k); if (fits) share ? shareWith(c, k) : copyFrom(c, k); c.oi = 0;
  return { k: c, text: '⧉ <b>' + vehName(c) + '</b> je klon: ' + (cloneOther(k) ? 'původní model se už neprodává, koupil se <b>' + m.name + '</b>, ' : '') + price + ' ' + czk() + '. ' + (fits ? share ? '🔗 Společná trasa (' + mates(c).length + ').' : 'Trasa je zkopírovaná.' : route ? 'Trasu původního vozidla použít nemůže, nastav mu ji.' : 'Vzor nemá trasu, nastav ji.') + ' Stojí v depu.' };
}
