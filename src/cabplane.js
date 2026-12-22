// Kabina letadla: pohyb kamery (výška, stoupání, náklon v zatáčkách) a přístrojová deska. Jen čte stav hry a kreslí.
// Simulace posouvá letadlo po přímkách mezi body letu (air.js); kamera zatáčky, stoupání a klesání plynule vyhladí.
import { AIR, TRUCK_SPEED, TRUCK_KMH } from './config.js';
import { vehName, curStop, modelOf } from './trucks.js';
import { drawModel, drawDisc } from './cab3d.js';
import { planeLook, wingsOf } from './cabcars.js';

const METRES = 300;                     // výškoměr: 1 pole výšky ve hře = 300 m (krajina i let jsou ve hře zmenšené, cestovní výška je tak 900 m)
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));

// Okno letadla v souřadnicích návrhu 844 × 390: svět se kreslí na větší plátno kolem středu okna, aby při náklonu nebyly vidět rohy.
export const VIEW = { cx: 422, cy: 166, w: 800, h: 500, hz: 124, fov: 0.62 };

// ---- pohyb ----
export function startFlight(k) { return { x: k.x, y: k.y, z: k.z || 0, g: null, yaw: k.hd || 0, rate: 0, pitch: 0, roll: 0, vz: 0 }; }
// f = stav kamery, ground(x, y) = výška terénu v polích. Vrací totéž f doplněné o polohu očí.
export function stepFlight(f, k, dt, ground) {
  if (Math.hypot(k.x - f.x, k.y - f.y) > 25) Object.assign(f, startFlight(k));
  const a = 1 - Math.exp(-dt * 7), z = k.z || 0, air = Math.min(1, z / 0.4), w = k.fp && k.fp[0];
  f.x += (k.x - f.x) * a; f.y += (k.y - f.y) * a; const z0 = f.z; f.z += (z - f.z) * a; f.vz += ((dt ? (f.z - z0) / dt : 0) - f.vz) * (1 - Math.exp(-dt * 3));
  // směr: pružina s tlumením, takže zatáčka plynule začne i skončí; náklon odpovídá rychlosti otáčení
  const s = air > 0.5 ? 1.5 + (k.v || 0) * 2.6 : 6, top = air > 0.5 ? 1.5 : 4.5; f.rate = clamp(f.rate + (s * s * turn((k.hd || 0) - f.yaw) - 2 * s * f.rate) * dt, -top, top); f.yaw += f.rate * dt;
  f.roll += (clamp(f.rate * 0.36, -0.28, 0.28) * air - f.roll) * (1 - Math.exp(-dt * 5));
  const climb = w ? (w.z - z) / Math.max(0.6, Math.hypot(w.x - k.x, w.y - k.y)) : 0; f.pitch += (clamp(Math.atan(climb) * 0.42, -0.13, 0.2) - f.pitch) * (1 - Math.exp(-dt * 3.5)); f.climb = climb;
  const X = f.x + 0.5, Y = f.y + 0.5, here = ground(X, Y), want = Math.max(here, air * ground(X + Math.cos(f.yaw) * 1.5, Y + Math.sin(f.yaw) * 1.5));   // letadlo letí v dané výšce nad terénem, kopce kamera přeletí plynule
  f.g = f.g === null ? here : f.g + (want - f.g) * (1 - Math.exp(-dt * 3)); f.eye = Math.max(f.g + f.z, here + f.z * 0.4) + 0.21; return f;
}

// ---- kabina ----
const LOOKS = {   // vzhled desky podle doby: dřevo, šedý plech, tyrkysová (sovětské stroje), tmavá s obrazovkami
  wood: { panel: ['#7a5230', '#4a2f1a'], frame: '#4d3826', edge: '#8f6a42', face: '#ece4cc', ink: '#1d1a16', needle: '#a3261c', ring: '#b8924a' },
  metal: { panel: ['#4a4f55', '#2a2d32'], frame: '#3b4046', edge: '#6c737b', face: '#15171a', ink: '#f0eee4', needle: '#f4c542', ring: '#75797f' },
  teal: { panel: ['#5d9a98', '#356866'], frame: '#4b7f7d', edge: '#82b5b2', face: '#17191c', ink: '#f2f2ea', needle: '#f0a030', ring: '#c4ccca' },
  glass: { panel: ['#6a7078', '#3f444b'], frame: '#4b5159', edge: '#8a919a', face: '#0b0e13', ink: '#d9f2ff', needle: '#5be07a', ring: '#20242a' },
};
const styleOf = id => LOOKS[['plane_a10', 'plane_goliath', 'plane_f7'].includes(id) ? 'wood' : ['plane_il12', 'plane_il14', 'plane_il18', 'plane_il62', 'plane_tu134'].includes(id) ? 'teal' : ['plane_a310', 'plane_b737', 'plane_a320'].includes(id) ? 'glass' : 'metal'];

// g má souřadnice návrhu (844 × 390), pad = přesah vlevo a vpravo u širších displejů. look = rozhlédnutí do strany.
export function drawCockpit(g, k, f, look, pad, top) {
  const id = modelOf(k).id, L = styleOf(id), o = planeLook(id), old = L === LOOKS.wood, flying = (k.v || 0) > 0.001, x0 = -pad, ww = 844 + 2 * pad;
  // křídlo a motory při rozhlédnutí do strany (stejný model jako letadlo zvenku)
  if (Math.abs(look) > 0.35) {
    const cam = { cx: 0, cy: 0, eye: 0, fx: Math.cos(look), fy: Math.sin(look), rx: -Math.sin(look), ry: Math.cos(look), FL: VIEW.w * VIEW.fov, HZ: VIEW.hz, W: 844, mix: c => 'rgb(' + c.map(v => clamp(v, 0, 255) | 0).join(',') + ')' }, w = wingsOf(id), pose = { x: -w.eye[0], y: 0, h: -w.eye[2], c: 1, s: 0 };
    drawModel(g, cam, w, pose, { noShadow: true }); w.props.forEach(q => drawDisc(g, cam, pose, q, 1.15, flying ? 'rgba(40,44,50,.13)' : 'rgba(40,44,50,0)'));
  }
  // příď a vrtule: za jízdy jen klidný průsvitný kotouč (nebliká), vestoje je vidět stojící list
  g.save(); g.translate(-look * 420, 0);
  if (o.nose) {
    if (flying) { const q = g.createRadialGradient(422, 262, 30, 422, 262, 190); q.addColorStop(0, 'rgba(30,34,40,.12)'); q.addColorStop(0.92, 'rgba(30,34,40,.05)'); q.addColorStop(0.97, 'rgba(230,220,150,.12)'); q.addColorStop(1, 'rgba(30,34,40,0)'); g.fillStyle = q; g.beginPath(); g.arc(422, 262, 190, 0, 7); g.fill(); }
    else { g.save(); g.translate(422, 262); g.rotate(-0.5); g.fillStyle = '#6a4526'; g.beginPath(); g.ellipse(0, 0, 13, 176, 0, 0, 7); g.fill(); g.fillStyle = '#c9a24a'; g.beginPath(); g.ellipse(0, -166, 6, 10, 0, 0, 7); g.fill(); g.restore(); }
    const n = g.createLinearGradient(0, 232, 0, 320); n.addColorStop(0, '#8f8f8a'); n.addColorStop(1, '#4b4b48'); g.fillStyle = n; g.beginPath(); g.moveTo(262, 330); g.quadraticCurveTo(286, 246, 384, 238); g.lineTo(460, 238); g.quadraticCurveTo(558, 246, 582, 330); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; [-60, 0, 60].forEach(d => { g.beginPath(); g.moveTo(422 + d * 0.6, 239); g.lineTo(422 + d * 1.7, 330); g.stroke(); });
    g.fillStyle = '#3a3a38'; g.beginPath(); g.ellipse(422, 240, 34, 9, 0, 0, 7); g.fill();
  } else { const n = g.createLinearGradient(0, 268, 0, 320); n.addColorStop(0, '#c3c8ce'); n.addColorStop(1, '#7d838a'); g.fillStyle = n; g.beginPath(); g.moveTo(180, 330); g.quadraticCurveTo(290, 270, 422, 268); g.quadraticCurveTo(554, 270, 664, 330); g.fill(); }
  g.restore();
  // rám oken: strop, boční sloupky, u starších strojů i střední příčka
  g.fillStyle = L.frame; g.fillRect(x0, top, ww, 30 - top); g.fillRect(x0, 0, 58 + pad, 390); g.fillRect(786, 0, 58 + pad, 390);
  const post = (a, b, c, d) => { g.beginPath(); g.moveTo(a, 24); g.lineTo(b, 24); g.lineTo(d, 330); g.lineTo(c, 330); g.fill(); };
  g.beginPath(); g.moveTo(50, 28); g.lineTo(190, 28); g.quadraticCurveTo(76, 44, 57, 170); g.lineTo(50, 170); g.fill(); g.beginPath(); g.moveTo(794, 28); g.lineTo(654, 28); g.quadraticCurveTo(768, 44, 787, 170); g.lineTo(794, 170); g.fill();
  g.save(); g.translate(-look * 200, 0); g.globalAlpha = Math.max(0, 1 - Math.abs(look) * 1.1);
  if (old) { post(300, 310, 268, 280); post(534, 544, 564, 576); } else post(417, 427, 415, 429); g.restore();
  g.strokeStyle = L.edge; g.lineWidth = 2; g.beginPath(); g.moveTo(58, 330); g.lineTo(58, 170); g.quadraticCurveTo(76, 44, 190, 30); g.lineTo(654, 30); g.quadraticCurveTo(768, 44, 786, 170); g.lineTo(786, 330); g.stroke();
  // deska se štítkem proti odleskům
  const p = g.createLinearGradient(0, 296, 0, 390); p.addColorStop(0, L.panel[0]); p.addColorStop(1, L.panel[1]); g.fillStyle = p; g.beginPath(); g.moveTo(x0, 330); g.lineTo(90, 316); g.quadraticCurveTo(150, 296, 250, 296); g.lineTo(594, 296); g.quadraticCurveTo(694, 296, 754, 316); g.lineTo(844 + pad, 330); g.lineTo(844 + pad, 390); g.lineTo(x0, 390); g.fill();
  if (old) { g.strokeStyle = 'rgba(40,20,8,.25)'; g.lineWidth = 1; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(x0, 338 + i * 8); g.bezierCurveTo(200, 332 + i * 9, 560, 346 + i * 7, 844 + pad, 336 + i * 8); g.stroke(); } }
  g.fillStyle = 'rgba(15,16,18,.85)'; g.beginPath(); g.moveTo(x0, 332); g.lineTo(90, 318); g.quadraticCurveTo(150, 297, 250, 297); g.lineTo(594, 297); g.quadraticCurveTo(694, 297, 754, 318); g.lineTo(844 + pad, 332); g.lineTo(844 + pad, 325); g.lineTo(754, 309); g.quadraticCurveTo(694, 288, 594, 288); g.lineTo(250, 288); g.quadraticCurveTo(150, 288, 90, 309); g.lineTo(x0, 325); g.fill();
  gauges(g, k, f, L);
}
function gauges(g, k, f, L) {
  const R = 37, Y = 344, m = modelOf(k), kmh = (k.v || 0) / TRUCK_SPEED * TRUCK_KMH, top = Math.ceil(m.speed / TRUCK_SPEED * TRUCK_KMH * 1.15 / 100) * 100, alt = Math.max(0, f.z * METRES), hdg = ((f.yaw * 180 / Math.PI + 90) % 360 + 360) % 360;
  const rim = (x, r = R) => { g.fillStyle = L.ring; g.beginPath(); g.arc(x, Y, r + 3, 0, 7); g.fill(); g.fillStyle = L.face; g.beginPath(); g.arc(x, Y, r, 0, 7); g.fill(); };
  const text = (s, x, y, size = 9, w = '') => { g.font = w + ' ' + size + 'px sans-serif'; g.fillText(s, x, y); };
  const needle = (x, a, len, w = 2.5, col = L.needle) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - Math.cos(a) * 6, Y - Math.sin(a) * 6); g.lineTo(x + Math.cos(a) * len, Y + Math.sin(a) * len); g.stroke(); g.lineCap = 'butt'; g.fillStyle = L.ink; g.beginPath(); g.arc(x, Y, 3, 0, 7); g.fill(); };
  const dial = (x, a0, a1, n, label) => { rim(x); g.strokeStyle = L.ink; g.fillStyle = L.ink; g.textAlign = 'center'; for (let i = 0; i <= n * 2; i++) { const a = a0 + (a1 - a0) * i / n / 2, q = i % 2 ? 4 : 7; g.lineWidth = i % 2 ? 1 : 1.8; g.beginPath(); g.moveTo(x + Math.cos(a) * (R - 2), Y + Math.sin(a) * (R - 2)); g.lineTo(x + Math.cos(a) * (R - 2 - q), Y + Math.sin(a) * (R - 2 - q)); g.stroke(); if (!(i % 2) && label) text(label(i / 2), x + Math.cos(a) * (R - 15), Y + Math.sin(a) * (R - 15) + 3, 8); } };
  const A0 = Math.PI * 0.78, A1 = Math.PI * 2.22, at = v => A0 + (A1 - A0) * clamp(v, 0, 1);
  // rychloměr
  dial(330, A0, A1, 5, i => String(Math.round(top * i / 5))); g.fillStyle = L.ink; text('km/h', 330, Y + 20, 8); text(String(Math.round(kmh)), 330, Y + 31, 9, 'bold'); needle(330, at(kmh / top), R - 11);
  // umělý horizont: nebe a země se naklání a posouvají proti pevné značce letadla
  rim(422); g.save(); g.beginPath(); g.arc(422, Y, R, 0, 7); g.clip(); g.translate(422, Y); g.rotate(-f.roll); const py = clamp(f.pitch * 110, -24, 24);
  g.fillStyle = '#4a94d6'; g.fillRect(-60, -80, 120, 80 + py); g.fillStyle = '#8a5a30'; g.fillRect(-60, py, 120, 100); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-60, py); g.lineTo(60, py); g.stroke();
  g.lineWidth = 1; [-20, -10, 10, 20].forEach(d => { const w = d % 20 ? 7 : 12; g.beginPath(); g.moveTo(-w, py + d); g.lineTo(w, py + d); g.stroke(); }); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -R + 1); g.lineTo(-4, -R + 9); g.lineTo(4, -R + 9); g.fill(); g.restore();
  g.strokeStyle = '#ffcf3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(396, Y); g.lineTo(412, Y); g.lineTo(416, Y + 5); g.moveTo(448, Y); g.lineTo(432, Y); g.lineTo(428, Y + 5); g.stroke(); g.fillStyle = '#ffcf3a'; g.fillRect(420, Y - 2, 4, 4);
  // výškoměr: dlouhá ručička stovky metrů, krátká tisíce
  dial(514, -Math.PI / 2, Math.PI * 1.5, 10, i => i < 10 ? String(i) : ''); g.fillStyle = L.ink; text('m', 514, Y - 12, 8); g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(498, Y + 9, 32, 12); g.fillStyle = '#fff'; text(String(Math.round(alt / 10) * 10), 514, Y + 18.5, 9, 'bold');
  needle(514, -Math.PI / 2 + alt / 10000 * 2 * Math.PI, 16, 3.5, L.ink); needle(514, -Math.PI / 2 + (alt % 1000) / 1000 * 2 * Math.PI, R - 10);
  // kompas: růžice se otáčí, nahoře je kurz
  rim(238); g.save(); g.translate(238, Y); g.rotate(-hdg * Math.PI / 180); g.strokeStyle = L.ink; g.fillStyle = L.ink; g.textAlign = 'center';
  for (let i = 0; i < 24; i++) { g.save(); g.rotate(i * Math.PI / 12); g.lineWidth = i % 6 ? 1 : 2; g.beginPath(); g.moveTo(0, -R + 2); g.lineTo(0, -R + (i % 2 ? 5 : 8)); g.stroke(); if (i % 6 === 0) { g.fillStyle = i ? L.ink : '#e0483a'; text(['S', 'V', 'J', 'Z'][i / 6], 0, -R + 19, 11, 'bold'); } g.restore(); }
  g.restore(); g.fillStyle = '#ffcf3a'; g.beginPath(); g.moveTo(238, Y - R + 6); g.lineTo(233, Y - R - 4); g.lineTo(243, Y - R - 4); g.fill(); g.strokeStyle = '#ffcf3a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(238, Y - 9); g.lineTo(238, Y + 10); g.moveTo(229, Y); g.lineTo(247, Y); g.moveTo(234, Y + 8); g.lineTo(242, Y + 8); g.stroke();
  // stoupání a klesání
  dial(606, Math.PI * 0.35, Math.PI * 1.65, 4, null); g.fillStyle = L.ink; g.textAlign = 'center'; text('stoupá', 610, Y - 16, 7); text('klesá', 610, Y + 21, 7); needle(606, Math.PI + clamp((f.climb || 0) * (k.v ? 1.6 : 0), -1, 1) * Math.PI * 0.6, R - 11);
  // motory a podvozek
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(674, 318, 44, 62); const thr = k.v ? clamp(k.v / m.speed, 0.25, 1) : 0; [686, 706].forEach(x => { g.strokeStyle = '#17181a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 374); g.lineTo(x, 368 - thr * 34); g.stroke(); g.fillStyle = '#b3261e'; g.beginPath(); g.arc(x, 366 - thr * 34, 6, 0, 7); g.fill(); }); g.fillStyle = '#e8e4d8'; g.textAlign = 'center'; text('plyn', 696, 388, 8);
  const down = f.z < 0.8; [0, 1, 2].forEach(i => { g.fillStyle = down ? '#58e070' : '#2a2c30'; g.beginPath(); g.arc(142 + (i - 1) * 14, i === 1 ? 336 : 348, 4.5, 0, 7); g.fill(); }); g.fillStyle = '#e8e4d8'; text('podvozek', 142, 368, 8);
}
// Horní štítek s názvem a tím, co letadlo právě dělá.
export function planeLabel(g, k, f) {
  const st = curStop(k), w = k.fp && k.fp[0], what = !k.out ? 'stojí v hangáru' : !w ? 'stojí na letišti' : f.z < 0.05 && (w.z || 0) < 0.1 ? 'pojíždí' : f.z < 0.3 && w.z > 0.1 && (k.z || 0) < 0.15 ? 'rozjezd' : f.climb > 0.03 ? 'stoupá' : f.climb < -0.03 ? 'klesá na přistání' : 'letí';
  g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(72, 38, 288, 50); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '15px sans-serif'; g.fillText(vehName(k) + ' · ' + modelOf(k).name, 82, 58, 268);
  g.font = '13px sans-serif'; g.fillStyle = '#cfd8dc'; g.fillText(what + ' · ' + Math.round((k.v || 0) / TRUCK_SPEED * TRUCK_KMH) + ' km/h · ' + Math.round(f.z * METRES / 10) * 10 + ' m' + (st ? ' · ' + st.name : ''), 82, 78, 268);
}
export const CRUISE = AIR.cruiseZ;
