// Rozestavěná velká stavba příběhu (src/sites.js): betonová kostra roste po patrech podle dovezeného materiálu, kolem je lešení, plot, hromady cihel a prken a dřevěný jeřáb. Souřadnice jako v shapes.js.
import { LAY } from './tex.js';

export const STEPS = 6;   // kolik podob staveniště je; 0 = jen vyměřená parcela, 6 = hrubá stavba
export function building(s, dl, dp, H, step) {
  const W = dl * 6 - 1.6, D = dp * 6 - 1.6, w = W - 2.6, d = D - 2.6, floors = Math.max(4, Math.round(H / 4)), h = H / floors, n = Math.round(floors * step / STEPS), C = '#b9b2a4', B = '#b5654a', P = '#c9a06a', nl = Math.max(2, Math.round(w / 2.6)), na = Math.max(1, Math.round(d / 2.8));
  s.box(-D, D, -W, W, 0, 0.12, '#a08a68'); s.box(-d, d, -w, w, 0.1, 0.5, C);
  for (let f = 0; f < n; f++) {
    const y = 0.5 + f * h, brick = f < n - 1; if (brick) s.walls(-d + 0.3, d - 0.3, -w + 0.3, w - 0.3, y, y + h - 0.3, B, { t: 0, f: [LAY.band, nl * 2, 1], b: [LAY.band, nl * 2, 1], s: [LAY.band, na * 2, 1] });
    else for (let i = 0; i <= nl; i++) for (const a of [-d, 0, d]) { const l = -w + 2 * w * i / nl; s.box(a - 0.25, a + 0.25, l - 0.25, l + 0.25, y, y + h - 0.3, C); }
    s.box(-d - 0.25, d + 0.25, -w - 0.25, w + 0.25, y + h - 0.3, y + h, C);
  }
  const top = 0.5 + n * h; if (n && n < floors) for (let i = 0; i <= nl; i++) for (const a of [-d, d]) { const l = -w + 2 * w * i / nl; s.box(a - 0.12, a + 0.12, l - 0.12, l + 0.12, top, top + 1.4, '#7a4a38'); }
  if (n) s.fine(() => { for (const a of [-d - 1, d + 1]) { for (let i = 0; i <= nl; i++) { const l = -w + 2 * w * i / nl; s.b.beam(a, 0, l, a, top + 1.6, l, 0.14, P); } for (let y = h; y < top + 1; y += h) { s.b.beam(a, y, -w, a, y, w, 0.12, P); s.box(a - 0.45, a + 0.45, -w, w, y - 0.12, y, '#b98d58'); } } });
  // jeřáb s ramenem a kladkou, vždy vyšší než stavba
  const y = top + 9, a0 = d - 0.6, l0 = -w - 1.2; s.b.beam(a0, 0, l0, a0, y, l0, 0.55, '#8a6236'); s.b.beam(a0, y - 1, l0, a0 - 3, y + 3.4, l0 + 8, 0.4, '#8a6236'); s.b.beam(a0, y - 5, l0, a0 - 1.8, y + 1.6, l0 + 4.8, 0.3, '#8a6236'); s.fine(() => { s.b.beam(a0 - 3, y + 3.3, l0 + 8, a0 - 3, top + 3, l0 + 8, 0.08, '#33302c'); s.box(a0 - 3.7, a0 - 2.3, l0 + 7.3, l0 + 8.7, top + 2, top + 3, B); });
  // materiál u silnice, bouda a plot
  s.box(D - 1.9, D - 0.7, 1, 3.4, 0.1, 1.2, B); s.box(D - 1.9, D - 0.7, 4, 5.6, 0.1, 0.8, B); s.box(D - 1.8, D - 0.8, -4.6, -0.4, 0.1, 0.9, P); s.box(-D + 0.2, -D + 1.3, W - 4.4, W - 1.2, 0.1, 2.4, '#7d6748', { top: '#5a5148' });
  s.fine(() => { const q = '#a5814f'; for (const l of [-W, W]) s.box(-D, D, l - 0.06, l + 0.06, 0.1, 1.5, q); s.box(-D - 0.06, -D + 0.06, -W, W, 0.1, 1.5, q); for (const [p, r] of [[-W, -1.8], [1.8, W]]) s.box(D - 0.06, D + 0.06, p, r, 0.1, 1.5, q); });
}
