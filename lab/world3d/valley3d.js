// Hluboké údolí budoucí přehrady ve 3D (pravidla v src/udoli.js): skály na prudkých polích, peřeje na horním konci a stoupající hladina. Jen čte stav.
import { Mesh, BufferGeometry, BufferAttribute } from '../vendor/three.min.js';
import { N, T, DAY_TICKS } from '../../src/config.js';
import { state } from '../../src/state.js';
import { cragAt, wallAt } from '../../src/zones.js';
import { valleyTiles, levelNow } from '../../src/udoli.js';
import { M, LEV, WATER_Y, inM, groundY, noise, hash } from './land.js';
import { LAY } from './tex.js';

// Skála: pole rozdělené na K × K dílků, výška rozbitá do nerovných stupňů; na hraně s mírným svahem přesně sedí na okolní terén.
const K = 5, rock = (x, y) => inM(x, y) && state.map[y][x] !== T.WATER && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !wallAt(x, y) && cragAt(x, y);
export function crag(b, x, y) {
  if (!rock(x, y)) return false; const g = (u, v) => groundY(Math.min(x + u, x + 1 - 1e-4), Math.min(y + v, y + 1 - 1e-4)), L = rock(x - 1, y), R = rock(x + 1, y), U = rock(x, y - 1), D = rock(x, y + 1), P = [];
  for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) {
    const u = i / K, v = j / K, h = g(u, v); let w = 1; if (!L) w = Math.min(w, i); if (!R) w = Math.min(w, K - i); if (!U) w = Math.min(w, j); if (!D) w = Math.min(w, K - j); if ((!i || i === K) && (!j || j === K)) w = 0;
    const X = x * K + i, Y = y * K + j, n = noise(X / 6, Y / 6) * 2.4, q = Math.round((h + n) / 1.9) * 1.9 - n; P.push([(x + u) * M + w * (hash(X + 7, Y) - 0.5) * 1.5, h + (q - h) * w * 0.85 + w * (hash(X, Y + 3) - 0.5) * 0.9, (y + v) * M + w * (hash(X, Y + 11) - 0.5) * 1.5]);
  }
  for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) {
    const a = P[j * (K + 1) + i], d = P[j * (K + 1) + i + 1], e = P[(j + 1) * (K + 1) + i + 1], f = P[(j + 1) * (K + 1) + i];
    for (const t of hash(x * K + i, y * K + j) < 0.5 ? [[a, e, d], [a, f, e]] : [[a, f, d], [d, f, e]]) {
      const [p, q, r] = t, ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = (Math.hypot(nx, ny, nz) || 1) * (ny < 0 ? -1 : 1); nx /= l; ny /= l; nz /= l;
      const tone = 0.8 + hash(x * K + i * 3, y * K + j * 5) * 0.28, c = [156 * tone, 148 * tone, 134 * tone], green = ny > 0.86; if (green) { c[0] += (100 * tone - c[0]) * 0.75; c[1] += (134 * tone - c[1]) * 0.75; c[2] += (66 * tone - c[2]) * 0.75; }
      const i0 = b.n; for (const o of t) b.v(o[0], o[1], o[2], nx, ny, nz, c[0], c[1], c[2], o[0] / M, (o[2] + o[1]) / M, green ? LAY.grass : LAY.gravel); b.tri(i0, i0 + 1, i0 + 2);
    }
  }
  return true;
}

// Peřeje na horním konci údolí: voda stéká po svahu, světlé stupně a kameny.
let keys = new Set(), of = null; const fallAt = (x, y) => { if (of !== state.walls) { of = state.walls; keys = new Set((of || []).flatMap(w => w.falls || [])); } return keys.size > 0 && keys.has(y * N + x); };
export function cascade(b, x, y) {
  if (!fallAt(x, y) || state.map[y][x] === T.WATER) return; const n = 4, g = (u, v) => groundY(x + Math.min(u, 1 - 1e-4), y + Math.min(v, 1 - 1e-4)) + 0.12;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([a, e]) => [(x + a / n) * M, g(a / n, e / n) + (hash(x * n + a, y * n + e) - 0.3) * 0.25, (y + e / n) * M]), s = hash(x * 31 + i * 7, y * 17 + j * 5); b.poly(q, [0, 1, 0], s < 0.34 ? '#dfebef' : s < 0.6 ? '#b4cfda' : s < 0.85 ? '#84adbf' : '#6795ab');
  }
  for (let k = 0; k < 4; k++) { const u = 0.1 + hash(x * 5 + k, y) * 0.8, v = 0.1 + hash(x, y * 5 + k) * 0.8, r = 0.5 + hash(x + k, y + k * 3) * 1.1, h = g(u, v), X = (x + u) * M, Z = (y + v) * M; b.box(X - r, X + r, h - 0.6, h + r * 0.6, Z - r * 0.8, Z + r * 0.8, ['#8c867a', '#7d776c', '#9a9486', '#6f6a61'][k]); }
}

// Hladina: jedna vodorovná plocha nad údolím, břeh vyjde tam, kde ji protne terén. Po napuštění zůstane jen u skalnatých břehů, kde pole pravidel vodou není.
let scene = null, mat = null, lakes = [], sig = '';
export function initValley(s, water) { scene = s; mat = water; lakes = []; sig = ''; }
function build() {
  for (const l of lakes) { scene.remove(l.mesh); l.mesh.geometry.dispose(); } lakes = [];
  for (const d of state.dams || []) {
    if (levelNow(d) === null) continue; const own = new Set(valleyTiles(d)), all = new Set(own), P = [], Q = [], I = []; for (const k of own) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const x = k % N + i, y = Math.floor(k / N) + j; if (inM(x, y) && !wallAt(x, y)) all.add(y * N + x); }
    for (const k of all) { const x = k % N, y = Math.floor(k / N); if (d.st === 3 && state.map[y][x] === T.WATER) continue; const i = P.length / 3; for (const [a, e] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push((x + a) * M, 0, (y + e) * M); Q.push(0, 1, 0); } I.push(i, i + 2, i + 1, i, i + 3, i + 2); }
    const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(Q), 3)); g.setIndex(I); const mesh = new Mesh(g, mat); mesh.renderOrder = 5; mesh.receiveShadow = true; scene.add(mesh); lakes.push({ d, mesh });
  }
}
export function valleyFrame() {
  const now = (state.dams || []).filter(d => d.deep && d.st > 1).map(d => d.name + d.st + (d.st === 3 ? '.' + Math.floor(state.day / 30) : '')).join() + (state.seed || '') + N; if (now !== sig) { sig = now; build(); }
  for (const l of lakes) { const v = levelNow(l.d, state.tick % DAY_TICKS / DAY_TICKS); l.mesh.visible = v !== null; l.mesh.position.y = WATER_Y + (v || 0) * LEV - 0.03; }   // o kousek níž než hladina řeky, ať se neprolínají
}
export const lakeInfo = () => lakes.map(l => ({ name: l.d.name, y: l.mesh.position.y, n: l.mesh.geometry.index.count / 6 }));
