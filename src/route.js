// Trasa vozidla po mapě pro zvýraznění na obrazovce (3D svět): úseky mezi zastávkami v pořadí příkazů. Jen čte stav, vozidla si cestu hledají sama v trucks.js.
import { state } from './state.js';
import { bfs } from './pathfinding.js';
import { stW, stH } from './world.js';
import { waterPath } from './ships.js';
import { ordersOf, stationById, isTrain, isElectric } from './trucks.js';

// Vrací [{ a, b, tiles, ok }]: tiles = pole cesty od a k b; ok = false, když cesta nevede. Letadla a vrtulníky mají místo cesty přímou čáru (tiles = null), u lodí je water = true a pole jsou na hladině.
export function tripLegs(k) {
  const s = ordersOf(k).map(o => stationById(o.id)).filter(Boolean), out = [], seen = new Set(), free = !!(k.air || k.heli);
  s.forEach((a, i) => {
    const b = s[(i + 1) % s.length], key = Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id); if (a === b || seen.has(key)) return; seen.add(key);   // tam i zpět stejná čára stačí jednou
    if (free) { out.push({ a, b, tiles: null, ok: true }); return; }
    if (k.ship) { const w = waterPath(a.dock.x, a.dock.y, b.dock.x, b.dock.y); out.push({ a, b, water: true, tiles: w && [{ x: a.dock.x, y: a.dock.y }, ...w], ok: !!w }); return; }
    const p = bfs(a.x, a.y, (x, y) => { const o = state.org[y][x]; return !!o && o.x === b.x && o.y === b.y; }, isTrain(k), null, isElectric(k));
    out.push({ a, b, tiles: p && [{ x: a.x, y: a.y }, ...p], ok: !!p });
  });
  return out;
}
export const middleOf = st => ({ x: st.x + stW(st) / 2, y: st.y + stH(st) / 2 });   // střed zastávky v polích
