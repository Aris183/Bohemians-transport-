// Peníze: půjčky a úroky.
import { czk } from './currency.js';
import { vehicleById } from './eras.js';
import { cityBridgeTiles } from './praha.js';
import { setTempo, EV, TRAIN_RUN, LOCOS, LOAN, RUNNING, econ, priceFactor, priceOf } from './config.js';
import { state, notify } from './state.js';
import { closeAirMonth, portsMonthCost, locksMonthCost } from './airecon.js';
import { level, monthRate } from './difficulty.js';
import { settings } from './settings.js';
import { countTiles, sameCounts } from './world.js';
import { foreignRoads, foreignRails, myTrucks } from './owner.js';
import { book, closeMonth } from './finance.js';
import { powerUpkeepTiles } from './power.js';
import { closeVehicle, warnAhead, bookDetails } from './outlook.js';
import { rivalsMonthly, rivalsOn, whyNotSellOwn } from './rivals.js';

// Inflace a tempo času: přepočítá cenovou hladinu podle dne hry a voleb v Nastavení. Volá se každý měsíc, při nové hře, načtení a změně volby.
export function syncPrices() { setTempo(settings.tempo); econ.factor = priceFactor(state.day, settings.inflation); }
// Aktuální výše provozních nákladů podle Nastavení.
export const running = () => RUNNING[settings.costs] || RUNNING.medium;
export const runningOf = ev => { const r = running(); return ev ? { truck: Math.round(r.truck * EV.fix), perTile: Math.round(r.perTile * EV.tile * 10) / 10 } : r; };   // auto nebo autobus: elektrický (ev) má levnější provoz
// Kolik polí silnice má hráč (do údržby se počítá i most). Silnice města (hodnota 2) se neplatí.
export const roadTiles = () => countTiles(state.road, 1) + countTiles(state.bridge) - cityBridgeTiles() - foreignRoads() + countTiles(state.rail) - foreignRails();
// Měsíční náklad jednoho auta: pevná částka + ujetá pole za tento měsíc.
// Vlak: pevná část = provoz auta × (TRAIN_RUN.base + TRAIN_RUN.perWagon × vagóny); část za ujetá pole roste s vagóny pomaleji (TRAIN_RUN.tileWagon).
export const truckMonthCost = k => {
  if (k.fun) return 0;   // osobní auto z garáže
  if (k.air || k.heli) { const m = vehicleById(k.model) || {}; return priceOf(running().truck * (m.run || 4) + (k.driven || 0) * running().perTile * (m.tile || 1)); }   // letadlo: pevná část podle modelu + ujetá pole
  if (k.ship) return priceOf(running().truck * ((vehicleById(k.model) || {}).run || 1.5) + (k.driven || 0) * running().perTile);   // loď: pevná část podle modelu + ujetá pole
  const w = k.type === 'train' ? (k.wagons || []).length : 0, fix = k.type === 'train' ? (TRAIN_RUN.base * (LOCOS.find(l => l.id === k.loco) || LOCOS[0]).run) + TRAIN_RUN.perWagon * w : 1;
  if (k.bat !== undefined) return priceOf(running().truck * EV.fix + (k.driven || 0) * running().perTile * EV.tile);   // elektrické auto nebo autobus (ebus.js)
  const m = k.type === 'bus' && vehicleById(k.model) || {};   // malý autobus má levnější provoz (eras.js, run a tile)
  return priceOf(running().truck * fix * (m.run || 1) + (k.driven || 0) * running().perTile * (1 + TRAIN_RUN.tileWagon * w) * (m.tile || 1));
};
export const wireTiles = () => countTiles(state.wire);
export const roadMonthCost = () => priceOf(Math.round((roadTiles() + wireTiles() + powerUpkeepTiles()) / 10 * running().road));   // trolej se udržuje stejně draze jako kolej (elektrifikované pole platí dvakrát), vedení za polovic, měnírna jako POWER.subUpkeep polí

// Vrací zprávu při neúspěchu, jinak null.
export function borrow() {
  if (state.loan + LOAN.step > LOAN.max) return 'Víc než ' + LOAN.max + ' ' + czk() + ' ti banka nepůjčí.';
  state.loan += LOAN.step; state.money += LOAN.step; state.hudDirty = true;
  return null;
}

export function repay() {
  const a = Math.min(LOAN.step, state.loan, state.money);
  if (a <= 0) return;
  state.loan -= a; state.money -= a; state.hudDirty = true;
}

export const monthlyInterest = () => Math.round(state.loan * monthRate());

// Volá se jednou za měsíc. Úrok se strhne vždy, i když firma nemá peníze (může jít do mínusu).
export function chargeInterest() {
  if (state.loan) { const i = monthlyInterest(); state.money -= i; book('interest', -i); state.hudDirty = true; }
}
// Volá se jednou za měsíc: provoz aut (pevná částka + ujetá pole) a údržba silnic. Strhne se i do mínusu (jako úrok).
export const chargeRunningCosts = () => sameCounts(monthCosts);
function monthCosts() {
  bookDetails(); let trucks = 0; const airports = closeAirMonth();
  myTrucks().forEach(k => { const c = truckMonthCost(k); trucks += c; k.costs = (k.costs || 0) + c; closeVehicle(k); k.driven = 0; });
  const roads = roadMonthCost(), ports = portsMonthCost() + locksMonthCost();
  state.money -= trucks + roads + ports + airports; book('run', -trucks); book('infra', -roads - ports); book('airport', -airports);
  state.lastCosts = { trucks, roads, ports, airports, interest: monthlyInterest() };
  rivalsMonthly();   // konkurence (rivals.js): dividendy se musí stihnout do tohoto měsíce
  closeMonth();   // uzavře měsíc v účetní knize
  warnAhead();
  state.hudDirty = true;
}

const months = n => n + (n === 1 ? ' měsíc' : n < 5 ? ' měsíce' : ' měsíců');
// Volá se jednou za měsíc po úroku: kdo je level().red měsíců po sobě v mínusu, zkrachuje (jako v OpenTTD).
// V mínusu nejde nic stavět ani kupovat; zachránit firmu může doprava (výdělek) nebo půjčka.
export function checkBankruptcy() {
  if (state.money >= 0) { state.redMonths = 0; return; }
  state.redMonths++;
  if (state.redMonths >= level().red) { state.bankrupt = true; return; }
  notify('<b>Pozor, firma je v mínusu</b> (' + state.money + ' ' + czk() + '). Když v mínusu zůstane ještě ' + months(level().red - state.redMonths) +
    ', zkrachuje. Vyděláš dopravou, nebo si půjč (klepni na peníze).' + (rivalsOn() && !whyNotSellOwn() ? ' Konkurenci můžeš prodat podíl (Přehled → Konkurence).' : ''));
}
