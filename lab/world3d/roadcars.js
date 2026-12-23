// Podrobné modely aut a autobusů (lab/models) pro 3D krajinu. Zblízka se kreslí ony, z dálky jednoduchý model z pohledu z kabiny (cabcars.js).
// Obě podoby jsou v jedné síti: nejdřív trojúhelníky jednoduchého modelu, za nimi podrobného; podle vzdálenosti se kreslí jen jedna část.
import { BufferGeometry, BufferAttribute, Vector3, Matrix3, SRGBColorSpace } from '../vendor/three.min.js';
import { CARGO } from '../../src/config.js';
import { modelOf, capOf } from '../../src/trucks.js';
import { buildTruck, TRUCK_LEN } from '../models/trucks3d.js';
import { buildBus, BUS_LEN } from '../models/buses3d.js';
import { LAY } from './tex.js';

const specs = new Map();
// Popis podoby auta k (stejná podoba = stejný objekt), nebo null, když typ podrobný model nemá.
export function roadSpec(k) {
  const id = modelOf(k).id, truck = !!TRUCK_LEN[id]; if (!truck && !BUS_LEN[id]) return null;
  const cargo = truck ? k.cargo || 'wood' : '', full = !truck || cargo === 'mail' ? 0 : Math.ceil(Math.min(1, (k.load || 0) / (capOf(k) || 20)) * 3) / 3, key = id + cargo + full.toFixed(1);
  let s = specs.get(key); if (!s) specs.set(key, s = { make: () => truck ? buildTruck(id, cargo, full, CARGO[cargo] || CARGO.wood) : buildBus(id) }); return s;
}
// far = síť jednoduchého modelu (toGeometry). Vrací společnou síť; userData.part = [0, jednoduchý, podrobný], userData.swap = kreslí se buď jeden, nebo druhý.
export function roadGeometry(spec, far) {
  const root = spec.make().group; root.updateMatrixWorld(true); const pos = [], nor = [], col = [], idx = [], v = new Vector3(), nm = new Matrix3(), c = { r: 0, g: 0, b: 0 }, b0 = far.attributes.position.count;
  root.traverse(o => {
    if (!o.isMesh) return; const p = o.geometry.attributes.position, n = o.geometry.attributes.normal, base = b0 + pos.length / 3, q = o.geometry.index, cnt = q ? q.count : p.count, flip = o.matrixWorld.determinant() < 0; nm.getNormalMatrix(o.matrixWorld); o.material.color.getRGB(c, SRGBColorSpace);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x * 127, v.y * 127, v.z * 127, 0); col.push(c.r * 255, c.g * 255, c.b * 255, 255); }
    for (let i = 0; i < cnt; i += 3) { const a = q ? q.getX(i) : i, b = q ? q.getX(i + 1) : i + 1, d = q ? q.getX(i + 2) : i + 2; idx.push(base + a, base + (flip ? d : b), base + (flip ? b : d)); } o.geometry.dispose();
  });
  const n = pos.length / 3, g = new BufferGeometry(), join = (name, more, T, size, norm) => { const a = far.attributes[name].array, r = new T(a.length + n * size); r.set(a); if (more) r.set(more, a.length); g.setAttribute(name, new BufferAttribute(r, size, norm)); return r; };
  join('position', pos, Float32Array, 3); join('normal', nor, Int8Array, 4, true); join('color', col, Uint8Array, 4, true); const u = join('uvl', null, Float32Array, 3); for (let i = b0 * 3 + 2; i < u.length; i += 3) u[i] = LAY.plain;
  const f = far.index.array, I = new (b0 + n < 65536 ? Uint16Array : Uint32Array)(f.length + idx.length); I.set(f); I.set(idx, f.length); g.setIndex(new BufferAttribute(I, 1)); g.userData.part = [0, f.length, idx.length]; g.userData.swap = true; g.computeBoundingSphere(); far.dispose(); return g;
}
