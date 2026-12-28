// Podrobné modely aut a autobusů (lab/models) pro 3D krajinu. Zblízka se kreslí ony, z dálky jednoduchý model z pohledu z kabiny (cabcars.js).
// Podrobný model staví vedlejší vlákno (roadworker.js); když ho prohlížeč neumí, postaví se tady. Za ním v téže síti leží i jednoduchý, ze kterého se počítá stín.
import { BufferGeometry, BufferAttribute } from '../vendor/three.min.js';
import { modelOf, haul } from '../../src/trucks.js';
import { firmPaint } from '../../src/hq.js';
import { carPaint } from '../../src/garage.js';
import { onGas } from '../../src/valka.js';
import { roadArrays, TRUCK_LEN, BUS_LEN } from './roadparts.js';
import { LAY } from './tex.js';

const specs = new Map(), waiting = new Map(); let worker, serial = 0;
export const roadStats = { worker: 0, main: 0 };   // kolik modelů postavilo které vlákno (pro testy)
// Popis podoby auta k (stejná podoba = stejný objekt), nebo null, když typ podrobný model nemá.
export function roadSpec(k) {
  const id = modelOf(k).id, truck = !!TRUCK_LEN[id]; if (!truck && !BUS_LEN[id]) return null;
  const hl = haul(k), cargo = truck ? hl.cargo || 'wood' : '', full = !truck || cargo === 'mail' ? 0 : Math.ceil(Math.min(1, hl.load / (hl.cap || 20)) * 3) / 3, paint = k.fun ? carPaint(k.model) : cargo === 'mail' ? null : firmPaint(k), gas = onGas(k), key = id + cargo + full.toFixed(1) + (paint || '') + (gas ? 'g' : '');
  let s = specs.get(key); if (!s) specs.set(key, s = { id, truck, cargo, full, paint, gas, part: null, asked: false }); return s;
}
function start() {
  try { worker = new Worker(new URL('./roadworker.js', import.meta.url), { type: 'module' }); } catch (e) { worker = null; return; }
  worker.onmessage = e => { const s = waiting.get(e.data.n); waiting.delete(e.data.n); if (!s) return; if (e.data.part) { s.part = e.data.part; roadStats.worker++; } else s.local = true; };
  worker.onerror = () => { worker = null; for (const s of waiting.values()) s.local = true; waiting.clear(); };
}
const arrays = g => ({ pos: g.attributes.position.array, nor: g.attributes.normal.array, col: g.attributes.color.array, idx: g.index.array });
// Řekne si o podrobný model. far = síť jednoduchého modelu. Vrací true, až je hotový.
export function roadReady(s, far) {
  if (s.part) return true; if (s.local) { s.part = roadArrays(s, arrays(far)); roadStats.main++; return true; } if (s.asked) return false;
  if (worker === undefined) start(); s.asked = true; if (!worker) { s.local = true; return false; }
  waiting.set(++serial, s); worker.postMessage({ n: serial, spec: { id: s.id, truck: s.truck, cargo: s.cargo, full: s.full, paint: s.paint, gas: s.gas }, far: arrays(far) }); return false;
}
// far = síť jednoduchého modelu (toGeometry). Vrací společnou síť; userData.part = [0, jednoduchý, podrobný], kreslí se podrobná část, stín vrhá jednoduchá. userData.lo = tatáž síť pro dálku (jen jednoduchá část).
export function roadGeometry(spec, far) {
  const p = spec.part, b0 = far.attributes.position.count, n = p.pos.length / 3, g = new BufferGeometry(); spec.part = null; spec.asked = false; spec.local = false;   // čísla už má síť; po jejím zahození se model postaví znovu
  const join = (name, more, T, size, norm) => { const a = far.attributes[name].array, r = new T(a.length + n * size); r.set(a); if (more) r.set(more, a.length); g.setAttribute(name, new BufferAttribute(r, size, norm)); return r; }, lo = new BufferGeometry();
  join('position', p.pos, Float32Array, 3); join('normal', p.nor, Int8Array, 4, true); join('color', p.col, Uint8Array, 4, true).set(p.far); join('whl', p.whl, Float32Array, 4); const u = join('uvl', null, Float32Array, 3); for (let i = b0 * 3 + 2; i < u.length; i += 3) u[i] = LAY.plain;
  const f = far.index.array, I = new (b0 + n < 65536 ? Uint16Array : Uint32Array)(f.length + p.idx.length); I.set(f); for (let i = 0; i < p.idx.length; i++) I[f.length + i] = p.idx[i] + b0;
  g.setIndex(new BufferAttribute(I, 1)); g.userData.part = [0, f.length, p.idx.length]; g.computeBoundingSphere(); for (const k in g.attributes) lo.setAttribute(k, g.attributes[k]); lo.setIndex(g.index); lo.boundingSphere = g.boundingSphere; lo.setDrawRange(0, f.length); g.setDrawRange(f.length, p.idx.length); g.userData.lo = lo; return g;
}
