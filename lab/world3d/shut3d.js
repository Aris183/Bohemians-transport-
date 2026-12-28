// Závory na zavřeném mostě (kapitola 2 příběhu, src/zavrel.js): na obou koncích dvě kozy s červenobílými prkny.
import { shutCells } from '../../src/valka.js';
import { bridgeAxis, bridgeRun } from '../../src/world.js';
import { M } from './land.js';
import { N } from '../../src/config.js';

export const shutSign = (x, y) => { const s = shutCells(); return s && s.has(y * N + x) ? 77 : 0; };
export function barrier(b, x, y, deck) {
  if (!shutSign(x, y)) return; const dx = bridgeAxis(x, y) === 'x' ? 1 : 0, dy = 1 - dx, r = bridgeRun(x, y, dx, dy); for (const t of [r.i === 0 && 0.2, r.i === r.len - 1 && 0.8]) {
    if (t === false) continue; const h = deck(x, y, t), p = (s, up) => dx ? [(x + t) * M, h + up, (y + 0.5 + s) * M] : [(x + 0.5 + s) * M, h + up, (y + t) * M];
    for (const s of [-0.3, 0, 0.3]) b.beam(...p(s, 0), ...p(s, 1.5), 0.14, '#6e4f30'); for (const u of [0.75, 1.3]) for (let i = 0; i < 6; i++) b.beam(...p(-0.36 + i * 0.12, u), ...p(-0.24 + i * 0.12, u), 0.26, i % 2 ? '#f0ece2' : '#b8322a');
  }
}
