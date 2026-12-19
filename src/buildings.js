// Stavění, bourání a popis budov.
// BUILDING_TYPES je připravená na budoucí výrobní řetězce: inputs = co budova spotřebuje, outputs = co vyrobí.
import { B, T, N, COST, DEMOLISH_COST } from './config.js';
import { state } from './state.js';
import { free2, setBuilding, clearBuilding, isNear } from './world.js';

export const BUILDING_TYPES = {
  lumber:  { code: B.LUMBER,  name: 'Lesní těžba', inputs: [],        outputs: ['dřevo'] },
  sawmill: { code: B.SAWMILL, name: 'Pila',        inputs: ['dřevo'], outputs: [] },
  depot:   { code: B.DEPOT,   name: 'Depo',        inputs: [],        outputs: [] },
  station: { code: null,      name: 'Zastávka',    inputs: [],        outputs: [] }, // nakládka nebo vykládka podle polohy
};
const TERRAIN_NAMES = ['Tráva', 'Les', 'Voda'];
export const stationAt = o => state.stations.find(s => s.x === o.x && s.y === o.y);

// Odečte peníze a ukáže u pole červenou částku.
export function spend(amount, x, y) {
  state.money -= amount;
  state.pops.push({ x, y, t: 0, text: '-' + amount + ' Kč', color: '#ff8d8d' });
  state.hudDirty = true; state.redraw = true;
}

// ---- silnice (stavějí se hned, po jedné dlaždici) ----
export function placeRoad(x, y) {
  if (state.map[y][x] !== T.GRASS || state.bld[y][x] || state.road[y][x] || state.money < COST.road) return false;
  state.road[y][x] = 1; spend(COST.road, x, y);
  return true;
}
export const tryRoad = t => placeRoad(t.x, t.y) ? 'Silnice postavena.' : 'Silnici lze stavět jen na volnou trávu (10 Kč).';

// ---- budovy s náhledem: zastávka a depo ----
// Dá se budova postavit na (x, y)? Vrací { ok, msg, code }.
export function canPlace(mode, x, y) {
  if (x < 0 || y < 0 || !free2(x, y)) return { ok: false, msg: 'Tady to nejde: budova potřebuje volné <b>2×2 dlaždice</b> trávy.' };
  if (state.money < COST[mode]) return { ok: false, msg: 'Nemáš dost peněz (' + COST[mode] + ' Kč).' };
  if (mode === 'station') {
    const nearLumber = isNear(state.lumbers, x, y);
    if (!nearLumber && !isNear(state.sawmills, x, y)) return { ok: false, msg: 'Zastávka musí stát nejdál <b>3 dlaždice</b> od lesní těžby (nakládka) nebo pily (vykládka).' };
    return { ok: true, code: nearLumber ? B.LOAD : B.UNLOAD };
  }
  return { ok: true, code: B.DEPOT };
}

function ghostMessage() {
  const g = state.ghost, c = canPlace(g.mode, g.x, g.y);
  if (!c.ok) return c.msg;
  const what = c.code === B.LOAD ? 'nakládka' : c.code === B.UNLOAD ? 'vykládka' : 'depo';
  return 'Náhled: <b>' + what + '</b>. Šipkami posuň místo, pak <b>Potvrdit</b> (' + COST[g.mode] + ' Kč).';
}
const clamp = v => Math.max(0, Math.min(N - 2, v));
export function startGhost(mode, t) { state.ghost = { mode, x: clamp(t.x), y: clamp(t.y) }; state.redraw = true; return ghostMessage(); }
export function moveGhost(dx, dy) { const g = state.ghost; g.x = clamp(g.x + dx); g.y = clamp(g.y + dy); state.redraw = true; return ghostMessage(); }
export function cancelGhost() { state.ghost = null; state.mode = null; state.redraw = true; }

export function confirmGhost() {
  const g = state.ghost, c = canPlace(g.mode, g.x, g.y);
  if (!c.ok) return c.msg;
  spend(COST[g.mode], g.x, g.y); setBuilding(g.x, g.y, c.code);
  let msg = 'Depo postaveno.';
  if (g.mode === 'depot') state.depots.push({ x: g.x, y: g.y });
  else {
    const id = state.nextStationId++;
    state.stations.push({ id, x: g.x, y: g.y, kind: c.code === B.LOAD ? 'load' : 'unload', name: 'Zastávka ' + id });
    msg = 'Postavena <b>Zastávka ' + id + '</b> (' + (c.code === B.LOAD ? 'nakládka' : 'vykládka') + ').';
  }
  state.ghost = null; state.mode = null; state.redraw = true;
  return msg;
}

// ---- buldozer ----
export function demolish(t) {
  const b = state.bld[t.y][t.x], o = state.org[t.y][t.x];
  if (b === B.LUMBER || b === B.SAWMILL) return 'Lesní těžbu ani pilu zbourat nejde.';
  if (!b && !state.road[t.y][t.x]) return 'Tady není co bourat.';
  const kind = b ? (b === B.DEPOT ? 'depot' : 'station') : 'road', cost = DEMOLISH_COST[kind];
  if (state.money < cost) return 'Bourání stojí ' + cost + ' Kč, nemáš dost peněz.';
  const x0 = b ? o.x : t.x, y0 = b ? o.y : t.y, w = b ? 1 : 0;   // oblast, kterou bouráme
  const truckThere = state.trucks.some(k => { const rx = Math.round(k.x), ry = Math.round(k.y); return rx >= x0 && rx <= x0 + w && ry >= y0 && ry <= y0 + w; });
  if (truckThere) return 'Na tomto místě stojí auto. Počkej, až odjede.';
  spend(cost, t.x, t.y);
  if (b) {
    clearBuilding(o.x, o.y);
    if (kind === 'depot') state.depots = state.depots.filter(d => !(d.x === o.x && d.y === o.y));
    else state.stations = state.stations.filter(s => !(s.x === o.x && s.y === o.y));
  } else state.road[t.y][t.x] = 0;
  state.trucks.forEach(k => { k.path = []; });   // auta si najdou cestu znovu
  return 'Zbouráno (' + cost + ' Kč).';
}

// Text o poli, na které hráč klepl.
export function describeTile(t) {
  const b = state.bld[t.y][t.x], o = state.org[t.y][t.x] || t;
  let s;
  if (b === B.LUMBER) s = 'Lesní těžba – dřevo: ' + state.bw[o.y][o.x];
  else if (b === B.SAWMILL) s = 'Pila – dodáno dřeva: ' + state.sawmills.find(p => p.x === o.x && p.y === o.y).n;
  else if (b === B.DEPOT) s = 'Depo';
  else if (b) { const st = stationAt(o); s = st.name + ' (' + (st.kind === 'load' ? 'nakládka' : 'vykládka') + ')'; }
  else s = state.road[t.y][t.x] ? 'Silnice' : TERRAIN_NAMES[state.map[t.y][t.x]];
  if (state.map[t.y][t.x] === T.FOREST) s += ' – zbývá ' + state.stock[t.y][t.x] + ' dřeva';
  return '<b>' + s + '</b> – dlaždice ' + t.x + ', ' + t.y;
}
