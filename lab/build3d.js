// Háček view3d.building pro Test 3D: depa, nádraží, zastávky, měnírna a hraniční rozvodna z 3D modelů (lab/models/transport.js).
// Všechno jsou nehybné obrázky v mezipaměti; každý snímek se kreslí jen stavová lampa. Co model nemá, vrátí false a zůstane 2D kresba.
import { part } from './plant3d.js';
import { railDepot, roadDepot, railStop, widePart, shed, roadStop, yardSide, yardSign, substation, borderYard } from './models/transport.js';
import { B, N } from '../src/config.js';
import { state } from '../src/state.js';
import { stationAtTile } from '../src/world.js';
import { powerNet, exportOut } from '../src/power.js';

const Q = Math.PI / 2, LAMP = { ok: ['#4be36a', 'rgba(75,227,106,'], weak: ['#ffd23c', 'rgba(255,210,60,'], none: ['#ff4b3e', 'rgba(255,75,62,'] };
const free = m => { m.group.userData.free = m.free; return m; };
function lamp(ctx, x, y, lv) { const [c, glow] = LAMP[lv], g = ctx.createRadialGradient(x, y, 0, x, y, 5); g.addColorStop(0, glow + '.6)'); g.addColorStop(1, glow + '0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.3); ctx.fill(); ctx.beginPath(); ctx.arc(x, y, 1.4, 0, 6.3); ctx.fillStyle = c; ctx.fill(); }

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
  ctx.globalAlpha = a * 0.28; const ok = put('wg' + two + T, () => shed(two, true, turn), x, y); ctx.globalAlpha = a; return ok && put('ws' + two + T, () => shed(two, false, turn), x, y);
}
