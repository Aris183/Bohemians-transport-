// Kresba letišť a letadel. Nic nemění, jen kreslí; kreslicí funkce (P, box, …) dostane od renderer.js jako první parametr (PW).
// Letadla jsou malé prostorové modely v metrech (a = dopředu, l = doprava, u = nahoru) promítnuté stejně jako mapa. Proto se otáčejí plynule do všech směrů a naklánějí se v zatáčkách.
import { LAYOUT, pavedRects } from './air.js';
import { snowOn } from './seasons.js';

const UNIT = 22.627, UP = 19.6;   // kolik pixelů mapy má 1 pole ve vodorovném směru (poloměr kružnice) a ve svislém
// Délka a rozpětí (m) jsou skutečné (cs.wikipedia.org, 22. 12. 2026), ostatní tvary jsou od oka podle typu letadla; u Ae-45, L-200, An-2 a Cessny jsou odhad i rozměry.
// L délka, S rozpětí, r poloměr trupu; wing: at = náběžná hrana u trupu (část délky od přídě), c0/c1 = hloubka křídla u trupu a na konci, sw = šíp ve stupních, u = výška křídla (násobek r), dih = vzepětí;
// eng: motory [vzdálenost od osy, posun dopředu od náběžné hrany, délka, poloměr], jet = proudové, rear = u zádě; tail: rozpětí a hloubka vodorovných ploch, T = nahoře na kýlovce; twin = dvě kýlovky na koncích vodorovných ploch; fin = výška kýlovky; pitch = sklon na zemi (ostruhové podvozky).
const RED = '#c23a2e', BLUE = '#2a62a8', PROP = { prop: 1 };
export const PLANES = {
  plane_a10:     { L: 10.14, S: 14.17, r: 0.75, col: '#ddd6b8', wingCol: '#d2c9a4', stripe: RED, fin: 1.7, finC: 1.5, tail: [4.4, 1.4], pitch: 0.17, gear: 1.0, wing: { at: 0.24, c0: 1.9, c1: 1.8, sw: 0, u: -0.8, dih: 0.03 }, bi: 2.0, nose: PROP },
  plane_goliath: { L: 14.33, S: 26.5, r: 1.05, col: '#cfc9ab', wingCol: '#c6bf9b', stripe: '#2f6a4a', fin: 2.4, finC: 2.2, tail: [6.6, 1.9], pitch: 0.14, gear: 1.2, wing: { at: 0.25, c0: 3.0, c1: 2.9, sw: 0, u: -0.75, dih: 0.0 }, bi: 2.9, eng: [[2.6, 0.5, 2.6, 0.5]], prop: 1 },
  plane_f7:      { L: 14.5, S: 21.72, r: 1.0, col: '#c9ced4', wingCol: '#a8794a', stripe: RED, fin: 1.9, finC: 2.0, tail: [6.0, 1.8], pitch: 0.16, gear: 1.1, wing: { at: 0.2, c0: 3.7, c1: 2.4, sw: 3, u: 1.0, dih: 0.0 }, high: 1, eng: [[2.9, 0.3, 1.8, 0.48]], prop: 1, engU: -1.5, nose: PROP },
  plane_dc3:     { L: 19.7, S: 29, r: 1.3, col: '#d6dade', wingCol: '#bfc5cc', stripe: BLUE, fin: 3.0, finC: 3.4, tail: [8.6, 2.4], pitch: 0.16, gear: 1.1, wing: { at: 0.27, c0: 4.6, c1: 1.6, sw: 10, u: -0.7, dih: 0.09 }, eng: [[2.95, 1.4, 3.4, 0.7]], prop: 1 },
  plane_il12:    { L: 21.3, S: 31.7, r: 1.45, col: '#dadde0', wingCol: '#c2c7cd', stripe: '#3f7a5a', fin: 3.6, finC: 3.6, tail: [9.6, 2.4], pitch: 0, gear: 1.4, wing: { at: 0.31, c0: 4.6, c1: 1.6, sw: 5, u: -0.7, dih: 0.08 }, eng: [[3.3, 1.6, 4.4, 0.75]], prop: 1 },
  plane_il14:    { L: 22.31, S: 31.7, r: 1.45, col: '#eceef0', wingCol: '#c6cbd1', stripe: BLUE, fin: 4.0, finC: 4.0, tail: [9.8, 2.5], pitch: 0, gear: 1.4, wing: { at: 0.31, c0: 4.7, c1: 1.7, sw: 5, u: -0.7, dih: 0.08 }, eng: [[3.3, 1.6, 4.6, 0.75]], prop: 1 },
  plane_ae45:    { L: 7.77, S: 12.25, r: 0.62, col: '#e8e4da', wingCol: '#d3cfc4', stripe: RED, fin: 1.3, finC: 1.4, tail: [4.0, 1.0], pitch: 0.12, gear: 0.7, wing: { at: 0.3, c0: 1.9, c1: 0.9, sw: 5, u: -0.6, dih: 0.1 }, eng: [[1.6, 0.9, 1.7, 0.34]], prop: 1 },
  plane_l200:    { L: 8.61, S: 12.31, r: 0.66, col: '#f0f1f2', wingCol: '#cfd4da', stripe: BLUE, fin: 1.0, finC: 1.4, twin: 1, tail: [4.4, 1.1], pitch: 0, gear: 0.75, wing: { at: 0.32, c0: 2.0, c1: 1.0, sw: 4, u: -0.6, dih: 0.1 }, eng: [[1.7, 0.9, 1.9, 0.36]], prop: 1 },
  plane_an2:     { L: 12.74, S: 18.18, r: 1.05, col: '#d9d2a8', wingCol: '#cdc598', stripe: '#3f7a5a', fin: 2.2, finC: 2.4, tail: [6.8, 1.8], pitch: 0.18, gear: 1.0, wing: { at: 0.22, c0: 2.4, c1: 2.3, sw: 0, u: -0.8, dih: 0.03 }, bi: 2.4, nose: PROP },
  plane_l410:    { L: 14.42, S: 19.98, r: 1.0, col: '#f3f4f5', wingCol: '#c9ced4', stripe: RED, fin: 3.0, finC: 2.6, tail: [6.7, 1.7], pitch: 0, gear: 0.7, wing: { at: 0.3, c0: 2.5, c1: 1.3, sw: 1, u: 0.9, dih: 0.03 }, high: 1, eng: [[2.6, 1.3, 2.9, 0.42]], prop: 1, engU: 0.3 },
  plane_c208:    { L: 12.67, S: 15.88, r: 0.85, col: '#f4f5f6', wingCol: '#d2d7dc', stripe: BLUE, fin: 2.3, finC: 2.0, tail: [6.2, 1.5], pitch: 0, gear: 0.9, wing: { at: 0.3, c0: 2.0, c1: 1.3, sw: 1, u: 1.0, dih: 0.03 }, high: 1, nose: PROP },
  plane_l410ng:  { L: 14.42, S: 19.98, r: 1.0, col: '#f5f7f8', wingCol: '#c9ced4', stripe: BLUE, fin: 3.0, finC: 2.6, tail: [6.7, 1.7], pitch: 0, gear: 0.7, wing: { at: 0.32, c0: 2.5, c1: 1.3, sw: 1, u: 0.9, dih: 0.03 }, high: 1, eng: [[2.6, 1.4, 3.1, 0.45]], prop: 1, engU: 0.3, tailCol: BLUE },
  plane_il18:    { L: 35.9, S: 37.42, r: 1.95, col: '#eef0f2', wingCol: '#c3c9cf', stripe: RED, fin: 5.6, finC: 5.4, tail: [11.8, 3.2], pitch: 0, gear: 1.9, wing: { at: 0.35, c0: 5.6, c1: 2.0, sw: 6, u: -0.65, dih: 0.05 }, eng: [[4.4, 2.4, 5.4, 0.8], [9.0, 2.4, 4.8, 0.75]], prop: 1 },
  plane_il62:    { L: 53.12, S: 43.2, r: 2.3, col: '#f1f3f5', wingCol: '#c2c8cf', stripe: RED, fin: 6.4, finC: 7.4, finSw: 5, tail: [12.4, 3.8, 1], pitch: 0, gear: 2.0, wing: { at: 0.36, c0: 9.4, c1: 2.8, sw: 35, u: -0.7, dih: 0.03 }, rear: [[3.4, 6.2, 0.95, 2]] },
  plane_tu134:   { L: 37.1, S: 29, r: 1.7, col: '#f1f3f5', wingCol: '#c2c8cf', stripe: RED, fin: 5.0, finC: 5.8, finSw: 4, tail: [10.6, 3.2, 1], pitch: 0, gear: 1.8, wing: { at: 0.4, c0: 7.0, c1: 2.2, sw: 35, u: -0.7, dih: -0.03 }, rear: [[2.6, 5.0, 0.95, 1]], glassNose: 1 },
  plane_a310:    { L: 46.66, S: 43.9, r: 2.95, col: '#f4f6f8', wingCol: '#c6ccd3', stripe: BLUE, fin: 8.0, finC: 7.8, finSw: 5, tail: [16.2, 5.0], pitch: 0, gear: 2.6, wing: { at: 0.33, c0: 9.6, c1: 2.6, sw: 28, u: -0.65, dih: 0.1 }, eng: [[7.9, 2.6, 5.4, 1.5]], jet: 1, tailCol: RED },
  plane_b737:    { L: 31.0, S: 28.9, r: 2.1, col: '#f4f6f8', wingCol: '#c6ccd3', stripe: BLUE, fin: 6.4, finC: 5.4, finSw: 4, tail: [12.4, 3.6], pitch: 0, gear: 1.7, wing: { at: 0.33, c0: 6.6, c1: 1.8, sw: 25, u: -0.65, dih: 0.1 }, eng: [[4.9, 2.4, 3.6, 1.1]], jet: 1, tailCol: BLUE },
  plane_a320:    { L: 37.57, S: 34.1, r: 2.2, col: '#f6f8fa', wingCol: '#c9cfd6', stripe: RED, fin: 6.4, finC: 5.8, finSw: 4, tail: [12.6, 3.8], pitch: 0, gear: 2.0, wing: { at: 0.34, c0: 7.0, c1: 1.8, sw: 25, u: -0.65, dih: 0.09, let: 1.6 }, eng: [[5.8, 2.6, 4.2, 1.2]], jet: 1, tailCol: RED },
};
const scaleOf = m => 1 / (26 * Math.sqrt(Math.max(m.L, m.S) / 30));   // polí na 1 m; malá letadla jsou v poměru trochu větší, aby byla vidět
const tint = (hex, f) => { const n = parseInt(hex.slice(1), 16), q = v => Math.max(0, Math.min(255, Math.round(v * f))); return 'rgb(' + q(n >> 16) + ',' + q(n >> 8 & 255) + ',' + q(n & 255) + ')'; };

// Nakreslí letadlo. pose = { x, y (střed na mapě v polích), gz (hladina letiště nebo terénu v pixelech), z (výška letu v polích hry), hd, bk (náklon), pt (sklon), run (vrtule se točí), t (čas) }.
export function planeArt(PW, id, pose) {
  const m = PLANES[id] || PLANES.plane_dc3, ctx = PW.ctx, k = scaleOf(m), H = m.L / 2, ch = Math.cos(pose.hd), sh = Math.sin(pose.hd), low = pose.z < 0.25;
  const pt = (pose.pt || 0) + (m.pitch || 0) * Math.max(0, 1 - pose.z / 0.12), bk = pose.bk || 0, cb = Math.cos(bk), sb = Math.sin(bk), cp = Math.cos(pt), sp = Math.sin(pt), base = pose.gz + pose.z * 14 + (m.r + m.gear) * k * UP;
  const S = (a, l, u) => {   // bod modelu → obrazovka
    const l1 = l * cb + u * sb, u1 = u * cb - l * sb, a1 = a * cp - u1 * sp, u2 = u1 * cp + a * sp, p = PW.P(pose.x + (a1 * ch - l1 * sh) * k, pose.y + (a1 * sh + l1 * ch) * k); return [p[0], p[1] - base - u2 * k * UP];
  };
  const poly = (pts, col) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
  const px = v => v * k * UNIT;   // metry → pixely (koule se promítne jako kruh)
  // Rotační těleso podél osy a: body [a, u, poloměr]; obrys = kruhy a spojnice mezi nimi.
  const bodyPath = (list, l, dx = 0, dy = 0, f = 1) => {
    ctx.beginPath(); const c = list.map(q => [...S(q[0], l, q[1]), px(q[2]) * f]);
    c.forEach(q => { ctx.moveTo(q[0] + dx + q[2], q[1] + dy); ctx.arc(q[0] + dx, q[1] + dy, q[2], 0, 6.2832); });
    for (let i = 1; i < c.length; i++) { const [x0, y0, r0] = c[i - 1], [x1, y1, r1] = c[i], d = Math.hypot(x1 - x0, y1 - y0); if (d < 1e-3 || Math.abs(r1 - r0) >= d) continue; const an = Math.atan2(y1 - y0, x1 - x0), b = Math.acos((r0 - r1) / d), w = [[x0 + Math.cos(an + b) * r0, y0 + Math.sin(an + b) * r0], [x0 + Math.cos(an - b) * r0, y0 + Math.sin(an - b) * r0], [x1 + Math.cos(an - b) * r1, y1 + Math.sin(an - b) * r1], [x1 + Math.cos(an + b) * r1, y1 + Math.sin(an + b) * r1]]; let A = 0; w.forEach((p, j) => { const n = w[(j + 1) % 4]; A += p[0] * n[1] - n[0] * p[1]; }); if (A < 0) w.reverse();   // stejný směr jako kruhy, jinak by v obrysu vznikly díry
      w.forEach((p, j) => j ? ctx.lineTo(p[0] + dx, p[1] + dy) : ctx.moveTo(p[0] + dx, p[1] + dy)); ctx.closePath(); }
    return c;
  };
  const body = (list, l, col) => {   // těleso se stínovaným břichem a světlým hřbetem
    const R = px(Math.max(...list.map(q => q[2]))); bodyPath(list, l); ctx.fillStyle = tint(col, 0.74); ctx.fill(); ctx.save(); bodyPath(list, l); ctx.clip(); bodyPath(list, l, 0, -R * 0.42); ctx.fillStyle = col; ctx.fill(); bodyPath(list, l, 0, -R * 1.05); ctx.fillStyle = tint(col, 1.08); ctx.fill(); return () => ctx.restore();
  };
  // ---- stín na zemi ----
  const w = m.wing, W = m.S / 2, ta = a => Math.tan(a * Math.PI / 180), le = H - w.at * m.L, wu = w.u * m.r;
  { const q = pose.shadow || 0, off = pose.z * 5, G = (a, l) => { const p = PW.P(pose.x + (a * ch - l * sh) * k, pose.y + (a * sh + l * ch) * k); return [p[0] + off, p[1] - q + off]; };
    ctx.beginPath(); const add = pts => { let A = 0; pts.forEach((p, i) => { const n = pts[(i + 1) % pts.length]; A += p[0] * n[1] - n[0] * p[1]; }); (A < 0 ? pts.slice().reverse() : pts).forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); };
    const r = m.r; add([G(H, 0), G(H * 0.85, r), G(-H * 0.4, r), G(-H, 0.2), G(-H, -0.2), G(-H * 0.4, -r), G(H * 0.85, -r)]);
    [1, -1].forEach(s => { add([G(le, 0), G(le - W * ta(w.sw), s * W), G(le - W * ta(w.sw) - w.c1, s * W), G(le - w.c0, 0)]); const t = m.tail; add([G(-H + t[1] + 0.6, 0), G(-H + t[1] * 0.6, s * t[0] / 2), G(-H, s * t[0] / 2), G(-H + 0.3, 0)]); });
    ctx.fillStyle = 'rgba(0,0,0,' + Math.max(0.12, 0.34 - pose.z * 0.05).toFixed(2) + ')'; ctx.fill(); }
  // ---- díly ----
  const near = (ch - sh) > 0 ? 1 : -1, nose = ch + sh > 0;   // která strana (l) a jestli příď je blíž k divákovi
  const wing = (s, u, c = m.wingCol) => {
    const root = m.high || m.bi && u > 0 ? 0 : m.r * 0.6, tipU = u + W * w.dih, a1 = le - W * ta(w.sw), pts = [S(le, s * root, u), S(a1, s * W, tipU), S(a1 - w.c1, s * W, tipU), S(le - w.c0, s * root, u)], th = Math.max(0.5, px(0.28));
    poly(pts.map(p => [p[0], p[1] + th]), tint(c, 0.6)); poly(pts, tint(c, s === near ? 1.04 : 0.97));
    const fl = f => [S(le - w.c0 * f, s * root, u), S(a1 - w.c1 * f, s * W, tipU)], e = fl(0.74), g = fl(1); poly([e[0], e[1], g[1], g[0]], tint(c, 0.84));   // klapky
    if (w.let) { const q = S(a1 - 0.3, s * W, tipU), q2 = S(a1 - w.c1, s * W, tipU), q3 = S(a1 - w.c1 - 0.5, s * (W + 0.2), tipU + w.let); poly([q, q2, q3], m.tailCol || m.stripe); }
    if (pose.z > 0.05 || m.L > 25) { const q = S(a1 - 0.2, s * W, tipU); ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(0.35, px(0.3)), 0, 6.2832); ctx.fillStyle = s > 0 ? '#3fe06a' : '#ff5a4a'; ctx.fill(); }   // poziční světla: vpravo zelené, vlevo červené
  };
  const prop = (a, l, u, R) => {
    const pts = [], n = 14; for (let i = 0; i < n; i++) { const t = i / n * 6.2832; pts.push(S(a, l + Math.cos(t) * R, u + Math.sin(t) * R)); }
    if (pose.run) { poly(pts, 'rgba(225,230,235,.34)'); ctx.lineWidth = Math.max(0.3, px(0.12)); ctx.strokeStyle = 'rgba(60,62,66,.35)'; ctx.stroke(); }
    const t0 = pose.run ? (pose.t || 0) * 23 : 0.6; for (let i = 0; i < 2; i++) { const t = t0 + i * Math.PI / 2, p = S(a, l + Math.cos(t) * R, u + Math.sin(t) * R), q = S(a, l - Math.cos(t) * R, u - Math.sin(t) * R); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.strokeStyle = pose.run ? 'rgba(40,42,46,.4)' : '#3a3c40'; ctx.lineWidth = Math.max(0.45, px(0.24)); ctx.stroke(); if (m.L < 16) break; }
  };
  const engines = s => (m.eng || []).forEach(([l, fwd, len, r]) => {
    const a = le - l * ta(w.sw) + fwd, u = m.high ? m.engU + wu * 0.4 : wu + l * w.dih + (m.jet ? -r * 1.05 : m.bi ? 1.3 : 0.1), c = m.jet ? '#dfe3e8' : m.bi || m.high ? '#6f757c' : m.wingCol;
    body(m.jet ? [[a - len, u, r * 0.62], [a - len * 0.45, u, r], [a - 0.3, u, r]] : [[a - len, u, r * 0.35], [a - len * 0.55, u, r * 0.85], [a - r, u, r]], s * l, c)();
    if (m.jet) disc(a - 0.2, s * l, u, r * 0.86, '#2b2f35'); else prop(a + 0.15, s * l, u, Math.min(r * 2.6, l - m.r * 0.9 > 0.5 ? r * 2.6 : r * 2));
  });
  const disc = (a, l, u, R, col) => { if (!nose) return; const pts = []; for (let i = 0; i < 12; i++) { const t = i / 12 * 6.2832; pts.push(S(a, l + Math.cos(t) * R, u + Math.sin(t) * R)); } poly(pts, col); };
  const rearEng = s => (m.rear || []).forEach(([l, len, r, n]) => { for (let i = 0; i < n; i++) { const q = s * (l + (s === near ? i : n - 1 - i) * r * 1.75), a = -H + m.L * 0.25; body([[a - len, 0.35 * m.r, r * 0.7], [a - len * 0.4, 0.35 * m.r, r], [a, 0.35 * m.r, r]], q, '#d5dae0')(); disc(a + 0.1, q, 0.35 * m.r, r * 0.8, '#2b2f35'); } });
  const tailU = m.tail[2] ? m.r * 0.6 + m.fin : m.r * 0.35, fs = m.finSw || m.fin * 0.35;
  const plane = s => { const [b, c] = m.tail, a = m.tail[2] ? -H + m.finC * 0.62 - fs * 0.55 : -H + c + 0.5, q = m.jet || m.rear ? b * 0.25 : b * 0.06, pts = [S(a, 0, tailU), S(a - q, s * b / 2, tailU), S(a - q - c * 0.5, s * b / 2, tailU), S(a - c, 0, tailU)]; poly(pts.map(p => [p[0], p[1] + Math.max(0.35, px(0.18))]), tint(m.wingCol, 0.6)); poly(pts, tint(m.wingCol, s === near ? 1.03 : 0.95)); };
  const fin = (l = 0) => { const u0 = m.r * 0.45, u1 = m.r * 0.6 + m.fin, a = -H + m.finC + 0.3; const pts = [S(a, l, u0), S(a - fs, l, u1), S(a - fs - m.finC * 0.5, l, u1), S(-H + 0.1, l, u0)]; poly(pts, tint(m.tailCol || m.col, near > 0 ? 0.92 : 0.82)); const f = t => t * (u1 - u0) + u0; if (!m.tailCol) { const e = t => S(a - fs * t, l, f(t)), g = t => S(-H + 0.1 + (a - fs - m.finC * 0.5 - (-H + 0.1)) * t, l, f(t)); poly([e(0.55), e(0.85), g(0.85), g(0.55)], m.stripe); } };
  const tail = () => { if (m.twin) { const l = near * m.tail[0] * 0.46; plane(-near); fin(-l); plane(near); fin(l); } else if (m.tail[2]) { fin(); plane(-near); plane(near); } else { plane(-near); fin(); plane(near); } };
  const gear = () => { if (!low) return; const g = -(m.r + m.gear), R = Math.max(0.42, m.gear * 0.33), leg = (a, l) => { const p = S(a, l, -m.r * 0.6), q = S(a, l, g + R); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.strokeStyle = '#6d7278'; ctx.lineWidth = Math.max(0.4, px(0.22)); ctx.stroke(); ctx.beginPath(); ctx.arc(q[0], q[1], Math.max(0.5, px(R)), 0, 6.2832); ctx.fillStyle = '#24272b'; ctx.fill(); };
    const main = le - w.c0 * (m.pitch ? 0.25 : 0.7), l = Math.max(m.r * 1.3, m.eng && !m.jet ? m.eng[0][0] : m.S * 0.09); leg(main, -near * l); leg(main, near * l); if (!m.pitch) leg(H * 0.8, 0); };
  const fuselage = () => {
    const r = m.r, old = m.L < 15, done = body(old ? [[-H + 0.2, r * 0.4, r * 0.25], [-H * 0.3, 0.05, r * 0.85], [H * 0.55, 0, r], [H - r * 0.6, -0.05, r * 0.72]] : [[-H + 0.25, r * 0.5, r * 0.16], [-H + m.L * 0.24, r * 0.06, r * 0.94], [H * 0.62, 0, r], [H - r * 1.5, -r * 0.07, r * 0.8], [H - r * 0.45, -r * 0.2, r * 0.42]], 0, m.col);
    const sd = near, side = (a0, a1, t0, t1, col) => { const q = (a, t) => S(a, sd * Math.cos(t) * r * 1.0, Math.sin(t) * r); poly([q(a0, t0), q(a1, t0), q(a1, t1), q(a0, t1)], col); };   // pruh na boku trupu
    side(-H * 0.85, H * 0.9, -0.12, 0.12, m.stripe);
    const n = old ? 4 : Math.round(m.L / 2.2), a0 = -H * 0.45, a1 = H * 0.66, d = (a1 - a0) / n; for (let i = 0; i < n; i++) side(a0 + i * d + d * 0.22, a0 + i * d + d * 0.75, 0.24, 0.52, '#33475a');
    if (nose) { const a = H - r * (old ? 1.7 : 1.45), q = (t, da, u) => S(a + da, Math.sin(t) * r * 0.74, u * r); poly([q(-0.9, -0.35 * r, 0.62), q(0, 0, 0.78), q(0.9, -0.35 * r, 0.62), q(0.8, 0.25 * r, 0.26), q(0, 0.55 * r, 0.3), q(-0.8, 0.25 * r, 0.26)], '#26364a'); }
    else side(H * 0.8, H * 0.9, 0.3, 0.75, '#26364a');
    if (m.glassNose && nose) disc(H - r * 0.35, 0, -r * 0.2, r * 0.34, '#5a7f9e');
    done(); if (old && m.nose) disc(H - r * 0.3, 0, 0, r * 0.6, '#4a4e54');
  };
  const struts = s => { const u1 = wu + m.bi; [0.4, 0.78].forEach(q => [0.15, 0.8].forEach(c => { const p = S(le - w.c0 * c, s * W * q, wu + W * q * w.dih), e = S(le - w.c0 * c, s * W * q, u1 + W * q * w.dih); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(e[0], e[1]); ctx.strokeStyle = '#6b563c'; ctx.lineWidth = Math.max(0.35, px(0.14)); ctx.stroke(); })); };
  // ---- pořadí odzadu dopředu ----
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  gear(); if (nose) { tail(); rearEng(-near); }
  if (m.high) { engines(-near); fuselage(); engines(near); wing(-near, wu); wing(near, wu); }
  else { if (m.jet) engines(-near); wing(-near, wu); if (!m.jet) engines(-near); if (m.bi) struts(-near); if (!nose) rearEng(-near); fuselage(); if (m.jet) engines(near); wing(near, wu); if (!m.jet) engines(near); if (m.bi) { struts(near); wing(-near, wu + m.bi); wing(near, wu + m.bi); } }
  if (m.nose) prop(H + 0.1, 0, 0, m.r * 1.75);
  if (nose) rearEng(near); else { rearEng(near); tail(); }
  ctx.restore();
}

// ---- letiště ----
const RUN = { grass: '#8aa65c', grassEdge: '#7c9a50', field: '#6f9a4e', field2: '#699349' };
// Plochy letiště (podklad v mezipaměti): tráva, dráha, pojezdová dráha, stání a jejich značení. Zasahuje jen do vlastních polí.
export function airportGround(PW, ox, oy, big, lod) {
  const L = big ? LAYOUT.big : LAYOUT.small, ctx = PW.ctx, P = PW.P, F = (x0, y0, x1, y1, col) => { const q = [P(ox + x0, oy + y0), P(ox + x1, oy + y0), P(ox + x1, oy + y1), P(ox + x0, oy + y1)]; ctx.beginPath(); q.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
  const ln = (x0, y0, x1, y1, col, w) => PW.line(P(ox + x0, oy + y0), P(ox + x1, oy + y1), col, w);
  F(0, 0, L.w, L.h, snowOn(RUN.field, 0.95)); for (let i = 0; i < L.w * 2; i += 2) F(i / 2, 0, i / 2 + 0.5, L.h, snowOn(RUN.field2, 0.95));   // posekaná tráva v pruzích
  const pave = big ? '#a4a7a8' : '#a99b78', rim = big ? '#8b8f90' : '#94875f';
  pavedRects(L).forEach(r => F(r[0] - 0.05, r[1] - 0.05, r[2] + 0.05, r[3] + 0.05, rim)); pavedRects(L).forEach(r => F(r[0], r[1], r[2], r[3], pave));
  F(L.x0 - 0.06, L.rwY - L.rwH - 0.06, L.x1 + 0.06, L.rwY + L.rwH + 0.06, big ? '#8d9091' : snowOn(RUN.grassEdge, 0.8)); F(L.x0, L.rwY - L.rwH, L.x1, L.rwY + L.rwH, big ? '#565b62' : snowOn(RUN.grass, 0.55));
  if (big) {
    if (!lod) for (let x = 1; x < L.x1; x++) ln(x, L.rwY - L.rwH, x, L.rwY + L.rwH, 'rgba(0,0,0,.12)', 0.6);   // spáry betonových desek
    for (let x = L.x0 + 0.75; x < L.x1 - 0.7; x += 0.7) F(x, L.rwY - 0.022, x + 0.38, L.rwY + 0.022, '#f2f2ea');
    for (let i = 0; i < 6; i++) { const y = L.rwY - 0.26 + i * 0.094; F(L.x0 + 0.1, y, L.x0 + 0.42, y + 0.045, '#f2f2ea'); F(L.x1 - 0.42, y, L.x1 - 0.1, y + 0.045, '#f2f2ea'); }   // prahy dráhy
    [-1, 1].forEach(s => { ln(L.x0 + 0.05, L.rwY + s * (L.rwH - 0.035), L.x1 - 0.05, L.rwY + s * (L.rwH - 0.035), '#e9e9e2', 0.7); F(L.x0 + 1.15, L.rwY + s * 0.17 - 0.035, L.x0 + 1.6, L.rwY + s * 0.17 + 0.035, '#f2f2ea'); });
    const y = '#e8bc3a'; ln(L.hold, L.taxiY, L.exit, L.taxiY, y, 0.8); ln(L.hold, L.taxiY, L.hold, L.rwY - L.rwH - 0.02, y, 0.8); ln(L.exit, L.hangarY, L.exit, L.rwY - L.rwH - 0.02, y, 0.8);
    L.stands.forEach((s, i) => { ln(s, L.standY - 0.55, s, L.taxiY, y, 0.8); ln(s - 0.16, L.standY - 0.55, s + 0.16, L.standY - 0.55, y, 0.8); if (i) ln((s + L.stands[i - 1]) / 2, L.hangarY + 0.1, (s + L.stands[i - 1]) / 2, L.standY + 0.75, 'rgba(240,240,232,.75)', 0.6); });
    [L.hold, L.exit].forEach(x => { ln(x - 0.22, L.rwY - L.rwH - 0.14, x + 0.22, L.rwY - L.rwH - 0.14, '#e8bc3a', 1); });   // čára, za kterou se čeká na dráhu
    if (!lod) { ctx.fillStyle = 'rgba(30,30,34,.22)'; [1.0, 1.35, 1.8].forEach(x => { const a = P(ox + x, oy + L.rwY - 0.08), b = P(ox + x + 0.5, oy + L.rwY - 0.05), c = P(ox + x + 0.5, oy + L.rwY + 0.06), d = P(ox + x, oy + L.rwY + 0.09); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d); ctx.fill(); }); }   // stopy po dosednutí
  } else {
    for (let i = 0; i < 9; i++) [-1, 1].forEach(s => { const x = L.x0 + 0.03 + i * 0.455; F(x, L.rwY + s * (L.rwH - 0.05) - 0.03, x + 0.14, L.rwY + s * (L.rwH - 0.05) + 0.03, '#f4f4ec'); });   // bílé desky podél travnaté dráhy
    if (!lod) { [-0.09, 0.09].forEach(d => { ln(L.x0 + 0.3, L.rwY + d, L.x1 - 0.3, L.rwY + d, 'rgba(120,110,70,.35)', 1.2); }); L.stands.forEach(s => { ln(s - 0.3, L.standY - 0.42, s + 0.3, L.standY - 0.42, '#8a7c58', 0.8); }); }   // vyjeté koleje
    const c = P(ox + 2.75, oy + 1.95); ctx.save(); ctx.translate(c[0], c[1]); ctx.scale(1, 0.5); ctx.beginPath(); ctx.arc(0, 0, 5, 0, 6.2832); ctx.strokeStyle = '#f4f4ec'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();   // bílý kruh = značka letiště na trávě
  }
}
// Budovy letiště stojí celé v zadní řadě (y 0–1), takže nikdy nezakryjí stojící letadla. t = čas (větrný rukáv, maják).
export function airportBuildings(PW, ox, oy, big, t = 0) {
  const { P, box, wallL, wallR, line, circle, ctx } = PW, quad = (pts, col) => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
  const at = (x, y, z) => { const p = P(ox + x, oy + y); return [p[0], p[1] - z]; };
  // hangár s obloukovou střechou, vrata do plochy (+y)
  const hangar = (x, y, w, d, h, rise, wall, roof) => {
    box(ox + x, oy + y, w, d, 0, h, wall); const n = 10, arc = yy => { const l = []; for (let i = 0; i <= n; i++) { const f = i / n; l.push(at(x + w * f, yy, h + rise * Math.sin(f * Math.PI))); } return l; }, a = arc(y), b = arc(y + d);
    for (let i = 0; i < n; i++) quad([a[i], a[i + 1], b[i + 1], b[i]], snowOn(shadeOf(roof, 1.12 - i / n * 0.45), i && i < n - 1 ? 0.9 : 0.35, 1 - i / n * 0.2));
    quad([...b, at(x + w, y + d, h), at(x, y + d, h)], shadeOf(wall, 0.8)); wallL(ox + x, oy + y, w, d, 0.1, 0.9, 0, h + rise * 0.35, '#2b3036'); [0.3, 0.5, 0.7].forEach(u => wallL(ox + x, oy + y, w, d, u - 0.008, u + 0.008, 0, h + rise * 0.35, '#59616a')); wallL(ox + x, oy + y, w, d, 0.1, 0.24, 0, h + rise * 0.35, '#7d868f'); wallL(ox + x, oy + y, w, d, 0.76, 0.9, 0, h + rise * 0.35, '#7d868f');
    for (let i = 0; i < 4; i++) wallR(ox + x, oy + y, w, d, 0.12 + i * 0.22, 0.24 + i * 0.22, h * 0.45, h * 0.78, '#a8c4d4');
  };
  const sock = (x, y, h) => { const p = at(x, y, 0), q = at(x, y, h), s = Math.sin(t * 2) * 1.2; line(p, q, '#e4e4e0', 0.9); [['#e2562c', 0, 3.4], ['#f4f0e6', 3.4, 6], ['#e2562c', 6, 8.6]].forEach(([c, a, b]) => { const f = v => q[1] + 1.3 + v * 0.16 + s * v / 9; quad([[q[0] + a, f(a) - 1.7 + a * 0.1], [q[0] + b, f(b) - 1.7 + b * 0.1], [q[0] + b, f(b) + 1.7 - b * 0.1], [q[0] + a, f(a) + 1.7 - a * 0.1]], c); }); };
  if (big) {
    // odbavovací budova: dvě patra skla, uprostřed vyšší hala s nápisem
    const X = 0.3, W = 4.95, Y = 0.18, D = 0.72; box(ox + X, oy + Y, W, D, 0, 11, '#dcd8cc', '#8f959b');
    [[1.2, 3.6], [6.2, 9.4]].forEach(([a, b]) => { for (let i = 0; i < 22; i++) wallL(ox + X, oy + Y, W, D, 0.012 + i * 0.0448, 0.045 + i * 0.0448, a, b, i % 5 === 2 ? '#7fa9bf' : '#5b8aa6'); wallR(ox + X, oy + Y, W, D, 0.1, 0.9, a, b, '#4d7690'); }); wallL(ox + X, oy + Y, W, D, 0, 1, 4.5, 5.2, '#c23a2e');
    box(ox + 2.1, oy + 0.12, 1.35, 0.82, 11, 4.5, '#e9e5da', '#7d838a'); wallL(ox + 2.1, oy + 0.12, 1.35, 0.82, 0.05, 0.95, 11.6, 14.4, '#6fa0ba'); [0.25, 0.5, 0.75].forEach(u => wallL(ox + 2.1, oy + 0.12, 1.35, 0.82, u - 0.012, u + 0.012, 11.6, 14.4, '#e9e5da'));
    [0.7, 1.35, 4.1, 4.7].forEach(x => box(ox + x, oy + 0.36, 0.26, 0.26, 11, 1.8, '#b6babd'));
    [0, 1, 2].forEach(i => { const f = 2.35 + i * 0.42, p = at(f, 0.5, 15.5), q = at(f, 0.5, 23), c = ['#c23a2e', '#f4f4f0', '#2a62a8'][i]; line(p, q, '#d8d8d4', 0.6); quad([q, [q[0] + 4.6, q[1] + 0.9 + Math.sin(t * 3 + i) * 0.5], [q[0] + 4.6, q[1] + 3.4 + Math.sin(t * 3 + i) * 0.5], [q[0], q[1] + 2.6]], c); });
    // řídicí věž
    const tx = 5.62, ty = 0.28; box(ox + tx - 0.12, oy + ty - 0.1, 0.72, 0.68, 0, 5, '#cfcabd'); box(ox + tx, oy + ty, 0.44, 0.44, 5, 21, '#e4e0d4'); [9, 14, 19].forEach(z => wallL(ox + tx, oy + ty, 0.44, 0.44, 0.35, 0.65, z, z + 2.4, '#5b8aa6'));
    box(ox + tx - 0.1, oy + ty - 0.1, 0.64, 0.64, 26, 1.2, '#8d939a'); box(ox + tx - 0.07, oy + ty - 0.07, 0.58, 0.58, 27.2, 5, '#4f86a6'); [0.01, 0.33, 0.65, 0.96].forEach(u => { wallL(ox + tx - 0.07, oy + ty - 0.07, 0.58, 0.58, u, u + 0.035, 27.2, 32.2, '#e4e0d4'); wallR(ox + tx - 0.07, oy + ty - 0.07, 0.58, 0.58, u, u + 0.035, 27.2, 32.2, '#c9c5ba'); }); box(ox + tx - 0.12, oy + ty - 0.12, 0.68, 0.68, 32.2, 1.4, '#c23a2e');
    { const p = at(tx + 0.22, ty + 0.22, 33.6), q = [p[0], p[1] - 7]; line(p, q, '#d8d8d4', 0.7); circle(q[0], q[1], (t * 1.2) % 1 < 0.3 ? 1.5 : 0.8, '#ff4a3a'); }
    hangar(6.62, 0.06, 1.3, 0.92, 9, 7, '#b9bec3', '#7c868f'); sock(6.35, 0.62, 13);
    // technika na ploše: cisterna a vozík se zavazadly u terminálu
    box(ox + 1.38, oy + 1.12, 0.3, 0.15, 1, 2.6, '#e0b13a'); box(ox + 1.68, oy + 1.12, 0.09, 0.15, 1, 2.2, '#d8dde2'); [0, 1].forEach(i => box(ox + 4.1 + i * 0.17, oy + 1.15, 0.13, 0.11, 0.8, 1.8, i ? '#8a5a3a' : '#3a6a9a'));
  } else {
    // dřevěná odbavovací budova s vyhlídkou
    const x = 0.35, y = 0.2, w = 1.35, d = 0.6; box(ox + x, oy + y, w, d, 0, 7.5, '#d9c9a3', '#8c4a36'); for (let i = 0; i < 6; i++) if (i !== 2) wallL(ox + x, oy + y, w, d, 0.05 + i * 0.16, 0.14 + i * 0.16, 2.6, 5.6, '#5d7f92'); wallL(ox + x, oy + y, w, d, 0.375, 0.46, 0, 5.2, '#6a4a30'); wallR(ox + x, oy + y, w, d, 0.3, 0.7, 2.6, 5.6, '#4a6a7c');
    { const A = at(x - 0.05, y - 0.05, 7.5), B = at(x + w + 0.05, y - 0.05, 7.5), C = at(x + w + 0.05, y + d + 0.05, 7.5), D = at(x - 0.05, y + d + 0.05, 7.5), r0 = at(x - 0.05, y + d / 2, 12), r1 = at(x + w + 0.05, y + d / 2, 12); quad([A, B, r1, r0], snowOn('#7c3f2d', 0.9, 0.88)); quad([D, C, r1, r0], snowOn('#a3543c', 0.9)); quad([B, C, r1], '#cbb990'); }
    box(ox + 0.86, oy + 0.36, 0.34, 0.3, 9, 6.5, '#e6dcc0', '#8c4a36'); wallL(ox + 0.86, oy + 0.36, 0.34, 0.3, 0.1, 0.9, 11.4, 14.2, '#5d8aa2'); wallR(ox + 0.86, oy + 0.36, 0.34, 0.3, 0.1, 0.9, 11.4, 14.2, '#4a7088');
    hangar(2.92, 0.08, 1.0, 0.9, 6.5, 5.5, '#b7ab8e', '#8f5a42'); sock(2.45, 0.5, 11);
    box(ox + 1.95, oy + 0.55, 0.16, 0.16, 0, 3.4, '#c23a2e'); box(ox + 2.14, oy + 0.6, 0.12, 0.12, 0, 2.6, '#6d7278');   // sudy s benzínem
  }
}
const shadeOf = (hex, f) => tint(hex, f);
