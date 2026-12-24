// Průhlednost ve 3D světě: stejný panel, klávesa X a uložené volby jako na 2D mapě (src/seethrough.js), navíc výřez ve stavbách, které v pohledu zezadu zakrývají sledované vozidlo.
// Každý vrchol krajiny nese v průhlednosti barvy svůj druh (Buf.kind), takže přepnutí nepřestavuje žádný blok, jen se vymění materiál. Druhá sada materiálů se kreslí jen se zapnutou průhledností.
// Průhledná stavba zakryje jen část vzorků vyhlazování hran (alpha to coverage, u 4 vzorků jeden): nic se neřadí podle hloubky, neproblikává a vozidla za ní jsou vidět ze tří čtvrtin. Bez vyhlazování zakryje každý čtvrtý bod.
import { MeshDepthMaterial, Vector3 } from '../vendor/three.min.js';
import { N, B, T, RENEW, SIZE } from '../../src/config.js';
import { state } from '../../src/state.js';
import { seeOf, initSeeThrough } from '../../src/seethrough.js';
import { S3 } from './main.js';
import { hint, tall } from './ui.js';
import { M, groundY, inM } from './land.js';
import { LAY } from './tex.js';
import { BASE } from './buf.js';

const KINDS = ['', 'trees', 'houses', 'industry', 'stations', 'bridges', 'power'];
export const KIND = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const see = { value: new Float32Array(KINDS.length) }, cut = { value: new Vector3(0, 0, -1) }, power = { value: 0 }, smooth = { value: 1 };
export const seeUniforms = { uSee: see, uCut: cut, uCutP: power, uSmooth: smooth };
export const seeCode = {
  // tree = materiál stromů: druh je dán materiálem, ne vrcholem
  vHead: '\nuniform float uSee[' + KINDS.length + ']; varying float vSeeA; varying float vSeeC;',
  vert: tree => '\n{ int k = ' + (tree ? '1' : 'int( 255.5 - color.a * 255.0 )') + '; float s = uSee[ k ]; vSeeA = s > 0.5 ? 0.3 : 1.0; vSeeC = k > 0 && k < 5 ? 1.0 : 0.0; if ( s > 1.5 ) gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 ); }',
  fHead: ' uniform vec3 uCut; uniform float uCutP; uniform float uSmooth; varying float vSeeA; varying float vSeeC;',
  // výřez: kužel od kamery (v počátku) k vozidlu uCut
  frag: '{ float a = vSeeA; if ( uCutP > 0.0 && vSeeC > 0.5 ) { vec3 p = - vViewPosition; float t = dot( p, uCut ) / dot( uCut, uCut ); if ( t < 0.9 && length( p - uCut * t ) < ( 2.0 + 8.0 * max( t, 0.0 ) ) * uCutP ) a = min( a, 0.3 ); } if ( uSmooth < 0.5 && a < 0.9 && ( mod( gl_FragCoord.x, 2.0 ) > 1.0 || mod( gl_FragCoord.y, 2.0 ) > 1.0 ) ) discard; diffuseColor.a = a; }\n',
};
// Průhledné stavby nevrhají stín (jako ve 2D).
const depth = new MeshDepthMaterial(); depth.onBeforeCompile = s => { s.uniforms.uSee = see; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; uniform float uSee[' + KINDS.length + '];').replace('#include <project_vertex>', '#include <project_vertex>\nif ( uSee[ int( 255.5 - color.a * 255.0 ) ] > 0.5 ) gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 );'); };

// ---------- druh stavby a její výška pro klepnutí ----------
const POWER = new Set([B.SUBST, B.EXPORT, ...Object.values(RENEW).map(r => r.code)]), PLANT = new Set([B.LUMBER, B.SAWMILL, B.COAL, B.POWER, B.QUARRY, B.BRICK, B.FARM, B.MILL, B.WELL, B.TOWER, B.IRON, B.SMELTER, B.FACTORY, B.HOPYARD, B.BREWERY, B.VINEYARD, B.BORDER, B.NUCLEAR]);
export const kindOf = code => code === B.HOUSE ? 'houses' : PLANT.has(code) ? 'industry' : POWER.has(code) ? 'power' : 'stations';   // stejně jako renderer.js
export const solid = code => !seeOf(kindOf(code));   // skrz průhlednou stavbu klepnutí projde na to, co je za ní (2D klepnutí míří vždy na zem)
// Úplně skrytá stavba (kromě domů) má na zemi bílý obrys jako ve 2D.
export const hiddenMark = kind => seeOf(kind) === 2 ? 77777 : 0;
export function outline(b, o, w, h = w) {
  const y = (x, z) => groundY(Math.min(N - 1e-3, x), Math.min(N - 1e-3, z)) + 0.35, k = 0.04, q = (x0, z0, x1, z1, dx, dz) => b.poly([[x0 * M, y(x0, z0), z0 * M], [x1 * M, y(x1, z1), z1 * M], [(x1 + dx) * M, y(x1 + dx, z1 + dz), (z1 + dz) * M], [(x0 + dx) * M, y(x0 + dx, z0 + dz), (z0 + dz) * M]], [0, 1, 0], '#ffffff', LAY.plain), X = o.x + w - 1e-3, Z = o.y + h - 1e-3, s = b.sec, n = b.kind;
  b.sec = BASE; b.kind = 0; for (let i = 0; i < w; i++) { q(o.x + i, o.y, Math.min(X, o.x + i + 1), o.y, 0, k); q(o.x + i, Z, Math.min(X, o.x + i + 1), Z, 0, -k); } for (let i = 0; i < h; i++) { q(o.x, o.y + i, o.x, Math.min(Z, o.y + i + 1), k, 0); q(X, o.y + i, X, Math.min(Z, o.y + i + 1), -k, 0); } b.sec = s; b.kind = n;
}
export const outlined = (b, o, w, h) => { const c = state.bld[o.y][o.x]; if (seeOf(kindOf(c)) === 2) outline(b, o, w || SIZE[c], h); };

// ---------- přepnutí ----------
let on = false, mats = null, fade = 0, warm = 0;
export const seeState = () => ({ on, using: S3.world.see, cut: power.value });   // pro testy
function use() { S3.world.setMaterials(mats[on || power.value > 0 || warm > 0 ? 1 : 0], on ? depth : undefined); }
export function applySee() {
  KINDS.forEach((k, i) => { see.value[i] = k ? seeOf(k) : 0; }); on = KINDS.some(k => k && seeOf(k)); use(); S3.moving.see(on ? mats[1].land : null, seeOf('power'));
  const l = seeOf('labels'); document.body.classList.toggle('lab1', l === 1); document.body.classList.toggle('lab2', l === 2);
}
// sets = [běžné materiály, materiály s průhledností], každé { land, con, leaf }
export function initSee(sets, samples) {
  mats = sets; smooth.value = samples > 1 ? 1 : 0; const b = document.createElement('button'); b.id = 'see'; b.textContent = '🏠'; b.setAttribute('aria-label', 'Průhlednost staveb'); document.getElementById('all').after(b);
  initSeeThrough(t => { hint(t, 4); applySee(); b.blur(); }); applySee();
}


// ---------- výřez před vozidlem v pohledu zezadu ----------
const back = new Vector3();
const blocked = (p, x, y, z) => { for (let i = 1; i < 12; i++) { const t = i / 13, fx = (p.x + (x - p.x) * t) / M, fy = (p.z + (z - p.z) * t) / M, X = Math.floor(fx), Y = Math.floor(fy); if (!inM(X, Y)) continue; const h = state.bld[Y][X] ? tall(X, Y) : state.map[Y][X] === T.FOREST ? 9 : 0; if (h > 1 && p.y + (y - p.y) * t < groundY(fx, fy) + h) return true; } return false; };
export const warmCut = () => { warm = 3; };   // materiál se připraví hned při přepnutí pohledu, ne až za prvním domem
export function cutFrame(dt, target) {   // target = vozidlo { x, y, z }, null = jiný pohled
  if (!target && !fade && !warm) return; const cam = S3.rig.cam, want = target && blocked(cam.position, target.x, target.y + 2, target.z) ? 1 : 0; fade = Math.max(0, Math.min(1, fade + (want ? dt * 5 : -dt * 3))); if (!target) fade = 0;
  if (warm) warm--; power.value = fade; if (fade) cut.value.copy(back.set(target.x, target.y + 2, target.z).applyMatrix4(cam.matrixWorldInverse)); use();
}
