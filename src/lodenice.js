// Loděnice: samostatné depo lodí. Budova 2×2 na břehu, před ní krytý dok na poli vody. Kupují se tu, opravují a vyměňují lodě; zboží ani lidé tu nenastupují. Simulace, nezná obrazovku (tvar je v lodenice3d.js).
// V state.depots má { port, yard, face: strana k vodě, dock: pole vody, id: 'L1', name }, takže se k ní loď chová jako k přístavu. Staré přístavy lodě prodávají dál.
import { COST, N, SHIP } from './config.js';
import { czk } from './currency.js';
import { state } from './state.js';
import { lakeAt, portStation } from './ships.js';
import { isHeli, isPlane } from './trucks.js';

export const yards = () => state.depots.filter(d => d.yard);
export const yardAt = o => o && state.depots.find(d => d.yard && d.x === o.x && d.y === o.y);
export const shipHome = o => o && (portStation(o) || yardAt(o)) || null;   // kde loď bydlí: přístav, nebo loděnice
export const homeWord = o => yardAt(o) ? 'loděnice' : 'přístavu';
export function addYard(x, y, dock) {
  const n = 1 + yards().reduce((m, d) => Math.max(m, +d.id.slice(1)), 0); state.depots.push({ x, y, rail: false, port: true, yard: true, face: dock.face, dock: { x: dock.x, y: dock.y }, id: 'L' + n, name: 'Loděnice ' + n });
  return 'Postavena <b>Loděnice ' + n + '</b>. Klepni na ni a kup loď.';
}
// ---- servis ----
// Loděnice, kam loď pluje na servis nebo výměnu: domovská, jinak nejbližší na stejné vodě; null = žádná.
export function yardFor(k) {
  const own = yardAt(k.home); if (own) return own; const h = k.out ? { x: Math.round(k.x), y: Math.round(k.y) } : (portStation(k.home) || {}).dock; if (!h) return null;
  const l = lakeAt(h.x, h.y); let best = null, bd = N * 4; for (const d of yards()) { const e = Math.abs(d.dock.x - h.x) + Math.abs(d.dock.y - h.y); if (e < bd && l && lakeAt(d.dock.x, d.dock.y) === l) { bd = e; best = d; } } return best;
}
export const canYard = k => !isPlane(k) && !isHeli(k) && (!k.ship || !!yardFor(k));   // umí vozidlo do servisu?
export const NO_YARD = 'Na téhle vodě není <b>loděnice</b>.';
// Trup obrůstá: loď se neporouchá, jen časem zpomalí (nejvýš o SHIP.foul). Loděnice ji očistí.
export function foulShip(k, wear) { k.cond = Math.max(SHIP.worn, (k.cond ?? 100) - wear * SHIP.wear); }
export const hullPace = k => 1 - SHIP.foul * (100 - (k.cond ?? 100)) / (100 - SHIP.worn);
export const yardHelp = () => 'Klepni <b>na břeh nebo do vody u břehu</b> (2×2 pole, ' + COST.yard + ' ' + czk() + '). Depo lodí: nákup, servis a výměna. Zboží a lidi obslouží <b>přístav</b>.';
export function yardInfo(o) {
  const d = yardAt(o), mine = state.trucks.filter(k => k.ship && k.home && k.home.x === o.x && k.home.y === o.y), ports = d ? state.stations.filter(s => s.port && lakeAt(s.dock.x, s.dock.y) === lakeAt(d.dock.x, d.dock.y)) : [];
  return { title: d ? d.name : 'Loděnice', lines: ['<b>Lodí:</b> ' + mine.length + ' (kotví ' + mine.filter(k => !k.out).length + ')', ports.length ? '<b>Přístavy na této vodě:</b> ' + ports.map(s => s.name).join(', ') : '⚠️ Na této vodě není přístav.'] };
}
