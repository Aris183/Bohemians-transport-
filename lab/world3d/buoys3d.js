// Bójky na hladině: všechny jedním voláním, zblízka se pohupují. Stav je v src/bojky.js, tvar v src/lodenice3d.js. Také výběr bójky klepnutím (ops.js).
import { DynamicDrawUsage, InstancedMesh, Matrix4, MeshLambertMaterial, Euler, Quaternion, Vector3 } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { buoyModel } from '../../src/lodenice3d.js';
import { project } from './main.js';
import { compile, toGeometry } from './model.js';
import { M, surfaceY } from './land.js';

const NEAR = 700, m4 = new Matrix4(), e = new Euler(), q = new Quaternion(), p = new Vector3(), one = new Vector3(1, 1, 1), P = { x: 0, y: 0, z: 0 }; let mesh = null, scene = null, still = '';
export const initBuoys = s => { scene = s; };
function grow(n) {   // víc bójek, než se vejde: nová, dvojnásobná síť
  const old = mesh, g = old ? old.geometry : toGeometry(compile(buoyModel(), { kind: 'car' })), mat = old ? old.material : new MeshLambertMaterial({ vertexColors: true }); if (old) { scene.remove(old); old.dispose(); }
  mesh = new InstancedMesh(g, mat, Math.max(16, n * 2)); mesh.instanceMatrix.setUsage(DynamicDrawUsage); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.castShadow = true; scene.add(mesh);
}
export function buoysFrame(now, cam) {
  const l = state.buoys; if (!l || !l.length) { if (mesh) mesh.visible = false; still = ''; return; } if (!mesh || mesh.instanceMatrix.count < l.length) { grow(l.length); still = ''; }
  mesh.visible = true; const c = cam.position, bob = !state.paused && l.some(b => Math.hypot(b.x * M - c.x, b.y * M - c.z, c.y) < NEAR), key = bob ? '' : l.map(b => b.x + ',' + b.y).join(); if (key && key === still) return; still = key;   // z dálky a v pauze stojí a nic se nepočítá
  const t = now / 1000; l.forEach((b, i) => { const f = b.id * 1.7; e.set(Math.sin(t * 1.1 + f) * 0.09, 0, Math.cos(t * 0.9 + f * 2) * 0.09); p.set((b.x + 0.5) * M, surfaceY(b.x, b.y) + Math.sin(t * 1.4 + f) * 0.1, (b.y + 0.5) * M); mesh.setMatrixAt(i, m4.compose(p, q.setFromEuler(e), one)); });
  mesh.count = l.length; mesh.instanceMatrix.needsUpdate = true;
}
// Bójka pod prstem (do 34 px), nebo null.
export function buoyUnder(px, py, reach = 34) {
  let best = null; for (const b of state.buoys) { project((b.x + 0.5) * M, surfaceY(b.x, b.y) + 2, (b.y + 0.5) * M, P); const d = Math.hypot(P.x - px, P.y - py); if (P.z < 1 && d < reach) { reach = d; best = b; } } return best;
}
export const buoyInfo = () => mesh && mesh.visible ? mesh.count : 0;   // pro testy
