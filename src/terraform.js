// Nástroj Krajina: zvedání a snižování rohů terénu a srovnání plochy (jako v OpenTTD).
// Každý změněný roh stojí COST.terra. Okolní rohy se dorovnají, aby svah nebyl strmější než 1 výška na pole.
// Terén nejde měnit pod budovou, silnicí, mostem ani vodou (ani na jejich okrajových rozích). Výjimka: opěrná stěna (wallCode). Vodu umí zasypat commitFill v buildings.js.
import { czk } from './currency.js';
import { N, NY, T, B, COST, TERRA_MAX } from './config.js';
import { state } from './state.js';
import { doomed, zoneNote } from './zones.js';
import { inMap, tileCorners, heightsChanged, isRamp, rawCorners, slopeAxis, rampCode, SLOPED, WALLED, roadJoined, railJoined, edgeLevel, tubeAt } from './world.js';
import { spend, noFlood, floodTiles, digCost, drowns } from './buildings.js';
import { railsTouched } from './traffic.js';

// Souřadnice rohu (x, y) = horní roh pole (x, y); rohy jsou v mřížce 0..N.
const CORNER_OFS = [[0, 0], [1, 0], [1, 1], [0, 1]];   // roh pole podle čísla (0 horní, 1 pravý, 2 dolní, 3 levý)
export const cornerOf = (t, i) => ({ x: t.x + CORNER_OFS[i][0], y: t.y + CORNER_OFS[i][1] });

// Smí se pole (x, y) změnit? (tráva nebo les bez budovy, silnice a mostu)
const tileFree = (x, y) => !inMap(x, y) || (state.map[y][x] !== T.WATER && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x]);
// Počet rohů česky: 1 roh, 2–4 rohy, 5 rohů.
export const corners = n => n + (n === 1 ? ' roh' : n < 5 ? ' rohy' : ' rohů');
// Opěrná stěna: stavba zůstane, kde je, a hlína u jejích rohů se smí měnit oběma směry: nejvýš po její podlahu (stěna se zasype), dolů tak, aby ji aspoň jeden roh držel
// (vznikne stěna). Platí pro stavby na rovné ploše, domy města ve svahu (stojí na podezdívce po nejvyšší roh, floorLevel v lab/world3d/land.js) a silnice i koleje rovně do svahu.
// Netýká se hliněných náspů pod kolejí, mostů, tunelů, vody a pískovny. get = nové výšky. Vrací číslo základu pro state.fnd (rovina: výška + 1, svah: rampCode, u koleje + WALLED), nebo 0, když to nejde.
function wallCode(x, y, get) {
  if (state.map[y][x] === T.WATER || state.bridge[y][x] || tubeAt(x, y) || state.bld[y][x] === B.SANDPIT || isRamp(x, y)) return 0;
  const raw = rawCorners(x, y), next = [get(x, y), get(x + 1, y), get(x + 1, y + 1), get(x, y + 1)], bare = !state.fnd[y][x], c = tileCorners(x, y), top = Math.max(...c);
  const flat = c.every(h => h === top) || (bare && state.bld[y][x] && !state.road[y][x] && !state.rail[y][x]), ax = flat ? null : slopeAxis(x, y);
  const road = state.road[y][x], rail = state.rail[y][x]; if (!flat && (ax === 'bad' || !road === !rail || rail === 2 || state.bld[y][x])) return 0;
  if (!flat && (ax === 'x' ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1]]).some(([dx, dy]) => (road ? roadJoined : railJoined)(x, y, dx, dy) && edgeLevel(x, y, dx, dy) !== edgeLevel(x + dx, y + dy, -dx, -dy))) return 0;   // sousední úsek navazuje se schodem: podepřením by se odpojil
  const S = flat ? [top, top, top, top] : c, held = q => q.some((h, i) => h === S[i]); if (next.some((h, i) => h > S[i])) return 0;
  if (!held(next) && (held(raw) || Math.max(...next) < Math.max(...raw))) return 0;   // dlouhé nádraží může být celé nad zemí: pak stačí, že hlíny neubývá
  return flat ? top + 1 : (rail ? WALLED - SLOPED : 0) + (ax === 'x' ? rampCode(0, c[0] * 2, c[1] * 2) : rampCode(1, c[0] * 2, c[3] * 2));
}

// Spočítá změny terénu: start = seznam rohů {x, y, h}, které mají mít výšku h. Ostatní rohy se dorovnají.
// Vrací { ok, msg, changes: [{x, y, h}], cost }. Nic nemění.
export function planTerra(start, sink, H = 0) {   // sink = pole stažená na hladinu (H = její výška) smí mít i silnici nebo koleje (zničí je voda, viz addWater)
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
  if (changes.some(c => c.h > TERRA_MAX && c.h > state.hgt[c.y][c.x])) return fail('Výš už terén zvednout nejde (nejvýš ' + TERRA_MAX + ').');
  if (changes.some(c => c.h < 0)) return fail('Níž už terén snížit nejde.');
  let open = false; const sunk = [], walls = [], seen = new Set();   // stavby, u kterých se hlína hne: { x, y, f = číslo základu }
  for (const c of changes) for (let j = -1; j <= 0; j++) for (let i = -1; i <= 0; i++) {
    const x = c.x + i, y = c.y + j, k = y * N + x; if (!inMap(x, y) || seen.has(k)) continue; seen.add(k); if (doomed(x, y)) return fail('Terén tu měnit nejde: ' + zoneNote(x, y) + '.'); if (tileFree(x, y)) { open = true; continue; } if (sink && drowns({ x, y }) && get(x, y) === H && get(x + 1, y) === H && get(x + 1, y + 1) === H && get(x, y + 1) === H && !noFlood({ x, y })) { sunk.push({ x, y }); continue; } const f = wallCode(x, y, get); if (f) { walls.push({ x, y, f }); continue; }
    if (state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.bld[y][x] && new Set(tileCorners(x, y)).size > 1) return fail('Terén tu měnit nejde: vede tudy <b>šikmá kolej nebo kolej na hliněném náspu</b>. Jde to u rovné koleje a u koleje, která vede rovně do svahu.');
    return fail('Terén nejde měnit pod <b>budovou, silnicí, mostem ani u vody</b>. U stavby jde stěna zasypat po její úroveň, nebo svah odkopat, dokud ji drží aspoň jeden roh (ke změně: ' + corners(changes.length) + ').');
  }
  if (!open && !sunk.length) return fail('Kolem tohoto rohu jsou <b>samé stavby</b>, takže by se nic viditelného nezměnilo. Vyber roh na kraji, kde stavba sousedí s trávou.');
  if (cost > state.money) return fail('Nemáš dost peněz (' + cost + ' ' + czk() + ' za ' + corners(changes.length) + ').');
  return { ok: true, changes, cost, walls, sunk };
}
// Voda ve výšce H, která se rozlévá sama: řeka nebo jezero (nad přehradou i výš než 0); u hladiny 0 i kanál.
const riverAt = (x, y, H) => inMap(x, y) && state.map[y][x] === T.WATER && state.hgt[y][x] === H && state.hgt[y + 1][x + 1] === H && (!H || !state.stock[y][x]);
// ---- samovolné rozlití vody (jako v OpenTTD) ----
// Pole, která úprava p stáhne na rovinu ve výšce hladiny (0), se zalijí, když přímo nebo přes sebe sousedí s vodou. Louka, která v té výšce ležela už dřív, zůstane suchá:
// výjimka jsou pole rect u Srovnat, které začalo na vodě, ta se vykopou za cenu nástroje Rozšířit vodu. Silnici a koleje voda zničí, budovu, městskou ulici ani pole s vozidlem nezalije. Doplní p.wet a cenu.
function addWater(p, rect, H = 0) {
  if (!p.ok && !(rect && !p.changes.length)) return p; const dry = q => (q.sunk && q.sunk.length ? { ...q, ok: false, msg: 'Terén nejde měnit pod <b>silnicí a kolejemi</b>, dokud k nim nedosáhne voda.' } : q), h = new Map(p.changes.map(c => [c.y * (N + 1) + c.x, c.h])), get = (x, y) => h.has(y * (N + 1) + x) ? h.get(y * (N + 1) + x) : state.hgt[y][x];
  const left = new Map(), try1 = (x, y, dug) => { const k = y * N + x; if (!inMap(x, y) || left.has(k) || get(x, y) !== H || get(x + 1, y) !== H || get(x + 1, y + 1) !== H || get(x, y + 1) !== H || noFlood({ x, y })) return; left.set(k, { x, y, dug }); };
  for (const t of rect || []) try1(t.x, t.y, true); for (const c of p.changes) for (let j = -1; j <= 0; j++) for (let i = -1; i <= 0; i++) try1(c.x + i, c.y + j, false);   // vybraná pole první: za jejich vykopání se platí jako v rovině
  const wet = [], D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], take = k => { wet.push(left.get(k)); left.delete(k); };
  for (const [k, t] of [...left]) if (D4.some(([dx, dy]) => inMap(t.x + dx, t.y + dy) && riverAt(t.x + dx, t.y + dy, H))) take(k);
  for (let i = 0; i < wet.length; i++) for (const [dx, dy] of D4) { const a = wet[i].x + dx, b = wet[i].y + dy, k = b * N + a; if (inMap(a, b) && left.has(k)) take(k); }
  if (!wet.length) return dry(p); if ((p.sunk || []).some(s => !wet.some(t => t.x === s.x && t.y === s.y))) return dry(p); const lost = wet.filter(drowns).length, cost = p.cost + wet.reduce((s, t) => s + (t.dug ? digCost(t) : 0), 0); if (cost > state.money) return { ...p, ok: false, cost, msg: 'Nemáš dost peněz (' + cost + ' ' + czk() + ' i s vodou).' };
  return { ...p, ok: true, msg: '', cost, wet, lost, walls: p.walls || [] };
}
// Snížení (nebo zvednutí, dir = 1) jednoho rohu i s vodou, která se rozlije.
export function planCorner(c, dir) {
  const h = state.hgt[c.y][c.x] + dir, p = planTerra([{ x: c.x, y: c.y, h }], dir < 0, h); if (dir > 0) return p; if (p.ok) return addWater(p, null, h); if (h && ![[-1, -1], [0, -1], [-1, 0], [0, 0]].some(([i, j]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => riverAt(c.x + i + a, c.y + j + b, h)))) return p;
  // u rohu leží silnice nebo koleje: na hladinu klesne celé jejich pole a voda je vezme
  const roads = [[-1, -1], [0, -1], [-1, 0], [0, 0]].map(([i, j]) => ({ x: c.x + i, y: c.y + j })).filter(t => inMap(t.x, t.y) && drowns(t) && !noFlood(t)); if (!roads.length) return p;
  const q = addWater(planTerra([{ x: c.x, y: c.y, h }, ...roads.flatMap(t => [0, 1, 2, 3].map(i => ({ ...cornerOf(t, i), h })))], true, h), null, h); return q.wet || q.cost > state.money ? q : p;
}
// Vykopání polí břehu řeky (nástroj Rozšířit vodu): jejich rohy klesnou na hladinu a pole, která navazují na vodu, se zalijí. null = u řeky neleží.
export function planDig(tiles) {
  const list = tiles.filter(t => inMap(t.x, t.y) && state.map[t.y][t.x] !== T.WATER && !noFlood(t)), D0 = [[1, 0], [-1, 0], [0, 1], [0, -1]], bank = list.flatMap(t => D0.map(([a, b]) => ({ x: t.x + a, y: t.y + b }))).find(t => inMap(t.x, t.y) && riverAt(t.x, t.y, state.hgt[t.y][t.x])), H = bank ? state.hgt[bank.y][bank.x] : 0, river = (x, y) => riverAt(x, y, H), seen = new Set(), key = t => t.y * N + t.x, all = new Map(list.map(t => [key(t), t])), D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const go = list.filter(t => D4.some(([a, b]) => river(t.x + a, t.y + b))); go.forEach(t => seen.add(key(t))); for (let i = 0; i < go.length; i++) for (const [a, b] of D4) { const n = all.get(key({ x: go[i].x + a, y: go[i].y + b })); if (n && !seen.has(key(n))) { seen.add(key(n)); go.push(n); } }
  return go.length ? addWater(planTerra(go.flatMap(t => [0, 1, 2, 3].map(i => ({ ...cornerOf(t, i), h: H }))), true, H), go, H) : null;
}
export const commitDug = (p, at) => apply(p, at);
// Srovnání břehu pro přístav 2 × 2 (ships.js): kousek břehu se stáhne k hladině. shapeLand ho provede, peníze si účtuje přístav.
export function planBank(x, y, L = 0) { const l = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) l.push({ x: x + i, y: y + j, h: L }); return planTerra(l); }
export function shapeLand(p) { p.changes.forEach(c => { state.hgt[c.y][c.x] = c.h; }); p.walls.forEach(w => { state.fnd[w.y][w.x] = w.f; }); heightsChanged(); if (p.walls.length) railsTouched(); }
const poles = n => n + (n < 5 ? ' pole' : ' polí');
// Provede plán: zapíše výšky a zaplatí. Vrací hlášku.
function apply(p, at) {
  if (!p.ok) return p.msg;
  shapeLand(p);
  spend(p.cost, at.x, at.y);
  if (p.wet) floodTiles(p.wet);
  return 'Terén upraven' + (p.changes.length ? ': ' + corners(p.changes.length) : '') + ' za ' + p.cost + ' ' + czk() + '.' + (p.wet ? ' 🌊 Voda zalila <b>' + poles(p.wet.length) + '</b>' + (p.lost ? ' a zničila cestu nebo koleje (' + poles(p.lost) + ')' : '') + '.' : '');
}
// Zapíše výšky rohů (pro tunely: srovnání terénu u vjezdů; peníze si účtuje volající).
export function setHeights(changes) { changes.forEach(c => { state.hgt[c.y][c.x] = c.h; }); heightsChanged(); }
// Zvedne (dir = 1) nebo sníží (dir = -1) roh i pole t.
export function raiseCorner(t, i, dir) {
  const c = cornerOf(t, i);
  return apply(planCorner(c, dir), t);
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
  const wetStart = state.map[a.y][a.x] === T.WATER, H = wetStart && !state.stock[a.y][a.x] ? v : 0, p = planTerra(start, wetStart, H); return wetStart ? addWater(p, areaTiles(a, b), H) : p;   // tah z vody ji rozšíří, tah ze země jen srovná (třeba místo pro přístav)
}
// Náhled pro ovládání: { tiles: [{x, y, ok}], cost, ok, msg }.
export function planLevel(a, b) {
  const p = levelPlan(a, b), tiles = areaTiles(a, b);
  return { mode: 'level', tiles: tiles.map(t => ({ x: t.x, y: t.y, ok: p.ok, wet: !!p.wet && p.wet.some(w => w.x === t.x && w.y === t.y) })), cost: p.cost, ok: p.ok ? tiles.length : 0, terra: p, height: levelHeight(a) };
}
export const commitLevel = (a, b) => apply(levelPlan(a, b), b);
