// Pouliční lampy ve městech: podoba podle doby, místa se počítají jen z mapy (nic se neukládá). Seznam míst patří k bloku krajiny (chunks.js), kreslí se jen lampy blízko kamery, dvě volání na celý obraz.
// Hlavice je samostatná síť s vlastním materiálem, aby šla v noci rozsvítit: lampGlow(0 až 1). Polohy světel dává lampSpots().
import { InstancedMesh, MeshLambertMaterial, Color, DynamicDrawUsage } from '../vendor/three.min.js';
import { N, NY, B, T } from '../../src/config.js';
import { state } from '../../src/state.js';
import { crownAt } from '../../src/zones.js';
import { yearOf } from '../../src/eras.js';
import { alleyAt } from '../../src/countryside.js';
import { Buf } from './buf.js';
import { M, groundY, rideY, inM, roadArms } from './land.js';

const SIDE = 4.75;       // metrů od osy ulice: mezi vozovkou (4,2) a hranicí pozemků (6)
const VILLAGE = 80;      // obec s méně obyvateli má lampy dvakrát řidčeji
const IRON = '#2f3a34', STEEL = '#9aa0a3', GREY = '#6d7376';
// Tvary: from = od kterého roku, light = barva světla, glass = barva zhasnuté hlavice, at = [vyložení k ulici, výška] světla.
export const LAMPS = [
  { name: 'plynová lucerna', from: 0, light: '#ffd394', glass: '#e9e2c8', at: [0, 3.35],
    post: b => { lathe(b, [[0.17, 0], [0.15, 0.7], [0.06, 0.95], [0.05, 3.1]], 5, IRON); lathe(b, [[0.27, 3.62], [0.02, 3.95]], 4, IRON); b.beam(-0.35, 2.85, 0, 0.35, 2.85, 0, 0.05, IRON, true); }, head: b => lathe(b, [[0.11, 3.1], [0.23, 3.62]], 4, '#ffffff') },
  { name: 'litinová elektrická lampa', from: 1930, light: '#ffdca6', glass: '#f3f0e4', at: [0, 4.3],
    post: b => lathe(b, [[0.21, 0], [0.18, 0.8], [0.08, 1.05], [0.06, 4.02]], 5, IRON), head: b => lathe(b, [[0.1, 4], [0.27, 4.28], [0.02, 4.58]], 6, '#ffffff') },
  { name: 'sloup s výložníkem', from: 1962, light: '#ffb765', glass: '#e8e4d4', at: [1.75, 6.98],
    post: b => { lathe(b, [[0.13, 0], [0.07, 6.7]], 5, STEEL); b.beam(0, 6.68, 0, 1.4, 7.1, 0, 0.08, STEEL); b.box(1.3, 2.2, 7.04, 7.22, -0.16, 0.16, GREY); }, head: b => b.box(1.42, 2.1, 6.95, 7.04, -0.13, 0.13, '#ffffff', { bottom: true, noTop: true }) },
  { name: 'LED svítidlo', from: 2010, light: '#eef3ff', glass: '#dfe6ea', at: [1.3, 6.86],
    post: b => { lathe(b, [[0.1, 0], [0.055, 6.95]], 5, '#7f868a'); b.beam(0, 6.92, 0, 0.9, 6.96, 0, 0.07, '#7f868a'); b.box(0.85, 1.75, 6.92, 7, -0.15, 0.15, '#4b5256'); }, head: b => b.box(0.95, 1.66, 6.89, 6.92, -0.11, 0.11, '#ffffff', { bottom: true, noTop: true }) },
];
export const lampEra = (y = yearOf(state.day, state.startYear)) => LAMPS.reduce((k, l, i) => y >= l.from ? i : k, 0);
// Hranol otočený kolem svislé osy: profil [poloměr, výška], n stěn.
function lathe(b, prof, n, c) {
  for (let k = 1; k < prof.length; k++) { const [r0, y0] = prof[k - 1], [r1, y1] = prof[k]; for (let i = 0; i < n; i++) { const p = (r, y, j) => { const a = (j + 0.5) / n * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, a = (i + 1) / n * Math.PI * 2; b.poly([p(r0, y0, i), p(r0, y0, i + 1), p(r1, y1, i + 1), p(r1, y1, i)], [Math.cos(a) * (y1 - y0), r0 - r1, Math.sin(a) * (y1 - y0)], c); } }
}
const geo = fn => { const b = new Buf(512); fn(b); return b.geometry(); };

// ---------- místa ----------
const small = (x, y) => { let d = 1e9, t = null; for (const q of state.towns) { const e = (q.x - x) ** 2 + (q.y - y) ** 2; if (e < d) { d = e; t = q; } } return !t || t.pop < VILLAGE; };
const HOUSES = new Set([0, B.HOUSE, B.PLAZA, B.SIGHT]);
// Může stát lampa po straně (dx, dy)? Ne před depem, zastávkou, podnikem ani na břehu.
const free = (x, y, dx, dy) => { const X = x + dx, Y = y + dy; return inM(X, Y) && HOUSES.has(state.bld[Y][X]) && !state.rail[Y][X] && !state.road[Y][X] && state.map[Y][X] !== T.WATER; };
// Lampa na poli ulice: null, nebo [směr od osy ulice dx, dy]. Rovný úsek nebo konec ulice, každé druhé pole, strany se střídají.
export function lampAt(x, y) {
  if (state.road[y][x] !== 2 || state.bld[y][x] || state.rail[y][x] || state.bridge[y][x] || state.tunnel[y][x] || state.pline[y][x] || crownAt(x, y)) return null;
  const a = roadArms(x, y); if (!a.length || a.length > 2 || a.length === 2 && (a[0][0] + a[1][0] || a[0][1] + a[1][1])) return null; const alongX = a[0][0] !== 0, t = alongX ? x : y, line = alongX ? y : x;
  const k = t + line * 3; if (k & 1 || alleyAt(x, y)) return null; if (k & 2 && small(x, y)) return null;
  const s = (small(x, y) ? k >> 2 : k >> 1) & 1 ? 1 : -1, side = q => alongX ? [0, q] : [q, 0], A = side(s), C = side(-s); return free(x, y, ...A) ? A : free(x, y, ...C) ? C : null;
}
// Světla lamp na mapě (nebo jen ve výřezu polí): pole [x, y, z, výška, barva], metry ve scéně. x, z = pod žárovkou, y = zem + 0,25 m (kruh světla), y + výška = žárovka. Projde celý výřez, nevolat každý snímek.
export function lampSpots(x0 = 0, y0 = 0, x1 = N, y1 = NY) {
  return lights(lampList(x0, y0, x1, y1));
}
function lights(l) {
  const L = LAMPS[lampEra()], out = []; for (let i = 0; i < l.length; i += 5) { const x = l[i] + l[i + 3] * L.at[0], z = l[i + 2] + l[i + 4] * L.at[0], y = rideY(x / M, z / M) + 0.25; out.push([x, y, z, l[i + 1] + L.at[1] - y, L.light]); } return out;
}
// Totéž pro blok krajiny, počítá se znovu jen po jeho přestavbě nebo se změnou doby.
export function chunkLights(c) { const key = c.lver + ':' + lampEra(); if (c.lkey !== key) { c.lkey = key; c.lights = lights(c.lamps || []); } return c.lights; }
// Paty lamp ve výřezu: x, y, z, směr k ulici (dva údaje) za sebou.
export function lampList(x0, y0, x1, y1) {
  const out = []; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (state.road[y][x] !== 2) continue; const d = lampAt(x, y); if (!d) continue; const fx = x + 0.5 + d[0] * SIDE / M, fy = y + 0.5 + d[1] * SIDE / M; out.push(fx * M, groundY(fx, fy), fy * M, -d[0], -d[1]); } return out;
}

// ---------- kreslení ----------
const heads = LAMPS.map(l => new MeshLambertMaterial({ color: l.glass, emissive: new Color(l.light), emissiveIntensity: 0 }));
export const lampGlow = v => { for (const m of heads) m.emissiveIntensity = v; };   // 0 = zhasnuto, 1 = svítí
export class Lamps {
  constructor(group, mat) { this.group = group; this.mat = mat; this.era = -1; this.key = 0; this.x = this.z = 1e9; this.count = 0; }
  make(cap) { for (const m of this.mesh || []) { this.group.remove(m); m.dispose(); } if (this.era !== this.geoEra) { for (const g of this.geos || []) g.dispose(); this.geos = [geo(LAMPS[this.era].post), geo(LAMPS[this.era].head)]; this.geoEra = this.era; } this.mesh = this.geos.map((g, i) => { const m = new InstancedMesh(g, i ? heads[this.era] : this.mat, cap); m.instanceMatrix.setUsage(DynamicDrawUsage); m.frustumCulled = false; m.matrixAutoUpdate = false; m.count = 0; this.group.add(m); return m; }); this.mesh[1].instanceMatrix = this.mesh[0].instanceMatrix; }
  // chunks = bloky krajiny (mají lamps, lver a vzdálenost d), far = kam až se lampy kreslí. Skládá se jen po pár metrech pohybu nebo po změně.
  frame(chunks, cam, far, shadow) {
    const p = cam.position, era = lampEra(); let key = far * 7 + era, n = 0; if (this.mesh) this.mesh[0].castShadow = shadow; for (const c of chunks) if (c.d < far && c.lamps && c.lamps.length) { n += c.lamps.length / 5; key = Math.imul(key, 31) + c.i * 64 + c.j + c.lver * 4099 | 0; }
    if (key === this.key && Math.hypot(p.x - this.x, p.z - this.z) < 10) return; this.key = key; this.x = p.x; this.z = p.z;
    if (era !== this.era || n > this.cap) { this.era = era; this.cap = Math.max(64, n * 1.5 | 0); this.make(this.cap); } const a = this.mesh[0].instanceMatrix.array; let k = 0;
    for (const c of chunks) if (c.d < far && c.lamps) { const l = c.lamps; for (let i = 0; i < l.length; i += 5) { const x = l[i], z = l[i + 2]; if ((x - p.x) ** 2 + (z - p.z) ** 2 > far * far) continue; const o = k++ * 16, u = l[i + 3], w = l[i + 4]; a.fill(0, o, o + 16); a[o] = u; a[o + 2] = w; a[o + 5] = 1; a[o + 8] = -w; a[o + 10] = u; a[o + 12] = x; a[o + 13] = l[i + 1]; a[o + 14] = z; a[o + 15] = 1; } }
    this.count = k; for (const m of this.mesh) { m.count = k; m.visible = k > 0; } this.mesh[0].instanceMatrix.needsUpdate = true;
  }
}
