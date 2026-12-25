// Pískovna na 2D mapě: jednoduchá podoba (hlavní je 3D, lab/world3d/sandpit3d.js). Písčitá plocha, voda podle kroku jámy, kancelář, třídička a hromada; dokoupené pozemky dostanou písek a vodu.
import { boatCell, stepOf } from './sandpit.js';

const SIZE = [0, 0.3, 0.46, 0.64, 0.8, 0.92, 1];
export function sandpitArt({ proj, block, gable, heap, area, fence, beam, gate, wins, floor, step, mode, g }) {
  const oval = (x, y, a, b, c) => floor(x, y, 0, () => { const q = g(); q.beginPath(); q.ellipse(0, 0, a, b, 0, 0, 6.3); q.fillStyle = c; q.fill(); }), lake = (x, y, a, b, n) => { if (!n) return oval(x, y, a * 0.34, b * 0.34, '#c9ae78'); const k = SIZE[n]; oval(x, y, a * k + 1, b * k + 1, '#c4ab78'); oval(x, y, a * k, b * k, '#4f9399'); oval(x, y, a * k * 0.7, b * k * 0.68, '#3f7f88'); };
  return {
    up: 20, right: 10, key: m => (m && m.cells ? stepOf(m.cells[0]) : 0) + 10 * Math.min(2, (m && m.lv) || 1),
    ground(k) { area(0.8, 0.8, 34.4, 34.4, '#dcc997', 1); lake(18, 23.5, 16, 10.6, k % 10); },
    body(k) {
      block(2.4, 2, 6.4, 4.4, 0, 3, 'plaster', null, { l: L => { gate(0.8, 0, 1.4, 2.1, '#5b4630'); wins(1, L, 1, 1.1, 1.2, { from: 3 }); } }); gable(2.4, 2, 6.4, 4.4, 3, 2, 'x', 'tiles', 'plaster', { ov: 0.4, e: 0.3 });
      for (let i = 0; i < Math.floor(k / 10); i++) { const x = 13 + i * 5.6; if (mode() === 'draw') [[0.3, 0.3], [3.5, 0.3], [0.3, 3.5], [3.5, 3.5]].forEach(([a, b]) => beam([x + a, 2.4 + b, 0], [x + a, 2.4 + b, 4], '#5c6468', 0.3)); block(x, 2.4, 3.8, 3.8, 4, 3, 'sheet', 'tar'); }
    },
    stock: m => { const n = step(m.sand || 0, 300, 6), r = 1.7 + n * 0.35; return n ? [['p' + n, [28.5 - r, 6 - r, 2 * r, 2 * r, r * 0.75], () => heap(28.5, 6, r * 1.1, r, r * 0.65, ['#b89c62', '#d8bf86', '#ead9a8'], 0.3, 3)]] : []; },
    anim(ctx, m, now) {
      if (!m.cells) return; m.cells.slice(1).forEach(c => { const x = (c.x - m.x) * 12, y = (c.y - m.y) * 12; area(x + 0.8, y + 0.8, 34.4, 34.4, '#dcc997', 1); lake(x + 18, y + 18, 16, 16, stepOf(c)); });
      const i = boatCell(m); if (i < 0) return; const c = m.cells[i], x = (c.x - m.x) * 12 + 18 + Math.sin(now * 0.08) * 3, y = (c.y - m.y) * 12 + (i ? 18 : 23.5) + Math.sin(now * 0.05) * 1.5; block(x - 4, y - 1.8, 8, 3.6, 0, 0.7, '#a8472f', '#8d8a80'); block(x - 3, y - 1.1, 3.4, 2.2, 0.7, 2.2, '#e8e4d8', '#4f86a6'); beam([x + 1, y, 1.4], [x + 5.6, y, 0], '#d9a22c', 0.4);
    },
  };
}
