// Háček view3d.plant pro Test 3D: podnik z 3D modelu (lab/models/industry.js). Budovy a každý druh zásob jsou nehybné obrázky v mezipaměti,
// kouř a točící se části kreslí každý snímek stejný kód jako ve 2D (animate v src/factoryart.js).
import { still, forget, stats } from './car3d.js';
import { buildPlant, buildStock } from './models/industry.js';
import { build, plantOf, animate } from '../src/factoryart.js';
import { SIZE } from '../src/config.js';
import { state } from '../src/state.js';

const BUDGET = 14, KEEP = [8, 30, 50], recent = [new Map(), new Map(), new Map()], last = new Map();   // ms na nové modely v jednom snímku; kolik modelů podniků, zásob a dopravních staveb zůstává v paměti; poslední obrázek každé části
let frame = -1, spent = 0, losses = 0;
stats.plants = {};   // údaje o modelech: počet trojúhelníků, ms na stavbu modelu a ms do prvního nakreslení
export function part(ctx, id, make, x, y, kind, now) {
  if (stats.failed) return false; if (losses !== stats.losses) { losses = stats.losses; dropAll(); } if (frame !== now) { frame = now; spent = 0; }
  const t0 = performance.now(), late = { over: stats.lost || spent > BUDGET, last }, R = recent[kind]; let fresh = null;
  const ok = still(ctx, id, () => { const m = make(); fresh = stats.plants[id] = { tris: m.tris, build: Math.round(performance.now() - t0) }; R.set(id, () => m.group.userData.free()); return m; }, x, y, late), ms = performance.now() - t0;
  spent += ms; if (fresh) fresh.first = Math.round(ms); if (late.wait) state.redraw = true;   // zbytek se dodělá v dalších snímcích
  if (R.has(id)) { const f = R.get(id); R.delete(id); R.set(id, f); } for (const [k, f] of R) { if (R.size <= KEEP[kind]) break; f(); forget(k); R.delete(k); }
  for (const k of last.keys()) { if (last.size <= 160) break; last.delete(k); }
  return ok;
}
function dropAll() { recent.forEach(R => { for (const k of R.keys()) forget(k); R.clear(); }); }   // (uvolňovat není co, paměť grafiky zmizela s ním) prohlížeč 3D odebral: textury jsou pryč, modely se postaví znovu (hotové obrázky zůstávají, dokud se 3D nevrátí)
const list = (P, m, lv) => build({ none: null, res: 8 }, () => P.stock(m, lv));   // zásoby ve čtyřech stupních
export function drawPlant3d(ctx, code, ox, oy, m, now) {
  if (stats.failed) return false;
  const P = plantOf(code), n = SIZE[code], lv = P.key ? P.key(m) : Math.max(1, Math.min(3, m.lv || 1)), X = (ox - oy) * 16, Y = (ox + oy) * 8;
  if (!part(ctx, 'P' + code + '.' + lv, () => buildPlant(code, lv), X, Y + n * 8, 0, now)) return false;   // ještě není hotový: zatím 2D
  if (P.stock) for (const [k, box, fn] of list(P, m, lv)) { const [x, y, w, d] = box, cx = x + w / 2, cy = y + d / 2; part(ctx, 'P' + code + k, () => buildStock(fn, box), X + (cx - cy) * 16 / 12, Y + (cx + cy) * 8 / 12, 1, now); }
  ctx.save(); ctx.translate(X, Y); animate(ctx, code, m, now, lv); ctx.restore(); return true;
}
