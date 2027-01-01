// Příběh, kapitola 2: poškozený most na podzim 1944. Vybere se nejvytíženější most hráče, dva týdny předem se to ohlásí a pak se na čas zavře. Nic se nebourá: most se sám otevře, nebo ho hráč hned opraví za peníze, nebo postaví objížďku.
// Stav: state.firm.story.shut = { cells: [y * N + x], x, y, rail, name, a: den zavření, b: den otevření, on: zavřeno, ok: vyřešeno }. Cestu přes zavřený most nenajde pathfinding.js (shutCells), závoru kreslí lab/world3d/shut3d.js.
// Je to událost příběhu, ne konkrétní historický most (NAVRH-kapitola2.md).
import { isRailBridge, N, NY, priceOf } from './config.js';
import { state } from './state.js';
import { spend } from './buildings.js';
import { bfs } from './pathfinding.js';
import { bridgeAxis, isPassable, isRailPassable } from './world.js';
import { cityBridge } from './praha.js';
import { crownAt } from './zones.js';
import { myTrucks } from './owner.js';
import { isTrain, ordersOf, stationById } from './trucks.js';
import { dayAt, inWar, shutCells, shutNow } from './valka.js';

const WARN = [1944, 9, 1], CLOSE = 14, LONG = 60, rec = () => (state.firm.story || {}).shut || null;
const at = k => [k % N, Math.floor(k / N)], good = (x, y) => state.bridge[y][x] && !cityBridge(x, y) && !crownAt(x, y);
function runOf(x, y) {   // celý most, na kterém pole leží
  const dx = bridgeAxis(x, y) === 'x' ? 1 : 0, dy = 1 - dx, rail = isRailBridge(state.bridge[y][x]), same = (a, b) => a >= 0 && b >= 0 && a < N && b < NY && state.bridge[b][a] && isRailBridge(state.bridge[b][a]) === rail; while (same(x - dx, y - dy)) { x -= dx; y -= dy; }
  const l = []; for (; same(x, y); x += dx, y += dy) l.push(y * N + x); return l;
}
// Most, přes který vede nejvíc jízd: projdou se trasy vozidel mezi sousedními zastávkami.
function busiest() {
  const n = new Map(), done = new Map();
  for (const k of myTrucks()) {
    if (k.fun || k.ship || k.air || k.heli) continue; const s = ordersOf(k).map(o => stationById(o.id)).filter(Boolean); if (s.length < 2) continue; const rail = isTrain(k), seen = new Set();
    for (let i = 0; i < s.length; i++) { const a = s[i], b = s[(i + 1) % s.length], key = (rail ? 'r' : 's') + a.id + '-' + b.id; if (a === b) continue; if (!done.has(key)) { const p = bfs(a.x, a.y, (x, y) => x === b.x && y === b.y, rail) || [], l = new Set(); for (const q of p) if (good(q.x, q.y)) l.add(runOf(q.x, q.y)[0]); done.set(key, l); } done.get(key).forEach(c => seen.add(c)); }
    seen.forEach(c => n.set(c, (n.get(c) || 0) + 1));
  }
  let best = null; for (const [c, m] of n) if (!best || m > best[1]) best = [c, m]; return best && runOf(...at(best[0]));
}
const nameAt = (x, y) => { let t = null, d = 1e9; for (const q of state.towns) { const e = Math.hypot(q.x - x, q.y - y); if (e < d) { d = e; t = q; } } return t ? t.name : ''; };
const onIt = s => state.trucks.some(k => k.out && !k.air && !k.heli && !k.ship && [k, ...(k.path || []).slice(0, 1)].some(q => s.cells.includes(Math.round(q.y) * N + Math.round(q.x))) || k.out && isTrain(k) && (k.trail || []).some(q => s.cells.includes(Math.round(q.y) * N + Math.round(q.x))));
const again = () => { state.trucks.forEach(k => { if (k.out && !k.air && !k.heli && !k.ship) k.path = []; }); state.redraw = true; state.hudDirty = true; };   // každý si najde cestu znovu, jako po zbourání silnice
export const shutCost = () => priceOf(2000);
// Dá se zavřený most objet? Hledá se cesta z pole před ním na pole za ním.
export function detour() {
  const s = rec(); if (!s) return false; const [x0, y0] = at(s.cells[0]), dx = bridgeAxis(x0, y0) === 'x' ? 1 : 0, dy = 1 - dx, [x1, y1] = at(s.cells[s.cells.length - 1]), a = [x0 - dx, y0 - dy], b = [x1 + dx, y1 + dy], pass = s.rail ? isRailPassable : isPassable;
  return !!pass(...a) && !!pass(...b) && !!bfs(a[0], a[1], (x, y) => x === b[0] && y === b[1], s.rail);
}
function open(s) { s.on = false; again(); }
export function repairShut() {
  const s = shutNow(); if (!s) return 'Most už je otevřený.'; const c = shutCost(); if (state.money < c) return 'Oprava stojí ' + c + ', nemáš dost peněz.'; const [x, y] = at(s.cells[0]);
  spend(c, x, y, false, 'build'); s.ok = true; open(s); return 'Most u města <b>' + s.name + '</b> je opravený a otevřený.';
}
// Jednou za den. Vrací zprávy na obrazovku { head, text }.
export function shutDaily() {
  const out = []; if (!inWar()) return out; let s = rec();
  if (!s) {
    if (state.day < dayAt(...WARN) || state.day >= dayAt(1945, 1, 1)) return out; const cells = busiest(); if (!cells) return out; const [x, y] = at(cells[cells.length >> 1]);
    state.firm.story.shut = s = { cells, x, y, rail: isRailBridge(state.bridge[y][x]), name: nameAt(x, y), a: state.day + CLOSE, b: state.day + CLOSE + LONG };
    out.push({ head: 'Most se bude zavírat', text: 'Za dva týdny se na dva měsíce zavře ' + (s.rail ? 'železniční' : 'silniční') + ' most u města ' + s.name + '. Připrav objížďku, nebo ho pak nech opravit.' }); return out;
  }
  if (s.cells.some(k => { const [x, y] = at(k); return !state.bridge[y][x]; })) { if (s.on) { s.ok = true; open(s); } s.gone = true; return out; }   // hráč ho mezitím zboural
  if (!s.on && !s.was && state.day >= s.a && !onIt(s)) { s.on = s.was = true; s.b = state.day + LONG; again(); out.push({ head: 'Most je zavřený', text: 'Most u města ' + s.name + ' je poškozený a zavřený. Postav objížďku, nebo ho v 📖 Úkolech nech opravit.' }); }
  if (s.on && !s.ok && detour()) s.ok = true;
  if (s.on && state.day >= s.b) { open(s); out.push({ head: 'Most je zase otevřený', text: 'Přes most u města ' + s.name + ' se zase jezdí.' }); }
  return out;
}
export const shutInfo = () => rec();
export { shutCells };
