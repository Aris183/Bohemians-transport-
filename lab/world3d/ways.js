// Cesty: silnice, koleje, přejezdy, mosty, portály tunelů, trolej, elektrické vedení a závory. Návěstidla jsou v sigmodel.js. Vše se zapisuje do geometrie bloku krajiny (buf.js).
import { isRailBridge, N, B } from '../../src/config.js';
import { state } from '../../src/state.js';
import { isRamp, railJoined, dgLinks, tileCorners, onRamp, inTube, inTunnel, tubeAt, tunnelAxis, bridgeAxis, bridgeRun, bridgeBase, lowUnder, btype, laneAxis, slopeAxis, stopAxis, DOORS } from '../../src/world.js';
import { stoneBridge } from './sights3d.js';
import { bridgeParts, DECK, PIER } from '../../src/bridgeart.js';
import { isCrossing, crossingRailAxis, gateSide } from '../../src/crossing.js';
import { powerNet } from '../../src/power.js';
import { isWired } from '../../src/world.js';
import { BASE, FINE } from './buf.js';
import { LAY } from './tex.js';
import { surf } from './roadera.js';
import { HIGH_LEN } from '../../src/lift.js';
import { bendsAt, bendPoint, onBend } from '../../src/roadbend.js';
import { humped, M, LEV, PX, BED, DIRS, inM, isWater, groundY, rideY, deckY, roadArms, trackAt, wireArms, railBridgeAxis, tunnelFloor } from './land.js';
import { portals, CUT, cornerColor } from './ground.js';

const WHITE = '#ffffff', ROAD_W = 0.35 * M, DASH_OFF = 0.39, UP = 0.09, RAIL_UP = 0.13;   // o kolik leží vozovka a kolejové lože nad trávou (aby neblikaly)
const TRACK_W = 2.1, GAUGE = 0.7175, RAIL_H = 0.17;
const ASPHALT = '#66686b', RAIL = '#a9adb3', RUST = '#6d4a38';
const EDGE = v => Math.max(1e-4, Math.min(0.9999, v)), tileY = (x, y, u, v, up) => groundY(x + EDGE(u), y + EDGE(v)) + up;   // výška vždy z vlastního pole: u vjezdu do tunelu je sousední pole výš

// Čtvrtkruh v poli mezi dvěma kolmými rameny (poloměr půl pole kolem rohu pole): body pro pás, s = doprava od směru jízdy.
export function arc(x, y, d1, d2, n = 7, up = UP) {
  const cx = 0.5 + 0.5 * (d1[0] + d2[0]), cy = 0.5 + 0.5 * (d1[1] + d2[1]), out = [], sg = d1[0] * d2[1] - d1[1] * d2[0] > 0 ? 1 : -1;
  for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2, c = Math.cos(t), s = Math.sin(t), px = -d2[0] * c - d1[0] * s, py = -d2[1] * c - d1[1] * s; out.push([(x + cx + px * 0.5) * M, tileY(x, y, 0.5, 0.5, up), (y + cy + py * 0.5) * M, px * sg, py * sg]); }   // p = od středu oblouku ven
  return out;
}
const straight = (x, y, u0, v0, u1, v1, up) => { const L = Math.hypot(u1 - u0, v1 - v0), sx = -(v1 - v0) / L, sz = (u1 - u0) / L; return [[(x + u0) * M, tileY(x, y, u0, v0, up), (y + v0) * M, sx, sz], [(x + u1) * M, tileY(x, y, u1, v1, up), (y + v1) * M, sx, sz]]; };
const opposite = (a, b) => a[0] === -b[0] && a[1] === -b[1], perp = (a, b) => a[0] * b[0] + a[1] * b[1] === 0 && (!a[0] || !a[1]) && (!b[0] || !b[1]);

// Kus velkého oblouku (roadbend.js), který patří poli (x, y): rameno nebo střed se samotnou zatáčkou.
function bendStrip(b, x, y, q, alone) {
  const i = Math.abs(x - q.x) + Math.abs(y - q.y), onA = i && (x - q.x) * q.A[0] + (y - q.y) * q.A[1] > 0, s = onA ? -1 : 1, u0 = i ? s * (i - 0.5) : -0.5, u1 = i ? s * Math.min(q.t, i + 0.5) : 0.5, n = 6, pts = [], h = tileY(q.x, q.y, 0.5, 0.5, UP), a = Math.min(u0, u1), c = Math.max(u0, u1);
  for (let j = 0; j <= n; j++) { const p = bendPoint(q, a + (c - a) * j / n); pts.push([(p.x + 0.5) * M, h, (p.y + 0.5) * M, -Math.sin(p.a), Math.cos(p.a)]); }
  const L = surf(q.x, q.y).road; b.strip(pts, ROAD_W, WHITE, L); const D = i && (onA ? q.A : q.B); if (D && alone && q.t < i + 0.5 - 1e-6) { const e = q.t - i; b.strip(straight(x, y, 0.5 + D[0] * e, 0.5 + D[1] * e, 0.5 + D[0] / 2, 0.5 + D[1] / 2, UP), ROAD_W, WHITE, L); }   // oblouk končí uprostřed pole
}
export function road(b, x, y) {
  const bl = state.bld[y][x]; b.sec = BASE; if (!state.road[y][x]) return; const arms = roadArms(x, y), rail = !!state.rail[y][x];
  const flat = !slopeAxis(x, y), w = ROAD_W / M, S = surf(x, y);
  const bends = bendsAt(x, y), bend = bends[0]; if (bend) for (const q of bends) bendStrip(b, x, y, q, bends.length === 1);
  else if (arms.length === 2 && opposite(arms[0], arms[1])) { const d = arms[0]; b.strip(straight(x, y, 0.5 - d[0] / 2, 0.5 - d[1] / 2, 0.5 + d[0] / 2, 0.5 + d[1] / 2, UP), ROAD_W, WHITE, S.road); }
  else if (arms.length === 2 && flat && perp(arms[0], arms[1])) b.strip(arc(x, y, arms[0], arms[1]), ROAD_W, WHITE, S.road);
  else if (!arms.length) { const q = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([u, v]) => [(x + 0.5 + u) * M, tileY(x, y, 0.5 + u, 0.5 + v, UP), (y + 0.5 + v) * M]); if (S.lined) b.poly(q, [0, 1, 0], ASPHALT, LAY.asphalt); else b.poly(q, [0, 1, 0], WHITE, S.cross, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
  else {   // křižovatka nebo konec cesty: ramena a uprostřed asfalt; krajnice a bílá čára obcházejí roh obloukem, na straně bez silnice běží rovně dál
    for (const d of arms) b.strip(straight(x, y, 0.5 + d[0] * w, 0.5 + d[1] * w, 0.5 + d[0] / 2, 0.5 + d[1] / 2, UP), ROAD_W, WHITE, S.road, DASH_OFF);
    const P = (u, v, up = 0) => [(x + 0.5 + u) * M, groundY(x + 0.5 + u, y + 0.5 + v) + UP + up, (y + 0.5 + v) * M], N = [0, 1, 0], open = (u, v) => arms.some(a => a[0] === u && a[1] === v), uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
    b.poly([P(-w, -w), P(w, -w), P(w, w), P(-w, w)], N, WHITE, S.cross, uv);
    const px = w * 2 / 256, band = 34 * px, fan = (cx, cy, su, sv, r) => Array.from({ length: 5 }, (_, i) => { const t = i * Math.PI / 8; return [cx + su * Math.cos(t) * r, cy + sv * Math.sin(t) * r]; });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!open(dx, dy)) {   // strana bez silnice: kus okraje z textury silnice
      const e = s => w - (open(dy ? s : 0, dx ? s : 0) ? 0 : band), a = -e(-1), c = e(1), q = (o, t) => dx ? P(dx * o, t, 0.012) : P(t, dy * o, 0.012);
      b.poly([q(w, a), q(w, c), q(w - band, c), q(w - band, a)], N, WHITE, S.road, [[0, 0], [0, (c - a) * 1], [band / (2 * w), c - a], [band / (2 * w), 0]]);
    }
    for (const su of [1, -1]) for (const sv of [1, -1]) {
      const A = open(su, 0), C = open(0, sv); if (A !== C) continue; const o = A ? w : w - band, s = A ? -1 : 1, ring = r => fan(su * o, sv * o, su * s, sv * s, r);   // dvě silnice: vnitřní roh; žádná: vnější roh
      const [r0, r1, r2] = A ? [26 * px, 30 * px, 20 * px] : [4 * px, 8 * px, 14 * px], L0 = ring(r0), L1 = ring(r1);
      b.poly([[su * w, sv * w], ...(A ? [] : [[su * w, sv * o]]), ...ring(r2), ...(A ? [] : [[su * o, sv * w]])].map(q => P(q[0], q[1], 0.012)), N, S.lined ? '#ada790' : '#93896b', LAY.plain);
      for (let i = 0; S.lined && i < 4; i++) b.poly([L0[i], L0[i + 1], L1[i + 1], L1[i]].map(q => P(q[0], q[1], 0.014)), N, '#ffffff', LAY.plain);
    }
  }
  if (rail && bl === 0) {   // přejezd: panely mezi kolejnicemi
    const ax = crossingRailAxis(x, y), d = state.rail[y][x] === 2 ? [1, state.dg[y][x] === 10 ? -1 : 1] : ax === 'x' ? [1, 0] : [0, 1]; b.strip(straight(x, y, 0.5 - d[0] * w, 0.5 - d[1] * w, 0.5 + d[0] * w, 0.5 + d[1] * w, UP + 0.03), 1.6, '#8c8d8a', LAY.wood);
  }
  if (state.hole[y][x]) { const p = bend && onBend(x, y), ox = p ? p.x - x : 0, oy = p ? p.y - y : 0; b.sec = BASE; for (const [u, v, r] of [[0.62, 0.4, 1.5], [0.42, 0.62, 0.9]]) { const ring = (q, h) => Array.from({ length: 8 }, (_, i) => { const a = u + Math.cos(i * 0.785) * q * (0.85 + (i % 3) * 0.12) / M, c = v + Math.sin(i * 0.785) * q / M; return [(x + ox + a) * M, tileY(x, y, a, c, UP + 0.03) + h, (y + oy + c) * M]; }); b.poly(ring(r, 0), [0, 1, 0], '#8b8674', LAY.gravel); b.poly(ring(r * 0.72, 0.012), [0, 1, 0], '#38342c', LAY.gravel); } }
}

// Dvě kolejnice podél bodů pásu (jen zblízka; z dálky je nahrazuje kresba v textuře lože).
function rails(b, pts, up = 0) {
  b.sec = FINE; const steel = [185, 190, 197], rust = [112, 78, 58];
  for (const o of [-GAUGE, GAUGE]) {
    const P = pts.map(q => [q[0] + q[3] * o, q[1] + up + (q[o < 0 ? 5 : 6] || 0) * GAUGE, q[2] + q[4] * o, q[3], q[4]]); let a = -1;
    for (const q of P) {   // profil: bok, hlava, bok
      const i = b.n, e = 0.045, h = RAIL_H; b.v(q[0] - q[3] * e, q[1], q[2] - q[4] * e, -q[3], 0, -q[4], ...rust, 0, 0, 0); b.v(q[0] - q[3] * e, q[1] + h, q[2] - q[4] * e, -q[3], 0, -q[4], ...rust, 0, 0, 0);
      b.v(q[0] - q[3] * e, q[1] + h, q[2] - q[4] * e, 0, 1, 0, ...steel, 0, 0, 0); b.v(q[0] + q[3] * e, q[1] + h, q[2] + q[4] * e, 0, 1, 0, ...steel, 0, 0, 0);
      b.v(q[0] + q[3] * e, q[1] + h, q[2] + q[4] * e, q[3], 0, q[4], ...rust, 0, 0, 0); b.v(q[0] + q[3] * e, q[1], q[2] + q[4] * e, q[3], 0, q[4], ...rust, 0, 0, 0);
      if (a >= 0) for (const j of [0, 2, 4]) { b.tri(a + j, i + j, i + j + 1); b.tri(a + j, i + j + 1, a + j + 1); } a = i;
    }
  }
  b.sec = BASE;
}
// Šikmý spoj, který leží přímo na svahu (spojka mezi souběžnými kolejemi): pole samo nebo soused, ke kterému spoj vede, je svah bez náspu.
const hillside = (x, y) => !isRamp(x, y) && !!slopeAxis(x, y), onHill = (x, y) => !!state.dg[y][x] && !isRamp(x, y) && (hillside(x, y) || dgLinks(x, y).some(([dx, dy]) => hillside(x + dx, y + dy)));
// Položí čáru na svah: výška i náklon do stran podle terénu, jinak by se horní okraj lože schoval pod trávu.
function drape(x, y, p, up) {
  return p.map(q => { const h = tileY(x, y, q[0] / M - x, q[2] / M - y, up), side = k => (groundY((q[0] + q[3] * k * TRACK_W) / M, (q[2] + q[4] * k * TRACK_W) / M) + up - h) / TRACK_W; return [q[0], h, q[2], q[3], q[4], side(-1), side(1)]; });
}
// Kolejové pásy na poli: seznam čar. Rovná trať vcelku, kolmá ramena obloukem, zlom o 45° podle velkého oblouku (curves.js).
export function trackLines(x, y, up = RAIL_UP) {
  const { dirs, curve } = trackAt(x, y), out = [], e = d => [0.5 + d[0] / 2, 0.5 + d[1] / 2], ramp = isRamp(x, y) ? tileCorners(x, y) : null, H = (u, v, k = 0) => ramp ? onRamp(ramp, u, v) * LEV + up + k : tileY(x, y, 0.5, 0.5, up + k);   // na náspu se výška bere z bodu (u, v) na ose trati, proto je kolej napříč vždy vodorovná
  if (curve && dirs.length === 2) { const n = Math.max(4, Math.ceil(curve.len * 5)); out.push(Array.from({ length: n + 1 }, (_, i) => { const q = curve.at(curve.len * i / n), m = curve.mid(curve.len * i / n); return [(x + 0.5 + q[0]) * M, H(0.5 + m[0], 0.5 + m[1]), (y + 0.5 + q[1]) * M, -q[3], q[2]]; })); return out; }
  const hill = onHill(x, y), used = new Set(), key = d => d[0] + ',' + d[1], flat = !!ramp || !slopeAxis(x, y), way = (A, C, k, n = 1) => ramp ? Array.from({ length: n + 1 }, (_, i) => { const u = A[0] + (C[0] - A[0]) * i / n, v = A[1] + (C[1] - A[1]) * i / n, L = Math.hypot(C[0] - A[0], C[1] - A[1]); return [(x + u) * M, H(u, v, k), (y + v) * M, (A[1] - C[1]) / L, (C[0] - A[0]) / L]; }) : straight(x, y, ...A, ...C, up + k);
  for (let i = 0; i < dirs.length; i++) for (let j = i + 1; j < dirs.length; j++) {
    const a = dirs[i], c = dirs[j], k = out.length * 0.006;
    if (opposite(a, c)) { out.push(way(e(c), e(a), k, 6)); used.add(key(a)); used.add(key(c)); }
    else if (perp(a, c) && flat) { const p = arc(x, y, a, c, 7, up + k); if (ramp) p.forEach((q, i) => { const t = 0.5 - i / 7; q[1] = H(...(t > 0 ? [0.5 + a[0] * t, 0.5 + a[1] * t] : [0.5 - c[0] * t, 0.5 - c[1] * t]), k); }); out.push(p); used.add(key(a)); used.add(key(c)); }
    else if (a[0] * c[0] + a[1] * c[1] < 0 && (flat || hill)) {   // výhybka do šikmé koleje: ohyb přes střed pole
      const A = e(a), C = e(c), n = 6, pts = []; for (let q = 0; q <= n; q++) { const t = q / n, s = 1 - t, u = s * s * A[0] + 2 * s * t * 0.5 + t * t * C[0], v = s * s * A[1] + 2 * s * t * 0.5 + t * t * C[1], du = s * (0.5 - A[0]) + t * (C[0] - 0.5), dv = s * (0.5 - A[1]) + t * (C[1] - 0.5), L = Math.hypot(du, dv); pts.push([(x + u) * M, t < 0.5 ? H(A[0] + (0.5 - A[0]) * 2 * t, A[1] + (0.5 - A[1]) * 2 * t, k) : H(0.5 + (C[0] - 0.5) * (2 * t - 1), 0.5 + (C[1] - 0.5) * (2 * t - 1), k), (y + v) * M, -dv / L, du / L]); }
      out.push(hill ? drape(x, y, pts, up + k) : pts); used.add(key(a)); used.add(key(c));
    }
  }
  dirs.forEach(d => { if (used.has(key(d))) return; const k = out.length * 0.006, l = way([0.5, 0.5], e(d), k, 3); out.push(hill && d[0] && d[1] ? drape(x, y, l, up + k) : l); });
  return out;
}
// Násep: od okraje lože klesá svah až k terénu. Kreslí se u každé šikmé koleje a rampy, takže kolej nikde nevisí ve vzduchu (ani v rohu, kde lože přesahuje na vedlejší pole).
const TOP_W = TRACK_W + 0.25, SPREAD = 3.4;   // půlka šířky koruny a nejdelší svah v metrech (u vyššího náspu je strmější)
// open = [volný začátek čáry, volný konec]: tam násep uzavře zatravněné čelo, jinak by bylo vidět dovnitř.
function bank(b, p, tone, open) {
  const S = []; b.sec = BASE; for (const k of [-1, 1]) {
    const E = p.map(q => { const X = q[0] + q[3] * k * TOP_W, Z = q[2] + q[4] * k * TOP_W, h = q[1] - 0.05 + (q[k < 0 ? 5 : 6] || 0) * TOP_W, d = Math.max(0, h - groundY(X / M, Z / M)), o = Math.min(SPREAD, d * 1.1) + 0.15, x2 = X + q[3] * k * o, z2 = Z + q[4] * k * o; return { a: [X, h, Z], e: [q[0] + q[3] * k * (TRACK_W - 0.3), h, q[2] + q[4] * k * (TRACK_W - 0.3)], b: [x2, Math.min(h - 0.1, groundY(x2 / M, z2 / M) - 0.25), z2], n: [q[3] * k, 0.75, q[4] * k], d }; });
    S.push(E); for (let i = 1; i < E.length; i++) { const u = E[i - 1], v = E[i]; if (u.d < 0.16 && v.d < 0.16) continue; b.poly([u.a, v.a, v.b, u.b], [(u.n[0] + v.n[0]) / 2, 0.75, (u.n[2] + v.n[2]) / 2], tone, LAY.grass); b.poly([u.e, v.e, v.a, u.a], [0, 1, 0], '#8f8a7c', LAY.gravel); }
  }
  [0, p.length - 1].forEach((i, z) => {
    if (!open[z]) return; const L = S[0][i], R = S[1][i]; if (L.d < 0.16 && R.d < 0.16) return; const q = p[i], w = p[z ? i - 1 : 1], l = Math.hypot(q[0] - w[0], q[2] - w[2]) || 1, tx = (q[0] - w[0]) / l, tz = (q[2] - w[2]) / l;
    const foot = E => { const o = Math.min(SPREAD, E.d * 1.1) + 0.15, X = E.a[0] + tx * o, Z = E.a[2] + tz * o; return [X, Math.min(E.a[1] - 0.1, groundY(X / M, Z / M) - 0.25), Z]; }, l0 = foot(L), r0 = foot(R);
    b.poly([L.a, R.a, r0, l0], [tx, 0.75, tz], tone, LAY.grass); for (const [E, f] of [[L, l0], [R, r0]]) b.poly([E.a, f, E.b], [tx + E.n[0], 0.75, tz + E.n[2]], tone, LAY.grass);
  });
}
// Končí čára koleje v bodě q volně? Střed pole = slepý konec jediného ramene, hrana pole = soused se nepřipojuje, roh = šikmý spoj (vždy připojený).
function openEnd(x, y, q, arms) {
  const u = Math.round((q[0] / M - x - 0.5) * 2), v = Math.round((q[2] / M - y - 0.5) * 2); return !u && !v ? arms < 2 : !(u && v) && !railJoined(x, y, u, v);
}
// Žlab maglevu: betonové dno a po stranách dvě zídky s tmavým pásem cívek. Kopíruje čáry koleje, takže má stejné oblouky a násep.
function trough(b, p) {
  const along = (off, w, y0, h, rgb) => { b.sec = FINE; let a = -1; const P = p.map(q => [q[0] + q[3] * off, q[1] + y0 + (q[off < 0 ? 5 : 6] || 0) * Math.abs(off), q[2] + q[4] * off, q[3], q[4]]);
    for (const q of P) { const i = b.n; for (const [d, up, nx, ny] of [[-w, 0, -1, 0], [-w, h, -1, 0], [-w, h, 0, 1], [w, h, 0, 1], [w, h, 1, 0], [w, 0, 1, 0]]) b.v(q[0] + q[3] * d, q[1] + up, q[2] + q[4] * d, nx * q[3], ny, nx * q[4], ...rgb, 0, 0, 0);
      if (a >= 0) for (const j of [0, 2, 4]) { b.tri(a + j, i + j, i + j + 1); b.tri(a + j, i + j + 1, a + j + 1); b.tri(a + j, i + j + 1, i + j); b.tri(a + j, a + j + 1, i + j + 1); } a = i; } };   // obě strany ploch: směr čáry koleje není vždy stejný
  along(0, TRACK_W * 0.84, 0, 0.24, [172, 174, 176]);
  for (const s of [-1, 1]) { along(s * TRACK_W * 0.9, 0.2, 0, 0.85, [208, 210, 212]); along(s * (TRACK_W * 0.9 - 0.24), 0.05, 0.4, 0.22, [52, 90, 140]); }
  along(0, 0.22, 0.24, 0.03, [96, 100, 106]);
  b.sec = BASE;
}
export function rail(b, x, y) {
  if (!state.rail[y][x]) return; const cross = !!state.road[y][x] && !state.bld[y][x]; b.sec = BASE;
  const slope = (state.dg[y][x] || isRamp(x, y)) && !cross; let tone = null; if (slope) cornerColor(x, y, tone = [0, 0, 0]); const arms = slope ? trackAt(x, y).dirs.length : 0;
  for (const p of trackLines(x, y)) {
    if (slope) bank(b, p, tone, [p[0], p[p.length - 1]].map(q => openEnd(x, y, q, arms)));
    if (state.mag[y][x]) { trough(b, p); continue; }
    if (cross) { const ends = p.length === 2 ? [[0, 0.15], [0.85, 1]] : []; for (const [s, t] of ends) { const q = f => [p[0][0] + (p[1][0] - p[0][0]) * f, p[0][1] + (p[1][1] - p[0][1]) * f, p[0][2] + (p[1][2] - p[0][2]) * f, p[0][3], p[0][4]]; b.strip([q(s), q(t)], TRACK_W, WHITE, LAY.track, s * 2); } }
    else b.strip(p, TRACK_W, WHITE, LAY.track);
    rails(b, p, cross ? -0.02 : 0);
  }
}
// Kousek silnice nebo koleje od středu pole k vratům depa.
export function stub(b, x, y, face, isRail) { const d = DOORS[face >= 0 ? face : 1]; b.sec = BASE; const p = straight(x, y, 0.5, 0.5, 0.5 + d[0] / 2, 0.5 + d[1] / 2, isRail ? RAIL_UP : UP); if (isRail) { b.strip(p, TRACK_W, WHITE, LAY.track); rails(b, p); } else b.strip(p, ROAD_W * 0.85, ASPHALT, LAY.asphalt); }

// span = jen zdvižná část zvedacího mostu (lifts3d.js): mostovka a nosníky bez pilířů, pylonů a lan.
export function bridge(b, x, y, kind = 0, span = false) {   // vozovka na mostě je stejně široká jako silnice (ROAD_W), konstrukce proto stojí o kousek dál od osy (OUT); kind = druh pilířů a nosníků pro průhlednost; mostovka zůstane vidět vždy
  const v = state.bridge[y][x]; if (!v) return; const type = btype(v), isRail = isRailBridge(v), dx = bridgeAxis(x, y) === 'x' ? 1 : 0, dy = 1 - dx, r = bridgeRun(x, y, dx, dy), low = lowUnder(x - dx * r.i, y - dy * r.i, dx, dy, r.len), lowY = low * LEV, base = bridgeBase(x, y) - low, flat = !!base && !humped(base, r.len), wet = isWater(x, y), deck = DECK[type], pier = PIER[type], side = deck.map(q => q * 0.68), T = type === 3 ? 0.9 : 0.55;
  const at = (t, s, h) => dx ? [(x + t) * M, h, (y + 0.5 + s) * M] : [(x + 0.5 + s) * M, h, (y + t) * M], y0 = t => deckY(x, y, t), TS = flat ? [0, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1], W = isRail ? 0.37 : 0.41, OUT = isRail ? 1 : 1.1; b.sec = BASE; if (!isRail && !span && stoneBridge(b, x, y, dx, r.i, r.len)) return;   // Karlův most se sochami
  const pts = up => TS.map(t => { const q = at(t, 0, y0(t) + up); return [...q, dx ? 0 : -1, dx ? 1 : 0]; });
  for (let i = 0; i + 1 < TS.length; i++) {   // boky a spodek mostovky
    const [p, q] = [TS[i], TS[i + 1]], a = y0(p), c = y0(q); for (const s of [-W, W]) b.poly([at(p, s, a - T), at(q, s, c - T), at(q, s, c + 0.12), at(p, s, a + 0.12)], dx ? [0, 0, s] : [s, 0, 0], side, type === 1 ? LAY.wood : LAY.plain); b.poly([at(p, -W, a - T), at(q, -W, c - T), at(q, W, c - T), at(p, W, a - T)], [0, -1, 0], side.map(z => z * 0.8), 0);
  }
  b.strip(pts(0.1), W * M, deck, type === 1 ? LAY.wood : LAY.concrete);
  if (isRail) { b.strip(pts(0.16), TRACK_W, WHITE, LAY.track, 0); rails(b, pts(0.16)); } else b.strip(pts(0.15), ROAD_W, type === 1 ? '#b08a5c' : WHITE, type === 1 ? LAY.wood : surf(x, y).road);
  b.kind = kind;   // pilíře a konstrukce
  const foot = isWater(x, y) ? BED + state.hgt[y][x] * LEV : groundY(x + 0.5, y + 0.5) - 0.3, H = y0(0.5) - lowY, high = flat || H > 2, post = (t, s, w, d, c = pier, lay = LAY.stone) => { const q = at(t, s, 0), hx = dx ? d : w, hz = dx ? w : d; b.box(q[0] - hx, q[0] + hx, foot, y0(t) - T + 0.05, q[2] - hz, q[2] + hz, c, { lay, noTop: true }); };
  const legs = t => r.len < HIGH_LEN && wet ? t === 0.15 ? 0.04 : t === 0.85 ? 0.96 : t : t;   // nad vodou stojí pilíře na hranicích polí, aby mezi nimi proplula loď
  // Kamenný: jeden půlkruhový oblouk na pole, plné zdi se zídkou a mohutné pilíře na hranicích polí.
  function stoneArch() {
    const wall = '#a89473', dark = '#85755c', TS2 = [0, 0.1, 0.18, 0.3, 0.5, 0.7, 0.82, 0.9, 1], bot = wet ? lowY - 1.2 : foot, crown = y0(0.5) - 0.8, spring = Math.max(bot, crown - 4.8);
    const A = t => t <= 0.1 || t >= 0.9 ? bot : spring + Math.max(0.3, crown - spring) * Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.4) ** 2));
    const face = s => dx ? [0, 0, s] : [s, 0, 0], quad = (p, q, s, h0, h1, k0, k1, c, n) => b.poly([at(p, s, h0), at(q, s, h1), at(q, s, k1), at(p, s, k0)], n, c, LAY.stone);
    for (let i = 0; i + 1 < TS2.length; i++) { const p = TS2[i], q = TS2[i + 1], lo = t => Math.min(A(t), y0(t) - 0.4), a = i ? lo(p) : bot, c = i + 2 === TS2.length ? bot : lo(q);
      for (const s of [-0.43, 0.43]) { quad(p, q, s, a, c, y0(p) + 1, y0(q) + 1, wall, face(s)); quad(p, q, s * 0.93, y0(p) + 0.1, y0(q) + 0.1, y0(p) + 1, y0(q) + 1, wall, face(-s)); b.poly([at(p, s * 0.93, y0(p) + 1), at(q, s * 0.93, y0(q) + 1), at(q, s, y0(q) + 1), at(p, s, y0(p) + 1)], [0, 1, 0], '#bcae90'); }
      if (i && i + 2 < TS2.length) b.poly([at(p, -0.43, a), at(q, -0.43, c), at(q, 0.43, c), at(p, 0.43, a)], [0, -1, 0], dark, LAY.stone); }
    for (const t of [0.1, 0.9]) b.poly([at(t, -0.43, bot), at(t, 0.43, bot), at(t, 0.43, spring), at(t, -0.43, spring)], dx ? [t < 0.5 ? 1 : -1, 0, 0] : [0, 0, t < 0.5 ? 1 : -1], dark, LAY.stone);
  }
  // Betonový obloukový: jeden velký oblouk přes celý most, na něm štíhlé sloupky nesoucí mostovku.
  function bigArch() {
    const c = '#d6d1c2', m = Math.floor(r.len / 2), bot = (wet ? lowY - 1.5 : lowY - 0.3), top = deckY(x + dx * (m - r.i), y + dy * (m - r.i), r.len / 2 - m) - T - 0.35, rise = Math.max(0.4, top - bot);   // jeden oblouk: vrchol podle mostovky uprostřed celého mostu
    const A = t => { const u = 2 * (r.i + t) / r.len - 1; return Math.min(bot + rise * Math.max(0, 1 - u * u), y0(t) - T - 0.1); };
    for (const s of [-0.44, 0.44]) for (let t = 0; t < 1; t += 0.25) b.beam(...at(t, s, A(t)), ...at(t + 0.25, s, A(t + 0.25)), 1.3, c);
    for (const t of [0, 0.5]) { const h = A(t), d = y0(t) - T; if (d - h > 0.5) for (const s of [-0.44, 0.44]) b.beam(...at(t, s, h), ...at(t, s, d), 0.55, c); b.beam(...at(t, -0.44, h), ...at(t, 0.44, h), 0.5, c); }
    for (const [end, t] of [[r.i === 0, 0.04], [r.i === r.len - 1, 0.96]]) if (end) post(t, 0, 4.6, 1, '#b9b4a6');
  }
  if (span) { /* nese ho lano z věží */ } else if (type === 1) for (const t of wet ? [0.03, 0.97] : [0.1, 0.6]) { for (const s of [-0.3, 0.3]) post(t, s, 0.22, 0.22, pier, LAY.wood); const c = at(t, -0.33, y0(t) - T - 0.3), d = at(t, 0.33, y0(t) - T - 0.3); b.beam(...c, ...d, 0.35, pier); }
  else if (type === 2) {   // ocelový: pár mohutných kamenných pilířů po třech až čtyřech polích
    const n = Math.max(1, Math.round(r.len / 3.5)); if (r.i && (wet ? y0(0) - lowY > 2 : high) && Math.floor(r.i * n / r.len) !== Math.floor((r.i - 1) * n / r.len)) { post(0, 0, 4.2, 1.9); post(0, 0, 4.8, 2.4, '#8d8576'); }
  } else if (type === 4) { if (!span) stoneArch(); } else if (type === 5) { if (!span) bigArch(); } else for (const t of [r.i === 0 && 0.15, r.i === r.len - 1 && 0.85]) if (t) for (const s of [-0.35, 0.35]) post(legs(t), s, 0.75, 0.75);
  const parts = type === 4 ? { side: [], over: [] } : bridgeParts(type, r.i, r.len), Z = M, bar = (q, s) => { b.sec = q[8] >= 0.026 ? BASE : FINE; b.beam(...at(type === 3 ? legs(q[0]) : q[0], s * q[1] * OUT, y0(q[3]) + 0.1 + q[2] * Z), ...at(type === 3 ? legs(q[4]) : q[4], s * q[5] * OUT, y0(q[7]) + 0.1 + q[6] * Z), Math.max(0.09, q[8] * M * 0.8), q[9], q[8] < 0.012); };
  const under = q => !span || type !== 3 || Math.max(q[2], q[6]) < 0.2; parts.side.filter(under).forEach(q => { bar(q, 1); bar(q, -1); }); parts.over.filter(under).forEach(q => bar(q, 1)); b.sec = BASE; b.kind = 0;
}

// Výška tubusu od podlahy po strop (m). I s čelem a římsou se vejde pod jednu hladinu terénu (LEV), takže portál z kopce nikde nečouhá a nad tunelem může vést silnice nebo stát dům.
const BORE_H = 4.5;
// Pole tunelu uvnitř kopce: tmavý tubus viditelný jen zevnitř (z kabiny a průhledem od portálu), podlaha s kolejemi nebo vozovkou a slabá světla na stěnách.
function bore(b, x, y) {
  b.sec = BASE; const isRail = tubeAt(x, y) > 2, X = tubeAt(x, y) % 2 === 1, H = BORE_H, sp = H * 0.52, wi = isRail ? 0.25 : 0.29, n = 8, e = 1e-3, at = (t, s, h) => X ? [(x + t) * M, h, (y + 0.5 + s) * M] : [(x + 0.5 - s) * M, h, (y + t) * M], fl = t => tunnelFloor(X ? x + Math.max(e, Math.min(1 - e, t)) : x + 0.5, X ? y + 0.5 : y + Math.max(e, Math.min(1 - e, t)));
  const f = [fl(0), fl(1)], prof = [[-wi, -0.15]]; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; prof.push([-Math.cos(a) * wi, sp + Math.sin(a) * (H - 0.35 - sp)]); } prof.push([wi, -0.15]);
  for (let i = 0; i + 1 < prof.length; i++) { const [s0, h0] = prof[i], [s1, h1] = prof[i + 1], m = -(s0 + s1), v = sp - (h0 + h1) / 2, nn = X ? [0, Math.min(0, v), m * M] : [-m * M, Math.min(0, v), 0]; b.poly([at(0, s0, f[0] + h0), at(1, s0, f[1] + h0), at(1, s1, f[1] + h1), at(0, s1, f[0] + h1)], nn, i % 2 ? '#1d1b19' : '#211f1c', LAY.stone); }
  const s = X ? [0, 1] : [-1, 0], fs = up => [[...at(0, 0, f[0] + up), ...s], [...at(1, 0, f[1] + up), ...s]]; b.poly([at(0, -wi - 0.02, f[0] - 0.02), at(1, -wi - 0.02, f[1] - 0.02), at(1, wi + 0.02, f[1] - 0.02), at(0, wi + 0.02, f[0] - 0.02)], [0, 1, 0], '#1b1916', LAY.gravel);
  if (isRail) { b.strip(fs(RAIL_UP), TRACK_W, '#4a4642', LAY.track); rails(b, fs(RAIL_UP)); } else b.strip(fs(UP), wi * M, '#4a4a4a', surf(x, y).road);
  b.sec = FINE; const k = wi - 0.012, h = (f[0] + f[1]) / 2 + sp * 0.95; for (const q of [-k, k]) b.poly([at(0.45, q, h), at(0.55, q, h), at(0.55, q, h + 0.3), at(0.45, q, h + 0.3)], X ? [0, 0, -q] : [q, 0, 0], '#ffe9b0', 0); b.sec = BASE;
}
// Portál tunelu na poli (x, y) uvnitř kopce, otevřený směrem d: kamenné čelo s obloukem, krátký tmavý tubus a zatravněný strop, dokud ho nepřekryje svah.
export function portal(b, x, y) {
  const list = portals(x, y); if (!list.length) return bore(b, x, y); b.sec = BASE; const isRail = tubeAt(x, y) > 2, STONE = '#b9ae98', H = BORE_H, sp = H * 0.52, w = CUT, wi = isRail ? 0.25 : 0.29, n = 8;
  for (const [dx, dy] of list) {
    const at = (t, s, h) => [(x + 0.5 + dx * (0.5 - t) - dy * s) * M, h, (y + 0.5 + dy * (0.5 - t) + dx * s) * M], fl = t => { const q = at(t, 0, 0); return tunnelFloor(Math.min(x + 0.999, Math.max(x + 0.001, q[0] / M)), Math.min(y + 0.999, Math.max(y + 0.001, q[2] / M))); }, f0 = fl(0), g = (t, s) => { const q = at(t, s, 0); return groundY(q[0] / M - dx * 1e-4, q[2] / M - dy * 1e-4); };
    const only = list.length > 1 ? 0.5 : 1, nrm = [dx, 0, dy], side = s => [-dy * s, 0, dx * s], arch = []; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; arch.push([-Math.cos(a) * wi, f0 + sp + Math.sin(a) * (H - 0.35 - sp)]); }
    const outer = arch.map(([s]) => s), W2 = w + 0.1, top = f0 + H, F = -0.02, P = (s, h) => at(F, s, h);
    b.poly([P(-W2, f0 - 0.6), P(-wi, f0 - 0.6), P(-wi, top), P(-W2, top)], nrm, STONE, LAY.stone); b.poly([P(wi, f0 - 0.6), P(W2, f0 - 0.6), P(W2, top), P(wi, top)], nrm, STONE, LAY.stone);   // boky čela
    for (let i = 0; i < n; i++) b.poly([P(arch[i][0], arch[i][1]), P(arch[i + 1][0], arch[i + 1][1]), P(outer[i + 1], top), P(outer[i], top)], nrm, STONE, LAY.stone);
    const rim = 0.045; for (let i = 0; i < n; i++) { const o = q => { const [s, h] = arch[q], a = Math.PI * q / n; return at(F - 0.02, s - Math.cos(a) * rim, h + Math.sin(a) * rim * M); }, c = q => at(F - 0.02, arch[q][0], arch[q][1]); b.poly([c(i), c(i + 1), o(i + 1), o(i)], nrm, i % 2 ? '#d4cab4' : '#c6bba4', 0); }   // klenáky
    b.poly([at(F - 0.03, -W2 - 0.02, top), at(F - 0.03, W2 + 0.02, top), at(F - 0.03, W2 + 0.02, top + 0.28), at(F - 0.03, -W2 - 0.02, top + 0.28)], nrm, '#cfc5ae', LAY.plain); b.poly([at(F - 0.03, -W2 - 0.02, top + 0.28), at(F - 0.03, W2 + 0.02, top + 0.28), at(0.08, W2 + 0.02, top + 0.28), at(0.08, -W2 - 0.02, top + 0.28)], [0, 1, 0], '#c2b8a2', LAY.plain); b.poly([at(0.08, -W2, top - 1), at(0.08, W2, top - 1), at(0.08, W2, top + 0.28), at(0.08, -W2, top + 0.28)], [-dx, 0, -dy], '#a99f8b', LAY.plain);   // římsa
    // tubus: stěny, klenba, podlaha a tma na konci
    const D = only, df = fl(D) - f0, dark = [[70, 66, 60], [16, 15, 14]], prof = [[-wi, f0], ...arch, [wi, f0]];
    for (let i = 0; i + 1 < prof.length; i++) { const [s0, h0] = prof[i], [s1, h1] = prof[i + 1], k = b.n, L = Math.hypot((s1 - s0) * M, h1 - h0) || 1, ns = -(h1 - h0) / L, nh = (s1 - s0) * M / L, sg = -1; const nn = [-dy * ns * sg, nh * sg, dx * ns * sg]; [[F, s0, h0, 0], [F, s1, h1, 0], [D, s1, h1 + df, 1], [D, s0, h0 + df, 1]].forEach(([t, s, h, q]) => b.v(...at(t, s, h), ...nn, ...dark[q], t * 4, h / 3, LAY.stone)); for (const q of [[0, 1, 2], [0, 2, 3]]) { b.tri(k + q[0], k + q[1], k + q[2]); b.tri(k + q[0], k + q[2], k + q[1]); } }
    // na konci tubus navazuje na další pole tunelu (bore), takže je tunelem vidět skrz
    const fs = [0, D].map(t => [...at(t, 0, fl(t) + (isRail ? RAIL_UP : UP)), -dy, dx]); if (isRail) { b.strip([...fs].map(q => q), TRACK_W, '#c9c4bc', LAY.track); rails(b, fs); } else b.strip(fs, wi * M, '#c4c4c4', surf(x, y).road);
    { const k = 0.02; b.poly([at(0, -CUT, f0 - k), at(0, CUT, f0 - k), at(D, CUT, f0 + df - k), at(D, -CUT, f0 + df - k)], [0, 1, 0], '#5a554c', LAY.gravel); }
    // strop a boky nad terénem: po kouscích, dokud je střecha výš než svah (nejvýš přes dvě pole)
    const free = k => { const X = x - dy * k, Y = y + dx * k; return inM(X, Y) && !state.bld[Y][X] && !state.road[Y][X] && !state.rail[Y][X] && !inTube(X, Y) && !isWater(X, Y); };
    const STEP = 0.25; for (let t = 0; t < 2.2; t += STEP) {
      const e = t + STEP, roof = f0 + H, ok = q => { const p = at(q, 0, 0); return inM(Math.floor(p[0] / M - dx * 1e-4), Math.floor(p[2] / M - dy * 1e-4)); }; if (!ok(e)) break; const gh = [[t, -w], [t, w], [e, w], [e, -w]].map(([a, s]) => g(a, s)); const over = Math.min(...gh) > roof; if (over && t >= 1) break; const hh = gh.map(v => t < 1 ? Math.max(roof, v) : roof);
      const tone = [0, 0, 0], tc = at(t + 0.5, 0, 0); cornerColor(Math.round(tc[0] / M), Math.round(tc[2] / M), tone); b.poly([[t, -w, 0], [e, -w, 3], [e, w, 2], [t, w, 1]].map(([a, s, i]) => at(a, s, hh[i])), [dx * 0.36, 0.93, dy * 0.36], tone, LAY.grass); if (over) continue;
      // boky: travnatý násep od okraje střechy dolů do svahu; kde vedle něco stojí, jen kamenná zeď
      for (const s of [-w, w]) {
        const a = g(t, s), c = g(e, s), k = Math.sign(s); if (Math.min(a, c) >= roof) continue; const oa = Math.max(0, roof - a) / M, oc = Math.max(0, roof - c) / M;
        if (!free(k)) { b.poly([at(t, s, Math.min(a, roof) - 0.4), at(e, s, Math.min(c, roof) - 0.4), at(e, s, roof), at(t, s, roof)], side(s), STONE, LAY.stone); continue; }
        const sl = [side(s)[0] * 0.66, 0.75, side(s)[2] * 0.66]; b.poly([at(t, s, k < 0 ? hh[0] : hh[1]), at(e, s, k < 0 ? hh[3] : hh[2]), at(e, s + k * oc, g(e, s + k * oc) - 0.1), at(t, s + k * oa, g(t, s + k * oa) - 0.1)], sl, tone, LAY.grass);
        if (!t && oa > 0.05) { const W = k * W2, o = s + k * oa, q = g(0, o); b.poly([P(W, f0 - 0.6), P(o, q - 0.3), P(o, q + 0.1), P(W, top)], nrm, STONE, LAY.stone); b.beam(...at(F - 0.02, W, top + 0.2), ...at(F - 0.02, o, q + 0.15), 0.55, '#cfc5ae'); }   // křídlo čela podél náspu
      }
    }
    if (list.length > 1) continue;
  }
}

// ---------- trolej ----------
const WIRE = 6.05, CATEN = 7.3, MAST = 8.3, DARK = '#2b2f35', STEEL = '#8b929a';
const wideAt = (x, y) => { const o = state.bld[y][x] === B.RSTOP && state.org[y][x], s = o && state.stations.find(q => q.x === o.x && q.y === o.y); return !!s && (s.tracks || 1) > 1; };
export function wire(b, x, y, span = false) {   // span: jen dráty nad zdvižnou částí mostu, bez stožáru
  if (!isWired(x, y) || state.bld[y][x] === B.RDEPOT || inTunnel(x, y)) return; const arms = wireArms(x, y); if (!arms.length) return; b.sec = FINE;
  const lines = state.rail[y][x] ? trackLines(x, y, 0) : [bridgeAxis(x, y) === 'x' ? [[x * M, 0, (y + 0.5) * M, 0, 1], [(x + 1) * M, 0, (y + 0.5) * M, 0, 1]] : [[(x + 0.5) * M, 0, y * M, -1, 0], [(x + 0.5) * M, 0, (y + 1) * M, -1, 0]]], h = q => rideY(Math.min(x + 0.999, Math.max(x + 0.001, q[0] / M)), Math.min(y + 0.999, Math.max(y + 0.001, q[2] / M))), up = isRamp(x, y);   // na náspu nese výšku už sama čára
  if (state.bridge[y][x]) lines.forEach((p, j) => { if (p.length === 2) { const [a, c] = p; lines[j] = [0, 0.25, 0.5, 0.75, 1].map(t => [a[0] + (c[0] - a[0]) * t, a[1], a[2] + (c[2] - a[2]) * t, a[3], a[4]]); } });   // drát kopíruje oblouk mostu
  for (const p of lines) for (let i = 0; i + 1 < p.length; i += p.length > 3 && !state.bridge[y][x] ? 2 : 1) { const a = p[i], c = p[Math.min(p.length - 1, i + (p.length > 3 && !state.bridge[y][x] ? 2 : 1))], ha = up ? a[1] : h(a), hc = up ? c[1] : h(c); b.beam(a[0], ha + WIRE, a[2], c[0], hc + WIRE, c[2], 0.06, DARK, true); b.beam(a[0], ha + CATEN, a[2], c[0], hc + CATEN, c[2], 0.05, '#4a4f56', true); }
  // stožár na každém třetím poli rovné trati, u souběžných kolejí společná brána
  if (span || state.road[y][x] || state.tunnel[y][x] || arms.length > 2 || arms.some(a => a[0] && a[1])) return; const ax = arms[0][0] ? 'x' : 'y'; if (arms.some(a => (a[0] ? 'x' : 'y') !== ax)) return; if (!((ax === 'x' ? x : y) % 3 === 0 || arms.length === 1)) return;
  if (lines[0].length > 2 && !state.bridge[y][x]) return; const u = state.bld[y][x] === B.RSTOP && !wideAt(x, y) ? 0.95 : 0.5, P = (s, z) => { const X = ax === 'x' ? x + u : x + 0.5 + s, Y = ax === 'x' ? y + 0.5 + s : y + u; return [X * M, z, Y * M]; }, g = h(P(0, 0)), bx = ax === 'x' ? x : x - 1, by = ax === 'x' ? y - 1 : y, back = inM(bx, by) && isWired(bx, by) && state.bld[by][bx] !== B.RDEPOT && !inTunnel(bx, by);
  b.sec = BASE; const s0 = -0.36; if (!back) { const q = P(s0, 0), foot = state.bridge[y][x] ? g : groundY(q[0] / M, q[2] / M); b.box(q[0] - 0.35, q[0] + 0.35, foot - 0.3, foot + 0.25, q[2] - 0.35, q[2] + 0.35, '#b4b4ae'); b.beam(q[0], foot, q[2], q[0], g + MAST, q[2], 0.26, STEEL); }
  b.sec = FINE; b.beam(...P(back ? -1 : s0, g + MAST - 0.5), ...P(0.06, g + MAST - 0.5), 0.13, STEEL); b.beam(...P(0, g + MAST - 0.5), ...P(0, g + WIRE), 0.08, '#8a4a2a'); if (!back) b.beam(...P(s0, g + WIRE + 0.1), ...P(0, g + MAST - 0.6), 0.09, STEEL);
}

// ---------- elektrické vedení ----------
const ARM = 14.1, TOP = 17.5;
export function power(b, x0, y0, x1, y1) {
  const net = powerNet(), GREY = '#8d949b', at = (q, s) => [(q.px + q.arm[0] * s) * M, (q.py + q.arm[1] * s) * M], base = q => groundY(q.px, q.py), arm = q => q.term ? 11.5 : ARM;
  net.poles.forEach(q => {
    if (q.x < x0 || q.y < y0 || q.x >= x1 || q.y >= y1) return; const X = q.px * M, Z = q.py * M, g = base(q); b.sec = BASE; if (q.term && q.term !== B.SUBST && q.term !== B.EXPORT) return;
    if (q.term) { const [ax, az] = at(q, -0.3), [cx, cz] = at(q, 0.3); b.beam(ax, g, az, ax, g + 12, az, 0.3, GREY); b.beam(cx, g, cz, cx, g + 12, cz, 0.3, GREY); b.beam(ax, g + 11.7, az, cx, g + 11.7, cz, 0.3, GREY); return; }
    const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]], L = 1.25; for (const [i, j] of legs) b.beam(X + i * L, g - 0.3, Z + j * L, X + i * 0.18, g + TOP, Z + j * 0.18, 0.2, GREY);
    const [ax, az] = at(q, -0.27), [cx, cz] = at(q, 0.27); b.beam(ax, g + ARM, az, cx, g + ARM, cz, 0.24, GREY); const [ex, ez] = at(q, -0.18), [fx, fz] = at(q, 0.18); b.beam(ex, g + ARM + 2.2, ez, fx, g + ARM + 2.2, fz, 0.2, GREY);
    b.sec = FINE; for (let i = 0; i < 5; i++) { const h0 = i * 3, h1 = h0 + 3, r = h => L + (0.18 - L) * h / TOP, a = r(h0), c = r(h1), s = i % 2 ? 1 : -1; b.beam(X - a * s, g + h0, Z - a, X + c * s, g + h1, Z - c, 0.1, GREY, true); b.beam(X - a * s, g + h0, Z + a, X + c * s, g + h1, Z + c, 0.1, GREY, true); b.beam(X - a, g + h0, Z - a * s, X - c, g + h1, Z + c * s, 0.1, GREY, true); b.beam(X + a, g + h0, Z - a * s, X + c, g + h1, Z + c * s, 0.1, GREY, true); }
    for (const [sx, sz, h] of [[ax, az, ARM], [cx, cz, ARM], [ex, ez, ARM + 2.2], [fx, fz, ARM + 2.2]]) b.beam(sx, g + h, sz, sx, g + h - 0.9, sz, 0.16, '#7a4a34');
  });
  b.sec = FINE; for (const s of net.spans) {
    if (b.span) b.span(s);   // barva podle proudu (powerview.js)
    if (s.a.x < x0 || s.a.y < y0 || s.a.x >= x1 || s.a.y >= y1) continue; const A = s.a, C = s.b, ga = base(A) + arm(A) - 0.9, gc = base(C) + arm(C) - 0.9;
    for (const [w, up] of [[-0.27, 0], [0.27, 0], [-0.18, 2.2], [0.18, 2.2]]) { const dot = A.arm[0] * C.arm[0] + A.arm[1] * C.arm[1] < -0.01 ? -1 : 1, p = at(A, w), q = at(C, w * dot), L = Math.hypot(p[0] - q[0], p[1] - q[1]), sag = Math.min(3, L * 0.035), n = Math.max(2, Math.min(6, Math.round(L / 12))), ua = A.term ? 0 : up, uc = C.term ? 0 : up; let o = null; for (let i = 0; i <= n; i++) { const t = i / n, h = (ga + ua) * (1 - t) + (gc + uc) * t - sag * 4 * t * (1 - t), r = [p[0] + (q[0] - p[0]) * t, h, p[1] + (q[1] - p[1]) * t]; if (o) b.beam(...o, ...r, 0.07, '#3a3e44', true); o = r; } }
  } b.sec = BASE;
}

// ---------- závory (sloupky; břevna se hýbou, viz moving.js) ----------
// Závory přejezdu: [{ x, y, z, tx, tz }] sloupky; břevno vede ve směru t přes silnici.
export function gateSpots(x, y) {
  if (!isCrossing(x, y)) return []; const ax = crossingRailAxis(x, y), [rx, ry] = ax === 'x' ? [0, 1] : [1, 0], g = gateSide(x, y), [tx, ty] = ax === 'x' ? [g, 0] : [0, g], out = [];
  for (const k of [-1, 1]) { if (isCrossing(x + rx * k, y + ry * k) && crossingRailAxis(x + rx * k, y + ry * k) === ax) continue; const X = x + 0.5 + rx * 0.36 * k - tx * 0.4 * k, Y = y + 0.5 + ry * 0.36 * k - ty * 0.4 * k; out.push({ x: X * M, y: groundY(X, Y), z: Y * M, tx: tx * k, tz: ty * k, nx: rx * k, nz: ry * k }); }
  return out;
}
export function gate(b, x, y) {
  b.sec = BASE; for (const p of gateSpots(x, y)) {
    b.box(p.x - 0.28, p.x + 0.28, p.y, p.y + 1.25, p.z - 0.28, p.z + 0.28, '#d8d8d2'); const X = p.x - p.tx * 0.9, Z = p.z - p.tz * 0.9; b.beam(X, p.y, Z, X, p.y + 3.6, Z, 0.13, '#9aa0a6');
    for (const s of [-1, 1]) { const a = [X - p.tx * 0.65, p.y + 3.3 - 0.35 * s, Z - p.tz * 0.65], c = [X + p.tx * 0.65, p.y + 3.3 + 0.35 * s, Z + p.tz * 0.65]; b.beam(...a, ...c, 0.2, s > 0 ? '#d3302a' : '#f4f2ea'); }
    b.box(X - 0.3, X + 0.3, p.y + 2.1, p.y + 2.75, Z - 0.3, Z + 0.3, '#23262a');
  }
}
