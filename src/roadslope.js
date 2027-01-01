// Plynulé stoupání silnic a kolejí: kde svah nesedí, stavba se podepře rampou nebo plošinou tak, aby výška na hranici dvou polí byla pro obě stejná. Žádný schod. Simulace, nezná obrazovku.
// Hledá se nejlevnější průběh po celé délce tahu a kousku hotové cesty před ním a za ním (CHAIN polí): i ta se smí přestavět na rampu, takže tah naváže i tam, kde hotová silnice končí na plošině.
// Šikmý tah kolejí a dlouhá stoupání řeší railslope.js; tady jsou silnice, sousedé přejezdů, zastávek a dep a převod schodů ze starších her.
import { B, COST, N, NY, T } from './config.js';
import { state } from './state.js';
import { crownAt } from './zones.js';
import { inMap, rawCorners, tileCorners, rampCode, edgeLevel, roadJoined, railJoined, laneAxis, railLaneAxis, slopeAxis, isPassable, isRailPassable, doorFaces, tubeAt } from './world.js';

export const FILL = 2, CHAIN = 5;   // nejvyšší násep nad terénem (hladiny); kolik hotových polí se smí přestavět
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], EDGE = ([dx, dy]) => dx > 0 ? [1, 2] : dx < 0 ? [0, 3] : dy > 0 ? [2, 3] : [0, 1], neg = d => [-d[0], -d[1]], ax = d => d[0] ? 'x' : 'y';
const ROAD = { grid: () => state.road, other: () => state.rail, joined: roadJoined, lane: laneAxis, pass: isPassable, bay: b => b === B.PAX || b === B.LOAD || b === B.UNLOAD };
const RAIL = { grid: () => state.rail, other: () => state.road, joined: railJoined, lane: railLaneAxis, pass: isRailPassable, bay: () => false, rail: true };
export const kindOf = rail => rail ? RAIL : ROAD;
const BREAK = 1e6, APART = 1e5, MISS = 3000, TOUCH = 45;   // přerušit tah, nenapojit se na konci, nenavázat na vrata nebo zastávku po straně, přestavět hotové pole

// Obyčejné pole hotové cesty, jehož výška se smí změnit: jen silnice (nebo jen rovná kolej), bez stavby, mostu, tunelu a křížení.
const plain = (K, x, y) => K.grid()[y][x] && !(K.rail && K.grid()[y][x] === 2) && !K.other()[y][x] && !state.bld[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.dg[y][x] && state.map[y][x] !== T.WATER && !crownAt(x, y);
const links = (K, x, y) => SIDES.filter(d => K.joined(x, y, ...d));
// Hotová cesta od pole (x, y) dál od (px, py): pole, která se smějí přestavět (soft), a za nimi pevné (fixed).
function chain(K, x, y, px, py, used, max = CHAIN) {
  const out = [];
  for (;;) {
    used.add(y * N + x); const far = links(K, x, y).filter(([dx, dy]) => x + dx !== px || y + dy !== py);
    if (!plain(K, x, y) || far.length > 1 || out.length >= max) { out.push({ x, y, t: 'fixed' }); return out; }
    if (!far.length) { out.push({ x, y, t: 'soft' }); return out; }
    const a = x + far[0][0], b = y + far[0][1]; if (used.has(b * N + a)) { out.push({ x, y, t: 'fixed' }); return out; }   // cesta v kruhu
    out.push({ x, y, t: 'soft' }); px = x; py = y; x = a; y = b;
  }
}
// Výšky vrat dep a zastávek u cesty, které se s polem spojí samy ze strany.
function sideLevels(K, x, y, din, dout) {
  const out = []; for (const d of SIDES) { if ((din && d[0] === din[0] && d[1] === din[1]) || (dout && d[0] === dout[0] && d[1] === dout[1])) continue; const a = x + d[0], b = y + d[1]; if (inMap(a, b) && (doorFaces(a, b, ...neg(d)) && (state.bld[b][a] === B.RDEPOT) === !!K.rail || K.bay(state.bld[b][a]))) { const h = edgeLevel(a, b, ...neg(d)); if (h === h) out.push(h); } }
  return out;
}
// U koruny hráze (do tří polí) smí být násep o stupeň vyšší: údolí pod ní je hlubší než obyčejný svah.
const fillMax = (x, y) => { for (let j = -3; j <= 3; j++) for (let i = Math.abs(j) - 3; i <= 3 - Math.abs(j); i++) if (inMap(x + i, y + j) && crownAt(x + i, y + j)) return FILL + 1; return FILL; };
const NONE = [{ cost: 0, no: true }], fillOf = (x, y, c) => rawCorners(x, y).reduce((s, h, i) => s + Math.max(0, c[i] - h), 0);
// Možné tvary pole mezi směry din a dout (null = tam nic nenavazuje): { a: výška u din, b: výška u dout, f: zápis do state.fnd (undefined = beze změny), cost, pay }.
function shapes(K, n, din, dout, axis) {
  const { x, y } = n; if (!n.t) return din || dout ? [] : NONE;
  if (n.t === 'fixed') { const lane = K.lane(x, y); if ([din, dout].some(d => d && lane && lane !== ax(d))) return []; return [{ a: din && edgeLevel(x, y, ...din), b: dout && edgeLevel(x, y, ...dout), cost: 0, pay: 0 }]; }
  const MAX = fillMax(x, y), raw = rawCorners(x, y), top = Math.max(...raw), low = Math.min(...raw), out = [], side = sideLevels(K, x, y, din, dout), cur = n.t === 'soft' ? tileCorners(x, y) : null, was = cur ? fillOf(x, y, cur) : 0;
  const A = din || dout ? ax(din || dout) : axis || 'x', add = (c, f) => {
    if (n.level !== undefined && (c.some(h => h !== n.level))) return; const flat = c.every(h => h === c[0]), at = d => d ? c[EDGE(d)[0]] : undefined, fill = fillOf(x, y, c), same = cur && c.every((h, i) => h === cur[i]);
    const pay = Math.max(0, fill - was) * COST.foundation; out.push({ a: at(din), b: at(dout), f: same ? undefined : f, c, pay, cost: fill * COST.foundation + (cur && !same ? TOUCH : 0) + (flat ? 0 : 1) + side.filter(h => !flat || h !== c[0]).length * MISS });
  };
  for (let h = top; h <= low + MAX; h++) add([h, h, h, h], top === low && h === top ? 0 : h + 1);
  if (din && dout && (din[0] !== -dout[0] || din[1] !== -dout[1])) return out;   // zatáčka jen na rovině
  const X = A === 'x', p = X ? [0, 3] : [0, 1], q = X ? [1, 2] : [3, 2], p0 = Math.max(raw[p[0]], raw[p[1]]), p1 = Math.min(raw[p[0]], raw[p[1]]) + MAX, q0 = Math.max(raw[q[0]], raw[q[1]]), q1 = Math.min(raw[q[0]], raw[q[1]]) + MAX;
  for (let a = p0; a <= p1; a++) for (const b of [a - 1, a + 1]) if (b >= q0 && b <= q1) add(X ? [a, b, b, a] : [a, a, b, b], fillOf(x, y, X ? [a, b, b, a] : [a, a, b, b]) ? rampCode(X ? 0 : 1, a * 2, b * 2) : 0);
  return out;
}
// Nejlevnější průběh po cestě nodes. brk[i] = cena přerušení mezi poli i a i + 1 (Infinity = nesmí). Vrací { pick: tvar každého pole, link: [navazují i a i + 1?], cost }, nebo null.
function solve(K, nodes, brk, axis) {
  const n = nodes.length, dir = nodes.map((t, i) => i + 1 < n ? [nodes[i + 1].x - t.x, nodes[i + 1].y - t.y] : null), rows = [];
  for (let i = 0; i < n; i++) {
    const row = new Map(), prev = i ? rows[i - 1] : new Map([['', { cost: 0 }]]);
    for (const li of i ? [true, false] : [false]) for (const lo of i + 1 < n ? [true, false] : [false]) {
      const extra = i + 1 < n && !lo ? brk[i] : 0; if (extra === Infinity) continue;
      for (const o of shapes(K, nodes[i], li ? neg(dir[i - 1]) : null, lo ? dir[i] : null, axis)) {
        if ((li && o.a !== o.a) || (lo && o.b !== o.b)) continue; const from = li ? o.a : '', p = prev.get(from); if (!p) continue; const key = lo ? o.b : '', cost = p.cost + o.cost + extra, q = row.get(key); if (!q || cost < q.cost) row.set(key, { cost, o, from, lo });
      }
    }
    rows.push(row);
  }
  const end = rows[n - 1].get(''); if (!end) return null; const pick = [], link = []; let key = ''; for (let i = n - 1; i >= 0; i--) { const r = rows[i].get(key); pick[i] = r.o; link[i] = r.lo; key = r.from; } return { pick, link, cost: end.cost };
}
const changes = (nodes, r) => nodes.map((t, i) => ({ x: t.x, y: t.y, f: r.pick[i].f, c: r.pick[i].c, pay: r.pick[i].pay || 0, t: t.t })).filter(q => q.f !== undefined && q.t === 'soft');

// ---- tah silnice ----
// can(t) = smí tu vzniknout nová silnice (na výšku se nedívá); there(t) = hotová silnice, po které tah smí vést; faces(x, y, dx, dy) = napojí se na ni konec tahu? cross(t) = výška přejezdu přes kolej (undefined = není tu).
// Vrací { tiles: [{ x, y, ok, old, f, c, pay }], more: přestavěná pole mimo tah [{ at: 0 (před začátkem) nebo 1 (za koncem), x, y, f, pay }], stop: za kterým polem tahu je moc velký rozdíl výšek (−1 = nikde), apart: konec se nespojí pro jinou výšku }.
export function roadProfile(tiles, { can, there, faces, cross }) {
  const K = ROAD, n = tiles.length, used = new Set(tiles.map(t => t.y * N + t.x)), dir = n > 1 ? [tiles[1].x - tiles[0].x, tiles[1].y - tiles[0].y] : null, isOld = t => inMap(t.x, t.y) && !!isPassable(t.x, t.y) && !can(t);
  const body = tiles.map((t, i) => {
    if (!isOld(t)) { if (!can(t)) return { x: t.x, y: t.y, t: null }; const level = cross(t); return { x: t.x, y: t.y, t: 'new', ...(level === undefined ? {} : { level }) }; }
    const near = [tiles[i - 1], tiles[i + 1]].filter(Boolean), out = links(K, t.x, t.y).filter(([dx, dy]) => !near.some(q => q.x === t.x + dx && q.y === t.y + dy));
    return { x: t.x, y: t.y, t: plain(K, t.x, t.y) && (!out.length || ((i === 0 || i === n - 1) && out.length === 1)) ? 'soft' : there(t) ? 'fixed' : null, out };
  });
  const tail = (i, d) => {   // co navazuje za koncem tahu
    const t = body[i], q = t.t === 'new' ? d && faces(t.x + d[0], t.y + d[1], ...d) ? d : null : t.t === 'soft' ? t.out[0] : null; if (!q) return []; const x = t.x + q[0], y = t.y + q[1]; if (used.has(y * N + x)) { t.t = t.t === 'soft' ? 'fixed' : t.t; return []; }
    return chain(K, x, y, t.x, t.y, used);
  };
  const lone = n === 1 ? SIDES.filter(d => faces(tiles[0].x + d[0], tiles[0].y + d[1], ...d, true)) : null, straight = lone && lone.length === 2 && lone[0][0] === -lone[1][0];
  const pre = tail(0, lone ? lone[0] && (lone.length === 1 || straight) ? lone[0] : null : neg(dir)).reverse(), post = tail(n - 1, lone ? straight ? lone[1] : null : dir), nodes = [...pre, ...body, ...post], p0 = pre.length;
  const brk = nodes.map((t, i) => i === p0 - 1 ? body[0].t === 'new' ? APART : Infinity : i === p0 + n - 1 ? body[n - 1].t === 'new' ? APART : Infinity : i < p0 || i >= p0 + n ? Infinity : BREAK);
  if (lone && lone.length > 1 && !straight) body[0].level = lone.map(d => edgeLevel(body[0].x + d[0], body[0].y + d[1], ...neg(d))).find(h => h === h && h >= Math.max(...rawCorners(body[0].x, body[0].y)));   // klepnutí do rohu mezi dvě silnice
  const sl = lone && slopeAxis(tiles[0].x, tiles[0].y) === 'y' ? 'y' : 'x', r = solve(K, nodes, brk, sl) || (lone && delete body[0].level && solve(K, nodes, brk, sl)); if (!r) return null;
  const out = body.map((t, i) => { const o = r.pick[p0 + i]; return { x: t.x, y: t.y, ok: !!t.t, old: t.t !== 'new', f: o.f, c: o.c, pay: o.pay || 0 }; }); let stop = -1; for (let i = 0; i + 1 < n && stop < 0; i++) if (!r.link[p0 + i] && body[i].t && body[i + 1].t) stop = i;
  const more = [...changes(pre, { pick: r.pick.slice(0, p0) }).map(q => ({ ...q, at: 0 })), ...changes(post, { pick: r.pick.slice(p0 + n) }).map(q => ({ ...q, at: 1 }))];
  return { tiles: out, more, stop, apart: (!!pre.length && !r.link[p0 - 1]) || (!!post.length && !r.link[p0 + n - 1]) };
}

// ---- úprava hotové cesty kolem jednoho pole ----
// Hotové pole (x, y) má být rovné ve výšce level (přejezd, průjezdná zastávka, místo před vraty). Vrací seznam změn [{ x, y, f, pay }], nebo null, když by vznikl schod.
export function relevel(rail, x, y, level) {
  const K = kindOf(rail), l = links(K, x, y), now = tileCorners(x, y); if (now.every(h => h === level)) return []; const raw = rawCorners(x, y); if (l.length > 2 || level < Math.max(...raw) || level > Math.min(...raw) + FILL) return null;
  const used = new Set([y * N + x]), [p, q] = l.map(d => chain(K, x + d[0], y + d[1], x, y, used)), nodes = [...(p || []).reverse(), { x, y, t: 'soft', level }, ...(q || [])], r = solve(K, nodes, nodes.map(() => Infinity)); return r && changes(nodes, r);
}
// Kde má stát depo nebo zastávka na poli (x, y), aby do ní silnice nebo kolej ze směrů dirs vjížděla bez schodu. Vrací { h: výška podlahy, list: změny cesty, pay }, nebo null. Nic nenavazuje = nejvyšší roh.
export function padFit(rail, x, y, dirs) {
  const K = kindOf(rail), raw = rawCorners(x, y), top = Math.max(...raw), low = Math.min(...raw), near = dirs.map(d => ({ x: x + d[0], y: y + d[1], d })).filter(q => inMap(q.x, q.y) && !!K.pass(q.x, q.y) && !(K.rail && K.grid()[q.y][q.x] === 2) && (!state.bld[q.y][q.x] || state.bld[q.y][q.x] === B.STOP));
  if (!near.length || low + FILL < top) return { h: top, list: [], pay: 0 }; let best = null;
  for (const q of near) for (let h = top; h <= low + FILL; h++) {
    const c = tileCorners(q.x, q.y), bridge = state.bridge[q.y][q.x] || state.tunnel[q.y][q.x] || state.bld[q.y][q.x], lane = K.lane(q.x, q.y); if (bridge && (lane && lane !== ax(q.d) || edgeLevel(q.x, q.y, ...neg(q.d)) !== h)) continue;
    const list = bridge || c.every(v => v === h) || (lane === ax(q.d) && edgeLevel(q.x, q.y, ...neg(q.d)) === h) ? [] : relevel(rail, q.x, q.y, h); if (!list) continue; const pay = list.reduce((s, t) => s + t.pay, 0), cost = pay + (h - top) * 4 * COST.foundation + list.length * TOUCH; if (!best || cost < best.cost) best = { h, list, pay, cost };
  }
  return best;
}
export const applyLevels = list => list.forEach(q => { state.fnd[q.y][q.x] = q.f; });

// ---- schody ----
// O kolik hladin se liší hotové spojení pole (x, y) se sousedem ve směru d (0 = plynulé nebo nespojené).
export function stepAt(rail, x, y, d) { const K = kindOf(rail); if (!K.joined(x, y, ...d) || (tubeAt(x, y) && tubeAt(x + d[0], y + d[1]))) return 0; const a = edgeLevel(x, y, ...d), b = edgeLevel(x + d[0], y + d[1], ...neg(d)); return a === a && b === b ? Math.abs(a - b) : 0; }
export function stepsAround(rail, tiles) { const out = new Map(); for (const t of tiles) for (const d of SIDES) if (inMap(t.x, t.y) && stepAt(rail, t.x, t.y, d)) { const a = Math.min(t.x, t.x + d[0]), b = Math.min(t.y, t.y + d[1]); out.set(a + ',' + b + ',' + ax(d), { x: a, y: b, d: [Math.abs(d[0]), Math.abs(d[1])] }); } return out; }
// Přestaví schod mezi (x, y) a sousedem na rampu. false = nejde to.
export function healStep(rail, x, y, d) {
  const K = kindOf(rail), a = x + d[0], b = y + d[1], used = new Set([y * N + x, b * N + a]), p = chain(K, x, y, a, b, used, 4).reverse(), q = chain(K, a, b, x, y, used, 4), nodes = [...p, ...q], r = solve(K, nodes, nodes.map(() => Infinity)); if (!r) return false; applyLevels(changes(nodes, r)); return true;
}
// Projde celou mapu (nahrání starší hry, nová mapa). Vrací { found, left: [{ x, y, d, rail }] }.
export function healAll() {
  let found = 0; const left = [], at = (x, y) => state.road[y][x] || state.rail[y][x];
  for (let y = 0; y < NY; y++) { const f = state.fnd[y], g = state.fnd[y + 1]; for (let x = 0; x < N; x++) { if (!at(x, y)) continue; for (const d of [SIDES[0], SIDES[2]]) { const a = x + d[0], b = y + d[1]; if (!inMap(a, b) || !(f[x] || (d[0] ? f[a] : g[a]))) continue; for (const rail of [false, true]) if (kindOf(rail).grid()[y][x] && kindOf(rail).grid()[b][a] && stepAt(rail, x, y, d)) { found++; if (stepAt(rail, x, y, d) && !healStep(rail, x, y, d)) left.push({ x, y, d, rail }); } } } }
  return { found, left };
}
export { ROAD, RAIL };
