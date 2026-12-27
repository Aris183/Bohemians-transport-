// Elektrické autobusy a nákladní auta: baterie, cesta na nabití a nabíjení v depu. Simulace, nezná obrazovku.
// Vozidlo na baterie pozná hra podle k.bat (nabití 0 až 1); naftová ho nemají. Dojezd, kapacita a příkon jsou u modelu v eras.js (electric), ostatní čísla v config.js (EV).
// Průběh: stav baterie se hlídá po odjezdu ze zastávky → k.service + k.chg (jede do svého depa jako do servisu) → plugIn: stojí v depu (out = false, recharge = true) a nabíjí se → po nabití samo vyjede dál.
// Proud dává síť depa (power.js, chNeed a chUsed). Depo bez proudu nenabíjí: vozidlo jezdí dál a s prázdnou baterií se jen plouží, nikdy nezůstane stát natrvalo.
import { TURN } from './turnaround.js';   // zajížďka na otočení se počítá do dojezdu
import { state, notify } from './state.js';
import { EV, DAY_TICKS } from './config.js';
import { VEHICLES, newestIn } from './eras.js';
import { modelOf, haul, curStop, vehName, isPax, currentYear, dispatchTruck } from './trucks.js';
import { powerNet } from './power.js';

export const isEv = k => k.bat !== undefined;
export const evModel = kind => newestIn(currentYear(), kind, true);        // elektrický model, který se dnes prodává (null = ještě žádný)
export const evOn = () => currentYear() >= Math.min(...VEHICLES.filter(v => v.electric).map(v => v.from));
const heavy = k => { const c = haul(k); return 1 + EV.load * Math.min(1, c.load / (c.cap || 1)); };   // plné vozidlo spotřebuje víc
export const rangeLeft = k => Math.round(k.bat * modelOf(k).electric.range / heavy(k));   // na kolik polí po rovině ještě vystačí
export const drain = (k, d, up) => { k.bat = Math.max(0, k.bat - d / modelOf(k).electric.range * heavy(k) * (up ? EV.hill : 1)); };
export const evForce = k => isEv(k) && k.bat <= 0 ? EV.empty : 1;          // prázdná baterie: nouzová jízda
// Stav proudu v depu: 'ok' (nabíjí), 'dead' (připojené, ale elektrárna teď nic nedává), 'none' (nepřipojené).
export function depotPower(d) {
  const i = powerNet().termAt(d); return !i || !i.plants.length ? 'none' : i.avail < 0.05 ? 'dead' : 'ok';
}
const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
// Baterie nestačí: je skoro prázdná, nebo by na další zastávku a pak do depa nemusela vydržet.
export function isLow(k) {
  const st = curStop(k); return k.bat < EV.low || (!!st && k.bat < EV.top && rangeLeft(k) < EV.margin * (dist(k, st) + dist(st, k.home)) + TURN.loop);
}
// Má teď jet nabíjet? Ptá se jen vozidlo, které se rozhoduje, kam pojede (na zastávce napřed dokončí nakládku nebo vykládku).
let warned = -999;
export function wantsCharge(k) {
  if (!isEv(k) || k.skipChg > state.day || !isLow(k)) return false;
  const st = curStop(k), o = state.org[Math.round(k.y)][Math.round(k.x)]; if (st && o && o.x === st.x && o.y === st.y) return false;
  if (depotPower(k.home) === 'ok') return true;
  k.skipChg = state.day + 5;
  if (Math.abs(state.day - warned) > 60) { warned = state.day; notify('🔋 <b>' + vehName(k) + '</b> má slabou baterii (' + pct(k.bat) + ') a v depu se nenabije: ' + depotFix(k.home) + '. S prázdnou baterií pojede jen krokem.'); }
  return false;
}
// Vozidlo právě dojelo do depa (nabít se nebo do servisu). Vrací true, když zůstane stát na nabíječce.
export function plugIn(k) {
  k.chg = false; if (!isEv(k) || k.bat > 0.95 || depotPower(k.home) !== 'ok') return false;
  k.out = false; k.recharge = true; k.stall = 0; k.path = []; k.x = k.home.x; k.y = k.home.y; state.hudDirty = true; state.redraw = true; return true;
}
// Hráč pošle vozidlo nabít hned.
export function sendToCharge(k) {
  if (!k.out || k.returning || !isEv(k)) return '';
  if (depotPower(k.home) !== 'ok') return '🔋 V depu se nenabije: ' + depotFix(k.home) + '.';
  k.service = true; k.chg = true; k.path = k.path.slice(0, 1); k.wait = 0; k.noRoute = false; state.hudDirty = true; return vehName(k) + ' jede nabíjet do depa.';
}
export const chargeMW = k => !isEv(k) || k.out || k.bat >= 1 ? 0 : Math.min(modelOf(k).electric.mw, (1 - k.bat) * modelOf(k).electric.mwh);   // kolik proudu teď chce (stojí v depu a není plné)
// Jeden ekonomický krok na nabíječce (1 MW za krok = 1 MWh); part = díl proudu, který na nabíjení zbyl (0 až 1).
export function chargeStep(k, part) {
  const got = chargeMW(k) * part; if (got) k.bat = Math.min(1, k.bat + got / modelOf(k).electric.mwh); if (k.bat > 0.999) k.bat = 1;
  if (!k.recharge) return;
  if (k.load > 0 && isPax(k)) k.trip = (k.trip || 0) + 20;   // cestující na nabíječce čekají a cesta se jim prodlužuje
  k.stall = got > 0.01 ? 0 : (k.stall || 0) + 1;
  if (k.bat < 1 && k.stall <= EV.patience * DAY_TICKS) return;
  if (k.bat < 1) k.skipChg = state.day + 15;                 // proud dlouho nejde: jede dál s tím, co má
  k.recharge = false; dispatchTruck(k);
}

// ---- texty pro rozhraní ----
const pct = v => Math.round(v * 100) + ' %', num = v => (Math.round(v * 10) / 10).toLocaleString('cs-CZ');
export const depotFix = d => depotPower(d) === 'dead' ? 'elektrárna teď nedává proud' : 'depo není připojené k elektřině. Natáhni k němu vedení od elektrárny (Infrastruktura → Vedení)';
export const batIcon = k => k.bat > EV.low ? '🔋' : '🪫';
export const parkText = k => !k.recharge && k.bat >= 1 ? '' : (k.recharge ? '🔌 nabíjí se' : depotPower(k.home) === 'ok' ? 'v depu, dobíjí se' : 'v depu') + ' (' + pct(k.bat) + ')' + (depotPower(k.home) === 'ok' ? '' : ' – ' + depotFix(k.home));
export const driveNote = k => !isEv(k) || !k.out ? '' : k.bat <= 0 ? ' · 🪫 <b class="neg">prázdná baterie, jede krokem</b>' : k.bat < EV.low ? ' · 🪫 slabá baterie (' + pct(k.bat) + ')' : '';
export const batLine = k => batIcon(k) + ' <b>Baterie ' + pct(k.bat) + '</b> · dojezd asi ' + rangeLeft(k) + ' z ' + modelOf(k).electric.range + ' polí' + (depotPower(k.home) === 'ok' ? '' : '<br>🔴 <b class="neg">Nemá se kde nabít:</b> ' + depotFix(k.home) + '.');
// Řádek o nabíjení do okna depa (jen když má smysl: elektrická vozidla se už prodávají, depo je má, nebo k němu vede proud).
export function depotLines(d) {
  const i = powerNet().termAt(d), mine = state.trucks.filter(k => isEv(k) && k.home.x === d.x && k.home.y === d.y), s = depotPower(d);
  if (d.rail || d.air || d.heli || !(evOn() || mine.length || s !== 'none')) return [];
  if (s !== 'ok') return ['<b>Nabíjení:</b> 🔴 ' + depotFix(d) + '.' + (mine.length ? '' : ' Potřebují ho jen elektrická auta a autobusy.')];
  const on = mine.filter(k => chargeMW(k) > 0), want = on.reduce((a, k) => a + chargeMW(k), 0), part = i.chNeed ? i.chUsed / i.chNeed : 1;
  return ['<b>Nabíjení:</b> ' + (part < 0.99 && on.length ? '🟡 málo proudu, ' : '🟢 ') + (on.length ? 'nabíjí se ' + on.map(vehName).join(', ') + ' (' + num(want * part) + ' z ' + num(want) + ' MW)' : 'připojeno, teď se nic nenabíjí')];
}
