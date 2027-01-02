// Železniční přejezdy: závory. Simulace, nezná obrazovku. Přejezd = pole, kde je silnice i rovná kolej (vzniká tahem kolmo přes druhou čáru).
// Závory se zavřou dřív, než vlak dojede (podle jeho rychlosti), a otevřou se, když celý vlak odjede. Auta před zavřenou závorou zastaví.
// Nic se neukládá: stav závor se kdykoli spočítá znovu z polohy vlaků.
import { state } from './state.js';
import { inMap, railJoined, roadJoined } from './world.js';
import { trainPoints } from './traffic.js';
import { isTrain, locoOf } from './trucks.js';

const CLEAR_STEPS = 60;    // kolik kroků potřebuje nejpomalejší auto na přejetí jednoho pole (s rezervou); o tolik dřív závory padají
const MOVE_STEPS = 14;     // za kolik kroků závora sjede dolů nebo vyjede nahoru
const GATE_MAX = 4800;     // po ~4 minutách čekání (vlak uvázl na přejezdu) auto přejede, aby se silnice nezablokovala navždy
const PEEK_STEPS = 16;     // jak dlouho se auto před přejezdem se zničenými závorami rozhlíží
let gates = new Map();     // 'x,y' → { closed, p } (p: 0 = otevřeno, 1 = dole), jen přejezdy, kolem kterých jel vlak

export const isCrossing = (x, y) => inMap(x, y) && !!state.road[y][x] && !!state.rail[y][x] && !state.bld[y][x] && !state.bridge[y][x] && !state.tunnel[y][x];
// Směr koleje na přejezdu: 'x' nebo 'y' (silnice vede kolmo). U šikmé koleje (rail 2) kolmo na silnici, aby závory stály přes silnici.
export function crossingRailAxis(x, y) {
  if (state.rail[y][x] === 2) { const j = (dx, dy) => roadJoined(x, y, dx, dy) ? 1 : 0; return j(-1, 0) + j(1, 0) >= j(0, -1) + j(0, 1) ? 'y' : 'x'; }
  const r = (a, b) => railJoined(x, y, a - x, b - y);
  const s = (a, b) => roadJoined(x, y, a - x, b - y);
  const nx = r(x - 1, y) + r(x + 1, y) - s(x - 1, y) - s(x + 1, y), ny = r(x, y - 1) + r(x, y + 1) - s(x, y - 1) - s(x, y + 1);
  return nx >= ny ? 'x' : 'y';
}
// Na které straně stojí sloupky závor: u šikmé koleje v jednom směru by obvyklé místo leželo v kolejích, proto se zrcadlí.
export const gateSide = (x, y) => state.rail[y][x] === 2 && state.dg[y][x] === 10 ? -1 : 1;
// Přejezd přes víc souběžných kolejí je jeden celek: všechna pole vedle sebe po směru silnice.
export function crossingGroup(x, y) {
  const ax = crossingRailAxis(x, y), dx = ax === 'x' ? 0 : 1, dy = 1 - dx, out = [{ x, y }];
  for (const s of [-1, 1]) for (let i = 1; isCrossing(x + dx * s * i, y + dy * s * i) && crossingRailAxis(x + dx * s * i, y + dy * s * i) === ax; i++) out.push({ x: x + dx * s * i, y: y + dy * s * i });
  return out;
}
// Zničené závory (state.badGates = pole přejezdů, ukládá se): závora už nespadne, auta ale vlak pustí pořád, jen každé zastaví a rozhlédne se.
export const gateBroken = (x, y) => state.badGates.length > 0 && isCrossing(x, y) && crossingGroup(x, y).some(t => state.badGates.some(q => q.x === t.x && q.y === t.y));
export const mustPeek = (k, x, y) => gateBroken(x, y) && !isCrossing(Math.round(k.x), Math.round(k.y)) && (k.peek || 0) < PEEK_STEPS;
// Po každém kroku vozidel: které přejezdy jsou teď zavřené, a pohyb závor.
export function crossingStep() {
  if (state.badGates.length) state.badGates = state.badGates.filter(q => isCrossing(q.x, q.y));   // zbouraný přejezd
  const need = new Set();
  const close = (x, y) => { if (!need.has(x + ',' + y) && isCrossing(x, y)) crossingGroup(x, y).forEach(t => need.add(t.x + ',' + t.y)); };
  for (const k of state.trucks) {
    if (!k.out || !isTrain(k)) continue;
    const pts = trainPoints(k);
    for (let i = 0; i < pts.length; i++) {   // vlak na přejezdu stojí nebo po něm jede (i mezi středy vozů)
      const p = pts[i], q = pts[i + 1] || p;
      close(Math.round(p.x), Math.round(p.y)); close(Math.round((p.x + q.x) / 2), Math.round((p.y + q.y) / 2));
    }
    if (!k.v || !k.path) continue;   // stojící vlak (nádraží, semafor) závory před sebou nezavírá
    const sp = locoOf(k).speed;
    for (let i = 0; i < k.path.length && i < 40; i++) {
      const t = k.path[i]; if (!isCrossing(t.x, t.y)) continue;
      if (i <= Math.ceil(sp * CLEAR_STEPS * (gateBroken(t.x, t.y) ? 2 : 1) * (crossingGroup(t.x, t.y).length + 1)) + 1) close(t.x, t.y);
    }
  }
  need.forEach(key => { if (!gates.has(key)) gates.set(key, { closed: false, p: 0 }); });
  gates.forEach((g, key) => {
    g.closed = need.has(key); g.p = Math.max(0, Math.min(1, g.p + (g.closed ? 1 : -1) / MOVE_STEPS));
    if (!g.closed && g.p === 0) gates.delete(key);
  });
}
// Jak moc je závora dole (0 až 1), pro kreslení.
export const gateDown = (x, y) => { const g = gates.get(x + ',' + y); return g ? g.p : 0; };
export const gateClosed = (x, y) => { const g = gates.get(x + ',' + y); return !!g && g.closed; };
// Musí auto k (délka len polí) zastavit před přejezdem? Zastaví čelem těsně před závorou; kdo už je na přejezdu, dojede.
export function gateHolds(k, len) {
  const g = k.path && k.path[0];
  if (g && state.badGates.length) {   // zničené závory: zastavit, rozhlédnout se, a teprve pak přejet
    if (isCrossing(Math.round(k.x), Math.round(k.y))) k.peek = 0;
    else if (mustPeek(k, g.x, g.y)) { const d = Math.hypot(g.x - k.x, g.y - k.y); if (d <= 0.42 + len / 2 && d >= 0.5) { k.peek = (k.peek || 0) + 1; return true; } }
  }
  if (!g || !gateClosed(g.x, g.y) || !isCrossing(g.x, g.y) || isCrossing(Math.round(k.x), Math.round(k.y))) { k.gate = 0; return false; }
  const d = Math.hypot(g.x - k.x, g.y - k.y);
  if (d > 0.42 + len / 2 || d < 0.5) return false;
  k.gate = (k.gate || 0) + 1;
  return k.gate < GATE_MAX;
}
export const resetGates = () => { gates = new Map(); };
