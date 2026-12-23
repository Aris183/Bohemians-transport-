// Háček view3d.portal pro Test 3D: čelo tunelu z 3D modelu (lab/models/portal.js). Trávu náspu kreslí 2D hra (src/portalart.js), aby splynula s terénem.
import { part } from './plant3d.js';
import { portalModel } from './models/portal.js';
import { at } from '../src/portalart.js';

const M = 1 / 1.633, Q = Math.PI / 2;   // px → m
export function drawPortal3d(ctx, m, now) {
  const turn = m.ax ? m.k > 0 ? 0 : 2 * Q : m.k > 0 ? -Q : Q, flip = m.ax !== m.k > 0;   // u dvou směrů se otočením prohodí strany
  const h = m.h.map(v => +(v * M).toFixed(2)), o = { rail: m.rail, h: flip ? [h[1], h[0], h[3], h[2]] : h, joinL: flip ? m.jr : m.jl, joinR: flip ? m.jl : m.jr }, p = at(m, 0, 0.5, 0);
  return part(ctx, 'Tpo' + [+m.rail, turn.toFixed(1), o.h, +o.joinL, +o.joinR], () => portalModel(o, turn), p[0], p[1], 2, now);
}
