// Rozjezd a brzdění aut, autobusů a vlaků. Simulace, nezná obrazovku. (Letadla mají vlastní v airtraffic.js.)
// Tady se jen počítá rychlost pro další krok. Kde vozidlo opravdu MUSÍ stát (semafor, závory, kolona), dál rozhoduje stepTruck v trucks.js;
// vozidlo na to jen včas přibrzdí. Nikdy nejede pomaleji než „popojíždění“ (MOTION.creep), takže na místo zastavení vždy dojede.
import { MOTION, EV } from './config.js';
import { isTrain, locoOf, modelOf, wagList, capOf, wagonOf } from './trucks.js';
import { PACE } from './eras.js';
import { redAhead } from './traffic.js';
import { gateClosed } from './crossing.js';

// Za kolik sekund (při ×1) se vozidlo rozjede na plnou rychlost a za kolik z ní zastaví: { up, down }.
export function motionOf(k) {
  if (isTrain(k)) {   // těžký vlak se slabou lokomotivou se rozjíždí nejdéle
    const l = locoOf(k), w = Math.min(1, wagList(k).reduce((a, q) => a + MOTION.empty + (1 - MOTION.empty) * (q.load || 0) / wagonOf(q.cargo).cap, 0) / l.power), m = MOTION.train, f = l.speed / PACE / 0.12;   // f = kolikrát je stroj rychlejší než běžná parní lokomotiva: na vyšší rychlost se rozjíždí i brzdí déle
    return { up: (m.up + m.load * w) * (MOTION.drive[l.kind] || 1) * f ** 0.8, down: (m.down + m.brake * w) * f ** 0.5 };
  }
  const m = k.ship ? MOTION.ship : k.type === 'bus' ? MOTION.bus : MOTION.truck, w = Math.min(1, (k.load || 0) / capOf(k));
  return { up: (m.up + m.load * w) * (k.bat !== undefined ? EV.start : 1), down: m.down + m.brake * w };   // elektromotor (k.bat, ebus.js) táhne naplno hned od stání
}
// Rychlost pro další krok: sp = nejvyšší povolená právě teď, d = vzdálenost do prvního pole trasy, ahead = vozidlo před autem { gap, v }, force = kolik síly motor má (elektrická při slabém proudu méně).
export function driveSpeed(k, sp, d, ahead, force = 1) {
  const top = (isTrain(k) ? locoOf(k) : modelOf(k)).speed, m = motionOf(k), b = top / (m.down * 20), v = Math.min(k.v || 0, top), reach = v * v / 2 / b + 1.5;
  const stop = q => Math.sqrt(2 * b * Math.max(0, q));   // nejvyšší rychlost, ze které se na vzdálenosti q ještě zastaví
  let lim = sp, s = d;
  for (let i = 0; i < k.path.length && s < reach; i++) {
    const p = k.path[i], n = k.path[i + 1];
    if (!isTrain(k) && gateClosed(p.x, p.y) && s > 0.5) { lim = Math.min(lim, stop(s - 0.8)); break; }   // zavřené závory
    if (!n) { lim = Math.min(lim, stop(s)); break; }   // konec trasy: zastávka, nádraží nebo depo
    s += Math.hypot(n.x - p.x, n.y - p.y);
  }
  if (isTrain(k)) lim = Math.min(lim, stop(redAhead(k, d, reach)));
  else if (ahead) lim = Math.min(lim, Math.sqrt(ahead.v * ahead.v + 2 * b * Math.max(0, ahead.gap - 0.05)));
  lim = Math.max(lim, Math.min(sp, top * MOTION.creep));
  const u = v / top, a = top / (m.up * 20) * 1.1 * (1.5 - u) * Math.max(0.3, force);   // zpočátku zrychluje rychleji, ke konci pomaleji
  return v < lim ? Math.min(lim, v + a) : Math.max(lim, v - 2 * b);
}
