// Počasí ve 3D: kapky, vločky, zatažená obloha, tlumené slunce a mlha. Jak moc prší a sněží, říká stejný výpočet jako na 2D mapě (weatherShown v src/weatherart.js, vypíná se v nastavení Počasí na obrazovce).
// Kapky a vločky jsou instance jedné plošky, pohybuje je shader: procesor za snímek jen nastaví pár čísel a kreslí se jedním voláním. Leží v krychli před kamerou, která se s ní posouvá a po okrajích navazuje.
import { Mesh, InstancedBufferGeometry, BufferAttribute, InstancedBufferAttribute, ShaderMaterial, Vector3, Color, DoubleSide } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { settings } from '../../src/settings.js';
import { weatherShown } from '../../src/weatherart.js';
import { clearSky, windNow } from '../../src/renew.js';
import { FOG } from './sky.js';

const COUNT = { low: 500, medium: 1300, high: 2200 }, MAX = 2200;
const C = { fog: [new Color('#c9dcea'), new Color('#9ba7b2'), new Color('#ccd4dc')], high: [new Color('#6ea3d8'), new Color('#76838f'), new Color('#aab6c2')], sea: [new Color('#a9cbe6'), new Color('#8c9aa6'), new Color('#b4c0ca')], deep: [new Color('#2c6f8e'), new Color('#2f5563'), new Color('#3b6272')], sun: [new Color('#fff1d6'), new Color('#e6ebf0')] };
export const cover = { on: false };   // kamera je pod střechou (tunel): nekape
export const mood = { cloud: 0, mist: 0, snowy: 0, rain: 0, snow: 0, drops: 0 };   // co je právě vidět (i pro test)
let drops = null, L = null, skyU = null, seaU = null, fog = null, fresh = true; const at = new Vector3(), was = new Vector3(), dir = new Vector3(), off = new Vector3(), vel = new Vector3();

function make() {
  const g = new InstancedBufferGeometry(), s = new Float32Array(MAX * 4); let r = 77; for (let i = 0; i < s.length; i++) s[i] = (r = r * 48271 % 2147483647) / 2147483647;
  g.setAttribute('position', new BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new InstancedBufferAttribute(s, 4)); g.instanceCount = 0;
  const m = new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { mid: { value: at }, off: { value: off }, axis: { value: new Vector3(0, 1, 0) }, box: { value: 50 }, px: { value: 0.001 }, snow: { value: 0 }, amount: { value: 0 }, time: { value: 0 } },
    vertexShader: `attribute vec4 seed; uniform vec3 mid, off, axis; uniform float box, px, snow, time; varying vec2 q; varying float a;
      void main() { vec3 r = fract( seed.xyz + off ) - 0.5; if ( snow > 0.5 ) r.xz += 0.012 * vec2( sin( time * 1.3 + seed.w * 40.0 ), cos( time * 1.1 + seed.w * 70.0 ) ); vec3 p = mid + r * box, v = p - cameraPosition; float d = length( v ); v /= d; vec3 e = abs( r ); a = smoothstep( 0.5, 0.38, max( e.x, max( e.y, e.z ) ) ); q = position.xy;
        if ( snow > 0.5 ) { float z = max( box * 0.0034 * ( 0.45 + seed.w ), d * px * 2.0 ); vec3 s = normalize( cross( v, vec3( 0.0, 1.0, 0.0001 ) ) ), u = cross( s, v ); p += ( s * position.x + u * ( position.y - 0.5 ) ) * z; }
        else { vec3 s = normalize( cross( v, axis ) ); p += s * position.x * max( box * 0.0011, d * px * 1.15 ) + axis * position.y * box * ( 0.022 + 0.022 * seed.w ); a *= 0.55 + 0.45 * seed.w; }
        gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 ); }`,
    fragmentShader: `uniform float snow, amount; varying vec2 q; varying float a;
      void main() { if ( snow > 0.5 ) { float r = length( vec2( q.x, q.y - 0.5 ) ) * 2.0; if ( r > 1.0 ) discard; gl_FragColor = vec4( mix( vec3( 1.0 ), vec3( 0.5, 0.57, 0.66 ), smoothstep( 0.55, 1.0, r ) ), a * amount * ( 1.0 - smoothstep( 0.6, 1.0, r ) * 0.7 ) ); }
        else gl_FragColor = vec4( 0.84, 0.9, 0.96, a * amount * 0.62 * smoothstep( 0.0, 0.25, q.y ) * smoothstep( 1.0, 0.7, q.y ) ); }` });
  const o = new Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.renderOrder = 8; o.visible = false; return o;
}
export function initWeather(scene, lights, sky, water) { L = lights; skyU = sky.material.uniforms; seaU = water.material.uniforms; fog = scene.fog; scene.add(drops = make()); }
export const resetWeather = () => { fresh = true; };   // nová hra: hned správné světlo, bez přechodu
const blend = (to, [clear, dull, white]) => to.copy(clear).lerp(dull, mood.cloud).lerp(white, mood.snowy);

// Každý snímek po kroku kamery a po lodNow(): far = Qn, dohled kvality; při dešti a sněžení se zkrátí, takže se kreslí méně bloků.
export function weatherFrame(dt, rig, quality, Qn) {
  const w = weatherShown(), on = settings.weather !== false, sky = clearSky(state.day), wet = Math.max(w.rain, w.snow), a = fresh ? 1 : 1 - Math.exp(-dt * 0.9); fresh = false;
  const cloud = on ? Math.max(Math.min(1, wet * 1.6), Math.max(0, Math.min(1, (0.55 - sky) / 0.4)) * 0.55) : 0; mood.cloud += (cloud - mood.cloud) * a; mood.mist += ((on ? Math.min(1, w.rain * 0.8 + w.snow) : 0) - mood.mist) * a; mood.snowy += ((on ? Math.min(1, w.snow * 1.4) : 0) - mood.snowy) * a; mood.rain = w.rain; mood.snow = w.snow;
  blend(FOG, C.fog); blend(skyU.high.value, C.high); blend(seaU.skyc.value, C.sea); blend(seaU.deep.value, C.deep); skyU.cloud.value = mood.cloud; seaU.glint.value = 1 - mood.cloud; fog.color.copy(FOG);
  L.sun.intensity = 2.5 * (1 - 0.7 * mood.cloud); L.sun.color.copy(C.sun[0]).lerp(C.sun[1], mood.cloud); L.hemi.intensity = 1.75 * (1 - 0.16 * mood.cloud);
  if (mood.mist > 0.01) { Qn.far = Math.max(rig.d * 1.5 + 420, Qn.far * (1 - 0.5 * mood.mist)); fog.far = Qn.far; fog.near = Qn.far * (0.42 - 0.24 * mood.mist); Qn.far += 60; }
  const snow = w.snow > w.rain, k = snow ? w.snow : w.rain, u = drops.material.uniforms, n = k < 0.06 ? 0 : Math.round(COUNT[quality] * (0.3 + 0.7 * k)); mood.drops = n; drops.visible = n > 0 && !cover.on; if (!n) return; drops.geometry.instanceCount = n;
  // krychle roste s nejbližší vykreslovanou vzdáleností, takže kapky vypadají stejně hustě zblízka i zdálky
  const box = Math.max(46, rig.cam.near * 7.5), c = rig.cam, wind = windNow(); c.getWorldDirection(dir); at.copy(c.position).addScaledVector(dir, box * 0.56); dt = Math.min(dt, 0.1);
  if (snow) vel.set(-0.05 - wind * 0.1, -0.13, 0.03); else vel.set(-0.1 - wind * 0.28, -1.15, 0.05); if (Math.abs(at.x - was.x) + Math.abs(at.z - was.z) > box * 3) was.copy(at);
  off.addScaledVector(vel, dt).addScaledVector(at, -1 / box).addScaledVector(was, 1 / box); off.x -= Math.floor(off.x); off.y -= Math.floor(off.y); off.z -= Math.floor(off.z); was.copy(at);
  u.box.value = box; u.px.value = 2 * Math.tan(c.fov * Math.PI / 360) / rig.h; u.snow.value = snow ? 1 : 0; u.amount.value = Math.min(1, 0.35 + k * 0.65); u.time.value = (u.time.value + dt) % 628; u.axis.value.copy(vel).normalize().negate();
}
