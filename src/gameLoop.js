// Herní čas a hlavní krok simulace. Nezná nic o kreslení ani o stránce.
import { SPEEDS, START_YEAR, LOCOS } from './config.js';
import { yearOf, introducedIn, eraOf } from './eras.js';
import { state } from './state.js';
import { syncPrices, chargeInterest, chargeRunningCosts, checkBankruptcy } from './economy.js';
import { checkTruckAges, dailyTrucks } from './trucks.js';
import { monthlyHoles } from './buildings.js';
import { dailyProduction } from './production.js';
import { dailyPassengers } from './passengers.js';
import { dailyGrowth, rollGrowthMonth } from './growth.js';
import { stepTruck } from './trucks.js';
import { trafficFrame, trafficStep, checkCrashes, dailyTraffic } from './traffic.js';

export const currentSpeed = () => SPEEDS[state.speedIndex];
// 1. ledna: nové modely lokomotiv oznámí tabulka; nové modely aut a začátek nového období oznámí zpráva (data v eras.js).
export function newYear() {
  const y = yearOf(state.day, START_YEAR), news = introducedIn(y), msg = [];
  state.newLocos = LOCOS.filter(l => l.year === y);
  const road = news.filter(v => v.kind !== 'loco'); if (road.length) msg.push('Nové modely: <b>' + road.map(v => v.name).join(', ') + '</b>.');
  if (eraOf(y) !== eraOf(y - 1)) msg.unshift('Nová doba: <b>' + eraOf(y).name + '</b>.');
  if (msg.length) state.notice = '📰 Rok ' + y + '. ' + msg.join(' ');
}
export function cycleSpeed() { state.speedIndex = (state.speedIndex + 1) % SPEEDS.length; }

function dayTick() {
  state.day++;
  if (state.day % 30 === 0) { syncPrices(); chargeInterest(); chargeRunningCosts(); checkBankruptcy(); }   // jednou za měsíc úrok, provoz a kontrola bankrotu
  if (state.day % 360 === 0) { checkTruckAges(); newYear(); }   // 1. ledna: nové modely lokomotiv oznámí tabulka
  dailyProduction();
  dailyPassengers();                             // noví cestující na osobních zastávkách
  if (state.day % 30 === 0) rollGrowthMonth();   // měsíční dodávky městům se uzavřou
  dailyGrowth();                                 // růst měst podle obsluhy
  dailyTrucks();                                 // opotřebení a poruchy aut
  dailyTraffic();                                // vraky po srážkách dohoří
  if (state.day % 30 === 0) monthlyHoles();     // nové výmoly
  state.hudDirty = true;
}

// Jeden krok všech vozidel a kontrola srážek vlaků.
export function simStep() { state.trucks.forEach(stepTruck); trafficStep(); checkCrashes(); }

// Volá se každých 50 ms. Při rychlosti ×1 trvá jeden herní den 1 vteřinu.
export function update() {
  if (state.bankrupt) return;   // po bankrotu se nic neděje
  const sp = currentSpeed();
  if (sp) {
    state.acc += sp * 0.05;
    while (state.acc >= 1) { state.acc -= 1; dayTick(); }
    trafficFrame();
    for (let i = 0; i < sp; i++) simStep();
  }
  state.pops.forEach(p => p.t++);
  state.pops = state.pops.filter(p => p.t < 45);
}
