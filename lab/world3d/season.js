// Roční období ve 3D: barva trávy a listí, holé stromy a sníh na všem, co míří nahoru. Podobu určuje src/seasons.js (jako na 2D mapě); tady se jen plynule přelévá v jednotkách materiálu,
// takže se kvůli období nepřestavuje žádný blok.
import { Vector3 } from '../vendor/three.min.js';
import { look, seasonDay, syncLook, CAB_GRASS, CAB_FOREST } from '../../src/seasons.js';
import { settings } from '../../src/settings.js';
import { syncCrops, flowCrops } from './crops.js';

const one = () => ({ value: new Vector3(1, 1, 1) }), num = () => ({ value: 0 }), ONE = one(), ZERO = num(), grass = one(), wood = one(), leaf = one(), snow = num(), bare = num(), bloom = num(), aut = num();
// Sady hodnot pro materiály: krajina, jehličnany, listnáče a vozidla (na těch sníh neleží).
export const SETS = { land: { uGrass: grass, uWood: wood, uSnow: snow, uBare: ZERO }, con: { uGrass: ONE, uWood: ONE, uSnow: snow, uBare: ZERO }, leaf: { uGrass: ONE, uWood: leaf, uSnow: snow, uBare: bare, uBloom: bloom, uAut: aut }, car: { uGrass: ONE, uWood: ONE, uSnow: ZERO, uBare: ZERO } };
// Listí se mění plynule po dnech: rašení v březnu a dubnu, světlá zeleň do konce května, žloutnutí od září, opad od poloviny října.
const ramp = (d, a, b) => Math.max(0, Math.min(1, (d - a) / (b - a))), YOUNG = [1.13, 1.16, 0.76], PLAIN = [1, 1, 1];
export const leafAt = d => ({ young: ramp(d, 84, 96) * (1 - ramp(d, 142, 166)), aut: ramp(d, 244, 298) * (1 - ramp(d, 330, 358)), bare: d < 200 ? 1 - ramp(d, 82, 112) : ramp(d, 278, 318), bloom: ramp(d, 102, 110) * (1 - ramp(d, 132, 142)), litter: d < 200 ? 0.5 * (1 - ramp(d, 40, 90)) : ramp(d, 268, 306) * (1 - 0.5 * ramp(d, 330, 359)) });
let fallen = 0; export const litter = () => fallen;   // podíl spadaného listí na zemi 0–1 (grove.js)
const goal = { grass: new Vector3(1, 1, 1), wood: new Vector3(1, 1, 1), leaf: new Vector3(1, 1, 1), snow: 0, bare: 0 };
const set = (v, a, b) => v.set(...[0, 1, 2].map(i => Math.pow(b ? 1 + (a[i] / b[i] - 1) * 0.5 : a[i], 2.2)));   // barvy se v shaderu násobí v lineárním prostoru
export function syncSeason(now) {
  syncCrops(now); const q = leafAt(seasonDay()); bloom.goal = q.bloom; aut.goal = q.aut; goal.bare = q.bare; fallen = look.level > 2 ? 0 : q.litter; set(goal.leaf, PLAIN.map((v, i) => v + (YOUNG[i] - v) * q.young)); if (now) flow(1e9);   // ovocné stromy kvetou koncem dubna a v květnu
  if (!syncLook() && !now) return; const l = look.leaf; set(goal.grass, CAB_GRASS[l] || CAB_GRASS.summer, CAB_GRASS.summer); set(goal.wood, CAB_FOREST[l] || CAB_FOREST.summer, CAB_FOREST.summer); goal.snow = look.snow; if (now) flow(1e9);
}
export function flow(dt) { const a = 1 - Math.exp(-dt * 1.2); grass.value.lerp(goal.grass, a); wood.value.lerp(goal.wood, a); leaf.value.lerp(goal.leaf, a); snow.value += (goal.snow - snow.value) * a; bare.value += (goal.bare - bare.value) * a; for (const u of [bloom, aut]) u.value += (u.goal - u.value) * a; flowCrops(dt); }
