// Otočení vlaku na konečné, v depu, na slepé koleji i při návratu z půlky cesty: souprava zůstane stát, kde stojí, a lokomotiva je najednou na jejím druhém konci.
// Vagóny se neprojíždějí skrz sebe a obsazené úseky se nemění, protože vlak leží na stejných kolejích. Simulace, nezná obrazovku. Volá trucks.js (setOut).
import { state } from './state.js';
import { wagonLen, vehGap, locoLen } from './config.js';
import { inMap, isRailPassable, railJoined, dgLinks } from './world.js';
import { effWagons, locoOf, isTrain } from './trucks.js';
import { trainPoints } from './traffic.js';

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], centre = k => Math.abs(k.x - Math.round(k.x)) < 1e-6 && Math.abs(k.y - Math.round(k.y)) < 1e-6;
const unit = (dx, dy) => { const d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; };
// Stopa za lokomotivou: body { x, y, s } od ní dozadu, s = vzdálenost po koleji.
function trailOf(k) {
  const h = k.hist || [], out = [{ x: k.x, y: k.y, s: 0 }];
  for (let i = h.length - 1; i >= 0; i--) { const a = out[out.length - 1], d = Math.hypot(h[i].x - a.x, h[i].y - a.y); if (d > 1e-6) out.push({ x: h[i].x, y: h[i].y, s: a.s + d }); }
  return out;
}
// Kde stopa prochází bodem q (nejdřív od vzdálenosti from)? −1 = neprochází.
function passes(t, q, from) {
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1], b = t[i]; if (b.s < from - 1e-6) continue; const L = b.s - a.s, u = Math.max(0, Math.min(1, ((q.x - a.x) * (b.x - a.x) + (q.y - a.y) * (b.y - a.y)) / (L * L)));
    if (Math.hypot(a.x + (b.x - a.x) * u - q.x, a.y + (b.y - a.y) * u - q.y) < 0.08) return a.s + u * L;
  }
  return -1;
}
// Kolej před čelem stojícího vlaku (směr f) v délce len: tam bude po otočení konec soupravy. Bez koleje jen tak daleko, kam sahala lokomotiva (nose), na pole s jiným vlakem vůbec.
function front(k, f, len, nose) {
  const out = []; let left = len, a = { x: k.x, y: k.y }, d = [Math.abs(f[0]) > 0.3 ? Math.sign(f[0]) : 0, Math.abs(f[1]) > 0.3 ? Math.sign(f[1]) : 0]; const other = [];
  if (len > nose + 0.1) for (const t of state.trucks) if (t !== k && t.out && isTrain(t)) other.push(...trainPoints(t));
  let c = { x: d[0] > 0 ? Math.ceil(a.x - 1e-6) : d[0] < 0 ? Math.floor(a.x + 1e-6) : Math.round(a.x), y: d[1] > 0 ? Math.ceil(a.y - 1e-6) : d[1] < 0 ? Math.floor(a.y + 1e-6) : Math.round(a.y) };
  for (let i = 0; left > 1e-6 && i < 60; i++) {
    const L = Math.hypot(c.x - a.x, c.y - a.y); if (L > 1e-6) { if (L >= left) { out.push({ x: a.x + (c.x - a.x) * left / L, y: a.y + (c.y - a.y) * left / L }); break; } out.push(c); left -= L; a = c; }
    const on = [...SIDES.filter(q => railJoined(c.x, c.y, ...q)), ...dgLinks(c.x, c.y)].filter(q => q[0] * d[0] + q[1] * d[1] > 0), n = on.find(q => q[0] === d[0] && q[1] === d[1]) || on[0], g = n && { x: c.x + n[0], y: c.y + n[1] };
    if (!g || !inMap(g.x, g.y) || !isRailPassable(g.x, g.y) || other.some(q => Math.hypot(q.x - g.x, q.y - g.y) < 1.2)) { const m = Math.min(left, Math.max(0, nose - (len - left))), u = unit(...d); if (m > 1e-6) out.push({ x: a.x + u[0] * m, y: a.y + u[1] * m }); break; }
    d = n; c = g;
  }
  return out;
}
export const setTrail = (k, h) => { if (k.hist) k.hist = h; else Object.defineProperty(k, 'hist', { value: h, writable: true, enumerable: false }); };   // nové pole = vlak se otočil (3D svět a kabina podle toho poznají skok)
// p = nová trasa z pole, na kterém vlak stojí. Míří-li zpátky přes vlastní vagóny, vlak se otočí a vrátí se trasa od nového místa lokomotivy; jinak se vrátí p.
export function turnTrain(k, p) {
  if (k.rev || !p.length) return p;
  if (!centre(k)) { const c = { x: Math.round(k.x), y: Math.round(k.y) }; if ((c.x - k.x) * (p[0].x - c.x) + (c.y - k.y) * (p[0].y - c.y) >= -1e-9 && (c.x !== p[0].x || c.y !== p[0].y)) p = [c, ...p]; }   // stojí mezi poli: nejdřív na střed
  const t = trailOf(k), far = t.find(q => q.s > 0.2) || t[t.length - 1], g = p.find(q => Math.hypot(q.x - k.x, q.y - k.y) > 1e-3); if (!far.s || !g) return p;
  const b = unit(far.x - k.x, far.y - k.y), go = unit(g.x - k.x, g.y - k.y); if (b[0] * go[0] + b[1] * go[1] < 0.2) return p;   // jede dál stejným směrem nebo zatáčí
  const n = effWagons(k).length, lo = locoLen(locoOf(k)), D = Math.min(n * (wagonLen + vehGap), t[t.length - 1].s), at = []; let from = 0;   // D = kde za původním místem bude nové čelo: souprava zabere přesně totéž místo
  for (const q of p) { const s = passes(t, q, from); if (s < 0) break; at.push(s); from = s + 1e-3; if (s > D + 1) break; }
  let i = at.findIndex(s => s > D + 1e-6), s = D;
  if (i < 0) { i = Math.min(at.length, p.length - 1); s = i ? Math.min(D, at[i - 1]) : 0; if (at.length === p.length && i < at.length && D < at[i]) s = D; }   // trasa odbočuje (nebo končí) pod soupravou: lokomotiva stojí až u výhybky a zbytek vlaku se posune dopředu
  const cut = []; let pos = t[0]; for (let j = 1; j < t.length && t[j - 1].s < s - 1e-6; j++) { const a = t[j - 1], c = t[j], u = Math.min(1, (s - a.s) / (c.s - a.s)); pos = { x: a.x + (c.x - a.x) * u, y: a.y + (c.y - a.y) * u }; cut.push({ x: pos.x, y: pos.y }); }
  const f = front(k, [-b[0], -b[1]], n * (wagonLen + vehGap) + lo / 2 - s, lo / 2); setTrail(k, [...f.reverse(), { x: k.x, y: k.y }, ...cut]);
  k.x = pos.x; k.y = pos.y; k.v = 0; const path = p.slice(i), z = path[0], dx = z.x - k.x, dy = z.y - k.y;
  if (Math.hypot(dx, dy) > 1e-3) { k.rot = Math.min(Math.abs(dx), Math.abs(dy)) > 1e-3 ? (dx * dy > 0 ? 45 : -45) : 0; k.face = Math.abs(dx) >= Math.abs(dy) - 1e-3 ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3; }
  return path;
}
// Trasa se změnila za jízdy mezi dvěma poli: vlak nejdřív dojede na nejbližší pole před sebou (a teprve tam se rozhodne, případně otočí). Jinak null.
export function nextCentre(k) {
  if (centre(k)) return null; const q = trailOf(k).find(q => q.s > 0.02); if (!q) return null;
  const step = (v, d) => Math.abs(d) < 1e-3 ? Math.round(v) : d > 0 ? Math.ceil(v) : Math.floor(v), c = { x: step(k.x, k.x - q.x), y: step(k.y, k.y - q.y) }; return inMap(c.x, c.y) && isRailPassable(c.x, c.y) ? c : null;
}
