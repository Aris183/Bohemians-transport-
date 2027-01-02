// Vozidla v pohledu z kabiny: 3D modely ve skutečných rozměrech (metry) a jejich poloha na silnici, na kolejích nebo ve vzduchu. Jen čte stav hry.
import { state } from './state.js';
import { CARGO, WAGONS, WAGON_M, COUPLE_M, LOCO_M, TILE_M } from './config.js';
import { offRoad, headingOf } from './drive.js';
import { effWagons, locoOf, isTrain, isBus, isMail, isPlane, isHeli, haul, laneOf, modelOf } from './trucks.js';
import { isEv } from './ebus.js';
import { firmPaint } from './hq.js';
import { carPaint } from './garage.js';
import { EV_LOOK, MINI_LOOK } from './evlook.js';
import { consistTrail } from './traffic.js';
import { part, block, mark, deco, loft, ring, tube, post, wheel } from './cab3d.js';

const BUS_M = 10, TRUCK_M = 7.2, LANE = 0.15;        // stejné rozměry a pruh jako v pohledu shora (renderer.js)
const FACE_A = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
const GLASS = '#a9cbdc', GLASS_D = '#6f93a6', TIRE = '#8f9298', LAMP = '#fff1b8', RED = '#d8322a', CLEAR = { glow: true };

// ---- modely ----
// Díly se zadávají od zadního konce (0) k přednímu (L); hotový model se posune tak, aby měl počátek uprostřed.
function finish(parts, L, w, extra = {}) {
  const s = L / 2 / TILE_M;
  parts.forEach(p => { p.bb[0] -= s; p.bb[1] -= s; p.faces.forEach(f => { f.v.forEach(v => { v[0] -= s; }); f.dec.forEach(d => d.v.forEach(v => { v[0] -= s; })); }); });
  return { parts, len: L / TILE_M, shadow: [-s, s, -w / 2 / TILE_M, w / 2 / TILE_M], ...extra };
}
const both = fn => [-1, 1].forEach(fn);
const axles = (list, l, r, out, rim = TIRE, thick = 0.16, o) => list.forEach(a => both(s => out.push(wheel(a, s, l, r, thick, rim, o))));

function truckModel(cab, look, full, mail, ev) {
  const L = ev ? ev.L : TRUCK_M, W = 1.2, p = [], bed = ev ? ev.bed : L - 3.5, wood = '#7a5638', rim = '#94704e';
  p.push(block(ev ? 1 : 0.2, ev ? bed + 0.1 : L - 0.5, -0.45, 0.45, 0.55, 0.85, '#222226'));                                                       // rám
  if (mail) {   // poštovní skříň
    const b = block(0, bed + 0.1, -W, W, 0.95, 2.75, '#e0b83a', { top: '#c9a433' }); mark(b, 'side', 0.15, bed, 1.5, 1.75, '#c0392b'); mark(b, 'side', bed * 0.35, bed * 0.65, 1.95, 2.4, '#f4ead0', { fine: true });
    mark(b, 'back', -0.85, 0.85, 1.05, 2.6, '#c49b2c'); mark(b, 'back', -0.03, 0.03, 1.05, 2.6, '#7d6219'); p.push(b);
  } else {
    p.push(block(0, bed, -W, W, 0.9, 1.1, '#4a3626', { top: '#3a2a1e' }));
    const T = 0.09, h1 = 1.85, wall = (a0, a1, l0, l1) => { const b = block(a0, a1, l0, l1, 1.1, h1, wood, { top: rim }); return b; };
    both(s => { const b = wall(0, bed, s < 0 ? -W : W - T, s < 0 ? -W + T : W); [0.33, 0.66].forEach(q => mark(b, 'side', 0, bed, 1.1 + q * 0.75 - 0.02, 1.1 + q * 0.75 + 0.02, '#5a3f28', { fine: true })); [0.04, 0.35, 0.66, 0.97].forEach(q => mark(b, 'side', bed * q - 0.04, bed * q + 0.04, 1.1, h1, '#3d2c1e', { fine: true })); p.push(b); });
    const bk = wall(0, T, -W + T, W - T); mark(bk, 'back', -W + T, W - T, 1.45, 1.49, '#5a3f28', { fine: true }); p.push(bk, wall(bed - T, bed, -W + T, W - T));
    if (full > 0) {
      if (look.log) { [-0.72, 0, 0.72].forEach(l => p.push(tube(0.15, bed - 0.12, l, 1.45, 0.34, '#7a5a36', { end: '#d8b683', n: 8 }))); [-0.36, 0.36].forEach(l => p.push(tube(0.2, bed - 0.15, l, 2.04, 0.33, '#86643c', { end: '#e0c08e', n: 8 }))); }
      else { const h = 1.25 + 0.95 * full; p.push(block(0.14, bed - 0.14, -W + 0.14, W - 0.14, 1.1, h, look.color, { top: look.top, ta: [0.6, bed - 0.6], tl: [-W + 0.55, W - 0.55] })); }
    }
  }
  if (ev) {   // elektrický tahač s krátkým návěsem: špičatá příď, tmavé sklo přes celé čelo, za kabinou hladká záda
    const e0 = bed + 0.3, lo = block(e0, L, -W, W, 0.4, 1.7, cab, { ta: [e0, L - 0.45], tl: [-W + 0.04, W - 0.04] }), up = block(e0, L - 0.45, -W + 0.04, W - 0.04, 1.7, 2.95, cab, { ta: [e0, L - 1.65], tl: [-W + 0.14, W - 0.14] });
    mark(lo, 'front', -W + 0.1, W - 0.1, 1.05, 1.16, LAMP, CLEAR); mark(lo, 'side', e0 + 0.4, e0 + 0.44, 0.6, 1.7, '#2b3036', { fine: true }); deco(up, 'front', 0.05, 0.95, 0.04, 0.94, '#26313b', { glow: true });   // glow: na šikmém skle nedrží sníh
    ['left', 'right'].forEach(s => deco(up, s, 0.3, 0.72, 0.06, 0.72, '#26313b'));
    p.push(block(bed + 0.12, e0, -W + 0.1, W - 0.1, 0.42, 1.1, '#3b4650'), lo, up, block(e0, L - 1.65, -W + 0.14, W - 0.14, 2.95, 3.7, cab, { ta: [e0 + 0.05, L - 2.75], tl: [-W + 0.35, W - 0.35] }));
    const t = block(-0.06, 0, -1.1, 1.1, 0.7, 0.8, '#5a1512', { fine: true }); deco(t, 'back', 0, 1, 0.1, 0.9, RED, CLEAR); p.push(t);
    axles([1.7, L - 6.05, L - 4.75, L - 1.4], W, 0.47, p, '#4a5057', 0.32, { fine: false }); return finish(p, L, 2 * W);
  }
  const c0 = bed + 0.15, c1 = L - 1.25, cb = block(c0, c1, -W + 0.05, W - 0.05, 0.75, 1.75, cab), up = block(c0, c1, -W + 0.05, W - 0.05, 1.75, 2.6, cab, { ta: [c0 + 0.05, c1 - 0.4], tl: [-W + 0.15, W - 0.15] });
  mark(cb, 'side', c0 + 0.45, c0 + 0.49, 0.8, 1.75, '#2a1a16', { fine: true }); deco(cb, 'left', 0.1, 0.2, 0.74, 0.82, '#ddd', { fine: true }); deco(cb, 'right', 0.1, 0.2, 0.74, 0.82, '#ddd', { fine: true });
  deco(up, 'front', 0.06, 0.48, 0.12, 0.88, GLASS); deco(up, 'front', 0.52, 0.94, 0.12, 0.88, GLASS); deco(up, 'left', 0.3, 0.9, 0.12, 0.86, GLASS_D); deco(up, 'right', 0.3, 0.9, 0.12, 0.86, GLASS_D); deco(up, 'back', 0.2, 0.8, 0.25, 0.8, GLASS_D);
  p.push(cb, up, block(c0 - 0.05, c1 - 0.3, -W + 0.08, W - 0.08, 2.6, 2.75, cab, { ta: [c0 + 0.1, c1 - 0.5], tl: [-W + 0.3, W - 0.3] }));
  const hd = block(c1, L - 0.12, -0.78, 0.78, 0.75, 1.65, cab, { ta: [c1, L - 0.25], tl: [-0.6, 0.6] }); mark(hd, 'front', -0.5, 0.5, 0.85, 1.5, '#23262a'); [-0.3, -0.1, 0.1, 0.3].forEach(l => mark(hd, 'front', l - 0.03, l + 0.03, 0.88, 1.48, '#aeb4ba', { fine: true })); p.push(hd);
  both(s => {   // blatníky se světly
    const f = block(L - 1.45, L - 0.25, s < 0 ? -W : 0.8, s < 0 ? -0.8 : W, 0.95, 1.2, '#26262a', { ta: [L - 1.25, L - 0.5] }); p.push(f);
    const l = block(L - 0.45, L - 0.2, s < 0 ? -1.12 : 0.82, s < 0 ? -0.82 : 1.12, 1.2, 1.5, '#8a8d92'); deco(l, 'front', 0.1, 0.9, 0.1, 0.9, LAMP, { round: true, ...CLEAR }); p.push(l);
    const t = block(-0.06, 0, s < 0 ? -1.1 : 0.8, s < 0 ? -0.8 : 1.1, 0.7, 0.85, '#5a1512', { fine: true }); deco(t, 'back', 0.05, 0.95, 0.05, 0.95, RED, CLEAR); p.push(t);
  });
  p.push(block(L - 0.12, L, -W + 0.05, W - 0.05, 0.5, 0.72, '#c4c8cc'));
  axles([1.0, 2.15, L - 0.95], W, 0.48, p, '#a8a094', 0.32, { fine: false });
  return finish(p, L, 2 * W);
}
// Osobní auto z garáže (cars.js) zdálky.
function carModel(c) {
  const L = c.len, W = c.open ? 0.62 : 0.8, p = [], g = '#33454f', r = c.open ? 0.38 : 0.31, q = c.low ? 0.9 : 0.82; p.push(block(0.02, L - 0.02, -W + (c.open ? 0.08 : 0), W - (c.open ? 0.08 : 0), 0.3, c.open ? 1.05 : q, c.color));
  const up = c.open ? block(0.35, L - 1.35, -W + 0.06, W - 0.06, 1.62, 1.78, '#7f7a62') : block(c.low ? 0.35 : 0.45, L - 1.15, -W + 0.06, W - 0.06, q, c.low ? 1.48 : 1.4, c.color, { ta: [c.low ? 1.5 : 0.95, L - 1.75], tl: [-W + 0.22, W - 0.22] }); if (!c.open) { ['left', 'right'].forEach(s => deco(up, s, 0.12, 0.9, 0.15, 0.8, g)); deco(up, 'front', 0.06, 0.94, 0.12, 0.86, g); deco(up, 'back', 0.1, 0.9, 0.15, 0.8, g); } p.push(up);
  axles([0.95, L - (c.open ? 0.55 : 0.85)], W + 0.01, r, p, '#b8b8bc', 0.16, { fine: false }); return finish(p, L, 2 * W);
}
// Lodička z garáže (lodka.js): otevřený trup, lavičky, u člunu motor a čelní sklo. Výšky jsou nad hladinou. Vesla jsou zvláštní díly (oarModel), při veslování se hýbou.
export function dinghyModel(c, col) {
  const L = c.len, p = [], S = [[0, 0.5, 0.36, 0.5], [L * 0.3, 0.68, 0.5, 0.46], [L * 0.62, 0.64, 0.42, 0.5], [L * 0.86, 0.34, 0.18, 0.62], [L, 0.05, 0.03, 0.74]], wood = c.oars, rim = wood ? '#6d4526' : '#2a5fa8', inn = wood ? '#a9764a' : '#c9ccc8', T0 = 0.06;   // řezy: [a, půlka šířky nahoře, dole, výška boku]
  for (let i = 0; i + 1 < S.length; i++) { const q = S[i], r = S[i + 1]; for (const s of [-1, 1]) {
    const o = part([{ c: col, v: [[q[0], s * q[2], -0.3], [r[0], s * r[2], -0.3], [r[0], s * r[1], r[3]], [q[0], s * q[1], q[3]]] }, { c: inn, v: [[q[0], s * Math.max(0.01, q[2] - T0), -0.3], [r[0], s * Math.max(0.01, r[2] - T0), -0.3], [r[0], s * Math.max(0.01, r[1] - T0), r[3]], [q[0], s * Math.max(0.01, q[1] - T0), q[3]]] }, { name: 'top', c: rim, v: [[q[0], s * q[1], q[3]], [r[0], s * r[1], r[3]], [r[0], s * Math.max(0.01, r[1] - T0), r[3]], [q[0], s * Math.max(0.01, q[1] - T0), q[3]]] }]); p.push(o); }
    p.push(part([{ c: wood ? '#8d6038' : '#9aa0a2', v: [[q[0], -q[2] - 0.05, 0.12], [r[0], -r[2] - 0.05, 0.12], [r[0], r[2] + 0.05, 0.12], [q[0], q[2] + 0.05, 0.12]] }], { up: 1 })); }
  p.push(block(-0.02, 0.05, -0.5, 0.5, -0.3, 0.5, col, { top: rim, tl: [-0.5, 0.5] }));
  const seat = (a, w, z = 0.36) => p.push(block(a - 0.14, a + 0.14, -w, w, z - 0.05, z, wood ? '#c08a55' : '#f4f2ea', { bottom: true })); seat(L * 0.12, 0.5); seat(L * 0.42, 0.6); seat(L * 0.7, 0.44);
  if (!wood) { p.push(block(-0.3, 0.02, -0.17, 0.17, 0.42, 0.95, '#23262b', { ta: [-0.24, 0], tl: [-0.13, 0.13] }), block(-0.2, -0.08, -0.05, 0.05, -0.4, 0.42, '#3a3e44'), block(L * 0.62, L * 0.63, -0.52, 0.52, 0.5, 0.86, '#9fc4d6', { ta: [L * 0.58, L * 0.59], tl: [-0.44, 0.44] }), block(L * 0.55, L * 0.62, 0.1, 0.4, 0.3, 0.55, '#33383e')); }
  return finish(p, L, 1.3);
}
const oarModel = s => finish([block(0.97, 1.03, Math.min(-s * 0.55, s * 1.75), Math.max(-s * 0.55, s * 1.75), -0.03, 0.03, '#c79a66', { bottom: true }), block(0.9, 1.1, Math.min(s * 1.6, s * 2.2), Math.max(s * 1.6, s * 2.2), -0.02, 0.02, '#d8b98a', { bottom: true })], 2, 0.2);
function busModel(mail, ev, own) {   // own = barva firmy místo pruhu
  const L = ev ? ev.L : BUS_M, W = 1.25, p = [], body = mail ? '#e0b83a' : ev ? ev.body : '#e9e3c9', band = mail ? '#c0392b' : own ? own : ev ? ev.band : '#2e7d5b';
  const f0 = L < 9 ? 1.1 : 2, r0 = L < 9 ? 1.5 : 1.8;   // převisy: malý autobus má kola blíž ke krajům
  const lo = block(0, L, -W, W, 0.45, 1.6, body), up = block(0, L, -W, W, 1.6, 2.7, ev ? ev.upper : body, { ta: [0.12, L - 0.35], tl: [-W + 0.1, W - 0.1] });
  mark(lo, 'side', 0, L, 1.12, 1.45, band); mark(lo, 'front', -W, W, 1.12, 1.45, band); mark(lo, 'back', -W, W, 1.12, 1.45, band);
  [r0, L - f0].forEach(a => mark(lo, 'side', a - 0.62, a + 0.62, 0.45, 0.98, '#1a1a1c'));
  const nw = Math.round((L - 1.6) / 1.2); for (let i = 0; i < nw; i++) { const a = 0.5 + i * 1.2; ['left', 'right'].forEach(s => { if (i < nw - 1 || s === 'left') deco(up, s, a / L, (a + 1.02) / L, 0.12, 0.82, GLASS_D); }); }
  deco(up, 'right', 0.86, 0.93, 0.02, 0.86, GLASS_D); mark(lo, 'side', L - 1.42, L - 0.72, 0.5, 1.1, '#d6cfb2', { fine: true }); deco(up, 'left', 0.9, 0.97, 0.12, 0.82, GLASS_D);
  deco(up, 'front', 0.05, 0.49, 0.1, 0.78, GLASS); deco(up, 'front', 0.51, 0.95, 0.1, 0.78, GLASS); deco(up, 'front', 0.25, 0.75, 0.83, 0.97, '#26282c', { fine: true }); deco(up, 'front', 0.3, 0.7, 0.86, 0.95, '#f3d36a', { fine: true, glow: true }); deco(up, 'back', 0.15, 0.85, 0.15, 0.78, GLASS_D);
  [-0.95, 0.95].forEach(l => { mark(lo, 'front', l - 0.2, l + 0.2, 0.72, 1.08, LAMP, { round: true, ...CLEAR }); mark(lo, 'back', l - 0.14, l + 0.14, 0.75, 1.05, RED, CLEAR); });
  mark(lo, 'front', -0.55, 0.55, 0.72, 1.05, '#3a3d42'); mark(lo, 'back', -0.35, 0.35, 0.6, 0.85, '#f0ede0', { fine: true });
  p.push(lo, up, block(0.2, L - 0.5, -W + 0.15, W - 0.15, 2.7, 2.92, ev ? ev.roof : '#dcd5b8', { ta: [0.5, L - 0.9], tl: [-W + 0.5, W - 0.5] }), block(L, L + 0.1, -W + 0.05, W - 0.05, 0.42, 0.65, '#c4c8cc'));
  if (ev) ev.bat.forEach(([a, b, h]) => p.push(block(a, b, -W + 0.35, W - 0.35, 2.92, 2.92 + h, '#8d979f', { top: ev.roof })));   // baterie na střeše
  axles([r0, L - f0], W + 0.02, 0.5, p, '#b8b8bc', 0.3, { fine: false });
  return finish(p, L, 2 * W);
}
const bogies = (list, p) => { axles(list, 1.2, 0.48, p, '#a7a9b0', 0.14); };
const buffers = (p, a, dir) => both(s => { p.push(tube(dir > 0 ? a : a - 0.5, dir > 0 ? a + 0.5 : a, s * 0.88, 1.05, 0.2, '#55585e', { n: 8, fine: true })); });

function steamModel(id) {
  const L = LOCO_M.steam, p = [], paint = { 1: '#7a3326', 2: '#2f5f45', 3: '#2a4a78', 7: '#2b5a86', 8: '#2c3a34' }[id] || '#2a4a78', boil = { 3: '#1f2b45', 7: '#27507a' }[id] || '#23272e', red = '#a33428', brass = '#b89a45';
  p.push(block(0.1, 7.4, -1.05, 1.05, 0.85, 1.4, '#1f1f23'), block(7.4, L - 0.7, -0.75, 0.75, 0.75, 1.5, '#1c1c20'));
  const td = block(0, 7.2, -1.45, 1.45, 1.4, 3.35, paint); mark(td, 'side', 0.25, 6.95, 1.62, 1.68, '#d9b45a', { fine: true }); mark(td, 'side', 0.25, 6.95, 3.1, 3.16, '#d9b45a', { fine: true }); mark(td, 'back', -1.1, -0.9, 1.4, 3.35, '#1b1b1e', { fine: true }); mark(td, 'back', -0.6, -0.4, 1.4, 3.35, '#1b1b1e', { fine: true });
  mark(td, 'back', 0.5, 0.95, 1.7, 2.1, RED, { round: true, ...CLEAR }); p.push(td);                                                                                              // tendr se světlem
  p.push(block(0.5, 6.9, -1.25, 1.25, 3.35, 4.0, '#17150f', { top: '#262219', ta: [1.4, 6.2], tl: [-0.7, 0.7] }));                                                 // uhlí
  const cb = block(7.6, 10.3, -1.5, 1.5, 1.4, 3.95, paint); mark(cb, 'side', 7.95, 8.95, 2.75, 3.65, '#d9dfc0'); mark(cb, 'side', 9.2, 10, 2.75, 3.65, '#d9dfc0'); mark(cb, 'side', 7.7, 10.2, 1.62, 1.68, '#d9b45a', { fine: true });
  mark(cb, 'front', -1.35, -0.95, 3.0, 3.7, GLASS); mark(cb, 'front', 0.95, 1.35, 3.0, 3.7, GLASS); mark(cb, 'back', -0.95, 0.95, 1.5, 3.6, '#141110'); p.push(cb);
  p.push(loft(7.3, [[-1.6, 3.95], [-1.1, 4.2], [0, 4.32], [1.1, 4.2], [1.6, 3.95]], 10.5, [[-1.6, 3.95], [-1.1, 4.2], [0, 4.32], [1.1, 4.2], [1.6, 3.95]], '#33302e'));
  const R = 1.02, zc = 2.75, seg = (a0, a1, r, c) => p.push(tube(a0, a1, 0, zc, r, c, { n: 12 }));
  seg(10.3, 12.4, R, boil); seg(12.4, 12.55, R + 0.03, brass); seg(12.55, 15.3, R, boil); seg(15.3, 15.45, R + 0.03, brass); seg(15.45, 17.9, R, boil); seg(17.9, 19.7, R + 0.02, '#1b1c1f');
  p.push(tube(19.7, 19.85, 0, zc, 0.82, '#2c2e33', { n: 12 }), tube(19.85, 19.95, 0, zc, 0.16, '#c9ccd2', { n: 8, fine: true }));                                         // dvířka dýmnice
  p.push(post(18.8, 0, zc + 0.9, 4.55, 0.24, '#1a1a1c', { r1: 0.3 }), post(18.8, 0, 4.55, 4.68, 0.38, '#3a3a3e', { top: '#0c0c0d' }), post(14.2, 0, zc + 0.85, 4.15, 0.42, brass, { r1: 0.3 }), post(16.4, 0, zc + 0.85, 4.05, 0.36, boil, { r1: 0.26 }));
  both(s => {
    p.push(block(10.3, L - 0.6, s < 0 ? -1.45 : 1.03, s < 0 ? -1.03 : 1.45, 1.5, 1.6, '#3a3a3f', { top: '#4c4c52' }));                                          // lávka
    p.push(block(17.2, 19.0, s < 0 ? -1.45 : 0.85, s < 0 ? -0.85 : 1.45, 0.65, 1.5, '#2b2b30'));                                                                  // válec
    p.push(block(12.1, 17.2, s < 0 ? -1.42 : 1.34, s < 0 ? -1.34 : 1.42, 0.72, 0.88, '#b9bcc4', { fine: true }));                                                 // ojnice
    const l = block(L - 0.55, L - 0.3, s * 0.95 - 0.2, s * 0.95 + 0.2, 1.65, 2.05, '#33353a'); deco(l, 'front', 0.1, 0.9, 0.1, 0.9, LAMP, { round: true, ...CLEAR }); p.push(l);
  });
  const lt = block(19.75, 20.0, -0.2, 0.2, zc + 0.86, zc + 1.26, '#33353a'); deco(lt, 'front', 0.08, 0.92, 0.08, 0.92, LAMP, { round: true, ...CLEAR }); p.push(lt);
  const bb = block(L - 0.6, L - 0.45, -1.45, 1.45, 0.75, 1.5, red); p.push(bb); buffers(p, L - 0.45, 1); buffers(p, 0, -1);
  axles([12.2, 14.05, 15.9], 1.3, 0.82, p, red, 0.16, { fine: false }); axles([18.2, 20.0, 9.2], 1.2, 0.45, p, red); bogies([1.1, 2.6, 4.7, 6.2], p);
  return finish(p, L, 2.9, { chimney: [18.8 - L / 2, 0, 4.75] });
}
// Skříňová lokomotiva (motorová a elektrická): čelní okna, pruhy, světla, podvozky; elektrická má sběrač, motorová mřížky a výfuk.
function boxLoco(id, electric) {
  const L = electric ? LOCO_M.electric : LOCO_M.diesel, p = [], [body, band, roof] = { 4: ['#3f7a4a', '#e0b83a', '#4c5048'], 5: ['#b8502a', '#ecdcae', '#4a4644'], 6: ['#2f5f9a', '#e8e4d4', '#4a4e55'], 9: ['#2f6a9a', '#f0d35a', '#50545a'], 10: ['#1f5fa8', '#eef2f5', '#8e959c'], 12: ['#17408a', '#eef2f5', '#8a929a'] }[id] || ['#2f5f9a', '#e8e8e8', '#4a4e55'];
  const W = 1.5, lo = block(0, L, -W, W, 1.1, 2.45, body, { ta: [0.08, L - 0.08] }), up = block(0.08, L - 0.08, -W, W, 2.45, 3.85, body, { ta: [0.7, L - 0.7], tl: [-W + 0.12, W - 0.12] });
  mark(lo, 'side', 0, L, 2.0, 2.3, band); ['front', 'back'].forEach(e => { mark(lo, e, -W, W, 2.0, 2.3, band); [-1.05, 1.05].forEach(l => { mark(lo, e, l - 0.22, l + 0.22, 1.42, 1.86, '#2a2c30', { round: true }); mark(lo, e, l - 0.17, l + 0.17, 1.47, 1.81, e === 'front' ? LAMP : RED, { round: true, ...CLEAR }); }); mark(lo, e, -0.5, 0.5, 1.45, 1.8, '#d8b43a', { fine: true });
    deco(up, e, 0.06, 0.47, 0.16, 0.78, e === 'front' ? GLASS : GLASS_D); deco(up, e, 0.53, 0.94, 0.16, 0.78, e === 'front' ? GLASS : GLASS_D); });
  ['left', 'right'].forEach(s => {
    [[0.055, 0.1], [0.9, 0.945]].forEach(([u, v]) => deco(up, s, u, v, 0.2, 0.74, GLASS_D)); [[0.115, 0.15], [0.85, 0.885]].forEach(([u, v]) => { deco(up, s, u, v, 0, 0.8, '#1d2329', { fine: true }); });
    for (let i = 0; i < 5; i++) { const u = 0.2 + i * 0.125; if (electric) deco(up, s, u, u + 0.075, 0.3, 0.72, i % 2 ? '#22384c' : GLASS_D); else for (let q = 0; q < 4; q++) deco(up, s, u, u + 0.09, 0.2 + q * 0.14, 0.27 + q * 0.14, '#26241f', { fine: q % 2 === 1 }); }
  });
  p.push(lo, up, block(0.9, L - 0.9, -W + 0.2, W - 0.2, 3.85, 4.08, roof, { ta: [1.2, L - 1.2], tl: [-W + 0.6, W - 0.6] }), block(0.3, L - 0.3, -1.05, 1.05, 0.75, 1.1, '#1e1e22'), block(L * 0.36, L * 0.64, -1.35, 1.35, 0.35, 0.95, '#2e2f34'));
  if (electric) both(s => { const a = L / 2 + s * 4.2; p.push(block(a - 0.9, a + 0.9, -0.7, 0.7, 4.08, 4.2, '#3a3d42', { fine: true })); if (s > 0) p.push(block(a - 0.75, a - 0.6, -0.06, 0.06, 4.2, 4.95, '#8a3a32', { ta: [a + 0.55, a + 0.7] }), block(a - 0.15, a + 0.0, -0.06, 0.06, 4.95, 5.7, '#8a3a32', { ta: [a - 0.7, a - 0.55] }), block(a - 0.85, a - 0.5, -0.95, 0.95, 5.7, 5.78, '#26282c')); });
  else { p.push(block(L * 0.42, L * 0.58, -0.7, 0.7, 4.08, 4.3, '#3b3d40'), block(L * 0.3, L * 0.34, -0.25, 0.25, 4.08, 4.42, '#26262a')); }
  buffers(p, L, 1); buffers(p, 0, -1); bogies([1.9, 4.3, L - 4.3, L - 1.9], p);
  return finish(p, L + 0.001, 3, electric ? {} : { exhaust: [L * 0.32 - L / 2, 0, 4.45] });
}
// Maglev: hladký vůz bez kol a nárazníků, spodkem objímá žlab. Lokomotiva má na obou koncích protáhlý nos, vůz řadu oken (poštovní je žlutý).
export function maglevLoco() {
  const L = LOCO_M.maglev, p = [], W = 1.5, white = '#e9eef2', blue = '#1c4e9c';
  const skirt = block(0.2, L - 0.2, -W - 0.12, W + 0.12, 0.35, 1.15, blue, { ta: [0.6, L - 0.6] }), body = block(0, L, -W, W, 1.15, 2.3, white, { ta: [1.6, L - 1.6], tl: [-W, W] }), top = block(1.6, L - 1.6, -W, W, 2.3, 3.4, white, { ta: [3.8, L - 3.8], tl: [-W + 0.5, W - 0.5] });
  mark(body, 'side', 0.4, L - 0.4, 1.35, 1.6, blue); for (let i = 0; i < 6; i++) mark(body, 'side', 4 + i * 1.75, 5.35 + i * 1.75, 1.75, 2.2, GLASS_D);
  ['front', 'back'].forEach(e => { deco(top, e, 0.12, 0.88, 0.08, 0.85, e === 'front' ? GLASS : GLASS_D); [-0.9, 0.9].forEach(l => mark(body, e, l - 0.3, l + 0.3, 1.25, 1.42, e === 'front' ? LAMP : RED, CLEAR)); });
  p.push(skirt, body, top); return finish(p, L + 0.001, 3);
}
function maglevWagon(cargo) {
  const L = WAGON_M, p = [], W = 1.5, mail = cargo === 'mail', color = mail ? '#d9ae30' : '#e9eef2', blue = '#1c4e9c';
  const skirt = block(0.1, L - 0.1, -W - 0.12, W + 0.12, 0.35, 1.15, blue), body = block(0, L, -W, W, 1.15, 2.75, color), roof = block(0.05, L - 0.05, -W, W, 2.75, 3.4, color, { tl: [-W + 0.5, W - 0.5] });
  mark(body, 'side', 0.2, L - 0.2, 1.35, 1.6, blue); if (!mail) for (let i = 0; i < 7; i++) mark(body, 'side', 1 + i * 1.75, 2.35 + i * 1.75, 1.8, 2.55, GLASS); ['front', 'back'].forEach(e => mark(body, e, -0.6, 0.6, 1.15, 2.6, '#22303c'));
  p.push(skirt, body, roof); return finish(p, L, 2.9);
}
// Pendolino: čelní vůz se šikmým čelem (end = 1 přední, −1 zadní) a vložený vůz (end = 0). Bílá skříň, tmavý pás oken, modrý a červený proužek.
export function pendoCar(end) {
  const L = end ? LOCO_M.electric : WAGON_M, p = [], W = 1.45, white = '#eceff2', blue = '#1f3f7a';
  const a = end < 0 ? 3.4 : 0, z = end > 0 ? L - 3.4 : L;
  const low = block(end < 0 ? 0.9 : 0, end > 0 ? L - 0.9 : L, -W, W, 1.05, 2.3, white, { ta: [end < 0 ? 1.6 : 0, end > 0 ? L - 1.6 : L] }), up = block(end < 0 ? 1.6 : 0, end > 0 ? L - 1.6 : L, -W, W, 2.3, 3.7, white, { ta: [a, z], tl: [-W + 0.25, W - 0.25] });
  mark(low, 'side', 0.3, L - 0.3, 1.45, 1.75, blue); mark(low, 'side', 0.3, L - 0.3, 1.8, 1.92, RED); mark(up, 'side', a + 0.2, z - 0.2, 2.55, 3.15, '#22303c');
  if (end) { const e = end > 0 ? 'front' : 'back'; deco(up, e, 0.08, 0.92, 0.12, 0.88, '#22303c'); [-0.8, 0.8].forEach(l => mark(low, e, l - 0.25, l + 0.25, 1.3, 1.5, end > 0 ? LAMP : RED, CLEAR)); }
  p.push(low, up, block(end < 0 ? a + 0.6 : 0.2, end > 0 ? z - 0.6 : L - 0.2, -0.9, 0.9, 3.7, 3.92, '#9aa0a6'), block(0.6, L - 0.6, -1.1, 1.1, 0.55, 1.05, '#2a2d33'));
  if (!end) p.push(block(L / 2 - 0.9, L / 2 + 0.9, -0.5, 0.5, 3.92, 4.05, '#3a3d42'), block(L / 2 - 0.1, L / 2 + 0.1, -0.7, 0.7, 4.05, 4.85, '#55595f', { fine: true }));
  bogies([1.9, 4.3, L - 4.3, L - 1.9], p); return finish(p, L + (end ? 0.001 : 0), 3);
}
function wagonModel(cargo, full) {
  const L = WAGON_M, W = 1.45, p = [], look = CARGO[cargo] || CARGO.wood;
  p.push(block(0.2, L - 0.2, -1.0, 1.0, 0.75, 1.15, '#232327')); buffers(p, L, 1); buffers(p, 0, -1); bogies([1.7, 3.5, L - 3.5, L - 1.7], p);
  if (cargo === 'pax' || cargo === 'mail') {
    const mail = cargo === 'mail', b = block(0, L, -W, W, 1.15, 3.65, mail ? '#d9ae30' : '#3f7a5a');
    if (mail) { mark(b, 'side', 0.3, L - 0.3, 1.55, 1.85, '#c0392b'); [[2.6, 4.6], [9.4, 11.4]].forEach(([x, y]) => { mark(b, 'side', x, y, 1.25, 3.4, '#a98420'); mark(b, 'side', (x + y) / 2 - 0.04, (x + y) / 2 + 0.04, 1.25, 3.4, '#5a4a20', { fine: true }); }); [[0.7, 1.7], [6.3, 7.7], [12.3, 13.3]].forEach(([x, y]) => mark(b, 'side', x, y, 2.45, 3.2, GLASS_D)); }
    else { for (let i = 0; i < 7; i++) mark(b, 'side', 1.35 + i * 1.65, 2.65 + i * 1.65, 2.2, 3.2, GLASS); mark(b, 'side', 0.25, 0.95, 1.25, 3.35, '#2a4a38'); mark(b, 'side', L - 0.95, L - 0.25, 1.25, 3.35, '#2a4a38'); mark(b, 'side', 0, L, 1.9, 2.0, '#e6d79a', { fine: true }); }
    ['front', 'back'].forEach(e => { mark(b, e, -0.5, 0.5, 1.15, 3.3, '#1f2a26'); mark(b, e, -1.2, -0.7, 2.3, 3.1, GLASS_D); mark(b, e, 0.7, 1.2, 2.3, 3.1, GLASS_D); }); [-1.2, 1.2].forEach(l => mark(b, 'back', l - 0.12, l + 0.12, 1.4, 1.64, RED, { round: true, ...CLEAR }));
    const rf = [[-W - 0.05, 3.65], [-W + 0.35, 3.98], [0, 4.12], [W - 0.35, 3.98], [W + 0.05, 3.65]]; p.push(b, loft(0, rf, L, rf, mail ? '#8a8a8a' : '#b9b49a')); [3, 7, 11].forEach(a => p.push(post(a, 0, 4.1, 4.32, 0.18, '#77756a', { fine: true })));
  } else if (cargo === 'fuel') {   // plošinový vůz s kontejnery na palivo
    p.push(block(0, L, -W, W, 1.15, 1.45, '#4d565e', { top: '#5f6972' })); for (let i = 0; i < Math.ceil(full * 4); i++) { const a = 0.5 + i * 3.3, b = block(a, a + 3, -1.05, 1.05, 1.45, 3.2, '#cdd2d6', { top: '#eceff1' }); mark(b, 'side', a, a + 3, 2.0, 2.5, '#e8b820'); mark(b, 'back', -1.05, 1.05, 2.0, 2.5, '#e8b820'); mark(b, 'front', -1.05, 1.05, 2.0, 2.5, '#e8b820'); p.push(b); }
  } else if (cargo === 'water') {   // cisterna
    p.push(tube(0.6, L - 0.6, 0, 2.45, 1.25, '#5b86b0', { n: 14, end: '#47698c' }), tube(4.4, 4.6, 0, 2.45, 1.28, '#39536c', { n: 14 }), tube(9.4, 9.6, 0, 2.45, 1.28, '#39536c', { n: 14 }), post(L / 2, 0, 3.6, 4.0, 0.45, '#47698c')); both(s => p.push(block(0.4, L - 0.4, s < 0 ? -W : 1.2, s < 0 ? -1.2 : W, 1.15, 1.25, '#3a3a40')));
  } else {   // otevřený vůz: podlaha, bočnice, čela a náklad uvnitř
    const T = 0.12, z1 = 2.35, wood = '#74543a', rim = '#94704e', wall = (...q) => block(...q, 1.35, z1, wood, { top: rim });
    p.push(block(0, L, -W, W, 1.15, 1.35, '#4a3626', { top: '#2e2119' }));
    both(s => { const b = wall(0, L, s < 0 ? -W : W - T, s < 0 ? -W + T : W); for (let i = 0; i <= 7; i++) { const a = Math.min(L - 0.14, i * (L - 0.14) / 7); mark(b, 'side', a, a + 0.14, 1.35, z1, '#3a2a1e'); } [1.68, 2.01].forEach(z => mark(b, 'side', 0, L, z - 0.02, z + 0.02, '#5a3f28', { fine: true })); p.push(b); });
    [[0, T], [L - T, L]].forEach(([x, y]) => { const b = wall(x, y, -W + T, W - T); ['front', 'back'].forEach(e => [-0.8, 0.7].forEach(l => mark(b, e, l, l + 0.12, 1.35, z1, '#3a2a1e'))); p.push(b); });
    if (full > 0) {
      if (cargo === 'wood') { [-0.88, 0, 0.88].forEach(l => p.push(tube(0.3, L - 0.3, l, 1.78, 0.42, '#7a5a36', { end: '#d8b683', n: 8 }))); [-0.44, 0.44].forEach(l => p.push(tube(0.4, L - 0.4, l, 2.52, 0.4, '#86643c', { end: '#e0c08e', n: 8 }))); if (full > 0.6) p.push(tube(0.5, L - 0.5, 0, 3.22, 0.38, '#7f5f39', { end: '#d8b683', n: 8 })); }
      else { const z = 1.5 + 1.35 * full, bulk = ['coal', 'stone', 'sand', 'grain', 'ore'].includes(cargo); p.push(block(0.2, L - 0.2, -W + 0.18, W - 0.18, 1.35, z, look.color, bulk ? { top: look.top, ta: [1.3, L - 1.3], tl: [-0.6, 0.6] } : { top: look.top, ta: [0.35, L - 0.35], tl: [-W + 0.25, W - 0.25] })); }
    }
  }
  return finish(p, L, 2.9);
}
// Letadlo (zmenšené jako v pohledu shora, ať se vejde na letiště): trup, křídla (u nejstarších dvojplošník), ocas, motory. Vrtule = jen průsvitný kotouč.
export function planeLook(id) {
  return ({ plane_a10: { bi: 1, nose: 1, col: '#d9d2b4', band: '#a33428' }, plane_goliath: { bi: 1, eng: 1, col: '#c8c2a4', band: '#2f5f45' }, plane_f7: { high: 1, nose: 1, eng: 1, col: '#d5d8dc', band: '#a33428' }, plane_an2: { bi: 1, nose: 1, col: '#d9d2a8', band: '#3f7a5a' }, plane_l410: { high: 1, eng: 1, col: '#f3f4f5', band: '#c0392b' }, plane_l410ng: { high: 1, eng: 1, col: '#f5f7f8', band: '#2a5fa8' }, plane_c208: { high: 1, nose: 1, col: '#f4f5f6', band: '#2a5fa8' } })[id]
    || (['plane_il62', 'plane_tu134'].includes(id) ? { jet: 2, col: '#eef0f3', band: '#c0392b' } : ['plane_a310', 'plane_b737', 'plane_a320'].includes(id) ? { jet: 1, col: '#f2f4f7', band: '#2a5fa8' } : { eng: id === 'plane_il18' ? 2 : 1, col: '#d3d7dc', band: '#2a5fa8' });
}
function planeModel(id) {
  const o = planeLook(id), big = !!o.jet, L = big ? 15 : 11, S = big ? 7.4 : 6.6, r = big ? 0.95 : 0.75, z = 1.75, p = [], und = { bottom: true }, wing = '#b9bfc6';
  const seg = (a0, r0, z0, a1, r1, z1, c = o.col, x) => { const t = loft(a0, ring(0, z0, r0, 10), a1, ring(0, z1, r1, 10), c, x); p.push(t); return t; };
  seg(0, 0.18, z + 0.35, L * 0.3, r, z); const mid = seg(L * 0.3, r, z, L * 0.8, r, z); seg(L * 0.8, r, z, L * 0.93, r * 0.72, z - 0.1); seg(L * 0.93, r * 0.72, z - 0.1, L, r * 0.25, z - 0.15, o.nose ? '#33353a' : o.col);
  ['s1', 's2', 's7', 's6'].forEach((s, i) => { if (i === 0 || i === 3) for (let q = 0; q < 7; q++) deco(mid, s, 0.06 + q * 0.13, 0.13 + q * 0.13, i ? 0.35 : 0.15, i ? 0.85 : 0.65, '#33485a'); else deco(mid, s, 0, 1, 0.3, 0.75, o.band); });
  const ck = block(L * 0.82, L * 0.93, -r * 0.62, r * 0.62, z + r * 0.45, z + r * 1.0, '#2f3a46', { ta: [L * 0.83, L * 0.88], tl: [-r * 0.4, r * 0.4] }); p.push(ck);
  const sweep = big ? 2.2 : 0.5, w0 = L * 0.44, w1 = w0 + (big ? 3.1 : 2.3), pl = (wz, c = wing) => both(s => { const root = s * r * 0.8, tip = s * S, f = [[w0, root], [w1, root], [w1 - sweep - 0.4, tip], [w0 - sweep + (big ? 0.6 : 0.5), tip]]; const th = 0.16; const w = slab(f, wz, wz + (big ? 0.5 : 0.15), th, c); deco(w, 'top', 0.04, 0.3, 0.55, 0.92, '#a3a9b1'); w.wing = true; p.push(w); });
  if (o.bi) { pl(z - 0.72); pl(z + 1.05); both(s => [0.5, 0.85].forEach(q => p.push(block(w0 + 0.9, w0 + 1.0, s * S * q - 0.05, s * S * q + 0.05, z - 0.45, z + 1.08, '#5a4a36')))); p.slice(-4).forEach(q => { q.wing = true; }); } else pl(o.high ? z + 0.62 : z - 0.45);
  both(s => p.push(slab([[0.1, s * 0.15], [1.5, s * 0.2], [big ? 0.6 : 1.1, s * 2.4], [big ? -0.3 : 0.2, s * 2.4]], z + 0.45, z + 0.55, 0.1, wing)));
  p.push(block(0, 1.7, -0.06, 0.06, z + 0.6, z + (big ? 3.2 : 2.3), o.band, { ta: [-0.35, 0.6], bottom: true }));
  const eng = [], wz = o.high ? z + 0.35 : z - 0.35;
  if (o.eng) for (let i = 1; i <= o.eng; i++) both(s => { const l = s * (1.35 + i * 1.0); const t = tube(w0 + 0.4, w1 + 0.65, l, wz, 0.34, '#8f959c', { n: 8, end: '#2c2e33' }); t.wing = true; p.push(t); eng.push([w1 + 0.7, l, wz]); });
  if (o.jet === 1) both(s => { const t = tube(w0 + 1.2, w1 + 0.3, s * 2.7, z - 0.95, 0.48, '#c9ced4', { n: 10, end: '#26282c' }); t.wing = true; p.push(t); });
  if (o.jet === 2) both(s => p.push(tube(1.6, 4.2, s * 1.35, z + 0.35, 0.4, '#c9ced4', { n: 10, end: '#26282c' })));
  if (o.nose) eng.push([L + 0.05, 0, z - 0.15]);
  const gear = []; both(s => { gear.push(block(L * 0.55, L * 0.55 + 0.12, s * 1.1 - 0.06, s * 1.1 + 0.06, 0.4, z - 0.4, '#7a7d82', und)); gear.push(wheel(L * 0.55 + 0.06, s, 1.3, 0.36, 0.24, '#a7a9b0')); }); gear.push(big ? wheel(L * 0.88, 1, 0.1, 0.3, 0.2, '#a7a9b0') : wheel(0.6, 1, 0.08, 0.22, 0.16, '#a7a9b0'));
  const props = eng.map(e => [e[0] - L / 2, e[1], e[2]]), own = p.filter(q => q.wing);
  const air = finish(p, L, 2.4, { props, shadow: [-L / 2 / TILE_M, L / 2 / TILE_M, -0.09, 0.09] }); finish(gear, L, 1);
  return { air, ground: { ...air, parts: [...air.parts, ...gear] }, wings: { parts: own, props: props.filter(q => q[1]), eye: [(L * 0.86 - L / 2) / TILE_M, 0, (z + r * 0.75) / TILE_M] } };
}
// Tenká deska (křídlo): půdorys f = [[a, l] × 4], výška u kořene z0 a na konci z1.
// Vrtulník: kabina s prosklenou přídí, ocasní nosník s kýlovkou, listy rotoru a lyžiny.
const heliModel = big => { const L = big ? 11 : 8, r = big ? 0.95 : 0.7, z = r + 0.6, p = [], R = big ? 5 : 3.8, c0 = L * 0.68;
  p.push(loft(0, ring(0, z + 0.4, 0.12, 8), L * 0.45, ring(0, z + 0.1, r * 0.6, 8), '#c23a2e')); const m = loft(L * 0.45, ring(0, z, r * 0.8, 10), L * 0.85, ring(0, z, r, 10), '#eef0ee'); ['s1', 's7'].forEach(s => { for (let q = 0; q < 4; q++) deco(m, s, 0.12 + q * 0.21, 0.26 + q * 0.21, 0.3, 0.85, '#33485a'); }); p.push(m, loft(L * 0.85, ring(0, z, r, 10), L, ring(0, z - 0.25, r * 0.45, 10), '#33485a'));
  p.push(block(-0.3, 0.7, -0.06, 0.06, z + 0.3, z + 1.7, '#c23a2e'), block(c0 - 1, c0 + 1, -r * 0.5, r * 0.5, z + r * 0.8, z + r * 1.35, '#c3c9ce'), block(c0 - 0.08, c0 + 0.08, -0.08, 0.08, z + r, z + r + 0.9, '#5b6168')); both(s => p.push(block(L * 0.5, L * 0.88, s * r * 0.9 - 0.06, s * r * 0.9 + 0.06, 0, 0.14, '#33373c'), block(L * 0.68, L * 0.71, s * r * 0.8 - 0.05, s * r * 0.8 + 0.05, 0.1, z - r * 0.4, '#5b6168')));
  p.push(block(c0 - R, c0 + R, -0.12, 0.12, z + r + 0.86, z + r + 0.92, '#3a3e44', { bottom: true }), block(c0 - 0.12, c0 + 0.12, -R, R, z + r + 0.86, z + r + 0.92, '#3a3e44', { bottom: true })); return finish(p, L, 2, { props: [] }); };
function slab(f, z0, z1, th, col) {
  const z = [z0, z0, z1, z1], lo = f.map((q, i) => [q[0], q[1], z[i]]), hi = f.map((q, i) => [q[0], q[1], z[i] + th]);
  return part([...f.map((_, i) => { const j = (i + 1) % 4; return { c: col, v: [lo[i], lo[j], hi[j], hi[i]] }; }), { name: 'top', c: col, v: hi }, { name: 'bottom', c: col, v: lo }]);
}

const cache = new Map(), once = (key, fn) => { let m = cache.get(key); if (!m) { if (cache.size > 300) cache.clear(); cache.set(key, m = fn()); } return m; };
const quart = f => Math.round(Math.max(0, Math.min(1, f)) * 4) / 4;   // náklad po čtvrtinách, ať modelů není zbytečně moc
// Křídla a motory vlastního letadla (vidět z kabiny při rozhlédnutí do strany).
export const wingsOf = id => once('p' + id, () => planeModel(id)).wings;
// Model vozu i (0 = lokomotiva nebo auto) vozidla k.
export function modelOfCar(k, i) {
  if (isPlane(k)) { const m = once('p' + k.model, () => planeModel(k.model)); return (k.z || 0) > 0.3 ? m.air : m.ground; }
  if (isHeli(k)) { const big = k.model === 'heli_mi8'; return once('v' + big, () => heliModel(big)); }
  if (k.boat) { if (i) return once('oar' + i, () => oarModel(i === 1 ? -1 : 1)); const m = modelOf(k), col = carPaint(k.model) || m.color; return once('d' + k.model + col, () => dinghyModel(m, col)); }
  if (k.fun) return once('f' + k.model, () => carModel(modelOf(k)));
  if (!isTrain(k)) {
    if (isBus(k)) { const ev = MINI_LOOK[k.model] || isEv(k) && (EV_LOOK[k.model] || EV_LOOK.skoda_ecity), own = firmPaint(k); return once('bus' + (ev ? k.model : '') + (own || ''), () => busModel(false, ev, own)); }
    const ev = isEv(k) && (EV_LOOK[k.model] || EV_LOOK.tesla_semi), mail = isMail(k), hl = haul(k), f = quart(hl.load / (hl.cap || 20) + (hl.load > 0 ? 0.12 : 0)), cargo = hl.cargo || 'wood', cab = mail ? '#d9ae30' : firmPaint() ? firmPaint() : ev ? '#e9edf0' : ['#b23a2c', '#2f5f8f', '#3f7a4a', '#a8762c'][(k.id || 0) % 4];
    return once('t' + cargo + f + cab + (ev ? k.model : ''), () => truckModel(cab, cargo === 'wood' ? { log: 1 } : CARGO[cargo] || CARGO.wood, f, mail, ev));
  }
  if (!i) { const l = locoOf(k); return once('l' + l.id, () => l.unit ? pendoCar(1) : l.kind === 'maglev' ? maglevLoco() : l.kind === 'steam' ? steamModel(l.id) : boxLoco(l.id, l.kind === 'electric')); }
  const w = effWagons(k)[i - 1] || { cargo: 'wood', load: 0 }, cap = (WAGONS.find(q => q.cargo === w.cargo) || WAGONS[0]).cap, f = ['pax', 'mail', 'water'].includes(w.cargo) ? 0 : quart((w.load || 0) / cap + (w.load > 0 ? 0.12 : 0));
  if (locoOf(k).unit) { const tail = i === (k.wagons || []).length; return once(tail ? 'ptail' : 'pmid', () => pendoCar(tail ? -1 : 0)); }
  if (locoOf(k).kind === 'maglev') return once('m' + w.cargo, () => maglevWagon(w.cargo));
  return once('w' + w.cargo + f, () => wagonModel(w.cargo, f));
}

// ---- poloha vozidel ----
const track = new Map();   // vozidlo → vyhlazené body (simulace posouvá vozidla po krocích, obraz jede plynule)
export const resetPoses = () => track.clear();
const ease = (o, x, y, a) => { if (o.x === undefined || Math.hypot(x - o.x, y - o.y) > 3) { o.x = x; o.y = y; } else { o.x += (x - o.x) * a; o.y += (y - o.y) * a; } };

// Body po dráze: s = seznam vzdáleností od lokomotivy (rostoucí). Vrací pole bodů, null = tam už stopa nesahá (vůz je ještě v depu).
function along(k, pts, list) {
  let cx = k.x, cy = k.y, done = 0, j = 0; const out = [];
  for (const s of list) {
    let p = null;
    while (j < pts.length) {
      const q = pts[j], d = Math.hypot(q.x - cx, q.y - cy);
      if (done + d >= s) { const t = d ? (s - done) / d : 0; p = { x: cx + (q.x - cx) * t, y: cy + (q.y - cy) * t }; break; }
      done += d; cx = q.x; cy = q.y; j++;
    }
    out.push(p);
  }
  return out;
}
// Vozy vozidla k: [{ i, x, y, ang, len }] ve světových souřadnicích (střed pole = +0,5). warp = převod bodu na oblouk koleje.
export function posesOf(k, dt, warp) {
  let t = track.get(k); if (!t) track.set(k, t = { p: [] });
  const a = 1 - Math.exp(-dt * 9), at = i => t.p[i] || (t.p[i] = {}), len0 = modelOfCar(k, 0).len;
  if (!isTrain(k)) {
    const o = at(0); ease(o, k.x, k.y, a);
    const fly = isPlane(k) || isHeli(k), off = !fly && offRoad(k), want = fly ? k.hd || 0 : off ? headingOf(k) : FACE_A[k.face || 0]; if (t.ang === undefined) t.ang = want; else t.ang += Math.atan2(Math.sin(want - t.ang), Math.cos(want - t.ang)) * (1 - Math.exp(-dt * 7));
    const L = fly || off ? 0 : laneOf(k); if (fly) { t.z = t.z === undefined ? k.z || 0 : t.z + ((k.z || 0) - t.z) * a; }
    return [{ k, i: 0, x: o.x + 0.5 - Math.sin(t.ang) * L, y: o.y + 0.5 + Math.cos(t.ang) * L, ang: t.ang, len: len0, z: t.z || 0 }];
  }
  if (t.h !== k.hist) { t.h = k.hist; t.p.length = 0; }   // vlak se otočil (trainturn.js): vozy se nepřesouvají plynule
  const tr = consistTrail(k), ahead = k.rev ? (k.hist || []).slice().reverse() : k.path || [], n = effWagons(k).length, wl = WAGON_M / TILE_M, gap = COUPLE_M / TILE_M, out = [];
  const list = [0.32 * len0]; let s = len0 / 2 + gap; for (let i = 0; i < n; i++) { list.push(s + wl * 0.18, s + wl * 0.82); s += wl + gap; }
  const back = along(k, tr, list), front = along(k, ahead, [0.32 * len0])[0];
  const def = FACE_A[k.face || 0] + (k.rot || 0) * Math.PI / 180, dirTo = (x, y) => Math.hypot(x, y) > 0.05;
  for (let i = 0; i <= n; i++) {
    let f = i ? back[2 * i - 1] : front, r = i ? back[2 * i] : back[0];
    if (i && (!f || !r)) break;   // vůz ještě nevyjel z depa
    if (!i) { const b = 0.32 * len0, here = { x: k.x, y: k.y }; if (r && !dirTo(k.x - r.x, k.y - r.y)) r = null; if (!f && r) f = { x: 2 * here.x - r.x, y: 2 * here.y - r.y }; if (!r && f && dirTo(f.x - k.x, f.y - k.y)) r = { x: 2 * here.x - f.x, y: 2 * here.y - f.y }; if (!f || !r) { f = { x: k.x + Math.cos(def) * b, y: k.y + Math.sin(def) * b }; r = { x: k.x - Math.cos(def) * b, y: k.y - Math.sin(def) * b }; } }
    f = warp(f.x, f.y); r = warp(r.x, r.y);
    const F = at(2 * i), R = at(2 * i + 1); ease(F, f.x, f.y, a); ease(R, r.x, r.y, a);
    out.push({ k, i, x: (F.x + R.x) / 2 + 0.5, y: (F.y + R.y) / 2 + 0.5, ang: Math.atan2(F.y - R.y, F.x - R.x), len: i ? wl : len0, z: 0 });
  }
  return out;
}
export const forgetGone = () => { if (track.size > state.trucks.length + 20) for (const k of track.keys()) if (!state.trucks.includes(k)) track.delete(k); };
