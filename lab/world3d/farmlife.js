// Dobytek na pastvinách a kupky sena, panáky a balíky slámy na polích. Jen ozdoba: polohy se počítají z mapy v okolí kamery, nic se neukládá. Obvykle dvě až tři volání kreslení, dál od kamery nic.
import { InstancedMesh, DynamicDrawUsage, Object3D, Color } from '../vendor/three.min.js';
import { N, NY } from '../../src/config.js';
import { state } from '../../src/state.js';
import { currentYear } from '../../src/trucks.js';
import { landAt, stageOf } from '../../src/countryside.js';
import { look, seasonDay } from '../../src/seasons.js';
import { Buf } from './buf.js';
import { PATCH, cow, sheep } from './beasts.js';
import { FieldWork, jobOf, BALER } from './fieldwork.js';
import { M, hash, groundY } from './land.js';

export const MAX = 150; const dummy = new Object3D(), col = new Color();
function stook() { const b = new Buf(256), n = 7; for (let i = 0; i < n; i++) { const P = (a, r, h) => [Math.cos(a / n * 6.2832) * r, h, Math.sin(a / n * 6.2832) * r]; b.poly([P(i, 1, 0), P(i + 1, 1, 0), P(i + 1, 0.72, 0.9), P(i, 0.72, 0.9)], [Math.cos((i + 0.5) / n * 6.2832), 0.3, Math.sin((i + 0.5) / n * 6.2832)], '#e8d9a0'); b.poly([P(i, 0.72, 0.9), P(i + 1, 0.72, 0.9), [0, 1.75, 0]], [Math.cos((i + 0.5) / n * 6.2832), 0.8, Math.sin((i + 0.5) / n * 6.2832)], '#f6ebbc'); } return b.geometry(); }
function bale() { const b = new Buf(256), n = 10, P = (i, z) => [Math.cos(i / n * 6.2832) * 0.7, 0.68 + Math.sin(i / n * 6.2832) * 0.7, z]; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.2832; b.poly([P(i, -0.6), P(i + 1, -0.6), P(i + 1, 0.6), P(i, 0.6)], [Math.cos(a), Math.sin(a), 0], '#e2cf92'); } for (const s of [-1, 1]) b.poly(Array.from({ length: n }, (_, i) => P(i, s * 0.6)), [0, 0, s], '#f2e2ac'); return b.geometry(); }
function brick() { const b = new Buf(64); b.box(-0.55, 0.55, 0, 0.45, -0.3, 0.3, CREAM); return b.geometry(); }   // hranatý balík (od lisů do 1989)
const TINT = [[1, 1, 1], [0.86, 0.84, 0.82], [1.14, 1.1, 1.06]], CREAM = '#efe6d6';
export class Herds {
  constructor(scene, mat) { this.work = new FieldWork(scene, mat); this.make = (g, cap) => { const m = new InstancedMesh(g, mat, cap); m.setColorAt(0, col); m.instanceMatrix.setUsage(DynamicDrawUsage); m.count = 0; m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m); return m; }; this.herd = [cow(false, '#a5532f', CREAM, PATCH[0]), cow(true, '#a5532f', CREAM, PATCH[0]), cow(false, '#2b2a2c', '#f1efe9', PATCH[1]), cow(true, '#2b2a2c', '#f1efe9', PATCH[1]), sheep()].map(g => this.make(g, MAX)); this.stook = this.make(stook(), 260); this.bale = this.make(bale(), 200); this.brick = this.make(brick(), 200); this.all = [...this.herd, this.stook, this.bale, this.brick]; this.beasts = []; this.key = ''; this.time = 0; this.acc = 9; }
  // Seznam zvířat a kupek v okruhu R metrů kolem bodu; přepočítá se po pár krocích kamery, po deseti dnech a po stavbě.
  gather(cx, cz, R) {
    this.beasts.length = 0; const x0 = Math.max(0, Math.floor((cx - R) / M)), x1 = Math.min(N - 1, Math.floor((cx + R) / M)), y0 = Math.max(0, Math.floor((cz - R) / M)), y1 = Math.min(NY - 1, Math.floor((cz + R) / M)), year = currentYear(); let ns = 0, nb = 0, nk = 0; const work = new Map();   /* pole s prací pro stroje */ const put = (m, n, fx, fy, a, s, c) => { if (n >= m.instanceMatrix.count) return; dummy.position.set(fx * M, groundY(fx, fy) - 0.03, fy * M); dummy.rotation.set(0, a, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); m.setMatrixAt(n, dummy.matrix); m.setColorAt(n, col.setRGB(...c)); };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (Math.hypot((x + 0.5) * M - cx, (y + 0.5) * M - cz) > R) continue; const f = landAt(x, y); if (!f || f.copse) continue; const h = hash(x * 13 + 5, y * 17 + 3);
      if (f.past) { if (look.level > 1) continue; const cow = f.kind === 'cow', n = cow ? (h < 0.3 ? 0 : h < 0.8 ? 1 : 2) : h < 0.25 ? 0 : 1 + Math.floor(h * 2.6); for (let i = 0; i < n && this.beasts.length < MAX; i++) { const q = hash(x + i * 3, y * 5 + i), spot = year >= 1990 && q > 0.5; this.beasts.push({ x: x + 0.22 + 0.56 * hash(x * 3 + i * 5, y * 7 + i), y: y + 0.22 + 0.56 * hash(x * 9 + i, y * 2 + i * 11), a: q * 6.28, q, s: 1.1 + q * 0.14, kind: cow ? spot ? 2 : 0 : 4, c: TINT[Math.floor(q * 97) % 3] }); } continue; }
      const st = stageOf(f.kind, seasonDay(), f.late), job = look.level > 1 || !this.detail ? null : jobOf(year, f.kind, st, (f.id * 0.618) % 1); if (job) { const w = work.get(f.id); if (!w) work.set(f.id, { job, id: f.id, x0: x, y0: y, x1: x, y1: y }); else { w.x0 = Math.min(w.x0, x); w.x1 = Math.max(w.x1, x); w.y1 = y; } }
      if (this.detail && year >= BALER && year < 1990 && (st === 'p' || st === 't') && (f.kind === 'wheat' || f.kind === 'barley') && h < 0.4) put(this.brick, nk++, x + 0.2 + h, y + 0.3 + hash(x, y) * 0.4, h * 6, 1, [1, 0.9, 0.6]);
      const hay = st === 'm', cut = st === 'p' || st === 't' && (f.kind === 'wheat' || f.kind === 'barley'); if (!hay && !cut) continue;
      if (year >= 1990) { if (h < 0.55) put(this.bale, nb++, x + 0.2 + h, y + 0.3 + hash(x, y) * 0.4, f.ax ? 0 : 1.57, 1.15, hay ? [0.8, 0.86, 0.55] : [1, 0.92, 0.68]); }
      else if (st !== 't') for (let i = 0; i < 4; i++) { const u = 0.26 + 0.48 * (i & 1), v = 0.26 + 0.48 * (i >> 1); if (hay && (i + x + y) & 1 || year >= 1960 && !hay) continue; put(this.stook, ns++, x + u + (hash(x + i, y) - 0.5) * 0.1, y + v + (hash(x, y + i) - 0.5) * 0.1, h * 6 + i, hay ? 1.15 : 0.85, hay ? [0.74, 0.8, 0.46] : [1, 0.86, 0.5]); }
    }
    for (const [m, n] of [[this.stook, ns], [this.bale, nb], [this.brick, nk]]) { m.count = Math.min(n, m.instanceMatrix.count); m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; } }
    this.work.set([...work.values()], year, cx / M, cz / M);
  }
  // Dobytek se pase: chvíli stojí s hlavou nahoře, chvíli dole a občas o kousek popojde.
  move() {
    const n = [0, 0, 0, 0, 0], t = this.time; for (const o of this.beasts) { const p = t * (0.045 + o.q * 0.03) + o.q * 40, k = Math.floor(p), f = p - k, down = hash(k, o.q * 999 | 0) < 0.68, w = Math.sin(k * 1.7 + o.q * 9), step = f > 0.9 ? (f - 0.9) * 10 : 0, w2 = Math.sin((k + 1) * 1.7 + o.q * 9), d = (w + (w2 - w) * step) * 0.09, a = o.a + (k % 7) * 0.1, i = o.kind + (o.kind < 4 && down && !step ? 1 : 0), m = this.herd[i];
      dummy.position.set((o.x + Math.cos(a) * d) * M, groundY(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d), (o.y + Math.sin(a) * d) * M); dummy.rotation.set(0, -a, 0); dummy.scale.setScalar(o.s); dummy.updateMatrix(); m.setMatrixAt(n[i], dummy.matrix); m.setColorAt(n[i]++, col.setRGB(...o.c)); }
    this.herd.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; if (n[i]) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; });
  }
  frame(dt, camera, q, still, ver) {   // ver = počítadlo přestavěných bloků: po stavbě se seznam spočítá znovu
    if (this.detail !== !!q.work) { this.detail = !!q.work; this.key = ''; if (!this.detail) this.work.clear(); this.acc = 1; }   // přepnutí grafiky
    const p = camera.position, on = q.life > 0 && p.y < q.life * 1.2; for (const m of this.all) m.castShadow = q.shadow > 0; if (!on) { if (this.key) { this.key = ''; this.beasts.length = 0; this.work.clear(); for (const m of this.all) { m.count = 0; m.visible = false; } } return; }
    if (!still) this.time += dt; this.work.move(still ? 0 : dt); this.acc += dt; if (this.acc < 0.25) return; this.acc = 0;   // čtyřikrát za vteřinu
    const e = camera.matrixWorld.elements, L = Math.hypot(e[8], e[10]) || 1, cx = p.x - e[8] / L * q.life * 0.55, cz = p.z - e[10] / L * q.life * 0.55, key = [Math.round(cx / 20), Math.round(cz / 20), Math.floor(seasonDay() / 10), look.level, q.life, ver].join(); if (key !== this.key) { this.key = key; this.gather(cx, cz, q.life * 0.8); } else if (!this.beasts.length || still && this.done === key) return; this.done = key; this.move();
  }
}
