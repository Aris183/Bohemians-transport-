// Lanovka na Sněžku: stožáry a lana jako jedna síť, sedačky (od 2014 kabinky) instancemi, které jezdí dokola podle času. Jen vzhled; kde a kdy jezdí, říká src/hory.js.
import { InstancedMesh, Mesh, Group, MeshLambertMaterial, Matrix4, Quaternion, Vector3, DynamicDrawUsage } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { yearOf } from '../../src/eras.js';
import { LIFT, liftLine, liftKind } from '../../src/hory.js';
import { make } from './shapes.js';
import { toGeometry } from './model.js';
import { M, groundY } from './land.js';
import { openView, viewing } from './vyhled3d.js';

const SIDE = 2.1, GAP = 15, SPEED = 2.6, FAR = 2600, UP = new Vector3(0, 1, 0), one = new Vector3(1, 1, 1), m4 = new Matrix4(), q = new Quaternion(), v = new Vector3();
let scene = null, mat = null, root = null, cars = null, key = '', path = null, kind = null, run = 0, last = 0;
export const initLift = s => { scene = s; document.addEventListener('click', e => { const b = e.target.closest('[data-lift]'); if (b) { state.paused = false; rideLift(b.dataset.lift === 'dolu'); } }); };
const SEAT = s => { const b = s.b, g = '#59636a'; b.beam(0, 0, 0, 0, -2.1, 0, 0.1, g); for (const l of [-0.95, 0.95]) { b.beam(-0.1, -2.1, l, -0.1, -3, l, 0.08, g); b.beam(0, -2.1, 0, -0.1, -2.1, l, 0.08, g); } s.box(-0.1, 0.45, -0.9, 0.9, -3.02, -2.92, '#8a5f3a', { bottom: true }); s.box(-0.16, -0.08, -0.9, 0.9, -2.75, -2.3, '#8a5f3a'); };
const CABIN = s => { const b = s.b; b.beam(0, 0, 0, 0, -1, 0, 0.12, '#59636a'); s.box(-0.95, 0.95, -0.85, 0.85, -3.1, -2.3, '#c23b2e', { bottom: true }); s.box(-0.92, 0.92, -0.82, 0.82, -2.3, -1.3, '#5d7280'); s.box(-0.95, 0.95, -0.85, 0.85, -1.3, -1, '#f1ede2'); for (const a of [-0.93, 0.93]) for (const l of [-0.83, 0.83]) b.beam(a, -2.3, l, a, -1.3, l, 0.1, '#f1ede2'); };
const solid = t => { const a = t.idx[1], d = t.idx[3], n = new Uint32Array(a.length + d.length); n.set(a); n.set(d, a.length); return toGeometry({ ...t, idx: [null, n, t.idx[2]] }); };   // tenké díly (stožáry, lana) se kreslí vždy
// Osa lanovky: body [x, z, výška lana] ve stanicích a na stožárech. Lano musí všude zůstat aspoň 7 m nad zemí.
function plan(L) {
  const A = [(L.a.x + L.a.w / 2) * M, (L.a.y + L.a.h / 2) * M], B = [(L.b.x + L.b.w / 2) * M, (L.b.y + L.b.h / 2) * M], D = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / D, uz = (B[1] - A[1]) / D, g = d => groundY((A[0] + ux * d) / M, (A[1] + uz * d) / M), s0 = 10, s1 = D - 11, n = Math.max(3, Math.round((s1 - s0) / 20)), P = [];
  for (let i = 0; i <= n; i++) { const d = s0 + (s1 - s0) * i / n; P.push([d, g(d) + (i === 0 || i === n ? 5.2 : 9)]); }
  for (let i = 0; i < n; i++) for (let k = 1; k < 8; k++) { const t = k / 8, d = P[i][0] + (P[i + 1][0] - P[i][0]) * t, need = g(d) + 6.5 - (P[i][1] + (P[i + 1][1] - P[i][1]) * t); if (need > 0) { if (i) P[i][1] += need; if (i + 1 < n) P[i + 1][1] += need; } }
  const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const mid = P.reduce((b, p, i) => i && i < n && Math.abs(p[0] - D * LIFT.mid) < Math.abs(P[b][0] - D * LIFT.mid) ? i : b, 1);
  return { A, ux, uz, P, len, L: len[n], g, mid, y0: g(s0) };
}
function build(W) {
  const { P, g, y0 } = W, c = '#6f7a72'; return solid(make(s => { const b = s.b;
    P.forEach(([d, y], i) => { const t = y - y0, f = g(d) - y0 - 0.6; if (!i || i === P.length - 1) { for (const l of [-2.4, 2.4]) b.beam(d, f, l, d, t, l, 0.45, c); b.beam(d, t, -2.6, d, t, 2.6, 0.5, c); s.lathe(d, 0, [[SIDE, t - 0.15], [SIDE, t + 0.15]], 10, '#3f4a44', { lay: 0 }); return; }
      b.beam(d, f, 0, d, t + 0.5, 0, 0.55, c); b.beam(d, t + 0.35, -SIDE - 0.5, d, t + 0.35, SIDE + 0.5, 0.34, c); for (const l of [-SIDE, SIDE]) b.beam(d - 0.9, t + 0.12, l, d + 0.9, t + 0.12, l, 0.2, '#3a3f42'); });
    for (let i = 1; i < P.length; i++) for (const l of [-SIDE, SIDE]) b.beam(P[i - 1][0], P[i - 1][1] - y0, l, P[i][0], P[i][1] - y0, l, 0.1, '#33383b');
    const [d] = P[W.mid], f = g(d) - y0; s.box(d - 5, d + 5, 3, 9, f - 1.5, f + 4, '#8a6a48', { lay: 12 }); s.gable(d - 5, d + 5, 3, 9, f + 4, 2, 'a', '#5b5e62', '#8a6a48', { wt: 0 });   // mezistanice Růžová hora
  })); }
function clear() { if (root) { scene.remove(root); root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } root = cars = null; }
// Místo na lanu v metrech od dolní stanice nahoru; side = která strana lana
function at(W, s, o) { let i = 1; while (i < W.len.length - 1 && W.len[i] < s) i++; const t = (s - W.len[i - 1]) / (W.len[i] - W.len[i - 1]), d = W.P[i - 1][0] + (W.P[i][0] - W.P[i - 1][0]) * t; o.d = d; o.y = W.P[i - 1][1] + (W.P[i][1] - W.P[i - 1][1]) * t; return o; }
const O = { d: 0, y: 0 };
function place(W, n, o) { const all = W.L * 2, s = ((n % all) + all) % all, up = s < W.L; at(W, up ? s : all - s, O); const l = up ? SIDE : -SIDE; o.x = W.A[0] + W.ux * O.d - W.uz * l; o.z = W.A[1] + W.uz * O.d + W.ux * l; o.y = O.y; o.yaw = Math.atan2(W.uz, W.ux) + (up ? 0 : Math.PI); o.up = up; return o; }
// Jízda: pohled ze sedačky nebo kabinky od dolní stanice nahoru (down = z vrcholu dolů). Sedačka jede s ostatními, po dojezdu se pohled zavře.
export function rideLift(down) {
  if (!path || !cars) return false; const step = path.L * 2 / cars.count, want = down ? path.L + 3 : 3; let i = 0, best = Infinity; for (let j = 0; j < cars.count; j++) { const s = (run + j * step) % (path.L * 2), d = (s - want + path.L * 2) % (path.L * 2); if (d < best) { best = d; i = j; } }
  const W = path, o = {}; my = i; openView(kind === 'chair' ? 'Lanovka na Sněžku' : 'Kabinová lanovka na Sněžku', P => { if (path !== W) return false; const s = (run + i * step) % (W.L * 2), end = down ? W.L * 2 : W.L; if (s > end - 2 || (down ? s < W.L : s > W.L)) { my = -1; return false; } place(W, s, o); P.x = o.x; P.y = o.y - 1.9; P.z = o.z; P.yaw = o.yaw; return true; }, down ? -0.3 : 0.02); return true;
}
let my = -1;   // sedačka, ze které se díváš, se nekreslí
const T = {};
export function liftFrame(now, cam) {
  const L = liftLine(), year = yearOf(state.day, state.startYear), k = L ? liftKind(year) : null, dt = Math.min(0.1, (now - last) / 1000); last = now; if (!k) { if (root) { clear(); key = ''; path = null; } return; }
  const id = [k, L.a.x, L.a.y, L.b.x, L.b.y, state.hgt[L.b.y][L.b.x]].join(); if (!root || id !== key) {
    clear(); key = id; kind = k; path = plan(L); mat = mat || new MeshLambertMaterial({ vertexColors: true }); root = new Group(); const m = new Mesh(build(path), mat); m.position.set(path.A[0], path.y0, path.A[1]); m.rotation.y = -Math.atan2(path.uz, path.ux); m.castShadow = true; root.add(m);
    if (k !== 'none') { cars = new InstancedMesh(solid(make(k === 'chair' ? SEAT : CABIN)), mat, Math.floor(path.L * 2 / GAP)); cars.instanceMatrix.setUsage(DynamicDrawUsage); cars.frustumCulled = false; cars.castShadow = true; root.add(cars); } scene.add(root);
  }
  const far = Math.hypot(cam.position.x - path.A[0], cam.position.z - path.A[1]) > FAR; root.visible = !far; if (far || !cars) return; if (!state.paused) run = (run + SPEED * dt) % (path.L * 2);
  const step = path.L * 2 / cars.count; for (let i = 0; i < cars.count; i++) { place(path, run + i * step, T); const off = my === i && viewing(); cars.setMatrixAt(i, m4.compose(v.set(T.x, off ? -500 : T.y, T.z), q.setFromAxisAngle(UP, -T.yaw), one)); } cars.instanceMatrix.needsUpdate = true;
}
export const liftInfo = () => path && root ? { kind, n: cars ? cars.count : 0, len: Math.round(path.L), pylons: path.P.length, clear: Math.min(...path.P.map(([d, y]) => y - path.g(d))) } : null;   // pro testy
export const liftSeat = (i, o = {}) => path && cars ? place(path, run + i * path.L * 2 / cars.count, o) : null;
