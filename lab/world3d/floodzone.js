// Údolí ohlášené přehrady ve 3D: modrá plocha, oranžovobílý obrys a popisek s datem (jeden z popisků měst, ui.js). Jen čte state.dams.
import { state } from '../../src/state.js';
import { N, T } from '../../src/config.js';
import { tilesOf, dayText, wallAt } from '../../src/zones.js';
import { Tiles } from './tiles.js';
import { names } from './ui.js';

const W = 0.13; let area = null, rim = null, sig = '', next = 0;
const shown = () => (state.dams || []).filter(d => d.st === 1 || d.st === 2), dry = k => state.map[Math.floor(k / N)][k % N] !== T.WATER;
export function initFlood(scene) { area = new Tiles(scene, 0.34, 0.1, 2); rim = new Tiles(scene, 0.95, 0.5, 2); }
// Popisky nad údolím, stejný tvar jako město ({ name, x, y, pop }).
export const damTags = () => shown().map(d => { const l = tilesOf(d), m = l[l.length >> 1]; return { dam: true, name: d.name + ' · ' + (d.st === 1 ? 'zaplavení ' + dayText(d.due) : 'napouští se'), x: m % N, y: Math.floor(m / N), pop: 1e7 }; });
function rebuild() {
  const fill = [], edge = []; for (const d of shown()) {
    if (d.deep && d.st === 2) continue;   // tady už je vidět sama voda (valley3d.js)
    const own = new Set(tilesOf(d)), l = [...own].filter(k => !wallAt(k % N, Math.floor(k / N))); const in4 = k => own.has(k) || wallAt(k % N, Math.floor(k / N)); for (const k of l) {
      const x = k % N, y = Math.floor(k / N); if (dry(k)) fill.push({ x, y, c: '#3f8fe0' });
      const strip = (out, q) => { if (!out) for (let i = 0; i < 2; i++) edge.push({ x, y, c: i ? '#ffffff' : '#ff7a1a', q: q(i / 2, (i + 1) / 2) }); };   // každá hrana má půl oranžovou a půl bílou
      strip(x > 0 && in4(k - 1), (a, b) => [[0, a], [W, a], [W, b], [0, b]]); strip(x < N - 1 && in4(k + 1), (a, b) => [[1 - W, a], [1, a], [1, b], [1 - W, b]]);
      strip(in4(k - N), (a, b) => [[a, 0], [b, 0], [b, W], [a, W]]); strip(in4(k + N), (a, b) => [[a, 1 - W], [b, 1 - W], [b, 1], [a, 1]]);
    }
  }
  area.show(fill, 0); rim.show(edge, 0);
}
export function floodFrame(t) {
  if (t < next) return; next = t + 400; const l = shown(), s = l.map(d => d.name + d.st + (d.st === 2 ? state.day : '') + dayText(d.due)).join(); if (s === sig) return; sig = s; rebuild(); names(true);
}
