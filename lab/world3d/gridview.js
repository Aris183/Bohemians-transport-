// Mřížka terénu při stavění: čáry na hranicích polí, odstín svahů (dole tmavý, nahoře světlý) a vrstevnice v půlce výšky. Kreslí ji materiál krajiny (tex.js) jen na zemi, takže nepřidává
// žádné čáry ani volání; vypnutá nestojí skoro nic. U nástrojů terénu navíc čísla výšek u prstu a okolních rohů.
import { Vector3 } from '../vendor/three.min.js';
import { N, NY } from '../../src/config.js';
import { state } from '../../src/state.js';
import { M, LEV } from './land.js';
import { covered } from './screen.js';

export const GRID = { uGrid: { value: 0 }, uGridC: { value: new Vector3() } };   // síla 0 až 1; střed a poloměr v polích
export const MODES = { build: 'při stavění', always: 'vždy', never: 'nikdy' };
export const nextMode = m => ({ build: 'always', always: 'never' })[m] || 'build';
export const TAG = 0.25;   // zemina a cesty mají k číslu vrstvy textury přičteno tolik: podle toho je materiál odliší od střech a zdí
export const gridCode = {
  vert: '\nvGrid = vec3( position.x / ' + M + '.0, position.y / ' + LEV + ', position.z / ' + M + '.0 );', head: '\nvarying highp vec3 vGrid;', uni: ' uniform float uGrid; uniform highp vec3 uGridC;',
  frag: `
if ( uGrid > 0.0 && fract( vUvl.z + 0.05 ) > 0.2 && vUp > 0.4 ) {
  float gA = uGrid * ( 1.0 - smoothstep( uGridC.z * 0.5, uGridC.z, distance( vGrid.xz, uGridC.xy ) ) ); highp vec3 gW = vGrid * vec3( ${M}.0, ${LEV}, ${M}.0 );
  vec2 gF = max( fwidth( vGrid.xz ), vec2( 1e-5 ) ), gD = abs( fract( vGrid.xz + 0.5 ) - 0.5 ) / gF; float gL = min( gD.x, gD.y ), gK = 1.0 - smoothstep( 0.1, 0.34, max( gF.x, gF.y ) );
  float gS = smoothstep( 0.012, 0.04, 1.0 - abs( normalize( cross( dFdx( gW ), dFdy( gW ) ) ).y ) ), gH = fract( vGrid.y + 0.002 );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * mix( vec3( 0.38, 0.27, 0.26 ), vec3( 1.5, 1.2, 0.8 ), gH ), gS * gA * 0.8 );
  float gC = gS * ( 1.0 - smoothstep( 0.8, 1.8, abs( gH - 0.5 ) / max( fwidth( vGrid.y ), 1e-5 ) ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 1.0, 0.62, 0.12 ), gC * gA * gK * 0.85 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.85, 0.9, 0.8 ), ( 1.0 - smoothstep( 1.6, 2.8, gL ) ) * gA * gK * 0.3 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.012, 0.03, 0.035 ), ( 1.0 - smoothstep( 0.6, 1.5, gL ) ) * gA * gK * 0.72 );
}` };

const NUM = { raise: 1, lower: 1, level: 1 }, P = { x: 0, y: 0, z: 0 }; let at = null, mode = null, box = null, tags = [];
export function focus(t) { if (t) at = { x: t.x, y: t.y }; }   // pole nebo roh u prstu; po puštění čísla zůstanou, dokud se nástroj nezmění
const off = () => { for (const q of tags) if (q.on) { q.on = false; q.e.style.display = 'none'; } };
function numbers(project) {
  if (!box) { box = document.createElement('div'); box.id = 'levels'; document.getElementById('names').after(box); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const e = document.createElement('div'); e.style.display = 'none'; box.append(e); tags.push({ e, i, j, on: false, r: Math.max(Math.abs(i), Math.abs(j)) }); } tags.sort((a, b) => a.r - b.r); }
  const h0 = state.hgt[at.y][at.x]; project(at.x * M, h0 * LEV, at.y * M, P); const cx = P.x, cy = P.y; let near = 1e9; for (const [i, j] of [[1, 0], [0, 1]]) { project((at.x + i) * M, h0 * LEV, (at.y + j) * M, P); near = Math.min(near, Math.hypot(P.x - cx, P.y - cy)); }
  for (const q of tags) {
    const x = at.x + q.i, y = at.y + q.j, on = x >= 0 && y >= 0 && x <= N && y <= NY && near * (q.r || 1) > 19 * (q.r === 2 ? 2 : 1); if (on !== q.on) { q.on = on; q.e.style.display = on ? '' : 'none'; } if (!on) continue;
    const h = state.hgt[y][x], c = (q.r ? '' : 'mid ') + (h > h0 ? 'up' : h < h0 ? 'down' : 'same'); if (q.h !== h) q.e.textContent = q.h = h; if (q.c !== c) q.e.className = q.c = c;
    project(x * M, h * LEV + 0.5, y * M, P); const X = Math.round(P.x), Y = Math.round(P.y), hid = covered(X - 10, Y - 9, X + 10, Y + 9); if (hid !== q.hid) { q.hid = hid; q.e.style.visibility = hid ? 'hidden' : ''; } if (X !== q.x || Y !== q.y) { q.x = X; q.y = Y; q.e.style.transform = 'translate(' + X + 'px,' + Y + 'px) translate(-50%,-50%)'; }
  }
}
export function gridFrame(dt, rig, view, project) {
  if (mode !== state.mode) { mode = state.mode; at = null; } const ride = document.body.classList.contains('ride'), want = view.grid !== 'never' && !ride && (state.mode || view.grid === 'always') ? 1 : 0, u = GRID.uGrid; u.value += Math.max(-dt * 5, Math.min(dt * 5, want - u.value));
  if (u.value) GRID.uGridC.value.set(rig.x / M, rig.z / M, Math.max(16, Math.min(90, rig.d / M * 1.5)));
  if (at && NUM[mode] && view.grid !== 'never' && !ride) numbers(project); else off();
}
