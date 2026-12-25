// Co je slyšet kolem středu obrazovky (nebo vozidla v kabině): které smyčky ze samples.js, jak hlasitě a jak rychle. Jen čte stav hry.
// Každá funkce vrací { název smyčky: [hlasitost 0–1, rychlost přehrávání, strana] }. Strana (−1 vlevo až 1 vpravo) je jen ve 3D světě (setSide), na 2D mapě undefined.
import { state } from './state.js';
import { T, B, SIZE, INDUSTRY_TYPES } from './config.js';
import { inMap } from './world.js';
import { isTrain, locoOf, modelOf } from './trucks.js';
import { gateClosed } from './crossing.js';
import { look } from './seasons.js';

const near = (k, cx, cy, r) => Math.max(0, 1 - Math.hypot(k.x - cx, k.y - cy) / r);
let side = null; export const setSide = f => { side = f; };   // f(x, y) = strana místa na mapě vůči pohledu
const put = (o, name, vol, rate = 1, x, y) => { if (vol > 0.01 && (!o[name] || o[name][0] < vol)) o[name] = [Math.min(1.3, vol), rate, side ? x === undefined ? 0 : side(x, y) : undefined]; };
const JETS = /^plane_(il62|tu134|a310|b737|a320)$/;   // proudová letadla; ostatní mají vrtule

export function trainLoops(k, vol) {
  const o = {}; if (!k || !(k.v > 0)) return o;
  const l = locoOf(k), sp = Math.min(1.2, k.v / l.speed);
  put(o, l.kind, vol * (0.6 + 0.4 * sp), l.kind === 'steam' ? 0.75 + 0.5 * sp : 0.85 + 0.3 * sp, k.x, k.y);
  put(o, 'rails', vol * 0.6 * sp, 0.75 + 0.35 * sp, k.x, k.y);
  return o;
}
export function roadLoops(cx, cy, zoom, own, ownVol = 1.2) {
  const o = {};
  for (const k of state.trucks) {
    if (!k.out || isTrain(k) || k.air || k.heli || k.ship || !(k.v > 0)) continue;
    const m = modelOf(k), v = k === own ? ownVol : near(k, cx, cy, 10) * zoom * 0.7;
    put(o, m.electric ? 'electric' : 'car', m.electric ? v * 0.5 : v, (k.type === 'bus' ? 0.75 : 0.85) + 0.3 * Math.min(1.2, k.v / m.speed), k.x, k.y);
  }
  return o;
}
export function airLoops(cx, cy, zoom, own, ownVol = 1.2) {
  const o = {};
  for (const k of state.trucks) {
    if (!k.out || !(k.air || k.heli) || k.ph === 'hangar' || k.ph === 'stand' && !(k.v > 0)) continue;
    const v = k === own ? ownVol : near(k, cx, cy, 12) * zoom;
    put(o, k.heli ? 'heli' : JETS.test(k.model) ? 'jet' : 'prop', v, k.heli || k.v > 0 ? 1 : 0.85, k.x, k.y);
  }
  return o;
}
export function shipLoops(cx, cy, zoom, own, ownVol = 1.2) {
  const o = {};
  for (const k of state.trucks) if (k.ship && k.out && k.v > 0) put(o, 'ship', k === own ? ownVol : near(k, cx, cy, 12) * zoom, 0.9 + 0.2 * Math.min(1.2, k.v / modelOf(k).speed), k.x, k.y);
  return o;
}
// Místa: přejezd, podniky, voda, les, město. Mapu prochází jen dvakrát za sekundu.
const WORKS = { lumber: 'saw', sawmill: 'saw', coal: 'mine', quarry: 'mine', sandpit: 'mine', iron: 'mine', smelter: 'factory', factory: 'factory', brick: 'factory', power: 'factory', mill: 'factory', brewery: 'factory' };
let last = {}, at = 0, key = '';
export function placeLoops(cx, cy, zoom) {
  const now = performance.now(), here = Math.round(cx) + ',' + Math.round(cy); if (now - at < 500 && (here === key || now - at < 150)) return last;
  at = now; key = here; const o = {}, R = 6, X = Math.round(cx), Y = Math.round(cy); let wood = 0, wet = 0, town = 0, n = 0;
  for (let y = Y - R; y <= Y + R; y++) for (let x = X - R; x <= X + R; x++) {
    if (!inMap(x, y)) continue;
    const d = Math.hypot(x - cx, y - cy), w = Math.max(0, 1 - d / (R + 1)); n += w;
    if (state.bld[y][x] === B.HOUSE) town += w; else if (state.map[y][x] === T.WATER) wet += w; else if (state.map[y][x] === T.FOREST) wood += w;
    if (gateClosed(x, y)) put(o, 'bell', w * zoom, 1, x, y);
  }
  if (n) {
    const close = Math.min(1, zoom);
    if (look.leaf !== 'bare' && look.snow < 0.2) put(o, 'forest', Math.min(1, wood / n * 1.6) * close * 0.7);   // ptáci v zimě nezpívají
    put(o, 'water', Math.min(1, wet / n * 1.6) * close * 0.6); put(o, 'town', Math.min(1, town / n * 2) * close * 0.6);
  }
  for (const t in WORKS) for (const m of state.inds[t] || []) { const s = SIZE[INDUSTRY_TYPES[t].code]; put(o, WORKS[t], Math.max(0, 1 - Math.hypot(m.x + s / 2 - cx, m.y + s / 2 - cy) / 8) * zoom * 0.7, 1, m.x + s / 2, m.y + s / 2); }
  return last = o;
}
