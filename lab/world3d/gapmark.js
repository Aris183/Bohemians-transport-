// Značka přerušené cesty: vybrané vozidlo nemá cestu, tak na místě, kde silnice nebo kolej chybí, bliká červený kruh. Klepnutí na „📍 Ukázat“ v okně vozidla tam přenese pohled.
import { Mesh, MeshBasicMaterial, RingGeometry, DoubleSide } from '../vendor/three.min.js';
import { TILE_M } from '../../src/config.js';
import { state } from '../../src/state.js';
import { gapNow } from '../../src/routegap.js';
import { groundY } from './land.js';

let ring = null;
export function initGap(scene, see) {
  ring = new Mesh(new RingGeometry(9, 12.5, 32).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#ff4a3a', transparent: true, opacity: 0.9, depthTest: false, side: DoubleSide, fog: false })); ring.renderOrder = 12; ring.visible = false; scene.add(ring);
  document.addEventListener('click', e => { const g = e.target.closest('#ts [data-go], .dsel [data-go]'); if (!g) return; const [x, y] = g.dataset.go.split(',').map(Number); see(x + 0.5, y + 0.5); });
}
export function gapFrame(dist) {
  const k = state.truckSel, g = k && k.out && k.noRoute && !k.co ? gapNow(k) : null; ring.visible = !!g && Date.now() % 1000 < 700; if (!g) return;
  ring.position.set((g.x + 0.5) * TILE_M, groundY(g.x + 0.5, g.y + 0.5) + 1, (g.y + 0.5) * TILE_M); ring.scale.setScalar(Math.max(1, dist / 200));
}
