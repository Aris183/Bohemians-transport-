// Herní čas a hlavní krok simulace. Nezná nic o kreslení ani o stránce.
import { SPEEDS, START_YEAR, DAY_TICKS, POWER, RENEW } from './config.js';
import { yearOf, introducedIn, eraOf } from './eras.js';
import { state, notify } from './state.js';
import { hqMonthly } from './hq.js';
import { syncPrices, chargeInterest, chargeRunningCosts, checkBankruptcy } from './economy.js';
import { checkTruckAges, dailyTrucks } from './trucks.js';
import { dailyUpkeep } from './upkeep.js';
import { dailyProduction } from './production.js';
import { dailyPassengers } from './passengers.js';
import { dailyGrowth, rollGrowthMonth } from './growth.js';
import { stepTruck } from './trucks.js';
import { crossingStep } from './crossing.js';
import { powerStep, payExport } from './power.js';
import { nuclearYear } from './nuclear.js';
import { trafficFrame, trafficStep, checkCrashes, dailyTraffic } from './traffic.js';

export const currentSpeed = () => SPEEDS[state.speedIndex];
// 1. ledna: state.newsYear řekne rozhraní, že vyšly noviny (newspaper.js); zpráva s novými modely a obdobím (data v eras.js) se ukáže, jen když jsou noviny vypnuté.
export function newYear() {
  const y = yearOf(state.day, state.startYear), news = introducedIn(y), msg = [];
  state.newsYear = y; state.autosave = true;   // uloží až main.js, simulace o úložišti neví
  if (news.length) msg.push('Nové modely: <b>' + news.map(v => v.name).join(', ') + '</b>.');
  if (eraOf(y) !== eraOf(y - 1)) msg.unshift('Nová doba: <b>' + eraOf(y).name + '</b>. ' + eraOf(y).tone);
  if (y === state.powerFrom) notify('⚡ <b>Začíná elektrizace.</b> Podniky přecházejí na elektrické stroje. Bez proudu budou během ' + POWER.bareYears + ' let pomalu zpomalovat až na ' + Math.round(POWER.bare * 100) + ' %, nikdy se ale nezastaví. Natáhni k nim vedení z elektrárny (Infrastruktura → Vedení). Města za proud platí a rychleji rostou.');
  ['wind', 'solar', 'store'].forEach(k => { if (y === RENEW[k].year) msg.push('Nově jde stavět <b>' + RENEW[k].name.toLowerCase() + '</b> (Infrastruktura).'); });
  if (msg.length) notify('📰 Rok ' + y + '. ' + msg.join(' '));
}
export function cycleSpeed() { state.speedIndex = (state.speedIndex + 1) % SPEEDS.length; }

// Jeden ekonomický krok (1 s při ×1): výroba, cestující, růst měst, opotřebení. Každý DAY_TICKS-tý krok je zároveň nový kalendářní den (config.js).
function econTick() {
  state.tick = (state.tick || 0) + 1;
  const newDay = state.tick % DAY_TICKS === 0;
  if (newDay) {
    state.day++;
    if (state.day % 30 === 0) { syncPrices(); chargeInterest(); payExport(); chargeRunningCosts(); hqMonthly(); checkBankruptcy(); }   // jednou za měsíc úrok, provoz a kontrola bankrotu
    if (state.day % 360 === 0) { checkTruckAges(); newYear(); nuclearYear(); }   // 1. ledna
  }
  dailyProduction();
  dailyPassengers();                             // noví cestující na osobních zastávkách
  if (newDay && state.day % 30 === 0) rollGrowthMonth();   // měsíční dodávky městům se uzavřou
  dailyGrowth();                                 // růst měst podle obsluhy
  dailyTrucks();                                 // opotřebení a poruchy aut
  dailyTraffic();                                // vraky po srážkách dohoří
  if (newDay) dailyUpkeep();                     // automatické opravy a zprávy o výmolech
  state.hudDirty = true;
}

// Jeden krok všech vozidel a kontrola srážek vlaků.
export function simStep() { state.trucks.forEach(stepTruck); trafficStep(); crossingStep(); checkCrashes(); powerStep(); }

// Volá se každých 50 ms. Při rychlosti ×1 trvá jeden ekonomický krok 1 s a herní den DAY_TICKS s (rok 12 min).
export function update() {
  if (state.bankrupt) return;   // po bankrotu se nic neděje
  const sp = currentSpeed();
  if (sp) {
    state.acc += sp * 0.05;
    while (state.acc >= 1) { state.acc -= 1; econTick(); }
    trafficFrame();
    for (let i = 0; i < sp; i++) simStep();
  }
  state.pops.forEach(p => p.t++);
  state.pops = state.pops.filter(p => p.t < 45);
}
