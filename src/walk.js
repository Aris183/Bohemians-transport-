// Chůze: hráč vystoupí ze svého auta, projde se a nasedne do jiného vlastního auta nebo autobusu. Simulace, nezná obrazovku (ovládání a kreslení: lab/world3d/walkui.js, walk3d.js).
// state.walk = { x, y: poloha v polích jako u auta, hd: kam se dívá (rad), v: rychlost (pole za krok), want: kam chce jít (rad), go: jak rychle 0–1, s: ušlá dráha (kvůli nohám), n: kolikátý krok, sp: rychlost hry před vystoupením, hail: vozidlo, kterému hráč mává, hit: co stojí v cestě }. Neukládá se.
// Vystoupené auto: stojí-li celé mimo silnici a koleje, zůstane tam zaparkované (k.back.park, drive.js), a provozu tedy nepřekáží. Ze silnice ho hned převezme řidič firmy a jede dál po trase.
import { state } from './state.js';
import { inMap } from './world.js';
import { isTrain, vehName, lenOf, laneOf } from './trucks.js';
import { trainPoints } from './traffic.js';
import { barrier, handOver, takeOver, canDrive, canFree, setPedals, offRoad, headingOf, park, canPark } from './drive.js';
import { sendHome, funStep } from './garage.js';
import { playSound } from './wreck.js';

export const WALK = 0.019, HAIL = 2.6, REACH = 0.34;   // běh (asi 16 km/h, jinak by se chodilo věčnost; poloviční vychýlení páky = chůze), odkud jde na auto mávnout a z jaké dálky od karoserie nasednout (pole)
const STEP = 0.0012, TURN = 0.26, BODY = 0.05, PUSH = 0.16, FACE = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const roadCar = v => !v.air && !v.heli && !v.ship && !isTrain(v);
// Kde auto opravdu stojí a kam míří (na trase jede vpravo od středu silnice).
export function placeOf(v) { if (offRoad(v)) { const h = headingOf(v); return { x: v.x, y: v.y, c: Math.cos(h), s: Math.sin(h) }; } const [c, s] = FACE[v.face || 0], l = laneOf(v); return { x: v.x - s * l, y: v.y + c * l, c, s }; }
// Vzdálenost bodu od karoserie auta.
function distTo(v, x, y) { const p = placeOf(v), dx = x - p.x, dy = y - p.y, u = Math.abs(dx * p.c + dy * p.s) - lenOf(v) / 2, w = Math.abs(-dx * p.s + dy * p.c) - 0.1; return Math.hypot(Math.max(0, u), Math.max(0, w)); }

// Proč se nedá přejít z pole na sousední (null = dá). Lesem a prudkým svahem se pěšky projde, autem ne.
const wall = (ax, ay, bx, by) => { const r = barrier(ax, ay, bx, by); return r === 'stromy' || r === 'prudký svah' || r === 'nástupiště' ? null : r; };
function way(x0, y0, x1, y1) {
  const a = Math.round(x0), b = Math.round(y0), c = Math.round(x1), d = Math.round(y1); if (a === c && b === d) return null; if (a === c || b === d) return wall(a, b, c, d);
  const r = wall(a, b, c, b) || wall(c, b, c, d); return r && (wall(a, b, a, d) || wall(a, d, c, d)) && r;
}
// Tělo má trochu místa kolem sebe, aby nelezlo do zdí.
const free = (W, x, y) => { const dx = Math.sign(x - W.x) * BODY, dy = Math.sign(y - W.y) * BODY; return way(W.x, W.y, x, y) || way(W.x, W.y, x + dx, y + dy); };

export const canGetOut = k => !!k && roadCar(k) && k.out && !k.sink && !(k.v > 0) && !!k.drive && !state.walk;
// Vystoupí na levé straně, když tam je zeď nebo voda, jinde. Vrací zprávu, co je s autem.
export function getOut(k) {
  if (!canGetOut(k)) return '';
  const p = placeOf(k), side = 0.24, h = lenOf(k) / 2, D = k.drive, sp = D.sp >= 0 ? D.sp : state.speedIndex, o = { x: p.x, y: p.y };
  const spot = [[h * 0.6, -side], [h * 0.6, side], [-h * 0.6, -side], [-h * 0.6, side], [-h - 0.2, 0], [h + 0.2, 0]].map(([u, w]) => ({ x: p.x + p.c * u - p.s * w, y: p.y + p.s * u + p.c * w })).find(q => inMap(Math.round(q.x), Math.round(q.y)) && !way(o.x, o.y, q.x, q.y)) || o;
  const stays = (k.fun || canPark(k)) && !k.dead, dead = k.dead, W = { ...spot, hd: Math.atan2(p.s, p.c), v: 0, want: 0, go: 0, s: 0, n: 0, sp, hail: null, hit: null }; if (stays) park(k); else handOver(k);
  state.walk = W; state.speedIndex = 0; state.hudDirty = true; playSound('door');
  if (k.fun) return dead ? '🚗 <b>' + vehName(k) + '</b> odvezli do garáže, tam ji opraví.' : '🅿️ <b>' + vehName(k) + '</b> tu na tebe počká.' + (k.back.left == null ? '' : ' Stojí v provozu, za chvíli ji řidič odveze do garáže.');
  return dead ? '<b>' + vehName(k) + '</b> je nepojízdné a počká na odtah.' : stays ? '🅿️ <b>' + vehName(k) + '</b> tu zůstane stát, dokud nenastoupíš nebo nezavoláš řidiče v jeho panelu.' : '👤 <b>' + vehName(k) + '</b> převzal řidič a jede dál. Aby auto počkalo, zaparkuj ho celé mimo silnici.';
}
// Kam chce hráč jít: směr na mapě (rad) a jak rychle (0–1).
export function steerWalk(want, go) { const W = state.walk; if (W) { W.want = want; W.go = clamp(go, 0, 1); } }
export function endWalk() { const W = state.walk; if (!W) return; drop(W); if (W.sp >= 0) state.speedIndex = W.sp; state.walk = null; state.hudDirty = true; }
// Přestane zastavovat auto, na které hráč mával: řidič jede dál.
function drop(W) { const k = W.hail; W.hail = null; if (k && k.drive && state.trucks.includes(k)) handOver(k); }

// Auto, které je teď po ruce: { k, d, ok: stojí u hráče a jde do něj nastoupit }. Jedoucí auto musí nejdřív zastavit (hail).
export function nearCar() {
  const W = state.walk; if (!W) return null; if (W.hail) return { k: W.hail, d: distTo(W.hail, W.x, W.y), ok: !(W.hail.v > 0) && distTo(W.hail, W.x, W.y) <= REACH };
  let b = null; for (const k of state.trucks) { if (!roadCar(k) || !canFree(k) || Math.abs(k.x - W.x) > 4 || Math.abs(k.y - W.y) > 4) continue; const d = distTo(k, W.x, W.y), ok = !(k.v > 0) && d <= REACH; if (!ok && (d > HAIL || !canDrive(k) && k.v > 0)) continue; if (!b || (ok ? 0 : 9) + d < (b.ok ? 0 : 9) + b.d) b = { k, d, ok }; }
  return b;
}
// Mávne na vlastní auto: zabrzdí a počká. Je to stejné převzetí, jako když ho hráč řídí po trase s nohou na brzdě, provoz za ním se tedy chová jako vždy.
export function hail(k) { const W = state.walk; if (!W || !k || !takeOver(k)) return false; setPedals(k, 0, 1); W.hail = k; return true; }
// Nastoupí: chůze skončí a auto je připravené k řízení. Vrací vozidlo, nebo null.
export function board() { const q = nearCar(); if (!q || !q.ok) return null; const W = state.walk; if (W.hail !== q.k) drop(W); W.hail = null; if (q.k.drive) { q.k.drive.sp = W.sp; setPedals(q.k, 0, 0); } else state.speedIndex = W.sp; state.walk = null; state.hudDirty = true; playSound('door'); return q.k; }

export function walkStep() {
  funStep();
  const W = state.walk; if (!W) return; W.n++; W.hit = null;
  const h = W.hail; if (h && (!state.trucks.includes(h) || !h.out || !h.drive || distTo(h, W.x, W.y) > HAIL * 2)) drop(W);
  if (W.go > 0.05) W.hd = wrap(W.hd + clamp(wrap(W.want - W.hd), -TURN, TURN));
  const t = W.go > 0.05 ? WALK * W.go * Math.max(0, Math.cos(wrap(W.want - W.hd))) * (state.stock[Math.round(W.y)][Math.round(W.x)] > 0 ? 0.6 : 1) : 0; W.v += clamp(t - W.v, -STEP * 2, STEP);
  const x0 = W.x, y0 = W.y; if (W.v > 0) {   // u zdi a u vody se klouže podél ní
    const dx = Math.cos(W.hd) * W.v, dy = Math.sin(W.hd) * W.v, why = free(W, W.x + dx, W.y + dy);
    if (!why) { W.x += dx; W.y += dy; } else { W.hit = why; if (Math.abs(dx) > 1e-9 && !free(W, W.x + dx, W.y)) W.x += dx; else if (Math.abs(dy) > 1e-9 && !free(W, W.x, W.y + dy)) W.y += dy; }
  }
  // Vozidla hráče odstrčí stranou: nikdy se mu nic nestane a nikdy nestojí uvnitř auta.
  const push = (x, y) => { if (!way(W.x, W.y, x, y)) { W.x = x; W.y = y; } };
  for (const v of state.trucks) {
    if (!v.out || v.air || v.heli || v.ship || v.sink) continue;
    if (isTrain(v)) { if (Math.abs(v.x - W.x) > 16 || Math.abs(v.y - W.y) > 16) continue; const l = trainPoints(v); l.forEach((a, i) => { const b = l[i + 1] || a, ux = b.x - a.x, uy = b.y - a.y, q = clamp(((W.x - a.x) * ux + (W.y - a.y) * uy) / (ux * ux + uy * uy || 1), 0, 1), dx = W.x - a.x - ux * q, dy = W.y - a.y - uy * q, d = Math.hypot(dx, dy); if (d < PUSH && d > 1e-6) push(W.x + dx / d * (PUSH - d), W.y + dy / d * (PUSH - d)); }); continue; }
    if (Math.abs(v.x - W.x) > 1.5 || Math.abs(v.y - W.y) > 1.5) continue;
    const p = placeOf(v), dx = W.x - p.x, dy = W.y - p.y, u = dx * p.c + dy * p.s, w = -dx * p.s + dy * p.c, U = lenOf(v) / 2 + 0.04, V = 0.14, a = U - Math.abs(u), b = V - Math.abs(w); if (a <= 0 || b <= 0) continue;
    if (a < b) { const q = u < 0 ? -a : a; push(W.x + p.c * q, W.y + p.s * q); } else { const q = w < 0 ? -b : b; push(W.x - p.s * q, W.y + p.c * q); }
  }
  const d = Math.hypot(W.x - x0, W.y - y0), s = W.s; W.s += Math.min(d, W.v); if (Math.floor(W.s / 0.075) !== Math.floor(s / 0.075)) playSound('step');
}
