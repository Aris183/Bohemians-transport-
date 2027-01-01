// Lidé na zastávkách a nádražích: kolik jich čeká, tolik postaviček tam zhruba stojí (nejvýš osm na zastávku). Oblečení podle doby a ročního období. Jen zblízka;
// všichni v okolí kamery jsou jedna síť (jedno volání kreslení), skládá se znovu, jen když se změní počty nebo se kamera posune.
import { Mesh } from '../vendor/three.min.js';
import { B } from '../../src/config.js';
import { state } from '../../src/state.js';
import { yearOf } from '../../src/eras.js';
import { waitingTotal } from '../../src/passengers.js';
import { clothesNow } from '../../src/seasons.js';
import { Buf } from './buf.js';
import { loft } from './loft.js';
import { M, groundY, hash, roadArms } from './land.js';
import { seeOf } from '../../src/seethrough.js';

const LIMIT = 60, work = new Buf(4096), md = new Map(), Q = Math.PI / 2;
export const ages = y => y < 1920 ? 0 : y < 1950 ? 1 : y < 1990 ? 2 : 3;
export const crowd = n => n < 1 ? 0 : n < 3 ? 1 : n < 7 ? 2 : n < 13 ? 3 : n < 21 ? 4 : n < 36 ? 5 : n < 61 ? 6 : n < 101 ? 7 : 8;   // cestující → postavičky
const HAIR = ['#4a3020', '#1f1b1a', '#8a6236', '#b9b4aa', '#6b3f24'], LEG = [['#2d2a2a', '#3a342e', '#4a443c'], ['#3b3a3c', '#4a4238', '#2f3440'], ['#3c4048', '#54483a', '#2e3a52'], ['#33496e', '#2a2c33', '#5a6270']], COAT = '#e6e6e6', SKIN = '#e2b592';
const COL = [['#4a4038', '#2f2f33', '#5a4632', '#3f4a3c', '#6a2f2a', '#51505a'], ['#6a5a48', '#3f4654', '#7a6a50', '#59382f', '#4c5a48', '#8a8274'], ['#8a5a3a', '#3f6a8a', '#a8453a', '#6f7a48', '#c2a25a', '#5a5e6a', '#d8cfba'], ['#c2382e', '#2f5fa0', '#30343a', '#3f8a5a', '#d8892e', '#e3e0d8', '#7a4a8a', '#5a7f9a']];
const LIGHT = ['#f0ece0', '#d9b0a0', '#a9c4d6', '#e8d08a', '#b9cfa0', '#e6e0d6'];   // letní košile a šaty
// Postava 1,75 m, čelem k +X. kind 0 muž, 1 žena, 2 muž s kufříkem nebo batohem, 3 dítě; sn 0 léto, 1 jaro a podzim, 2 zima. Kabát je světlý, barvu dostane až při vložení.
function person(kind, v, era, sn) {
  const b = work.reset(), tint = [], hue = HAIR[(v * 3 + kind) % 5], leg = LEG[era][(v + kind) % 3], woman = kind === 1, both = f => { for (const s of [-1, 1]) f(s); }, coat = f => { const i = b.n; f(); for (let k = i; k < b.n; k++) tint[k] = 1; };
  const skirt = woman && (era < 3 || sn === 0 && v % 2), hem = sn === 2 ? [0.4, 0.5, 0.55, 0.78][era] : sn === 1 ? [0.55, 0.7, 0.8, 0.88][era] : 0.92, shoe = era === 3 && v % 2 ? '#e4e2dc' : '#2a2422';
  both(s => { const z = s * 0.09, c = skirt ? era < 1 ? leg : sn === 2 ? '#5a4a44' : '#d8a888' : leg; loft(b, [[0, 0.9, z, 0.1, 0.09], [0.012, 0.48, z, 0.068, 0.062], [-0.01, 0.07, z, 0.05, 0.048]], 5, c, { cap: 0 }); b.box(-0.08, 0.17, 0, 0.09, z - 0.045, z + 0.045, shoe); });
  if (skirt) { const low = [0.1, 0.42, 0.5, 0.55][era]; const f = () => loft(b, [[0, low, 0, era < 1 ? 0.27 : 0.2, era < 1 ? 0.28 : 0.23], [0, 0.95, 0, 0.13, 0.16]], 7, sn === 0 ? COAT : leg, { cap: 0 }); sn === 0 ? coat(f) : f(); }
  const w = woman ? 0.88 : 1, fat = sn === 2 ? 1.12 : 1; coat(() => {
    loft(b, [[0, hem, 0, 0.165 * fat, 0.19 * fat], [0, 1.02, 0, 0.13 * fat, (woman ? 0.145 : 0.17) * fat], [0.015, 1.27, 0, 0.145 * fat, 0.2 * w * fat], [0, 1.43, 0, 0.105, 0.195 * w], [0, 1.5, 0, 0.055, 0.07]], 7, COAT, { cap: 1 });
    both(s => loft(b, [[0, 1.45, s * 0.185 * w, 0.05, 0.045], [-0.01, 1.36, s * 0.225 * w, 0.056 * fat, 0.052], [-0.02, 1.13, s * 0.25 * w, 0.046 * fat, 0.044]], 5, COAT, { cap: 1 }));
    if (sn) both(s => loft(b, [[-0.02, 1.13, s * 0.25 * w, 0.046 * fat, 0.044], [0.06, 0.88, s * 0.24 * w, 0.038, 0.036]], 5, COAT, { cap: 0 })); });
  if (!sn) both(s => loft(b, [[-0.02, 1.13, s * 0.25 * w, 0.04, 0.036], [0.06, 0.88, s * 0.24 * w, 0.028, 0.026]], 5, SKIN, { cap: 0 })); both(s => loft(b, [[0.06, 0.88, s * 0.24 * w, 0.032, 0.03], [0.085, 0.78, s * 0.24 * w, 0.03, 0.02]], 4, sn === 2 ? '#3a3230' : SKIN, { cap: 2 }));
  loft(b, [[0, 1.46, 0, 0.055, 0.055], [0.012, 1.56, 0, 0.052, 0.05]], 5, SKIN, { cap: 0 }); const hat = era === 0 ? 1 : era === 1 ? (v % 3 ? 1 : 0) : sn === 2 ? 2 : 0, back = woman ? 0.15 : -0.1;
  loft(b, [[0.03, 1.52, 0, 0.05, 0.045], [0.022, 1.57, 0, 0.088, 0.068], [0.012, 1.66, 0, 0.103, 0.082], [0, 1.735, 0, 0.09, 0.075], [-0.005, 1.765, 0, 0.045, 0.04]], 8, (i, j) => i > 2 || Math.cos((j + 1) / 8 * Math.PI * 2) > back ? hue : SKIN);
  if (woman && (v % 2 || era < 2)) loft(b, era < 2 ? [[-0.09, 1.6, 0, 0.03, 0.04], [-0.13, 1.63, 0, 0.055, 0.06], [-0.12, 1.69, 0, 0.03, 0.03]] : [[-0.05, 1.7, 0, 0.07, 0.085], [-0.07, 1.5, 0, 0.05, 0.09], [-0.07, 1.42, 0, 0.03, 0.07]], 5, hue);
  if (hat === 1) { const c = woman ? leg : v % 2 ? '#2f2a28' : '#5a4a3a', f = kind === 2 || kind === 3 ? 0.13 : woman && era === 0 ? 0.23 : 0.165; loft(b, [[0.015, 1.7, 0, f, f * 0.92], [0.01, 1.725, 0, f, f * 0.92], [0, 1.73, 0, 0.1, 0.09], [0, 1.83, 0, 0.088, 0.078]], 8, c, { cap: 2 }); }
  if (hat === 2) loft(b, [[0.012, 1.66, 0, 0.113, 0.093], [0, 1.74, 0, 0.106, 0.09], [-0.01, 1.8, 0, 0.055, 0.05]], 7, ['#a8322c', '#3a4a6a', '#e3dccb', '#4a6a4a'][v % 4], { cap: 2 });
  if (sn === 2) loft(b, [[0.005, 1.46, 0, 0.1, 0.1], [0.01, 1.51, 0, 0.1, 0.095], [0.01, 1.55, 0, 0.075, 0.07]], 6, ['#b0392f', '#d8cfb8', '#37598a'][v % 3], { cap: 0 });
  if (kind === 2) { if (era === 3) loft(b, [[-0.17, 1.02, 0, 0.05, 0.1], [-0.21, 1.1, 0, 0.09, 0.14], [-0.2, 1.32, 0, 0.08, 0.13], [-0.16, 1.42, 0, 0.03, 0.08]], 6, ['#2f3a4a', '#7a3a30'][v % 2]); else b.box(-0.17, 0.25, 0.42, 0.72, 0.21, 0.31, ['#6a4a30', '#8a6a48'][v % 2], { bottom: true }); } else if (woman && v !== 1) b.box(0, 0.22, 0.52, 0.74, -0.3, -0.21, ['#7a3a30', '#3a3a40', '#b08a4a'][v % 3], { bottom: true });
  const n = b.n; for (let i = 0; i < n; i++) tint[i] = tint[i] || 0; return { n, pos: b.pos.slice(0, n * 3), nor: b.nor.slice(0, n * 4), col: b.col.slice(0, n * 4), uvl: b.uvl.slice(0, n * 3), idx: [null, b.idx[1].slice(0, b.ni[1])], tint };
}
export const personModel = (kind, v, era, sn) => { const k = kind * 1000 + v * 100 + era * 10 + sn; let m = md.get(k); if (!m) md.set(k, m = person(kind, v, era, sn)); return m; };
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 230);

// Kde se na zastávce čeká: [podél, napříč] v souřadnicích modelu zastávky nebo nástupiště (cabtown.js)
const ROAD = [[1.9, 3.95], [-0.7, 4.1], [2.8, 4.5], [-2.3, 4.05], [0.5, 4.3], [-3.4, 3.85], [1.2, 3.6], [-1.5, 3.65]];
// Všechna místa zastávky: { x, z, a = kam se kouká, y }
export function places(st) {
  const out = [], yx = st.axis === 'y', put = (cx, cz, ang, a, l, h, g) => { const c = Math.cos(ang), s = Math.sin(ang); out.push({ x: cx + a * c - l * s, z: cz + a * s + l * c, y: g + h, a: ang - Q }); }, g = groundY(st.x + 0.5, st.y + 0.5);
  if (st.rail) { const len = st.len || 1, n = Math.min(2, st.tracks || 1), L = len * M; for (let k = 0; k < 8; k++) { const i = k % n, odd = i % 2 === 1, ang = yx ? (odd ? Q : -Q) : odd ? Math.PI : 0, a = ((k >> (n - 1)) + 0.5) / (8 / n) * Math.min(L - 3, 16) - Math.min(L - 3, 16) / 2 + (hash(st.id + k, 5) - 0.5) * 1.2; put((yx ? st.x + i + 0.5 : st.x + len / 2) * M, (yx ? st.y + len / 2 : st.y + i + 0.5) * M, ang, a, 4.45 + hash(k, st.id) * 0.8, 0.55, g); } return out.sort((p, q) => hash(p.x * 9 | 0, p.z * 9 | 0) - hash(q.x * 9 | 0, q.z * 9 | 0)); }
  const X = (st.x + 0.5) * M, Z = (st.y + 0.5) * M, two = state.bld[st.y][st.x] === B.STOP, d = two ? null : roadArms(st.x, st.y)[0] || [0, 1], base = two ? (yx ? Q : 0) : Math.atan2(d[0], -d[1]); for (let k = 0; k < 8; k++) { const q = ROAD[two ? k >> 1 : k]; put(X, Z, base + (two && k & 1 ? Math.PI : 0), q[0] * (two && k & 1 ? -0.9 : 1), q[1], 0.18, g); } return out;
}
const takes = st => (st.kind === 'pax' || st.pax || st.kind === 'rail') && !st.air && !st.heli && !st.port;
export class People {
  constructor(scene, mat) { this.mesh = new Mesh(new Buf(64).geometry(), mat); this.mesh.visible = false; this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.receiveShadow = true; scene.add(this.mesh); this.buf = new Buf(8192); this.key = ''; this.acc = 9; this.n = 0; }
  frame(dt, cam, q, ver) {
    if ((this.acc += dt) < 0.4) return; this.acc = 0; const p = cam.position, e = cam.matrixWorld.elements, R = (q.life || 60) * 0.9, L = Math.hypot(e[8], e[10]) || 1, cx = p.x - e[8] / L * R * 0.45, cz = p.z - e[10] / L * R * 0.45, list = []; this.mesh.castShadow = q.shadow > 0;
    if (p.y < R * 1.1 && !seeOf('stations')) for (const st of state.stations) { if (!takes(st)) continue; const d = Math.hypot((st.x + 0.5) * M - cx, (st.y + 0.5) * M - cz); if (d > R) continue; const n = crowd(waitingTotal(st, 'pax')); if (n) list.push([d, st, n]); }
    list.sort((a, b) => a[0] - b[0]); const era = ages(yearOf(state.day, state.startYear)), sn = clothesNow(), key = list.length ? [era, sn, ver, ...list.map(o => o[1].id + '.' + o[2]).sort()].join() : ''; if (key === this.key) return; this.key = key;
    const b = this.buf.reset(); let left = LIMIT; this.n = 0; for (const [, st, n] of list) { const at = places(st), m = Math.min(n, left); left -= m; for (let k = 0; k < m; k++) this.add(b, at[k], st.id * 8 + k, era, sn); this.n += m; }
    this.mesh.visible = this.n > 0; if (this.n) { this.mesh.geometry.dispose(); this.mesh.geometry = b.geometry(); }
  }
  add(b, o, id, era, sn) {
    const h = hash(id * 7 + 3, id + 11), g = hash(id, 77), kind = h < 0.36 ? 0 : h < 0.74 ? 1 : h < 0.9 ? 2 : 3, m = personModel(kind, Math.floor(g * 4), era, sn), list = sn ? COL[era] : LIGHT, size = kind === 3 ? 0.72 : 1.02 + g * 0.1 - (kind === 1 ? 0.06 : 0), i0 = b.n; b.model(m, 0, 0, 0, o.a + (g - 0.5) * 1.9, rgb(list[Math.floor(hash(id, 5) * list.length)])); for (let i = i0 * 3; i < b.n * 3; i += 3) { b.pos[i] = b.pos[i] * size + o.x; b.pos[i + 1] = b.pos[i + 1] * size + o.y; b.pos[i + 2] = b.pos[i + 2] * size + o.z; }
  }
}
