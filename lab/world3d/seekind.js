// Průhlednost ve 3D: druh stavby v každém vrcholu krajiny, část shaderu a obrys skryté stavby. Bez vazby na hlavní smyčku, aby šly materiály použít i samostatně (Test 3D, měření). Přepínání je v see3d.js.
import { Vector3 } from '../vendor/three.min.js';
import { N, NY, B, RENEW, SIZE } from '../../src/config.js';
import { state } from '../../src/state.js';
import { seeOf } from '../../src/seethrough.js';
import { M, groundY } from './land.js';
import { LAY } from './tex.js';
import { BASE } from './buf.js';

export const KINDS = ['', 'trees', 'houses', 'industry', 'stations', 'bridges', 'power'];
export const KIND = Object.fromEntries(KINDS.map((k, i) => [k, i]));
export const see = { value: new Float32Array(KINDS.length) }, cut = { value: new Vector3(0, 0, -1) }, power = { value: 0 }, smooth = { value: 1 };
export const seeUniforms = { uSee: see, uCut: cut, uCutP: power, uSmooth: smooth };
// Alfa vrcholu = 255 − druh; malá čísla patří plodinám polí (crops.js) a znamenají druh 0.
export const kindGLSL = 'int k = int( 255.5 - color.a * 255.0 ); if ( k >= ' + KINDS.length + ' ) k = 0;';
export const seeCode = {
  // tree = materiál stromů: druh je dán materiálem, ne vrcholem
  vHead: '\nuniform float uSee[' + KINDS.length + ']; varying float vSeeA; varying float vSeeC;',
  vert: tree => '\n{ ' + (tree ? 'int k = 1;' : kindGLSL) + ' float s = uSee[ k ]; vSeeA = s > 0.5 ? 0.3 : 1.0; vSeeC = k > 0 && k < 5 ? 1.0 : 0.0; if ( s > 1.5 ) gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 ); }',
  fHead: ' uniform vec3 uCut; uniform float uCutP; uniform float uSmooth; varying float vSeeA; varying float vSeeC;',
  // výřez: kužel od kamery (v počátku) k vozidlu uCut
  frag: '{ float a = vSeeA; if ( uCutP > 0.0 && vSeeC > 0.5 ) { vec3 p = - vViewPosition; float t = dot( p, uCut ) / dot( uCut, uCut ); if ( t < 0.9 && length( p - uCut * t ) < ( 4.0 + 7.0 * max( t, 0.0 ) ) * uCutP ) a = min( a, 0.3 ); } if ( uSmooth < 0.5 && a < 0.9 && ( mod( gl_FragCoord.x, 2.0 ) > 1.0 || mod( gl_FragCoord.y, 2.0 ) > 1.0 ) ) discard; diffuseColor.a = a; }\n',
};
// ---------- druh stavby a její výška pro klepnutí ----------
const POWER = new Set([B.SUBST, B.EXPORT, ...Object.values(RENEW).map(r => r.code)]), PLANT = new Set([B.LUMBER, B.SAWMILL, B.COAL, B.POWER, B.QUARRY, B.BRICK, B.FARM, B.MILL, B.WELL, B.TOWER, B.IRON, B.SMELTER, B.FACTORY, B.HOPYARD, B.BREWERY, B.VINEYARD, B.SANDPIT, B.BORDER, B.NUCLEAR]);
export const kindOf = code => code === B.HOUSE || code === B.PLAZA || code === B.SIGHT ? 'houses' : PLANT.has(code) ? 'industry' : POWER.has(code) ? 'power' : 'stations';   // stejně jako renderer.js
export const solid = code => !seeOf(kindOf(code));   // skrz průhlednou stavbu klepnutí projde na to, co je za ní (2D klepnutí míří vždy na zem)
// Úplně skrytá stavba (kromě domů) má na zemi bílý obrys jako ve 2D.
export const hiddenMark = kind => seeOf(kind) === 2 ? 77777 : 0;
export function outline(b, o, w, h = w) {
  const y = (x, z) => groundY(Math.min(N - 1e-3, x), Math.min(NY - 1e-3, z)) + 0.35, k = 0.04, q = (x0, z0, x1, z1, dx, dz) => b.poly([[x0 * M, y(x0, z0), z0 * M], [x1 * M, y(x1, z1), z1 * M], [(x1 + dx) * M, y(x1 + dx, z1 + dz), (z1 + dz) * M], [(x0 + dx) * M, y(x0 + dx, z0 + dz), (z0 + dz) * M]], [0, 1, 0], '#ffffff', LAY.plain), X = o.x + w - 1e-3, Z = o.y + h - 1e-3, s = b.sec, n = b.kind;
  b.sec = BASE; b.kind = 0; for (let i = 0; i < w; i++) { q(o.x + i, o.y, Math.min(X, o.x + i + 1), o.y, 0, k); q(o.x + i, Z, Math.min(X, o.x + i + 1), Z, 0, -k); } for (let i = 0; i < h; i++) { q(o.x, o.y + i, o.x, Math.min(Z, o.y + i + 1), k, 0); q(X, o.y + i, X, Math.min(Z, o.y + i + 1), -k, 0); } b.sec = s; b.kind = n;
}
export const outlined = (b, o, w, h) => { const c = state.bld[o.y][o.x]; if (seeOf(kindOf(c)) === 2) outline(b, o, w || SIZE[c], h); };
