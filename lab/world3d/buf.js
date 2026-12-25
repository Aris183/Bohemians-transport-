// Skládání geometrie: jeden velký pracovní zásobník, do kterého se postupně zapíše celý blok krajiny (terén, cesty, stavby) a nakonec se z něj odřízne hotová síť.
// Tři oddíly trojúhelníků za sebou: 0 = jen z dálky (koruny lesa vcelku), 1 = vždy, 2 = jen zblízka (okna, kolejnice, dráty). Podle vzdálenosti se kreslí jen část sítě, nic se nepřestavuje.
// Souřadnice jsou metry: X = x mapy × 12, Z = y mapy × 12, Y = výška.
import { BufferGeometry, BufferAttribute, Sphere, Vector3 } from '../vendor/three.min.js';
import { LAY, LAY_M } from './tex.js';

export const FAR = 0, BASE = 1, FINE = 2, MID = 3;   // MID = drobné díly domů a památek: kreslí se zblízka i ze střední dálky, z velké už ne
const hexes = new Map();
export const rgb = c => { if (typeof c !== 'string') return c; let v = hexes.get(c); if (!v) { const q = parseInt(c.slice(1), 16); hexes.set(c, v = [(q >> 16) & 255, (q >> 8) & 255, q & 255]); } return v; };

export class Buf {
  constructor(cap = 4096) { this.cap = cap; this.pos = new Float32Array(cap * 3); this.nor = new Int8Array(cap * 4); this.col = new Uint8Array(cap * 4); this.uvl = new Float32Array(cap * 3); this.idx = [0, 1, 2, 3].map(() => new Uint32Array(cap * 2)); this.reset(); }
  // kind = druh stavby pro průhlednost (see3d.js), ukládá se do čtvrté složky barvy
  // tag = přídavek k číslu vrstvy (gridview.js TAG): na zemi a cestách se kreslí mřížka, na stavbách ne
  reset() { this.n = 0; this.ni = [0, 0, 0, 0]; this.sec = BASE; this.tag = 0; this.kind = 0; this.alpha = 255; return this; }   // alpha = číslo plodiny pole (crops.js), 255 = obyčejná barva
  room(k) {
    if (this.n + k <= this.cap) return; this.cap = Math.max(this.cap * 2, this.n + k);
    const g = (a, T, m) => { const b = new T(this.cap * m); b.set(a); return b; };
    this.pos = g(this.pos, Float32Array, 3); this.nor = g(this.nor, Int8Array, 4); this.col = g(this.col, Uint8Array, 4); this.uvl = g(this.uvl, Float32Array, 3);
  }
  v(x, y, z, nx, ny, nz, r, g, b, u, v, l) {
    if (this.n >= this.cap) this.room(1); const i = this.n++, p = i * 3, q = i * 4;
    this.pos[p] = x; this.pos[p + 1] = y; this.pos[p + 2] = z; this.nor[q] = nx * 127; this.nor[q + 1] = ny * 127; this.nor[q + 2] = nz * 127;
    this.col[q] = r < 0 ? 0 : r > 255 ? 255 : r; this.col[q + 1] = g < 0 ? 0 : g > 255 ? 255 : g; this.col[q + 2] = b < 0 ? 0 : b > 255 ? 255 : b; this.col[q + 3] = this.alpha - this.kind; this.uvl[p] = u; this.uvl[p + 1] = v; this.uvl[p + 2] = l + this.tag; return i;
  }
  tri(a, b, c) { const s = this.sec; let n = this.ni[s]; if (n + 3 > this.idx[s].length) { const t = new Uint32Array(this.idx[s].length * 2); t.set(this.idx[s]); this.idx[s] = t; } const q = this.idx[s]; q[n++] = a; q[n++] = b; q[n++] = c; this.ni[s] = n; }
  // Vypuklý mnohoúhelník: P = [[x, y, z], …], normála n (nemusí mít délku 1), barva, vrstva textury. Souřadnice textury se odvodí z polohy (vodorovný směr a výška nebo spád).
  poly(P, n, c, lay = LAY.plain, uv) {
    c = rgb(c); const L = Math.hypot(n[0], n[1], n[2]) || 1, nx = n[0] / L, ny = n[1] / L, nz = n[2] / L, k = 1 / LAY_M[lay], h = Math.hypot(nx, nz), i0 = this.n;
    const tx = h > 0.02 ? nz / h : 1, tz = h > 0.02 ? -nx / h : 0, bx = h > 0.02 ? -nx * ny / h : 0, by = h, bz = h > 0.02 ? -nz * ny / h : 1;   // t = vodorovně po stěně, b = po spádnici
    for (let i = 0; i < P.length; i++) { const p = P[i]; this.v(p[0], p[1], p[2], nx, ny, nz, c[0], c[1], c[2], uv ? uv[i][0] : (p[0] * tx + p[2] * tz) * k, uv ? uv[i][1] : (p[0] * bx + p[1] * by + p[2] * bz) * k, lay); }
    const a = P[0], b = P[1], d = P[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const flip = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz < 0;
    for (let i = 2; i < P.length; i++) if (flip) this.tri(i0, i0 + i, i0 + i - 1); else this.tri(i0, i0 + i - 1, i0 + i);
  }
  // Kvádr podél os mapy.
  box(x0, x1, y0, y1, z0, z1, c, o = {}) {
    const l = o.lay || 0, t = o.top || c, tl = o.topLay ?? l;
    if (!o.noSide) { this.poly([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], c, l); this.poly([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], c, l); this.poly([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], [1, 0, 0], c, l); this.poly([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], c, l); }
    if (!o.noTop) this.poly([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], t, tl);
    if (o.bottom) this.poly([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], c, l);
  }
  // Trám mezi dvěma body (nosníky mostů, stožáry, dráty): w = tloušťka, thin = jen dvě zkřížené plochy (dráty).
  beam(x0, y0, z0, x1, y1, z1, w, c, thin) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz); if (L < 1e-3) return; const h = Math.hypot(dx, dz), r = w / 2;
    let sx, sz; if (h > 0.01 * L) { sx = -dz / h; sz = dx / h; } else { sx = 1; sz = 0; }                        // vodorovně napříč
    const ux = (dy * sz - dz * 0) / L, uy = (dz * sx - dx * sz) / L, uz = (0 - dy * sx) / L;                     // kolmo na trám i na s
    const q = (nx, ny, nz, ax, ay, az, ox, oy, oz) => this.poly([[x0 + ox + ax, y0 + oy + ay, z0 + oz + az], [x1 + ox + ax, y1 + oy + ay, z1 + oz + az], [x1 + ox - ax, y1 + oy - ay, z1 + oz - az], [x0 + ox - ax, y0 + oy - ay, z0 + oz - az]], [nx, ny, nz], c, 0, UV0);
    if (thin) { const s = uy < 0 ? -1 : 1; q(ux * s, uy * s, uz * s, sx * r, 0, sz * r, 0, 0, 0); q(sx, 0, sz, ux * r, uy * r, uz * r, 0, 0, 0); q(-sx, 0, -sz, ux * r, uy * r, uz * r, 0, 0, 0); return; }
    q(ux, uy, uz, sx * r, 0, sz * r, ux * r, uy * r, uz * r); q(-ux, -uy, -uz, sx * r, 0, sz * r, -ux * r, -uy * r, -uz * r); q(sx, 0, sz, ux * r, uy * r, uz * r, sx * r, 0, sz * r); q(-sx, 0, -sz, ux * r, uy * r, uz * r, -sx * r, 0, -sz * r);
  }
  // Pás podél čáry: pts = [[x, y, z, sx, sz, dl, dr], …] (s = jednotkový směr doprava, dl a dr = o kolik na metr stoupá levý a pravý okraj, nepovinné), hw = půlka šířky; v textuře jde u napříč (0 až 1) a v podél (v0 + ujetá délka / délka vzoru).
  strip(pts, hw, c, lay, v0 = 0, hr = hw) {
    c = rgb(c); const k = 1 / LAY_M[lay]; let s = 0, a = -1, b = -1, p = null;
    for (const q of pts) {
      if (p) s += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      const A = this.v(q[0] - q[3] * hw, q[1] + (q[5] || 0) * hw, q[2] - q[4] * hw, 0, 1, 0, c[0], c[1], c[2], 0, v0 + s * k, lay), B = this.v(q[0] + q[3] * hr, q[1] + (q[6] || 0) * hr, q[2] + q[4] * hr, 0, 1, 0, c[0], c[1], c[2], 1, v0 + s * k, lay);
      if (p) { this.tri(a, b, B); this.tri(a, B, A); } a = A; b = B; p = q;
    }
  }
  // Vloží předem připravený model (model.js) natočený kolem svislé osy; tint = násobek barvy stěn.
  model(m, x, y, z, ang, tint, mirror) {
    const c = Math.cos(ang), s = Math.sin(ang), i0 = this.n, n = m.n, w = mirror ? -1 : 1; this.room(n);
    for (let i = 0; i < n; i++) {
      const p = i * 3, q = i * 4, a = m.pos[p], h = m.pos[p + 1], l = m.pos[p + 2] * w, na = m.nor[q] / 127, nl = m.nor[q + 2] / 127 * w, t = tint && m.tint[i] ? tint : ONE;
      this.v(x + a * c - l * s, y + h, z + a * s + l * c, na * c - nl * s, m.nor[q + 1] / 127, na * s + nl * c, m.col[q] * t[0], m.col[q + 1] * t[1], m.col[q + 2] * t[2], m.uvl[p], m.uvl[p + 1], m.uvl[p + 2]);
    }
    const sec = this.sec; for (const k of [BASE, FINE, MID]) { this.sec = k; const d = m.idx[k]; if (!d) continue; if (mirror) for (let i = 0; i < d.length; i += 3) this.tri(i0 + d[i], i0 + d[i + 2], i0 + d[i + 1]); else for (let i = 0; i < d.length; i += 3) this.tri(i0 + d[i], i0 + d[i + 1], i0 + d[i + 2]); } this.sec = sec;
  }
  // Hotová síť. userData.part = počty indexů oddílů (viz hlavička).
  geometry(reuse) {
    const g = reuse || new BufferGeometry(), n = this.n, [a, b, c, m] = this.ni, I = new (n < 65536 ? Uint16Array : Uint32Array)(a + b + m + c);
    I.set(this.idx[0].subarray(0, a), 0); I.set(this.idx[1].subarray(0, b), a); I.set(this.idx[3].subarray(0, m), a + b); I.set(this.idx[2].subarray(0, c), a + b + m);
    g.setAttribute('position', new BufferAttribute(this.pos.slice(0, n * 3), 3)); g.setAttribute('normal', new BufferAttribute(this.nor.slice(0, n * 4), 4, true)); g.setAttribute('color', new BufferAttribute(this.col.slice(0, n * 4), 4, true)); g.setAttribute('uvl', new BufferAttribute(this.uvl.slice(0, n * 3), 3)); g.setIndex(new BufferAttribute(I, 1));
    g.userData.part = [a, b, m + c]; g.userData.mid = m; return bound(g);
  }
}
// Stín ze zjednodušené části sítě: part(g) vrátí [začátek, počet] indexů, které se mají kreslit do mapy stínů. V obraze zůstane síť beze změny.
export function thinShadow(mesh, part) {
  let s = 0, n = 0, on = false;
  mesh.onBeforeShadow = (r, o, cam, light, g) => { const p = part(g); on = !!p; if (!on) return; s = g.drawRange.start; n = g.drawRange.count; g.setDrawRange(p[0], p[1]); };
  mesh.onAfterShadow = (r, o, cam, light, g) => { if (on) g.setDrawRange(s, n); };
}
const ONE = [1, 1, 1], UV0 = [[0, 0], [0, 0], [0, 0], [0, 0]];
function bound(g) {
  const p = g.attributes.position.array, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { const v = p[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  if (!p.length) { lo.fill(0); hi.fill(0); } g.boundingSphere = new Sphere(new Vector3((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2), Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2); g.userData.top = hi[1]; return g;
}
