// Rozjezd a brzdění aut, autobusů a vlaků. Simulace, nezná obrazovku. (Letadla mají vlastní v airtraffic.js.)
// Tady se jen počítá rychlost pro další krok. Kde vozidlo opravdu MUSÍ stát (semafor, závory, kolona), dál rozhoduje stepTruck v trucks.js;
// vozidlo na to jen včas přibrzdí. Nikdy nejede pomaleji než „popojíždění“ (MOTION.creep), takže na místo zastavení vždy dojede.
import { MOTION, EV } from './config.js';
import { isTrain, locoOf, modelOf, wagList, haul, wagonOf } from './trucks.js';
import { PACE } from './eras.js';
import { redAhead } from './traffic.js';
import { gateClosed, mustPeek } from './crossing.js';
import { handSpeed } from './drive.js';
import { liftAhead } from './lift.js';

// Za kolik sekund (při ×1) se vozidlo rozjede na plnou rychlost a za kolik z ní zastaví: { up, down }.
export function motionOf(k) {
  if (isTrain(k)) {   // těžký vlak se slabou lokomotivou se rozjíždí nejdéle
    const l = locoOf(k), w = Math.min(1, wagList(k).reduce((a, q) => a + MOTION.empty + (1 - MOTION.empty) * (q.load || 0) / wagonOf(q.cargo).cap, 0) / l.power), m = MOTION.train, f = l.speed / PACE / 0.12;   // f = kolikrát je stroj rychlejší než běžná parní lokomotiva: na vyšší rychlost se rozjíždí i brzdí déle
    return { up: (m.up + m.load * w) * (MOTION.drive[l.kind === 'maglev' ? 'electric' : l.kind] || 1) * f ** 0.8, down: (m.down + m.brake * w) * f ** 0.5 };
  }
  if (k.fun) return { up: modelOf(k).up, down: 3 };   // osobní auto z garáže
  const m = k.ship ? MOTION.ship : k.type === 'bus' ? MOTION.bus : MOTION.truck, c = haul(k), w = Math.min(1, c.load / c.cap);
  return { up: (m.up + m.load * w) * (k.bat !== undefined ? EV.start : 1), down: m.down + m.brake * w };   // elektromotor (k.bat, ebus.js) táhne naplno hned od stání
}
// Základní síly při rychlosti v: top = nejvyšší rychlost, a = zrychlení, b = brzdění (za krok), force = kolik síly motor má.
export function forces(k, v, force = 1) {
  const top = (isTrain(k) ? locoOf(k) : modelOf(k)).speed, m = motionOf(k);
  return { top, b: top / (m.down * 20), a: top / (m.up * 20) * 1.1 * (1.5 - Math.min(1, v / top)) * Math.max(0.3, force) };   // zpočátku zrychluje rychleji, ke konci pomaleji
}
// Vozidlo, ve kterém hráč jede (3D kabina): povolená rychlost sp z posledního kroku pro přístroje. Na jízdu nemá vliv.
export const watch = { k: null, sp: 0 };
// Rychlost pro další krok: sp = nejvyšší povolená právě teď, d = vzdálenost do prvního pole trasy, ahead = vozidlo před autem { gap, v }, force = kolik síly motor má (elektrická při slabém proudu méně).
export function driveSpeed(k, sp, d, ahead, force = 1) {
  const { top, a, b } = forces(k, k.v || 0, force), v = Math.min(k.v || 0, top), reach = v * v / 2 / b + 1.5;
  const E = k.drive ? 2 : 1, stop = q => Math.sqrt(2 * E * b * Math.max(0, q));   // nejvyšší rychlost, ze které se na vzdálenosti q ještě zastaví (E: hráči pomůže až záchranná brzda, dvakrát silnější)
  let lim = sp, s = d; if (k === watch.k) watch.sp = sp;
  for (let i = 0; i < k.path.length && s < reach; i++) {
    const p = k.path[i], n = k.path[i + 1];
    if (!isTrain(k) && (gateClosed(p.x, p.y) || mustPeek(k, p.x, p.y)) && s > 0.5) { lim = Math.min(lim, stop(s - 0.8)); break; }   // zavřené závory
    if (!n) { lim = Math.min(lim, stop(s)); break; }   // konec trasy: zastávka, nádraží nebo depo
    if (!isTrain(k) && !k.drive && !k.ship) { const o = i ? k.path[i - 1] : k, ax = p.x - o.x, ay = p.y - o.y, bx = n.x - p.x, by = n.y - p.y; if (ax * bx + ay * by < 0 && Math.abs(ax * by - ay * bx) < 1e-3) { lim = Math.min(lim, stop(s)); break; } }   // otočení do protisměru (turnaround.js): dojede k němu pomalu
    s += Math.hypot(n.x - p.x, n.y - p.y);
  }
  const red = isTrain(k) ? redAhead(k, d, k.drive ? Math.max(8, reach) : reach) : Infinity;   // hráč se o červené dozví dřív
  if (!k.ship) lim = Math.min(lim, stop(liftAhead(k, reach)));   // zavřený zvedací most
  if (isTrain(k)) lim = Math.min(lim, stop(red / E));
  else if (ahead) lim = Math.min(lim, Math.sqrt(ahead.v * ahead.v + 2 * E * b * Math.max(0, ahead.gap - 0.05)));
  if (k.drive) return handSpeed(k, { v, lim, a, b, sp, red, creep: Math.min(sp, top * MOTION.creep) });   // řídí hráč z kabiny (drive.js)
  lim = Math.max(lim, Math.min(sp, top * MOTION.creep));
  return v < lim ? Math.min(lim, v + a) : Math.max(lim, v - 2 * b);
}
