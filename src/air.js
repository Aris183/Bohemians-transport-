// Letecká doprava: rozměry a rozmístění letišť a dráhy letadel. Čisté výpočty (nezná obrazovku, vozidla ani stav hry; provoz řídí airtraffic.js).
// Dva druhy letišť: malé travnaté 4×4 a velké 8×5 se zpevněnou dráhou. Dráha vede po ose x a letadla vzlétají i přistávají směrem +x.
// Provoz je jednosměrný, aby se letadla nepotkala čelem: z východního konce dráhy se sjede na pojezdovou dráhu, po ní na západ ke stáním,
// a ze stání dál na západ k začátku dráhy. Hangár je u východního konce (sjezd z dráhy vede rovnou k němu).
// Souřadnice v LAYOUT jsou v polích od levého horního rohu letiště; poloha vozidla (k.x, k.y) je o půl pole menší (střed pole = celé číslo).
export const LAYOUT = {
  small: { w: 4, h: 4, rwY: 3.35, rwH: 0.36, x0: 0.12, x1: 3.88, taxiY: 2.4, taxiH: 0.17, hold: 0.42, exit: 3.45, standY: 1.55, stands: [0.8, 2.15], hangarY: 1.0, touch: 0.5, lift: 2.9, taxi: 0.045, r: 0.38, grass: true },
  big:   { w: 8, h: 5, rwY: 4.35, rwH: 0.36, x0: 0.12, x1: 7.88, taxiY: 3.2, taxiH: 0.2, hold: 0.45, exit: 7.35, standY: 1.95, stands: [0.85, 2.2, 3.55, 4.9, 6.25], hangarY: 1.0, touch: 0.8, lift: 5.6, taxi: 0.07, r: 0.42 },
};
export const isBig = a => !!a && (!!a.big || (a.size || 0) > 4);
export const layoutOf = a => isBig(a) ? LAYOUT.big : LAYOUT.small;
export const standCount = a => layoutOf(a).stands.length;
// Důležité body letiště v souřadnicích vozidel: stání n (−1 = před hangárem), začátek a konec dráhy, střed.
export function airGeom(a, n = 0) {
  const L = layoutOf(a), X = v => a.x + v - 0.5, Y = v => a.y + v - 0.5;
  return { park: n < 0 ? { x: X(L.exit), y: Y(L.hangarY + 0.55) } : { x: X(L.stands[n]), y: Y(L.standY) }, rw0: { x: X(L.x0), y: Y(L.rwY) }, rw1: { x: X(L.x1), y: Y(L.rwY) }, cx: X(L.w / 2), cy: Y(L.h / 2) };
}
// Co je na letišti v bodě (X, Y): 'runway', 'mark' (značení), 'edge' (kraj), 'line' (žlutá vodicí čára), 'pave' (pojezdová a odbavovací plocha), null = tráva. w = poloviční šířka čar.
// Společné pro mapu (airart.js kreslí stejné obdélníky) a pohled z kabiny (cabview.js).
export function pavedRects(L) {
  if (L.rects) return L.rects;   // počítá se jednou, z kabiny se ptá každý bod obrazu
  const t = L.taxiH, b = 0.24;
  return L.rects = [[0.1, L.hangarY, L.exit + b, L.taxiY - t], [L.hold - b, L.taxiY - t, L.exit + b, L.taxiY + t], [L.hold - b, L.taxiY, L.hold + b, L.rwY - L.rwH], [L.exit - b, L.taxiY, L.exit + b, L.rwY - L.rwH]];
}
export function surfaceAt(L, X, Y, w = 0.03) {
  const dy = Y - L.rwY;
  if (Math.abs(dy) < L.rwH && X > L.x0 && X < L.x1) {
    if (L.grass) return Math.abs(Math.abs(dy) - L.rwH + 0.05) < 0.03 + w * 0.5 && (X * 2) % 1 < 0.35 ? 'mark' : 'runway';
    if (Math.abs(dy) < w && (X + 0.75) % 1 < 0.5 || Math.abs(Math.abs(dy) - L.rwH + 0.04) < w * 0.5 || (X < L.x0 + 0.32 || X > L.x1 - 0.32) && X > L.x0 + 0.06 && X < L.x1 - 0.06 && Math.abs(dy) < L.rwH - 0.07 && (Y * 14) % 1 < 0.5) return 'mark';
    return 'runway';
  }
  if (!pavedRects(L).some(r => X > r[0] && X < r[2] && Y > r[1] && Y < r[3])) return null;
  if (!L.grass && (Math.abs(Y - L.taxiY) < w * 0.6 || Y < L.taxiY && Y > L.standY - 0.3 && L.stands.some(s => Math.abs(X - s) < w * 0.6))) return 'line';
  return 'pave';
}

// ---- úseky dráhy ----
// Úsek = přímka nebo oblouk: { x, y, z: konec; a, b, h: začátek a směr jízdy; c: křivost (0 = přímka, + = směr se zvětšuje); len; v: nejvyšší rychlost; e: rychlost na konci;
// ac: zrychlení; back: 1 = couvá; n: co se stane po projetí („rel“ uvolní dráhu, „air“ letadlo opustilo letiště) }.
const R4 = v => Math.round(v * 1e4) / 1e4;
export function segPos(s, d) {
  if (!s.c) return { x: s.a + Math.cos(s.h) * d, y: s.b + Math.sin(s.h) * d, h: s.h };
  const h = s.h + s.c * d; return { x: s.a + (Math.sin(h) - Math.sin(s.h)) / s.c, y: s.b - (Math.cos(h) - Math.cos(s.h)) / s.c, h };
}
// Pisálek: skládá navazující úseky z polohy (x, y, h).
export function pen(x, y, h) {
  const list = [], P = { x, y, h, list,
    add(c, len, o) { if (len > 1e-3) { const s = { a: R4(P.x), b: R4(P.y), h: P.h, c, len, z: 0, ...o }, e = segPos(s, len); s.x = R4(e.x); s.y = R4(e.y); s.h = R4(s.h); s.c = R4(c); s.len = R4(len); list.push(s); P.x = e.x; P.y = e.y; P.h = e.h; } return P; },
    line(len, o) { return P.add(0, len, o); },
    turn(da, r, o) { return P.add(Math.sign(da) / r, Math.abs(da) * r, o); } };
  return P;
}
const Q = Math.PI / 2;
// Ze stání n na místo, kde se čeká na dráhu: vytlačení dozadu na pojezdovou dráhu a po ní na západ. n = −1: rovnou od hangáru.
export function outPath(a, n) {
  const L = layoutOf(a), o = { v: L.taxi, ac: 0.004 }, back = { ...o, v: L.taxi * 0.6, back: 1 }, g = airGeom(a, n), ty = a.y + L.taxiY - 0.5, hx = a.x + L.hold + L.r - 0.5;
  if (n < 0) { const p = pen(g.park.x, g.park.y, Q); p.line(ty - L.r - p.y, o).turn(Q, L.r, o).line(p.x - hx, { ...o, e: 0.01 }); return p.list; }
  const p = pen(g.park.x, g.park.y, Q); p.line(ty - L.r - p.y, back).turn(-Q, L.r, { ...back, e: 0.01 });
  const q = pen(p.x, p.y, Math.PI); q.line(q.x - hx, { ...o, e: 0.01 }); return [...p.list, ...q.list];
}
// Z místa čekání na dráhu, rozjezd a stoupání až za letiště.
export function takeoffPath(a, speed, climb) {
  const L = layoutOf(a), o = { v: L.taxi, ac: 0.004 }, vl = Math.min(speed * 0.8, 0.3), p = pen(a.x + L.hold + L.r - 0.5, a.y + L.taxiY - 0.5, Math.PI);
  p.turn(-Q, L.r, o).line(L.rwY - L.taxiY - 2 * L.r, o).turn(-Q, L.r, o);
  const len = L.lift - L.hold - L.r; p.line(len, { v: vl, ac: vl * vl / 2 / len, z: 0.12 });
  p.line(L.x1 - L.lift + 0.6, { v: speed, ac: 0.004, z: 0.12 + climb.z * 0.3, n: 'rel' }).line(climb.len, { v: speed, ac: 0.004, z: climb.z, n: 'air' });
  return p.list;
}
// Brána přiblížení: odtud letadlo klesá na dráhu (a tady krouží, když čeká).
export const gateOf = (a, len) => { const L = layoutOf(a); return { x: a.x + L.x0 - 0.5 - len, y: a.y + L.rwY - 0.5, h: 0 }; };
// Klesání z brány, dosednutí, dojezd a sjezd z dráhy na pojezdovou dráhu.
export function landPath(a, speed, len) {
  const L = layoutOf(a), g = gateOf(a, len), vt = Math.min(speed * 0.65, 0.28), o = { v: L.taxi, ac: 0.004 }, p = pen(g.x, g.y, 0), roll = L.exit - L.r - L.x0 - L.touch;
  p.line(len + L.touch, { v: speed * 0.75, e: vt, ac: 0.004, z: 0 }).line(roll, { v: vt, e: L.taxi, ac: (vt * vt - L.taxi * L.taxi) / 2 / roll }).turn(-Q, L.r, o).line(L.rwY - L.taxiY - 2 * L.r, { ...o, n: 'rel' });
  return p.list;
}
// Z místa pod pojezdovou dráhou (konec landPath) na stání n; n = −1 nebo 'h' = rovně do hangáru.
export function inPath(a, n) {
  const L = layoutOf(a), o = { v: L.taxi, ac: 0.004 }, X = v => a.x + v - 0.5, Y = v => a.y + v - 0.5, p = pen(X(L.exit), Y(L.taxiY + L.r), -Q);
  if (n === 'h') return p.line(L.taxiY + L.r - L.hangarY - 0.15, { ...o, e: 0.02 }).list;
  if (n < 0) return p.line(L.taxiY + L.r - L.hangarY - 0.55, { ...o, e: 0.01 }).list;
  p.turn(-Q, L.r, o).line(p.x - X(L.stands[n]) - L.r, o).turn(Q, L.r, o); return p.line(p.y - Y(L.standY), { ...o, e: 0.01 }).list;
}
// Ze stání n do vlastního hangáru: vytlačení na druhou stranu a po pojezdové dráze na východ (proti obvyklému směru, proto jen když tu nikdo jiný nejede).
export function homePath(a, n) {
  const L = layoutOf(a), o = { v: L.taxi, ac: 0.004 }, back = { ...o, v: L.taxi * 0.6, back: 1 }, g = airGeom(a, n), X = v => a.x + v - 0.5, Y = v => a.y + v - 0.5, p = pen(g.park.x, g.park.y, Q);
  p.line(Y(L.taxiY) - L.r - p.y, back).turn(Q, L.r, { ...back, e: 0.01 });
  const q = pen(p.x, p.y, 0); q.line(X(L.exit) - L.r - q.x, o).turn(-Q, L.r, o).line(L.taxiY - L.r - L.hangarY - 0.15, { ...o, e: 0.02 }); return [...p.list, ...q.list];
}
// Z hangáru na stání n.
export function rollOutPath(a, n) {
  const L = layoutOf(a), o = { v: L.taxi, ac: 0.004 }, X = v => a.x + v - 0.5, Y = v => a.y + v - 0.5, p = pen(X(L.exit), Y(L.hangarY + 0.15), Q);
  if (n < 0) return p.line(0.4, { ...o, e: 0.01 }).list;
  p.line(L.taxiY - L.r - L.hangarY - 0.15, o).turn(Q, L.r, o).line(p.x - X(L.stands[n]) - L.r, o).turn(Q, L.r, o); return p.line(p.y - Y(L.standY), { ...o, e: 0.01 }).list;
}

// ---- let mezi dvěma místy ----
const mod = a => ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
// Nejkratší plynulá dráha z polohy p do polohy q (obě { x, y, h }) jen ze zatáček o poloměru r a přímky mezi nimi (Dubinsova dráha). Vrací úseky s vlastnostmi o.
export function flyPath(p, q, r, o) {
  const dx = (q.x - p.x) / r, dy = (q.y - p.y) / r, D = Math.hypot(dx, dy), th = Math.atan2(dy, dx), al = mod(p.h - th), be = mod(q.h - th), sa = Math.sin(al), sb = Math.sin(be), ca = Math.cos(al), cb = Math.cos(be), cab = Math.cos(al - be), list = [];
  const push = (t, l, u, m1, m2) => { if (Number.isFinite(t + l + u)) list.push({ t: mod(t), l, u: mod(u), m1, m2 }); };
  let s = 2 + D * D - 2 * cab + 2 * D * (sa - sb); if (s >= 0) { const w = Math.atan2(cb - ca, D + sa - sb); push(-al + w, Math.sqrt(s), be - w, 1, 1); }
  s = 2 + D * D - 2 * cab + 2 * D * (sb - sa); if (s >= 0) { const w = Math.atan2(ca - cb, D - sa + sb); push(al - w, Math.sqrt(s), -be + w, -1, -1); }
  s = -2 + D * D + 2 * cab + 2 * D * (sa + sb); if (s >= 0) { const l = Math.sqrt(s), w = Math.atan2(-ca - cb, D + sa + sb) - Math.atan2(-2, l); push(-al + w, l, -be + w, 1, -1); }
  s = D * D - 2 + 2 * cab - 2 * D * (sa + sb); if (s >= 0) { const l = Math.sqrt(s), w = Math.atan2(ca + cb, D - sa - sb) - Math.atan2(2, l); push(al - w, l, be - w, -1, 1); }
  const full = 2 * Math.PI - 1e-6; list.forEach(e => { if (e.t > full) e.t = 0; if (e.u > full) e.u = 0; });
  list.sort((a, b) => a.t + a.l + a.u - b.t - b.l - b.u); const e = list[0], P = pen(p.x, p.y, p.h);
  return P.turn(e.m1 * e.t, r, o).line(e.l * r, o).turn(e.m2 * e.u, r, o).list;
}
