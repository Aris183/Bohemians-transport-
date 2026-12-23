// Kresba vrtulníků a heliportu. Nic nemění, jen kreslí; kreslicí funkce dostane od renderer.js jako první parametr (PW), stejně jako airart.js.
// Vrtulník je malý prostorový model v metrech (a = dopředu od osy rotoru, l = doprava, u = nahoru od osy trupu), takže se plynule otáčí, naklání a rotor se točí.
import { PADS } from './heli.js';

const UNIT = 22.627, UP = 19.6;   // kolik pixelů mapy má 1 pole vodorovně a svisle (jako airart.js)
// Průměr rotoru 2·R a délka trupu jsou skutečné (cs.wikipedia.org, 22. 12. 2026; viz info v eras.js), ostatní tvary jsou od oka podle typu.
// hull = kabina odzadu dopředu [a, u, poloměr], boom = ocasní nosník od konce ke kabině, mast = výška rotoru, n = počet listů, tr = poloměr vyrovnávacího rotoru (fan = ukrytý v kýlovce), fin = výška kýlovky,
// top = kryt motorů a převodovky [a0, a1, u, poloměr], jets = turbíny, legs = kola [a, l], skid = lyžiny, glass = prosklená příď od a, win = okna [a0, a1, počet], stripe = barva pruhu.
const RED = '#c23a2e', BLUE = '#2a62a8';
export const HELIS = {
  heli_hc2:   { R: 4.4, n: 3, col: '#d8dcdf', stripe: RED, hull: [[-1.5, 0, 0.45], [-0.5, 0, 0.72], [0.9, 0.05, 0.85], [1.9, -0.1, 0.55]], boom: [[-5.4, 0.35, 0.12], [-1.3, 0.1, 0.32]], mast: 1.75, tr: 0.75, fin: 0.5, gear: 0.75, legs: [[-0.9, 1.05], [-0.9, -1.05], [1.6, 0]], glass: 0.5, bubble: 1, bare: 1 },
  heli_mi1:   { R: 7.17, n: 3, col: '#cfd5cf', stripe: '#3f7a5a', hull: [[-2.6, 0.1, 0.7], [-1.0, 0.1, 1.05], [0.9, 0, 1.1], [2.4, -0.1, 0.85], [3.1, -0.2, 0.5]], boom: [[-8.3, 0.75, 0.14], [-2.3, 0.35, 0.5]], mast: 2.2, tr: 1.25, fin: 1.1, gear: 0.85, legs: [[-1.0, 1.5], [-1.0, -1.5], [2.5, 0]], glass: 1.9, win: [-0.2, 1.7, 2], top: [-1.9, 0.6, 0.95, 0.5] },
  heli_mi2:   { R: 7.25, n: 3, col: '#eef0f1', stripe: RED, hull: [[-2.7, 0.1, 0.75], [-1.3, 0, 1.1], [1.5, 0, 1.12], [3.0, -0.15, 0.85], [3.7, -0.3, 0.5]], boom: [[-8.0, 0.75, 0.15], [-2.4, 0.35, 0.5]], mast: 2.55, tr: 1.35, fin: 1.2, gear: 0.8, legs: [[-1.3, 1.5], [-1.3, -1.5], [2.7, 0]], glass: 2.5, win: [-1.2, 2.1, 4], top: [-2.2, 1.3, 1.25, 0.62], jets: [1.35, 0.52, 0.36] },
  heli_mi8:   { R: 10.65, n: 5, col: '#eef0ee', stripe: BLUE, hull: [[-4.2, 0.15, 0.95], [-2.8, 0, 1.38], [4.2, 0, 1.4], [5.4, -0.1, 1.15], [6.0, -0.25, 0.75]], boom: [[-12.2, 1.0, 0.25], [-3.8, 0.5, 0.85]], mast: 3.3, tr: 1.95, fin: 2.0, gear: 0.9, legs: [[-1.9, 2.2], [-1.9, -2.2], [4.0, 0]], glass: 4.6, win: [-2.6, 3.4, 6], top: [-3.2, 2.6, 1.6, 0.8], jets: [2.75, 0.7, 0.5], tanks: 1 },
  heli_ec135: { R: 5.1, n: 4, col: '#f3f5f7', stripe: '#1f5fa8', hull: [[-1.7, 0.15, 0.62], [-0.6, 0, 0.95], [1.5, 0, 0.98], [2.6, -0.15, 0.7], [3.1, -0.3, 0.42]], boom: [[-6.0, 0.65, 0.18], [-1.5, 0.4, 0.42]], mast: 2.05, tr: 0.55, fan: 1, fin: 1.3, gear: 0.7, skid: [-1.5, 1.9, 1.05], glass: 1.6, win: [-0.7, 1.5, 2], top: [-1.6, 0.8, 1.0, 0.5], jets: [0.85, 0.36, 0.24] },
};
const scaleOf = m => 1 / (26 * Math.sqrt(m.R * 2 / 30));   // polí na 1 m, stejné pravidlo jako u letadel: malé stroje jsou v poměru větší
const tint = (hex, f) => { const n = parseInt(hex.slice(1), 16), q = v => Math.max(0, Math.min(255, Math.round(v * f))); return 'rgb(' + q(n >> 16) + ',' + q(n >> 8 & 255) + ',' + q(n & 255) + ')'; };

// Nakreslí vrtulník. pose = { x, y (osa rotoru na mapě v polích), gz (hladina v pixelech), z (výška letu v polích), hd, bk (náklon), pt (sklon), rpm (0–1), rot (úhel rotoru), shadow (hladina, na kterou padá stín) }.
export function heliArt(PW, id, pose) {
  const m = HELIS[id] || HELIS.heli_mi2, ctx = PW.ctx, k = scaleOf(m), ch = Math.cos(pose.hd), sh = Math.sin(pose.hd), rMax = Math.max(...m.hull.map(q => q[2]));
  const cb = Math.cos(pose.bk || 0), sb = Math.sin(pose.bk || 0), cp = Math.cos(pose.pt || 0), sp = Math.sin(pose.pt || 0), base = pose.gz + pose.z * 14 + (rMax + m.gear) * k * UP;
  const S = (a, l, u) => { const l1 = l * cb + u * sb, u1 = u * cb - l * sb, a1 = a * cp - u1 * sp, u2 = u1 * cp + a * sp, p = PW.P(pose.x + (a1 * ch - l1 * sh) * k, pose.y + (a1 * sh + l1 * ch) * k); return [p[0], p[1] - base - u2 * k * UP]; };
  const px = v => v * k * UNIT, poly = (pts, col) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
  const line = (p, q, col, w) => { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
  // rotační těleso: kruhy a tečny mezi nimi (jako u letadel); stín na břiše, světlo na hřbetě
  const path = (list, l, dy = 0) => {
    ctx.beginPath(); const c = list.map(q => [...S(q[0], l, q[1]), px(q[2])]); c.forEach(q => { ctx.moveTo(q[0] + q[2], q[1] + dy); ctx.arc(q[0], q[1] + dy, q[2], 0, 6.2832); });
    for (let i = 1; i < c.length; i++) { const [x0, y0, r0] = c[i - 1], [x1, y1, r1] = c[i], d = Math.hypot(x1 - x0, y1 - y0); if (d < 1e-3 || Math.abs(r1 - r0) >= d) continue; const an = Math.atan2(y1 - y0, x1 - x0), b = Math.acos((r0 - r1) / d), w = [[x0 + Math.cos(an + b) * r0, y0 + Math.sin(an + b) * r0], [x0 + Math.cos(an - b) * r0, y0 + Math.sin(an - b) * r0], [x1 + Math.cos(an - b) * r1, y1 + Math.sin(an - b) * r1], [x1 + Math.cos(an + b) * r1, y1 + Math.sin(an + b) * r1]];
      let A = 0; w.forEach((p, j) => { const n = w[(j + 1) % 4]; A += p[0] * n[1] - n[0] * p[1]; }); if (A < 0) w.reverse(); w.forEach((p, j) => j ? ctx.lineTo(p[0], p[1] + dy) : ctx.moveTo(p[0], p[1] + dy)); ctx.closePath(); }
  };
  const body = (list, l, col, inside) => { const R = px(Math.max(...list.map(q => q[2]))); path(list, l); ctx.fillStyle = tint(col, 0.7); ctx.fill(); ctx.save(); path(list, l); ctx.clip(); path(list, l, -R * 0.42); ctx.fillStyle = col; ctx.fill(); path(list, l, -R * 1.1); ctx.fillStyle = tint(col, 1.09); ctx.fill(); if (inside) inside(); ctx.restore(); };
  const near = ch - sh > 0 ? 1 : -1, nose = ch + sh > 0;   // která strana (l) a jestli příď je blíž k divákovi
  const rBlade = i => (pose.rot || 0) + i / m.n * 6.2832, rpm = pose.rpm || 0;
  // ---- stín ----
  { const q = pose.shadow || 0, off = pose.z * 5, G = (a, l) => { const p = PW.P(pose.x + (a * ch - l * sh) * k, pose.y + (a * sh + l * ch) * k); return [p[0] + off, p[1] - q + off]; }, al = Math.max(0.12, 0.32 - pose.z * 0.05), h = m.hull, a0 = h[0][0], a1 = h[h.length - 1][0] + 0.3, t0 = m.boom[0][0];
    poly([G(t0, 0.2), G(a0, rMax * 0.7), G(a0 * 0.4, rMax), G(a1 * 0.6, rMax), G(a1, 0.3), G(a1, -0.3), G(a1 * 0.6, -rMax), G(a0 * 0.4, -rMax), G(a0, -rMax * 0.7), G(t0, -0.2)], 'rgba(0,0,0,' + al.toFixed(2) + ')');
    if (rpm > 0.3) { const c = []; for (let i = 0; i < 20; i++) c.push(G(Math.cos(i / 20 * 6.2832) * m.R, Math.sin(i / 20 * 6.2832) * m.R)); poly(c, 'rgba(0,0,0,' + (al * 0.28 * rpm).toFixed(3) + ')'); }
    else for (let i = 0; i < m.n; i++) { const c = Math.cos(rBlade(i)), s = Math.sin(rBlade(i)); line(G(0, 0), G(c * m.R, s * m.R), 'rgba(0,0,0,' + (al * 0.7).toFixed(2) + ')', Math.max(0.5, px(0.4))); } }
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // ---- podvozek ----
  const gu = -(rMax + m.gear), leg = Math.max(0.4, px(0.17));
  const skids = s => { if (!m.skid) return; const [a0, a1, l] = m.skid; [a0 * 0.55, a1 * 0.6].forEach(a => line(S(a, s * l * 0.4, -rMax * 0.75), S(a, s * l, gu + 0.1), '#4a4f55', leg)); line(S(a0, s * l, gu + 0.1), S(a1, s * l, gu + 0.1), '#33373c', Math.max(0.6, px(0.18))); line(S(a1, s * l, gu + 0.1), S(a1 + 0.4, s * l, gu + 0.4), '#33373c', Math.max(0.6, px(0.18))); };
  const wheels = s => (m.legs || []).filter(q => Math.sign(q[1]) === s || !q[1] && s === near).forEach(([a, l]) => { const r = Math.max(0.3, m.gear * 0.38), w = S(a, l, gu + r); line(S(a + 0.3, l * 0.45, -rMax * 0.6), w, '#6d7278', leg); if (l) line(S(a, l * 0.4, -rMax * 0.85), w, '#6d7278', leg); ctx.beginPath(); ctx.arc(w[0], w[1], Math.max(0.55, px(r)), 0, 6.2832); ctx.fillStyle = '#24272b'; ctx.fill(); });
  // ---- ocas: nosník, kýlovka, vyrovnávací rotor ----
  const T = m.boom[0], tu = T[1] + m.fin * 0.8, ta = T[0] - m.fin * 0.35;
  const tailRotor = () => { const l = near * (m.fan ? 0.12 : 0.3), c = []; for (let i = 0; i < 12; i++) c.push(S(ta + Math.cos(i / 12 * 6.2832) * m.tr, l, tu + Math.sin(i / 12 * 6.2832) * m.tr)); if (m.fan) poly(c, '#4a525a'); else if (rpm > 0.15) poly(c, 'rgba(220,226,232,' + (0.35 * rpm).toFixed(2) + ')');
    const an = (pose.rot || 0) * 2.3; for (let i = 0; i < (m.fan ? 3 : 2); i++) { const t = an + i * (m.fan ? 1.05 : 1.571), c1 = Math.cos(t) * m.tr, s1 = Math.sin(t) * m.tr; line(S(ta + c1, l, tu + s1), S(ta - c1, l, tu - s1), rpm > 0.4 ? 'rgba(40,43,48,.45)' : '#3a3e44', Math.max(0.4, px(0.16))); } };
  const tail = () => {
    const f = m.fan ? [S(ta + m.tr + 0.55, 0, T[1] + 0.05), S(ta + 0.25, 0, tu + m.tr + 0.55), S(ta - m.tr * 0.9, 0, tu + m.tr + 0.55), S(ta - m.tr - 0.1, 0, tu - m.tr - 0.35), S(ta + 0.1, 0, tu - m.tr - 0.3)] : [S(T[0] + m.fin * 0.7, 0, T[1] + 0.05), S(ta + 0.25, 0, tu + 0.35), S(ta - 0.35, 0, tu + 0.35), S(T[0] - 0.15, 0, T[1] - 0.12)];
    body(m.boom, 0, m.bare ? '#9aa1a7' : m.col, () => { if (!m.bare) { const b = m.boom, y = (q, d) => S(q[0], near * q[2], q[1] + d); poly([y(b[0], 0.1), y(b[1], 0.14), y(b[1], -0.16), y(b[0], -0.1)], m.stripe); } });
    if (m.bare) for (let i = 0; i < 5; i++) { const a = T[0] + 0.5 + i * 0.75; line(S(a, 0, T[1] - 0.12), S(a + 0.4, 0, T[1] + 0.1), 'rgba(60,64,70,.55)', Math.max(0.3, px(0.08))); }
    const st = (s, c) => poly([S(T[0] + 1.9, 0, T[1]), S(T[0] + 1.6, s * m.fin * 1.15, T[1] + 0.05), S(T[0] + 1.0, s * m.fin * 1.15, T[1] + 0.05), S(T[0] + 1.0, 0, T[1])], c); st(-near, tint(m.col, 0.72)); poly(f, m.stripe); poly([f[1], f[2], [(f[2][0] * 2 + f[3][0]) / 3, (f[2][1] * 2 + f[3][1]) / 3], [(f[1][0] * 2 + f[0][0]) / 3, (f[1][1] * 2 + f[0][1]) / 3]], m.col); st(near, tint(m.col, 0.98)); tailRotor();
  };
  // ---- trup ----
  const glass = '#2c4257', shine = 'rgba(190,220,238,.55)', rAt = a => { const h = m.hull; for (let i = 1; i < h.length; i++) if (a <= h[i][0]) { const t = (a - h[i - 1][0]) / (h[i][0] - h[i - 1][0]); return [h[i - 1][1] + (h[i][1] - h[i - 1][1]) * t, h[i - 1][2] + (h[i][2] - h[i - 1][2]) * t]; } return [h[h.length - 1][1], h[h.length - 1][2]]; };
  const skin = (a, t, f = 1) => { const [u, r] = rAt(a); return S(a, near * Math.cos(t) * r * f, u + Math.sin(t) * r * f); };
  const side = (a0, a1, t0, t1, col) => { const n = 4, p = []; for (let i = 0; i <= n; i++) p.push(skin(a0 + (a1 - a0) * i / n, t0)); for (let i = n; i >= 0; i--) p.push(skin(a0 + (a1 - a0) * i / n, t1)); poly(p, col); };
  const hull = () => {
    const h = m.hull, a0 = h[0][0], a1 = h[h.length - 1][0], e = h[h.length - 1];
    body(h, 0, m.col, () => {
      side(a0, m.glass, -0.5, -0.2, m.stripe);
      if (m.win) { const [w0, w1, n] = m.win, d = (w1 - w0) / n; for (let i = 0; i < n; i++) { side(w0 + i * d + d * 0.16, w0 + i * d + d * 0.84, 0.04, 0.52, glass); side(w0 + i * d + d * 0.2, w0 + i * d + d * 0.5, 0.34, 0.5, shine); } }
      side(m.glass, a1, m.bubble ? -0.45 : -0.1, 1.0, glass); side(m.glass + (a1 - m.glass) * 0.12, m.glass + (a1 - m.glass) * 0.55, 0.45, 0.8, shine);
      if (nose) {   // čelní skla: svislé pásy přes příď, mezi nimi rám
        const c = (l, u, a) => S(a, l, u), r = e[2], gA = m.glass + (a1 - m.glass) * 0.45, [gu0, gr] = rAt(gA);
        [-1, 1].forEach(s => { poly([c(0.05 * s, gu0 + gr * 0.8, gA), c(gr * 0.72 * s, gu0 + gr * 0.62, gA), c(r * 1.25 * s, e[1] + r * 0.1, a1 - 0.1), c(0.05 * s, e[1] + r * 0.3, a1 + r * 0.8)], glass); poly([c(0.12 * s, gu0 + gr * 0.72, gA), c(gr * 0.4 * s, gu0 + gr * 0.66, gA), c(r * 0.6 * s, e[1] + r * 0.7, a1), c(0.12 * s, e[1] + r * 0.8, a1 + r * 0.3)], shine); });
        if (m.bubble || m.tanks) [-1, 1].forEach(s => poly([c(0.06 * s, e[1] + r * 0.1, a1 + r * 0.8), c(r * 1.1 * s, e[1] - r * 0.05, a1), c(r * 0.8 * s, e[1] - r * 0.75, a1), c(0.06 * s, e[1] - r * 0.7, a1 + r * 0.6)], '#3a5770'));
      }
      const d = m.win ? m.win[0] + (m.win[1] - m.win[0]) * (m.tanks ? 0.86 : 0.55) : null; if (d !== null) line(skin(d, 0.55), skin(d, -0.55), 'rgba(40,44,50,.45)', Math.max(0.3, px(0.07)));   // dveře
    });
    if (m.tanks) body([[-2.0, -0.7, 0.42], [1.6, -0.7, 0.42]], near * rMax * 0.98, '#cfd4d8');   // boční nádrž
  };
  const engine = () => {
    if (m.top) { const [a0, a1, u, r] = m.top; body([[a0, u - r * 0.35, r * 0.55], [(a0 + a1) / 2, u, r], [a1, u - r * 0.1, r * 0.8]], 0, '#d3d8dc'); }
    if (m.jets) { const [u, l, r] = [m.top[2], m.jets[1], m.jets[2]], a = m.jets[0]; [-near, near].forEach(s => { body([[a - 1.6, u, r], [a, u, r]], s * l, '#c3c9ce'); if (nose) { const p = S(a + 0.08, s * l, u); ctx.beginPath(); ctx.arc(p[0], p[1], px(r * 0.72), 0, 6.2832); ctx.fillStyle = '#23272c'; ctx.fill(); } }); }
    if (m.bare) body([[-1.1, 0.75, 0.32], [-0.2, 0.8, 0.36]], 0, '#6d7379');
  };
  skids(-near); wheels(-near);
  if (nose) { tail(); if (m.tanks) body([[-2.0, -0.7, 0.42], [1.6, -0.7, 0.42]], -near * rMax * 0.98, '#b9bfc4'); hull(); engine(); } else { hull(); engine(); tail(); }
  skids(near); wheels(near);
  if (pose.z > 0.03 && Math.sin((pose.rot || 0) * 0.35) > 0.6) { const p = S(-1, 0, -rMax - 0.05); ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(0.6, px(0.22)), 0, 6.2832); ctx.fillStyle = '#ff5340'; ctx.fill(); }   // červený maják pod trupem
  // ---- rotor ----
  line(S(0, 0, rMax * 0.9), S(0, 0, m.mast), '#5b6168', Math.max(0.6, px(0.24)));
  const cone = rpm > 0.3 ? 0.035 * m.R * rpm : -0.05 * m.R * (1 - rpm), tipAt = t => S(Math.cos(t) * m.R, Math.sin(t) * m.R, m.mast + cone);
  if (rpm > 0.2) { const c = []; for (let i = 0; i < 28; i++) c.push(tipAt(i / 28 * 6.2832)); poly(c, 'rgba(214,222,228,' + (0.2 * rpm).toFixed(3) + ')'); ctx.beginPath(); c.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.lineWidth = Math.max(0.35, px(0.16)); ctx.strokeStyle = 'rgba(70,76,82,' + (0.4 * rpm).toFixed(2) + ')'; ctx.stroke(); }
  for (let i = 0; i < m.n; i++) { const t = rBlade(i), w = m.R * 0.034 + 0.08, c = Math.cos(t), s = Math.sin(t), q = tipAt(t), r0 = m.R * 0.1, b = (r, d, u) => S(c * r - s * d, s * r + c * d, u); poly([b(r0, w, m.mast), b(m.R, w, m.mast + cone), b(m.R, -w, m.mast + cone), b(r0, -w, m.mast)], 'rgba(48,52,58,' + (0.95 - 0.45 * rpm).toFixed(2) + ')'); if (rpm < 0.4) { ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(0.35, px(0.2)), 0, 6.2832); ctx.fillStyle = '#e3b93c'; ctx.fill(); } }
  { const p = S(0, 0, m.mast + 0.05); ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(0.8, px(0.38)), 0, 6.2832); ctx.fillStyle = '#4a4f55'; ctx.fill(); }
  ctx.restore();
}

// ---- heliport ----
const PAD_R = 0.42;
// Plocha (podklad v mezipaměti): tráva, beton, dvě přistávací plochy s kruhem a písmenem H. Zasahuje jen do vlastních polí 2×2.
export function heliportGround(PW, ox, oy, lod) {
  const ctx = PW.ctx, P = (x, y) => PW.P(ox + x, oy + y), F = (pts, col) => { ctx.beginPath(); pts.forEach((p, i) => { const q = P(p[0], p[1]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); }, R = (x0, y0, x1, y1, col) => F([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], col);
  const ring = (x, y, r) => { const l = []; for (let i = 0; i < 24; i++) l.push([x + Math.cos(i / 24 * 6.2832) * r, y + Math.sin(i / 24 * 6.2832) * r]); return l; };
  R(0, 0, 2, 2, '#6f9a4e'); R(0.03, 0.05, 1.97, 1.95, '#85898a'); R(0.06, 0.08, 1.94, 1.92, '#a4a8a8');
  if (!lod) [0.5, 1, 1.5].forEach(v => { PW.line(P(v, 0.08), P(v, 1.92), 'rgba(0,0,0,.1)', 0.5); if (v > 0.6) PW.line(P(0.06, v), P(1.94, v), 'rgba(0,0,0,.1)', 0.5); });   // spáry betonu
  PADS.forEach(([x, y]) => {
    PW.line(P(x, 0.78), P(x, y), '#e8bc3a', 0.8); F(ring(x, y, PAD_R + 0.02), '#6c7276'); F(ring(x, y, PAD_R), '#f2f2ea'); F(ring(x, y, PAD_R - 0.045), '#5b6166');
    [[-0.13, -0.17, -0.07, 0.17], [0.07, -0.17, 0.13, 0.17], [-0.08, -0.03, 0.08, 0.03]].forEach(q => R(x + q[0], y + q[1], x + q[2], y + q[3], '#f2f2ea'));
    if (!lod) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + 0.39, q = P(x + Math.cos(a) * (PAD_R + 0.045), y + Math.sin(a) * (PAD_R + 0.045)); PW.circle(q[0], q[1], 0.55, '#ffe27a'); }   // světla po obvodu
  });
}
// Hangár se dvěma vraty, uprostřed kabina řízení s ochozem, větrný rukáv. Stojí celý v zadní řadě (y 0–0,75), takže nezakryje vrtulníky na plochách.
export function heliportBuildings(PW, ox, oy, t = 0) {
  const { P, box, wallL, wallR, line, circle, ctx } = PW, x = ox + 0.08, y = oy + 0.1, W = 1.84, D = 0.62, H = 8.5, at = (a, b, z) => { const p = P(ox + a, oy + b); return [p[0], p[1] - z]; }, quad = (pts, col) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
  box(x, y, W, D, 0, H, '#d9d4c6', '#8b9298'); wallL(x, y, W, D, 0, 1, H - 1.5, H - 0.5, '#c23a2e'); wallR(x, y, W, D, 0, 1, H - 1.5, H - 0.5, '#a5312a');
  PADS.forEach(([a]) => { const u0 = (a - 0.37 - 0.08) / W, u1 = (a + 0.37 - 0.08) / W; wallL(x, y, W, D, u0, u1, 0, 6.3, '#262b31'); wallL(x, y, W, D, u0, u0 + 0.075, 0, 6.3, '#7d868f'); wallL(x, y, W, D, u1 - 0.075, u1, 0, 6.3, '#7d868f'); [0.025, 0.05].forEach(d => { wallL(x, y, W, D, u0 + d, u0 + d + 0.006, 0, 6.3, '#5b636b'); wallL(x, y, W, D, u1 - d - 0.006, u1 - d, 0, 6.3, '#5b636b'); }); });
  wallL(x, y, W, D, 0.462, 0.538, 0, 4.8, '#6a4a30'); [0.18, 0.56].forEach(v => wallR(x, y, W, D, v, v + 0.26, 3, 5.6, '#5b8aa6'));
  box(ox + 0.32, oy + 0.24, 0.3, 0.24, H, 1.5, '#b6babd');   // větrání
  box(ox + 0.8, oy + 0.2, 0.42, 0.4, H, 5.2, '#e9e5da', '#c23a2e'); wallL(ox + 0.8, oy + 0.2, 0.42, 0.4, 0.06, 0.94, H + 1.6, H + 4.5, '#5b9ab8'); wallR(ox + 0.8, oy + 0.2, 0.42, 0.4, 0.06, 0.94, H + 1.6, H + 4.5, '#47809c'); [0.35, 0.65].forEach(u => wallL(ox + 0.8, oy + 0.2, 0.42, 0.4, u - 0.02, u + 0.02, H + 1.6, H + 4.5, '#e9e5da'));
  { const p = at(1.0, 0.3, H + 5.2), q = [p[0], p[1] - 6]; line(p, q, '#d8d8d4', 0.6); circle(q[0], q[1], (t * 1.1) % 1 < 0.3 ? 1.3 : 0.7, '#ff4a3a'); }
  { const p = at(1.72, 0.3, H), q = [p[0], p[1] - 7], s = Math.sin(t * 2.2) * 1.1; line(p, q, '#e4e4e0', 0.8); [['#e2562c', 0, 2.8], ['#f4f0e6', 2.8, 5], ['#e2562c', 5, 7.2]].forEach(([c, a, b]) => { const f = v => q[1] + 1.1 + v * 0.18 + s * v / 8; quad([[q[0] + a, f(a) - 1.4 + a * 0.1], [q[0] + b, f(b) - 1.4 + b * 0.1], [q[0] + b, f(b) + 1.4 - b * 0.1], [q[0] + a, f(a) + 1.4 - a * 0.1]], c); }); }
}
