// Výškový průběh nové trati s šikmými koleji: kde koleje kopírují terén, kde leží na náspu, kudy stoupají a co to stojí (NAVRH-sikme-svahy.md). Simulace, nezná obrazovku.
// Hledá se nejlevnější průběh po celé délce tahu tak, aby výška na hranici dvou polí byla pro obě stejná. Počítá se v půlkách hladiny.
import { COST } from './config.js';
import { state } from './state.js';
import { rampCode, rampCorners, rawCorners, tileCorners, onRamp, inMap, isRamp, isWallRamp, foundLevel, isRailPassable, railLaneAxis, edgeLevel, railJoined, dgLinks } from './world.js';

export const FILL_MAX = 2;   // nejvyšší násep nad terénem (hladiny), stejně jako základy staveb
const FILL = FILL_MAX * 2, STEP = 2;   // STEP = o kolik smí kolej vystoupat na jednom poli (půlky hladiny); šikmé pole je delší, takže je tam stoupání mírnější než na rovné koleji
const cornerOf = ([dx, dy]) => dx > 0 ? (dy > 0 ? 2 : 1) : dy > 0 ? 3 : 0, diag = d => !!(d && d[0] && d[1]), neg = d => [-d[0], -d[1]];
const EDGE = ([dx, dy]) => dx > 0 ? [1, 2] : dx < 0 ? [0, 3] : dy > 0 ? [2, 3] : [0, 1];
const onAxis = c => (c[0] === c[3] && c[1] === c[2]) || (c[0] === c[1] && c[3] === c[2]);   // rovina nebo rovný svah podél osy x či y
// Výška povrchu c (rohy v hladinách) tam, kudy kolej opouští pole směrem d, v půlkách hladiny. NaN = napříč ke koleji není rovný, kolej tudy vést nemůže.
// beside = spojka mezi dvěma hotovými kolejemi vedle sebe: ta smí vést i z rovného svahu, protože leží přímo na něm a v rohu mají obě pole stejnou výšku.
function portOf(c, d, beside) {
  if (!d) return undefined;
  if (diag(d)) { const i = cornerOf(d); return c[(i + 1) % 4] === c[(i + 3) % 4] || (beside && onAxis(c)) ? c[i] * 2 : NaN; }
  const [p, q] = EDGE(d); return c[p] === c[q] ? c[p] * 2 : NaN;
}
// Cena náspu: každý roh se platí podle toho, o kolik hladin se zvedá (jako základ u rovné koleje).
const fillCost = (c, raw) => Math.ceil(c.reduce((s, h, i) => s + Math.max(0, h - raw[i]), 0) * COST.foundation - 1e-6);
const fits = (c, raw) => c.every((h, i) => h >= raw[i] && h - raw[i] <= FILL_MAX);

// Možné tvary nového pole mezi směry din a dout (kam z pole vedou koleje, null = konec tahu). Vrací [{ c: rohy, f: zápis do state.fnd, cost }].
function shapes(x, y, din, dout, axis, cross) {
  const raw = rawCorners(x, y), top = Math.max(...raw), flat = raw.every(h => h === top), out = [], seen = new Set();
  const add = (c, f, extra = 0) => { if (!seen.has(f) && fits(c, raw)) { seen.add(f); out.push({ c, f, cost: fillCost(c, raw) + extra }); } };
  if (!diag(din) && !diag(dout)) {   // rovná kolej: po svahu, na plošině, nebo na rampě
    const slope = axis === 'x' ? raw[0] === raw[3] && raw[1] === raw[2] : raw[0] === raw[1] && raw[3] === raw[2];
    if (cross) { const now = tileCorners(x, y), L = now.every(h => h === now[0]) ? now[0] : top; if (flat && L === top) return [{ c: raw, f: 0, cost: 0 }]; add([L, L, L, L], L + 1); return out; }   // přejezd leží vodorovně ve výšce silnice
    if (slope) out.push({ c: raw, f: 0, cost: 0 }); if (!slope || !flat) add([top, top, top, top], top + 1);
    for (let h = top + 1; h <= top + FILL_MAX; h++) add([h, h, h, h], h + 1);
    const X = axis === 'x', a0 = Math.max(raw[0], raw[X ? 3 : 1]), a1 = Math.min(raw[0], raw[X ? 3 : 1]) + FILL_MAX;   // jen hrany, které terén dovolí
    for (let a = a0; a <= a1; a++) for (const b of [a - 1, a + 1]) if (b >= 0) { const f = rampCode(X ? 0 : 1, a * 2, b * 2); add(rampCorners(f), f); }
    return out;
  }
  if (flat) out.push({ c: raw, f: 0, cost: 0 });
  if (diag(din) && diag(dout)) {   // průběžná šikmá kolej: rovina nebo rovnoměrné stoupání podél úhlopříčky
    const i = cornerOf(din), k = i % 2, a = k, b = k + 2;
    for (let p = raw[a] * 2; p <= raw[a] * 2 + FILL; p++) for (let q = Math.max(raw[b] * 2, p - STEP); q <= Math.min(raw[b] * 2 + FILL, p + STEP); q++) { if (flat && p === q && p === top * 2) continue; const f = rampCode(2 + k, p, q); add(rampCorners(f), f); }
    return out;
  }
  // Zlom z rovné koleje do šikmé nebo konec šikmé: tři rohy v jedné celé výšce (navazuje na rovnou kolej), roh šikmého spoje nejvýš o půl hladiny jinak: od středu pole k němu je stejný sklon jako na průběžném poli.
  const i = cornerOf(diag(din) ? din : dout); let e0 = 0; raw.forEach((h, j) => { if (j !== i) e0 = Math.max(e0, h); });
  for (let e = e0; e <= e0 + FILL_MAX; e++) for (let h = e * 2 - 1; h <= e * 2 + 1; h++) { if (h < 0 || (flat && h === e * 2 && e === top)) continue; const f = rampCode(4 + i, h, e * 2); add(rampCorners(f), f); }
  return out;
}
// Výška, ve které přes roh mezi šikmo sousedními poli p a q už vede jiná šikmá kolej, nebo null.
function crossingAt(p, q) {
  const dx = q.x - p.x, dy = q.y - p.y; if (!dx || !dy || !inMap(q.x, p.y) || !(state.dg[p.y][q.x] & (1 << [[1, 1], [1, -1], [-1, -1], [-1, 1]].findIndex(d => d[0] === -dx && d[1] === dy)))) return null;
  return tileCorners(q.x, p.y)[cornerOf([-dx, dy])] * 2;
}
// Základ stavby hned vedle rohu, přes který kolej přechází: níž než on by lože vedlo skrz jeho zeď.
const wallAt = (p, q) => Math.max(...[[q.x, p.y], [p.x, q.y]].map(([x, y]) => inMap(x, y) ? foundLevel(x, y) : -1)) * 2;
// Hotová kolej těsně za koncem tahu, ke které by se konec připojil: její výška, aby na ni násep navázal bez schodu.
function meets(x, y, d) {
  const a = x + d[0], b = y + d[1]; if (!inMap(a, b) || !isRailPassable(a, b) || state.rail[b][a] === 2) return null;
  const l = railLaneAxis(a, b); if (l && l !== (d[0] ? 'x' : 'y')) return null; const h = edgeLevel(a, b, -d[0], -d[1]); return h === h ? h * 2 : null;
}
// ---- dlouhé stoupání: v kuse nejvýš CLIMB_MAX hladin (dvě prudká pole za sebou), pak aspoň jedno rovné pole ----
export const CLIMB_MAX = 2;
const RUN = CLIMB_MAX * 2, same = (a, b) => a * b > 0;   // v půlkách hladiny
// Výška, ve které kolej tvaru c opouští pole směrem d; bez směru (konec trati) na protější straně než other, u šikmé uprostřed pole.
const endOf = (c, d, other) => { if (d) return portOf(c, d, true); if (!other) return NaN; return diag(other) ? onRamp(c, 0.5, 0.5) * 2 : portOf(c, neg(other)); };
const links = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(d => railJoined(x, y, ...d)).concat(dgLinks(x, y)), at = (x, y) => state.bridge[y][x] || state.tunnel[y][x] ? null : tileCorners(x, y);
// O kolik hotová kolej v kuse stoupá (+) nebo klesá (−), když se jede z pole (x, y) směrem d. V půlkách hladiny, končí na prvním rovném poli.
function climbFrom(x, y, d) {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    x += d[0]; y += d[1]; if (!inMap(x, y) || !isRailPassable(x, y)) return sum; const c = at(x, y); if (!c) return sum;
    const on = links(x, y).filter(q => q[0] * d[0] + q[1] * d[1] > 0), out = on.find(q => q[0] === d[0] && q[1] === d[1]) || on[0], r = endOf(c, out, neg(d)) - portOf(c, neg(d), true);
    if (!r || (sum && !same(r, sum))) return sum; sum += r; if (!out) return sum; d = out;
  }
  return sum;
}
// Stoupání hotové trati za koncem tahu (pole x, y), kterou tah prodlužuje směrem d (od konce ven). Vrací největší.
const beyond = (x, y, d, old, c) => {
  let best = 0; const dirs = old ? links(x, y).filter(q => q[0] * d[0] + q[1] * d[1] > 0) : diag(d) ? [] : meets(x, y, d) === portOf(c, d) ? [d] : [];
  for (const q of dirs) { const own = old ? endOf(c, q) - onRamp(c, 0.5, 0.5) * 2 : 0, on = climbFrom(x, y, q), v = own && on && !same(own, on) ? 0 : on; if (Math.abs(v) > Math.abs(best)) best = v; } return best;
};
// Vede rovný tah po terénu tak, že by stoupal moc dlouho? (počítá i hotovou trať na obou koncích)
export function longClimb(tiles) {
  if (!tiles.length) return false; const a = tiles[0], b = tiles[1], z = tiles[tiles.length - 1], d = b ? [b.x - a.x, b.y - a.y] : null; if (diag(d)) return false;
  const go = d => {
    const [p, q] = EDGE(d), m = EDGE(neg(d))[0]; let run = -climbFrom(a.x, a.y, neg(d)) / 2, fresh = false;
    for (const t of tiles) { if (!inMap(t.x, t.y)) return false; const c = at(t.x, t.y), r = c && c[p] === c[q] ? c[p] - c[m] : 0; if (!r) { run = 0; fresh = false; } else { run = same(r, run) ? run + r : r; fresh = !isRailPassable(t.x, t.y) || (fresh && same(r, run)); if (fresh && Math.abs(run) > CLIMB_MAX) return true; } }
    const on = climbFrom(z.x, z.y, d) / 2; return fresh && same(on, run) && Math.abs(on + run) > CLIMB_MAX;
  };
  return d ? go(d) : [[1, 0], [0, 1]].some(q => { const l = railLaneAxis(a.x, a.y); return l === (q[0] ? 'x' : 'y') && go(q); });
}
const BREAK = 1e6, MISS = 400;
// path = pole tahu za sebou; kind(i, axis, šikmo) → 'old' (kolej už tam je a dá se použít), 'cross' (kolmý přejezd), 'new', nebo null (nejde).
// Dlouhé souvislé stoupání (víc než CLIMB_MAX hladin bez rovného pole) nové části nepovolí; umí si pomoct náspem, když je před svahem místo.
// Vrací { tiles: [{ x, y, ok, old, f, cost, s: rohy jízdní plochy, din, dout }], link: [spojí se pole i a i + 1?], steep: přerušeno kvůli výšce, fill: polí na náspu, up, down: hladiny }.
export function railProfile(path, kind, opt) {
  const n = path.length, dir = path.map((t, i) => { const q = path[i + 1]; return q ? [q.x - t.x, q.y - t.y] : null; });
  const use = path.map((t, i) => { const a = dir[i - 1], b = dir[i], st = [a, b].find(d => d && !diag(d)); return kind(t, st ? (st[0] ? 'x' : 'y') : null, diag(a) || diag(b)); });
  const cr = path.map((t, i) => path[i + 1] && diag(dir[i]) ? crossingAt(t, path[i + 1]) : null), wall = path.map((t, i) => path[i + 1] && diag(dir[i]) ? wallAt(t, path[i + 1]) : -2), rows = [];
  const beside = i => use[i] === 'old' && use[i + 1] === 'old';   // spoj mezi poli i a i + 1 vede mezi dvěma hotovými kolejemi
  const lay = (i, li, lo) => {   // tvary pole i, když se spojuje s předchozím (li) a s dalším (lo)
    const t = path[i], din = li ? neg(dir[i - 1]) : null, dout = lo ? dir[i] : null;
    if (!use[i]) return li || lo ? [] : [{ cost: 0, no: true }];
    if (use[i] === 'old') { const c = tileCorners(t.x, t.y); return [{ c, cost: 0, old: true }]; }
    const st = [dir[i - 1], dir[i]].find(d => d && !diag(d)), only = !st;   // only = pole jen na šikmé čáře
    if (only && !li && !lo) return [{ cost: 0, no: true }];   // osamělé šikmé pole se nestaví
    const l = shapes(t.x, t.y, din, dout, st && st[0] ? 'x' : 'y', use[i] === 'cross');
    if (li && lo) return l;
    const ends = din || dout ? diag(din || dout) ? [[-(din || dout)[0], 0], [0, -(din || dout)[1]]] : [neg(din || dout)] : [];   // volný konec: kam míří
    if (i && i < n - 1) return l; const want = ends.map(d => [d, meets(t.x, t.y, d)]).filter(q => q[1] !== null);
    return want.length ? l.map(o => ({ ...o, cost: o.cost + want.filter(([d, h]) => portOf(o.c, d) !== h).length * MISS, miss: want.filter(([d, h]) => portOf(o.c, d) !== h).length * MISS })) : l;
  };
  const free = opt && opt.anyClimb, dirAt = (i, on) => i >= 0 && i < n ? on ? dir[i] : null : null;
  for (let i = 0; i < n; i++) {
    const row = new Map(), prev = new Map(), old = use[i] === 'old', t = path[i];   // prev = stavy předchozího pole podle výšky na společné hranici
    if (i) for (const [k, v] of rows[i - 1]) { const l = prev.get(v.h); if (l) l.push([k, v]); else prev.set(v.h, [[k, v]]); } else prev.set('', [['', { cost: 0, run: 0, fresh: false }]]);
    for (const li of i ? [true, false] : [false]) for (const lo of i < n - 1 ? [true, false] : [false]) {
      if ((li && !use[i - 1]) || (lo && !use[i + 1])) continue;
      const din = li ? neg(dir[i - 1]) : null, dout = dirAt(i, lo);
      for (const o of lay(i, li, lo)) {
        const a = li ? portOf(o.c, din, beside(i - 1)) : '', b = lo ? portOf(o.c, dout, beside(i)) : ''; if (a !== a || b !== b || (lo && cr[i] !== null && cr[i] !== b)) continue;
        const l = prev.get(a); if (!l) continue; const add = o.cost + (lo || i === n - 1 ? 0 : BREAK) + (a !== '' && b !== '' ? Math.abs(a - b) * 0.01 : 0) + (b !== '' && b < wall[i] ? MISS : 0);
        let rise = 0, before = 0, after = 0;
        if (!free && (din || dout)) { rise = endOf(o.c, dout, din) - endOf(o.c, din, dout) || 0; if (!i) before = -beyond(t.x, t.y, neg(dout), old, o.c); if (i === n - 1) after = beyond(t.x, t.y, neg(din), old, o.c); }
        for (const [from, p] of l) {
          const was = i ? p.run : before, on = rise && same(was, rise), run = rise ? Math.max(-RUN - 1, Math.min(RUN + 1, on ? was + rise : rise)) : i || din ? 0 : before, fresh = rise ? !old || (on && p.fresh) : false;
          if (fresh && (Math.abs(run) > RUN || (same(after, run) && Math.abs(run + after) > RUN))) continue;   // hotová trať smí stoupat, jak stoupala, nová část ne
          const cost = p.cost + add, key = b + (rise ? '|' + run + (fresh ? 'n' : '') : ''), q = row.get(key); if (!q || cost < q.cost - 1e-9) row.set(key, { cost, o, from, h: b, run, fresh });
        }
      }
    }
    rows.push(row);
  }
  const tiles = [], link = []; let key = null; for (const [k, v] of rows[n - 1]) if (key === null || v.cost < rows[n - 1].get(key).cost) key = k;
  for (let i = n - 1; i >= 0; i--) { const r = rows[i].get(key), o = r.o, t = path[i]; link[i] = r.h !== ''; tiles[i] = { x: t.x, y: t.y, ok: !o.no, old: !!o.old, f: o.f || 0, cost: o.no ? 0 : o.cost - (o.miss || 0), s: o.c, dout: link[i] ? dir[i] : null, h: r.h }; key = r.from; }
  const stop = link.findIndex((l, i) => i < n - 1 && !l && !!use[i] && !!use[i + 1]), steep = stop >= 0, long = steep && !free && !railProfile(path, kind, { anyClimb: true }).steep;   // long = vadí jen moc dlouhé stoupání: postaví se jen kus před ním
  let up = 0, down = 0, fill = 0; tiles.forEach((t, i) => { t.din = i && link[i - 1] ? neg(dir[i - 1]) : null; if (steep && i > stop) return; if (t.cost) fill++; if (i && link[i - 1]) { const mid = c => onRamp(c, 0.5, 0.5), d = mid(t.s) - mid(tiles[i - 1].s); if (d > 0) up += d; else down -= d; } });
  up = Math.round(up * 2) / 2; down = Math.round(down * 2) / 2;
  return { tiles, link, steep, long, stop, reason: steep && !long ? whyBreak(path, use, dir, stop) : null, blocked: use.some(u => !u), fill, up, down };
}
// Proč se pole kolem přerušení i nedají spojit: { kind: 'switch' (hotová kolej tu leží ve svahu), 'height' (koleje v jiné výšce), 'near' (moc málo místa k hotové koleji), by }.
function whyBreak(path, use, dir, i) {
  for (const j of [i, i - 1, i + 1]) if (dir[j] && use[j] && use[j + 1]) {
    const p = path[j], q = path[j + 1], a = use[j] === 'old' ? portOf(tileCorners(p.x, p.y), dir[j], use[j + 1] === 'old') : null, b = use[j + 1] === 'old' ? portOf(tileCorners(q.x, q.y), neg(dir[j]), use[j] === 'old') : null;
    if (a !== a || b !== b) return { kind: 'switch', at: a !== a ? p : q }; if (a !== null && b !== null && a !== b) return { kind: 'height', by: Math.abs(a - b) / 2 };
  }
  return use.includes('old') ? { kind: 'near' } : null;
}
export const isDiag = diag;
// Musí se tah po rovině řešit i s výškami? Ano, když se dotýká šikmé koleje nebo náspu (obyčejné rovné koleje se staví jako dosud).
export function nearSlope(tiles) {
  if (tiles.length < 2) return false; const a = tiles[0], b = tiles[1], y = tiles[tiles.length - 1], z = tiles[tiles.length - 2], ends = [{ x: 2 * a.x - b.x, y: 2 * a.y - b.y }, { x: 2 * y.x - z.x, y: 2 * y.y - z.y }];
  return [...tiles, ...ends].some(t => inMap(t.x, t.y) && (state.dg[t.y][t.x] || isRamp(t.x, t.y) || isWallRamp(t.x, t.y)));
}
