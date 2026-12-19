// Stavění, bourání a popis budov.
// BUILDING_TYPES je připravená na budoucí výrobní řetězce: inputs = co budova spotřebuje, outputs = co vyrobí.
import { B, T, COST, DEMOLISH_COST, LUMBER_RADIUS, N } from './config.js';
import { state } from './state.js';
import { inMap, freeArea, setBuilding, clearBuilding, isNear, rectDist } from './world.js';
import { forestNear } from './production.js';

export const BUILDING_TYPES = {
  lumber:  { code: B.LUMBER,  name: 'Lesní těžba', inputs: [],        outputs: ['dřevo'] },
  sawmill: { code: B.SAWMILL, name: 'Pila',        inputs: ['dřevo'], outputs: ['prkna'] },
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

// ---- silnice a mosty (stavějí se hned, po jedné dlaždici, tahem prstu) ----
export function placeRoad(x, y) {
  if (!inMap(x, y) || state.map[y][x] !== T.GRASS || state.bld[y][x] || state.road[y][x] || state.money < COST.road) return false;
  state.road[y][x] = 1; spend(COST.road, x, y);
  return true;
}
export const tryRoad = t => placeRoad(t.x, t.y) ? 'Silnice postavena.' : 'Silnici lze stavět jen na volnou trávu (10 Kč).';

// Most jde jen přes vodu a musí navazovat na břeh (souš) nebo na jiný most.
export function placeBridge(x, y) {
  if (!inMap(x, y) || state.map[y][x] !== T.WATER || state.bridge[y][x] || state.money < COST.bridge) return false;
  const linked = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
    const a = x + dx, b = y + dy;
    return inMap(a, b) && (state.map[b][a] !== T.WATER || state.bridge[b][a]);
  });
  if (!linked) return false;
  state.bridge[y][x] = 1; spend(COST.bridge, x, y);
  return true;
}
export const tryBridge = t => placeBridge(t.x, t.y) ? 'Most postaven.' : 'Most lze stavět jen přes vodu a musí navazovat na břeh nebo jiný most (50 Kč za pole).';

// ---- budovy s náhledem: zastávka a depo (2×2) ----
// Dá se budova postavit na (x, y)? Vrací { ok, msg, code }.
export function canPlace(mode, x, y) {
  if (!freeArea(x, y, 2)) return { ok: false, msg: 'Tady to nejde: budova potřebuje volné <b>2×2 dlaždice</b> trávy.' };
  if (state.money < COST[mode]) return { ok: false, msg: 'Nemáš dost peněz (' + COST[mode] + ' Kč).' };
  if (mode === 'station') {
    const nearLumber = isNear(state.lumbers, B.LUMBER, x, y);
    if (!nearLumber && !isNear(state.sawmills, B.SAWMILL, x, y)) return { ok: false, msg: 'Zastávka musí stát nejdál <b>3 dlaždice</b> od lesní těžby (nakládka) nebo pily (vykládka).' };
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

// ---- buldozer: budovy, silnice, mosty a les ----
// fromDrag = true: bourání tahem prstu, budovy se přeskakují (aby se nezbouraly omylem).
function doDemolish(t, fromDrag) {
  if (!inMap(t.x, t.y)) return { ok: false, msg: '' };
  const b = state.bld[t.y][t.x], o = state.org[t.y][t.x];
  let kind;
  if (b) {
    if (fromDrag) return { ok: false, msg: '' };
    if (b === B.LUMBER || b === B.SAWMILL) return { ok: false, msg: 'Lesní těžbu ani pilu zbourat nejde.' };
    kind = b === B.DEPOT ? 'depot' : 'station';
  } else if (state.road[t.y][t.x]) kind = 'road';
  else if (state.bridge[t.y][t.x]) kind = 'bridge';
  else if (state.map[t.y][t.x] === T.FOREST) kind = 'forest';
  else return { ok: false, msg: 'Tady není co bourat.' };

  const cost = DEMOLISH_COST[kind];
  if (state.money < cost) return { ok: false, msg: 'Bourání stojí ' + cost + ' Kč, nemáš dost peněz.' };
  const x0 = b ? o.x : t.x, y0 = b ? o.y : t.y, w = b ? 1 : 0;   // oblast, kterou bouráme (budovy 2×2)
  const truckThere = state.trucks.some(k => { const rx = Math.round(k.x), ry = Math.round(k.y); return rx >= x0 && rx <= x0 + w && ry >= y0 && ry <= y0 + w; });
  if (truckThere) return { ok: false, msg: 'Na tomto místě stojí auto. Počkej, až odjede.' };

  spend(cost, t.x, t.y);
  if (b) {
    clearBuilding(o.x, o.y);
    if (kind === 'depot') state.depots = state.depots.filter(d => !(d.x === o.x && d.y === o.y));
    else state.stations = state.stations.filter(s => !(s.x === o.x && s.y === o.y));
  } else if (kind === 'road') state.road[t.y][t.x] = 0;
  else if (kind === 'bridge') state.bridge[t.y][t.x] = 0;
  else { state.map[t.y][t.x] = T.GRASS; state.stock[t.y][t.x] = 0; }   // zbouraný les už nenaroste
  state.trucks.forEach(k => { k.path = []; });   // auta si najdou cestu znovu
  state.redraw = true;
  return { ok: true, msg: (kind === 'forest' ? 'Les vykácen' : 'Zbouráno') + ' (' + cost + ' Kč).' };
}
export const demolish = t => doDemolish(t, false).msg;
export const demolishDrag = (x, y) => doDemolish({ x, y }, true).ok;

// ---- informace o poli a o budově ----
export function describeTile(t) {
  const b = state.bld[t.y][t.x];
  let s = b ? 'Budova' : state.road[t.y][t.x] ? 'Silnice' : state.bridge[t.y][t.x] ? 'Most' : TERRAIN_NAMES[state.map[t.y][t.x]];
  if (!b && state.map[t.y][t.x] === T.FOREST) s += ' – zbývá ' + state.stock[t.y][t.x] + ' dřeva (zbourání ' + DEMOLISH_COST.forest + ' Kč)';
  return '<b>' + s + '</b> – dlaždice ' + t.x + ', ' + t.y;
}

// Údaje pro panel budovy: { title, lines } nebo null, když budova už neexistuje.
export function buildingInfo(o) {
  const b = state.bld[o.y][o.x], org = state.org[o.y][o.x];
  if (!b || !org || org.x !== o.x || org.y !== o.y) return null;
  if (b === B.LUMBER) {
    const m = state.lumbers.find(l => l.x === o.x && l.y === o.y), f = forestNear(m);
    return { title: 'Lesní těžba', lines: [
      '<b>Vyrábí:</b> dřevo, 1 ks za den',
      '<b>Sklad dřeva:</b> ' + state.bw[o.y][o.x] + ' ks',
      '<b>Les v okolí:</b> ' + f.wood + ' ks dřeva na ' + f.tiles + ' polích' + (f.wood === 0 ? '<br><b>Les je vyčerpaný, těžba stojí.</b>' : ''),
    ] };
  }
  if (b === B.SAWMILL) {
    const p = state.sawmills.find(s => s.x === o.x && s.y === o.y);
    return { title: 'Pila', lines: [
      '<b>Zpracovává:</b> dřevo na prkna, 1 ks za den',
      '<b>Dřevo čeká:</b> ' + p.wood + ' ks',
      '<b>Sklad prken:</b> ' + p.planks + ' ks',
      '<b>Dodáno dřeva celkem:</b> ' + p.n + ' ks',
    ] };
  }
  if (b === B.DEPOT) return { title: 'Depo', lines: ['<b>Aut ve hře:</b> ' + state.trucks.length, 'Tady se kupují nová auta.'] };
  const st = stationAt(o), using = state.trucks.filter(k => k.from === st.id || k.to === st.id).length;
  const lines = ['<b>Role:</b> ' + (st.kind === 'load' ? 'nakládka dřeva' : 'vykládka dřeva'), '<b>Aut s touto zastávkou v trase:</b> ' + using];
  if (st.kind === 'load') {
    let w = 0; state.lumbers.forEach(m => { if (rectDist(st.x, st.y, 2, m.x, m.y, 3) <= 3) w += state.bw[m.y][m.x]; });
    lines.push('<b>Dřevo k nabrání:</b> ' + w + ' ks');
  } else {
    const p = state.sawmills.find(s => rectDist(st.x, st.y, 2, s.x, s.y, 4) <= 3);
    if (p) lines.push('<b>Pila poblíž:</b> dodáno ' + p.n + ' ks, prken ' + p.planks + ' ks');
  }
  return { title: st.name, lines };
}
