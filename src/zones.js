// Údolí budoucích přehrad na skutečné mapě: která pole jednou zaplaví voda a jestli se na nich ještě smí stavět. Jen čte stav; ohlášení a napouštění je v dams.js.
// state.dams = [{ name, year, due: den, kdy se začne napouštět, run: pole jako začátek+délka (číslo pole = y·N + x), st: 0 zatím o ní nikdo neví, 1 ohlášená, 2 napouští se, 3 hotová, left: pole, která zůstala suchá, told: počet připomínek }]; mimo skutečnou mapu null.
import { N } from './config.js';
import { state } from './state.js';
import { wallTiles, damStage, BUILD } from './hraze.js';

export function tilesOf(d) { const out = []; for (const t of d.run.split(',')) { const [a, n] = t.split('+').map(Number); for (let k = a; k < a + n; k++) out.push(k); } return out; }
let of = null, map = new Map();
export function zoneAt(x, y) {
  if (!state.dams) return null; if (of !== state.dams) { of = state.dams; map = new Map(); for (const d of of) for (const k of tilesOf(d)) map.set(k, d); }
  return map.get(y * N + x) || null;
}
const left = (d, x, y) => !!d.left && d.left.includes(y * N + x);
// Hráč tu už nesmí stavět (přehrada je ohlášená); město a nové podniky se údolí vyhýbají od začátku hry.
let wallsOf = null, wallMap = new Map();
// Hráz přehrady, která na poli (x, y) stojí (state.walls, hraze.js), i s patkou a vývarem pod ní.
export function wallAt(x, y) { if (!state.walls) return null; if (wallsOf !== state.walls) { wallsOf = state.walls; wallMap = new Map(); for (const w of wallsOf) for (const t of wallTiles(w)) wallMap.set(t.y * N + t.x, w); } return wallMap.get(y * N + x) || null; }
// Hráz, po jejíž koruně tu vede silnice (layCrown v hraze.js). Jezdí se po ní jen podél, do stran je zábradlí.
export function crownAt(x, y) { const w = state.walls && wallAt(x, y); return w && state.road[y][x] && (w.ax === 'x' ? x === w.x : y === w.y) ? w : null; }
// Skála v hlubokém údolí (udoli.js): pole v údolí nebo hned vedle něj, které klesá o dvě výšky a víc. Nestaví se na ní nikdy.
export function cragAt(x, y) {
  if (!state.walls || !state.walls.some(w => w.deep)) return false; const a = state.hgt[y], b = state.hgt[y + 1]; if (!a || !b || a[x + 1] === undefined || Math.max(a[x], a[x + 1], b[x], b[x + 1]) - Math.min(a[x], a[x + 1], b[x], b[x + 1]) < 2) return false;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const d = zoneAt(x + i, y + j); if (d && d.deep || wallAt(x + i, y + j)) return true; } return false;
}
export const doomed = (x, y) => { if (wallAt(x, y) || cragAt(x, y)) return true; const d = zoneAt(x, y); return !!d && (d.st === 1 || d.st === 2 || left(d, x, y)); };
export const reserved = (x, y) => { if (wallAt(x, y) || cragAt(x, y)) return true; const d = zoneAt(x, y); return !!d && (d.st < 3 || left(d, x, y)); };
export const dayText = d => (d % 30 + 1) + '. ' + (Math.floor(d % 360 / 30) + 1) + '. ' + (state.startYear + Math.floor(d / 360));
export const zoneNote = (x, y) => { const w = wallAt(x, y); if (w) { const s = damStage(w); return !s ? 'jsou tu <b>peřeje</b>, v roce ' + w.year + ' tu bude hráz přehrady ' + w.name : (s > BUILD ? 'stojí tu' : 'staví se tu') + ' <b>hráz přehrady ' + w.name + '</b>'; } if (cragAt(x, y)) return 'je tu <b>skála</b>, stavět se na ní nedá'; const d = doomed(x, y) && zoneAt(x, y); return d ? 'tady bude <b>přehrada ' + d.name + '</b>, stavět se tu už nesmí' : ''; };
