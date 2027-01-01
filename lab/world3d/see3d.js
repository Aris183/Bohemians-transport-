// Průhlednost ve 3D světě: stejný panel, klávesa X a uložené volby jako na 2D mapě (src/seethrough.js), navíc výřez ve stavbách, které v pohledu zezadu zakrývají sledované vozidlo.
// Každý vrchol krajiny nese v průhlednosti barvy svůj druh (Buf.kind), takže přepnutí nepřestavuje žádný blok, jen se vymění materiál. Druhá sada materiálů se kreslí jen se zapnutou průhledností.
// Průhledná stavba zakryje jen část vzorků vyhlazování hran (alpha to coverage, u 4 vzorků jeden): nic se neřadí podle hloubky, neproblikává a vozidla za ní jsou vidět ze tří čtvrtin. Bez vyhlazování zakryje každý čtvrtý bod.
import { MeshDepthMaterial, Vector3 } from '../vendor/three.min.js';
import { T } from '../../src/config.js';
import { state } from '../../src/state.js';
import { seeOf, initSeeThrough } from '../../src/seethrough.js';
import { S3 } from './main.js';
import { hint, tall } from './ui.js';
import { M, groundY, inM } from './land.js';
import { KINDS, kindGLSL, see, cut, power, smooth } from './seekind.js';

// Průhledné stavby nevrhají stín (jako ve 2D).
const depth = new MeshDepthMaterial(); depth.onBeforeCompile = s => { s.uniforms.uSee = see; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color; uniform float uSee[' + KINDS.length + '];').replace('#include <project_vertex>', '#include <project_vertex>\n{ ' + kindGLSL + ' if ( uSee[ k ] > 0.5 ) gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 ); }'); };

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
  mats = sets; smooth.value = samples > 1 ? 1 : 0; const b = document.createElement('button'); b.id = 'see'; b.textContent = '🏠'; b.title = 'Průhledné domy a stromy'; b.setAttribute('aria-label', 'Průhledné domy a stromy'); document.getElementById('all').after(b);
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
