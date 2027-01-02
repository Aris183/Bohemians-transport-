// Maglev: trať v betonovém žlabu. Je to kolej s příznakem state.mag[y][x] = 1, takže má stejná nádraží, depa, mosty i tunely. Simulace, nezná obrazovku.
// S obyčejnou kolejí se nespojuje (world.js railJoined a dgLinks), proto po žlabu jezdí jen maglev a po kolejích jen ostatní vlaky. Silnice ho úrovňově nekřižuje.
import { czk } from './currency.js';
import { state } from './state.js';
import { B, COST, DEMOLISH_COST } from './config.js';
import { inMap, isRailPassable, stationAtTile, stW, stH } from './world.js';
import { spend } from './buildings.js';
import { book } from './finance.js';
import { railOwner } from './owner.js';

// Pole tahu i s celými nádražími, na která tah zasáhne.
function whole(tiles) {
  const seen = new Set(), out = [], add = (x, y) => { const k = x + ',' + y; if (!seen.has(k)) { seen.add(k); out.push({ x, y }); } };
  tiles.forEach(t => { const st = inMap(t.x, t.y) && state.bld[t.y][t.x] === B.RSTOP ? stationAtTile(t.x, t.y) : null; if (st) { for (let j = 0; j < stH(st); j++) for (let i = 0; i < stW(st); i++) add(st.x + i, st.y + j); } else add(t.x, t.y); });
  return out;
}
const done = (x, y) => !!state.mag[y][x] && !!isRailPassable(x, y);
// rail = plán obyčejných kolejí pro stejný tah (buildings.js planLine), z něj je cena a platnost nových polí.
export function planMagOn(tiles, rail) {
  const list = whole(tiles), remove = list.every(t => inMap(t.x, t.y) && done(t.x, t.y)), bad = t => !inMap(t.x, t.y) || !!state.road[t.y][t.x] && !state.bld[t.y][t.x] && !state.bridge[t.y][t.x] && !state.tunnel[t.y][t.x] || (isRailPassable(t.x, t.y) && !!railOwner(t.x, t.y));
  const fresh = new Map(rail.tiles.map(t => [t.x + ',' + t.y, t.ok])), fine = t => !bad(t) && (isRailPassable(t.x, t.y) || fresh.get(t.x + ',' + t.y));
  const need = list.filter(t => remove || (fine(t) && !done(t.x, t.y))), cost = remove ? need.length * DEMOLISH_COST.mag : rail.cost + need.length * COST.mag, rich = state.money >= cost, some = need.length > 0 && rich;
  return { mode: 'mag', rail, need, remove, cost, ok: some ? need.length : 0, tiles: list.map(t => ({ x: t.x, y: t.y, ok: some && (remove || fine(t)) })),
    msg: !need.length ? 'Tady maglev nepůjde. Potřebuje trávu, les nebo hotovou kolej, a <b>silnici úrovňově nekřižuje</b> (použij most nebo tunel).' : !rich ? 'Na maglev chybí peníze (' + cost + ' ' + czk() + ').'
      : remove ? '<b>Odstranit žlab:</b> ' + need.length + ' polí, zůstane obyčejná kolej, vrátí se ' + (-cost) + ' ' + czk() + '. Pusť prst.' : '<b>Maglev:</b> ' + need.length + ' polí za ' + cost + ' ' + czk() + '. Pusť prst a postaví se.' };
}
// layRail() postaví chybějící koleje (obyčejné stavění), pak se z nich udělá žlab.
export function commitMagOn(p, layRail) {
  if (!p.ok) return p.msg; const last = p.need[p.need.length - 1];
  if (!p.remove && p.rail.cost > 0) layRail();
  const got = p.need.filter(t => isRailPassable(t.x, t.y)); got.forEach(t => { state.mag[t.y][t.x] = p.remove ? 0 : 1; if (!p.remove) state.wire[t.y][t.x] = 0; });
  if (!p.remove) spend(got.length * COST.mag, last.x, last.y);
  else { const back = -got.length * DEMOLISH_COST.mag; state.money += back; book('scrap', back); state.pops.push({ x: last.x, y: last.y, t: 0, text: '+' + back + ' ' + czk() }); }
  state.trucks.forEach(k => { if (k.out && k.type === 'train') k.path = k.path.slice(0, 1); });
  state.hudDirty = true; state.redraw = true;
  return p.remove ? 'Žlab odstraněn (' + got.length + ' polí).' : got.length ? 'Maglev postaven: ' + got.length + ' polí. Vlaky maglev kupuješ v depu, které na něm leží.' : p.msg;
}
// Po bourání: žlab bez koleje nezůstane v mřížce.
export function dropMag(tiles) { tiles.forEach(t => { if (state.mag[t.y][t.x] && !isRailPassable(t.x, t.y)) state.mag[t.y][t.x] = 0; }); }
// Nové nádraží nebo depo u žlabu se k maglevu přidá samo. near = pole, přes která na něj trať naváže.
export function adoptMag(tiles, near) {
  if (!tiles.some(t => state.mag[t.y][t.x]) && !near.some(t => inMap(t.x, t.y) && state.mag[t.y][t.x])) return;
  tiles.forEach(t => { state.mag[t.y][t.x] = 1; state.wire[t.y][t.x] = 0; });
}
