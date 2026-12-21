// Testovací svět pro vývoj (Nová hra → Testovací svět): malá plochá mapa, kde je všechno hned postavené,
// aby se dalo rychle ověřit vozidlo, kreslení nebo ovládání. Není určen k hraní ani k ověřování ekonomiky.
//  - dvě města spojená silnicí, v každém osobní zastávka, uprostřed silniční depo
//  - uhelný důl a elektrárna spojené kolejí, u každého nádraží, mezi nimi železniční depo
import { T, B, SIZE, COAL_RESERVE } from './config.js';
import { state } from './state.js';
import { setBuilding } from './world.js';
import { makeRng } from './generation.js';
import { buildTown } from './towns.js';
import { commitLine, startGhost, confirmGhost } from './buildings.js';

export const TEST_SIZE = 64;

export function buildTestWorld() {
  const N = state.map.length;
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) state.hgt[y][x] = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    state.map[y][x] = T.GRASS; state.stock[y][x] = 0; state.bld[y][x] = 0; state.road[y][x] = 0; state.rail[y][x] = 0; state.dg[y][x] = 0;
    state.bridge[y][x] = 0; state.tunnel[y][x] = 0; state.org[y][x] = null; state.house[y][x] = 0; state.hole[y][x] = 0;
    if (state.bw) state.bw[y][x] = 0; if (state.fnd) state.fnd[y][x] = 0;
  }
  state.inds = { lumber: [], sawmill: [], coal: [], power: [], quarry: [], brick: [], farm: [], mill: [], well: [], tower: [], iron: [], smelter: [], factory: [] };
  state.trucks = []; state.stations = []; state.depots = []; state.towns = []; state.nextStationId = 1; state.nextTruckId = 1;
  state.money = 500000;
  const rng = makeRng(7), log = [];
  // města a silnice mezi nimi
  ['Alfov', 'Betov'].forEach((name, i) => { const t = buildTown(i + 1, name, 1, i ? 48 : 16, 14, rng); if (t) state.towns.push(t); });
  log.push(commitLine('road', { x: 16, y: 14 }, { x: 48, y: 14 }));
  const put = (mode, x, y) => { startGhost(mode, { x, y }); return confirmGhost(); };
  // zastávky na rovném úseku silnice u každého města (ne na křižovatce)
  const stopNear = cx => { for (let d = 1; d < 12; d++) for (const x of [cx + d, cx - d]) if (!state.road[13][x] && !state.road[15][x] && state.road[14][x]) { const m = put('paxStop', x, 14); if (/postav/i.test(m)) return m; } return 'bez zastávky'; };
  log.push(stopNear(16), stopNear(48), put('depot', 32, 15));
  // podniky a koleje
  const cs = SIZE[B.COAL], ps = SIZE[B.POWER], ry = 40;
  setBuilding(8, ry - cs, B.COAL); state.inds.coal.push({ x: 8, y: ry - cs, lv: 1, coal: 0, reserve: COAL_RESERVE, mined: 0 });
  setBuilding(50, ry - ps, B.POWER); state.inds.power.push({ x: 50, y: ry - ps, lv: 1, coal: 0, n: 0, mwh: 0 });
  log.push(commitLine('rail', { x: 4, y: ry }, { x: 58, y: ry }));
  log.push(commitLine('railStation', { x: 8, y: ry }, { x: 12, y: ry }), commitLine('railStation', { x: 50, y: ry }, { x: 54, y: ry }));
  log.push(put('railDepot', 30, ry + 1));
  state.money = 500000;
  return log;   // výsledky staveb, jen pro ladění
}
