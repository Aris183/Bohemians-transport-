// Velké silniční oblouky: pravoúhlá zatáčka mimo město se podle místa rozloží až na 5 polí (čtvrtkruh o poloměru t polí). Jen tvar vozovky ve 3D světě:
// simulace jede dál po středech polí a nic se neukládá. Tvar odsud bere vozovka (ways.js), auta (vehicles.js), ruční řízení (drive.js), chůze i zvýrazněná trasa, proto do sebe sedí.
// Kde vedle zatáčky něco stojí nebo není rovina, vyjde oblouk menší, až po dosavadní zatáčku v jednom poli (t = 0,5).
import { state } from './state.js';
import { T } from './config.js';
import { inMap, tileCorners, roadJoined } from './world.js';

export const BEND_MAX = 2.5; const HALF = 0.36, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];   // největší poloměr a půlka šířky vozovky v polích
let on = false, memo = new Map(), wide = null;
export const useBends = v => { on = v; clearBends(); };            // zapíná 3D svět; záložní 2D mapa kreslí zatáčky v jednom poli
export const clearBends = () => { memo.clear(); wide = null; };   // po změně mapy (chunks.js na začátku každého průchodu)
const level = (x, y) => { const c = tileCorners(x, y); return c[0] === c[1] && c[1] === c[2] && c[2] === c[3] ? c[0] : -1; };
const plain = (x, y) => inMap(x, y) && state.road[y][x] === 1 && !state.rail[y][x] && !state.bld[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.pline[y][x];   // městská ulice (2) má chodníky a domy u krajnice, ta zůstává pravoúhlá
const armsOf = (x, y) => DIRS.filter(d => roadJoined(x, y, d[0], d[1]));
const cornerArms = (x, y) => { if (!plain(x, y)) return null; const a = armsOf(x, y); return a.length === 2 && a[0][0] * a[1][0] + a[0][1] * a[1][1] === 0 ? a : null; };
// Kolik polí smí oblouk zabrat směrem d: po rovné silnici bez odboček, k další zatáčce nejvýš do půlky.
function room(x, y, d, h) {
  let r = 0.5;
  for (let i = 1; i <= BEND_MAX * 2; i++) {
    const a = x + d[0] * i, b = y + d[1] * i; if (!plain(a, b) || level(a, b) !== h) return r; const q = armsOf(a, b); if (q.length !== 2) return r;
    if (q[0][0] * q[1][0] + q[0][1] * q[1][1] === 0) return i / 2; if (i - 0.5 < BEND_MAX) r = i + 0.5;
  }
  return r;
}
const grass = (x, y, h) => inMap(x, y) && state.map[y][x] === T.GRASS && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x] && !state.pline[y][x] && level(x, y) === h;
// Pole uvnitř zatáčky, na která vozovka přesahuje.
function spills(b) {
  const s = new Set(); for (let i = 0; i <= 20; i++) { const th = i / 20 * Math.PI / 2, c = Math.cos(th), q = Math.sin(th); for (const w of [-HALF, 0, HALF]) { const r = b.t + w, u = b.t - r * q, v = b.t - r * c, x = Math.round(b.x + b.A[0] * u + b.B[0] * v), y = Math.round(b.y + b.A[1] * u + b.B[1] * v); if ((x - b.x) * b.B[0] + (y - b.y) * b.B[1] > 0 && (x - b.x) * b.A[0] + (y - b.y) * b.A[1] > 0) s.add(y * 4096 + x); } }
  return [...s].map(k => [k % 4096, Math.floor(k / 4096)]);
}
// Oblouk se zatáčkou na poli (x, y): { x, y, A, B (ramena), t, over (přesahy) }, nebo null, když je to obyčejná zatáčka nebo žádná.
export function bendOf(x, y) {
  if (!on || !inMap(x, y) || state.road[y][x] !== 1) return null; const k = y * 4096 + x; if (memo.has(k)) return memo.get(k);
  let r = null; const a = cornerArms(x, y), h = a ? level(x, y) : -1;
  if (a && h >= 0) for (let t = Math.min(BEND_MAX, room(x, y, a[0], h), room(x, y, a[1], h)); t > 0.6; t -= 0.5) { const b = { x, y, A: a[0], B: a[1], t }; b.over = spills(b); if (b.over.every(q => grass(q[0], q[1], h))) { r = b; break; } }
  memo.set(k, r); return r;
}
// Oblouky, které vedou polem silnice (x, y). Uprostřed mezi dvěma zatáčkami ob jedno nebo ob tři pole se na jednom poli potkají dva, každý má svou půlku.
export function bendsAt(x, y) {
  if (!on || !inMap(x, y) || state.road[y][x] !== 1) return []; const c = bendOf(x, y), out = []; if (c) return [c];
  for (const [dx, dy] of DIRS) for (let i = 1; i - 0.5 < BEND_MAX; i++) { const a = x + dx * i, b = y + dy * i; if (!inMap(a, b) || state.road[b][a] !== 1) break; const q = bendOf(a, b); if (q) { if (i - 0.5 < q.t - 1e-6 && (q.A[0] === -dx && q.A[1] === -dy || q.B[0] === -dx && q.B[1] === -dy)) out.push(q); break; } }
  return out;
}
export const bendAt = (x, y) => bendsAt(x, y)[0] || null;
// Přesahuje sem (na trávu) vozovka oblouku? Nesmí tu stát strom, plot ani pole. Do pole uvnitř otočky přesahují oblouky dva.
function bendsOver(x, y) {
  if (!on || !inMap(x, y) || state.road[y][x]) return [];
  if (!wide) { wide = new Map(); for (let b = 0; b < state.road.length; b++) { const r = state.road[b]; for (let a = 0; a < r.length; a++) if (r[a] === 1) { const q = bendOf(a, b); if (q) for (const o of q.over) { const k = o[1] * 4096 + o[0]; if (wide.has(k)) wide.get(k).push(q); else wide.set(k, [q]); } } } }   // seznam pro celou mapu najednou, do příštího clearBends
  return wide.get(y * 4096 + x) || [];
}
export const bendOver = (x, y) => bendsOver(x, y)[0] || null;
// Bod oblouku ve vzdálenosti u podél silnice od zatáčky (−t na rameni A, +t na rameni B): x, y a směr a od A k B.
export function bendPoint(b, u) {
  const { t, A, B } = b, th = Math.max(0, Math.min(1, (u / t + 1) / 2)) * Math.PI / 2, c = Math.cos(th), s = Math.sin(th);
  return { x: b.x + t * (A[0] * (1 - s) + B[0] * (1 - c)), y: b.y + t * (A[1] * (1 - s) + B[1] * (1 - c)), a: Math.atan2(B[1] * s - A[1] * c, B[0] * s - A[0] * c) };
}
// Bod na ose silnice (jak jede simulace) → bod na oblouku { x, y, a }, nebo null mimo oblouk. face = směr jízdy (rad): podle něj se otočí a.
export function onBend(x, y, face) {
  let b = null, u = 0; for (const c of bendsAt(Math.round(x), Math.round(y))) { const p = (x - c.x) * c.A[0] + (y - c.y) * c.A[1], q = (x - c.x) * c.B[0] + (y - c.y) * c.B[1], v = p > q ? -p : q; if (Math.abs(v) < c.t) { b = c; u = v; break; } }
  if (!b) return null;
  const r = bendPoint(b, u); if (face !== undefined && Math.cos(r.a - face) < 0) r.a = Math.atan2(-Math.sin(r.a), -Math.cos(r.a)); return r;
}
// Leží skutečné místo (x, y) na vozovce oblouku, která přesahuje na trávu?
export function onBendRoad(x, y) {
  return bendsOver(Math.round(x), Math.round(y)).some(b => Math.abs(Math.hypot(x - b.x - b.t * (b.A[0] + b.B[0]), y - b.y - b.t * (b.A[1] + b.B[1])) - b.t) <= HALF);
}
// Otisk pro mezipaměť podkladu a stromů: mění se, když se oblouk na poli změní.
export function bendSig(x, y) { let l = bendsAt(x, y); if (!l.length) l = bendsOver(x, y); return l.reduce((s, b) => s * 31 + Math.round(b.t * 4) + 11 * (x - b.x + 4) + 101 * (y - b.y + 4) + 907 * (b.A[0] + 2 * b.A[1] + 3 * b.B[0] + 5 * b.B[1] + 9), 0); }
