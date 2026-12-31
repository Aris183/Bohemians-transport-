// Kde je cesta přerušená: když vozidlo nenajde cestu k cíli, řekne místo a důvod (chybí pole silnice, dvě silnice vedle sebe se nespojily, jiná výška, jednosměrka, zavřený most). Simulace, nezná obrazovku.
import { N, NY } from './config.js';
import { state } from './state.js';
import { edgeLevel, inMap, isPassable, isRailPassable, isWired, railJoined, roadJoined, dgAllowed, dgLinks, hop, stopTiles, stW, stH } from './world.js';
import { mayGo } from './oneway.js';
import { shutCells } from './valka.js';

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], REACH = 60;   // REACH = na kolik polí od cíle se ještě hledá mezera
const at = (x, y) => y * N + x;
// Všechna pole, kam se dá dojet z polí starts. strict = i podle jednosměrek a zavřených mostů, jinak jen podle toho, co je spojené.
function flood(rail, starts, strict) {
  const seen = new Uint8Array(N * NY), q = [], shut = strict && shutCells(), pass = rail ? isRailPassable : isPassable, joined = rail ? railJoined : roadJoined; for (const s of starts) if (inMap(s.x, s.y) && !seen[at(s.x, s.y)]) { seen[at(s.x, s.y)] = 1; q.push(at(s.x, s.y)); }
  for (let i = 0; i < q.length; i++) {
    const x = q[i] % N, y = (q[i] - x) / N;
    for (const [dx, dy] of rail && state.dg[y][x] ? [...SIDES, ...dgLinks(x, y)] : SIDES) {
      const h = state.deep && !(dx && dy) ? hop(rail, x, y, dx, dy) : null, a = h ? h.x : x + dx, b = h ? h.y : y + dy; if (!inMap(a, b) || seen[at(a, b)] || !pass(a, b)) continue;
      if (h) { seen[at(a, b)] = 1; q.push(at(a, b)); continue; } if (dx && dy ? !dgAllowed(a, b) || !dgAllowed(x, y) : !joined(x, y, dx, dy)) continue; if (strict && ((shut && shut.has(at(a, b))) || (!rail && !mayGo(x, y, dx, dy)))) continue;
      seen[at(a, b)] = 1; q.push(at(a, b));
    }
  }
  return { seen, q };
}
const tilesOf = st => { const out = []; for (const t of stopTiles(st)) for (let i = 0; i < (st.more ? 1 : stW(st)); i++) for (let j = 0; j < (st.more ? 1 : stH(st)); j++) out.push({ x: t.x + i, y: t.y + j }); return out; };
// Mezera mezi místem from { x, y } a poli to. Vrací { x, y, n: kolik polí chybí (0 = leží vedle sebe), why }, nebo null, když cesta vede.
export function gapBetween(rail, from, to) {
  const A = flood(rail, [from]), W = rail ? 'koleje' : 'silnice', joins = to.some(t => inMap(t.x, t.y) && A.seen[at(t.x, t.y)]);
  if (joins) {
    const S = flood(rail, [from], true); if (to.some(t => S.seen[at(t.x, t.y)])) return null; let best = null, d0 = Infinity;   // síť souvisí, ale nesmí se tudy
    for (const c of S.q) { const x = c % N, y = (c - x) / N; for (const [dx, dy] of SIDES) { const a = x + dx, b = y + dy; if (!inMap(a, b) || S.seen[at(a, b)] || !A.seen[at(a, b)] || !(rail ? railJoined : roadJoined)(x, y, dx, dy)) continue; const d = Math.abs(a - to[0].x) + Math.abs(b - to[0].y), shut = shutCells(); if (d < d0) { d0 = d; best = { x: a, y: b, n: 0, why: shut && shut.has(at(a, b)) ? 'most je zavřený' : 'brání tu jednosměrka' }; } } }
    return best;
  }
  const Z = flood(rail, to), prev = new Int32Array(N * NY).fill(-1), q = []; for (const c of Z.q) { prev[c] = c; q.push(c); }   // z cílové sítě se hledá nejbližší pole sítě vozidla
  const far = new Uint8Array(N * NY);
  for (let i = 0; i < q.length; i++) {
    const c = q[i], x = c % N, y = (c - x) / N; if (far[c] > REACH) break;
    for (const [dx, dy] of SIDES) {
      const a = x + dx, b = y + dy; if (!inMap(a, b) || prev[at(a, b)] >= 0) continue; prev[at(a, b)] = c; far[at(a, b)] = far[c] + 1;
      if (!A.seen[at(a, b)]) { q.push(at(a, b)); continue; }
      const n = far[c]; if (!n) { const h = edgeLevel(a, b, -dx, -dy), g = edgeLevel(x, y, dx, dy); return { x: a, y: b, n: 0, why: h === h && g === g && h !== g ? W + ' tu leží v různé výšce' : 'dvě ' + W + ' vedle sebe tu nejsou spojené' }; }
      let m = at(a, b); for (let j = 0; j < Math.ceil(n / 2); j++) m = prev[m]; return { x: m % N, y: Math.floor(m / N), n, why: 'chybí tu ' + n + (n === 1 ? ' pole ' : n < 5 ? ' pole ' : ' polí ') + (rail ? 'kolejí' : 'silnice') };
    }
  }
  const t = to[0]; return { x: t.x, y: t.y, n: REACH, why: 'k cíli odsud nevede žádná ' + (rail ? 'kolej' : 'silnice') };
}
// Přerušení na cestě vozidla k cíli st (zastávka nebo depo). Výsledek se chvíli pamatuje, aby otevřené okno nic nestálo.
const memo = new WeakMap(), KEEP = 40;
export function routeGap(k, st, rail) {
  if (!st) return null; const x = Math.round(k.x), y = Math.round(k.y), key = [x, y, st.x, st.y, state.paused ? state.money : ''].join(), m = memo.get(k); if (m && m.key === key && Math.abs(state.day - m.day) < KEEP) return m.gap;
  const gap = gapBetween(rail, { x, y }, st.w || st.kind || st.port ? tilesOf(st) : [st]); memo.set(k, { key, day: state.day, gap }); return gap;
}
export const gapNow = k => (memo.get(k) || {}).gap || null;   // naposledy spočítané místo (pro značku v mapě)
export const forgetGap = k => memo.delete(k);
export const gapText = g => g ? ': ' + g.why + ' <button data-go="' + g.x + ',' + g.y + '">📍 Ukázat</button>' : '';
