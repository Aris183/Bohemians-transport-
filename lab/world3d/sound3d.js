// Zvuk 3D světa: řekne src/sound.js, odkud se poslouchá. Co kdy zazní, rozhoduje hra stejně jako na 2D mapě; nastavení je společné.
import { setEar, initSound, soundTick } from '../../src/sound.js';
import { initMusic } from '../../src/music.js';
import { S3 } from './main.js';
import { M } from './land.js';
import { riding } from './ride.js';

const NEAR = 90, FAR = 1500;   // m od kamery k zemi uprostřed obrazu: do NEAR nejhlasitěji, od FAR ticho (na malé mapě už při pohledu na celou krajinu)
const ear = { x: 0, y: 0, zoom: 0, own: null, side(x, y) {   // vpravo od pohledu = kladné
  const r = S3.rig, p = r.cam.position, dx = (x + 0.5) * M - p.x, dz = (y + 0.5) * M - p.z, d = Math.hypot(dx, dz, p.y - r.y) || 1; return Math.max(-0.8, Math.min(0.8, (dx * Math.sin(r.az) - dz * Math.cos(r.az)) / d * 1.5)); } };
export const loudness = (d, far = FAR) => 1.3 * Math.max(0, Math.min(1, 1 - Math.log(d / NEAR) / Math.log(far / NEAR)));
export function initSound3() {
  setEar(() => { const r = S3.rig, k = riding() || r.follow && r.follow.k; ear.x = r.x / M - 0.5; ear.y = r.z / M - 0.5; ear.zoom = loudness(r.d, Math.min(FAR, r.maxD * 0.9)); ear.own = k && k.out ? k : null; return ear; }); initSound(); initMusic();
}
export { soundTick };
