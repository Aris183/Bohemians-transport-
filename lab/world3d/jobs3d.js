// Zakázka ve 3D světě: žlutá cesta po silnici od řízeného auta k místu nakládky nebo vykládky a svítící značka nad ním. Jen čte stav (src/jobs.js) a kreslí.
import { Mesh, BufferGeometry, MeshBasicMaterial, CylinderGeometry, DoubleSide } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { bfs } from '../../src/pathfinding.js';
import { isPassable, inMap } from '../../src/world.js';
import { jobSpot } from '../../src/jobs.js';
import { ribbon } from './ops.js';
import { paint } from './tiles.js';
import { M, rideY } from './land.js';

let lines = null, post = null, key = '', wait = 0;
export function initJobs3(scene) {
  const geo = new BufferGeometry(); lines = [[0.6, true], [0.18, false]].map(([a, d], i) => { const m = new Mesh(geo, paint(a, d)); m.frustumCulled = false; m.visible = false; m.renderOrder = 10 + i; scene.add(m); return m; });
  post = new Mesh(new CylinderGeometry(3.2, 3.2, 34, 24, 1, true), new MeshBasicMaterial({ color: '#ffd35a', transparent: true, opacity: 0.28, depthWrite: false, side: DoubleSide, fog: false })); post.visible = false; post.renderOrder = 12; scene.add(post);
}
const near = (x, y) => { for (let r = 0; r < 4; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r && inMap(x + i, y + j) && isPassable(x + i, y + j)) return { x: x + i, y: y + j }; return null; };   // auto mimo silnici: cesta začíná na nejbližší
// k = auto, ve kterém hráč sedí (nebo null). Cesta se hledá znovu, až když auto přejede na jiné pole, nejvýš dvakrát za sekundu.
export function jobs3Frame(dt, now, k) {
  const on = !!(k && k.job && !state.walk); if (!on) { if (key) { key = ''; post.visible = false; for (const m of lines) m.visible = false; } return; }
  const p = jobSpot(k), y = rideY(p.x + 0.5, p.y + 0.5); post.visible = true; post.position.set((p.x + 0.5) * M, y + 17, (p.y + 0.5) * M); post.material.opacity = 0.24 + 0.1 * Math.sin(now / 350);
  if ((wait -= dt) > 0) return; const x0 = Math.round(k.x), y0 = Math.round(k.y), s = x0 + ',' + y0 + '>' + p.x + ',' + p.y; if (s === key) return; key = s; wait = 0.5;
  const a = near(x0, y0), path = a && (a.x === p.x && a.y === p.y ? [] : bfs(a.x, a.y, (x, z) => x === p.x && z === p.y, false)), g = ribbon(path ? [{ ok: true, tiles: [a, ...path] }] : []); for (const m of lines) { m.geometry.dispose(); m.geometry = g; m.visible = !!(path && path.length); }
}
