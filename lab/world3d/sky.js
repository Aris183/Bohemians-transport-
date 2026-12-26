// Obloha, slunce, mlha a vodní hladina.
import { Mesh, SphereGeometry, PlaneGeometry, ShaderMaterial, BackSide, Color, Vector3, DataTexture, RGBAFormat, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, HemisphereLight, DirectionalLight, UniformsUtils, UniformsLib } from '../vendor/three.min.js';
import { N, NY } from '../../src/config.js';
import { M, WATER_Y } from './land.js';

export const FOG = new Color('#c9dcea'), SUN = new Vector3(-0.42, 0.74, 0.52).normalize();   // slunce svítí na stěny obrácené k levému dolnímu okraji výchozího pohledu, jako na dnešní mapě

export function sky() {
  const m = new Mesh(new SphereGeometry(1, 24, 12), new ShaderMaterial({ side: BackSide, depthWrite: false, depthTest: false, uniforms: { sun: { value: SUN }, low: { value: FOG }, high: { value: new Color('#6ea3d8') }, cloud: { value: 0 }, night: { value: 0 } },
    vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4( mat3( modelViewMatrix ) ) * vec4( position * 100.0, 1.0 ); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 d; uniform vec3 sun, low, high; uniform float cloud, night;
      float h( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); } float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }
      void main() { vec3 q = normalize( d ); float y = max( q.y, 0.0 ); vec3 c = mix( low, high, pow( smoothstep( 0.0, 0.75, y ), 0.7 ) ); vec2 u = q.xz / ( y + 0.16 ) * 1.7; float k = n( u ) * 0.55 + n( u * 2.3 + 7.0 ) * 0.3 + n( u * 5.1 ) * 0.15; k = smoothstep( 0.5 - 0.3 * cloud, 0.78, k ) * smoothstep( 0.02, 0.22, y ); c = mix( c, mix( vec3( 1.0 ), low * 0.86, cloud ) * ( 1.0 - 0.93 * night ), k * 0.75 );
        float s = max( dot( q, sun ), 0.0 ); c += vec3( 1.0, 0.9, 0.7 ) * ( pow( s, 700.0 ) * 1.5 + pow( s, 12.0 ) * 0.12 ) * ( 1.0 - cloud ) * ( 1.0 - night );
        if ( night > 0.0 ) { vec2 z = q.xz / ( q.y + 0.35 ) * 38.0; vec2 i = floor( z ); float e = h( i ); c += vec3( 0.9, 0.95, 1.0 ) * smoothstep( 0.32, 0.0, length( fract( z ) - 0.5 ) ) * step( 0.93, e ) * ( e - 0.9 ) * 9.0 * night * ( 1.0 - k ) * smoothstep( 0.02, 0.2, q.y ); c += vec3( 0.95, 0.95, 0.88 ) * ( smoothstep( 0.9992, 0.9995, s ) + pow( s, 90.0 ) * 0.09 ) * night * ( 1.0 - cloud ); }
        gl_FragColor = vec4( c, 1.0 );
        #include <colorspace_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = -10; return m;
}
export function lights(scene) {
  const h = new HemisphereLight('#dfeefc', '#8c8a68', 1.75), s = new DirectionalLight('#fff1d6', 2.5); s.position.copy(SUN).multiplyScalar(1000); scene.add(h, s, s.target); return { hemi: h, sun: s };
}
// Voda: jedna plocha přes celou mapu i okolí, zem ji zakryje sama. Vlnky jsou jen posouvaný šum v jednom shaderu.
export function water() {
  const S = 128, d = new Uint8Array(S * S * 4), r = (() => { let s = 77; return () => (s = (s * 48271) % 2147483647) / 2147483647; })(), W = Array.from({ length: 26 }, () => [Math.round(r() * 14 - 7), Math.round(r() * 14 - 7), r() * 6.28]).filter(w => w[0] || w[1]);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let a = 0, b = 0; for (const [i, j, p] of W) { const c = Math.cos((x * i + y * j) / S * 6.2832 + p) / Math.hypot(i, j); a += c * i; b += c * j; } const q = (y * S + x) * 4; d[q] = 128 + a * 17; d[q + 1] = 128 + b * 17; d[q + 2] = 255; d[q + 3] = 255; }
  const t = new DataTexture(d, S, S, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  const m = new ShaderMaterial({ transparent: true, depthWrite: false, fog: true, lights: true, uniforms: { ...UniformsUtils.clone(UniformsLib.fog), ...UniformsUtils.clone(UniformsLib.lights), map: { value: null }, time: { value: 0 }, sun: { value: SUN }, skyc: { value: new Color('#a9cbe6') }, deep: { value: new Color('#2c6f8e') }, glint: { value: 1 }, night: { value: 0 } },
    vertexShader: 'varying vec3 w; \n#include <common>\n#include <fog_pars_vertex>\n#include <shadowmap_pars_vertex>\n void main() { vec4 worldPosition = modelMatrix * vec4( position, 1.0 ); vec3 transformedNormal = normalMatrix * normal; w = worldPosition.xyz; vec4 mvPosition = viewMatrix * worldPosition; gl_Position = projectionMatrix * mvPosition; \n#include <shadowmap_vertex>\n#include <fog_vertex>\n }',
    fragmentShader: `varying vec3 w; uniform sampler2D map; uniform float time, glint, night; uniform vec3 sun, skyc, deep;
      #include <common>
      #include <packing>
      #include <fog_pars_fragment>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      void main() { float lit = getShadowMask(); vec3 v = cameraPosition - w; float dist = length( v ); v /= dist; vec2 a = texture2D( map, w.xz / 31.0 + vec2( time * 0.021, time * 0.013 ) ).xy - 0.5, b = texture2D( map, w.xz / 13.0 - vec2( time * 0.017, -time * 0.028 ) ).xy - 0.5; float k = 1.0 / ( 1.0 + dist * 0.0022 );
        vec3 n = normalize( vec3( ( a.x + b.x ) * 0.55 * k, 1.0, ( a.y + b.y ) * 0.55 * k ) ); float f = 0.04 + 0.96 * pow( 1.0 - max( dot( n, v ), 0.0 ), 5.0 ); vec3 c = mix( deep * ( 0.92 + ( a.x + b.y ) * 0.35 ), skyc, clamp( f * 1.1 + 0.1, 0.0, 1.0 ) ); float s = pow( max( dot( reflect( -sun, n ), v ), 0.0 ), 90.0 ); c += mix( vec3( 1.0, 0.95, 0.82 ), vec3( 0.6, 0.72, 0.95 ), night ) * s * 0.55 * glint * lit; c *= 0.62 + 0.38 * lit;   // stín mostů, stromů a lodí na hladině
        gl_FragColor = vec4( c, 0.8 + f * 0.2 );
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` }); m.uniforms.map.value = t;
  const g = new Mesh(new PlaneGeometry(1, 1, 1, 1).rotateX(-Math.PI / 2), m); g.position.y = WATER_Y; g.renderOrder = 5; g.receiveShadow = true; g.userData.fit = () => { g.scale.set((N + 540) * M, 1, (NY + 540) * M); g.position.set(N * M / 2, WATER_Y, NY * M / 2); }; g.userData.fit(); return g;
}
