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
export function spend(amount, x, y, quiet) {
  state.money -= amount;
  if (!quiet) state.pops.push({ x, y, t: 0, text: '-' + amount + ' Kč', color: '#ff8d8d' });
  state.hudDirty = true; state.redraw = true;
}

// ---- silnice a mosty (stavějí se hned, po jedné dlaždici, tahem prstu) ----
const roadOk = (x, y) => inMap(x, y) && state.map[y][x] === T.GRASS && !state.bld[y][x] && !state.road[y][x];
export function placeRoad(x, y, quiet) {
  if (!roadOk(x, y) || state.money < COST.road) return false;
  state.road[y][x] = 1; spend(COST.road, x, y, quiet);
  return true;
}
export const tryRoad = t => placeRoad(t.x, t.y) ? 'Silnice postavena.' : 'Silnici lze stavět jen na volnou trávu (10 Kč).';

// Most jde jen přes vodu a musí navazovat na břeh (souš) nebo na jiný most.
// Most jde na vodu, která navazuje na souš nebo most (virt = pole, která se v téže čáře teprve postaví).
function bridgeOk(x, y, virt) {
  if (!inMap(x, y) || state.map[y][x] !== T.WATER || state.bridge[y][x]) return false;
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
    const a = x + dx, b = y + dy;
    return inMap(a, b) && (state.map[b][a] !== T.WATER || state.bridge[b][a] || (virt && virt.has(a + ',' + b)));
  });
}
export function placeBridge(x, y, quiet) {
  if (!bridgeOk(x, y) || state.money < COST.bridge) return false;
  state.bridge[y][x] = 1; spend(COST.bridge, x, y, quiet);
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
// Zjistí, co by se zbouralo, bez jakékoli změny. fromDrag = true: budovy se přeskakují (aby se nezbouraly omylem).
function inspectDemolish(t, fromDrag) {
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
  const x0 = b ? o.x : t.x, y0 = b ? o.y : t.y, w = b ? 1 : 0;   // oblast, kterou bouráme (budovy 2×2)
  if (state.trucks.some(k => { if (!k.out) return false; const rx = Math.round(k.x), ry = Math.round(k.y); return rx >= x0 && rx <= x0 + w && ry >= y0 && ry <= y0 + w; }))
    return { ok: false, msg: 'Na tomto místě stojí auto. Počkej, až odjede.' };
  if (kind === 'depot') {
    const n = state.trucks.filter(k => k.home && k.home.x === o.x && k.home.y === o.y).length;
    if (n) return { ok: false, msg: 'Depo má přidělená auta (' + n + '). Klepni na depo, auta prodej (ta na cestě nejdřív pošli do depa).' };
  }
  return { ok: true, kind, cost: DEMOLISH_COST[kind], b, o };
}
function doDemolish(t, fromDrag, quiet) {
  const i = inspectDemolish(t, fromDrag);
  if (!i.ok) return i;
  const { kind, cost, b, o } = i;
  if (state.money < cost) return { ok: false, msg: 'Bourání stojí ' + cost + ' Kč, nemáš dost peněz.' };
  spend(cost, t.x, t.y, quiet);
  if (b) {
    clearBuilding(o.x, o.y);
    if (kind === 'depot') state.depots = state.depots.filter(d => !(d.x === o.x && d.y === o.y));
    else state.stations = state.stations.filter(s => !(s.x === o.x && s.y === o.y));
  } else if (kind === 'road') state.road[t.y][t.x] = 0;
  else if (kind === 'bridge') state.bridge[t.y][t.x] = 0;
  else { state.map[t.y][t.x] = T.GRASS; state.stock[t.y][t.x] = 0; }   // zbouraný les už nenaroste
  state.trucks.forEach(k => { if (k.out) k.path = []; });   // jedoucí auta si najdou cestu znovu
  state.redraw = true;
  return { ok: true, msg: (kind === 'forest' ? 'Les vykácen' : 'Zbouráno') + ' (' + cost + ' Kč).' };
}
export const demolish = t => doDemolish(t, false).msg;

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
  if (b === B.DEPOT) {
    const mine = state.trucks.filter(k => k.home && k.home.x === o.x && k.home.y === o.y), inside = mine.filter(k => !k.out).length;
    return { title: 'Depo', lines: ['<b>Aut tohoto depa:</b> ' + mine.length + ' (v depu ' + inside + ', na cestě ' + (mine.length - inside) + ')'] };
  }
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

// ---- stavba a bourání v rovné čáře (silnice, most, buldozer) ----
// Pole mezi a a b po ose, po které se prst posunul víc. Pole mimo mapu se vynechají.
export function lineTiles(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, out = [];
  const alongX = Math.abs(dx) >= Math.abs(dy), n = Math.abs(alongX ? dx : dy), s = Math.sign(alongX ? dx : dy) || 1;
  for (let i = 0; i <= n; i++) { const t = alongX ? { x: a.x + i * s, y: a.y } : { x: a.x, y: a.y + i * s }; if (inMap(t.x, t.y)) out.push(t); }
  return out;
}
// Náhled: u každého pole, jestli ho lze postavit/zbourat (ok), celková cena a počet použitelných polí.
export function planLine(mode, tiles) {
  let money = state.money, cost = 0, okCount = 0; const virt = new Set(), single = tiles.length === 1;
  const res = tiles.map(t => {
    let good, c;
    if (mode === 'road') { good = roadOk(t.x, t.y); c = COST.road; }
    else if (mode === 'bridge') { good = bridgeOk(t.x, t.y, virt); c = COST.bridge; }
    else { const i = inspectDemolish(t, !single); good = i.ok; c = i.cost || 0; }
    if (good && c > money) good = false;
    if (good) { money -= c; cost += c; okCount++; if (mode === 'bridge') virt.add(t.x + ',' + t.y); }
    return { x: t.x, y: t.y, ok: good };
  });
  return { mode, tiles: res, cost, ok: okCount };
}
// Postaví/zboří celou čáru najednou. Vrací hlášku pro hráče.
export function commitLine(mode, a, b) {
  const tiles = lineTiles(a, b);
  if (tiles.length === 1) return mode === 'road' ? tryRoad(tiles[0]) : mode === 'bridge' ? tryBridge(tiles[0]) : demolish(tiles[0]);
  const plan = planLine(mode, tiles), before = state.money; let last = null;
  plan.tiles.forEach(t => {
    if (!t.ok) return;
    const done = mode === 'road' ? placeRoad(t.x, t.y, true) : mode === 'bridge' ? placeBridge(t.x, t.y, true) : doDemolish(t, true, true).ok;
    if (done) last = t;
  });
  const spent = before - state.money;
  if (!last) return mode === 'road' ? 'Tady silnici postavit nejde (jen na volnou trávu).' : mode === 'bridge' ? 'Tady most postavit nejde (jen přes vodu, navazující na břeh).' : 'Tady není co bourat.';
  state.pops.push({ x: last.x, y: last.y, t: 0, text: '-' + spent + ' Kč', color: '#ff8d8d' });
  state.hudDirty = true; state.redraw = true;
  const word = mode === 'road' ? 'Silnice' : mode === 'bridge' ? 'Most' : 'Zbouráno';
  const bad = plan.tiles.length - plan.ok;
  return word + ': ' + plan.ok + ' polí za ' + spent + ' Kč.' + (bad ? ' (' + bad + ' polí šlo přeskočit.)' : '');
}
