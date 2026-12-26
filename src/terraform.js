// Nástroj Krajina: zvedání a snižování rohů terénu a srovnání plochy (jako v OpenTTD).
// Každý změněný roh stojí COST.terra. Okolní rohy se dorovnají, aby svah nebyl strmější než 1 výška na pole.
// Terén nejde měnit pod budovou, silnicí, mostem ani vodou (ani na jejich okrajových rozích). Vodu umí zasypat commitFill v buildings.js.
import { N, NY, T, COST, TERRA_MAX } from './config.js';
import { state } from './state.js';
import { inMap, tileCorners, heightsChanged } from './world.js';
import { spend } from './buildings.js';

// Souřadnice rohu (x, y) = horní roh pole (x, y); rohy jsou v mřížce 0..N.
const CORNER_OFS = [[0, 0], [1, 0], [1, 1], [0, 1]];   // roh pole podle čísla (0 horní, 1 pravý, 2 dolní, 3 levý)
export const cornerOf = (t, i) => ({ x: t.x + CORNER_OFS[i][0], y: t.y + CORNER_OFS[i][1] });

// Smí se pole (x, y) změnit? (tráva nebo les bez budovy, silnice a mostu)
const tileFree = (x, y) => !inMap(x, y) || (state.map[y][x] !== T.WATER && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x]);
// Počet rohů česky: 1 roh, 2–4 rohy, 5 rohů.
export const corners = n => n + (n === 1 ? ' roh' : n < 5 ? ' rohy' : ' rohů');
const cornerFree = (x, y) => tileFree(x - 1, y - 1) && tileFree(x, y - 1) && tileFree(x - 1, y) && tileFree(x, y);

// Spočítá změny terénu: start = seznam rohů {x, y, h}, které mají mít výšku h. Ostatní rohy se dorovnají.
// Vrací { ok, msg, changes: [{x, y, h}], cost }. Nic nemění.
export function planTerra(start) {
  const h = new Map(), get = (x, y) => h.has(y * (N + 1) + x) ? h.get(y * (N + 1) + x) : state.hgt[y][x];
  const queue = [];
  start.forEach(c => { h.set(c.y * (N + 1) + c.x, c.h); queue.push(c); });
  while (queue.length) {
    const c = queue.pop(), v = get(c.x, c.y);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = c.x + dx, y = c.y + dy;
      if ((!dx && !dy) || x < 0 || y < 0 || x > N || y > NY) continue;
      const n = get(x, y), want = n < v - 1 ? v - 1 : n > v + 1 ? v + 1 : n;
      if (want !== n) { h.set(y * (N + 1) + x, want); queue.push({ x, y }); }
    }
  }
  const changes = [];
  h.forEach((v, k) => { const x = k % (N + 1), y = (k - x) / (N + 1); if (v !== state.hgt[y][x]) changes.push({ x, y, h: v }); });
  const cost = changes.length * COST.terra;
  const fail = msg => ({ ok: false, msg, changes, cost });
  if (!changes.length) return fail('Tady už je terén v požadované výšce.');
  if (changes.some(c => c.h > TERRA_MAX)) return fail('Výš už terén zvednout nejde (nejvýš ' + TERRA_MAX + ').');
  if (changes.some(c => c.h < 0)) return fail('Níž už terén snížit nejde.');
  if (changes.some(c => !cornerFree(c.x, c.y))) return fail('Terén nejde měnit pod <b>budovou, silnicí, mostem ani u vody</b> (ke změně: ' + corners(changes.length) + ').');
  if (cost > state.money) return fail('Nemáš dost peněz (' + cost + ' Kč za ' + corners(changes.length) + ').');
  return { ok: true, changes, cost };
}
// Provede plán: zapíše výšky a zaplatí. Vrací hlášku.
function apply(p, at) {
  if (!p.ok) return p.msg;
  p.changes.forEach(c => { state.hgt[c.y][c.x] = c.h; }); heightsChanged();
  spend(p.cost, at.x, at.y);
  return 'Terén upraven: ' + corners(p.changes.length) + ' za ' + p.cost + ' Kč.';
}
// Zapíše výšky rohů (pro tunely: srovnání terénu u vjezdů; peníze si účtuje volající).
export function setHeights(changes) { changes.forEach(c => { state.hgt[c.y][c.x] = c.h; }); heightsChanged(); }
// Zvedne (dir = 1) nebo sníží (dir = -1) roh i pole t.
export function raiseCorner(t, i, dir) {
  const c = cornerOf(t, i);
  return apply(planTerra([{ x: c.x, y: c.y, h: state.hgt[c.y][c.x] + dir }]), t);
}

// ---- srovnání obdélníku tahem ----
// Pole obdélníku mezi a a b (včetně).
export function areaTiles(a, b) {
  const out = [];
  for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) if (inMap(x, y)) out.push({ x, y });
  return out;
}
// Cílová výška = nejnižší roh prvního pole (kde začal tah).
const levelHeight = a => Math.min(...tileCorners(a.x, a.y));
function levelPlan(a, b) {
  const v = levelHeight(a), start = [];
  for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y) + 1; y++) for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x) + 1; x++) start.push({ x, y, h: v });
  return planTerra(start);
}
// Náhled pro ovládání: { tiles: [{x, y, ok}], cost, ok, msg }.
export function planLevel(a, b) {
  const p = levelPlan(a, b), tiles = areaTiles(a, b);
  return { mode: 'level', tiles: tiles.map(t => ({ x: t.x, y: t.y, ok: p.ok })), cost: p.cost, ok: p.ok ? tiles.length : 0, terra: p, height: levelHeight(a) };
}
export const commitLevel = (a, b) => apply(levelPlan(a, b), b);
