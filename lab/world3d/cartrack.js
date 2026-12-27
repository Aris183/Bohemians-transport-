// Dráha auta a autobusu ve 3D: poloha v pravém pruhu a natočení po každém kroku simulace. Bez Three.js, aby šla přímo zkoušet (tools/smoke-feedback3d.js).
// Zatáčka, o které se ví už při vjezdu do pole, je plynulý oblouk (warp ve vehicles.js). Kdo vyjíždí ze zastávky nebo mění trasu na místě, stáčí se podle ujeté vzdálenosti
// kolem svého středu; zpátky se vždy otáčí doleva, tedy dopředu přes druhý pruh, nikdy couváním.
import { LANE, laneOf } from '../../src/trucks.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), OUT = { X: 0, Y: 0 }, STEP = 0.3;   // STEP = největší natočení za krok (rad)
// r = záznam vozidla (r.yaw = natočení, r.way = stav dráhy), face = směr jízdy ze simulace, q = bod na oblouku { x, y, a, turn }.
export function carPose(r, k, face, q) {
  const tx = Math.round(k.x), ty = Math.round(k.y); let w = r.way;
  if (!w || Math.hypot(k.x - w.x, k.y - w.y) > 1.5) { w = r.way = { tx: NaN, ty: NaN, arc: false, piv: null, x: k.x, y: k.y, X: NaN, Y: NaN, ex: 0, ey: 0 }; r.yaw = q.turn ? q.a : face; }
  if (tx !== w.tx || ty !== w.ty) { w.tx = tx; w.ty = ty; w.arc = q.turn; w.piv = null; }   // oblouk jen tehdy, když je odbočení známé od vjezdu do pole
  const arc = (w.arc || q.big) && q.turn, moved = Math.hypot(k.x - w.x, k.y - w.y); let want = arc ? q.a : r.yaw;
  if (!arc) {
    const p = w.piv; if (moved > 1e-4 && Math.abs(wrap(face - (p ? p.to : r.yaw))) > 0.1) { let d = wrap(face - r.yaw); if (Math.abs(d) > 2.6 && d > 0) d -= 2 * Math.PI; w.piv = { X: w.X, Y: w.Y, right: d > 0 && d < 2, x: w.x, y: w.y, from: r.yaw, to: face, d, len: Math.abs(d) > 2 ? 0.3 : 0.2 }; }
    if (w.piv) want = w.piv.from + w.piv.d * Math.sqrt(Math.min(1, Math.hypot(k.x - w.piv.x, k.y - w.piv.y) / w.piv.len));
  }
  let d = w.piv && !arc ? want - r.yaw : wrap(want - r.yaw); if (q.big && d > 2.6) d -= 2 * Math.PI;   // na velkém oblouku se zpátky otáčí také doleva
  r.yaw += Math.max(-STEP, Math.min(STEP, d));
  const lane = laneOf(k); let X = (arc ? q.x : k.x) - Math.sin(r.yaw) * lane, Y = (arc ? q.y : k.y) + Math.cos(r.yaw) * lane;
  if (w.piv && w.piv.right && !arc) {   // z místa doprava: pruh za rohem je kousek za vozidlem, proto se do něj sjede až po otočení (jinak by couvalo)
    const p = w.piv, t = Math.max(0, Math.min(1, (Math.hypot(k.x - p.x, k.y - p.y) - 0.06) / 0.4)), h = 1 - t * t * (3 - 2 * t), a = -Math.sin(face) * LANE, b = Math.cos(face) * LANE; X = k.x + a + (p.X - p.x - a) * h; Y = k.y + b + (p.Y - p.y - b) * h;
  }
  // Trasa změněná uprostřed oblouku (odvolání do depa): odchylka se během chvíle plynule srovná, vozidlo neposkočí.
  if (w.X === w.X && Math.hypot(X + w.ex - w.X, Y + w.ey - w.Y) > moved * 1.8 + 0.06) { w.ex = w.X - X; w.ey = w.Y - Y; } w.ex *= 0.86; w.ey *= 0.86; X += w.ex; Y += w.ey;
  w.x = k.x; w.y = k.y; w.X = OUT.X = X; w.Y = OUT.Y = Y; return OUT;
}
