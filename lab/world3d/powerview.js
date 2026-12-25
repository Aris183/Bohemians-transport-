// Proud ve 3D: se zapnutým nástrojem z nabídky Energie (nebo otevřenou nabídkou) svítí trolej a vedení barvou podle proudu, stejně jako na 2D mapě: zelená pod proudem, žlutá málo, červená bez proudu.
// Při nástroji Vedení jsou navíc vyznačené elektrárny (modře) a odběratelé (zeleně připojení, oranžově bez vedení od elektrárny). Dráty jsou vlastní vrstva nad krajinou, takže se kvůli změně proudu nepřestavuje žádný blok.
import { Mesh, InstancedBufferGeometry, BufferAttribute, InstancedBufferAttribute, ShaderMaterial, Color, Vector3, DoubleSide } from '../vendor/three.min.js';
import { N, NY, SIZE, B, POWER_USE } from '../../src/config.js';
import { state } from '../../src/state.js';
import { powerNet, lineLevel } from '../../src/power.js';
import { wire, power } from './ways.js';
import { Tiles } from './tiles.js';

export const LEVELS = { ok: '#4be36a', weak: '#ffd23c', none: '#ff4b3e' };   // LEVEL v src/powerart.js
const RGB = Object.fromEntries(Object.entries(LEVELS).map(([k, v]) => [k, new Color(v)])), TOOLS = { wire: 1, subst: 1, pline: 1, exportSub: 1, wind: 1, solar: 1, store: 1 };
const SOURCE = '#3f9dff', ON = '#3fd968', OFF = '#ff9d2e';
let mesh = null, users = null, net = null, seen = -1e9, segs = [], key = '', marked = '', group = () => null, hgt = null; export const powerInfo = { shown: false, segs, marks: [] };   // pro test

// Dráty kreslí stejné funkce jako blok krajiny (ways.js); tady se místo do sítě zapíšou do seznamu úseček.
const pen = { sec: 0, isl: null, line: false, box() { /* jen dráty */ }, poly() { /* jen dráty */ }, span(s) { this.isl = powerNet().lineAt(s.a.x, s.a.y) || powerNet().lineAt(s.b.x, s.b.y); this.line = true; },
  beam(x0, y0, z0, x1, y1, z1, w, c, thin) { if (thin && this.isl && w < 0.08) segs.push([x0, y0, z0, x1, y1, z1, this.isl, this.line]); } };
function collect() {
  segs.length = 0; pen.line = false; for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) if (state.wire[y][x]) { pen.isl = net.wireAt(x, y); wire(pen, x, y); } pen.isl = null; power(pen, 0, 0, N, NY);
  const g = mesh.geometry, n = segs.length; if (!g.attributes.a || g.attributes.a.count < n) { const cap = Math.max(256, 2 ** Math.ceil(Math.log2(n + 1))); g.dispose(); for (const k of ['a', 'b', 'c']) g.setAttribute(k, new InstancedBufferAttribute(new Float32Array(cap * 3), 3)); }
  const { a, b } = g.attributes; segs.forEach((s, i) => { a.setXYZ(i, s[0], s[1], s[2]); b.setXYZ(i, s[3], s[4], s[5]); }); a.needsUpdate = b.needsUpdate = true; g.instanceCount = n; key = '';
}
export const levelOfSeg = s => s[7] ? lineLevel(s[6]) : s[6].level;
function paint() { const now = [...net.islands.values()].map(i => i.level[0] + lineLevel(i)[0]).join(''); if (now === key) return; key = now; const c = mesh.geometry.attributes.c; segs.forEach((s, i) => { const q = RGB[levelOfSeg(s)]; c.setXYZ(i, q.r, q.g, q.b); }); c.needsUpdate = true; }
// Koho jde připojit vedením: podniky, které berou proud, města, silniční depa, měnírny a rozvodny. Zdroje mají vlastní barvu.
function marks() {
  const out = [], fed = o => { const i = net.termAt(o); return i && i.plants.length ? ON : OFF; }, put = (o, c) => { const s = SIZE[state.bld[o.y][o.x]] || 1; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) out.push({ x: o.x + x, y: o.y + y, c }); };
  for (const o of [...state.inds.power, ...state.inds.nuclear, ...state.renew]) put(o, SOURCE); for (const k of Object.keys(POWER_USE)) for (const o of state.inds[k] || []) put(o, fed(o)); for (const o of [...state.subs, ...state.exports, ...state.depots.filter(d => !d.rail && !d.air && !d.heli)]) put(o, fed(o));
  const town = new Map(state.towns.map(t => [t.id, fed(t)])); for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) if (state.bld[y][x] === B.HOUSE) { const c = town.get(Math.floor(state.house[y][x] / 8)); if (c) out.push({ x, y, c }); }
  return out;
}
// Každý snímek; přepočítá se nejvýš dvakrát za sekundu a jen když je to vidět.
export function powerFrame(t, rig) {
  const on = !!(TOOLS[state.mode] || group() === 'power'), line = state.mode === 'pline'; powerInfo.shown = on; if (!on) { if (mesh.visible) { mesh.visible = false; seen = -1e9; } if (marked) { marked = ''; powerInfo.marks = []; users.show([]); } return; }
  mesh.material.uniforms.size.value.set(rig.w, rig.h, 0); if (t - seen < 500 && mesh.visible && net === powerNet() && !!marked === line) return; seen = t;
  const now = powerNet(); if (now !== net || state.hgt !== hgt || !mesh.visible) { net = now; hgt = state.hgt; collect(); } paint(); mesh.visible = segs.length > 0;
  if (!line) { if (marked) { marked = ''; powerInfo.marks = []; users.show([]); } return; }
  const m = marks(), h = m.length + m.map(q => q.x + q.y * N + q.c).join(); if (h === marked) return; marked = h || ' '; powerInfo.marks = m; users.show(m, 0.04);
}
export function initPower(scene, openGroup) {
  group = openGroup; const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0;
  mesh = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, side: DoubleSide, uniforms: { size: { value: new Vector3(1, 1, 0) } },
    // čára má na obrazovce vždy aspoň 2,6 bodu, aby šla poznat barva i zdálky; o kousek blíž ke kameře než skutečný drát
    vertexShader: 'attribute vec3 a, b, c; uniform vec3 size; varying vec3 k; void main() { k = c; vec4 p = projectionMatrix * viewMatrix * vec4( a, 1.0 ), q = projectionMatrix * viewMatrix * vec4( b, 1.0 ); if ( p.w < 0.1 || q.w < 0.1 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; } vec2 d = ( q.xy / q.w - p.xy / p.w ) * size.xy; d /= max( length( d ), 1e-4 ); vec4 o = position.x < 0.5 ? p : q; o.xy += vec2( -d.y, d.x ) / size.xy * position.y * 2.6 * o.w; o.z -= 0.0004 * o.w; gl_Position = o; }',
    fragmentShader: 'varying vec3 k; void main() { gl_FragColor = vec4( k, 0.95 ); \n#include <colorspace_fragment>\n }' })); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.visible = false; mesh.renderOrder = 6; scene.add(mesh);
  users = new Tiles(scene, 0.42, 0.24, 3);
}
