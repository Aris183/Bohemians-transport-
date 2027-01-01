// Živý náhled panáčka do panelu v sídle (src/heroui.js). Kreslí se hlavním plátnem těsně před snímkem světa a hned se zkopíruje do panelu, takže není potřeba druhé WebGL.
import { Scene, PerspectiveCamera, MeshLambertMaterial, HemisphereLight, DirectionalLight, Color, Vector2 } from '../vendor/three.min.js';
import { figure, dress } from './figure.js';

const W = 132, H = 190, FRONT = 0.45; let cv = null, cx, scene, cam, man, yaw = FRONT, hold = null, last = 0, near = false, zoom = 0; const size = new Vector2();
function setup() {
  scene = new Scene(); scene.background = new Color('#31453a'); cam = new PerspectiveCamera(24, W / H, 0.1, 30); scene.add(new HemisphereLight('#ffffff', '#8a9488', 2)); const s = new DirectionalLight('#fff2dc', 2.2); s.position.set(4, 5, 3); scene.add(s); const mat = new MeshLambertMaterial({ vertexColors: true }); mat.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= pow(vColor.rgb, vec3(2.2));'); };   // barvy jako ve světě (tex.js)
  man = figure(mat, false, true); scene.add(man.root);
}
export function heroView(c, head) {   // head = přiblížit na hlavu
  near = head;
  if (cv === c) return; cv = c; c.width = W * 2; c.height = H * 2; c.style.width = W + 'px'; c.style.height = H + 'px'; cx = c.getContext('2d');
  c.addEventListener('pointerdown', e => { hold = e.clientX; try { c.setPointerCapture(e.pointerId); } catch (q) { /* syntetická událost */ } }); c.addEventListener('pointermove', e => { if (hold !== null) { yaw += (e.clientX - hold) * 0.018; hold = e.clientX; } }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { hold = null; });
}
// Volá se před vykreslením světa; když náhled není vidět, nic nestojí. Kreslí nejvýš 30× za sekundu.
export function heroFrame(gl, t) {
  if (!cv || t - last < 32) return false; if (!cv.isConnected || !cv.offsetParent) { yaw = FRONT; return false; } last = t; if (!scene) setup(); dress(man); man.root.rotation.y = yaw; zoom += ((near ? 1 : 0) - zoom) * 0.2; cam.position.set(5.9 - 3.1 * zoom, 1.7 + 0.35 * zoom, 0); cam.lookAt(0, 1.13 + 0.68 * zoom, 0);
  gl.getSize(size); const r = gl.getPixelRatio(), k = Math.min(cv.width / W / r, size.x / W, size.y / H), w = Math.round(W * k), h = Math.round(H * k), sh = gl.shadowMap.needsUpdate; gl.shadowMap.needsUpdate = false;
  gl.setScissorTest(true); gl.setViewport(0, 0, w, h); gl.setScissor(0, 0, w, h); gl.render(scene, cam); gl.setScissorTest(false); gl.setViewport(0, 0, size.x, size.y); gl.shadowMap.needsUpdate = sh;
  const e = gl.domElement; cx.drawImage(e, 0, e.height - h * r, w * r, h * r, 0, 0, cv.width, cv.height); return true;
}
export const heroYaw = () => yaw;   // pro testy
