// Provoz v Testovacím světě 3D krajiny: stavět a kupovat se tu zatím nedá, tak se vozidla nakoupí a vyšlou sama (stejnými funkcemi jako z depa).
import { LOCOS } from '../../src/config.js';
import { state } from '../../src/state.js';
import { currentYear, buyTrain, buyBus, buyCoalTruck, buyGoodsTruck, buyMailTruck, dispatchTruck } from '../../src/trucks.js';
import { simStep } from '../../src/gameLoop.js';

export const DEMO_YEAR = 1980;
const depot = (x, y) => state.depots.find(d => d.x === x && d.y === y), rail = (x, y) => state.stations.find(s => s.rail && s.x === x && s.y === y);
const TRAINS = [   // depo, nádraží trasy, druh lokomotivy, vagóny
  [[30, 41], [[8, 40], [46, 40]], 'steam', ['coal', 'coal', 'coal']], [[90, 41], [[84, 40], [66, 40]], 'diesel', ['wood', 'wood', 'wood']], [[30, 54], [[4, 50], [33, 47]], 'steam', ['pax', 'pax', 'mail']], [[30, 54], [[33, 47], [4, 50]], 'diesel', ['pax', 'pax', 'pax']],
  [[84, 91], [[62, 92], [91, 92]], 'diesel', ['pax', 'pax']], [[74, 94], [[87, 93], [66, 93]], 'steam', ['pax', 'mail']],   // souběžné koleje: každý vlak na své
  [[30, 63], [[8, 62], [20, 62]], 'steam', ['grain', 'grain']], [[79, 21], [[74, 20], [80, 29]], 'diesel', ['pax', 'pax']], [[8, 87], [[4, 86], [26, 86]], 'diesel', ['pax', 'pax']],
];
export function demoTraffic() {
  state.day = 132; const money = state.money, y = currentYear();   // začíná v květnu, ať je krajina zelená
  state.money = 1e8;
  const last = () => state.trucks[state.trucks.length - 1], add = fn => { const n = state.trucks.length; fn(); return state.trucks.length > n ? last() : null; };
  for (const [d, st, kind, wag] of TRAINS) { const home = depot(...d), s = st.map(q => rail(...q)), l = LOCOS.filter(l => l.kind === kind && !l.unit && l.year <= y && (!l.to || l.to >= y)).pop(); if (!home || !l || s.some(q => !q)) continue; const k = add(() => buyTrain(home, l.id, wag)); if (k) k.orders = s.map(q => ({ id: q.id })); }
  const road = depot(32, 15); if (road) for (const buy of [buyBus, buyBus, buyMailTruck, buyCoalTruck, buyGoodsTruck, buyBus]) add(() => buy(road));
  for (const k of state.trucks) if (!k.out) dispatchTruck(k); for (let i = 0; i < 700; i++) simStep(); state.money = money; state.pops = [];   // ať jsou vozidla hned po otevření na trati
}
