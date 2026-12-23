// Kreslení napájení troleje: stožáry vedení, dráty, vývod z elektrárny a měnírna. Jen čte stav; kreslicí pomůcky dostane z renderer.js (A).
import { state } from './state.js';
import { B, N } from './config.js';
import { powerNet, exportOut, lineLevel } from './power.js';
import { depotPower, chargeMW } from './ebus.js';

const LEVEL = { ok: ['#4be36a', 'rgba(75,227,106,'], weak: ['#ffd23c', 'rgba(255,210,60,'], none: ['#ff4b3e', 'rgba(255,75,62,'] };
const ARM_Z = 23, TOP_Z = 28.5, GANTRY_Z = 13, ROOF_Z = 18.5, PORT_Z = 18;   // výšky zavěšení drátů (px): spodní rameno, horní rameno, portál elektrárny, střecha měnírny, portál hraniční rozvodny
const DARK = '#4a525b', LIGHT = '#98a2ac';

// Příhradový ocelový stožár se dvěma rameny; dráty visí na třech izolátorech.
export function drawPole(A, q, lod) {
  const { line, PZ, ellipse } = A, [bx, by] = PZ(q.px, q.py), b = [bx, by], up = (dx, z) => [b[0] + dx, b[1] - z];
  if (lod) { line(b, up(0, TOP_Z), DARK, 1.6); const r = armPt(A, q, -0.26, ARM_Z), s = armPt(A, q, 0.26, ARM_Z); line(r, s, DARK, 1.2); return; }
  ellipse(b[0] + 3, b[1] + 0.6, 6, 1.9, 'rgba(0,0,0,.2)');
  [-2.9, 2.9].forEach(x => ellipse(b[0] + x, b[1] + 0.3, 1.2, 0.6, '#b9b6aa'));                      // betonové patky
  const w = z => 2.9 * (1 - z / (TOP_Z + 2)) + 0.55 * z / (TOP_Z + 2), Z = [0, 6.5, 12, 16.6, 20.4, ARM_Z, 26.2];
  for (let i = 0; i < Z.length - 1; i++) { line(up(-w(Z[i]), Z[i]), up(w(Z[i + 1]), Z[i + 1]), '#6b747e', 0.45); line(up(w(Z[i]), Z[i]), up(-w(Z[i + 1]), Z[i + 1]), '#6b747e', 0.45); }   // křížové výztuhy
  line(up(w(0), 0), up(w(TOP_Z + 1.5), TOP_Z + 1.5), DARK, 0.95); line(up(-w(0), 0), up(-w(TOP_Z + 1.5), TOP_Z + 1.5), LIGHT, 0.95);
  const l = armPt(A, q, -0.27, ARM_Z + 1.8), r = armPt(A, q, 0.27, ARM_Z + 1.8);
  line(l, up(0, ARM_Z + 4), '#6b747e', 0.5); line(r, up(0, ARM_Z + 4), '#6b747e', 0.5); line(l, r, DARK, 1.2); line([l[0], l[1] - 0.4], [r[0], r[1] - 0.4], LIGHT, 0.4);
  [[-0.26, ARM_Z], [0.26, ARM_Z]].forEach(([o, z]) => { const p = armPt(A, q, o, z); line([p[0], p[1] - 1.8], p, '#8a4a2a', 1.1); });
  const t = up(0, TOP_Z); line([t[0], t[1] - 1.5], t, '#8a4a2a', 1.1);
}
const armPt = (A, q, o, z) => { const p = A.PZ(q.px, q.py), a = A.P(q.arm[0] * o, q.arm[1] * o); return [p[0] + a[0], p[1] + a[1] - z]; };
// Kde drát číslo i (−1, 0, 1) visí na konci q; side = na které straně stožáru leží spodní dráty při pohledu po směru vedení (ať se dráty v rohu nekříží).
function hook(A, q, i, dx, dy, out) {
  if (q.term === B.HOUSE) { const p = A.PZ(q.x + 0.5, q.y + 0.5), a = A.P(q.arm[0] * i * 0.12, q.arm[1] * i * 0.12); return [p[0] + a[0], p[1] + a[1] - homeZ(q)]; }
  if (q.term === B.DEPOT) return depotPt(A, q.x, q.y, q.arm, i, 19);
  if (q.term && q.term !== B.SUBST && q.term !== B.EXPORT) { const [gx, gy] = [q.x + 0.5 + dx * out * 0.46, q.y + 0.5 + dy * out * 0.46], p = A.PZ(gx - dy * 0.2 * i, gy + dx * 0.2 * i); return [p[0], p[1] - GANTRY_Z]; }
  if (q.term === B.EXPORT) return portPt(A, q.x, q.y, i * (q.arm[0] * -dy + q.arm[1] * dx < 0 ? -1 : 1) * 0.24, PORT_Z);
  const o = i * (q.arm[0] * -dy + q.arm[1] * dx < 0 ? -1 : 1);
  if (q.term) { const p = A.PZ(q.x + 0.38, q.y + 0.34), a = A.P(q.arm[0] * o * 0.15, q.arm[1] * o * 0.15); return [p[0] + a[0], p[1] + a[1] - ROOF_Z - 0.3]; }
  return i ? armPt(A, q, 0.26 * o, ARM_Z) : armPt(A, q, 0, TOP_Z);
}
// Přívod do města: střešní konzola se třemi izolátory na domě, u kterého vedení končí.
const HOME_Z = [0, 13, 15, 22, 32, 27], homeZ = q => (HOME_Z[state.house[q.y][q.x] % 8] || 15) + 4;
function drawHome(A, q) {
  const p = A.PZ(q.x + 0.5, q.y + 0.5), z = homeZ(q), at = o => { const a = A.P(q.arm[0] * o, q.arm[1] * o); return [p[0] + a[0], p[1] + a[1] - z]; }, l = at(-0.15), r = at(0.15);
  A.line([p[0], p[1] - z + 6], [p[0], p[1] - z + 1], DARK, 1); A.line([l[0], l[1] + 1.4], [r[0], r[1] + 1.4], DARK, 1); [-0.12, 0, 0.12].forEach(o => { const c = at(o); A.line([c[0], c[1] + 1.4], c, '#8a4a2a', 1); });
}
// Depo s nabíjením (ebus.js): na střeše konzola s izolátory a v rohu před halou nabíjecí sloupek s kabelem. Displej: zelený = pod proudem, bliká při nabíjení, červený = bez proudu.
const depotPt = (A, x, y, arm, o, z) => { const p = A.PZ(x + 0.35, y + 0.4), a = A.P(arm[0] * o * 0.15, arm[1] * o * 0.15); return [p[0] + a[0], p[1] + a[1] - z]; };
export function drawCharger(A, x, y) {
  const { box, wallL, wallR, P, line, circle, ctx } = A, s = depotPower({ x, y }), on = s === 'ok' && state.trucks.some(k => k.home.x === x && k.home.y === y && chargeMW(k) > 0), q = powerNet().poles.get(y * N + x), arm = q ? q.arm : [1, 0];
  const l = depotPt(A, x, y, arm, -1.2, 17.6), r = depotPt(A, x, y, arm, 1.2, 17.6), m = depotPt(A, x, y, arm, 0, 13);
  line(m, [m[0], m[1] - 4.8], DARK, 1.1); line(l, r, DARK, 1); [-1, 0, 1].forEach(i => { const c = depotPt(A, x, y, arm, i, 17.6); line(c, [c[0], c[1] - 1.4], '#8a4a2a', 1); });
  const bx = x + 0.86, by = y + 0.88; box(bx - 0.02, by - 0.02, 0.15, 0.13, 0, 0.7, '#8d8f8a', '#a9aba5'); box(bx, by, 0.11, 0.09, 0.7, 7.6, '#e8edf0', '#f7fafb');
  const lamp = s === 'ok' ? (on && performance.now() % 1000 < 400 ? '#d6ffe0' : '#35c46a') : '#ff4b3e';
  wallL(bx, by, 0.11, 0.09, 0.15, 0.85, 5.2, 7.4, lamp); wallR(bx, by, 0.11, 0.09, 0.15, 0.85, 5.2, 7.4, lamp); wallL(bx, by, 0.11, 0.09, 0, 1, 1.4, 2.6, '#1f7fc0'); wallR(bx, by, 0.11, 0.09, 0, 1, 1.4, 2.6, '#1f7fc0');
  const a = P(bx + 0.11, by + 0.05); ctx.beginPath(); ctx.moveTo(a[0], a[1] - 5); ctx.quadraticCurveTo(a[0] + 2.6, a[1] - 1, a[0] + 0.6, a[1] - 1.6); ctx.strokeStyle = '#22262b'; ctx.lineWidth = 0.6; ctx.stroke();   // kabel
  if (on) circle(m[0], m[1] - 9, 1.1, 'rgba(120,255,160,.8)');
}
// Všechny dráty najednou (nad vlaky a stromy); s průvěsem. in = je bod (px mapy) na obrazovce?
export function drawSpans(A, lod, seen) {
  const { ctx } = A, net = powerNet(); if (!net.spans.length) return;
  ctx.beginPath();
  net.spans.forEach(s => {
    const m = A.P(s.a.px, s.a.py), n = A.P(s.b.px, s.b.py); if (!seen(m) && !seen(n)) return;
    for (const i of lod ? [0] : [-1, 0, 1]) {
      const p = hook(A, s.a, i, s.dx, s.dy, 1), q = hook(A, s.b, i, s.dx, s.dy, -1), sag = 0.7 + Math.hypot(s.a.px - s.b.px, s.a.py - s.b.py) * 0.75;
      ctx.moveTo(p[0], p[1]); ctx.quadraticCurveTo((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + sag * 2, q[0], q[1]);
    }
  });
  ctx.strokeStyle = 'rgba(28,31,36,.85)'; ctx.lineWidth = lod ? 0.9 : 0.55; ctx.stroke();
  if (!lod) net.poles.forEach(q => { if (q.term === B.HOUSE && seen(A.P(q.px, q.py))) drawHome(A, q); });
}
// ---- hraniční rozvodna 1×1 ----
const portPt = (A, x, y, o, z) => { const d = exportOut(x, y) || [1, 0], p = A.PZ(x + 0.5, y + 0.5), a = A.P(d[0] * 0.16 + (d[0] ? 0 : o), d[1] * 0.16 + (d[0] ? o : 0)); return [p[0] + a[0], p[1] + a[1] - z]; };   // bod na portálu, o = posun napříč
// Štěrkový dvůr s plotem, příhradový portál napříč k hranici, transformátor a hraniční sloupek. Lampa: zelená = prodává, žlutá = není co, červená = nepřipojená.
export function drawExport(A, ox, oy) {
  const { box, wallL, wallR, P, line, circle, ellipse, ctx } = A, isl = powerNet().termAt({ x: ox, y: oy }), lv = !isl || !isl.plants.length ? 'none' : isl.sale > 0.05 ? 'ok' : 'weak', [dx, dy] = exportOut(ox, oy) || [1, 0];
  box(ox + 0.05, oy + 0.05, 0.9, 0.9, 0, 0.8, '#8f8b80', '#aca89c');
  for (let i = 0; i < 26; i++) { const p = P(ox + 0.1 + (i * 37 % 80) / 100, oy + 0.1 + (i * 53 % 80) / 100); ellipse(p[0], p[1] - 0.8, 0.45, 0.25, i % 3 ? '#8b877b' : '#c9c5b8'); }   // štěrk
  const fence = (x1, y1, x2, y2) => { for (let i = 0; i <= 5; i++) { const p = P(ox + x1 + (x2 - x1) * i / 5, oy + y1 + (y2 - y1) * i / 5); line([p[0], p[1] - 0.8], [p[0], p[1] - 4.6], '#6a7079', 0.5); } for (const z of [2.2, 3.4, 4.5]) { const p = P(ox + x1, oy + y1), q = P(ox + x2, oy + y2); line([p[0], p[1] - z], [q[0], q[1] - z], 'rgba(150,158,166,.8)', 0.3); } };
  fence(0.08, 0.08, 0.92, 0.08); fence(0.08, 0.08, 0.08, 0.92);                                    // zadní plot
  const post = o => { const b = portPt(A, ox, oy, o, 0.8), z = PORT_Z + 4; [-1, 1].forEach(s => line([b[0] + s * 1.3, b[1]], [b[0] + s * 0.5, b[1] - z], s < 0 ? LIGHT : DARK, 0.85)); for (let i = 0; i < 6; i++) { const w = 1.3 - 0.13 * i, y1 = b[1] - z * i / 6, y2 = b[1] - z * (i + 1) / 6; line([b[0] - w, y1], [b[0] + w - 0.13, y2], '#6b747e', 0.4); } ellipse(b[0], b[1] + 0.3, 1.9, 0.8, '#c3c0b4'); };
  const trafo = () => {   // transformátor před portálem nebo za ním podle strany mapy
    const tx = ox + 0.36 - dx * 0.2, ty = oy + 0.36 - dy * 0.2;
    box(tx - 0.03, ty - 0.03, 0.34, 0.34, 0.8, 0.8, '#77736a'); box(tx, ty, 0.28, 0.28, 1.6, 5.4, '#6f8794', '#8aa1ad');
    for (let i = 0; i < 5; i++) { wallR(tx, ty, 0.28, 0.28, 0.06 + i * 0.19, 0.14 + i * 0.19, 2, 6.4, '#465a66'); wallL(tx, ty, 0.28, 0.28, 0.06 + i * 0.19, 0.14 + i * 0.19, 2, 6.4, '#587080'); }
    [-1, 0, 1].forEach(i => { const p = P(tx + 0.14 + (dx ? 0 : i * 0.09), ty + 0.14 + (dx ? i * 0.09 : 0)), h = portPt(A, ox, oy, i * 0.24, PORT_Z); line([p[0], p[1] - 7], [p[0], p[1] - 10.4], '#8a4a2a', 1.2); circle(p[0], p[1] - 10.6, 0.6, '#d7dce1'); line([p[0], p[1] - 10.6], h, 'rgba(28,31,36,.75)', 0.4); });
  };
  const front = dx + dy > 0; if (front) trafo();   // u předních stran mapy stojí portál před transformátorem
  post(-0.36); post(0.36);
  const u = portPt(A, ox, oy, -0.36, PORT_Z + 3.4), v = portPt(A, ox, oy, 0.36, PORT_Z + 3.4), u2 = [u[0], u[1] + 1.8], v2 = [v[0], v[1] + 1.8];
  line(u2, v2, DARK, 0.9); line(u, v, LIGHT, 0.9); for (let i = 0; i < 7; i++) { const a = i / 7, c = (i + 1) / 7, m = (t, p, q) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; line(m(a, u, v), m(c, u2, v2), '#6b747e', 0.4); }
  [-0.24, 0, 0.24].forEach(o => { const h = portPt(A, ox, oy, o, PORT_Z); line([h[0], h[1] - 1.8], h, '#8a4a2a', 1.2); });
  if (!front) trafo();
  fence(0.92, 0.08, 0.92, 0.92); fence(0.08, 0.92, 0.92, 0.92);
  const m = P(ox + 0.5 + dx * 0.46 + (dx ? 0 : 0.4), oy + 0.5 + dy * 0.46 + (dx ? 0.4 : 0)); for (let i = 0; i < 5; i++) line([m[0], m[1] - i * 1.7], [m[0], m[1] - (i + 1) * 1.7], i % 2 ? '#f4f2ea' : '#cf3a2a', 1.5);   // hraniční sloupek
  const l = [v[0], v[1] - 1.6], [col, glow] = LEVEL[lv], g = ctx.createRadialGradient(l[0], l[1], 0, l[0], l[1], 5); g.addColorStop(0, glow + '.6)'); g.addColorStop(1, glow + '0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(l[0], l[1], 5, 0, 6.3); ctx.fill(); circle(l[0], l[1], 1.3, col);
}
// Dráty z rozvodny ven z mapy: přes stožár za hranicí se ztrácejí v dálce.
export function drawBorderLines(A, lod) {
  const { ctx } = A;
  state.exports.forEach(e => {
    const [dx, dy] = exportOut(e.x, e.y), base = A.PZ(e.x + 0.5, e.y + 0.5), s = A.P(dx, dy), at = t => [base[0] + s[0] * t, base[1] + s[1] * t], FAR = 5, MAST = 2.4;
    const grad = al => { const a = at(0.3), b = at(FAR), g = ctx.createLinearGradient(...a, ...b); g.addColorStop(0, 'rgba(' + al + ',.9)'); g.addColorStop(0.45, 'rgba(' + al + ',.75)'); g.addColorStop(1, 'rgba(' + al + ',0)'); return g; };
    const pole = { px: e.x + 0.5 + dx * MAST, py: e.y + 0.5 + dy * MAST, arm: dx ? [0, 1] : [1, 0] }, B2 = { ...A, ctx, PZ: (x, y) => { const p = A.P(x - e.x - 0.5, y - e.y - 0.5); return [base[0] + p[0], base[1] + p[1]]; } };   // za okrajem mapy terén není: výška jako u rozvodny
    ctx.save(); ctx.globalAlpha *= 0.62; drawPole(B2, pole, lod); ctx.restore();
    ctx.beginPath();
    for (const i of lod ? [0] : [-1, 0, 1]) {
      const p = portPt(A, e.x, e.y, i * 0.24, PORT_Z), h = i ? armPt(B2, pole, 0.26 * i, ARM_Z) : armPt(B2, pole, 0, TOP_Z), q = [h[0] + s[0] * (FAR - MAST), h[1] + s[1] * (FAR - MAST)];
      ctx.moveTo(...p); ctx.quadraticCurveTo((p[0] + h[0]) / 2, (p[1] + h[1]) / 2 + 4, ...h); ctx.quadraticCurveTo((h[0] + q[0]) / 2, (h[1] + q[1]) / 2 + 5, ...q);
    }
    ctx.strokeStyle = grad('120,132,146'); ctx.lineWidth = lod ? 1 : 0.65; ctx.stroke();
  });
}
// Portál na kraji elektrárny, ze kterého vedení vychází.
export function drawGantry(A, g) {
  const { line, PZ } = A, at = (o, z) => { const p = PZ(g.x + 0.5 + g.dx * 0.46 - g.dy * o, g.y + 0.5 + g.dy * 0.46 + g.dx * o); return [p[0], p[1] - z]; };
  [-0.27, 0.27].forEach(o => { line(at(o, 0), at(o, GANTRY_Z + 3), DARK, 1.3); line([at(o, 0)[0] - 0.4, at(o, 0)[1]], [at(o, 0)[0] - 0.4, at(o, GANTRY_Z + 3)[1]], LIGHT, 0.4); });
  line(at(-0.27, GANTRY_Z + 2.4), at(0.27, GANTRY_Z + 2.4), DARK, 1.4); [-0.2, 0, 0.2].forEach(o => line(at(o, GANTRY_Z + 2.2), at(o, GANTRY_Z), '#8a4a2a', 1));
}
// Měnírna 1×1: cihlový domek s římsou a plochou střechou, vedle na dvorku transformátor s chladicími žebry a izolátory. Lampa ukazuje stav proudu.
export function drawSubst(A, ox, oy) {
  const { box, wallL, wallR, P, line, circle, ctx } = A, isl = powerNet().subAt({ x: ox, y: oy }), lv = isl ? state.powerRule ? isl.level : 'ok' : 'none';
  box(ox + 0.05, oy + 0.05, 0.9, 0.9, 0, 0.8, '#a39f92', '#bdb9ab');                                 // betonová plocha
  const x = ox + 0.1, y = oy + 0.1, w = 0.56, d = 0.48;
  box(x, y, w, d, 0.8, 1.6, '#8d897c'); box(x, y, w, d, 2.4, 9.4, '#b0593f');                          // sokl a zdi
  [4.6, 7, 9.4].forEach(z => { wallL(x, y, w, d, 0, 1, z, z + 0.25, 'rgba(70,30,20,.28)'); wallR(x, y, w, d, 0, 1, z, z + 0.25, 'rgba(50,20,14,.3)'); });   // spáry cihel
  wallL(x, y, w, d, 0, 1, 10.6, 11.8, '#d8cbb0'); wallR(x, y, w, d, 0, 1, 10.6, 11.8, '#b3a78e');       // světlá římsa
  [[0.08, 0.3], [0.7, 0.92]].forEach(([a, b]) => { wallL(x, y, w, d, a - 0.03, b + 0.03, 3.9, 9.6, '#d8cbb0'); wallL(x, y, w, d, a, b, 4.4, 9.1, '#39424a'); wallL(x, y, w, d, a + 0.02, b - 0.02, 4.7, 8.8, lv === 'none' ? '#5b6b76' : '#f3dc92'); wallL(x, y, w, d, (a + b) / 2 - 0.012, (a + b) / 2 + 0.012, 4.4, 9.1, '#39424a'); });
  wallL(x, y, w, d, 0.38, 0.62, 0.8, 8, '#d8cbb0'); wallL(x, y, w, d, 0.41, 0.59, 0.8, 7.5, '#46606b'); wallL(x, y, w, d, 0.495, 0.505, 0.8, 7.5, '#2b3d45');   // dveře
  wallR(x, y, w, d, 0.2, 0.8, 5.2, 9, '#3a3f45'); for (let i = 0; i < 4; i++) wallR(x, y, w, d, 0.22, 0.78, 5.6 + i * 0.85, 6 + i * 0.85, '#7d858d');   // větrací žaluzie
  box(x - 0.035, y - 0.035, w + 0.07, d + 0.07, 11.8, 1.1, '#5a5f66', '#7a8088');                    // střecha
  const q = powerNet().poles.get(oy * N + ox), m = q ? q.arm : [1, 0], f = o => P(ox + 0.38 + m[0] * o, oy + 0.34 + m[1] * o);   // konzola stojí napříč k vedení
  [-0.19, 0.19].forEach(o => line([f(o)[0], f(o)[1] - 12.9], [f(o)[0], f(o)[1] - ROOF_Z + 1], DARK, 1));   // střešní konzola s izolátory
  line([f(-0.19)[0], f(-0.19)[1] - ROOF_Z + 1.2], [f(0.19)[0], f(0.19)[1] - ROOF_Z + 1.2], DARK, 1.1); [-0.15, 0, 0.15].forEach(o => line([f(o)[0], f(o)[1] - ROOF_Z + 1], [f(o)[0], f(o)[1] - ROOF_Z - 0.3], '#8a4a2a', 1.1));
  // transformátor
  const tx = ox + 0.72, ty = oy + 0.5;
  box(tx - 0.03, ty - 0.03, 0.24, 0.42, 0.8, 0.8, '#77736a'); box(tx, ty, 0.17, 0.34, 1.6, 5.2, '#7c9184', '#93a89a');
  for (let i = 0; i < 6; i++) wallR(tx, ty, 0.17, 0.34, 0.06 + i * 0.16, 0.12 + i * 0.16, 2, 6.2, '#4f6157'); for (let i = 0; i < 3; i++) wallL(tx, ty, 0.17, 0.34, 0.12 + i * 0.3, 0.24 + i * 0.3, 2, 6.2, '#5d7166');
  box(tx + 0.02, ty + 0.03, 0.06, 0.28, 8, 1.8, '#8ea396', '#a9bbaf');                              // olejová nádobka
  const ins = []; for (let i = 0; i < 3; i++) { const p = P(tx + 0.12, ty + 0.06 + i * 0.11); line([p[0], p[1] - 6.8], [p[0], p[1] - 10], '#8a4a2a', 1.3); circle(p[0], p[1] - 10.2, 0.65, '#d7dce1'); ins.push([p[0], p[1] - 10.2]); }
  const r = P(x + w, y + d * 0.6); ins.forEach(p => line(p, [r[0], r[1] - 11.2], 'rgba(28,31,36,.8)', 0.45));
  // výstražná značka a stavová lampa
  const s = P(ox + 0.95, oy + 0.93); line([s[0], s[1]], [s[0], s[1] - 4.6], '#6a7079', 0.8); ctx.fillStyle = '#f5cf2e'; ctx.beginPath(); ctx.moveTo(s[0], s[1] - 8.4); ctx.lineTo(s[0] + 2.4, s[1] - 4.4); ctx.lineTo(s[0] - 2.4, s[1] - 4.4); ctx.fill(); line([s[0] + 0.4, s[1] - 7.2], [s[0] - 0.3, s[1] - 5], '#22262b', 0.7);
  const l = P(x + w, y + d), [col, glow] = LEVEL[lv], c = [l[0], l[1] - 14.6]; line([l[0], l[1] - 12.4], [l[0], l[1] - 14], '#3a3f45', 0.9);
  const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 5); g.addColorStop(0, glow + '.6)'); g.addColorStop(1, glow + '0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c[0], c[1], 5, 0, 6.3); ctx.fill(); circle(c[0], c[1], 1.4, col);
}
// Napájecí kabel z měnírny k troleji na sousedním poli (kreslí se s dráty, nad vlakem).
export function drawFeeders(A, wireOver, wireZ) {
  state.subs.forEach(s => {
    const n = [[0, 1], [1, 0], [0, -1], [-1, 0]].find(([dx, dy]) => state.wire[s.y + dy] && state.wire[s.y + dy][s.x + dx]); if (!n) return;
    const a = A.PZ(s.x + 0.38, s.y + 0.34), b = wireOver(s.x + 0.5 + n[0], s.y + 0.5 + n[1], wireZ); A.line([a[0], a[1] - ROOF_Z], b, '#23262b', 0.8); A.circle(b[0], b[1], 0.8, '#c8862a');
  });
}
// Barvy proudu při zapnutém nástroji Trolej, Měnírna nebo Vedení: zelená = pod proudem, žlutá = málo proudu, červená = bez proudu.
export function powerTint(x, y) {
  const net = powerNet(), i = state.wire[y][x] ? net.wireAt(x, y) : state.pline[y][x] && !state.bld[y][x] ? net.lineAt(x, y) : null;
  return i ? LEVEL[state.wire[y][x] ? i.level : lineLevel(i)][1] + (state.wire[y][x] ? '.5)' : '.34)') : null;
}
export const poleKeys = () => powerNet().poles;
export const gantryAt = (x, y) => powerNet().gantry.get(y * N + x);
