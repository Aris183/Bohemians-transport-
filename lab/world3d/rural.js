// Drobnosti venkova v bloku krajiny: ohrady pastvin s napajedlem, boží muka a křížky na rozcestích, posedy, seníky a včelíny. Jen zblízka (oddíl FINE), žádné volání kreslení navíc.
import { state } from '../../src/state.js';
import { landAt, edges, shrineAt, shrineCorner, hutAt } from '../../src/countryside.js';
import { arcEdge } from '../../src/curves.js';
import { bendAt, bendOver } from '../../src/roadbend.js';
import { FINE, BASE } from './buf.js';
import { LAY } from './tex.js';
import { M, hash, groundY } from './land.js';
import { landSign } from '../../src/land.js';
import { firmColor } from '../../src/hq.js';

const WOOD = '#8a6d4c', POST = '#6f5438';
// Ohrada: kůly po 4 m a dvě příčky, z obou stran jedna tenká deska.
function fence(b, x, y, e) {
  const m = 0.05, u0 = e[0] ? m : 0, u1 = e[1] ? 1 - m : 1, v0 = e[2] ? m : 0, v1 = e[3] ? 1 - m : 1, side = (a, c, n) => {
    const P = t => { const fx = x + a[0] + (c[0] - a[0]) * t, fy = y + a[1] + (c[1] - a[1]) * t; return [fx * M, groundY(fx, fy), fy * M]; };
    const k = Math.abs(P(0)[1] + P(1)[1] - 2 * P(0.5)[1]) > 0.05 ? 2 : 1; for (let i = 0; i < k; i++) { const p = P(i / k), q = P((i + 1) / k); for (const h of [0.5, 1.0]) for (const s of [1, -1]) b.poly([[p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], [q[0], q[1] + h + 0.14, q[2]], [p[0], p[1] + h + 0.14, p[2]]], [n[0] * s, 0.25, n[1] * s], WOOD); }
    for (let i = 0; i < 3; i++) { const p = P(i / 3); b.box(p[0] - 0.08, p[0] + 0.08, p[1] - 0.1, p[1] + 1.3, p[2] - 0.08, p[2] + 0.08, POST, { noTop: true }); }
  };
  if (e[2]) side([u0, v0], [u1, v0], [0, 1]); if (e[3]) side([u0, v1], [u1, v1], [0, 1]); if (e[0]) side([u0, v0], [u0, v1], [1, 0]); if (e[1]) side([u1, v0], [u1, v1], [1, 0]);
}
function shrine(b, x, y, kind) {
  const [i, j] = shrineCorner(x, y), fx = x + 0.5 + i * 0.43, fy = y + 0.5 + j * 0.43, X = fx * M, Z = fy * M, g = groundY(fx, fy) - 0.1;
  if (kind === 1) {   // boží muka: bílý sloupek s výklenkem a stříškou
    b.box(X - 0.42, X + 0.42, g, g + 0.45, Z - 0.42, Z + 0.42, '#b9b1a0', { lay: LAY.stone }); b.box(X - 0.27, X + 0.27, g + 0.45, g + 1.7, Z - 0.27, Z + 0.27, '#f0ece0', { lay: LAY.plaster }); b.box(X - 0.4, X + 0.4, g + 1.7, g + 2.5, Z - 0.4, Z + 0.4, '#f4f0e6', { lay: LAY.plaster });
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const t = 0.41, w = 0.22, q = h => [[X + nx * t - nz * w, g + h, Z + nz * t + nx * w], [X + nx * t + nz * w, g + h, Z + nz * t - nx * w]], [a, c] = q(1.85), [d, e] = q(2.35); b.poly([a, c, e, d], [nx, 0, nz], '#6b86a8'); b.poly([[X + nx * 0.5 - nz * 0.5, g + 2.5, Z + nz * 0.5 + nx * 0.5], [X + nx * 0.5 + nz * 0.5, g + 2.5, Z + nz * 0.5 - nx * 0.5], [X, g + 3.2, Z]], [nx, 0.7, nz], '#a34a32', LAY.roof); }
    b.box(X - 0.03, X + 0.03, g + 3.1, g + 3.6, Z - 0.03, Z + 0.03, '#c9a53a'); b.box(X - 0.14, X + 0.14, g + 3.35, g + 3.41, Z - 0.03, Z + 0.03, '#c9a53a');
  } else {
    b.box(X - 0.35, X + 0.35, g, g + 0.8, Z - 0.35, Z + 0.35, '#a9a294', { lay: LAY.stone }); const w = hash(x, y) < 0.5 ? '#5d4630' : '#4a4d50', d = (x + y) % 2; b.box(X - 0.08, X + 0.08, g + 0.8, g + 3.1, Z - 0.08, Z + 0.08, w); if (d) b.box(X - 0.55, X + 0.55, g + 2.3, g + 2.46, Z - 0.07, Z + 0.07, w, { bottom: true }); else b.box(X - 0.07, X + 0.07, g + 2.3, g + 2.46, Z - 0.55, Z + 0.55, w, { bottom: true }); b.box(X - 0.1, X + 0.1, g + 1.75, g + 2.35, Z - 0.1, Z + 0.1, '#d8c9a4');
  }
}
// Koupený pozemek: kolík s cedulkou ve firemní barvě uprostřed pole.
function plate(b, x, y) {
  const X = (x + 0.5) * M, Z = (y + 0.5) * M, g = groundY(x + 0.5, y + 0.5); b.box(X - 0.12, X + 0.12, g - 0.2, g + 2.6, Z - 0.12, Z + 0.12, POST, { noTop: true });
  b.box(X - 1.25, X + 1.25, g + 1.35, g + 2.75, Z - 0.2, Z - 0.1, '#f4f1e6'); b.box(X - 1.25, X + 1.25, g + 1.35, g + 2.75, Z + 0.1, Z + 0.2, '#f4f1e6'); for (const s of [-1, 1]) b.box(X - 1.08, X + 1.08, g + 1.5, g + 2.6, Z + (s < 0 ? -0.26 : 0.2), Z + (s < 0 ? -0.2 : 0.26), firmColor());
}
function hut(b, x, y, kind) {
  const fx = x + 0.3 + hash(x, y) * 0.4, fy = y + 0.3 + hash(y, x) * 0.4, X = fx * M, Z = fy * M, g = groundY(fx, fy);
  if (kind === 1) { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) b.beam(X + i * 1.0, g - 0.2, Z + j * 1.0, X + i * 0.7, g + 4, Z + j * 0.7, 0.14, POST); b.box(X - 0.8, X + 0.8, g + 3.9, g + 5.6, Z - 0.8, Z + 0.8, '#7d6243', { lay: LAY.wood, bottom: true }); b.poly([[X - 0.62, g + 4.8, Z + 0.82], [X + 0.62, g + 4.8, Z + 0.82], [X + 0.62, g + 5.3, Z + 0.82], [X - 0.62, g + 5.3, Z + 0.82]], [0, 0, 1], '#1f1c18'); b.box(X - 1.05, X + 1.05, g + 5.6, g + 5.75, Z - 1.05, Z + 1.05, '#4e5a4a', { bottom: true }); b.beam(X + 0.9, g, Z + 2, X + 0.3, g + 4, Z + 0.85, 0.3, WOOD, true); }   // posed
  else if (kind === 2) { b.box(X - 2.6, X + 2.6, g - 0.4, g + 2.6, Z - 1.8, Z + 1.8, '#8f7250', { lay: LAY.wood, noTop: true }); for (const s of [1, -1]) { b.poly([[X - 3, g + 2.4, Z + s * 2.1], [X + 3, g + 2.4, Z + s * 2.1], [X + 3, g + 4.4, Z], [X - 3, g + 4.4, Z]], [0, 1, s], '#7c4a38', LAY.roof); b.poly([[X + s * 2.6, g + 2.6, Z - 1.8], [X + s * 2.6, g + 2.6, Z + 1.8], [X + s * 2.6, g + 4.25, Z]], [s, 0, 0], '#8f7250', LAY.wood); } b.poly([[X - 0.9, g, Z + 1.83], [X + 0.9, g, Z + 1.83], [X + 0.9, g + 2.1, Z + 1.83], [X - 0.9, g + 2.1, Z + 1.83]], [0, 0, 1], '#4b3a28'); }   // seník
  else for (let i = 0; i < 5; i++) { const c = ['#d9a441', '#5b8bb0', '#c4574a', '#7fa65a', '#e6dfc8'][i], x0 = X - 2.6 + i * 1.1; b.box(x0, x0 + 0.62, g - 0.1, g + 0.25, Z - 0.3, Z + 0.3, POST); b.box(x0, x0 + 0.62, g + 0.25, g + 1.0, Z - 0.35, Z + 0.35, c); b.box(x0 - 0.06, x0 + 0.68, g + 1.0, g + 1.08, Z - 0.42, Z + 0.42, '#8d9196'); }   // včelín
}
export function rural(b, x0, y0, x1, y1) {
  b.sec = FINE; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    if (state.land && landSign(x, y)) plate(b, x, y);
    if (state.road[y][x]) { const k = shrineAt(x, y); if (k && !bendAt(x, y)) shrine(b, x, y, k); continue; } if (state.bld[y][x] || arcEdge(x, y) || bendOver(x, y)) continue; const k = hutAt(x, y); if (k) { hut(b, x, y, k); continue; }
    const f = landAt(x, y); if (!f || !f.past) continue; const e = edges(x, y); if (e[0] || e[1] || e[2] || e[3]) fence(b, x, y, e);
    if (e[0] && e[2]) { const X = (x + 0.42) * M, Z = (y + 0.24) * M, g = groundY(x + 0.42, y + 0.24); b.box(X - 1.2, X + 1.2, g, g + 0.55, Z - 0.35, Z + 0.35, '#8f8a7c', { lay: LAY.stone, top: '#5d7f8c' }); }   // napajedlo
  }
  b.sec = BASE;
}
