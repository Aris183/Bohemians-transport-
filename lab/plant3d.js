// Háček view3d.plant pro Test 3D: podnik z 3D modelu (lab/models/industry.js). Budovy a každý druh zásob jsou nehybné obrázky v mezipaměti,
// kouř a točící se části kreslí každý snímek stejný kód jako ve 2D (animate v src/factoryart.js).
import { still, forget, stats } from './car3d.js';
import { buildPlant, buildStock } from './models/industry.js';
import { build, plantOf, animate } from '../src/factoryart.js';
import { SIZE } from '../src/config.js';
import { state } from '../src/state.js';

const KEEP = 14, recent = new Map(), known = new Set();   // kolik modelů podniků a zásob zůstává v paměti telefonu; obrázky se drží zvlášť
let frame = -1, made = 0;
stats.plants = {};   // údaje o modelech: počet trojúhelníků a ms na stavbu modelu
function part(ctx, id, make, x, y) {
  const t0 = performance.now(); if (made && !known.has(id)) { state.redraw = true; return false; }   // v jednom snímku se staví nejvýš jeden nový model, ostatní počkají (podnik je zatím nakreslený ve 2D)
  const ok = still(ctx, id, () => { made++; const m = make(), g = m.group; stats.plants[id] = { tris: m.tris, build: Math.round(performance.now() - t0) }; known.add(id); recent.set(id, () => g.userData.free()); return m; }, x, y);
  if (stats.plants[id] && !stats.plants[id].first) stats.plants[id].first = Math.round(performance.now() - t0);
  if (recent.has(id)) { const f = recent.get(id); recent.delete(id); recent.set(id, f); } for (const [k, f] of recent) { if (recent.size <= KEEP) break; f(); forget(k); recent.delete(k); }
  return ok;
}
const list = (P, m, lv) => build({ none: null, res: 8 }, () => P.stock(m, lv));   // zásoby ve čtyřech stupních
export function drawPlant3d(ctx, code, ox, oy, m, now) {
  if (stats.failed || stats.lost) return false; if (frame !== now) { frame = now; made = 0; }
  const P = plantOf(code), n = SIZE[code], lv = Math.max(1, Math.min(3, m.lv || 1)), X = (ox - oy) * 16, Y = (ox + oy) * 8;
  if (!part(ctx, 'P' + code + '.' + lv, () => buildPlant(code, lv), X, Y + n * 8)) return false;
  if (P.stock) for (const [k, box, fn] of list(P, m, lv)) { const [x, y, w, d] = box, cx = x + w / 2, cy = y + d / 2; part(ctx, 'P' + code + k, () => buildStock(fn, box), X + (cx - cy) * 16 / 12, Y + (cx + cy) * 8 / 12); }
  ctx.save(); ctx.translate(X, Y); animate(ctx, code, m, now, lv); ctx.restore(); return true;
}
