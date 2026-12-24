// Zvýrazněná pole ležící přesně na terénu (náhled stavby, dosah zastávky, vybraná stavba) a barevný pruh trasy. Jen kreslí, co dostane.
import { Mesh, BufferGeometry, BufferAttribute, MeshBasicMaterial, Color, DoubleSide } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { isRamp } from '../../src/world.js';
import { M, groundY, rideY } from './land.js';

const LIFT = 0.3, U = [0, 1, 1, 0], V = [0, 0, 1, 1], names = new Map(), rgb = c => { let q = names.get(c); if (!q) names.set(c, q = new Color(c)); return q; };
export const paint = (opacity, depthTest) => new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, depthTest, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
export class Tiles {
  // front = krytí na terénu, veil = slabší krytí, které prosvítá i pod domy a lesem; order = pořadí kreslení
  constructor(scene, front, veil, order) {
    this.geo = new BufferGeometry(); this.list = [new Mesh(this.geo, paint(front, true)), new Mesh(this.geo, paint(veil, false))];
    this.list.forEach((m, i) => { m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = order + i; scene.add(m); });
  }
  // tiles = [{ x, y, c: barva, at: vlastní výška (X, Z) v polích → m (mostovka, tunel, nový terén), q: vlastní čtyři rohy [u, v] (šipka) }], inset = mezera mezi poli
  show(tiles, inset = 0.05) {
    const g = this.geo, n = tiles.length; for (const m of this.list) m.visible = n > 0; if (!n) return; let p = g.attributes.position;
    if (!p || p.count < n * 4) {   // zásobník roste po dvojnásobcích; dva trojúhelníky pole mají stejnou úhlopříčku jako terén
      const cap = Math.max(64, 2 ** Math.ceil(Math.log2(n))); g.dispose(); g.setAttribute('position', p = new BufferAttribute(new Float32Array(cap * 12), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(cap * 12), 3)); g.setIndex(new BufferAttribute(new Uint32Array(cap * 6), 1));
    }
    const c = g.attributes.color, I = g.index, y = [0, 0, 0, 0];
    tiles.forEach((t, i) => {
      const at = t.at || (state.bridge[t.y][t.x] || isRamp(t.x, t.y) ? rideY : groundY), col = rgb(t.c), v = i * 4;
      for (let k = 0; k < 4; k++) { const X = t.x + (t.q ? t.q[k][0] : U[k] ? 1 - inset : inset), Z = t.y + (t.q ? t.q[k][1] : V[k] ? 1 - inset : inset); y[k] = at(X, Z); p.setXYZ(v + k, X * M, y[k] + LIFT, Z * M); c.setXYZ(v + k, col.r, col.g, col.b); }
      const o = Math.abs(y[0] - y[2]) > Math.abs(y[1] - y[3]) + 1e-6 ? 1 : 0, q = [0, 1, 2, 0, 2, 3]; for (let k = 0; k < 6; k++) I.setX(i * 6 + k, v + (q[k] + o) % 4);
    });
    p.needsUpdate = c.needsUpdate = I.needsUpdate = true; g.setDrawRange(0, n * 6);
  }
}
