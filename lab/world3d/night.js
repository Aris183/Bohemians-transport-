// Noc ve 3D světě: hráč ji zapíná tlačítkem 🌙 (settings.night), na simulaci vliv nemá. Mění jen světlo a barvy: slunce → měsíc, tmavá obloha s hvězdami, rozsvícená okna (shader v tex.js), světla lamp a vozidel.
// Světla nejsou skutečná světla (ta by telefon nezvládl), jen svítivé plošky: kužel nebo kruh na zemi a tečka u žárovky, všechny jedním voláním.
import { Mesh, InstancedBufferGeometry, BufferAttribute, InstancedBufferAttribute, ShaderMaterial, AdditiveBlending, DoubleSide, Color, DynamicDrawUsage } from '../vendor/three.min.js';
import { settings, saveSettings } from '../../src/settings.js';
import { FOG } from './sky.js';
import { NIGHT } from './nightkind.js';
import { blackout } from '../../src/valka.js';
import { lenOf } from '../../src/trucks.js';
import { LAMPS, chunkLights, lampEra, lampGlow } from './lamps3d.js';

export const isNight = () => !!settings.night;
const FOG_N = new Color('#0d1626'), HIGH_N = new Color('#060b18'), SEA_N = new Color('#16253a'), DEEP_N = new Color('#0a1a28'), MOON = new Color('#9db8e8'), HEMI_D = new Color('#dfeefc'), HEMI_N = new Color('#5f7aa8'), GROUND_D = new Color('#8c8a68'), GROUND_N = new Color('#2c3344');
const MAX = 900; let L = null, skyU = null, seaU = null, fog = null, glow = null, lamps = 0, lit = 0, moving = 0, much = 0, fleet = null, u = null; const pose = {};

export function toggleNight() { settings.night = !settings.night; saveSettings(); showButton(); }
function showButton() { const b = document.getElementById('night'); if (b) { b.textContent = isNight() ? '☀️' : '🌙'; b.setAttribute('aria-label', isNight() ? 'Zapnout den' : 'Zapnout noc'); } }

function make() {
  const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
  const buf = (name, n) => { const a = new InstancedBufferAttribute(new Float32Array(MAX * n), n); a.setUsage(DynamicDrawUsage); g.setAttribute(name, a); return a.array; };
  const m = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, uniforms: { k: { value: 0 }, far: { value: 1000 }, px: { value: 0.001 } },
    // p = místo a natočení, s = délka, šířka, druh (0 kruh na zemi, 1 kužel před vozem, 2 tečka ke kameře), c = barva
    vertexShader: `attribute vec4 p; attribute vec3 s; attribute vec3 c; uniform float far, px; varying vec2 q; varying vec3 col; varying float kind, a;
      void main() { q = position.xz; col = c; kind = s.z; vec3 w = p.xyz; float d = distance( w, cameraPosition ); a = 1.0 - smoothstep( far * 0.6, far, d );
        if ( kind > 1.5 ) { vec3 v = normalize( w - cameraPosition ), r = normalize( cross( v, vec3( 0.0, 1.0, 0.0001 ) ) ), t = cross( r, v ); float z = max( s.x, d * px * 2.2 ); w += ( r * q.x + t * q.y ) * z - v * 0.8; }
        else { vec2 o = kind > 0.5 ? vec2( ( q.x + 1.0 ) * 0.5 * s.x, q.y * s.y ) : q * s.xy; float C = cos( p.w ), S = sin( p.w ); w += vec3( o.x * C + o.y * S, 0.0, -o.x * S + o.y * C ); }
        gl_Position = projectionMatrix * viewMatrix * vec4( w, 1.0 ); }`,
    fragmentShader: `uniform float k; varying vec2 q; varying vec3 col; varying float kind, a;
      void main() { float f; if ( kind > 0.5 && kind < 1.5 ) { float x = ( q.x + 1.0 ) * 0.5, y = abs( q.y ) / ( 0.22 + 0.78 * x ); f = smoothstep( 1.0, 0.2, y ) * smoothstep( 1.0, 0.1, x ) * smoothstep( 0.0, 0.06, x ); } else { f = max( 0.0, 1.0 - length( q ) ); f *= f; } f *= a * k; if ( f < 0.004 ) discard; gl_FragColor = vec4( col * f, 1.0 );
        #include <colorspace_fragment>
      }` });
  const o = new Mesh(g, m); g.instanceCount = 0; o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = 7; o.visible = false; o.userData = { p: buf('p', 4), s: buf('s', 3), c: buf('c', 3) }; return o;
}
export function initNight(scene, lights, sky, water, fl) { L = lights; skyU = sky.material.uniforms; seaU = water.material.uniforms; fog = scene.fog; fleet = fl; scene.add(glow = make()); u = glow.material.uniforms; much = isNight() ? 1 : 0; NIGHT.uNight.value = blackout() ? 0 : much; const b = document.getElementById('night'); if (b) b.onclick = toggleNight; showButton(); }

const put = (i, x, y, z, yaw, l, w, kind, c, f) => { const d = glow.userData, a = i * 4, b = i * 3; d.p[a] = x; d.p[a + 1] = y; d.p[a + 2] = z; d.p[a + 3] = yaw; d.s[b] = l; d.s[b + 1] = w; d.s[b + 2] = kind; d.c[b] = c[0] * f; d.c[b + 1] = c[1] * f; d.c[b + 2] = c[2] * f; return i + 1; };
const rgb = h => { const c = new Color(h); return [c.r, c.g * 0.82, c.b * 0.6]; }, WHITE = [1, 0.86, 0.6], RED = [1, 0.05, 0.03];
export const nightInfo = () => ({ k: much, windows: NIGHT.uNight.value, spots: lamps, shown: glow.geometry.instanceCount, visible: glow.visible, moving });

// Kužely vozidel pro testy: [x, z začátku, x, z směru] tak, jak je kreslí shader.
export const nightBeams = () => { const { p, s } = glow.userData, o = []; for (let i = 0; i < glow.geometry.instanceCount; i++) if (s[i * 3 + 2] === 1) o.push([p[i * 4], p[i * 4 + 2], Math.cos(p[i * 4 + 3]), -Math.sin(p[i * 4 + 3])]); return o; };

// Každý snímek po weatherFrame(), která nastaví denní barvy: přimíchá noc.
export function nightFrame(dt, rig, now, far, chunks) {
  const goal = isNight() ? 1 : 0; much += Math.sign(goal - much) * Math.min(Math.abs(goal - much), dt / 1.6); const k = much * much * (3 - 2 * much), dark = blackout(); NIGHT.uNight.value = dark ? 0 : much; skyU.night.value = k; seaU.night.value = k;
  L.hemi.color.copy(HEMI_D).lerp(HEMI_N, k); L.hemi.groundColor.copy(GROUND_D).lerp(GROUND_N, k); if (!k) { glow.visible = false; if (lit) lampGlow(lit = 0); return; }
  FOG.lerp(FOG_N, k); fog.color.copy(FOG); skyU.high.value.lerp(HIGH_N, k); seaU.skyc.value.lerp(SEA_N, k); seaU.deep.value.lerp(DEEP_N, k); seaU.glint.value *= 1 - 0.65 * k;
  L.sun.intensity *= 1 - 0.72 * k; L.sun.color.lerp(MOON, k); L.hemi.intensity *= 1 - 0.52 * k;
  const c = rig.cam.position, reach = Math.min(far, 1400), near = 420; let i = 0; u.far.value = reach; u.k.value = k; u.px.value = 2 * Math.tan(rig.cam.fov * Math.PI / 360) / rig.h; moving = 0;
  for (const r of fleet.list) {   // vozidla: kužel na silnici, bílé tečky vpředu, červené vzadu
    if (i > MAX - 7) break; if (!fleet.pose(r, now, pose)) continue; if (Math.hypot(pose.x - c.x, pose.z - c.z) > reach) continue; const K = r.k; if (K.boat) continue; const train = K.type === 'train', fly = K.air || K.heli, road = !train && !fly && !K.ship, long = fly ? 7 : K.ship ? 8 : train ? 6 : lenOf(K) * 6, C = Math.cos(pose.yaw), S = Math.sin(pose.yaw), hi = train ? 1.9 : K.ship ? 3 : 0.95; moving++;   // vpředu = (cos, sin) v osách x, z
    if (!K.ship && !(fly && (K.z || 0) > 0.05)) i = put(i, pose.x + C * (long - 0.4), pose.y + 0.22, pose.z + S * (long - 0.4), -pose.yaw, dark ? 9 : train ? 34 : 19, dark ? 2.5 : train ? 5 : 6, 1, WHITE, dark ? 0.22 : 0.55);
    if (dark) { if (!(K === fleet.hide)) i = put(i, pose.x + C * long, pose.y + hi, pose.z + S * long, 0, 0.3, 0, 2, WHITE, 0.5); continue; }   // zatemnění: jen jedno slabé světlo a krátký kužel
    if (K === fleet.hide) continue;   // vlastní vozidlo z kabiny: jen kužel před ním
    if (road && Math.hypot(pose.x - c.x, pose.z - c.z) < near) { const w = K.fun ? 0.52 : 0.7; for (const s of [-w, w]) { i = put(i, pose.x + C * long - S * s, pose.y + hi, pose.z + S * long + C * s, 0, 0.45, 0, 2, WHITE, 1.1); i = put(i, pose.x - C * long - S * s, pose.y + hi, pose.z - S * long + C * s, 0, 0.26, 0, 2, RED, 0.9); } continue; }   // zblízka dvojice světel
    i = put(i, pose.x + C * long, pose.y + hi, pose.z + S * long, 0, train ? 1.1 : 0.75, 0, 2, WHITE, 1.1); i = put(i, pose.x - C * long, pose.y + hi, pose.z - S * long, 0, 0.4, 0, 2, RED, 0.9);
  }
  const lk = dark ? 0 : k; if (Math.abs(lk - lit) > 0.02 || (lk === 1 || !lk) && lit !== lk) lampGlow(lit = lk);
  // lampy: bližší bloky krajiny jsou v seznamu dřív, aby při plném počtu chyběly jen ty daleké
  const col = rgb(LAMPS[lampEra()].light), blocks = dark ? [] : chunks.filter(q => q.d < reach && q.lamps && q.lamps.length).sort((a, b) => a.d - b.d); lamps = 0;
  for (const h of blocks) for (const q of chunkLights(h)) { if (i > MAX - 2) break; const d = Math.hypot(q[0] - c.x, q[1] - c.y, q[2] - c.z); if (d > reach) continue; lamps++; i = put(i, q[0], q[1], q[2], 0, 11, 11, 0, col, 0.36); if (d < near) i = put(i, q[0], q[1] + q[3], q[2], 0, 0.7, 0, 2, col, 0.9); }
  glow.geometry.instanceCount = i; glow.visible = i > 0; for (const n of ['p', 's', 'c']) { const a = glow.geometry.attributes[n]; a.clearUpdateRanges(); a.addUpdateRange(0, i * a.itemSize); a.needsUpdate = true; }
}
