// Podezdívka domu ve svahu: stěny po celém poli kreslí ground.js (stejně jako základy staveb), tady jsou schody od podlahy k silnici, aby byl vchod přístupný.
import { state } from '../../src/state.js';
import { BASE, FINE } from './buf.js';
import { LAY } from './tex.js';
import { M, inM, isWater, groundY } from './land.js';

const HALF = M / 2, W = 1.45, LAND = 0.8, RISE = 0.32, RUN = 0.4;   // šířka schodů (vejdou se na krajnici), půlka podesty, stupeň
// Bod před stěnou domu na straně d: a = metry od hrany pole ven, l = podél stěny od středu. Vrací výšku terénu.
const outside = (x, y, d, a, l) => groundY(x + 0.5 + (d[0] * (HALF + a) - d[1] * l) / M, y + 0.5 + (d[1] * (HALF + a) + d[0] * l) / M);
export function frontDrop(x, y, d, g) { return g - outside(x, y, d, 0.1, 0); }
// d = směr ke dveřím, door = místo dveří podél stěny, g = podlaha v metrech.
export function steps(b, x, y, d, door, g) {
  const nx = x + d[0], ny = y + d[1]; if (!inM(nx, ny) || state.bld[ny][nx] || isWater(nx, ny) || state.bridge[ny][nx] || state.tunnel[ny][nx]) return;
  const low = l => Math.min(outside(x, y, d, 0.1, l), outside(x, y, d, W, l)), at = (a, h, l) => [(x + 0.5) * M + d[0] * (HALF + a) - d[1] * l, h, (y + 0.5) * M + d[1] * (HALF + a) + d[0] * l]; if (g - low(door) < 0.25) return;
  // Schody klesají podél stěny tím směrem, kterým se dřív dojde na terén; když je místa málo, jsou strmější.
  let best = null; for (const s of [-1, 1]) { const from = door + s * LAND, room = Math.max(1, 5.9 - s * from); let run = RUN, n = 0; for (; run > 0.12; run -= 0.04) { for (n = 1; n * run <= room; n++) if (g - n * RISE <= low(from + s * n * run) + 0.05) break; if (n * run <= room) break; } if (!best || n * RUN / run < best.k) best = { s, from, n, run, k: n * RUN / run }; }
  const { s, from, n, run } = best, foot = Math.min(low(from + s * n * run), g - n * RISE) - 0.3, end = from + s * n * run, C = '#c6bda6', D = '#a89e88', side = [d[0], 0, d[1]], along = [-d[1] * s, 0, d[0] * s], back = door - s * LAND, keep = b.sec; b.sec = BASE;
  b.poly([at(0, g + 0.03, back), at(W, g + 0.03, back), at(W, g + 0.03, from), at(0, g + 0.03, from)], [0, 1, 0], C, LAY.concrete);   // podesta
  b.poly([at(W, foot, back), at(W, foot, end), at(W, g - n * RISE, end), at(W, g - 0.02, from), at(W, g + 0.03, back)], side, D, LAY.stone); b.poly([at(0, foot, back), at(W, foot, back), at(W, g + 0.03, back), at(0, g + 0.03, back)], along.map(v => -v), D, LAY.stone);
  b.poly([at(0, g - 0.02, from), at(W, g - 0.02, from), at(W, g - n * RISE, end), at(0, g - n * RISE, end)], [along[0] * RISE, run, along[2] * RISE], '#b5ab95', LAY.concrete);   // z dálky šikmá plocha
  b.sec = FINE; for (let i = 0; i < n; i++) { const l0 = from + s * i * run, l1 = l0 + s * run, h = g - i * RISE, q = h - RISE; b.poly([at(0, h, l1), at(W, h, l1), at(W, q, l1), at(0, q, l1)], along, '#8f8672', LAY.concrete); b.poly([at(0, h, l0), at(W, h, l0), at(W, h, l1), at(0, h, l1)], [0, 1, 0], C, LAY.concrete); b.poly([at(W, h, l0), at(W, h, l1), at(W, q, l1)], side, D, LAY.stone); }
  const R = '#4c5350', top = h => h + 1; b.beam(...at(W - 0.08, top(g), back), ...at(W - 0.08, top(g), from), 0.07, R); b.beam(...at(W - 0.08, top(g), from), ...at(W - 0.08, top(g - n * RISE), end), 0.07, R); for (const [l, h] of [[back, g], [from, g], [end, g - n * RISE]]) b.beam(...at(W - 0.08, h, l), ...at(W - 0.08, top(h), l), 0.07, R); b.sec = keep;   // zábradlí
}
