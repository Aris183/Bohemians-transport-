// Blinkry aut a autobusů: oranžová světla na rozích té strany, kam vozidlo odbočí (src/turnaround.js). Všechna jedním voláním, jen zblízka.
import { InstancedMesh, BoxGeometry, MeshBasicMaterial, Matrix4, DynamicDrawUsage } from '../vendor/three.min.js';
import { turnSide } from '../../src/turnaround.js';
import { lenOf } from '../../src/trucks.js';
const MAX = 240, NEAR = 260, m4 = new Matrix4(), pose = {}; let mesh = null;
export const blinkInfo = () => mesh.count;
export function initBlinkers(scene) { mesh = new InstancedMesh(new BoxGeometry(0.24, 0.24, 0.34), new MeshBasicMaterial({ color: '#ff9a1c' }), MAX); mesh.count = 0; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.instanceMatrix.setUsage(DynamicDrawUsage); scene.add(mesh); }
export function blinkFrame(fleet, now, cam) {
  let n = 0; if (now % 800 < 440) for (const r of fleet.list) {
    if (n > MAX - 3) break; const side = turnSide(r.k); if (!side || r.k === fleet.hide || !fleet.pose(r, now, pose) || Math.hypot(pose.x - cam.x, pose.z - cam.z) > NEAR) continue;
    const L = lenOf(r.k) * 6 - 0.12, w = (r.k.fun ? 0.72 : 1.08) * side, C = Math.cos(pose.yaw), S = Math.sin(pose.yaw); for (const e of [L, -L]) { m4.makeRotationY(-pose.yaw).setPosition(pose.x + C * e - S * w, pose.y + 0.95, pose.z + S * e + C * w); mesh.setMatrixAt(n++, m4); }
  }
  mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = true;
}
