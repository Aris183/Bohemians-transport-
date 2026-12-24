// Kde u koleje stojí návěstidlo: společné pro 2D mapu i 3D svět, směry bere ze simulace (signalLinks), takže kresba a pravidla se nemohou rozejít.
import { signalLinks } from './traffic.js';
import { curvePoint } from './curves.js';
import { rampLevel } from './world.js';

// Návěstidlo pro vlaky jedoucí směrem mv (1 / −1) přes semafor s: { x, y = bod na ose koleje v polích, odkud vlak na pole vjíždí; lv = výška koleje na šikmém náspu (hladiny), jinde null; tx, ty = jednotkový směr jízdy v tom bodě }. Návěstidlo svítí proti směru t.
export function signalPose(s, mv) {
  const l = signalLinks(s), [dx, dy] = mv > 0 ? l.minus : l.plus, o = mv > 0 ? l.plus : l.minus, L = Math.hypot(dx, dy), bend = dx * o[0] + dy * o[1] === 0 && !(dx && dy) && !(o[0] && o[1]), u = bend ? 0.48 : 0.3;   // v pravoúhlé zatáčce až na kraji pole, kde má kolej jasný směr
  const px = s.x + dx / L * u, py = s.y + dy / L * u, c = bend ? null : curvePoint(px, py); let x = px, y = py, tx = -dx / L, ty = -dy / L;
  if (c) { const k = Math.cos(c.a) * tx + Math.sin(c.a) * ty < 0 ? -1 : 1; x = c.x; y = c.y; tx = Math.cos(c.a) * k; ty = Math.sin(c.a) * k; }   // na velkém oblouku podle skutečné koleje
  return { x: x + 0.5, y: y + 0.5, tx, ty, lv: rampLevel(px + 0.5, py + 0.5) };
}
