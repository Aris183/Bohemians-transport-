// Hladina kanálů: řeky a jezera kryje jedna velká plocha (sky.js), kanály můžou ležet výš, proto má každé jejich pole vlastní kousek hladiny ze stejného materiálu.
import { Mesh, BufferGeometry, BufferAttribute } from '../vendor/three.min.js';
import { N, NY } from '../../src/config.js';
import { state } from '../../src/state.js';
import { waterRev, waterLevel } from '../../src/ships.js';
import { M, surfaceY } from './land.js';

export class Canals {
  constructor(scene, water) { this.mesh = new Mesh(new BufferGeometry(), water.material); this.mesh.renderOrder = 5; this.mesh.receiveShadow = true; this.mesh.visible = false; this.scene = scene; scene.add(this.mesh); this.rev = -1; this.map = null; }
  // Po změně vody nebo nové mapě se síť postaví znovu; jinak nedělá nic.
  tick() {
    if (this.rev === waterRev() && this.map === state.map) return; this.rev = waterRev(); this.map = state.map; const P = [], Q = [], I = [];
    for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) if (waterLevel(x, y)) { const h = surfaceY(x, y), i = P.length / 3; P.push(x * M, h, y * M, (x + 1) * M, h, y * M, (x + 1) * M, h, (y + 1) * M, x * M, h, (y + 1) * M); for (let k = 0; k < 4; k++) Q.push(0, 1, 0); I.push(i, i + 2, i + 1, i, i + 3, i + 2); }
    this.mesh.geometry.dispose(); const g = this.mesh.geometry = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(Q), 3)); g.setIndex(I); this.mesh.visible = P.length > 0; if (P.length) g.computeBoundingSphere();
  }
}
