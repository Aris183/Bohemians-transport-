// Háček view3d.building pro Test 3D: depa, nádraží, zastávky, letiště, měnírna a hraniční rozvodna z 3D modelů (lab/models/transport.js).
// Všechno jsou nehybné obrázky v mezipaměti; každý snímek se kreslí jen stavová lampa a na letišti větrný rukáv, vlajky a maják. Co model nemá, vrátí false a zůstane 2D kresba.
import { part } from './plant3d.js';
import { railDepot, roadDepot, railStop, widePart, shed, roadStop, yardSide, yardSign, substation, borderYard, airport } from './models/transport.js';
import { B, N } from '../src/config.js';
import { state } from '../src/state.js';
import { stationAtTile } from '../src/world.js';
import { powerNet, exportOut } from '../src/power.js';

const Q = Math.PI / 2, LAMP = { ok: ['#4be36a', 'rgba(75,227,106,'], weak: ['#ffd23c', 'rgba(255,210,60,'], none: ['#ff4b3e', 'rgba(255,75,62,'] };
const free = m => { m.group.userData.free = m.free; return m; };
function lamp(ctx, x, y, lv) { const [c, glow] = LAMP[lv], g = ctx.createRadialGradient(x, y, 0, x, y, 5); g.addColorStop(0, glow + '.6)'); g.addColorStop(1, glow + '0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.arc(x, y, 1.4, 0, 6.3); ctx.fillStyle = c; ctx.fill(); }

// Pohyb na letišti (stejný jako ve 2D, airart.js): větrný rukáv, u velkého i vlajky a blikající maják. (X, Y) = zadní roh letiště.
function wind(ctx, X, Y, big, t) {
  const at = (x, y, z) => [X + (x - y) * 16, Y + (x + y) * 8 - z], quad = (p, c) => { ctx.beginPath(); p.forEach(q => ctx.lineTo(q[0], q[1])); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); }, line = (p, q, c, w) => { ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
  const p = at(...(big ? [6.35, 0.62] : [2.45, 0.5]), 0), q = [p[0], p[1] - (big ? 13 : 11)], s = Math.sin(t * 2) * 1.2, f = v => q[1] + 1.3 + v * 0.16 + s * v / 9; line(p, q, '#e4e4e0', 0.9);
  [['#e2562c', 0, 3.4], ['#f4f0e6', 3.4, 6], ['#e2562c', 6, 8.6]].forEach(([c, a, b]) => quad([[q[0] + a, f(a) - 1.7 + a * 0.1], [q[0] + b, f(b) - 1.7 + b * 0.1], [q[0] + b, f(b) + 1.7 - b * 0.1], [q[0] + a, f(a) + 1.7 - a * 0.1]], c)); if (!big) return;
  ['#c23a2e', '#f4f4f0', '#2a62a8'].forEach((c, i) => { const x = 2.35 + i * 0.42, r = at(x, 0.5, 23), k = Math.sin(t * 3 + i) * 0.5; line(at(x, 0.5, 15.5), r, '#d8d8d4', 0.6); quad([r, [r[0] + 4.6, r[1] + 0.9 + k], [r[0] + 4.6, r[1] + 3.4 + k], [r[0], r[1] + 2.6]], c); });
  const m = at(5.84, 0.5, 40.6); ctx.beginPath(); ctx.arc(m[0], m[1], (t * 1.2) % 1 < 0.3 ? 1.5 : 0.8, 0, 6.3); ctx.fillStyle = '#ff4a3a'; ctx.fill();
}

export function drawBuilding3d(ctx, code, ox, oy, o, now) {
  const X = (ox - oy) * 16, Y = (ox + oy + 1) * 8, put = (id, make, x = X, y = Y) => part(ctx, 'T' + id, () => free(make()), x, y, 2, now);   // (X, Y) = střed pole
  if (code === B.RDEPOT) return put('rd' + o, () => railDepot((1 - o) * Q));
  if (code === B.DEPOT) return put('gd' + o, () => roadDepot((1 - o) * Q));
  if (code === B.SUBST) {
    const i = powerNet().subAt({ x: ox, y: oy }), lv = i ? state.powerRule ? i.level : 'ok' : 'none', q = powerNet().poles.get(oy * N + ox), arm = q ? q.arm : [1, 0], on = lv !== 'none';
    if (!put('su' + (on ? 1 : 0) + arm.map(v => v.toFixed(1)), () => substation(on, arm))) return false; lamp(ctx, X + (7.92 - 6.96) * 16 / 12, (ox + oy) * 8 + (7.92 + 6.96) * 8 / 12 - 14.6, lv); return true;
  }
  if (code === B.EXPORT) {
    const i = powerNet().termAt({ x: ox, y: oy }), lv = !i || !i.plants.length ? 'none' : i.sale > 0.05 ? 'ok' : 'weak', d = exportOut(ox, oy) || [1, 0]; if (!put('ex' + d, () => borderYard(d))) return false;
    const a = d[0] ? [d[0] * 0.16, 0.36] : [0.36, d[1] * 0.16]; lamp(ctx, X + (a[0] - a[1]) * 16, Y + (a[0] + a[1]) * 8 - 23.6, lv); return true;
  }
  if (code === B.AIRPORT || code === B.AIRPORT_L) {
    const big = code === B.AIRPORT_L, u = big ? 4 : 2; if (!put('ap' + (big ? 'L' : 'S'), () => airport(big), X + (u - 0.5) * 16, Y + (u - 0.5) * 8)) return false; wind(ctx, X, Y - 8, big, now); return true;
  }
  const st = stationAtTile(ox, oy); if (!st) return false; const kind = st.kind, turn = st.axis === 'y' ? Q : 0, T = turn ? 'y' : 'x';
  if (code === B.PAX) { let ok = put('ys' + kind, () => yardSign(kind)); if (!ok) return false; for (const s of o) ok = put('yd' + kind + s, () => yardSide(s === 'W' ? Q : 0, kind)) && ok; return put('ys' + kind, () => yardSign(kind)); }
  if (!st.rail) return put('st' + kind + (o ? 1 : 0) + T, () => roadStop(o, turn, kind));
  const ax = !turn, n = st.tracks || 1;
  if (n < 2) {   // u nádraží podél y model otočením obrátí pořadí polí, proto se počítá od druhého konce
    const L = st.len || 1, i = ax ? ox - st.x : L - 1 - oy + st.y, mid = Math.floor((L - 1) / 2), p = o ? i === L - 1 ? 'sign' : 'front' : i === mid ? 'house' : i % 2 !== mid % 2 ? 'bench' : 'lamp'; return put('rs' + p + T + kind, () => railStop(p, turn, kind));
  }
  const row = ax ? oy - st.y : ox - st.x, last = row === n - 1, rear = row % 2 === 1;
  if (!o) return rear ? put('wrear' + T, () => widePart('rear', turn)) : put('wfoot' + T, () => widePart('foot', turn));
  if (!rear && !(last ? put('wedge' + T, () => widePart('edge', turn)) : put('wown' + T, () => widePart('own', turn)))) return false;
  if (!rear && !last) return true;   // střechu kreslí až druhá kolej, aby byla nad oběma vlaky
  const two = rear, x = two ? X + (ax ? 8 : -8) : X, y = two ? Y - 4 : Y, a = ctx.globalAlpha;
  ctx.globalAlpha = a * 0.2; const ok = put('wg' + two + T, () => shed(two, true, turn), x, y); ctx.globalAlpha = a; return ok && put('ws' + two + T, () => shed(two, false, turn), x, y);
}
