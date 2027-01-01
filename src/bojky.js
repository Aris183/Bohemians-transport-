// Bójky: body na vodě, kterými si hráč určí trasu lodi. Simulace, nezná obrazovku (3D tvar je v lab/world3d/buoys3d.js).
// state.buoys = [{ id, x, y, size: 1 }]. V trase je bójka příkaz { dep: 'bojka', b: id }: všechno, co přeskakuje příkazy, které nejsou zastávka (dep), přeskočí i ji. Loď jí jen propluje.
import { COST, DEMOLISH_COST } from './config.js';
import { czk } from './currency.js';
import { state } from './state.js';
import { spend } from './buildings.js';
import { laneAt } from './locks.js';
import { dockOf, isShip, isWater, waterPath } from './ships.js';
import { MAX_ORDERS, edit, put } from './orders.js';
import { advance, curOrder, ordersOf, stationById } from './trucks.js';

const NEAR = 0.8;   // na kolik polí stačí doplout
export const isBuoy = o => !!o && o.dep === 'bojka';
export const buoyById = id => state.buoys.find(b => b.id === id);
export const buoyAt = (x, y) => state.buoys.find(b => b.x === x && b.y === y);
export const buoyName = b => b ? 'Bójka ' + b.id : 'bójka chybí';
export const depName = (k, o) => isBuoy(o) ? '🔴 ' + buoyName(orderBuoy(o)) : k.ship ? '🔧 loděnice' : '🔧 depo';   // příkaz, který není zastávka, krátce do seznamu
export const orderBuoy = o => isBuoy(o) ? buoyById(o.b) : null;

// ---- stavba a bourání ----
export function buoyProblem(x, y) {
  if (!isWater(x, y)) return 'Bójka patří <b>na vodu</b>.'; if (buoyAt(x, y)) return 'Tady už bójka je.';
  if (state.bridge[y][x]) return 'Pod most bójka nepatří.'; if (laneAt(x, y)) return 'U zdymadla by bójka překážela.'; if (dockOf(x, y)) return 'Tady kotví lodě.'; return null;
}
export function planBuoy(tiles) { const t = tiles[tiles.length - 1], poor = state.money < COST.buoy, msg = buoyProblem(t.x, t.y) || (poor ? 'Nemáš dost peněz.' : ''); return { mode: 'buoy', tiles: [{ x: t.x, y: t.y, ok: !msg }], cost: msg ? 0 : COST.buoy, ok: msg ? 0 : 1, msg }; }
export function buildBuoy(t) {
  const no = planBuoy([t]).msg; if (no) return no; const id = 1 + state.buoys.reduce((m, b) => Math.max(m, b.id), 0), b = { id, x: t.x, y: t.y, size: 1 };
  state.buoys.push(b); spend(COST.buoy, t.x, t.y); state.redraw = true; return '<b>' + buoyName(b) + '</b> postavena za ' + COST.buoy + ' ' + czk() + '. Přidej ji lodi do trasy.';
}
// Zmizí i ze všech tras; loď, která k ní plula, míří rovnou dál.
export function removeBuoy(b) {
  state.buoys = state.buoys.filter(q => q !== b); const hit = state.trucks.filter(k => (k.orders || []).some(o => isBuoy(o) && o.b === b.id)); hit.forEach(dropLost); state.redraw = state.hudDirty = true; return hit.length;
}
export const razeBuoy = b => { const n = removeBuoy(b); return buoyName(b) + ' odstraněna (' + DEMOLISH_COST.buoy + ' ' + czk() + ').' + (n ? ' Zmizela z trasy ' + n + (n === 1 ? ' lodi.' : ' lodí.') : ''); };
// Příkazy s bójkou, která už nestojí, ven z trasy.
export function dropLost(k) { const o = ordersOf(k); for (let i = o.length - 1; i >= 0; i--) if (isBuoy(o[i]) && !buoyById(o[i].b)) { if ((k.oi || 0) === i && k.out && k.path.length) k.path = k.path.slice(0, 1); o.splice(i, 1); if ((k.oi || 0) > i) k.oi--; } if (!((k.oi || 0) < o.length)) k.oi = 0; }
// Po zasypání vody: bójky, které skončily na souši.
export function pruneBuoys() { if (state.buoys && state.buoys.length && state.map.length) state.buoys.filter(b => !isWater(b.x, b.y)).forEach(removeBuoy); }

// ---- plavba ----
// Příkaz, ke kterému loď pluje: první za bójkami (přístav nebo loděnice).
export function orderAhead(k) { const o = ordersOf(k), n = o.length; for (let i = 0; i < n; i++) { const q = o[((k.oi || 0) + i) % n]; if (!isBuoy(q)) return q; } return null; }
export const portAhead = k => { const q = orderAhead(k); return q && !q.dep ? stationById(q.id) : null; };
// Cesta z místa lodi přes bójky v pořadí trasy až k doku přístavu, jako jeden celek (u bójky se nebrzdí). Bójka, ke které voda nevede, se vynechá.
export function seaRoute(k, dock) {
  const o = ordersOf(k), n = o.length, out = []; let x = Math.round(k.x), y = Math.round(k.y); const go = t => { const p = waterPath(x, y, t.x, t.y); if (!p) return false; out.push(...p); x = t.x; y = t.y; return true; };
  if (!k.returning && !k.service) for (let i = 0; i < n; i++) { const q = o[((k.oi || 0) + i) % n], b = orderBuoy(q); if (!isBuoy(q)) break; if (b) go(b); }
  return !dock || go(dock) ? out : null;
}
// Loď je u bójky (nebo k ní cesta nevede): na řadě je další příkaz, plave se bez zastavení dál.
export function passBuoys(k) {
  if (k.returning || k.service || k.wait > 0) return;   // stojící loď nic nehledá
  for (let i = ordersOf(k).length; i > 0 && isBuoy(curOrder(k)); i--) { const b = orderBuoy(curOrder(k)); if (b && Math.hypot(k.x - b.x, k.y - b.y) > NEAR && (k.path.length || waterPath(Math.round(k.x), Math.round(k.y), b.x, b.y))) return; advance(k); state.hudDirty = true; }
}

// ---- výběr v trase ----
// Vloží bójku b na místo i (ins), nebo jí nahradí i-tý příkaz. Vrací hlášku.
export function pickBuoy(k, i, b, ins) {
  const o = ordersOf(k); if (!isShip(k)) return 'Bójky jsou jen pro lodě.'; if (ins && o.length >= MAX_ORDERS) return 'Víc než ' + MAX_ORDERS + ' příkazů nejde.';
  if (ins) put(k, i, { dep: 'bojka', b: b.id }); else edit(k, v => { v.orders[i] = { dep: 'bojka', b: b.id }; }); return (i + 1) + '. <b>' + buoyName(b) + '</b>, loď jí jen propluje.';
}
// Úseky trasy lodi pro zvýraznění na mapě (route.js): od přístavu k přístavu přes bójky mezi nimi.
export function seaLegs(k) {
  const o = ordersOf(k), n = o.length, out = [], seen = new Set();
  o.forEach((q, i) => {
    const a = !q.dep && stationById(q.id); if (!a || !a.dock) return; const via = []; let b = null; for (let j = 1; j <= n && !b; j++) { const w = o[(i + j) % n]; if (!w.dep) b = stationById(w.id); else if (orderBuoy(w)) via.push(orderBuoy(w)); } if (!b || !b.dock || b === a && !via.length) return;
    const ids = [a.id, ...via.map(v => 'b' + v.id), b.id], one = ids.join('-'), back = ids.reverse().join('-'); if (seen.has(one) || seen.has(back)) return; seen.add(one);
    let at = a.dock, tiles = [{ x: at.x, y: at.y }], ok = true; for (const t of [...via, b.dock]) { const p = waterPath(at.x, at.y, t.x, t.y); if (!p) { if (t === b.dock) ok = false; continue; } tiles.push(...p); at = t; } out.push({ a, b, water: true, tiles: ok ? tiles : null, ok });
  });
  return out;
}
