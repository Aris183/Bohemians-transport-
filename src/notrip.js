// Smazaná trasa: hráč smí odebrat všechny zastávky a naklikat trasu od začátku. Vozidlo mezitím stojí (k.noTrip = den poslední úpravy), po TRIP_WAIT dnech se uklidí do depa,
// ať nepřekáží, a jakmile má trasa zase dvě různé zastávky, samo vyjede. Loď si bez trasy zakotví sama (trucks.js, stepShip), letadlo a vrtulník doletí a stojí na ploše.
import { DAY_TICKS } from './config.js';
import { state } from './state.js';
import { dispatchTruck, hasRoute, isTrain, recallTruck } from './trucks.js';

const TRIP_WAIT = 6 * DAY_TICKS;
export const noTrip = k => k.noTrip != null && !hasRoute(k);
// Po každé úpravě trasy hráčem: čas čekání začíná znovu.
export function tripEdited(k) { if (hasRoute(k)) return; k.noTrip = state.day; }
// Trasa je hotová: vozidlo, které na ni čekalo, jede.
export function tripReady(k) {
  if (k.noTrip == null || !hasRoute(k)) return; delete k.noTrip; const back = k.lostBack; delete k.lostBack; k.wait = 0;
  if (!back) return; if (!k.out) return void dispatchTruck(k);
  k.returning = false; if (!k.air && !k.heli) k.path = (k.path || []).slice(0, 1); if (isTrain(k)) k.resv = null;
}
export function tripDaily() {
  for (const k of state.trucks) if (k.noTrip != null && k.out && !k.returning && !k.drive && !k.ship && !k.co && !k.sink && !k.dead && state.day - k.noTrip >= TRIP_WAIT && !hasRoute(k)) { recallTruck(k); k.lostBack = true; }
}
