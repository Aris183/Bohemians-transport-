// Zničení a oprava: společná funkce, kterou vozidlo zmizí ze hry (utopené auto, srážka s vlakem, později havárie letadla), a zničené závory. Simulace, nezná obrazovku.
import { czk } from './currency.js';
import { COST } from './config.js';
import { state, notify } from './state.js';
import { crossingGroup, isCrossing, gateBroken } from './crossing.js';
import { spend } from './buildings.js';
import { sellPrice } from './trucks.js';

export const playSound = name => (state.sfxQ || (state.sfxQ = [])).push(name);
// Vozidlo k je pryč i s nákladem, hráč za něj nedostane nic. o = { text: zpráva hráči (za ni se doplní cena), sound, pop, x, y, quiet: bez zprávy }. Vrací cenu vozidla.
export function destroyVehicle(k, o) {
  const lost = sellPrice(k), sp = (k.drive || k.sink || {}).sp; if (sp >= 0) state.speedIndex = sp;   // řídil ho hráč: vrátí se rychlost hry
  state.trucks = state.trucks.filter(t => t !== k); if (state.truckSel === k) state.truckSel = null;
  k.out = false; k.path = []; k.v = 0; k.load = 0; delete k.drive; delete k.back; delete k.sink;   // kdo si vozidlo ještě drží (kabina, právě běžící krok), uvidí, že už nejede
  state.pops.push({ x: o.x ?? k.x, y: o.y ?? k.y, t: 0, text: o.pop || '💥', color: '#ff6b5c' }); if (o.sound) playSound(o.sound);
  if (k.fun) { notify(o.text + ' V garáži ti ho opraví.'); state.hudDirty = true; state.redraw = true; return 0; }
  if (k.co) { if (!o.quiet) notify(o.text); state.redraw = true; return 0; }   // autobus soupeře: škoda je jeho
  if (!o.quiet) notify(o.text + ' Přišel jsi o vozidlo v ceně ' + lost.toLocaleString('cs-CZ') + ' ' + czk() + ' i o náklad.'); state.hudDirty = true; state.redraw = true; return lost;
}

// ---- závory ----
export function breakGates(x, y) {
  if (!isCrossing(x, y) || gateBroken(x, y)) return;
  crossingGroup(x, y).forEach(t => state.badGates.push(t)); state.pops.push({ x, y, t: 0, text: '🚧 závory!', color: '#ffb35c' }); playSound('bump'); state.redraw = true;
  notify('🚧 <b>Závory na přejezdu (' + x + ', ' + y + ') jsou zničené.</b> Auta tam teď zastavují a rozhlížejí se. Klepni na přejezd a dej Opravit.');
}
export function repairGates(t) {
  if (!gateBroken(t.x, t.y)) return 'Tady jsou závory v pořádku.';
  if (state.money < COST.gateRepair) return 'Oprava závor stojí ' + COST.gateRepair + ' ' + czk() + ', nemáš dost peněz.';
  const g = crossingGroup(t.x, t.y); spend(COST.gateRepair, t.x, t.y, false, 'infra'); state.badGates = state.badGates.filter(q => !g.some(p => p.x === q.x && p.y === q.y)); state.redraw = true;
  return 'Závory opraveny (' + COST.gateRepair + ' ' + czk() + ').';
}
