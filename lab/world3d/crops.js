// Barvy plodin: vrchol pole nese v barvě (složka alfa) jen číslo plodiny a skutečnou barvu i vzor bere z tabulky, která se mění podle dne v roce.
// Změna měsíce proto nepřestavuje žádný blok krajiny a pole nestojí žádné trojúhelníky navíc.
import { Vector4 } from '../vendor/three.min.js';
import { state } from '../../src/state.js';
import { look } from '../../src/seasons.js';
import { CROPS, stageOf } from '../../src/countryside.js';
import { LAY } from './tex.js';

// Podoba podle písmene (fields.js, YEAR): [vzor, barva]; o oranice, s vzešlé řádky, g zelené, y zralé, p posečené, t strniště, l řádky listů, m posekaná louka, R řepka v květu.
export const STAGE = { o: ['field', '#8e6f52'], s: ['field', '#8c9150'], g: ['corn', '#83aa48'], y: ['corn', '#dcb458'], p: ['corn', '#d2b26c'], t: ['field', '#cdb276'], l: ['field', '#5f8240'], m: ['corn', '#b3bd6c'], R: ['corn', '#e8d02a'] };
const OWN = { hay: { g: ['grass', '#8fb552'] }, barley: { g: ['corn', '#9ab85c'], y: ['corn', '#e2c97e'] }, potato: { l: ['field', '#6c8a4a'] }, rape: { g: ['corn', '#6f9e4c'], y: ['corn', '#c3ad62'] } };
const SIZE = CROPS.length * 2 + 2, goal = []; for (let i = 0; i < SIZE; i++) goal.push(new Vector4(0.5, 0.5, 0.3, 0));
export const CROP_U = { uCrop: { value: goal.map(v => v.clone()) } };
export const cropCode = f => (CROPS.indexOf(f.kind) + 1) * 2 + f.late;   // 2 až 15; běžný vrchol má alfu 255
export const cropGLSL = { head: '\nuniform vec4 uCrop[' + SIZE + '];', vert: '\nint cropN = int( color.a * 255.0 + 0.5 ); if ( cropN < ' + SIZE + ' ) { vColor.rgb = pow( color.rgb * uCrop[ cropN ].rgb * 1.25, vec3( 2.2 ) ); vUvl.z = uCrop[ cropN ].w + 0.25; }\nvColor.a = 1.0;' };
let day = -1;
export function syncCrops(now) {
  const d = Math.floor(state.day % 360 / 10); if (d === day && !now) return; day = d;
  CROPS.forEach((k, i) => { for (let l = 0; l < 2; l++) { const s = stageOf(k, state.day, l), [lay, c] = (OWN[k] || {})[s] || STAGE[s], q = parseInt(c.slice(1), 16), v = goal[(i + 1) * 2 + l]; v.set((q >> 16) / 255, ((q >> 8) & 255) / 255, (q & 255) / 255, LAY[lay]); if (look.leaf === 'bare' && s === 'g') { v.x *= 0.95; v.y *= 0.86; v.z *= 0.9; } } }); if (now) flowCrops(1e9);
}
export function flowCrops(dt) { const a = 1 - Math.exp(-dt * 1.2); CROP_U.uCrop.value.forEach((v, i) => { v.lerp(goal[i], a); v.w = goal[i].w; }); }
