// Náhled vozidla do depa: 3D model se nakreslí bez grafické karty, přímo do pole bodů (malý softwarový rastr s hloubkou). Běží ve vedlejším vlákně (thumbworker.js), proto nesmí sahat na stránku.
// Vlaky, auta a autobusy mají podrobné modely z lab/models, letadla, vrtulníky a lodě tytéž modely, které jezdí ve 3D světě. Klíče obrázků popisuje src/thumbs.js.
import { Vector3, Matrix3, Matrix4, SRGBColorSpace } from './vendor/three.min.js';
import { LOCO_MODELS } from './car3d.js';
import { buildWagon } from './models/wagons.js';
import { buildTruck } from './models/trucks3d.js';
import { buildBus } from './models/buses3d.js';
import { airModel } from './world3d/aircraft.js';
import { compile } from './world3d/model.js';
import { boatModel } from '../src/ship3d.js';
import { bodyTest, liveryColor } from './models/livery.js';
import { dinghyModel, maglevLoco, pendoCar } from '../src/cabcars.js';
import { BOATS } from '../src/cars.js';
import { CARGO } from '../src/config.js';

const W = 200, H = 100, SS = 3;   // velikost obrázku a zjemnění hran (3×3 body na jeden)
// Trojúhelníky modelu z Three.js: body, normály a barvy 0 až 255.
function ofGroup(root, isBody, own) {
  const pos = [], nor = [], col = [], idx = [], v = new Vector3(), nm = new Matrix3(), m4 = new Matrix4(), c = { r: 0, g: 0, b: 0 }; root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || !o.visible || o.isInstancedMesh && o.geometry.attributes.position.count < 30) return;   // nýty by na malém obrázku stejně nebyly vidět
    const p = o.geometry.attributes.position, n = o.geometry.attributes.normal, q = o.geometry.index, cnt = q ? q.count : p.count, mat = [].concat(o.material)[0]; (isBody && isBody(mat) ? own : mat.color).getRGB(c, SRGBColorSpace);
    const img = mat.map && mat.map.image; if (img && img.getContext) { const d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data; let r = 0, g = 0, b = 0, a = 0; for (let i = 0; i < d.length; i += 52) { const w = d[i + 3]; r += d[i] * w; g += d[i + 1] * w; b += d[i + 2] * w; a += w; } if (a < d.length / 52 * 40) return; c.r = r / a / 255; c.g = g / a / 255; c.b = b / a / 255; }   // tabulka = její průměrná barva; skoro průhledné nápisy se vynechají
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      m4.copy(o.matrixWorld); if (o.isInstancedMesh) { const i4 = new Matrix4(); o.getMatrixAt(k, i4); m4.multiply(i4); } nm.getNormalMatrix(m4); const base = pos.length / 3;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m4); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r * 255, c.g * 255, c.b * 255); }
      for (let i = 0; i < cnt; i++) idx.push(base + (q ? q.getX(i) : i));
    }
  }); return { pos, nor, col, idx };
}
// Trojúhelníky modelu hry (cab3d.js) přes převod 3D světa.
function ofParts(model) { const t = compile(model, { kind: 'car' }), col = [], nor = []; for (let i = 0; i < t.n; i++) { col.push(t.col[i * 4], t.col[i * 4 + 1], t.col[i * 4 + 2]); nor.push(t.nor[i * 4] / 127, t.nor[i * 4 + 1] / 127, t.nor[i * 4 + 2] / 127); } return { pos: t.pos, nor, col, idx: [...t.idx[1], ...t.idx[2]] }; }
// Nosný rotor a vrtule kreslí ve světě zvláštní díl (Spinners), do obrázku se přidají jako tenké listy.
function blades(g, spin) {
  for (const s of spin || []) { const n = s.dir === 'u' ? s.n : 2, w = s.dir === 'u' ? 0.2 : 0.14; for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + 0.5, c = Math.cos(a), q = Math.sin(a), at = (r, o) => { const x = c * r - q * o, y = q * r + c * o; return s.dir === 'u' ? [s.a + x, s.u, s.l + y] : s.dir === 'a' ? [s.a, s.u + y, s.l + x] : [s.a + x, s.u + y, s.l]; }, b = g.pos.length / 3 | 0, P = [at(0, -w), at(s.r, -w), at(s.r, w), at(0, w)]; g.pos = [...g.pos, ...P.flat()]; for (let j = 0; j < 4; j++) { g.nor.push(0, 1, 0); g.col.push(70, 75, 82); } g.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); } } return g;
}
function shape(key) {
  const [id, cargo] = key.slice(1).split('.'), look = CARGO[cargo || id] || CARGO.wood;
  switch (key[0]) {
    case 'L': return LOCO_MODELS[id] ? ofGroup(LOCO_MODELS[id]().group) : ofParts(id === '14' ? pendoCar(1) : maglevLoco());
    case 'W': return ofGroup(buildWagon(id, 1, look).group);
    case 'T': return ofGroup(buildTruck(id, cargo, cargo === 'mail' ? 0 : 1, look).group);
    case 'B': return ofGroup(buildBus(id).group);
    case 'C': { const b = BOATS.find(q => q.id === id); return b ? ofParts(dinghyModel(b, '#' + cargo)) : ofGroup(buildBus(id).group, bodyTest(id), liveryColor('#' + cargo)); }   // auto a loďka z garáže v barvě hráče
    case 'S': return ofParts(boatModel({ model: id, type: cargo === 'pax' ? 'bus' : 'truck', cargo, load: 1e6, ship: true }));
    default: { const m = airModel({ model: id, heli: key[0] === 'H' }); return blades(ofParts(m), m.spin); }
  }
}
// Pohled zboku a trochu shora, příď doleva (jako v sestavě vlaku: lokomotiva vlevo, vagóny za ní). Vrací { px, w, h } oříznuté na vozidlo.
export function thumbOf(key) {
  const g = shape(key), air = 'AH'.includes(key[0]), yaw = Math.PI + (air ? 0.75 : 0.5), tilt = air ? 0.42 : 0.3, cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), n = g.pos.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n), L = new Float32Array(n);
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const lx = -0.35, ly = 0.75, lz = 0.56;   // světlo zleva shora od diváka
  for (let i = 0; i < n; i++) {
    const a = g.pos[i * 3], u = g.pos[i * 3 + 1], l = g.pos[i * 3 + 2], x = a * cy + l * sy, d = -a * sy + l * cy; X[i] = x; Y[i] = -(u * ct - d * st); Z[i] = d * ct + u * st;
    const na = g.nor[i * 3], nu = g.nor[i * 3 + 1], nl = g.nor[i * 3 + 2], nx = na * cy + nl * sy, nd = -na * sy + nl * cy; L[i] = 0.72 + 0.62 * Math.max(0, nx * lx + nu * ly + nd * lz) + 0.12 * nu; if (X[i] < x0) x0 = X[i]; if (X[i] > x1) x1 = X[i]; if (Y[i] < y0) y0 = Y[i]; if (Y[i] > y1) y1 = Y[i];
  }
  const s = Math.min((W - 2) / (x1 - x0), (H - 2) / (y1 - y0)), w = Math.ceil((x1 - x0) * s) + 2, h = Math.ceil((y1 - y0) * s) + 2, BW = w * SS, BH = h * SS, k = s * SS, zb = new Float32Array(BW * BH).fill(-1e9), out = new Uint8ClampedArray(BW * BH * 3);
  for (let i = 0; i < n; i++) { X[i] = (X[i] - x0) * k + SS; Y[i] = (Y[i] - y0) * k + SS; }
  for (let i = 0; i < g.idx.length; i += 3) {
    const a = g.idx[i], b = g.idx[i + 1], c = g.idx[i + 2], ar = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]); if (Math.abs(ar) < 1e-6) continue;
    const xa = Math.max(0, Math.floor(Math.min(X[a], X[b], X[c]))), xb = Math.min(BW - 1, Math.ceil(Math.max(X[a], X[b], X[c]))), ya = Math.max(0, Math.floor(Math.min(Y[a], Y[b], Y[c]))), yb = Math.min(BH - 1, Math.ceil(Math.max(Y[a], Y[b], Y[c])));
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const px = x + 0.5, py = y + 0.5, wb = ((px - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (py - Y[a])) / ar, wc = ((X[b] - X[a]) * (py - Y[a]) - (px - X[a]) * (Y[b] - Y[a])) / ar, wa = 1 - wb - wc; if (wa < -1e-4 || wb < -1e-4 || wc < -1e-4) continue;
      const z = Z[a] * wa + Z[b] * wb + Z[c] * wc, o = y * BW + x; if (z <= zb[o]) continue; zb[o] = z; const li = L[a] * wa + L[b] * wb + L[c] * wc; for (let q = 0; q < 3; q++) out[o * 3 + q] = (g.col[a * 3 + q] * wa + g.col[b * 3 + q] * wb + g.col[c * 3 + q] * wc) * li + 10;
    }
  }
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let r = 0, gg = 0, b = 0, m = 0; for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) { const o = (y * SS + j) * BW + x * SS + i; if (zb[o] < -1e8) continue; m++; r += out[o * 3]; gg += out[o * 3 + 1]; b += out[o * 3 + 2]; } if (!m) continue; const q = (y * w + x) * 4; px[q] = r / m; px[q + 1] = gg / m; px[q + 2] = b / m; px[q + 3] = m / SS / SS * 255; }
  return { px, w, h };
}
