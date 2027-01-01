// Silničáři v zimě: pár sypačů s pluhem na silnicích kolem kamery, za nimi odhrnutý pruh. Jen vzhled: hra o nich neví, nic neblokují, nic nestojí a neukládají se.
// Vozidla hráče a soupeřů mají přednost: sypač před nimi uhne ke krajnici a za stojícím autem počká. Nejezdí v nízké kvalitě, s vypnutým počasím a z velké výšky. Podoba podle doby je odhad.
import { DynamicDrawUsage, Group, InstancedMesh, Mesh, MeshBasicMaterial, BoxGeometry, BufferGeometry, BufferAttribute, DoubleSide, Object3D } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { settings } from '../../src/settings.js';
import { look } from '../../src/seasons.js';
import { yearOf } from '../../src/eras.js';
import { currentSpeed } from '../../src/gameLoop.js';
import { inMap, roadJoined } from '../../src/world.js';
import { mayGo } from '../../src/oneway.js';
import { gateDown } from '../../src/crossing.js';
import { onBend } from '../../src/roadbend.js';
import { LANE } from '../../src/trucks.js';
import { Buf } from './buf.js';
import { M, rideY } from './land.js';

export const GRIT = { max: 5, from: 0.35, near: 9, far: 38, high: 900, speed: 6.5, gap: 4.4, strip: 16 };   // sypačů nejvýš, od jakého sněhu, kde se objeví a kde zmizí (pole od kamery), nejvyšší kamera (m), rychlost (m/s), rozestup a počet dílků pruhu
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], dummy = new Object3D(), list = []; let group = null, body = null, lamp = null, mark = null, pos = null, tone = null, idx = null, mat = null, era = -1, wait = 0;
export const gritInfo = () => ({ n: list.length, era, list: list.map(p => ({ x: p.X, y: p.Y, a: p.a, v: p.v, side: p.side, marks: p.trail.length })), marks: mark ? mark.geometry.drawRange.count / 6 : 0 });
const ring = (x, y, r, z, n = 10) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * r, z]);
function wheel(b, x, z, c) { const A = ring(x, 0.48, 0.48, z - 0.16), B = ring(x, 0.48, 0.48, z + 0.16), s = Math.sign(z); for (let i = 0; i < 10; i++) { const j = (i + 1) % 10, t = (i + 0.5) / 10 * 6.2832; b.poly([A[i], A[j], B[j], B[i]], [Math.cos(t), Math.sin(t), 0], c); } b.poly(s > 0 ? B : A, [0, 0, s], c); b.poly(ring(x, 0.48, 0.24, z + s * 0.17), [0, 0, s], '#b9bcc0'); }
// Kabina se skloněným čelním sklem: bok je pětiúhelník.
function cab(b, x0, x1, y0, y1, w, c, top, glass, slope) { const P = [[x0, y0], [x1, y0], [x1, y0 + (y1 - y0) * 0.5], [x1 - slope, y1], [x0, y1]], ym = P[2][1]; for (const s of [-1, 1]) { b.poly(P.map(q => [q[0], q[1], s * w]), [0, 0, s], c); b.poly([[x0 + 0.5, ym + 0.05, s * (w + 0.01)], [x1 - 0.25, ym + 0.05, s * (w + 0.01)], [x1 - slope - 0.18, y1 - 0.22, s * (w + 0.01)], [x0 + 0.5, y1 - 0.22, s * (w + 0.01)]], [0, 0, s], glass); }
  b.poly([[x1, y0, -w], [x1, y0, w], [x1, ym, w], [x1, ym, -w]], [1, 0, 0], c); b.poly([[x1, ym, -w], [x1, ym, w], [x1 - slope, y1, w], [x1 - slope, y1, -w]], [y1 - ym, slope, 0], c); const g = (t, z) => [x1 - slope * t + 0.02, ym + (y1 - ym) * t, z]; b.poly([g(0.12, -w + 0.14), g(0.12, w - 0.14), g(0.82, w - 0.14), g(0.82, -w + 0.14)], [y1 - ym, slope, 0], glass);
  b.poly([[x0, y1, -w], [x1 - slope, y1, -w], [x1 - slope, y1, w], [x0, y1, w]], [0, 1, 0], top); b.poly([[x0, y0, -w], [x0, y0, w], [x0, y1, w], [x0, y1, -w]], [-1, 0, 0], c); for (const z of [-w + 0.25, w - 0.25]) b.box(x1, x1 + 0.03, y0 + 0.12, y0 + 0.34, z - 0.13, z + 0.13, '#fff3c8'); }
// Podoba: do 1949 zelené auto s dřevěnou korbou, potom oranžový sypač s kulatou kabinou, od 1990 nový s násypkou a pruhovaným pluhem. x = dopředu, metry.
function shape(e) {
  const b = new Buf(1024), C = ['#5d6b4c', '#e07a1c', '#f08a12'][e], D = '#24272b', G = '#9fb4c0', P = ['#6a6f74', '#d8661a', '#f4f2ea'][e];
  b.box(-3.4, 3, 0.55, 0.8, -0.5, 0.5, D, { bottom: true }); for (const x of e === 2 ? [-2.9, -1.7, 2.1] : [-2.2, 2.1]) for (const z of [-0.95, 0.95]) wheel(b, x, z, D);
  if (e === 0) { b.box(1.5, 3.1, 0.8, 1.55, -0.55, 0.55, C); for (const z of [-0.95, 0.95]) b.box(1.5, 2.75, 0.98, 1.1, z - 0.2, z + 0.2, D, { bottom: true }); cab(b, 0.2, 1.55, 0.8, 2.3, 0.95, C, D, G, 0.12); b.box(3.1, 3.14, 0.85, 1.5, -0.42, 0.42, '#b9bcc0'); } else cab(b, 1.3, 3.2, 0.7, 2.5, 1.15, C, e === 2 ? '#f4f2ea' : C, G, e === 1 ? 0.3 : 0.45);
  b.box(-3.5, 1, 0.85, e === 2 ? 1.1 : 1.7, -1.1, 1.1, e === 0 ? '#8a6a45' : C, { top: '#8f8676' }); if (e === 2) { b.box(-3.3, 0.8, 1.1, 2.5, -1, 1, '#e8e4d8', { top: '#8f8676' }); b.box(-3.35, 0.85, 2.4, 2.55, -1.1, 1.1, C); } else b.box(-3, 0.5, 1.7, 2, -0.8, 0.8, '#8f8676');   // posyp
  b.box(-3.9, -3.5, 0.5, 1, -0.5, 0.5, D, { bottom: true });   // rozmetadlo
  for (let i = 0; i < 6; i++) { const z = -1.5 + i * 0.5, x = 3.75 + (i - 2.5) * 0.12; b.box(x - 0.1, x + 0.1, 0.06, 1.05, z, z + 0.5, e === 2 && i % 2 ? '#d3302a' : P, { bottom: true }); } b.box(3.1, 3.7, 0.4, 0.6, -0.3, 0.3, D, { bottom: true });   // pluh šikmo ke krajnici
  return b.geometry();
}
function inst(geo, m, n, shadow) { const q = new InstancedMesh(geo, m, n); q.count = 0; q.frustumCulled = false; q.matrixAutoUpdate = false; q.castShadow = shadow; q.instanceMatrix.setUsage(DynamicDrawUsage); group.add(q); return q; }
export function initGrit(scene, car) {
  group = new Group(); scene.add(group); mat = car; lamp = inst(new BoxGeometry(0.34, 0.26, 0.34), new MeshBasicMaterial({ color: '#ffb02e' }), GRIT.max, false);
  const g = new BufferGeometry(), n = GRIT.max * (GRIT.strip + 1) * 2; pos = new BufferAttribute(new Float32Array(n * 3), 3).setUsage(DynamicDrawUsage); tone = new BufferAttribute(new Float32Array(n * 4), 4).setUsage(DynamicDrawUsage); idx = new BufferAttribute(new Uint16Array(n * 3), 1).setUsage(DynamicDrawUsage); g.setAttribute('position', pos); g.setAttribute('color', tone); g.setIndex(idx);
  mark = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); mark.frustumCulled = false; mark.matrixAutoUpdate = false; mark.renderOrder = 3; group.add(mark);
}
const road = (x, y) => inMap(x, y) && state.road[y][x] && !state.bld[y][x] && !state.tunnel[y][x];
const ways = (x, y, bx, by) => DIRS.filter(([a, b]) => (a !== bx || b !== by) && road(x + a, y + b) && roadJoined(x, y, a, b) && mayGo(x, y, a, b));
// Kam z pole (x, y), když se přijelo ze směru A: nejčastěji rovně, na konci silnice zpátky.
function next(p) { const l = ways(p.x, p.y, p.A[0], p.A[1]); if (!l.length) return p.A; const s = l.find(d => d[0] === -p.A[0] && d[1] === -p.A[1]); return s && Math.random() < 0.65 ? s : l[Math.floor(Math.random() * l.length)]; }
function born(rig) {
  for (let i = 0; i < 14; i++) {
    const t = Math.random() * 6.2832, d = GRIT.near + Math.random() * (GRIT.far - GRIT.near) * 0.75, x = Math.floor(rig.x / M + Math.cos(t) * d), y = Math.floor(rig.z / M + Math.sin(t) * d); if (!road(x, y) || state.bridge[y][x] || state.rail[y][x] || list.some(p => Math.abs(p.x - x) + Math.abs(p.y - y) < 9) || state.trucks.some(k => k.out !== false && Math.abs(k.x - x) + Math.abs(k.y - y) < 2)) continue;
    const l = ways(x, y, 9, 9); if (l.length < 2) continue; const B = l[Math.floor(Math.random() * l.length)], from = DIRS.filter(a => (a[0] !== B[0] || a[1] !== B[1]) && road(x + a[0], y + a[1]) && roadJoined(x, y, a[0], a[1]) && mayGo(x + a[0], y + a[1], -a[0], -a[1])); if (!from.length) continue;
    const p = { x, y, A: from[0], B, u: 0, v: 0, side: 0, stuck: 0, free: 0, trail: [], gone: 0, X: 0, Y: 0, a: 0, H: 0, pit: 0 }; place(p); list.push(p); return;
  }
}
// Poloha na poli: rovně, čtvrtkruhem nebo otočka na konci silnice; na velkém oblouku podle roadbend.js.
function place(p) {
  const { x, y, A, B, u } = p; let cx, cy, a, turn = false, len = M; const off = LANE + p.side * 0.17;
  if (A[0] === B[0] && A[1] === B[1]) {   // konec silnice: k okraji pole, doleva kolem a zpátky
    turn = true; const f = Math.atan2(-A[1], -A[0]), g = u < 0.35 ? 0.5 - u / 0.35 * 0.5 : u < 0.65 ? 0 : (u - 0.65) / 0.35 * 0.5; cx = x + A[0] * g; cy = y + A[1] * g; a = f - (u < 0.35 ? 0 : u > 0.65 ? Math.PI : (u - 0.35) / 0.3 * Math.PI); len = M * 1.25;
  } else if (A[0] * B[0] + A[1] * B[1] === 0) { const th = u * Math.PI / 2, c = Math.cos(th), s = Math.sin(th); cx = x + 0.5 * (A[0] + B[0]) - 0.5 * B[0] * c - 0.5 * A[0] * s; cy = y + 0.5 * (A[1] + B[1]) - 0.5 * B[1] * c - 0.5 * A[1] * s; a = Math.atan2(B[1] * s - A[1] * c, B[0] * s - A[0] * c); len = M * 0.785; } else { cx = x + B[0] * (u - 0.5); cy = y + B[1] * (u - 0.5); a = Math.atan2(B[1], B[0]); }
  if (!turn) { const ax = u < 0.5 ? x + A[0] * (0.5 - u) : x + B[0] * (u - 0.5), ay = u < 0.5 ? y + A[1] * (0.5 - u) : y + B[1] * (u - 0.5), q = onBend(ax, ay, u < 0.5 ? Math.atan2(-A[1], -A[0]) : Math.atan2(B[1], B[0])); if (q) { cx = q.x; cy = q.y; a = q.a; } }
  p.len = len; p.a = a; p.X = cx - Math.sin(a) * off + 0.5; p.Y = cy + Math.cos(a) * off + 0.5; const e = 2.4 / M, c = Math.cos(a) * e, s = Math.sin(a) * e, f = rideY(p.X + c, p.Y + s), b = rideY(p.X - c, p.Y - s); p.H = (f + b) / 2; p.pit = Math.atan2(f - b, 4.8);
}
function drive(p, dt, fleet) {
  let goal = GRIT.speed * (p.A === p.B ? 0.5 : 1), aside = 0; const c = Math.cos(p.a), s = Math.sin(p.a), nx = p.x + p.B[0], ny = p.y + p.B[1];
  for (const r of fleet.list) { if (!r.n || r.k.air || r.k.ship) continue; const dx = r.b[0] - p.X * M, dz = r.b[2] - p.Y * M; if (Math.abs(dx) > 40 || Math.abs(dz) > 40) continue; const al = dx * c + dz * s, la = -dx * s + dz * c, same = Math.cos(r.b[3] - p.a) > 0.6; if (r.k.type === 'train') { if (al > 0 && al < 16 && Math.abs(la) < 14) goal = 0; continue; } if (same && al > 4 && al < 15 && Math.abs(la) < 2.4) goal = Math.min(goal, (r.k.v || 0) * 0.9 * 20 * M); if (same && al > -34 && al < 11 && Math.abs(la) < 5 && r.k.v > 0) aside = 1; }
  if (p.u < 0.7 && road(nx, ny) && state.rail[ny][nx] && gateDown(nx, ny) > 0.05) goal = p.u > 0.45 ? 0 : Math.min(goal, 2);
  p.stuck = goal < 0.3 ? p.stuck + dt : Math.max(0, p.stuck - dt); if (p.stuck > 14) { p.stuck = 0; p.free = 5; } if ((p.free -= dt) > 0) { goal = GRIT.speed * 0.6; aside = 1; }   // kdo čeká moc dlouho, popojede při krajnici
  p.v += Math.max(-9 * dt, Math.min(2.5 * dt, goal - p.v)); p.side += Math.max(-dt * 0.6, Math.min(dt * 0.6, aside - p.side)); p.u += p.v * dt / p.len;
  if (p.u >= 1) { const nx = p.x + p.B[0], ny = p.y + p.B[1]; if (!road(nx, ny)) return false; p.u = Math.min(0.99, p.u - 1); p.x = nx; p.y = ny; p.A = [-p.B[0], -p.B[1]]; p.B = next(p); }
  if (!road(p.x, p.y)) return false; place(p);
  const q = p.trail[0]; if (p.v > 0.5 && p.A !== p.B && (!q || Math.hypot(q.x - p.X, q.y - p.Y) * M >= GRIT.gap)) { p.trail.unshift({ x: p.X - c * 2.2 / M, y: p.Y - s * 2.2 / M, h: p.H, a: p.a, pit: p.pit }); if (p.trail.length > GRIT.strip) p.trail.pop(); } return true;
}
const put = (m, i, x, y, z, a, pit, sx, sz) => { dummy.position.set(x, y, z); dummy.rotation.set(0, -a, pit, 'YXZ'); dummy.scale.set(sx, 1, sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); };
export function gritFrame(dt, now, rig, fleet, quality) {
  const on = quality !== 'low' && settings.weather !== false && look.snow >= GRIT.from && rig.d < GRIT.high; if (!on) { if (list.length || group.visible) { list.length = 0; group.visible = false; } return; }
  const y = yearOf(state.day, state.startYear), e = y < 1950 ? 0 : y < 1990 ? 1 : 2; if (e !== era) { era = e; if (body) { group.remove(body); body.geometry.dispose(); body.dispose(); } body = inst(shape(e), mat, GRIT.max, true); }
  group.visible = true; const go = state.paused ? 0 : Math.min(2, currentSpeed()); if ((wait -= dt) < 0) { wait = 0.35; if (list.length < GRIT.max) born(rig); }
  for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; if (Math.hypot(p.X - rig.x / M, p.Y - rig.z / M) > GRIT.far || go && !drive(p, dt * go, fleet)) list.splice(i, 1); }
  let k = 0, n = 0, f = 0; const near = rig.d < 420, blink = now % 900 < 480; list.forEach((p, i) => {
    const X = p.X * M, Z = p.Y * M, c = Math.cos(p.a), s = Math.sin(p.a); put(body, i, X, p.H, Z, p.a, p.pit, 1, 1); if (e && (blink !== (i % 2 > 0))) put(lamp, k++, X + c * 1.9, p.H + 2.66 + 1.9 * Math.sin(p.pit), Z + s * 1.9, p.a, 0, 1, 1);
    const t = p.trail.length ? [{ x: p.X, y: p.Y, h: p.H, a: p.a }, ...p.trail] : []; t.forEach((q, j) => { const C = -Math.sin(q.a) * 1.35, D = Math.cos(q.a) * 1.35, al = 0.42 * Math.min(1, (GRIT.strip + 1 - j) / 9) * (j === t.length - 1 ? 0 : 1); for (const w of [-1, 1]) { const o = n * 2 + (w > 0 ? 1 : 0); pos.setXYZ(o, q.x * M + C * w, q.h + 0.07, q.y * M + D * w); tone.setXYZW(o, 0.045, 0.05, 0.06, al); } if (j) { const o = n * 2; for (const v of [o - 2, o - 1, o, o - 1, o + 1, o]) idx.array[f++] = v; } n++; });
  });
  body.count = list.length; lamp.count = k; mark.geometry.setDrawRange(0, f); mark.visible = f > 0; if (f) pos.needsUpdate = tone.needsUpdate = idx.needsUpdate = true; body.castShadow = near; for (const m of [body, lamp]) { m.visible = m.count > 0; if (m.count) m.instanceMatrix.needsUpdate = true; }
}
