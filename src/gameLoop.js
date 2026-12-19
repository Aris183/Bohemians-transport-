// Herní čas a hlavní krok simulace. Nezná nic o kreslení ani o stránce.
import { SPEEDS } from './config.js';
import { state } from './state.js';
import { chargeInterest } from './economy.js';
import { dailyProduction } from './production.js';
import { stepTruck } from './trucks.js';

export const currentSpeed = () => SPEEDS[state.speedIndex];
export function cycleSpeed() { state.speedIndex = (state.speedIndex + 1) % SPEEDS.length; }

function dayTick() {
  state.day++;
  if (state.day % 30 === 0) chargeInterest();   // jednou za měsíc úrok
  dailyProduction();
  state.hudDirty = true;
}

// Volá se každých 50 ms. Při rychlosti ×1 trvá jeden herní den 1 vteřinu.
export function update() {
  const sp = currentSpeed();
  if (sp) {
    state.acc += sp * 0.05;
    while (state.acc >= 1) { state.acc -= 1; dayTick(); }
    for (let i = 0; i < sp; i++) state.trucks.forEach(stepTruck);
  }
  state.pops.forEach(p => p.t++);
  state.pops = state.pops.filter(p => p.t < 45);
}
