// Velké kolejové oblouky: zlom koleje o 45° (rovná kolej přechází do šikmé) se rozprostře na několik polí jako část kružnice.
// Jen vzhled: simulace jede po středech polí, nic se neukládá. Kolejnice (railart.js), vlaky i trolej (renderer.js) berou tvar odsud, proto do sebe sedí.
// Dva zlomy blízko sebe (rovně – šikmo – rovně) se spojí do jednoho čtvrtkruhu; přesně takovou trať pokládá tah „do rohu“ (cornerParts v buildings.js).
import { state } from './state.js';
import { DG, dgLinks, isFlat, inMap, isRamp } from './world.js';

export const T_MAX = 1.5;                       // jak daleko od zlomu smí oblouk nejvýš začít (v polích); větší by kolej vytlačil do sousedních polí
const TAN = Math.tan(Math.PI / 8), S2 = Math.SQRT2, R2 = Math.SQRT1_2;
let bends = [], byTile = new Map(), near = new Map(), sig = null, size = 0;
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
// Kolik místa má oblouk na rovné a na šikmé straně: po obyčejné kolej bez odboček, ke druhému zlomu nejvýš do půlky.
function roomA(v, x, y, armsOf) {
  let room = 0.5;
  for (let i = 1; i <= 2; i++) {
    const a = x + v.A[0] * i, b = y + v.A[1] * i; if (vertex(a, b, armsOf)) return i / 2;
    if (!plain(a, b) || state.dg[b][a] || armsOf(a, b).length !== 2 || !armsOf(a, b).every(q => q[0] * v.A[0] + q[1] * v.A[1])) return room;
    room = i + 0.5;
  }
  return room;
}
function roomD(v, x, y, armsOf) {
  const [dx, dy] = v.D, both = bit(dx, dy) | bit(-dx, -dy); let room = 0.5;
  for (let i = 1; i <= 2; i++) {
    const a = x + dx * i, b = y + dy * i, side = inMap(a, b - dy) && state.dg[b - dy][a] & bit(-dx, dy);   // side = tudy vede jiná šikmá kolej napříč
    if (side) return room; if (vertex(a, b, armsOf)) return i * S2 / 2;
    if (!plain(a, b) || state.rail[b][a] !== 2 || state.dg[b][a] !== both) return room;
    room = (i + 0.5) * S2;
  }
  return room;
}
function hash() {
  let h = state.map.length;
  for (let y = 0; y < state.rail.length; y++) { const r = state.rail[y], d = state.dg[y], o = state.road[y], c = state.bld[y], b = state.bridge[y], t = state.tunnel[y], u = state.cut[y], f = state.fnd[y]; for (let x = 0; x < r.length; x++) if (r[x] || c[x] || b[x] || t[x]) h = Math.imul(h, 31) + x + r[x] * 7 + d[x] * 331 + (o[x] ? 17 : 0) + c[x] * 5003 + b[x] * 5 + t[x] * 41 + u[x] * 70001 + (f[x] >= 4096 ? f[x] * 13 : 0) | 0; }
  return h;
}
// Volá se na začátku kreslení; oblouky se počítají znovu, jen když se koleje změnily. armsOf(x, y) = rovná ramena koleje na poli.
export function syncCurves(armsOf) {
  const h = hash(); if (h === sig && size === state.rail.length) return; sig = h; size = state.rail.length;
  bends = []; byTile = new Map(); near = new Map();
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (state.dg[y][x]) {
    const v = vertex(x, y, armsOf); if (!v) continue;
    const t = Math.min(T_MAX, roomA(v, x, y, armsOf), roomD(v, x, y, armsOf)), m0 = [-v.A[0], -v.A[1]], m1 = [v.D[0] * R2, v.D[1] * R2], th = Math.atan2(m0[0] * m1[1] - m0[1] * m1[0], m0[0] * m1[0] + m0[1] * m1[1]);
    bends.push({ x, y, A: v.A, D: v.D, t, m1, a0: Math.atan2(m0[1], m0[0]), th, R: t / TAN * Math.sign(th) });
  }
  bends.forEach(b => {   // která pole oblouk mění: u = vzdálenost od zlomu podél trati (záporná na rovné straně, kladná na šikmé)
    push(byTile, b.x, b.y, b); push(near, b.x, b.y, b);
    for (let i = 1; i - 0.5 < b.t; i++) { push(byTile, b.x + b.A[0] * i, b.y + b.A[1] * i, b); push(near, b.x + b.A[0] * i, b.y + b.A[1] * i, b); }
    for (let i = 1; (i - 0.5) * S2 < b.t; i++) push(byTile, b.x + b.D[0] * i, b.y + b.D[1] * i, b);
    for (let i = 1; (i - 0.5) * S2 < b.t + 0.1; i++) for (const [p, q] of [[i, i], [i - 1, i], [i, i - 1]]) push(near, b.x + b.D[0] * p, b.y + b.D[1] * q, b);   // zaokrouhlení na hranici polí může padnout i vedle
  });
}
// Bod oblouku ve vzdálenosti u od zlomu: [x, y vůči středu pole zlomu, směr jízdy od rovné strany k šikmé].
function arcAt(b, u) {
  const a = b.a0 + b.th * (u + b.t) / (2 * b.t);
  return [b.A[0] * b.t + b.R * (Math.sin(a) - Math.sin(b.a0)), b.A[1] * b.t - b.R * (Math.cos(a) - Math.cos(b.a0)), a];
}
// Bod na středové čáře trati → bod na oblouku { x, y, a (směr) }, nebo null, když tam oblouk není.
export function curvePoint(x, y) {
  const l = near.get(key(Math.round(x), Math.round(y))); if (!l) return null;
  for (const b of l) {
    const qx = x - b.x, qy = y - b.y, da = qx * b.A[0] + qy * b.A[1], dd = qx * b.m1[0] + qy * b.m1[1];
    const u = da > -1e-4 && Math.abs(qx * b.A[1] - qy * b.A[0]) < 1e-3 ? -da : dd > -1e-4 && Math.abs(qx * b.m1[1] - qy * b.m1[0]) < 1e-3 ? dd : null;
    if (u !== null && Math.abs(u) < b.t) { const p = arcAt(b, u); return { x: b.x + p[0], y: b.y + p[1], a: p[2] }; }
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
      if (Math.abs(u) >= c.t) continue;
      const q = arcAt(c, u), sg = Math.cos(q[2]) * p[2] + Math.sin(q[2]) * p[3] < 0 ? -1 : 1;
      return [c.x + q[0] - x, c.y + q[1] - y, Math.cos(q[2]) * sg, Math.sin(q[2]) * sg];
    }
    return [p[0] - x, p[1] - y, p[2], p[3]];
  };
  const mid = s => { const p = base(u0 + s); return [p[0] - x, p[1] - y]; };   // bod na lomené ose tratě, odkud oblouk vychází: podle něj se bere výška
  return l.track = { key: 'c' + l.map(c => [x - c.x, y - c.y, c.A, c.D, c.t.toFixed(3)].join()).join('/'), len, at, mid };
}
// Otisk pro mezipaměť podkladu (chunkSig): mění se, když se oblouk na poli změní.
export function curveSig(x, y) { const l = byTile.get(key(x, y)); return l ? l.reduce((h, b) => h * 31 + Math.round(b.t * 100) + 7 * (x - b.x + 4) + 53 * (y - b.y + 4) + 977 * (b.D[0] + 2 * b.D[1] + 3 * b.A[0] + 5 * b.A[1] + 12), 1) | 0 : 0; }
export const curveList = () => bends;
