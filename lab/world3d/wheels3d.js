// Točící se kola: každý vrchol kola nese střed otáčení a poloměr (atribut whl), každá instance ujetou dráhu v metrech (atribut roll) a otočení spočítá grafický čip.
// Žádné volání kreslení ani síť navíc. Kola se poznají sama: díl wheel() v jednoduchých modelech (src/cab3d.js) a skupina „kolo“ v podrobných (lab/models/road.js).
import { InstancedBufferAttribute, DynamicDrawUsage } from '../vendor/three.min.js';
import { TILE_M } from '../../src/config.js';
import { FINE } from './buf.js';

export const WHEEL_FAR = 150;   // m; dál se dráha do grafiky neposílá a kola stojí
// whl = [střed x, střed y, 1 / poloměr, druh]: druh 0 = nic, 1 = kolo, 2 = konec ojnice (jen vodorovný pohyb), 3 = ojnice a spojnice (celý kruh); u ojnic jsou x a y poloha čepu proti ose. Bez atributu vyjde 0, 0, 0, 1, tedy klid.
// lean = náklon karoserie (rad): x = na pravý bok, y = přídí vzhůru. Kola zůstávají na zemi. Počítá ho Lean níže jen pro auto, které řídí hráč.
export const WHEEL = {
  head: '\nattribute vec4 whl; attribute float roll; attribute vec2 lean;',
  normal: '\nfloat wA = - roll * whl.z; mat2 wR = mat2( cos( wA ), sin( wA ), - sin( wA ), cos( wA ) ); bool isW = whl.z > 0.0 && whl.w < 1.5;\nif ( isW ) objectNormal.xy = wR * objectNormal.xy;',
  vert: '\nif ( isW ) transformed.xy = whl.xy + wR * ( transformed.xy - whl.xy ); else if ( whl.w > 1.5 ) { vec2 wP = wR * whl.xy; transformed.xy += vec2( wP.x, wP.y * ( whl.w - 2.0 ) ); }\nif ( whl.w < 0.5 ) { float lH = transformed.y - 0.55; transformed += vec3( - lH * lean.y, transformed.x * lean.y - transformed.z * lean.x, lH * lean.x ); }',
};
const put = (w, a, b, x, y, r, k) => { for (let i = a; i < b; i++) { w[i * 4] = x; w[i * 4 + 1] = y; w[i * 4 + 2] = 1 / r; w[i * 4 + 3] = k; } };
// Úhel kola o poloměru r po ujetí s metrů (záporný = vpřed ve směru +X); stejný výpočet jako ve shaderu, pro testy.
export const angle = (s, r) => -s / r;

// Kola jednoduchého modelu: volá compile() za každým dílem. from = první vrchol dílu.
export class WheelTags {
  constructor() { this.w = []; this.list = []; }
  // Kolo dostane otvory v disku, jinak by otáčení nebylo vidět.
  part(b, p, from) {
    const f = p.faces.find(q => q.name === 'face'); if (!f) return; const v = f.v, T = TILE_M, cx = (Math.min(...v.map(q => q[0])) + Math.max(...v.map(q => q[0]))) / 2 * T, cy = (Math.min(...v.map(q => q[2])) + Math.max(...v.map(q => q[2]))) / 2 * T, r = Math.max(...v.map(q => Math.hypot(q[0] * T - cx, q[2] * T - cy)));
    const s = f.n[1] < 0 ? -1 : 1; let out = b.pos[from * 3 + 2]; for (let i = from; i < b.n; i++) out = s < 0 ? Math.min(out, b.pos[i * 3 + 2]) : Math.max(out, b.pos[i * 3 + 2]);
    const n = r > 0.6 ? 8 : 3, sec = b.sec; b.sec = FINE; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, d = 6.2832 / n * (r > 0.6 ? 0.34 : 0.2), P = (q, k) => [cx + Math.cos(a + k * d) * r * q, cy + Math.sin(a + k * d) * r * q, out + s * 0.012]; b.poly([P(0.3, -0.7), P(0.6, -1), P(0.6, 1), P(0.3, 0.7)], [0, 0, s], '#1c1c20', 0); } b.sec = sec;
    this.w.push([from, b.n, cx, cy, r, 1]); this.list.push({ x: cx, y: cy, r, z: out, s });
  }
  // Pevná tyč přes hnací kola (parní lokomotiva)? Vrátí hnací nápravy na její straně; compile() ji pak vynechá a rod() postaví pohyblivou.
  isRod(p) { const T = TILE_M, [a0, a1, l0, l1, z0, z1] = p.bb.map(v => v * T); if (a1 - a0 < 2 || l1 - l0 > 0.13 || z1 - z0 > 0.24) return false; const zc = (z0 + z1) / 2, l = (l0 + l1) / 2; return this.axles(a0, a1, l < 0 ? -1 : 1).filter(w => Math.abs(w.y - zc) < 0.15).length > 1 ? { a0, a1, l } : false; }
  axles(a0, a1, s) { return this.list.filter(w => w.r > 0.6 && w.s === s && w.x > a0 - 0.6 && w.x < a1 + 0.6).sort((m, n) => m.x - n.x); }
  rods(b, list) {
    for (const q of list) {
      const s = q.l < 0 ? -1 : 1, W = this.axles(q.a0, q.a1, s);
      const r = W[0].r, k = r * 0.38, px = s > 0 ? k : 0, py = s > 0 ? 0 : k, y = W[0].y, z = W[0].z + s * 0.06, x0 = W[0].x, x1 = W[W.length - 1].x, mid = W[Math.floor(W.length / 2)].x, sec = b.sec; b.sec = FINE;
      const box = (a, c, h, z0, z1, col, kind) => { const i = b.n; b.box(a, c, y - h, y + h, Math.min(z0, z1), Math.max(z0, z1), col, { bottom: true }); for (let j = i; j < b.n; j++) this.w.push([j, j + 1, px, py, r, kind(b.pos[j * 3])]); };
      box(x0 - 0.12, x1 + 0.12, 0.07, z, z + s * 0.05, '#c3c6cc', () => 3); box(mid - 0.12, q.a1 + k + 0.1, 0.08, z + s * 0.06, z + s * 0.11, '#d4d7dc', x => x < (mid + q.a1) / 2 ? 3 : 2);   // spojnice a ojnice ke křižáku
      for (const w of W) { const i = b.n; b.box(w.x + px - 0.09, w.x + px + 0.09, y + py - 0.09, y + py + 0.09, Math.min(w.z, z + s * 0.12), Math.max(w.z, z + s * 0.12), '#9a9da3', { bottom: true }); this.w.push([i, b.n, w.x, w.y, w.r, 1]); } b.sec = sec;
    }
  }
  array(n) { if (!this.w.length) return null; const o = new Float32Array(n * 4); for (const q of this.w) put(o, q[0], q[1], q[2], q[3], q[4], q[5]); return o; }
}
// Ujetá dráha instancí sítě: připojí se ke každé nové síti s koly.
export function rollAttribute(geo, cap) { if (!geo.attributes.whl) return null; const a = new InstancedBufferAttribute(new Float32Array(cap), 1); a.setUsage(DynamicDrawUsage); geo.setAttribute('roll', a); const l = new InstancedBufferAttribute(new Float32Array(cap * 2), 2); l.setUsage(DynamicDrawUsage); geo.setAttribute('lean', l); a.lean = l; return a; }
// Pérování karoserie: tlumená pružina, kterou vychyluje zatáčka (ven z oblouku), plyn (příď nahoru) a brzda (příď dolů), v trávě i hrboly. Krok = 1 krok hry; a → b je minulý a poslední stav pro plynulé dopočítání.
export class Lean {
  constructor() { this.a = [0, 0]; this.b = [0, 0]; this.s = [0, 0]; this.v = 0; this.h = null; this.go = 0; this.live = false; }
  step(v, yaw, rough) {   // v = rychlost (pole za krok, couvání záporné), yaw = směr jízdy (rad)
    const c = (q, m) => Math.max(-m, Math.min(m, q)), turn = this.h === null ? 0 : Math.atan2(Math.sin(yaw - this.h), Math.cos(yaw - this.h)); this.go += Math.abs(v);
    const want = [c(-v * turn * 42, 0.085), c((v - this.v) * 20, 0.05)]; if (rough && v) { const r = Math.min(1, Math.abs(v) / 0.012) * 0.02; want[0] += Math.sin(this.go * 17) * r; want[1] += Math.sin(this.go * 23 + 1) * r; } this.v = v; this.h = yaw;
    for (let i = 0; i < 2; i++) { this.a[i] = this.b[i]; this.s[i] = this.s[i] * 0.7 + (want[i] - this.b[i]) * 0.16; this.b[i] += this.s[i]; } this.live = Math.abs(this.b[0]) + Math.abs(this.b[1]) + Math.abs(this.s[0]) + Math.abs(this.s[1]) > 1e-4;
  }
  at(i, t) { return this.a[i] + (this.b[i] - this.a[i]) * t; }
}
// O kolik metrů popojel vůz mezi dvěma kroky ve směru, kterým míří (couvání je záporné). a, b = pole poloh, o = místo vozu v nich (x, y, z, směr).
export function rolled(a, b, o) { const dx = b[o] - a[o], dz = b[o + 2] - a[o + 2]; if (!dx && !dz) return 0; return dx * Math.cos(b[o + 3]) + dz * Math.sin(b[o + 3]); }
