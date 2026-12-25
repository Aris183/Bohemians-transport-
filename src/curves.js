// Velké kolejové oblouky: zlom koleje o 45° (rovná kolej přechází do šikmé) se rozprostře na několik polí: přechodnice (kolej se začne stáčet pozvolna), kružnice a zase přechodnice.
// Jen vzhled: simulace jede po středech polí, nic se neukládá. Kolejnice (railart.js), vlaky i trolej (renderer.js) berou tvar odsud, proto do sebe sedí.
// Dva zlomy blízko sebe (rovně – šikmo – rovně) se spojí do jednoho čtvrtkruhu; přesně takovou trať pokládá tah „do rohu“ (cornerParts v buildings.js).
import { state } from './state.js';
import { DG, dgLinks, isFlat, inMap, isRamp, tileCorners } from './world.js';
import { T } from './config.js';

export const T_MAX = 3, T_NEAR = 1.5;           // jak daleko od zlomu smí oblouk nejvýš začít (v polích). Nad T_NEAR sahá štěrk na sousední pole uvnitř oblouku, to musí být volné a stejně vysoko (clear); jinak vyjde oblouk menší.
const EASE = [0.08, 0.22], STEPS = 48, BED = 0.24, S2 = Math.SQRT2, R2 = Math.SQRT1_2;
// Tvar oblouku o 45° s délkou 1: křivost na začátku a na konci plynule naběhne (EASE = jak dlouhá část: malý oblouk, velký oblouk), strana, kterou oblouk navazuje rovnou na další, ne. pts = [x, y, úhel], ta a td = délky tečen od zlomu.
const SHAPES = EASE.map(E => [0, 1, 2, 3].map(f => {
  const k = s => { const u = f & 1 ? Math.min(1, s / E) : 1, v = f & 2 ? Math.min(1, (1 - s) / E) : 1, w = Math.min(u, v); return w * w * (3 - 2 * w); };
  const N = STEPS * 8, th = [0]; for (let i = 0; i < N; i++) th.push(th[i] + k((i + 0.5) / N)); const q = Math.PI / 4 / th[N]; let x = 0, y = 0; const pts = [[0, 0, 0]];
  for (let i = 0; i < N; i++) { const a = (th[i] + th[i + 1]) / 2 * q; x += Math.cos(a) / N; y += Math.sin(a) / N; if ((i + 1) % 8 === 0) pts.push([x, y, th[i + 1] * q]); }
  return { pts, ta: x - y, td: y * S2 };
}));
let bends = [], byTile = new Map(), near = new Map(), edge = new Set(), sig = null, size = 0;
const key = (x, y) => y * 4096 + x, push = (m, x, y, v) => { const k = key(x, y), l = m.get(k); if (!l) m.set(k, [v]); else if (!l.includes(v)) l.push(v); };

// Obyčejná kolej na rovině: bez silnice, budovy, mostu a tunelu (tam musí kolej zůstat uprostřed pole). Semafor oblouku nevadí, stojí podle něj (sigpose.js).
const plain = (x, y) => inMap(x, y) && state.rail[y][x] && !state.road[y][x] && !state.bld[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && (isRamp(x, y) || isFlat(x, y));   // na náspu (rampě) se oblouk kreslí taky, výška se bere podle osy tratě (mid)
const bit = (dx, dy) => 1 << DG.findIndex(d => d[0] === dx && d[1] === dy);
// Zlom na poli: jedno rovné rameno A a jeden šikmý spoj D, které svírají tupý úhel.
function vertex(x, y, armsOf) {
  if (!plain(x, y) || state.rail[y][x] !== 1 || !state.dg[y][x]) return null;
  const D = dgLinks(x, y); if (D.length !== 1) return null;
  const A = armsOf(x, y); if (A.length !== 1 || A[0][0] * D[0][0] + A[0][1] * D[0][1] > 0) return null;
  return { A: A[0], D: D[0] };
}
// Kolik místa má oblouk na rovné a na šikmé straně: po obyčejné kolej bez odboček, ke druhému zlomu nejvýš do půlky. Vrací [místo, druhý zlom hned za ním].
function roomA(v, x, y, armsOf) {
  let room = 0.5;
  for (let i = 1; i <= T_MAX * 2; i++) {
    const a = x + v.A[0] * i, b = y + v.A[1] * i, o = vertex(a, b, armsOf); if (o) return [Math.max(0.5, Math.min(room + 0.5, i / 2)), o];
    if (!plain(a, b) || state.dg[b][a] || armsOf(a, b).length !== 2 || !armsOf(a, b).every(q => q[0] * v.A[0] + q[1] * v.A[1])) return [room];
    room = i + 0.5;
  }
  return [room];
}
function roomD(v, x, y, armsOf) {
  const [dx, dy] = v.D, both = bit(dx, dy) | bit(-dx, -dy); let room = 0.5;
  for (let i = 1; i * S2 <= T_MAX * 2; i++) {
    const a = x + dx * i, b = y + dy * i, side = inMap(a, b - dy) && state.dg[b - dy][a] & bit(-dx, dy);   // side = tudy vede jiná šikmá kolej napříč
    if (side) return [room]; const o = vertex(a, b, armsOf); if (o) return [i * S2 / 2, o];
    if (!plain(a, b) || state.rail[b][a] !== 2 || state.dg[b][a] !== both) return [room];
    room = (i + 0.5) * S2;
  }
  return [room];
}
const spin = v => { const m = [-v.A[0], -v.A[1]]; return Math.sign(m[0] * v.D[1] - m[1] * v.D[0]); };   // na kterou stranu se kolej stáčí od rovné k šikmé
// Smí štěrk velkého oblouku na pole (x, y) vedle trati? Volná tráva ve stejné výšce.
function clear(x, y, h) { if (!inMap(x, y) || state.map[y][x] === T.WATER || state.map[y][x] === T.FOREST || state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.bridge[y][x] || state.tunnel[y][x]) return false; return tileCorners(x, y).every(q => q === h); }
function spills(b) {   // zasahoval by oblouk do obsazeného souseda?
  const h = tileCorners(b.x, b.y)[0];
  for (let i = 1; i < 24; i++) { const u = (b.ta + b.td) * i / 24 - b.ta, p = arcAt(b, u); for (const o of [-BED, BED]) {
    const X = Math.round(b.x + p[0] - Math.sin(p[2]) * o), Y = Math.round(b.y + p[1] + Math.cos(p[2]) * o); if (state.rail[Y] && state.rail[Y][X] && (state.dg[Y][X] || (X - b.x) * b.A[1] === (Y - b.y) * b.A[0]) && tileCorners(X, Y).every(q => q === h)) continue; if (!clear(X, Y, h)) return true; } }
  return false;
}
function hash() {
  let h = state.map.length;
  for (let y = 0; y < state.rail.length; y++) { const r = state.rail[y], d = state.dg[y], o = state.road[y], c = state.bld[y], b = state.bridge[y], t = state.tunnel[y], u = state.cut[y], f = state.fnd[y]; for (let x = 0; x < r.length; x++) if (r[x] || c[x] || b[x] || t[x] || o[x]) h = Math.imul(h, 31) + x + r[x] * 7 + d[x] * 331 + (o[x] ? 17 : 0) + c[x] * 5003 + b[x] * 5 + t[x] * 41 + u[x] * 70001 + (f[x] >= 4096 ? f[x] * 13 : 0) | 0; }
  return h;
}
// Volá se na začátku kreslení; oblouky se počítají znovu, jen když se koleje změnily. armsOf(x, y) = rovná ramena koleje na poli.
export function syncCurves(armsOf) {
  const h = hash(); if (h === sig && size === state.rail.length) return; sig = h; size = state.rail.length;
  bends = []; byTile = new Map(); near = new Map(); edge = new Set();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (state.dg[y][x]) {
    const v = vertex(x, y, armsOf); if (!v) continue;
    const [ra, va] = roomA(v, x, y, armsOf), [rd, vd] = roomD(v, x, y, armsOf), m0 = [-v.A[0], -v.A[1]], m1 = [v.D[0] * R2, v.D[1] * R2], th = Math.atan2(m0[0] * m1[1] - m0[1] * m1[0], m0[0] * m1[0] + m0[1] * m1[1]);
    const b = { x, y, A: v.A, D: v.D, m1, a0: Math.atan2(m0[1], m0[0]), sg: Math.sign(th) };
    for (let top = T_MAX; top >= 0.5; top -= 0.25) {
      const m = Math.min(top, ra, rd), a = Math.min(top, ra), d = Math.min(top, rd), hug = (o, r) => o && m >= r - 1e-6 && spin(o) === -spin(v) ? 0 : 1, q = SHAPES[m > T_NEAR ? 1 : 0][hug(va, ra) + 2 * hug(vd, rd)], L = Math.min(a / q.ta, d / q.td);
      Object.assign(b, { q, L, ta: L * q.ta, td: L * q.td }); b.t = Math.max(b.ta, b.td); if (top <= T_NEAR || b.t <= T_NEAR || !spills(b)) break;
    }
    bends.push(b);
  }
  for (const b of bends) if (b.t > T_NEAR) for (let i = 1; i < 24; i++) { const p = arcAt(b, (b.ta + b.td) * i / 24 - b.ta); for (const o of [-0.4, 0.4]) edge.add(key(Math.round(b.x + p[0] - Math.sin(p[2]) * o), Math.round(b.y + p[1] + Math.cos(p[2]) * o))); }
  bends.forEach(b => {   // která pole oblouk mění: u = vzdálenost od zlomu podél trati (záporná na rovné straně, kladná na šikmé)
    push(byTile, b.x, b.y, b); push(near, b.x, b.y, b);
    for (let i = 1; i - 0.5 < b.ta; i++) { push(byTile, b.x + b.A[0] * i, b.y + b.A[1] * i, b); push(near, b.x + b.A[0] * i, b.y + b.A[1] * i, b); }
    for (let i = 1; (i - 0.5) * S2 < b.td; i++) push(byTile, b.x + b.D[0] * i, b.y + b.D[1] * i, b);
    for (let i = 1; (i - 0.5) * S2 < b.td + 0.1; i++) for (const [p, q] of [[i, i], [i - 1, i], [i, i - 1]]) push(near, b.x + b.D[0] * p, b.y + b.D[1] * q, b);   // zaokrouhlení na hranici polí může padnout i vedle
  });
}
// Bod oblouku ve vzdálenosti u od zlomu: [x, y vůči středu pole zlomu, směr jízdy od rovné strany k šikmé].
function arcAt(b, u) {
  const p = b.q.pts, f = Math.max(0, Math.min(1, (u + b.ta) / (b.ta + b.td))) * STEPS, i = Math.min(STEPS - 1, Math.floor(f)), k = f - i, mix = j => p[i][j] + (p[i + 1][j] - p[i][j]) * k;
  const X = mix(0) * b.L, Y = mix(1) * b.L * b.sg, mx = -b.A[0], my = -b.A[1]; return [b.A[0] * b.ta + mx * X - my * Y, b.A[1] * b.ta + my * X + mx * Y, b.a0 + mix(2) * b.sg];
}
// Bod na středové čáře trati → bod na oblouku { x, y, a (směr) }, nebo null, když tam oblouk není.
export function curvePoint(x, y) {
  const l = near.get(key(Math.round(x), Math.round(y))); if (!l) return null;
  for (const b of l) {
    const qx = x - b.x, qy = y - b.y, da = qx * b.A[0] + qy * b.A[1], dd = qx * b.m1[0] + qy * b.m1[1];
    const pa = Math.abs(qx * b.A[1] - qy * b.A[0]), pd = Math.abs(qx * b.m1[1] - qy * b.m1[0]), u = da > -1e-4 && pa < 1e-3 ? -da : dd > -1e-4 && pd < 1e-3 ? dd : Math.min(pa, pd) < 0.05 && Math.max(da, dd) > 0 && Math.hypot(qx, qy) < 0.2 ? (pa < pd ? -Math.max(0, da) : Math.max(0, dd)) : null;   // stopa vlaku krok přes zlom o kousek zkrátí: bod těsně vedle osy patří pořád na oblouk
    if (u !== null && u > -b.ta && u < b.td) { const p = arcAt(b, u); return { x: b.x + p[0], y: b.y + p[1], a: p[2] }; }
  }
  return null;
}
// Kolej na poli, kterým oblouk prochází: { key, len, mid(s), at(s) → [x, y vůči středu pole, směr x, y] }, jinak null.
export function curveTile(x, y) {
  const l = byTile.get(key(x, y)); if (!l) return null;
  if (l.track) return l.track;
  const b = l[0], i = Math.abs(x - b.x) || Math.abs(y - b.y), onD = i && x - b.x === b.D[0] * i && y - b.y === b.D[1] * i;
  const u0 = !i ? -0.5 : onD ? (i - 0.5) * S2 : -i - 0.5, len = !i ? 0.5 + S2 / 2 : onD ? S2 : 1;   // pole od u0 dál
  const base = u => u < 0 ? [b.x - b.A[0] * u, b.y - b.A[1] * u, -b.A[0], -b.A[1]] : [b.x + b.m1[0] * u, b.y + b.m1[1] * u, b.m1[0], b.m1[1]];
  const at = s => {
    const p = base(u0 + s);
    for (const c of l) {
      const qx = p[0] - c.x, qy = p[1] - c.y, da = qx * c.A[0] + qy * c.A[1], dd = qx * c.m1[0] + qy * c.m1[1], u = Math.abs(qx * c.A[1] - qy * c.A[0]) < 1e-6 && da >= 0 ? -da : dd;
      if (u <= -c.ta || u >= c.td) continue;
      const q = arcAt(c, u), sg = Math.cos(q[2]) * p[2] + Math.sin(q[2]) * p[3] < 0 ? -1 : 1;
      return [c.x + q[0] - x, c.y + q[1] - y, Math.cos(q[2]) * sg, Math.sin(q[2]) * sg];
    }
    return [p[0] - x, p[1] - y, p[2], p[3]];
  };
  const mid = s => { const p = base(u0 + s); return [p[0] - x, p[1] - y]; };   // bod na lomené ose tratě, odkud oblouk vychází: podle něj se bere výška
  return l.track = { key: 'c' + l.map(c => [x - c.x, y - c.y, c.A, c.D, c.ta.toFixed(3), c.td.toFixed(3)].join()).join('/'), len, at, mid };
}
// Otisk pro mezipaměť podkladu (chunkSig): mění se, když se oblouk na poli změní.
export function curveSig(x, y) { const l = byTile.get(key(x, y)); return l ? l.reduce((h, b) => h * 31 + Math.round(b.ta * 100) + 17 * Math.round(b.td * 100) + 7 * (x - b.x + 4) + 53 * (y - b.y + 4) + 977 * (b.D[0] + 2 * b.D[1] + 3 * b.A[0] + 5 * b.A[1] + 12), 1) | 0 : 0; }
export const arcEdge = (x, y) => edge.size > 0 && edge.has(key(x, y));   // pole, na které zasahuje štěrk velkého oblouku (nesmí tam stát strom)
export const curveList = () => bends;
