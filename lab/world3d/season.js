// Roční období ve 3D: barva trávy a listí, holé stromy a sníh na všem, co míří nahoru. Podobu určuje src/seasons.js (jako na 2D mapě); tady se jen plynule přelévá v jednotkách materiálu,
// takže se kvůli období nepřestavuje žádný blok.
import { Vector3 } from '../vendor/three.min.js';
import { look, syncLook, CAB_GRASS, CAB_FOREST } from '../../src/seasons.js';
import { state } from '../../src/state.js';
import { settings } from '../../src/settings.js';
import { syncCrops, flowCrops } from './crops.js';

const one = () => ({ value: new Vector3(1, 1, 1) }), num = () => ({ value: 0 }), ONE = one(), ZERO = num(), grass = one(), wood = one(), leaf = one(), snow = num(), bare = num(), bloom = num();
// Sady hodnot pro materiály: krajina, jehličnany, listnáče a vozidla (na těch sníh neleží).
export const SETS = { land: { uGrass: grass, uWood: wood, uSnow: snow, uBare: ZERO }, con: { uGrass: ONE, uWood: ONE, uSnow: snow, uBare: ZERO }, leaf: { uGrass: ONE, uWood: leaf, uSnow: snow, uBare: bare, uBloom: bloom }, car: { uGrass: ONE, uWood: ONE, uSnow: ZERO, uBare: ZERO } };
const LEAF = { summer: [1, 1, 1], spring: [1.04, 1.1, 0.84], aut1: [1.22, 1.02, 0.8], aut2: [1.62, 0.9, 0.52], aut3: [1.38, 0.76, 0.55], bare: [1.02, 0.74, 0.86] }, BARE = { aut3: 0.45, bare: 1 };
const goal = { grass: new Vector3(1, 1, 1), wood: new Vector3(1, 1, 1), leaf: new Vector3(1, 1, 1), snow: 0, bare: 0 };
const set = (v, a, b) => v.set(...[0, 1, 2].map(i => Math.pow(b ? 1 + (a[i] / b[i] - 1) * 0.5 : a[i], 2.2)));   // barvy se v shaderu násobí v lineárním prostoru
export function syncSeason(now) {
  syncCrops(now); const d = state.day % 360; bloom.goal = settings.seasons !== false && d >= 108 && d < 138 ? 1 : 0; if (now) bloom.value = bloom.goal;   // ovocné stromy kvetou koncem dubna a v květnu
  if (!syncLook() && !now) return; const l = look.leaf; set(goal.grass, CAB_GRASS[l] || CAB_GRASS.summer, CAB_GRASS.summer); set(goal.wood, CAB_FOREST[l] || CAB_FOREST.summer, CAB_FOREST.summer); set(goal.leaf, LEAF[l] || LEAF.summer); goal.snow = look.snow; goal.bare = BARE[l] || 0; if (now) flow(1e9);
}
export function flow(dt) { const a = 1 - Math.exp(-dt * 1.2); grass.value.lerp(goal.grass, a); wood.value.lerp(goal.wood, a); leaf.value.lerp(goal.leaf, a); snow.value += (goal.snow - snow.value) * a; bare.value += (goal.bare - bare.value) * a; bloom.value += (bloom.goal - bloom.value) * a; flowCrops(dt); }
