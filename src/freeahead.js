// Volně jedoucí nebo stojící auto (hráč s úplnou kontrolou, návrat na trasu) před autem na trase.
// Neměří se rovně před čumák, ale po dráze jeho pruhu: v zatáčce by jinak překáželo i auto, které jede správně v protisměru.
import { onBend } from './roadbend.js';
import { headingOf } from './drive.js';
import { lenOf, laneOf } from './trucks.js';
const HALF = 0.09, SIDE = 0.01, FAR = 3.4, STEP = 0.08, FACE = [[1, 0], [0, 1], [-1, 0], [0, -1]];   // půlka šířky auta, rezerva do strany, kam až se dívá (pole)
// Body dráhy, kudy auto pojede: { x, y, s = vzdálenost od jeho středu }. Ostrý roh vede průsečíkem pruhů, velký oblouk po oblouku.
export function laneAhead(k, far = FAR) {
  const L = laneOf(k), out = [], f = FACE[k.face || 0], way = k.path && k.path.length ? k.path : [{ x: k.x + f[0], y: k.y + f[1] }]; let x = k.x, y = k.y, dx = f[0], dy = f[1], s = 0;
  const put = (px, py) => { const b = onBend(px, py, Math.atan2(dy, dx)), a = b ? b.a : Math.atan2(dy, dx); out.push({ x: (b ? b.x : px) - Math.sin(a) * L, y: (b ? b.y : py) + Math.cos(a) * L, s }); };
  put(x, y);
  for (let i = 0; i < way.length && s < far; i++) {
    const n = way[i], d = Math.hypot(n.x - x, n.y - y); if (d < 1e-6) continue; const ux = (n.x - x) / d, uy = (n.y - y) / d; if (ux * dx + uy * dy < -0.5) break;   // otáčení: dál už to není před ním
    const sharp = !onBend(n.x, n.y) && way[i + 1] && Math.abs((way[i + 1].x - n.x) * uy - (way[i + 1].y - n.y) * ux) > 0.5, turned = i > 0 && Math.abs(ux * dy - uy * dx) > 0.5 && !onBend(x, y); dx = ux; dy = uy;
    for (let q = STEP; q < d; q += STEP) { if ((sharp && q > d - Math.abs(L)) || (turned && q < Math.abs(L))) continue; const s0 = s; s += q; put(x + ux * q, y + uy * q); s = s0; }
    s += d; if (sharp) { const w = way[i + 1], e = Math.hypot(w.x - n.x, w.y - n.y), vx = (w.x - n.x) / e, vy = (w.y - n.y) / e; out.push({ x: n.x - (uy + vy) * L, y: n.y + (ux + vx) * L, s }); } else put(n.x, n.y); x = n.x; y = n.y;
  }
  return out;
}
// Mezera k volně stojícímu nebo jedoucímu autu v (jako u kolony) a jeho rychlost ve směru jízdy, nebo null, když pruhu nepřekáží.
export function freeAhead(k, v) {
  if (Math.abs(v.x - k.x) > 4 || Math.abs(v.y - k.y) > 4) return null;
  const hd = headingOf(v), c = Math.cos(hd), s = Math.sin(hd), h = lenOf(v) / 2, way = laneAhead(k);
  for (let i = 1; i < way.length; i++) {
    const p = way[i], rx = p.x - v.x, ry = p.y - v.y, a = Math.max(0, Math.abs(rx * c + ry * s) - h), b = Math.max(0, Math.abs(-rx * s + ry * c) - HALF); if (Math.hypot(a, b) >= HALF + SIDE) continue;
    const q = way[i - 1], d = Math.hypot(p.x - q.x, p.y - q.y) || 1, gx = (p.x - q.x) / d, gy = (p.y - q.y) / d;
    if (p.s < lenOf(k) / 2 && (v.x - way[0].x) * gx + (v.y - way[0].y) * gy <= 0.05) return null;   // je vedle nebo za ním
    return { gap: p.s - lenOf(k) / 2 - 0.12, v: Math.max(0, (v.v || 0) * (gx * c + gy * s)) };
  }
  return null;
}
