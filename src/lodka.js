// Lodička z garáže a plavání panáčka: kudy se dá po hladině, pohyb lodičky, kterou řídí hráč, a místo, kam ji postavit. Simulace, nezná obrazovku.
// Lodička je auto z garáže (garage.js: k.fun) s příznakem k.boat. Řídí se stejně jako auto v úplné kontrole (k.drive.free), jen pluje po vodních polích. Neplatí se za ni a neuloží se.
// Obchodní lodě (ships.js) plují po středech polí podle trasy, lodička kamkoli. Na jinou hladinu se nedostane: hráz, jez ani zdymadlo nepřekoná, hráč si ji na druhé straně zavolá znovu.
import { SHIP } from './config.js';
import { state } from './state.js';
import { inMap, isPassable } from './world.js';
import { isWater, lakeSize, waterRev } from './ships.js';
import { waterStep, isLock } from './locks.js';
import { wallAt, zoneAt } from './zones.js';
import { piersOf, damStage, PIER } from './hraze.js';
import { modelOf, lenOf } from './trucks.js';
import { playSound } from './wreck.js';

const R = Math.round, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, m) => Math.max(-m, Math.min(m, v));
const HALF = SHIP.hull / 2, WIDE = 0.15, NOSE = 0.06, TURN = 0.055, SPIN = 0.3, DRAG = 0.965, REVERSE = 0.35, KEEL = 0.09, MIN_LAKE = 6;   // jak daleko od břehu se drží bok (pole, půlka šířky je 0,05) a příď se zádí; zatáčení (rad/krok) a jeho část, když loďka stojí; dojezd bez plynu; couvání; jak rychle se dráha srovná s přídí; nejmenší voda, kam se pouští od sídla
// Je na poli nad vodou něco, po čem se chodí nebo jezdí (most)?
export const overWater = (x, y) => isWater(x, y) && (!!state.bridge[y][x] || isPassable(x, y));
// Proč se nedá doplout z vodního pole na sousední (null = dá).
export function flow(ax, ay, bx, by) {
  if (!inMap(bx, by)) return 'okraj mapy'; if (wallAt(bx, by)) return state.road[by][bx] ? 'hráz' : 'proud pod hrází'; if (!isWater(bx, by)) return 'břeh'; if (state.bld[by][bx]) return 'budova';
  if (isLock(bx, by) || !waterStep(ax, ay, bx, by)) return 'zdymadlo'; return state.hgt[by][bx] !== state.hgt[ay][ax] ? 'jiná hladina' : null;
}
const between = (a, b, c, d) => { if (a === c && b === d) return null; if (a === c || b === d) return flow(a, b, c, d); const r = flow(a, b, c, b) || flow(c, b, c, d); return r && (flow(a, b, a, d) || flow(a, d, c, d)) && r; };
// ---- mola u hrází ----
let piers = [], key = null, of = null;
export function pierList() { const l = state.walls || [], k = waterRev() + '|' + l.map(w => damStage(w)).join(''); if (k !== key || of !== state.walls) { key = k; of = state.walls; piers = l.flatMap(piersOf); } return piers; }
// Molo, na kterém bod (x, y) leží (pad = rezerva kolem), nebo null. Po mole se chodí, i když je nad vodou.
export const pierAt = (x, y, pad = 0) => pierList().find(m => { const u = (x - m.x) * m.dx + (y - m.y) * m.dy + 0.5, v = (x - m.x) * m.dy - (y - m.y) * m.dx; return u >= -pad && u < PIER.len + pad && Math.abs(v) < PIER.half + pad; }) || null;
// Loďka přivázaná u nejbližšího mola (nejvýš far polí daleko): místo podél mola, nebo null.
export function pierSpot(x, y, h, far = 14) {
  for (const m of pierList().map(m => ({ m, d: Math.hypot(m.x - x, m.y - y) })).filter(q => q.d <= far).sort((a, b) => a.d - b.d).map(q => q.m)) for (const s of [1, -1]) for (const v of [0.24, 0.28, 0.34]) for (const u of [0.32, 0.4, 0.5]) { const px = m.x + m.dx * (u - 0.5) + m.dy * v * s, py = m.y + m.dy * (u - 0.5) - m.dx * v * s, hd = Math.atan2(m.dy, m.dx); if (floats(px, py, hd, h)) return { x: px, y: py, hd }; }
  return null;
}
// Trup velké lodi: je bod (x, y) v něm (s rezervou)? Vrací, o kolik a kterým směrem se z něj vysunout.
const ships = (x, y) => state.trucks.filter(v => v.ship && v.out && Math.abs(v.x - x) < 5 && Math.abs(v.y - y) < 5);
function inHull(v, x, y) { const c = Math.cos(v.hd || 0), s = Math.sin(v.hd || 0), dx = x - v.x - (v.ox || 0), dy = y - v.y - (v.oy || 0), u = dx * c + dy * s, w = -dx * s + dy * c, a = HALF + 0.05 - Math.abs(u), b = 0.3 - Math.abs(w); return a > 0 && b > 0 ? { d: b, x: -s * (w < 0 ? -b : b), y: c * (w < 0 ? -b : b) } : null; }
// Kolik bodů trupu loďky je mimo vodu nebo v cizí lodi a proč. (x0, y0) = pole, ze kterého se pluje.
function blocked(h, x0, y0, x, y, hd, list) {
  const c = Math.cos(hd), s = Math.sin(hd); let n = 0, why = null; for (const [u, w] of [[h + NOSE, 0], [h * 0.6, WIDE], [h * 0.6, -WIDE], [-h, WIDE], [-h, -WIDE], [-h - NOSE, 0], [0, 0]]) { const a = x + c * u - s * w, b = y + s * u + c * w, r = between(x0, y0, R(a), R(b)) || (list.some(v => inHull(v, a, b)) ? 'loď' : pierList().length && pierAt(a, b, 0.01) ? 'molo' : null); if (r) { n++; why = r; } }
  return { n, why };
}
export const floats = (x, y, hd, h) => isWater(R(x), R(y)) && !isLock(R(x), R(y)) && !wallAt(R(x), R(y)) && !blocked(h, R(x), R(y), x, y, hd, ships(x, y)).n;

// Kolik polí hráč ujel po nových přehradách (úkol příběhu, budovani.js).
function sailed(x, y, v) { const s = state.firm && state.firm.story, d = s && zoneAt(x, y); if (d && d.deep && d.st === 3) s.boat = (s.boat || 0) + v; }
// Jeden krok (volá driveStep): plyn, couvání a kormidlo; u břehu se loďka zastaví nebo se po něm sveze, neponičí se.
export function boatStep(k) {
  const D = k.drive, h = lenOf(k) / 2, list = ships(k.x, k.y), x0 = R(k.x), y0 = R(k.y), at = D ? D.hd : k.back ? k.back.hd : 0;
  for (const v of list) { const q = inHull(v, k.x, k.y); if (q && !between(x0, y0, R(k.x + q.x), R(k.y + q.y))) { k.x += q.x * 0.3; k.y += q.y * 0.3; } }   // velká loď ji odstrčí stranou
  if (!D) { k.v = 0; return true; }
  const m = modelOf(k), top = m.speed, a = top / (m.up * 20); let v = D.sv || 0; if (!D.brake) D.bh = 0; else if (v > 0) D.bh = 1;   // couvá se až dalším sešlápnutím brzdy, stejně jako autem
  v = D.gas && !D.brake ? Math.min(top, v + a * (v < 0 ? 3 : 1)) : D.brake ? (v > 0 ? Math.max(0, v - a * 2.5) : D.bh ? 0 : Math.max(-top * REVERSE, v - a)) : Math.abs(v) < top * 0.01 ? 0 : v * DRAG;
  D.wh = (D.wh || 0) + clamp(clamp(D.steer || 0, 1) - (D.wh || 0), 0.12); const hd = wrap(D.hd + D.wh * TURN * (SPIN + (1 - SPIN) * Math.min(1, Math.abs(v) / (top * 0.4))) * (v < 0 ? -1 : 1)); if (D.go === undefined || Math.abs(v) < top * 0.05) D.go = hd; D.go = wrap(D.go + wrap(hd - D.go) * KEEL);
  const x = k.x + Math.cos(D.go) * v, y = k.y + Math.sin(D.go) * v, now = blocked(h, x0, y0, k.x, k.y, D.hd, list).n, test = (px, py, ph) => { const q = blocked(h, x0, y0, px, py, ph, list); return q.n > now || q.n && between(x0, y0, R(px), R(py)) ? q.why : null; };   // z těsného místa se dá odplout vždy
  const why = test(x, y, hd); D.hit = why; k.path = []; k.face = ((R(hd / (Math.PI / 2)) % 4) + 4) % 4;
  if (!why) { k.x = x; k.y = y; D.hd = hd; sailed(R(x), R(y), Math.abs(v)); } else {
    if (Math.abs(v) > top * 0.3 && !D.bump) playSound('bump'); D.bump = 1; let ok = false; const s = Math.sin(D.hd), c = Math.cos(D.hd);
    for (const [px, py, ph] of [[x, y, D.hd], [k.x, k.y, hd], [x, k.y, D.hd], [k.x, y, D.hd], [k.x - s * 0.008, k.y + c * 0.008, D.hd], [k.x + s * 0.008, k.y - c * 0.008, D.hd]]) if (!test(px, py, ph)) { k.x = px; k.y = py; D.hd = ph; ok = true; break; } v *= ok ? 0.93 : 0.3;
  }
  if (!why) D.bump = 0; D.sv = v; k.v = Math.abs(v); D.sl = 0; return true;
}

// ---- kam loďku postavit ----
// Nejbližší místo na vodě u bodu (x, y), kam se vejde a kam se odtud dá dojít nebo doplavat. step(ax, ay, bx, by) = pravidlo chůze (walk.js). null = voda tu není.
export function boatSpot(x, y, hd, h, step) {
  const tx = R(x), ty = R(y), seen = new Map([[tx + ',' + ty, 0]]), q = [[tx, ty, 0]]; while (q.length) { const [a, b, d] = q.shift(); if (d > 1) continue; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (a + i) + ',' + (b + j); if (!seen.has(n) && !step(a, b, a + i, b + j)) { seen.set(n, d + 1); q.push([a + i, b + j, d + 1]); } } }
  for (let d = 0.22; d < 2.1; d += 0.09) for (let i = 0; i < 16; i++) { const a = hd + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (!seen.has(R(px) + ',' + R(py))) continue; for (const r of [a + Math.PI / 2, a - Math.PI / 2, a, hd]) if (floats(px, py, r, h)) return { x: px, y: py, hd: wrap(r) }; }
  return null;
}
// Voda nejblíž k poli (x, y), na kterou se loďka vejde (od sídla firmy).
export function nearestWater(x, y, h, far = 80) {
  const l = []; for (let b = Math.max(0, R(y) - far); b <= y + far; b++) for (let a = Math.max(0, R(x) - far); a <= x + far; a++) if (isWater(a, b) && !overWater(a, b)) l.push([a, b, Math.hypot(a - x, b - y)]);
  for (const [a, b] of l.sort((p, q) => p[2] - q[2])) if (lakeSize(a, b) >= MIN_LAKE) for (const r of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) if (floats(a, b, r, h)) return { x: a, y: b, hd: r };
  return null;
}
