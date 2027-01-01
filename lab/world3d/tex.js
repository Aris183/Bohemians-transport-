// Textury krajiny: malé čtvercové vzory nakreslené programem, všechny v jednom „sešitu“ (texture array), takže celý blok krajiny stačí nakreslit jedním voláním.
// Vzory jsou většinou šedé a barvu dává barva vrcholu; neutrální odstín je zhruba 205.
import { DataArrayTexture, RGBAFormat, SRGBColorSpace, RepeatWrapping, LinearMipmapLinearFilter, LinearFilter, MeshLambertMaterial } from '../vendor/three.min.js';
import { SETS } from './season.js';
import { seeUniforms, seeCode as SC } from './seekind.js';
import { GRID, gridCode as GC } from './gridview.js';
import { GATE } from './gates.js';
import { WHEEL } from './wheels3d.js';
import { CROP_U, cropGLSL } from './crops.js';

import { FACES, FACE_M } from './facade.js';
import { NIGHT, nightCode } from './nightkind.js';

const NAMES = ['plain', 'grass', 'forest', 'sand', 'field', 'road', 'asphalt', 'track', 'concrete', 'stone', 'roof', 'plaster', 'wood', 'brick', 'gravel', 'sheet', 'corn', 'dirtroad', 'cross', 'pane', ...FACES, 'gravroad', 'gravcross', 'asfroad', 'asfcross', 'cobroad', 'cobcross', 'padgrav', 'padcob'];
export const LAY = Object.fromEntries(NAMES.map((n, i) => [n, i]));
//                    plain grass forest sand field road asph track conc stone roof plast wood brick gravel sheet corn dirt cross pane (okno staveb, vypadá jako plain, v noci svítí)
export const LAY_M = [4,    12,   12,    12,  12,   12,  8,   6,    6,   5,    4,   6,    3,   3,    8,     4,    12,  12,  8.4,  1, ...FACES.map(() => 6), 12, 8.4, 12, 8.4, 12, 8.4, 3, 5];   // kolik metrů zabere jeden vzor
const S = 256;

function rng(s) { return () => (s = (s * 48271) % 2147483647) / 2147483647; }
const grey = v => { v = Math.max(0, Math.min(255, v | 0)); return 'rgb(' + v + ',' + v + ',' + v + ')'; };
function speck(g, r, n, lo, hi, a, b, al = 1) { g.globalAlpha = al; for (let i = 0; i < n; i++) { g.fillStyle = grey(lo + r() * (hi - lo)); const x = r() * S, y = r() * S, w = a * (0.5 + r()), h = b * (0.5 + r()); for (const dx of [0, -S]) for (const dy of [0, -S]) if (x + dx + w > 0 && y + dy + h > 0) g.fillRect(x + dx, y + dy, w, h); } g.globalAlpha = 1; }
function blobs(g, r, n, lo, hi, R, al) { for (let i = 0; i < n; i++) { const x = r() * S, y = r() * S, q = R * (0.5 + r()), v = lo + r() * (hi - lo) | 0; for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) { if (x + dx + q < 0 || y + dy + q < 0 || x + dx - q > S || y + dy - q > S) continue; const k = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, q); k.addColorStop(0, 'rgba(' + v + ',' + v + ',' + v + ',' + al + ')'); k.addColorStop(1, 'rgba(' + v + ',' + v + ',' + v + ',0)'); g.fillStyle = k; g.fillRect(x + dx - q, y + dy - q, 2 * q, 2 * q); } } }
const fill = (g, v) => { g.fillStyle = typeof v === 'number' ? grey(v) : v; g.fillRect(0, 0, S, S); };
// Silnice dřívějších dob (roadera.js), stejně široké jako dnešní: prašný štěrk s vyjetými kolejemi, asfalt bez čar a dlažba ve městech.
function ruts(g, col, w = 30) { for (const u of [72, 184]) for (const v of col.cross ? [0, 1] : [0]) { const k = v ? g.createLinearGradient(0, u - w, 0, u + w) : g.createLinearGradient(u - w, 0, u + w, 0); k.addColorStop(0, 'rgba(' + col.c + ',0)'); k.addColorStop(0.5, 'rgba(' + col.c + ',' + col.a + ')'); k.addColorStop(1, 'rgba(' + col.c + ',0)'); g.fillStyle = k; if (v) g.fillRect(0, u - w, S, w * 2); else g.fillRect(u - w, 0, w * 2, S); } }
function gravroad(g, r, cross) { fill(g, '#a8987a'); speck(g, r, 4200, 118, 196, 3, 3, 0.28); if (!cross) for (const u of [0, 236]) { g.fillStyle = 'rgba(100,104,66,.55)'; g.fillRect(u, 0, 20, S); } speck(g, r, 500, 90, 220, 4, 4, 0.35); ruts(g, { c: '96,80,58', a: 0.6, cross }); }
function asfroad(g, r, cross) { fill(g, '#5d5f62'); speck(g, r, 3000, 78, 112, 2, 2, 0.4); ruts(g, { c: '50,51,54', a: 0.32, cross }, 26); if (!cross) for (const u of [0, 236]) { g.fillStyle = '#8b8674'; g.fillRect(u, 0, 20, S); } }
// Kostky v řadách přes sebe.
function cobroad(g, r, cross) { fill(g, '#55514b'); const h = S / 32, w = S / 32; for (let y = 0; y < 32; y++) for (let x = -1; x < 32; x++) { const v = 112 + r() * 42 | 0; g.fillStyle = 'rgb(' + (v + 6) + ',' + v + ',' + (v - 8) + ')'; g.fillRect(x * w + (y % 2) * w / 2 + 0.7, y * h + 0.7, w - 1.4, h - 1.4); } ruts(g, { c: '40,36,30', a: 0.22, cross }, 26); if (!cross) for (const u of [0, 248]) { g.fillStyle = '#9b978c'; g.fillRect(u, 0, 8, S); } }
const M = {   // u = vodorovně (0 až S), v = svisle
  plain(g) { fill(g, 205); }, pane(g) { fill(g, 205); },
  grass(g, r) { fill(g, 200); blobs(g, r, 26, 165, 235, 46, 0.35); speck(g, r, 2600, 150, 245, 2, 5, 0.42); speck(g, r, 500, 225, 255, 1.6, 4, 0.5); speck(g, r, 420, 120, 150, 1.6, 4, 0.45); },
  forest(g, r) { fill(g, 190); blobs(g, r, 40, 120, 225, 34, 0.45); speck(g, r, 2200, 110, 235, 3, 3, 0.4); },
  sand(g, r) { fill(g, 205); blobs(g, r, 24, 175, 230, 40, 0.3); speck(g, r, 2600, 165, 240, 2, 2, 0.4); },
  field(g, r) { fill(g, 200); for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(70,55,40,.42)'; g.fillRect(0, i * 16, S, 5); g.fillStyle = 'rgba(255,245,225,.3)'; g.fillRect(0, i * 16 + 9, S, 4); } speck(g, r, 1500, 140, 245, 5, 2, 0.35); },
  corn(g, r) { fill(g, 205); for (let i = 0; i < 32; i++) { g.fillStyle = i % 2 ? 'rgba(90,75,40,.22)' : 'rgba(255,250,220,.22)'; g.fillRect(0, i * 8, S, 4); } speck(g, r, 3400, 150, 250, 7, 2, 0.35); for (const y of [86, 116]) { g.fillStyle = 'rgba(70,60,40,.35)'; g.fillRect(0, y, S, 5); } },
  asphalt(g, r) { fill(g, 205); blobs(g, r, 16, 185, 222, 50, 0.35); speck(g, r, 3000, 170, 238, 2, 2, 0.35); },
  // Silnice přes celou šířku i s krajnicí (8,4 m): štěrková krajnice, bílý okraj, přerušovaná čára uprostřed. Barva vrcholu je bílá.
  road(g, r) { fill(g, '#8b8674'); speck(g, r, 900, 105, 165, 3, 3, 0.5); g.fillStyle = '#5d5f62'; g.fillRect(20, 0, 216, S); g.save(); g.beginPath(); g.rect(20, 0, 216, S); g.clip(); speck(g, r, 2600, 78, 112, 2, 2, 0.4); for (const u of [72, 184]) { const k = g.createLinearGradient(u - 26, 0, u + 26, 0); k.addColorStop(0, 'rgba(50,51,54,0)'); k.addColorStop(0.5, 'rgba(50,51,54,.32)'); k.addColorStop(1, 'rgba(50,51,54,0)'); g.fillStyle = k; g.fillRect(u - 26, 0, 52, S); } g.restore(); g.fillStyle = '#cfcdc0'; g.fillRect(26, 0, 4, S); g.fillRect(226, 0, 4, S); g.fillStyle = '#e8e2bc'; for (const v of [24, 152]) g.fillRect(125, v, 6, 74); },
  // Střed křižovatky (8,4 × 8,4 m): stejný asfalt jako silnice a vyjeté koleje obou směrů, aby na sebe navazovaly.
  cross(g, r) { fill(g, '#5d5f62'); speck(g, r, 3000, 78, 112, 2, 2, 0.4); for (const u of [72, 184]) for (const v of [0, 1]) { const k = v ? g.createLinearGradient(0, u - 26, 0, u + 26) : g.createLinearGradient(u - 26, 0, u + 26, 0); k.addColorStop(0, 'rgba(50,51,54,0)'); k.addColorStop(0.5, 'rgba(50,51,54,.32)'); k.addColorStop(1, 'rgba(50,51,54,0)'); g.fillStyle = k; if (v) g.fillRect(0, u - 26, S, 52); else g.fillRect(u - 26, 0, 52, S); } },
  gravroad(g, r) { gravroad(g, r, false); }, gravcross(g, r) { gravroad(g, r, true); },
  asfroad(g, r) { asfroad(g, r, false); }, asfcross(g, r) { asfroad(g, r, true); },
  cobroad(g, r) { cobroad(g, r, false); }, cobcross(g, r) { cobroad(g, r, true); },
  padgrav(g, r) { M.gravel(g, r); }, padcob(g, r) { M.stone(g, r); },   // plochy u zastávek: vrstvy za silnicemi, takže se z nich v zimě sníh odklízí
  dirtroad(g, r) { fill(g, 205); speck(g, r, 2600, 150, 240, 4, 3, 0.4); },
  // Kolejové lože (4,2 m na šířku, 6 m podél): štěrk, pražce po 60 cm a kolejnice v rozchodu 1 435 mm.
  track(g, r) { fill(g, '#8d8478'); speck(g, r, 5200, 88, 190, 4, 4, 0.55); const mm = S / 4.2; for (let i = 0; i < 10; i++) { const v = i * S / 10 + 6; g.fillStyle = 'rgba(30,24,18,.45)'; g.fillRect(0.8 * mm - 2, v - 1, 2.6 * mm + 4, 15); g.fillStyle = ['#5a4431', '#644c37', '#523e2d'][i % 3]; g.fillRect(0.8 * mm, v, 2.6 * mm, 12); g.fillStyle = 'rgba(255,230,200,.14)'; g.fillRect(0.8 * mm, v, 2.6 * mm, 3); } for (const u of [2.1 - 0.7175, 2.1 + 0.7175]) { g.fillStyle = 'rgba(25,18,12,.55)'; g.fillRect(u * mm - 5, 0, 10, S); g.fillStyle = '#7a5a44'; g.fillRect(u * mm - 3.5, 0, 7, S); g.fillStyle = '#d3d6da'; g.fillRect(u * mm - 1.8, 0, 3.6, S); } },
  concrete(g, r) { fill(g, 205); blobs(g, r, 14, 180, 228, 50, 0.35); speck(g, r, 1600, 180, 232, 2, 2, 0.35); g.fillStyle = 'rgba(60,58,52,.35)'; for (let i = 0; i < 4; i++) { g.fillRect(i * 64, 0, 1.6, S); g.fillRect(0, i * 64, S, 1.6); } },
  stone(g, r) { fill(g, 150); for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) { const w = 48, X = x * w + (y % 2) * 24; g.fillStyle = grey(180 + r() * 50); g.fillRect(X + 1.5, y * 32 + 1.5, w - 3, 29); if (X < 0) g.fillRect(X + S + 1.5 - (S % w), y * 32 + 1.5, w - 3, 29); } speck(g, r, 1400, 150, 240, 3, 2, 0.3); },
  roof(g, r) { fill(g, 190); for (let y = 0; y < 16; y++) { for (let x = 0; x < 16; x++) { g.fillStyle = grey(188 + r() * 36); g.fillRect(x * 16 + 0.8, y * 16, 14.6, 15); } g.fillStyle = 'rgba(40,20,14,.38)'; g.fillRect(0, y * 16, S, 3); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, y * 16 + 11, S, 3); } blobs(g, r, 10, 120, 230, 40, 0.2); },
  plaster(g, r) { fill(g, 208); blobs(g, r, 20, 190, 226, 44, 0.3); speck(g, r, 900, 190, 226, 3, 3, 0.3); },
  wood(g, r) { fill(g, 200); for (let i = 0; i < 12; i++) { g.fillStyle = grey(180 + r() * 46); g.fillRect(i * S / 12 + 1, 0, S / 12 - 2, S); g.fillStyle = 'rgba(40,24,12,.5)'; g.fillRect(i * S / 12, 0, 1.6, S); } speck(g, r, 500, 140, 220, 2, 26, 0.25); },
  brick(g, r) { fill(g, 214); for (let y = 0; y < 32; y++) for (let x = -1; x < 12; x++) { g.fillStyle = grey(172 + r() * 52); const X = x * 21.33 + (y % 2) * 10.66; g.fillRect(X + 0.8, y * 8 + 0.8, 19.8, 6.4); } },
  gravel(g, r) { fill(g, 200); blobs(g, r, 24, 160, 230, 40, 0.35); speck(g, r, 3600, 140, 245, 4, 3, 0.4); },
  sheet(g, r) { for (let i = 0; i < 16; i++) { const k = g.createLinearGradient(i * 16, 0, i * 16 + 16, 0); k.addColorStop(0, grey(168)); k.addColorStop(0.35, grey(228)); k.addColorStop(1, grey(190)); g.fillStyle = k; g.fillRect(i * 16, 0, 16, S); } blobs(g, r, 10, 170, 225, 40, 0.25); },
  ...FACE_M,
};
export function layers(aniso = 4) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d', { willReadFrequently: true }), data = new Uint8Array(S * S * 4 * NAMES.length);
  NAMES.forEach((n, i) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; M[n](g, rng(1234 + i * 77)); data.set(g.getImageData(0, 0, S, S).data, i * S * S * 4); });
  const t = new DataArrayTexture(data, S, S, NAMES.length); t.format = RGBAFormat; t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
// Listnáče: barva podzimu podle druhu (celé čtyřky v červené odstínu instance) a každý strom žloutne a opadá o kus dřív nebo později (ph).
// Ovocný strom (modrá odstínu instance je o 8 větší, trees.js) v květnu zbělá; barva květu není zelená, takže ji období dál nebarví.
const BLOOM_GLSL = `\n#ifdef USE_INSTANCING_COLOR\nfloat kl = floor( instanceColor.r * 0.25 + 0.001 ), ph = fract( instanceMatrix[ 3 ].x * 0.173 + instanceMatrix[ 3 ].z * 0.291 ); vColor.r *= ( instanceColor.r - 4.0 * kl ) / instanceColor.r;
vec3 fall = kl < 0.5 ? vec3( 1.95, 0.5, 0.33 ) : kl < 1.5 ? vec3( 4.0, 1.75, 0.18 ) : kl < 2.5 ? vec3( 3.4, 1.2, 0.22 ) : vec3( 4.1, 0.46, 0.22 ); vLeafy = vec4( mix( vec3( 1.0 ), fall, smoothstep( ph * 0.5, ph * 0.5 + 0.5, uAut ) ), clamp( uBare * 1.5 - ph * 0.5, 0.0, 1.0 ) );
if ( instanceColor.b > 4.0 ) { vColor.b *= ( instanceColor.b - 8.0 ) / instanceColor.b; if ( vColor.g > vColor.r ) vColor.rgb = mix( vColor.rgb, mix( vec3( 1.12, 1.03, 1.07 ), vec3( 1.12, 0.78, 0.92 ), step( 0.68, ph ) ) * clamp( vColor.g * 2.1, 0.8, 1.0 ), uBloom * 0.92 ); }\n#endif\n`;
// Materiál celé krajiny a vozidel: barva vrcholu (zadaná jako běžná barva na obrazovce) × vzor z texture array. Tentýž program shaderu slouží všem.
// see = varianta s průhledností staveb (see3d.js)
// shadowSide 2: do mapy stínů jdou obě strany stěn. Modely nemají dno, a kdyby se kreslily jen odvrácené stěny, slunce by jimi prosvítalo.
export function worldMaterial(tex, set = SETS.land, see = false) {
  const m = new MeshLambertMaterial({ vertexColors: true, alphaToCoverage: see, shadowSide: 2 }), tree = set === SETS.con || set === SETS.leaf, leafy = set === SETS.leaf, land = set === SETS.land, car = set === SETS.car;
  m.onBeforeCompile = s => { const nc = !tree && !car && nightCode(LAY.fac, LAY.got, 12, LAY.pane);
    s.uniforms.uLay = { value: tex }; Object.assign(s.uniforms, set, land ? GRID : {}, land ? CROP_U : {}, nc ? NIGHT : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 uvl; varying vec3 vUvl; varying float vUp;' + (land ? GC.head + cropGLSL.head : car ? WHEEL.head + GATE.head : '')).replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = pow( vColor.rgb, vec3( 2.2 ) ); vUvl = uvl; vUp = normal.y;' + (land ? cropGLSL.vert + GC.vert : ''));
    if (leafy) s.vertexShader = s.vertexShader.replace('attribute vec3 uvl;', 'attribute vec3 uvl; uniform float uBloom; uniform float uAut; uniform float uBare; varying vec4 vLeafy;').replace('vColor.rgb = pow(', BLOOM_GLSL + 'vColor.rgb = pow(');
    if (car) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + WHEEL.normal).replace('#include <begin_vertex>', '#include <begin_vertex>' + WHEEL.vert + GATE.vert);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mediump sampler2DArray uLay; uniform vec3 uGrass; uniform vec3 uWood; uniform float uSnow; uniform float uBare; varying vec3 vUvl; varying float vUp;' + (leafy ? ' varying vec4 vLeafy;' : '') + (land ? GC.uni + GC.head : ''))
      .replace('#include <map_fragment>', 'diffuseColor.rgb *= texture( uLay, vUvl ).rgb * 1.65;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (leafy
        ? 'if ( vColor.g > vColor.r ) { if ( fract( sin( dot( floor( vUvl.xy * vec2( 34.0, 20.0 ) ), vec2( 12.99, 78.23 ) ) ) * 437.5 ) < vLeafy.a * 0.74 ) discard; diffuseColor.rgb *= uWood * vLeafy.rgb; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.145, 0.11 ), vLeafy.a * 0.8 ); }'
        : 'if ( abs( vUvl.z - ' + LAY.grass + '.0 ) < 0.5 ) diffuseColor.rgb *= mix( vec3( 1.0 ), uGrass, clamp( ( 1.0 - vColor.r / max( vColor.g, 0.01 ) ) * 2.4, 0.0, 1.0 ) ); else if ( abs( vUvl.z - ' + LAY.forest + '.0 ) < 0.5 ) diffuseColor.rgb *= uWood;')
        + '\nif ( uSnow > 0.0 ) { float w = abs( vUvl.z - ' + LAY.road + '.0 ) < 0.5 || abs( vUvl.z - ' + LAY.asphalt + '.0 ) < 0.5 || abs( vUvl.z - ' + LAY.cross + '.0 ) < 0.5 || vUvl.z > ' + LAY.gravroad + '.0 - 0.5 ? 0.12 : abs( vUvl.z - ' + LAY.track + '.0 ) < 0.5 ? 0.3 : ' + (set === SETS.land ? '0.88' : '0.62') + '; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.84, 0.89, 0.95 ), uSnow * w * smoothstep( 0.25, 0.65, vUp ) ); }' + (land ? GC.frag : ''));
    if (nc) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + nc.vHead).replace('#include <fog_vertex>', '#include <fog_vertex>' + nc.vert); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + nc.fHead).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + nc.frag); }
    if (see) { Object.assign(s.uniforms, seeUniforms); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + SC.vHead).replace('#include <fog_vertex>', '#include <fog_vertex>' + SC.vert(tree)); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SC.fHead).replace('#include <opaque_fragment>', SC.frag + '#include <opaque_fragment>'); }
  };
  m.customProgramCacheKey = () => (leafy ? 'svet-list' : land ? 'svet' : car ? 'svet-auto' : 'svet-vec') + (see ? tree ? '-see1' : '-see' : ''); return m;
}
