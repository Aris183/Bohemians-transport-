// Domy měst podle doby vzniku, celé kreslené kódem (žádné obrázky). Předlohy a rozměry: NAVRH-fotky-domu.md.
// Mapu ani plátno hry nezná: renderer.js řekne typ domu (1–5), rok stavby a kterou stranou stojí k ulici; tady se vybere podoba (STYLES) a nakreslí.
// Každá podoba (× 3 barvy × 2 natočení) se v daném měřítku nakreslí jen jednou do vlastního obrázku a pak se kopíruje.
// Souřadnice domu jsou v METRECH na poli 12 × 12: a = podél ulice, b = od zadního okraje k ulici (průčelí je na větším b), z = výška.
// Vidět je průčelí (F) a bok na větším a (E). Průčelí je vlevo dole, při natočení (flip) vpravo dole. Světlo jde zleva: levá stěna je světlejší.
import { look, snowOn, snowVeil, snowHold } from './seasons.js';

const PX = 4 / 3, PY = 2 / 3, PZ = 1.67;                    // metr → pixely mapy (do stran, dolů, nahoru)
const BOX = { x: -18.5, y: -47, w: 37, h: 65 };              // místo pro dům v obrázku, od horního rohu pole
const VIEW = [1, 1, 0.8];                                    // směr k pozorovateli: plocha je vidět, když k němu míří
let g = null, flip = false, L = 1, seed = 1;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

// ---------- barvy a textury ----------
const cache = {}, hexOf = c => c[0] === '#' ? c : '#' + c.match(/\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('');
function shade(hex, f) {
  f = Math.round(f * 50) / 50; const k = hex + f; if (cache[k]) return cache[k];
  const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, v * f)) | 0;
  return (cache[k] = 'rgb(' + c(n >> 16) + ',' + c((n >> 8) & 255) + ',' + c(n & 255) + ')');
}
// Textura je průhledná vrstva světlých a tmavých míst přes barvu plochy, 40 bodů na metr, čtverec 4 × 4 m, který se opakuje. Kreslí se jen jednou.
const TP = 40, TS = 160, texes = {};
const dark = (t, a) => 'rgba(20,14,10,' + a + ')', light = a => 'rgba(255,250,235,' + a + ')';
const TEX = {
  taska(t) { for (let j = 0; j < 12; j++) { const y = j * TS / 12; for (let i = -1; i < 13; i++) { const x = (i + (j % 2) / 2) * TS / 12, r = rnd(); t.fillStyle = r < 0.55 ? dark(0, r * 0.3) : light((r - 0.55) * 0.4); t.fillRect(x, y, TS / 12, TS / 12); t.fillStyle = dark(0, 0.16); t.fillRect(x, y, 1.6, TS / 12); } t.fillStyle = dark(0, 0.34); t.fillRect(0, y, TS, 3); } },
  sindel(t) { for (let j = 0; j < 10; j++) { const y = j * 16; for (let x = 0; x < TS; x += 7) { const r = rnd(); t.fillStyle = r < 0.6 ? dark(0, r * 0.4) : light((r - 0.6) * 0.45); t.fillRect(x, y, 7, 16); } t.fillStyle = dark(0, 0.38); t.fillRect(0, y, TS, 2.6); } },
  dosky(t) { for (let i = 0; i < 900; i++) { t.fillStyle = rnd() < 0.5 ? dark(0, 0.16) : light(0.16); t.fillRect(rnd() * TS, rnd() * TS, 1.6, 12 + rnd() * 12); } for (let j = 0; j < 4; j++) { t.fillStyle = dark(0, 0.24); t.fillRect(0, j * 40, TS, 5); } },
  plech(t) { for (let x = 0; x < TS; x += 20) { t.fillStyle = dark(0, 0.3); t.fillRect(x, 0, 2, TS); t.fillStyle = light(0.22); t.fillRect(x + 2, 0, 2, TS); } },
  eternit(t) { t.lineWidth = 1.6; for (let k = -TS; k < TS * 2; k += 16) { t.strokeStyle = dark(0, 0.3); t.beginPath(); t.moveTo(k, 0); t.lineTo(k + TS, TS); t.stroke(); t.strokeStyle = light(0.16); t.beginPath(); t.moveTo(k, 0); t.lineTo(k - TS, TS); t.stroke(); } },
  cihla(t) { for (let j = 0; j < 20; j++) for (let i = -1; i < 11; i++) { const x = (i + (j % 2) / 2) * 16, y = j * 8, r = rnd(); t.fillStyle = r < 0.6 ? dark(0, r * 0.3) : light((r - 0.6) * 0.35); t.fillRect(x, y, 15, 7); t.fillStyle = light(0.3); t.fillRect(x + 14.6, y, 1.4, 8); } for (let j = 0; j < 20; j++) { t.fillStyle = light(0.3); t.fillRect(0, j * 8, TS, 1.4); } },
  omitka(t) { for (let i = 0; i < 700; i++) { t.fillStyle = rnd() < 0.5 ? dark(0, 0.035) : light(0.05); const s = 1 + rnd() * 3; t.fillRect(rnd() * TS, rnd() * TS, s, s); } },
  brizolit(t) { for (let i = 0; i < 2600; i++) { t.fillStyle = rnd() < 0.55 ? dark(0, 0.065) : light(0.07); t.fillRect(rnd() * TS, rnd() * TS, 2.4, 2.4); } },
  rouby(t) { for (let j = 0; j < 5; j++) { const y = j * 32; t.fillStyle = light(0.72); t.fillRect(0, y, TS, 5); t.fillStyle = light(0.1); t.fillRect(0, y + 22, TS, 8); t.fillStyle = dark(0, 0.28); t.fillRect(0, y + 5, TS, 5); for (let i = 0; i < 9; i++) { t.fillStyle = dark(0, 0.15); t.fillRect(rnd() * TS, y + 8 + rnd() * 20, 20 + rnd() * 30, 1.4); } } },
  prkna(t) { for (let y = 0; y < TS; y += 10) { t.fillStyle = rnd() < 0.5 ? dark(0, rnd() * 0.14) : light(rnd() * 0.12); t.fillRect(0, y, TS, 10); t.fillStyle = dark(0, 0.3); t.fillRect(0, y, TS, 1.6); } },
  late(t) { for (let x = 0; x < TS; x += 10) { t.fillStyle = rnd() < 0.5 ? dark(0, rnd() * 0.16) : light(rnd() * 0.14); t.fillRect(x, 0, 10, TS); t.fillStyle = dark(0, 0.34); t.fillRect(x, 0, 1.8, TS); } },
  kamen(t) { for (let j = 0; j < 8; j++) for (let x = -(j % 2) * 12; x < TS; x += 24) { const r = rnd(); t.fillStyle = r < 0.5 ? dark(0, r * 0.3) : light((r - 0.5) * 0.35); t.fillRect(x, j * 20, 24, 20); t.fillStyle = dark(0, 0.24); t.fillRect(x, j * 20, 1.8, 20); t.fillRect(x, j * 20, 24, 1.8); } },
  beton(t) { for (let i = 0; i < 500; i++) { t.fillStyle = rnd() < 0.5 ? dark(0, 0.06) : light(0.07); t.fillRect(rnd() * TS, rnd() * TS, 3, 3 + rnd() * 14); } },
  dlazba(t) { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const r = rnd(); t.fillStyle = r < 0.5 ? dark(0, r * 0.26) : light((r - 0.5) * 0.3); t.fillRect(i * 20, j * 20, 20, 20); t.fillStyle = dark(0, 0.2); t.fillRect(i * 20, j * 20, 20, 1.8); t.fillRect(i * 20, j * 20, 1.8, 20); } },
  trava(t) { for (let i = 0; i < 1100; i++) { t.fillStyle = rnd() < 0.5 ? 'rgba(24,60,14,.11)' : 'rgba(205,235,130,.1)'; t.fillRect(rnd() * TS, rnd() * TS, 5, 3); } },
};
function tex(name) {
  if (texes[name]) return texes[name];
  const cv = document.createElement('canvas'); cv.width = cv.height = TS; const keep = seed; seed = 4711 + name.length * 131; TEX[name](cv.getContext('2d')); seed = keep;
  const p = g.createPattern(cv, 'repeat'); p.setTransform(new DOMMatrix([1 / TP, 0, 0, 1 / TP, 0, 0])); return (texes[name] = p);
}

// ---------- roviny v prostoru: na každou stěnu i plochu střechy se kreslí v metrech ----------
const pt = (a, b, z) => [(flip ? b - a : a - b) * PX, (a + b) * PY - z * PZ];
let flat = 0;   // kreslí se vodorovná plocha? (kolik sněhu na ní zůstane; stěny 0)
const lit = (na, nb, nz) => 0.8 + 0.22 * (flip ? na : nb) - 0.06 * (flip ? nb : na) + 0.15 * nz;   // jas podle toho, kam plocha míří
// Kreslení v rovině: o = počátek, u a v = směry o délce 1 m, l = jas; uvnitř fn platí R, Q, X, win, …
function on(o, u, v, l, fn) {
  const p = pt(...o), q = pt(o[0] + u[0], o[1] + u[1], o[2] + u[2]), r = pt(o[0] + v[0], o[1] + v[1], o[2] + v[2]), old = L;
  g.save(); g.transform(q[0] - p[0], q[1] - p[1], r[0] - p[0], r[1] - p[1], p[0], p[1]); L = l; fn(); L = old; g.restore();
}
const F = (a, b, z, fn) => on([a, b, z], [1, 0, 0], [0, 0, 1], lit(0, 1, 0), fn);     // svislá rovina průčelí
const E = (a, b, z, fn) => on([a, b, z], [0, -1, 0], [0, 0, 1], lit(1, 0, 0), fn);    // boční stěna, u = 0 je u průčelí
const T = (a, b, z, fn) => { const old = flat; flat = z > 0.05 ? 1 : 0.86; on([a, b, z], [1, 0, 0], [0, 1, 0], lit(0, 0, 1), fn); flat = old; };     // vodorovná plocha
const paint = (col, k) => flat && look.snow ? snowOn(shade(col, k), flat) : shade(col, k);
const R = (u, v, w, h, col, k = 1) => { g.fillStyle = paint(col, L * k); g.fillRect(u, v, w, h); };
const D = (u, v, w, h, a) => { g.fillStyle = dark(0, a); g.fillRect(u, v, w, h); };   // stín na ploše
const X = (name, u, v, w, h) => { g.fillStyle = tex(name); g.fillRect(u, v, w, h); };
const Q = (pts, col, k = 1) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = shade(col, L * k); g.fill(); };
const O = (u, v, r, col, k = 1, half = false) => { g.beginPath(); g.arc(u, v, r, 0, half ? Math.PI : 6.2832); g.closePath(); g.fillStyle = paint(col, L * k); g.fill(); };
const ln = (p, q, col, w) => { const a = pt(...p), b = pt(...q); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = col; g.lineWidth = w; g.stroke(); };
// Kvádr: průčelí, bok a vršek. t = textura stěn, top = barva vršku (false = nekreslit), base = tmavý proužek u země
function box(a, b, w, d, z, h, col, o = {}) {
  F(a, b + d, z, () => { R(0, 0, w + 0.03, h, col); if (o.t) X(o.t, 0, 0, w, h); if (o.base) D(0, 0, w, 0.25, 0.22); });
  E(a + w, b + d, z, () => { R(0, 0, d, h, col); if (o.t) X(o.t, 0, 0, d, h); if (o.base) D(0, 0, d, 0.25, 0.22); });
  if (o.top !== false) T(a, b, z + h, () => { R(0, 0, w, d, o.top || col); if (o.tt) X(o.tt, 0, 0, w, d); });
}
// Obě stěny najednou: fn(délka stěny, true = průčelí)
const both = (a, b, w, d, z, fn) => { F(a, b + d, z, () => fn(w, true)); E(a + w, b + d, z, () => fn(d, false)); };
// Vodorovný pás kolem domu (římsa, sokl), vystupuje o p metrů
// top = barva vršku (celá plocha, u ploché střechy); bez ní se kreslí jen horní hrana římsy
const band = (a, b, w, d, z, h, col, p = 0.12, top) => {
  both(a, b, w, d, z, n => D(0, -0.22, n, 0.22, 0.2)); box(a - p, b - p, w + 2 * p, d + 2 * p, z, h, col, { top: top || false });
  if (!top) T(a - p, b - p, z + h, () => { R(0, d + p, w + 2 * p, p, col, 1.05); R(w + p, 0, p, d + 2 * p, col, 1.05); });
};
// Pás oken na kulatém arkýři nebo věžičce: každá druhá ploška je okno
const ringWin = (a, b, z, r, h, n, col = GLASS) => { for (let j = 0; j < n; j++) { const t = (j + 0.5) / n * 6.2832, e = 2.1 / n; if (Math.cos(t) + Math.sin(t) < 0.1) continue; const q = k => [a + Math.cos(t + k * e) * r, b + Math.sin(t + k * e) * r], [x0, y0] = q(-1), [x1, y1] = q(1), l = lit(Math.cos(t), Math.sin(t), 0); quad([[x0, y0, z], [x1, y1, z], [x1, y1, z + h], [x0, y0, z + h]], '#f2eee2', l); const [u0, v0] = q(-0.75), [u1, v1] = q(0.75); quad([[u0, v0, z + 0.12], [u1, v1, z + 0.12], [u1, v1, z + h - 0.12], [u0, v0, z + h - 0.12]], col, l); } };
const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
// Šikmá plocha (střecha): první dva body jsou okap, poslední leží nahoře. Odvrácenou plochu nekreslí.
function slope(ps, col, t) {
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], norm = v => { const l = Math.hypot(...v); return v.map(c => c / l); };
  const u = norm(sub(ps[1], ps[0])), e = sub(ps[ps.length - 1], ps[0]), k = dot(e, u), v = norm(e.map((c, i) => c - k * u[i]));
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (n[2] < 0) n = n.map(c => -c);
  if (dot(n, VIEW) < 0.02) return;
  on(ps[0], u, v, lit(...n), () => {
    const p2 = ps.map(p => { const s = sub(p, ps[0]); return [dot(s, u), dot(s, v)]; }); Q(p2, col);
    const sn = look.snow * snowHold(n[2]), veil = () => { if (sn) { g.fillStyle = snowVeil(0.93 * sn / look.snow, Math.min(1.02, 0.62 + 0.36 * L)); g.fill(); } }; if (!t) { veil(); return; } g.clip(); const us = p2.map(p => p[0]), vs = p2.map(p => p[1]), u0 = Math.min(...us), v0 = Math.min(...vs); X(t, u0, v0, Math.max(...us) - u0, Math.max(...vs) - v0); D(u0, v0, Math.max(...us) - u0, 0.16, 0.3);
    if (sn) { g.beginPath(); p2.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); veil(); }
  });
}
const quad = (ps, col, k) => { g.beginPath(); ps.forEach((p, i) => { const q = pt(...p); if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); g.closePath(); g.fillStyle = shade(col, k); g.fill(); };
// Sedlová střecha nad obdélníkem, hřeben o r výš. dir 'a' = hřeben podél ulice (okap k ulici), 'b' = štít do ulice.
// o: c barva, t textura, wall + wt štít, fn(šířka štítu) = co je na štítu, ov přesah okapu, og přesah štítu, trim barva lemu
function gable(a, b, w, d, z, r, dir, o) {
  const ov = o.ov ?? 0.45, og = o.og ?? 0.3, along = dir === 'a', half = (along ? d : w) / 2, k = r / half, ze = z - ov * k, trim = o.trim || '#6b4a34';
  const G = (s, c, h) => along ? [s, c, h] : [c, s, h], s0 = (along ? a : b) - og, s1 = (along ? a + w : b + d) + og, c0 = (along ? b : a) - ov, c1 = (along ? b + d : a + w) + ov, cm = (c0 + c1) / 2, top = z + r;
  slope([G(s0, c0, ze), G(s1, c0, ze), G(s1, cm, top), G(s0, cm, top)], o.c, o.t);
  const ws = along ? a + w : b + d, under0 = [G(ws, (along ? b : a), z), G(s1, c0, ze - 0.2), G(s1, cm, top - 0.2), G(ws, cm, top - 0.1)]; quad(under0, trim, 0.5);   // podhled přesahu za štítem
  const tri = () => { const n = half * 2; g.beginPath(); g.moveTo(0, -0.02); g.lineTo(n, -0.02); g.lineTo(half, r); g.closePath(); g.fillStyle = shade(o.wall, L); g.fill(); g.save(); g.clip(); if (o.wt) X(o.wt, 0, 0, n, r); g.restore(); if (o.fn) o.fn(n); };
  if (along) E(a + w, b + d, z, tri); else F(a, b + d, z, tri);
  const near = [G(s1, c0, ze), G(s1, cm, top), G(s1, c1, ze)], dz = 0.26, l = along ? lit(1, 0, 0) : lit(0, 1, 0);   // lem štítu
  const under = p => [p[0], p[1], p[2] - dz];
  quad([near[0], near[1], under(near[1]), under(near[0])], trim, l * 0.8);
  slope([G(s0, c1, ze), G(s1, c1, ze), G(s1, cm, top), G(s0, cm, top)], o.c, o.t);
  quad([near[1], near[2], under(near[2]), under(near[1])], trim, l * 1.05);
  quad([G(s0, c1, ze), G(s1, c1, ze), under(G(s1, c1, ze)), under(G(s0, c1, ze))], o.gut || '#8d8a82', (along ? lit(0, 1, 0) : lit(1, 0, 0)) * 0.85);   // okap
  ln(G(s0, cm, top + 0.03), G(s1, cm, top + 0.03), shade(o.c, 0.74), 0.45);
}
// Valbová střecha: rl = délka hřebene (0 = jehlan), hřeben podél ulice (dir 'a') nebo kolmo.
function hip(a, b, w, d, z, r, rl, dir, o) {
  const ov = o.ov ?? 0.4, a0 = a - ov, a1 = a + w + ov, b0 = b - ov, b1 = b + d + ov, am = (a0 + a1) / 2, bm = (b0 + b1) / 2, h = rl / 2, tz = z + r;
  const p = dir === 'a' ? [am - h, bm] : [am, bm - h], q = dir === 'a' ? [am + h, bm] : [am, bm + h], P0 = [...p, tz], P1 = [...q, tz], A = [a0, b0, z], B = [a1, b0, z], C = [a1, b1, z], Dd = [a0, b1, z];
  if (dir === 'a') { slope([A, B, P1, P0], o.c, o.t); slope([Dd, A, P0], o.c, o.t); slope([C, B, P1], o.c, o.t); slope([Dd, C, P1, P0], o.c, o.t); }
  else { slope([A, B, P0], o.c, o.t); slope([Dd, A, P0, P1], o.c, o.t); slope([C, B, P0, P1], o.c, o.t); slope([Dd, C, P1], o.c, o.t); }
  const e = shade(o.c, 0.74); ln(P0, P1, e, 0.45); ln(C, P1, e, 0.4); if (dir === 'a') ln(Dd, P0, e, 0.35); else ln(B, P0, e, 0.35);
  F(a0, b1, z - 0.2, () => R(0, 0, a1 - a0, 0.22, o.gut || '#8d8a82', 0.85)); E(a1, b1, z - 0.2, () => R(0, 0, b1 - b0, 0.22, o.gut || '#8d8a82', 0.85));
}
// Zkosený hranol (mansarda, patka, helmice): nahoře o ins užší
function taper(a, b, w, d, z, h, ins, col, t, cap) {
  const q = [[a, b, z], [a + w, b, z], [a + w, b + d, z], [a, b + d, z]], i = ins, u = [[a + i, b + i, z + h], [a + w - i, b + i, z + h], [a + w - i, b + d - i, z + h], [a + i, b + d - i, z + h]];
  slope([q[0], q[1], u[1], u[0]], col, t); slope([q[3], q[0], u[0], u[3]], col, t); slope([q[2], q[1], u[1], u[2]], col, t); slope([q[3], q[2], u[2], u[3]], col, t);
  if (cap) quad(u, look.snow ? hexOf(snowOn(cap)) : cap, lit(0, 0, 1)); ln(q[2], u[2], shade(col, 0.7), 0.5);
}
// Rotační těleso (věžička, báň, sloup, jehla): prof = [[poloměr, výška], …] odspodu, n = počet stěn
function lathe(a, b, z, prof, col, n = 12) {
  g.lineWidth = 0.25;
  for (let i = 0; i < prof.length - 1; i++) { const [r0, h0] = prof[i], [r1, h1] = prof[i + 1], c = prof[i][2] || col; for (let j = 0; j < n; j++) {
    const t0 = (j + 0.5) / n * 6.2832, t1 = (j + 1.5) / n * 6.2832, tm = (t0 + t1) / 2, m = Math.hypot(h1 - h0, r0 - r1) || 1, nn = [Math.cos(tm) * (h1 - h0) / m, Math.sin(tm) * (h1 - h0) / m, (r0 - r1) / m];
    if (dot(nn, VIEW) < 0) continue; const f = (r, t, h) => [a + Math.cos(t) * r, b + Math.sin(t) * r, z + h]; quad([f(r0, t0, h0), f(r0, t1, h0), f(r1, t1, h1), f(r1, t0, h1)], look.snow ? hexOf(snowOn(c, snowHold(nn[2]))) : c, lit(...nn)); g.strokeStyle = g.fillStyle; g.stroke(); } }
}
const cross = (a, b, z, h = 1.5) => { ln([a, b, z], [a, b, z + h], '#d8bd6a', 0.6); const p = pt(a, b, z + h * 0.68); g.fillStyle = '#d8bd6a'; g.fillRect(p[0] - 0.75, p[1] - 0.3, 1.5, 0.6); };

// ---------- díly domu (kreslí se v rovině stěny) ----------
const GLASS = '#3f5260';
// Okno: levý dolní roh u, v, šířka w, výška h. o: s šambrána (šířka) + sc barva, fr rám, n křídel, tr = nadsvětlík, hood = římsička ('t' trojúhelná, 'o' oblouk), sill barva parapetu (false = žádný), gl sklo
function win(u, v, w, h, o = {}) {
  const fr = o.fr || '#f2eee2', s = o.s || 0;
  if (s) { R(u - s, v - s * 0.7, w + 2 * s, h + s * 1.8, o.sc || '#efe7d6'); D(u + w + s, v - s * 0.7, 0.07, h + s * 1.8, 0.22); }
  if (o.arch) O(u + w / 2, v + h, w / 2 + s, o.sc || '#efe7d6', 1, true);
  R(u, v, w, h, fr); if (o.arch) { O(u + w / 2, v + h, w / 2, fr, 1, true); O(u + w / 2, v + h, w / 2 - 0.08, o.gl || GLASS, 0.9, true); }
  const n = o.n || 2, t = o.thin ? 0.05 : 0.085, hh = o.tr ? h * 0.66 : h, pw = w / n;
  for (let i = 0; i < n; i++) {
    const c = o.gl || GLASS, x = u + i * pw + t, q = pw - t * 1.6; R(x, v + t, q, hh - t * 1.7, c); if (o.tr) R(x, v + hh, q, h - hh - t, c, 0.86);
    g.fillStyle = 'rgba(190,215,228,.26)'; g.fillRect(x, v + t, q * 0.45, hh * 0.5);
    if (!o.bare && rnd() < 0.45) { g.fillStyle = 'rgba(245,238,220,.3)'; g.fillRect(x, v + hh * 0.42, q, hh * 0.5); }   // záclona
  }
  D(u, v + h - 0.15, w, 0.15, 0.34); if (o.arch) D(u, v + h, w, 0.05, 0.1);
  if (o.sill !== false) { R(u - s - 0.08, v - s * 0.7 - 0.14, w + 2 * s + 0.16, 0.14, o.sill || '#ddd5c2', 1.06); D(u - s, v - s * 0.7 - 0.27, w + 2 * s, 0.13, 0.2); }
  if (o.hood) { const y = v + h + s + 0.12; R(u - s - 0.12, y, w + 2 * s + 0.24, 0.17, o.sc || '#efe7d6', 1.08); D(u - s, y - 0.1, w + 2 * s, 0.1, 0.24); if (o.hood === 't') Q([[u - s - 0.12, y + 0.17], [u + w + s + 0.12, y + 0.17], [u + w / 2, y + 0.6]], o.sc || '#efe7d6', 1.08); if (o.hood === 'o') O(u + w / 2, y + 0.1, w / 2 + s, o.sc || '#efe7d6', 1.06, true); }
  if (o.shut) for (const x of [u - w * 0.5 - 0.05, u + w + 0.05]) { R(x, v - 0.05, w * 0.5, h + 0.1, o.shut); for (let y = v + 0.1; y < v + h; y += 0.24) D(x + 0.06, y, w * 0.5 - 0.12, 0.09, 0.22); }
  if (o.box) { R(u - 0.05, v - 0.34, w + 0.1, 0.26, '#7a4b30'); for (let i = 0; i < 5; i++) O(u + (i + 0.5) * w / 5, v - 0.02, 0.15, i % 2 ? '#d8465c' : '#5f9a48'); }
}
// Řada n stejných oken na délku len
const row = (n, u, len, v, w, h, o) => { for (let i = 0; i < n; i++) win(u + (i + 0.5) * len / n - w / 2, v, w, h, o); };
function door(u, w, h, col = '#5d3a20', o = {}) {
  if (o.s !== 0) R(u - 0.16, 0, w + 0.32, h + 0.2, o.sc || '#e6dcc6'); R(u, 0, w, h, col); if (o.arch) { O(u + w / 2, h, w / 2 + 0.16, o.sc || '#e6dcc6', 1, true); O(u + w / 2, h, w / 2, GLASS, 0.95, true); }
  const n = o.n || (w > 1.2 ? 2 : 1); for (let i = 0; i < n; i++) { const x = u + i * w / n + 0.12, q = w / n - 0.24; D(x, 0.2, q, h * 0.32, 0.22); if (o.glass) R(x, 0.25, q, h - 0.45, GLASS); else R(x, h * 0.56, q, h * 0.32, GLASS); }
  D(u, h - 0.12, w, 0.12, 0.4); R(u - 0.2, 0, w + 0.4, 0.14, '#cfc7b4', 1.05);
}
// Výkladec: dřevěný nebo kovový rám, sklo, vývěsní štít nad ním
function shop(u, w, h, col, o = {}) {
  const n = o.n || Math.max(1, Math.round(w / 1.7)), sg = o.sign === 0 ? 0 : 0.55; R(u, 0, w, h + sg, col); D(u, 0, w, 0.4, 0.18);
  for (let i = 0; i < n; i++) { const x = u + i * w / n + 0.1, q = w / n - 0.2; R(x, 0.45, q, h - 0.55, o.gl || '#4a6170'); g.fillStyle = 'rgba(255,225,160,.3)'; g.fillRect(x, 0.45, q, (h - 0.55) * 0.42); g.fillStyle = 'rgba(200,225,235,.3)'; Q2([[x, h - 0.1], [x + q * 0.5, h - 0.1], [x + q * 0.15, 0.6], [x, 0.6]]); }
  if (sg) { R(u + 0.12, h + 0.1, w - 0.24, sg - 0.2, o.sc || '#ead9a8'); for (let x = u + w * 0.2; x < u + w * 0.8; x += 0.32) D(x, h + 0.2, 0.18, sg - 0.38, 0.55); } D(u, h - 0.1, w, 0.12, 0.35);
}
const Q2 = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
// Pruhovaná markýza nad výkladcem v průčelí (stěna b)
function awning(a, b, w, z, c1, c2) { for (let i = 0; i < 6; i++) slope([[a + w * i / 6, b + 1.1, z - 0.7], [a + w * (i + 1) / 6, b + 1.1, z - 0.7], [a + w * (i + 1) / 6, b, z], [a + w * i / 6, b, z]], i % 2 ? c2 : c1); F(a, b + 1.1, z - 0.95, () => { for (let i = 0; i < 6; i++) R(w * i / 6, 0, w / 6, 0.26, i % 2 ? c2 : c1, 0.9); }); }
// Balkon na průčelí (F) nebo boku (E): deska, zábradlí ('m' mříž, 'p' plné, 'g' sklo)
function balcony(front, x, w, z, o = {}) {
  const dp = o.d || 0.9, c = o.c || '#3b3a38', a = front ? x : o.at, b = front ? o.at : x;
  if (front) box(a, b, w, dp, z - 0.16, 0.16, o.slab || '#b9b1a0'); else box(a, b, dp, w, z - 0.16, 0.16, o.slab || '#b9b1a0');
  const rail = n => { if (o.k === 'p') { R(0, 0, n, 0.95, c); X('beton', 0, 0, n, 0.95); D(0, 0.86, n, 0.09, 0.2); } else if (o.k === 'g') { g.fillStyle = 'rgba(150,185,195,.5)'; g.fillRect(0, 0, n, 0.95); R(0, 0.9, n, 0.08, c); } else { R(0, 0.88, n, 0.1, c); for (let i = 0; i <= n / 0.28; i++) R(i * 0.28, 0, 0.09, 0.9, c); } };
  if (front) { F(a, b + dp, z, () => rail(w)); E(a + w, b + dp, z, () => rail(dp)); } else { F(a, b + w, z, () => rail(dp)); E(a + dp, b + w, z, () => rail(w)); }
}
const chimney = (a, b, z, h, w = 0.55, col = '#a5573f') => { box(a, b, w, w, z, h, col, { t: 'cihla' }); box(a - 0.08, b - 0.08, w + 0.16, w + 0.16, z + h, 0.16, '#b7b0a2'); T(a + 0.12, b + 0.12, z + h + 0.17, () => R(0, 0, w - 0.24, w - 0.24, '#241f1c')); };
// Vikýř ve střeše se sklonem k ulici: čelo, bok a stříška
function dormer(a, b, w, z, h, dep, wall, o = {}) {
  box(a, b - dep, w, dep, z, h, wall, { t: 'omitka' }); F(a, b, z, () => win(w * 0.18, h * 0.16, w * 0.64, h * 0.66, { n: o.n || 2, sill: false }));
  if (o.flat) box(a - 0.15, b - dep, w + 0.3, dep + 0.2, z + h, 0.14, o.c); else gable(a, b - dep, w, dep, z + h, o.r || w * 0.4, 'b', { c: o.c, t: o.t, wall, ov: 0.15, og: 0.15 });
}
const pipe = (a, b, z) => ln([a, b, 0.1], [a, b, z], '#8f959a', 0.5);
// Kvádrování v omítce (bosáž) a nároží
const rust = (n, h, st = 0.42) => { for (let v = st; v < h; v += st) D(0, v, n, 0.07, 0.24); };
const quoin = (n, z, h, col) => { for (let i = 0; i * 0.45 < h; i++) { const q = i % 2 ? 0.65 : 0.42; R(0, z + i * 0.45, q, 0.4, col, 1.05); R(n - q, z + i * 0.45, q, 0.4, col, 1.05); } };

// ---------- pozemek ----------
const lawn = () => T(0.25, 0.25, 0, () => { R(0, 0, 11.5, 11.5, '#7fb05c'); X('trava', 0, 0, 11.5, 11.5); });
const pave = (col = '#b8b0a0', t = 'dlazba') => T(0.1, 0.1, 0, () => { R(0, 0, 11.8, 11.8, col); if (t) X(t, 0, 0, 11.8, 11.8); });
const path = (a, b, w, d, col = '#c6bca6') => T(a, b, 0, () => { R(0, 0, w, d, col); X('dlazba', 0, 0, w, d); });
const beds = (a, b, w, d) => T(a, b, 0, () => { for (let i = 0; i < Math.round(d / 0.7); i++) { R(0, i * 0.7, w, 0.5, '#7a5a3a'); for (let x = 0.2; x < w; x += 0.5) O(x, i * 0.7 + 0.25, 0.18, i % 2 ? '#5d9a45' : '#8bbf55'); } });
// Plot kolem přivrácených stran pozemku. k: 'lat' laťkový, 'plet' pletivo na podezdívce, 'zed' zídka s kovovým plotem, 'mod' tmavé lamely; gap = [od, do] vrátka
function fence(k, gap, col) {
  const run = (n, gp) => { const seg = (u0, u1) => { if (u1 - u0 < 0.2) return;
    if (k === 'lat') { R(u0, 0.25, u1 - u0, 0.09, col, 0.85); R(u0, 0.75, u1 - u0, 0.09, col, 0.85); for (let u = u0; u < u1; u += 0.36) R(u, 0.05, 0.17, 1, col); }
    else if (k === 'plet') { R(u0, 0, u1 - u0, 0.3, '#a9a498'); g.fillStyle = 'rgba(70,90,70,.32)'; g.fillRect(u0, 0.3, u1 - u0, 0.8); for (let u = u0; u < u1; u += 1.9) R(u, 0, 0.12, 1.2, col); R(u0, 1.06, u1 - u0, 0.07, col); }
    else if (k === 'zed') { R(u0, 0, u1 - u0, 0.5, '#bdb5a3'); X('kamen', u0, 0, u1 - u0, 0.5); for (let u = u0; u < u1; u += 0.34) R(u, 0.5, 0.1, 0.6, col); R(u0, 0.98, u1 - u0, 0.08, col); for (let u = u0; u < u1; u += 2.8) R(u, 0, 0.36, 1.25, '#c9c1ae'); }
    else { R(u0, 0, u1 - u0, 0.2, '#8f8f8c'); for (let v = 0.28; v < 1.15; v += 0.2) R(u0, v, u1 - u0, 0.13, col); } };
    if (gp) { seg(0, gp[0]); seg(gp[1], n); } else seg(0, n); };
  F(0.3, 11.7, 0, () => run(11.4, gap)); E(11.7, 11.7, 0, () => run(11.4));
}

// ---------- podoby domů ----------
// type = typ domu ve hře (1 chalupa, 2 domek, 3 patrový dům, 4 činžovní dům, 5 kostel a veřejná stavba), from–to = roky stavby,
// text = krátká věta do panelu domu, sh = [a, b, šířka, hloubka, výška] těles, která vrhají stín, bush = keře [a, b, poloměr], draw(v) = kresba (v = barva 0–2)
const RED = ['#b9523a', '#a8462f', '#c0603f'], OLD = ['#96543c', '#a35a3c', '#87493a'], DARK = ['#5b5552', '#6a4a3e', '#4d5157'];
export const STYLES = [
  // ---- chalupy ----
  { id: 'roubenka', type: 1, from: 1700, to: 1879, name: 'Roubená chalupa', text: 'roubená chalupa se štítem z prken', sh: [[2.6, 1.4, 6.4, 8.2, 4.6]], bush: [[1.4, 10.6, 2.4], [10.6, 10.4, 1.8]], draw(v) {
    lawn(); path(8.9, 8.6, 1.1, 3); box(0.7, 2.2, 1.2, 2.8, 0, 1.4, '#a87c4e', { t: 'prkna' }); const a = 2.6, b = 1.4, w = 6.4, d = 8.2, wood = ['#74492d', '#5f3d28', '#825636'][v], c = ['#7d6a55', '#b0945a', '#6c5a49'][v], t = v === 1 ? 'dosky' : 'sindel';
    box(a - 0.1, b - 0.1, w + 0.2, d + 0.2, 0, 0.5, '#b7ae9b', { t: 'kamen' }); box(a, b, w, d, 0.5, 2.3, wood, { t: 'rouby', top: false });
    F(a, b + d, 0.5, () => { row(3, 0.3, w - 0.6, 0.75, 0.75, 0.95, { s: 0.09, sc: '#f3efe4', tr: 1, box: v === 2 }); });
    E(a + w, b + d, 0.5, () => { win(0.9, 0.75, 0.75, 0.95, { s: 0.09, sc: '#f3efe4' }); win(2.5, 0.75, 0.75, 0.95, { s: 0.09, sc: '#f3efe4' }); door(4.2, 0.95, 1.85, '#4a2f1e', { sc: '#8a6440' }); win(6.6, 0.9, 0.55, 0.6, {}); });
    gable(a, b, w, d, 2.8, 4.1, 'b', { c, t, wall: ['#8d6844', '#7a573a', '#99734c'][v], wt: 'late', ov: 0.7, og: 0.55, trim: '#5a3e2a', gut: '#5a3e2a', fn: n => { D(0, 1.7, n, 0.1, 0.35); win(n / 2 - 0.35, 0.65, 0.7, 0.75, { sill: false, s: 0.07, sc: '#f3efe4' }); R(0.2, 0, n - 0.4, 0.16, '#5a3e2a'); O(n / 2, 2.3, 0.22, '#2a201a'); } });
    F(a - 0.3, b + d + 0.02, 2.62, () => { R(0, 0, w + 0.6, 0.35, c, 0.9); X(t, 0, 0, w + 0.6, 0.35); });   // podlomenice
    chimney(a + 3.6, b + 3.6, 5.6, 2.2); fence('lat', [8.4, 9.8], '#b79a72');
  } },
  { id: 'baroko', type: 1, from: 1820, to: 1899, name: 'Statek „selské baroko“', text: 'zděný statek se zdobeným štítem, tzv. selské baroko', sh: [[0.9, 1, 6.2, 9.4, 4.8], [7.1, 9.6, 4.2, 0.6, 3]], bush: [[10.4, 4.6, 2.6]], draw(v) {
    lawn(); path(0.4, 10.6, 11.2, 1.1); path(7.2, 1, 4, 9.2, '#c9b993'); const a = 0.9, b = 1, w = 6.2, d = 9.4, wall = ['#ead9a6', '#f4f3ee', '#efc9a8'][v], tr = ['#f8f4ea', '#8b8f94', '#f8f4ea'][v], so = v === 1 ? '#8b8f94' : '#c9bfa8', rf = v === 1 ? '#c0683f' : OLD[v];   // bílá se šedým orámováním je podle Holašovic
    box(7.3, 0.8, 3.9, 2.6, 0, 2.6, '#e5dcc8', { t: 'omitka' }); gable(7.3, 0.8, 3.9, 2.6, 2.6, 1.5, 'a', { c: rf, t: 'taska', wall: '#e5dcc8', wt: 'omitka' });
    box(a, b, w, d, 0, 3.1, wall, { t: 'omitka', top: false, base: 1 }); gable(a, b, w, d - 0.4, 3.1, 3.7, 'b', { c: rf, t: 'taska', wall, og: 0 });
    E(a + w, b + d, 0, () => { R(0, 0, d, 0.5, so); row(3, 0.4, 5.4, 1.15, 0.8, 1.15, { s: 0.16, sc: tr }); door(6.3, 1, 2.1, '#6b4326', { sc: tr }); R(0, 2.85, d, 0.22, tr); });
    F(a, b + d, 0, () => {   // zvlněný štít vystupuje nad střechu
      g.beginPath(); g.moveTo(0, 3); g.lineTo(-0.15, 3.5); g.quadraticCurveTo(0.8, 3.7, 0.9, 4.7); g.lineTo(1.35, 4.8); g.quadraticCurveTo(1.5, 6.1, 2.4, 6.3); g.lineTo(2.4, 6.7); g.quadraticCurveTo(w / 2, 7.8, w - 2.4, 6.7); g.lineTo(w - 2.4, 6.3); g.quadraticCurveTo(w - 1.5, 6.1, w - 1.35, 4.8); g.lineTo(w - 0.9, 4.7); g.quadraticCurveTo(w - 0.8, 3.7, w + 0.15, 3.5); g.lineTo(w, 3); g.closePath();
      g.fillStyle = shade(wall, L); g.fill(); g.strokeStyle = shade(tr, L); g.lineWidth = 0.22; g.stroke();
      R(0, 0, w, 0.5, so); R(-0.1, 2.95, w + 0.2, 0.26, tr); R(0.9, 4.65, w - 1.8, 0.16, tr); [0, 1.95, 3.95, w - 0.3].forEach(u => R(u, 0.5, 0.3, 2.5, tr)); row(2, 1.1, 4, 1.15, 0.85, 1.2, { s: 0.17, sc: tr, hood: 'o' });
      win(w / 2 - 0.75, 3.5, 0.5, 0.75, { s: 0.1, sc: tr, n: 1, sill: false }); win(w / 2 + 0.25, 3.5, 0.5, 0.75, { s: 0.1, sc: tr, n: 1, sill: false }); O(w / 2, 5.6, 0.42, tr); O(w / 2, 5.6, 0.27, '#6a5a48');
    });
    box(7.1, 9.95, 4.3, 0.4, 0, 2.7, wall, { t: 'omitka' }); F(7.1, 10.35, 0, () => { R(0, 2.55, 4.3, 0.2, tr); O(2.5, 2.4, 1.3, tr, 1, true); R(1.2, 0, 2.6, 2.45, tr); R(1.45, 0, 2.1, 2.35, '#6b4a2c'); O(2.5, 2.35, 1.05, '#6b4a2c', 1, true); X('late', 1.45, 0, 2.1, 2.35); R(0.25, 0, 0.75, 1.9, '#6b4a2c'); });
    chimney(a + 3.4, b + 5, 5.8, 1.7, 0.6, '#d8cdb8');
  } },
  { id: 'chalupa', type: 1, from: 1870, to: 1969, name: 'Zděná vesnická chalupa', text: 'zděný přízemní domek se sedlovou střechou', sh: [[1.3, 3.2, 9.2, 6, 4.2]], bush: [[1.4, 10.5, 2.6], [9.6, 10.6, 2]], draw(v) {
    lawn(); path(5.2, 9.2, 1.2, 2.4); beds(1, 0.8, 5, 1.8); const a = 1.3, b = 3.2, w = 9.2, d = 6, wall = ['#ece2c6', '#e6cf9b', '#dcd8c6'][v], sh = ['#4d6e4c', '#7c3f31', '#47637e'][v];
    box(a - 0.06, b - 0.06, w + 0.12, d + 0.12, 0, 0.5, '#a39b8b', { t: 'kamen' }); box(a, b, w, d, 0.5, 2.6, wall, { t: 'omitka', top: false });
    F(a, b + d, 0.5, () => { [0.6, 2.15, 5.7, 7.4].forEach((u, i) => win(u, 0.75, 0.95, 1.25, { s: 0.12, shut: i % 2 && v ? sh : 0, tr: 1, box: i === 0 })); door(4, 1.05, 2.05, sh); });
    E(a + w, b + d, 0.5, () => { win(1.1, 0.75, 0.9, 1.25, { s: 0.12, tr: 1 }); win(3.7, 0.75, 0.9, 1.25, { s: 0.12, tr: 1 }); });
    gable(a, b, w, d, 3.1, 3.4, 'a', { c: RED[v], t: 'taska', wall, wt: 'omitka', fn: n => { win(n / 2 - 0.4, 0.7, 0.8, 0.95, { s: 0.1 }); } }); chimney(a + 3, b + 2.4, 5.4, 2.1); chimney(a + 7, b + 3, 5.3, 1.7, 0.5); fence('lat', [4.6, 6.2], ['#cbb88f', '#a98a60', '#8c9a80'][v]);
  } },
  { id: 'finsky', type: 1, from: 1946, to: 1960, name: 'Finský domek', text: 'montovaný dřevěný „finský domek“ z poválečné obnovy', sh: [[1.8, 3, 8.4, 6.4, 4.2]], bush: [[1.3, 10.4, 2.4], [10.8, 9.6, 2.2]], draw(v) {
    lawn(); path(3, 9.4, 1.1, 2.3); beds(6.4, 0.7, 5, 1.8); const a = 1.8, b = 3, w = 8.4, d = 6.4, wall = ['#7c4631', '#d9c48a', '#7f8f6a'][v];
    box(a - 0.05, b - 0.05, w + 0.1, d + 0.1, 0, 0.7, '#a8a398', { t: 'beton' }); box(a, b, w, d, 0.7, 2.6, wall, { t: 'late', top: false });
    F(a, b + d, 0.7, () => { door(1.3, 0.95, 2, '#e8e0cc', { sc: '#f1ece0' }); win(3.2, 0.8, 1.5, 1.2, { s: 0.1, sc: '#f6f2e8', n: 3 }); win(6, 0.8, 1.5, 1.2, { s: 0.1, sc: '#f6f2e8', n: 3 }); });
    E(a + w, b + d, 0.7, () => { win(1.1, 0.8, 1.2, 1.2, { s: 0.1, sc: '#f6f2e8' }); win(4, 0.8, 1.2, 1.2, { s: 0.1, sc: '#f6f2e8' }); });
    gable(a, b, w, d, 3.3, 3.5, 'a', { c: ['#9a958b', '#8c4a3a', '#b0644a'][v], t: v ? 'taska' : 'eternit', wall, wt: 'late', trim: '#efe9db', fn: n => { D(0, 0.02, n, 0.12, 0.3); win(n / 2 - 0.85, 0.75, 0.75, 1, { s: 0.09, sc: '#f6f2e8' }); win(n / 2 + 0.1, 0.75, 0.75, 1, { s: 0.09, sc: '#f6f2e8' }); } });
    box(a + 0.9, b + d, 1.8, 1.1, 0, 0.6, '#b3ada0'); slope([[a + 0.8, b + d + 1.2, 2.95], [a + 2.8, b + d + 1.2, 2.95], [a + 2.8, b + d, 3.3], [a + 0.8, b + d, 3.3]], '#8c4a3a', 'plech'); ln([a + 0.95, b + d + 1.1, 0.6], [a + 0.95, b + d + 1.1, 2.95], '#efe9db', 0.4); ln([a + 2.65, b + d + 1.1, 0.6], [a + 2.65, b + d + 1.1, 2.95], '#efe9db', 0.4);
    chimney(a + 3.6, b + 2.6, 5.8, 1.9); fence('lat', [2.4, 4], '#a9906a');
  } },
  { id: 'okal', type: 1, from: 1968, to: 1993, name: 'Montovaný domek „okál“', text: 'montovaný domek se strmou střechou, lidově „okál“', sh: [[1.6, 2.2, 8.8, 7.4, 4.8]], bush: [[1.2, 10.6, 1.8], [2.4, 10.7, 1.6], [10.7, 10.6, 2.2]], draw(v) {
    lawn(); path(7.6, 9.6, 2.6, 2.1, '#a9a69c'); const a = 1.6, b = 2.2, w = 8.8, d = 7.4, wall = ['#ece8dc', '#e3d6b4', '#d9dccf'][v], wood = '#7a4f32';
    box(a, b, w, d, 0, 1.4, '#a9a295', { t: 'beton' }); box(a, b, w, d, 1.4, 2.5, wall, { t: 'brizolit', top: false });
    F(a, b + d, 0, () => { R(6, 0, 2.3, 2.1, '#6f7f86'); X('prkna', 6, 0, 2.3, 2.1); D(6, 1.95, 2.3, 0.15, 0.3); win(0.8, 0.5, 1, 0.55, { n: 1 }); win(0.7, 2.1, 2.1, 1.3, { n: 3, fr: wood }); win(3.5, 2.1, 1.2, 1.3, { fr: wood }); win(6.3, 2.35, 1.5, 1.1, { fr: wood }); });
    E(a + w, b + d, 0, () => { win(1, 2.1, 1.5, 1.3, { fr: wood }); win(4.6, 2.1, 1.5, 1.3, { fr: wood }); win(5, 0.5, 1, 0.55, { n: 1 }); });
    gable(a, b, w, d, 3.9, 4.6, 'a', { c: ['#5c5a58', '#7c4a3c', '#4e5a52'][v], t: 'eternit', wall: wood, wt: 'late', ov: 0.6, og: 0.5, trim: '#4a3222', fn: n => { win(n / 2 - 1.1, 0.5, 1.2, 1.4, { fr: '#efe9dc', s: 0.06 }); win(n / 2 + 0.3, 0.5, 0.8, 1.4, { fr: '#efe9dc', s: 0.06, n: 1 }); D(0, 0, n, 0.12, 0.3); } });
    chimney(a + 5.6, b + 3.4, 7, 2, 0.5, '#8f8b84'); fence('plet', [7, 9.8], '#5d7a5c');
  } },
  { id: 'bungalov', type: 1, from: 1994, to: 9999, name: 'Bungalov', text: 'přízemní katalogový dům s valbovou střechou', sh: [[1, 2, 9.8, 7.6, 3.4]], bush: [[4.4, 10.7, 1.6], [5.4, 10.8, 1.4], [6.4, 10.7, 1.6]], draw(v) {
    lawn(); path(0.9, 9.6, 3.1, 2.1, '#b4b2ac'); const a = 1, b = 2, w = 9.8, d = 7.6, wall = ['#f3efe4', '#efd9a0', '#e9e2d6'][v], fr = ['#4a4d50', '#f6f4ee', '#6b4a34'][v];
    box(a, b, w, d, 0, 2.8, wall, { t: 'omitka', top: false }); both(a, b, w, d, 0, n => R(0, 0, n, 0.35, '#8b8780'));
    F(a, b + d, 0, () => { R(0.4, 0, 2.6, 2.25, '#d9d7d0'); for (let y = 0.3; y < 2.2; y += 0.45) D(0.4, y, 2.6, 0.06, 0.25); D(0.4, 2.1, 2.6, 0.15, 0.3); door(3.7, 1.05, 2.15, fr, { sc: wall, glass: 1 }); win(5.4, 0.9, 1.5, 1.25, { fr, thin: 1 }); win(7.7, 0.9, 1.5, 1.25, { fr, thin: 1 }); });
    E(a + w, b + d, 0, () => { win(0.9, 0.1, 2.5, 2.1, { fr, thin: 1, n: 2, sill: false }); win(4.6, 0.9, 1.4, 1.25, { fr, thin: 1 }); });
    hip(a, b, w, d, 2.8, 2.3, 2.6, 'a', { c: ['#55575a', '#a8503a', '#7a4438'][v], t: 'taska', ov: 0.6, gut: '#5c6064' }); chimney(a + 6.4, b + 3.6, 4.4, 1.1, 0.45, '#8c8a86'); fence('mod', [0.6, 4.2], '#5a5d60');
  } },
  { id: 'stodola', type: 1, from: 2013, to: 9999, name: 'Dům „moderní stodola“', text: 'současný dům jednoduchého tvaru s proskleným štítem', sh: [[2.6, 1.2, 6.6, 8.8, 4.8]], bush: [[1.2, 10.4, 1.6], [10.6, 6, 2]], draw(v) {
    lawn(); path(2.4, 10, 7, 1.6, '#c9c6bd'); const a = 2.6, b = 1.2, w = 6.6, d = 8.8, wall = ['#8d6a4a', '#f0eee8', '#3f4245'][v], c = ['#3f4347', '#4a4d50', '#35383b'][v];
    box(a, b, w, d, 0, 2.9, wall, { t: v === 1 ? 'omitka' : 'late', top: false });
    E(a + w, b + d, 0, () => { win(0.8, 0.1, 2.6, 2.2, { fr: '#2f3235', thin: 1, n: 2, sill: false }); win(4.5, 0.9, 0.7, 1.4, { fr: '#2f3235', thin: 1, n: 1, sill: false }); door(6.4, 1.1, 2.2, '#2f3235', { s: 0, glass: 1 }); });
    gable(a, b, w, d, 2.9, 4, 'b', { c, t: 'plech', wall, wt: v === 1 ? 'omitka' : 'late', ov: 0.05, og: 0.05, trim: c, gut: c, fn: n => { Q([[0.9, 0], [n - 0.9, 0], [n - 0.9, 0.75], [n / 2, 3.1], [0.9, 0.75]], '#2f3235'); Q([[1.05, 0.05], [n / 2 - 0.05, 0.05], [n / 2 - 0.05, 2.75], [1.05, 0.7]], GLASS, 1.1); Q([[n / 2 + 0.05, 0.05], [n - 1.05, 0.05], [n - 1.05, 0.7], [n / 2 + 0.05, 2.75]], GLASS, 0.95); } });
    F(a, b + d, 0, () => { R(0.9, 0, w - 1.8, 2.95, '#2f3235'); row(3, 0.9, w - 1.8, 0.1, 1.45, 2.65, { fr: '#2f3235', thin: 1, n: 1, sill: false, bare: 1 }); });
    lathe(a + 4.6, b + 3.4, 5.4, [[0.18, 0], [0.18, 1.6]], '#8d9296', 8); fence('mod', [2, 9.4], '#8b8e90');
  } },
  // ---- domky a vily ----
  { id: 'vilka', type: 2, from: 1700, to: 1918, name: 'Předměstský domek', text: 'předměstský domek z doby Rakouska-Uherska', sh: [[1.6, 2.2, 8.6, 7.2, 5.8]], bush: [[1.3, 10.4, 2.6], [9.8, 10.6, 2.2], [10.9, 5, 2.4]], draw(v) {
    lawn(); path(7.6, 9.4, 1.2, 2.3); const a = 1.6, b = 2.2, w = 8.6, d = 7.2, wall = ['#e9d3a2', '#dcc3a4', '#c9d0b8'][v], tr = '#f2ecdc';
    box(a, b, w, d, 0, 0.9, '#a79e8c', { t: 'kamen' }); box(a, b, w, d, 0.9, 3.4, wall, { t: 'omitka', top: false }); band(a, b, w, d, 4.1, 0.25, tr);
    both(a, b, w, d, 0.9, (n, f) => { quoin(n, 0.1, 3.1, '#b5674c'); if (!f) { row(3, 0.5, n - 1, 1, 0.95, 1.6, { s: 0.15, sc: tr, tr: 1, hood: 1 }); } else { door(6.2, 1.1, 2.3, '#6b4326', { arch: 1 }); } });
    box(a + 0.6, b + d, 4.2, 0.9, 0, 4.6, wall, { t: 'omitka', top: false, base: 1 }); F(a + 0.6, b + d + 0.9, 0.9, () => { R(0, -0.9, 4.2, 0.9, '#a79e8c'); X('kamen', 0, -0.9, 4.2, 0.9); quoin(4.2, 0.1, 3.5, '#b5674c'); win(0.8, 1, 1, 1.65, { s: 0.15, sc: tr, tr: 1, hood: 't' }); win(2.4, 1, 1, 1.65, { s: 0.15, sc: tr, tr: 1, hood: 't' }); });
    hip(a, b, w, d, 4.35, 3.2, 3.4, 'a', { c: RED[v], t: 'taska' }); chimney(a + 6.2, b + 2.6, 6.2, 2.4); chimney(a + 3, b + 1.6, 6, 2.2);
    gable(a + 0.6, b + 2.6, 4.2, d - 1.7, 4.6, 2.5, 'b', { c: RED[v], t: 'taska', wall, wt: 'omitka', ov: 0.4, og: 0.5, trim: '#7a4b30', fn: n => { win(n / 2 - 0.4, 0.4, 0.8, 1.05, { s: 0.1, arch: 1, sc: tr }); } });
    fence('zed', [7, 9], '#3f4a42');
  } },
  { id: 'zahradni', type: 2, from: 1919, to: 1938, name: 'Domek zahradního města', text: 'domek z prvorepublikového zahradního města', sh: [[1.8, 2.4, 8.4, 7, 6.6]], bush: [[1.2, 10.6, 2.4], [6.8, 10.7, 1.8], [10.7, 10.4, 2.6]], draw(v) {
    lawn(); path(3, 9.4, 1.2, 2.3); const a = 1.8, b = 2.4, w = 8.4, d = 7, up = ['#efe6d0', '#e8d8ae', '#ede9de'][v];
    box(a, b, w, d, 0, 3.4, '#a9563f', { t: 'cihla', top: false }); box(a - 0.08, b - 0.08, w + 0.16, d + 0.16, 3.4, 2.6, up, { t: 'omitka', top: false }); both(a - 0.08, b - 0.08, w + 0.16, d + 0.16, 3.4, n => { R(0, 0, n, 0.2, '#f6f1e4'); D(0, -0.2, n, 0.2, 0.25); });
    F(a, b + d, 0, () => { door(1.1, 1.15, 2.2, '#3f5a48', { sc: '#f0e9d8', arch: 1 }); win(3.4, 1.1, 1.7, 1.5, { s: 0.12, n: 3, tr: 1 }); win(6.1, 1.1, 1.4, 1.5, { s: 0.12, tr: 1 }); row(3, 0.3, w - 0.6, 4, 1.1, 1.3, { shut: '#4b7055', n: 2 }); });
    E(a + w, b + d, 0, () => { row(2, 0.4, d - 0.8, 1.1, 1.1, 1.5, { s: 0.12, tr: 1 }); row(2, 0.4, d - 0.8, 4, 1, 1.3, { shut: '#4b7055' }); });
    gable(a - 0.08, b - 0.08, w + 0.16, d + 0.16, 6, 4.4, 'a', { c: RED[v], t: 'taska', wall: '#a9563f', wt: 'cihla', ov: 0.5, fn: n => { win(n / 2 - 0.5, 0.7, 1, 1.2, { s: 0.1 }); D(0, 0, n, 0.12, 0.25); } });
    dormer(a + 3, b + 6, 2.4, 6.7, 1.4, 2.6, '#efe6d0', { c: RED[v], t: 'taska', n: 3, r: 0.9 }); chimney(a + 6.6, b + 2.6, 8.6, 2.4); fence('zed', [2.4, 4.4], '#4b5a4b');
  } },
  { id: 'bata', type: 2, from: 1923, to: 1948, name: 'Baťovský domek', text: 'cihlový domek s plochou střechou podle baťovského Zlína', sh: [[1.9, 2.4, 8.2, 7, 6.4]], bush: [[1.2, 9.8, 2.4], [10.8, 8, 2.6], [8.4, 10.6, 2]], draw(v) {
    lawn(); path(2.6, 9.4, 1.2, 2.4); const a = 1.9, b = 2.4, w = 8.2, d = 7, br = ['#b0573d', '#a34d37', '#bb6446'][v];
    box(a, b, w, d, 0, 6.2, br, { t: 'cihla', top: '#5d5751', base: 1 }); both(a, b, w, d, 0, n => { R(0, 0, n, 0.4, '#a8a297'); });
    F(a, b + d, 0, () => { door(0.8, 1, 2.1, '#5b4430', { sc: '#e9e1cf' }); win(2.9, 1.05, 1.7, 1.3, { s: 0.1, n: 3 }); win(5.6, 1.05, 1.7, 1.3, { s: 0.1, n: 3 }); win(0.9, 3.9, 0.9, 1.3, { s: 0.1 }); win(2.9, 3.9, 1.7, 1.3, { s: 0.1, n: 3 }); win(5.6, 3.9, 1.7, 1.3, { s: 0.1, n: 3 }); });
    E(a + w, b + d, 0, () => { win(1, 1.05, 1.4, 1.3, { s: 0.1 }); win(4.4, 1.05, 0.9, 1.3, { s: 0.1 }); win(1, 3.9, 1.4, 1.3, { s: 0.1 }); win(4.4, 3.9, 0.9, 1.3, { s: 0.1 }); });
    box(a - 0.3, b - 0.3, w + 0.6, d + 0.6, 6.2, 0.22, '#e6dfcf', { top: '#6a645c' }); box(a + 0.5, b + d, 1.7, 1, 2.4, 0.16, '#d9d2c2'); chimney(a + 4.6, b + 2.8, 6.42, 1.2, 0.6, br); pipe(a + w + 0.05, b + d + 0.05, 6.2);
  } },
  { id: 'funkcvila', type: 2, from: 1928, to: 1949, name: 'Funkcionalistická vila', text: 'bílá funkcionalistická vila s plochou střechou', sh: [[1.4, 2, 9.2, 7, 5.4], [1.4, 2, 5.6, 7, 7.6]], bush: [[1.2, 10.5, 2.4], [9.6, 10.6, 2]], draw(v) {
    lawn(); path(6.4, 9.2, 1.2, 2.5); const a = 1.4, b = 2, w = 9.2, d = 7, wall = ['#f3f0e6', '#ece5cf', '#e6e8e2'][v], fr = ['#3e5a6b', '#6b3a30', '#3d4a42'][v];
    box(a, b, w, d, 0, 5.6, wall, { t: 'omitka', top: '#a8a49a', tt: 'dlazba', base: 1 });
    F(a, b + d, 0, () => { win(0.7, 1, 4, 1.45, { fr, thin: 1, n: 6 }); door(5.4, 1.1, 2.2, fr, { s: 0, glass: 1 }); win(7.4, 1.4, 1.1, 1, { fr, thin: 1 }); win(0.7, 3.9, 6, 1.25, { fr, thin: 1, n: 8 }); });
    E(a + w, b + d, 0, () => { win(0.6, 0.9, 3, 1.5, { fr, thin: 1, n: 4 }); win(4.8, 1.3, 1.1, 1.1, { fr, thin: 1 }); win(4.6, 3.9, 1.5, 1.2, { fr, thin: 1 }); D(0.2, 5.4, d - 0.4, 0.2, 0.12); });
    box(a, b, 5.4, d - 2, 5.6, 2.3, wall, { t: 'omitka', top: '#98948a' }); F(a, b + d - 2, 5.6, () => { win(0.7, 0.1, 1, 1.9, { fr, thin: 1, n: 1, sill: false }); win(2.2, 0.7, 2.6, 1.2, { fr, thin: 1, n: 4 }); });   // ustoupené patro s terasou
    F(a, b + d, 5.6, () => { for (const y of [0.35, 0.65, 0.95]) R(0, y, w, 0.06, '#dfe3e4'); for (let u = 0; u <= w; u += 1.15) R(u, 0, 0.07, 1, '#dfe3e4'); }); E(a + w, b + d, 5.6, () => { for (const y of [0.35, 0.65, 0.95]) R(0, y, d, 0.06, '#dfe3e4'); for (let u = 0; u <= d; u += 1.15) R(u, 0, 0.07, 1, '#dfe3e4'); });
    box(a + 5, b + d, 2, 1.1, 2.4, 0.16, '#e9e5da'); balcony(false, b + 4.2, 2.6, 3.5, { at: a + w, d: 1.1, c: '#e4e6e4', slab: '#e9e5da' }); chimney(a + 1, b + 1, 7.9, 0.9, 0.55, '#d9d4c6'); fence('zed', [6, 8], '#59636a');
  } },
  { id: 'dvouletka2', type: 2, from: 1946, to: 1966, name: 'Dvouletkový řadový domek', text: 'jednoduchý patrový domek z let dvouletky', sh: [[0.6, 2.6, 10.8, 6.2, 6.4]], bush: [[1.2, 10.4, 2], [5.9, 10.6, 2], [10.9, 10.4, 1.8]], draw(v) {
    lawn(); path(2.6, 8.8, 1, 2.9); path(8.2, 8.8, 1, 2.9); const a = 0.6, b = 2.6, w = 10.8, d = 6.2, wall = ['#d9cfb4', '#cfc6b2', '#dcc79a'][v];
    box(a, b, w, d, 0, 5.6, wall, { t: 'brizolit', top: false }); both(a, b, w, d, 0, n => R(0, 0, n, 0.5, '#8f897d'));
    F(a, b + d, 0, () => { for (const o of [0, w / 2]) { door(o + 2.1, 0.95, 2.05, '#6b4a30', { sc: '#c9c0aa' }); win(o + 0.5, 1.1, 1.2, 1.3, { s: 0.07 }); win(o + 3.6, 1.1, 1.2, 1.3, { s: 0.07 }); win(o + 0.8, 3.7, 1.2, 1.3, { s: 0.07 }); win(o + 3.3, 3.7, 1.2, 1.3, { s: 0.07 }); } D(w / 2 - 0.04, 0, 0.08, 5.6, 0.18); });
    E(a + w, b + d, 0, () => { win(2.6, 3.7, 0.9, 1.3, { s: 0.07 }); win(2.6, 1.3, 0.9, 1, { s: 0.07 }); });
    gable(a, b, w, d, 5.6, 2.9, 'a', { c: ['#a3553c', '#96503c', '#b0623f'][v], t: 'taska', wall, wt: 'brizolit', ov: 0.35, og: 0.15, trim: '#a59c8a', fn: n => win(n / 2 - 0.35, 0.8, 0.7, 0.7, {}) });
    for (const o of [2, 2 + w / 2]) { box(a + o - 0.3, b + d, 1.7, 0.9, 2.35, 0.14, '#b9b3a4'); } chimney(a + 5, b + 2.5, 7.4, 1.8, 0.8); fence('plet', [2.2, 3.8], '#6a7a68');
  } },
  { id: 'sumperak', type: 2, from: 1966, to: 1992, name: 'Rodinný dům typu V („šumperák“)', text: 'rodinný dům typu V, lidově „šumperák“', sh: [[1, 2.4, 10, 7.4, 6]], bush: [[4.9, 10.6, 1.5], [5.7, 10.7, 1.4], [10.9, 5, 2.4]], draw(v) {
    lawn(); path(1.3, 9.6, 3.2, 2.1, '#a9a69c'); path(7.6, 9.6, 1.4, 2.1, '#a9a69c'); const a = 1, b = 2.4, w = 10, d = 7, wall = ['#efece2', '#e9ddb8', '#d6dfe2'][v], col = ['#b5452f', '#4b7a6a', '#c98a2f'][v], z1 = 2.6;
    box(a + 0.3, b, w - 0.6, d, 0, z1, '#cfc8b8', { t: 'brizolit', top: false });
    F(a + 0.3, b + d, 0, () => { X('kamen', 5.2, 0, 4.2, z1); R(0.5, 0, 2.7, 2.2, col); for (let i = 0; i < 6; i++) { const u = 0.5 + i * 0.45; Q([[u, 0], [u + 0.12, 0], [u + 0.57, 2.2], [u + 0.45, 2.2]].map(p => [Math.min(3.2, p[0]), p[1]]), '#f0ece0'); } win(3.7, 1.3, 1, 0.7, { thin: 1 }); door(6.5, 1.2, 2.1, col, { sc: '#e8e2d2', glass: 1 }); win(8.1, 1.2, 0.9, 0.9, { thin: 1 }); });
    E(a + w - 0.3, b + d, 0, () => { win(1.4, 1.2, 1.2, 0.7, { thin: 1 }); win(4.4, 1.2, 1.2, 0.7, { thin: 1 }); });
    const y1 = b + d + 1.35, k = 0.22, rf = ['#6b4a3a', '#565b5e', '#7a5240'][v], H = 3.5;   // průčelí patra je zkosené: dole vyčnívá nejvíc (y1), nahoře ustupuje o k na metr výšky
    box(a, b, w, d + 0.2, z1, 2.7, wall, { t: 'brizolit', top: false }); box(a, b + d + 0.2, w, 1.15, z1 - 0.22, 0.22, '#d9d4c6');
    F(a, b + d + 0.2, z1, () => { D(0, 0, w, 2.7, 0.14); win(0.7, 0.55, 1.5, 1.5, { thin: 1, sill: false }); win(3, 0.55, 1.6, 1.5, { thin: 1, n: 2, sill: false }); win(4.6, 0.05, 0.9, 2, { thin: 1, n: 1, sill: false }); win(5.5, 0.55, 1.6, 1.5, { thin: 1, n: 2, sill: false }); win(7.9, 0.55, 1.4, 1.5, { thin: 1, sill: false }); });
    E(a + 0.3, y1, z1, () => { Q([[0.05, 0], [1.15, 0], [1.15, H], [k * H, H]], wall, 0.86); O(0.75, 1.15, 0.24, '#5f625f'); });
    F(a + 0.3, y1 - 0.1, z1, () => { for (let u = 0.1; u < w - 0.7; u += 0.32) R(u, 0.08, 0.17, 0.85, col); R(0, 0.9, w - 0.6, 0.08, '#eceae2'); R(0, 0.1, w - 0.6, 0.06, '#eceae2'); });   // zábradlí ze svislých latí
    const at = h => y1 - k * h; slope([[a + 0.2, at(1.95) + 0.05, z1 + 1.95], [a + w - 0.2, at(1.95) + 0.05, z1 + 1.95], [a + w - 0.2, at(H), z1 + H], [a + 0.2, at(H), z1 + H]], rf, 'eternit');   // šikmý pás krytiny nad balkonem
    E(a + w, y1, z1, () => { Q([[0, 0], [d + 1.35, 0], [d + 1.35, 2.7], [k * H, H]], wall); X('brizolit', 1.15, 0, d + 0.2, 2.7); O(0.75, 1.15, 0.25, '#77776f'); win(2.6, 0.8, 1.5, 1.3, { thin: 1 }); win(5.8, 0.8, 1.1, 1.3, { thin: 1 }); });
    for (const x of [a, a + w - 0.3]) slope([[x, y1, z1], [x + 0.3, y1, z1], [x + 0.3, at(H), z1 + H], [x, at(H), z1 + H]], '#f1efe8');   // světlé hrany boků
    slope([[a - 0.08, at(H) + 0.08, z1 + H + 0.06], [a + w + 0.08, at(H) + 0.08, z1 + H + 0.06], [a + w + 0.08, b - 0.15, z1 + 2.76], [a - 0.08, b - 0.15, z1 + 2.76]], '#6f6e69');   // pultová střecha klesá dozadu
    ln([a + w + 0.08, at(H) + 0.08, z1 + H + 0.02], [a + w + 0.08, b - 0.15, z1 + 2.72], '#4b4a47', 0.5); ln([a - 0.08, at(H) + 0.08, z1 + H + 0.02], [a + w + 0.08, at(H) + 0.08, z1 + H + 0.02], '#4b4a47', 0.5); chimney(a + 6.4, b + 2.2, z1 + 2.9, 1.2, 0.5, '#b9b4a8'); fence('plet', [1, 4.6], '#6f8f9a');
  } },
  { id: 'katalog', type: 2, from: 1993, to: 2012, name: 'Katalogový dům', text: 'katalogový rodinný dům z devadesátých let a po roce 2000', sh: [[1.4, 2, 9.2, 7.4, 5.6]], bush: [[5.6, 10.7, 1.4], [6.6, 10.8, 1.5], [10.8, 10.4, 1.8]], draw(v) {
    lawn(); path(1.3, 9.4, 3, 2.3, '#c0a898'); path(7.4, 9.4, 1.2, 2.3, '#c0a898'); const a = 1.4, b = 2, w = 9.2, d = 7.4, wall = ['#f2cf83', '#eeb58c', '#dfe6b8'][v], c = ['#b9503a', '#8f4335', '#a84a36'][v], fr = '#fbfaf5';
    box(a, b, w, d, 0, 3.4, wall, { t: 'omitka', top: false }); both(a, b, w, d, 0, n => { R(0, 0, n, 0.45, '#a88f7c'); X('kamen', 0, 0, n, 0.45); });
    F(a, b + d, 0, () => { R(0.4, 0, 2.6, 2.3, '#f4f1ea'); for (let y = 0.4; y < 2.2; y += 0.5) D(0.4, y, 2.6, 0.06, 0.2); door(6.2, 1.1, 2.2, '#7a4a2c', { sc: wall, glass: 1 }); win(3.7, 1, 1.6, 1.4, { fr }); win(7.8, 1, 0.9, 1.4, { fr, n: 1 }); });
    E(a + w, b + d, 0, () => { win(0.7, 0.2, 2.4, 2.2, { fr, n: 3, sill: false }); win(4.6, 1, 1.4, 1.4, { fr }); });
    gable(a, b, w, d, 3.4, 4.1, 'a', { c, t: 'taska', wall, wt: 'omitka', ov: 0.6, og: 0.6, trim: '#6b3f28', gut: '#7a4a3a', fn: n => { win(n / 2 - 1.3, 0.5, 1.1, 1.35, { fr }); win(n / 2 + 0.2, 0.5, 1.1, 1.35, { fr }); } });
    box(a + 5.4, b + 3.4, 3.2, d - 3.2, 3.4, 2, wall, { t: 'omitka', top: false }); F(a + 5.4, b + d + 0.2, 3.4, () => win(0.8, 0.3, 1.6, 1.6, { fr, n: 2, sill: false })); gable(a + 5.4, b + 3, 3.2, d - 2.8, 5.4, 1.7, 'b', { c, t: 'taska', wall, wt: 'omitka', ov: 0.35, og: 0.4, trim: '#6b3f28', fn: n => O(n / 2, 0.7, 0.28, GLASS) });
    balcony(true, a + 5.5, 3, 3.4, { at: b + d + 0.2, d: 0.9, c: '#7a4a2c' }); slope([[a + 1, b + 7, 4.9], [a + 2.2, b + 7, 4.9], [a + 2.2, b + 5.6, 6.3], [a + 1, b + 5.6, 6.3]], '#55707f'); slope([[a + 3, b + 7, 4.9], [a + 4.2, b + 7, 4.9], [a + 4.2, b + 5.6, 6.3], [a + 3, b + 5.6, 6.3]], '#55707f'); chimney(a + 4.4, b + 2.6, 6.4, 2, 0.5, '#b8694c'); fence('zed', [0.8, 4.2], '#7a5236');
  } },
  { id: 'kubus', type: 2, from: 2006, to: 9999, name: 'Moderní rodinný dům', text: 'současný rodinný dům s plochou střechou a velkými okny', sh: [[1.2, 1.8, 9.6, 7.4, 3.4], [2.6, 1.8, 6.6, 7.4, 6.4]], bush: [[5.2, 10.7, 1.4], [6.2, 10.7, 1.4], [7.2, 10.7, 1.4]], draw(v) {
    lawn(); path(0.9, 9.2, 3.8, 2.5, '#bfbdb6'); const a = 1.2, b = 1.8, w = 9.6, d = 7.4, wall = '#f3f2ee', ac = ['#8a6443', '#4a4e52', '#9a9d9e'][v], fr = '#2e3134';
    box(a, b, w, d, 0, 3.2, v === 1 ? '#e2e0da' : wall, { t: 'omitka', top: '#8f8f8a', base: 1 });
    F(a, b + d, 0, () => { R(0.4, 0, 3, 2.4, ac); X('late', 0.4, 0, 3, 2.4); door(3.9, 1.1, 2.35, fr, { s: 0, glass: 1 }); win(5.7, 0.15, 3.4, 2.4, { fr, thin: 1, n: 3, sill: false, bare: 1 }); });
    E(a + w, b + d, 0, () => { win(0.5, 0.15, 3.6, 2.4, { fr, thin: 1, n: 3, sill: false, bare: 1 }); win(5.4, 1, 1.2, 1.2, { fr, thin: 1, n: 1, sill: false }); });
    box(a + 1.8, b, w - 2.6, d + 0.7, 3.2, 3, wall, { t: 'omitka', top: '#9a9a95' }); F(a + 1.8, b + d + 0.7, 3.2, () => { D(0, -0.1, w - 2.6, 0.14, 0.35); R(0.5, 0.5, 2.2, 2, ac); X('late', 0.5, 0.5, 2.2, 2); win(2.7, 0.5, 1.7, 2, { fr, thin: 1, n: 1, sill: false }); win(5, 0.5, 1.4, 2, { fr, thin: 1, n: 1, sill: false }); });
    E(a + w - 0.8, b + d + 0.7, 3.2, () => { win(1, 1.6, 4, 0.75, { fr, thin: 1, n: 3, sill: false }); }); both(a + 1.8, b, w - 2.6, d + 0.7, 6.05, n => R(-0.03, 0, n + 0.06, 0.18, '#55585b'));
    T(a + 3, b + 1.4, 6.35, () => { for (let i = 0; i < 3; i++) R(i * 1.5, 0, 1.3, 2.2, '#2c3f58'); }); fence('mod', [0.6, 4.8], '#74777a');
  } },
  // ---- patrové domy s obchodem ----
  { id: 'mestansky', type: 3, from: 1700, to: 1869, name: 'Měšťanský dům', text: 'starý měšťanský dům s podloubím a zdobeným štítem', sh: [[1.2, 1.2, 8.2, 9.6, 8.2]], draw(v) {
    pave('#aaa294'); const a = 1.2, b = 1.2, w = 8.2, d = 9.6, wall = ['#ecd9a4', '#e3b99a', '#c6d3bd'][v], tr = '#f7f2e6';
    box(a, b, w, d, 0, 7.2, wall, { t: 'omitka', top: false }); gable(a, b, w, d - 0.4, 7.2, 4.2, 'b', { c: OLD[v], t: 'taska', wall, og: 0 });
    E(a + w, b + d, 0, () => { rust(d, 3.2); R(0, 3.3, d, 0.28, tr); R(0, 6.95, d, 0.28, tr); row(4, 1.4, d - 1.6, 4.4, 0.95, 1.6, { s: 0.16, sc: tr, tr: 1 }); row(3, 2.6, d - 3, 1.2, 0.9, 1.3, { s: 0.14, sc: tr }); O(1.25, 2, 0.85, '#3a2f28', 1, true); R(0.4, 0, 1.7, 2.02, '#3a2f28'); });
    F(a, b + d, 0, () => {
      g.beginPath(); g.moveTo(0, 7.1); g.lineTo(-0.1, 7.9); g.quadraticCurveTo(1.1, 8.1, 1.2, 9.3); g.lineTo(1.7, 9.4); g.quadraticCurveTo(1.9, 10.8, 2.9, 11); g.lineTo(2.9, 11.5); g.lineTo(w / 2, 12.7); g.lineTo(w - 2.9, 11.5); g.lineTo(w - 2.9, 11); g.quadraticCurveTo(w - 1.9, 10.8, w - 1.7, 9.4); g.lineTo(w - 1.2, 9.3); g.quadraticCurveTo(w - 1.1, 8.1, w + 0.1, 7.9); g.lineTo(w, 7.1); g.closePath(); g.fillStyle = shade(wall, L); g.fill(); g.strokeStyle = shade(tr, L); g.lineWidth = 0.24; g.stroke();
      for (let i = 0; i < 3; i++) { const u = 0.55 + i * 2.55; R(u, 0, 2, 2.05, '#332a25'); O(u + 1, 2.05, 1, '#332a25', 1, true); R(u + 0.5, 0.2, 1, 1.9, i === 1 ? '#6b4326' : '#5b7684', 0.8); D(u, 0, 2, 3, 0.12); }   // podloubí
      R(0, 3.3, w, 0.3, tr); D(0, 3.18, w, 0.12, 0.25); R(-0.1, 7.05, w + 0.2, 0.32, tr); D(0, 6.9, w, 0.15, 0.25); R(1.2, 9.2, w - 2.4, 0.2, tr); [0, w - 0.35].forEach(u => R(u, 3.6, 0.35, 3.4, tr)); row(3, 0.4, w - 0.8, 4.35, 1, 1.65, { s: 0.17, sc: tr, tr: 1, hood: 't' }); row(2, 2, w - 4, 7.7, 0.8, 1.1, { s: 0.13, sc: tr }); O(w / 2, 10.3, 0.5, tr); O(w / 2, 10.3, 0.34, GLASS); });
    chimney(a + 5, b + 3, 9.6, 2, 0.7, '#d9cfbb'); chimney(a + 2.4, b + 5.4, 9.4, 2, 0.6, '#d9cfbb');
  } },
  { id: 'obchod19', type: 3, from: 1866, to: 1918, name: 'Dům s obchodem', text: 'dům s obchodem a bohatou fasádou z konce 19. století', sh: [[0.8, 1.2, 9.8, 9.4, 11]], draw(v) {
    pave(); const a = 0.8, b = 1.2, w = 9.8, d = 9.4, wall = ['#e2c78f', '#cfa98c', '#d7d6bf'][v], tr = '#f3ecdb', wd = ['#2f5a48', '#6b2f2a', '#3b4a63'][v];
    box(a, b, w, d, 0, 11.2, wall, { t: 'omitka', top: false }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 3.9, '#cdbfa2'); rust(n, 3.9); row(f ? 4 : 4, 0.3, n - 0.6, 4.9, 1, 1.9, { s: 0.17, sc: tr, tr: 1, hood: 't' }); row(4, 0.3, n - 0.6, 8.3, 1, 1.7, { s: 0.16, sc: tr, tr: 1, hood: 1 }); for (const u of [0, n - 0.4]) R(u, 4.1, 0.4, 6.7, tr); });
    F(a, b + d, 0, () => { shop(0.5, 5.4, 2.8, wd, { n: 3 }); door(6.8, 1.5, 2.9, '#5d3a20', { sc: tr, arch: 1 }); }); E(a + w, b + d, 0, () => { shop(0.4, 2.6, 2.8, wd, { n: 1 }); row(3, 3.4, d - 3.6, 1.2, 1, 1.7, { s: 0.12, sc: tr }); });
    band(a, b, w, d, 3.9, 0.3, tr, 0.15); band(a, b, w, d, 7.5, 0.18, tr, 0.1); both(a, b, w, d, 10.5, n => { for (let u = 0.2; u < n; u += 0.62) R(u, 0, 0.28, 0.6, tr, 0.92); }); band(a, b, w, d, 11, 0.42, tr, 0.42);
    hip(a, b, w, d, 11.4, 3.2, 4.2, 'a', { c: RED[v], t: 'taska', ov: 0.3 }); dormer(a + 2, b + d - 0.9, 1.3, 11.8, 1.2, 1.7, tr, { c: RED[v], n: 1 }); dormer(a + 6.4, b + d - 0.9, 1.3, 11.8, 1.2, 1.7, tr, { c: RED[v], n: 1 }); awning(a + 0.5, b + d, 5.4, 3, '#f1ead8', ['#3f7a5c', '#a83f34', '#4a6a96'][v]);
    chimney(a + 2.6, b + 2.6, 12.6, 2.3, 0.8); chimney(a + 7, b + 3.4, 12.6, 2.2, 0.7); pipe(a + w + 0.05, b + d + 0.05, 11);
  } },
  { id: 'narodni', type: 3, from: 1919, to: 1930, name: 'Dům v národním slohu', text: 'dům s obchodem v národním slohu (rondokubismus)', sh: [[0.9, 1.2, 9.6, 9.4, 11]], draw(v) {
    pave(); const a = 0.9, b = 1.2, w = 9.6, d = 9.4, wall = ['#c9634a', '#e6c06c', '#b9564a'][v], tr = v === 1 ? '#b85a4b' : '#f0e3c8';   // žlutá s červenými prvky je podle domu v Kladně
    box(a, b, w, d, 0, 11, wall, { t: 'omitka', top: false }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 3.6, '#b8a88a'); rust(n, 3.6, 0.6);
      for (const z of [4.1, 7.5]) { const k = f ? 4 : 4, s = (n - 0.6) / k; for (let i = 0; i < k; i++) { const u = 0.3 + i * s; R(u + 0.1, z - 0.15, s - 0.2, 2.7, tr); O(u + s / 2, z + 2.2, 0.62, wall); win(u + s / 2 - 0.5, z + 0.45, 1, 1.6, { s: 0.05, sc: tr, tr: 1, sill: wall }); for (const q of [u + 0.32, u + s - 0.32]) for (const y of [0.4, 1.2, 2]) O(q, z + y, 0.2, wall); } R(0, z - 0.5, n, 0.3, tr); for (let u = 0.4; u < n; u += 0.8) O(u, z - 0.5, 0.3, tr, 0.96); } });
    F(a, b + d, 0, () => { shop(0.6, 3.6, 2.6, '#7a3b2c', { n: 2 }); door(4.6, 1.3, 2.6, '#5d3a20', { sc: tr, arch: 1 }); shop(6.3, 2.8, 2.6, '#7a3b2c', { n: 2 }); }); E(a + w, b + d, 0, () => { shop(0.5, 2.6, 2.6, '#7a3b2c', { n: 1 }); row(3, 3.4, d - 3.6, 1.2, 1.1, 1.4, { s: 0.1, sc: tr }); });
    band(a, b, w, d, 3.6, 0.32, tr, 0.18); both(a, b, w, d, 10.35, n => { for (let u = 0.5; u < n - 0.2; u += 1) O(u, 0, 0.42, tr, 0.96, true); }); band(a, b, w, d, 10.9, 0.45, tr, 0.35);
    taper(a - 0.1, b - 0.1, w + 0.2, d + 0.2, 11.35, 2.2, 1.3, RED[v], 'taska', '#6b6259'); hip(a + 1.2, b + 1.2, w - 2.4, d - 2.4, 13.55, 1.4, 2.5, 'a', { c: RED[v], t: 'taska', ov: 0.05 }); dormer(a + 1.8, b + d - 0.5, 1.6, 11.6, 1.3, 1.4, tr, { c: RED[v], r: 0.7 }); dormer(a + 6, b + d - 0.5, 1.6, 11.6, 1.3, 1.4, tr, { c: RED[v], r: 0.7 }); chimney(a + 4, b + 3, 13.6, 2.2, 0.8);
  } },
  { id: 'funkcobchod', type: 3, from: 1929, to: 1949, name: 'Funkcionalistický obchodní dům', text: 'funkcionalistický obchodní dům s pásovými okny', sh: [[0.8, 1.2, 10, 9.6, 11.4]], draw(v) {
    pave('#b3afa6'); const a = 0.8, b = 1.2, w = 10, d = 9.6, wall = ['#efece2', '#e6d9b8', '#d9dcd8'][v], fr = ['#3a4348', '#4d3a30', '#35505c'][v], sg = ['#a83a30', '#2f5f7a', '#2d6a4c'][v];
    box(a, b, w, d, 0, 11.6, wall, { t: 'omitka', top: '#7d7972' });
    both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 3.4, '#4b4f50'); R(0.2, 0.35, n - 0.4, 2.6, fr); const k = f ? 6 : 5; for (let i = 0; i < k; i++) { const s = (n - 0.6) / k, u = 0.3 + i * s; R(u + 0.05, 0.45, s - 0.1, 2.4, '#4d6675'); g.fillStyle = 'rgba(255,226,165,.32)'; g.fillRect(u + 0.05, 0.45, s - 0.1, 1); g.fillStyle = 'rgba(205,228,236,.32)'; Q2([[u + 0.05, 2.85], [u + s * 0.5, 2.85], [u + 0.2, 0.5], [u + 0.05, 0.5]]); }
      for (const z of [4.6, 7.2, 9.7]) { const h = z > 9 ? 1.2 : 1.5; win(0.35, z, n - 0.7, h, { fr, thin: 1, n: f ? 9 : 8, bare: 1 }); } });
    F(a, b + d, 0, () => { door(4.3, 1.5, 2.6, '#9fa8a8', { s: 0, glass: 1 }); R(0.2, 3.55, w - 0.4, 0.75, sg); for (let u = 1.4; u < w - 1.6; u += 0.62) R(u, 3.7, 0.36, 0.45, '#f6efdc'); }); E(a + w, b + d, 0, () => R(0.2, 3.55, d - 0.4, 0.75, sg));
    band(a, b, w, d, 3.25, 0.18, '#cfcbc0', 0.75); band(a, b, w, d, 11.5, 0.28, '#f4f1e8', 0.1, '#7d7972'); box(a + 1, b + 1, 3.2, 3, 11.8, 1.6, '#d9d5ca', { top: '#8d897f' }); ln([a + 7, b + 3, 11.8], [a + 7, b + 3, 15.6], '#555', 0.5);
    E(a + w, b + d, 5, () => { R(0.02, 0, 0.36, 6.2, sg); });
  } },
  { id: 'sorelaobchod', type: 3, from: 1950, to: 1961, name: 'Dům s obchodem ve stylu sorela', text: 'dům s obchodem v socialistickém realismu, tzv. sorela', sh: [[0.7, 1.2, 10.2, 9, 10.4]], draw(v) {
    pave('#b6ad9b'); const a = 0.7, b = 1.2, w = 10.2, d = 9, wall = ['#dcc596', '#cf9f7c', '#d8cfb0'][v], tr = '#f1e8d3';
    box(a, b, w, d, 0, 10.6, wall, { t: 'brizolit', top: false }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 3.8, '#bcae92'); rust(n, 3.8, 0.55); const k = f ? 5 : 4; for (let i = 0; i < k; i++) { const s = (n - 0.8) / k, u = 0.4 + i * s + s / 2 - 0.75; if (f && i === 2) { door(u + 0.05, 1.4, 2.7, '#5a3f28', { sc: tr, arch: 1 }); continue; } R(u - 0.15, 0, 1.8, 2.3, tr); O(u + 0.75, 2.3, 0.9, tr, 1, true); R(u, 0.4, 1.5, 1.9, f || !i ? '#4f6876' : GLASS); O(u + 0.75, 2.3, 0.75, '#4f6876', 0.95, true); R(u + 0.7, 0.4, 0.1, 2.6, '#6b4a30'); g.fillStyle = 'rgba(255,226,165,.28)'; g.fillRect(u, 0.4, 1.5, 0.9); }
      row(k, 0.4, n - 0.8, 4.8, 1.15, 1.6, { s: 0.14, sc: tr, tr: 1, hood: f ? 1 : 0 }); row(k, 0.4, n - 0.8, 7.9, 1.15, 1.5, { s: 0.14, sc: tr, tr: 1 }); for (const u of [0, n - 0.5]) { R(u, 4.1, 0.5, 6, tr, 0.97); }
      if (f) for (let i = 0; i < 4; i++) { const u = 0.4 + (i + 1) * (n - 0.8) / 5; R(u - 0.3, 6.8, 0.6, 0.7, '#9a5a42'); O(u, 7.15, 0.2, tr); } });
    band(a, b, w, d, 3.8, 0.3, tr, 0.16); band(a, b, w, d, 10.3, 0.5, tr, 0.4); balcony(true, a + 4.2, 1.8, 4.75, { at: b + d, d: 0.8 }); hip(a, b, w, d, 10.8, 3, 5, 'a', { c: RED[v], t: 'taska', ov: 0.4 }); dormer(a + 4.4, b + d - 1, 1.4, 11.2, 1.1, 1.6, tr, { c: RED[v], r: 0.7, n: 1 }); chimney(a + 2.4, b + 2.8, 12, 2.2, 0.8); chimney(a + 7.4, b + 2.8, 12, 2.2, 0.8);
  } },
  { id: 'prior', type: 3, from: 1962, to: 1991, name: 'Obchodní středisko', text: 'obchodní středisko z doby sídlišť, plášť z panelů a skla', sh: [[0.6, 1, 10.6, 9.6, 9]], draw(v) {
    pave('#a9a7a0'); const a = 0.6, b = 1, w = 10.6, d = 9.6, pan = ['#c9ccca', '#b99a72', '#8fa3a6'][v], ac = ['#b8402f', '#d9a441', '#3c6f8a'][v];
    box(a + 0.8, b + 0.6, w - 1.6, d - 1.6, 0, 3.4, '#5b6468', { top: false }); both(a + 0.8, b + 0.6, w - 1.6, d - 1.6, 0, (n, f) => { const k = f ? 6 : 5, s = n / k; for (let i = 0; i < k; i++) { R(i * s + 0.06, 0.25, s - 0.12, 2.9, '#4c6675'); g.fillStyle = 'rgba(255,230,170,.35)'; g.fillRect(i * s + 0.06, 0.25, s - 0.12, 1.2); g.fillStyle = 'rgba(210,230,238,.3)'; Q2([[i * s + 0.06, 3.1], [i * s + s * 0.55, 3.1], [i * s + 0.2, 0.3], [i * s + 0.06, 0.3]]); } D(0, 2.6, n, 0.8, 0.35); if (f) door(3.7, 1.7, 2.4, '#c9cdcb', { s: 0, glass: 1 }); });
    box(a, b, w, d, 3.4, 5.6, pan, { t: 'beton', top: '#77756f' });
    both(a, b, w, d, 3.4, (n, f) => { const k = f ? 12 : 11, s = n / k; for (let i = 0; i < k; i++) for (let j = 0; j < 4; j++) { const u = i * s, y = 0.5 + j * 1.2; R(u + 0.07, y, s - 0.14, 1.08, pan, (i + j) % 2 ? 1.08 : 0.9); D(u + s - 0.09, y, 0.09, 1.2, 0.28); } R(0, 0, n, 0.4, '#e4e2da'); R(0, 5.3, n, 0.3, '#e4e2da'); D(0, 0, n, 0.12, 0.4);
      if (f) { R(6.9, 3.5, 3, 1.1, ac); for (let i = 0; i < 5; i++) R(7.15 + i * 0.52, 3.75, 0.34, 0.6, '#fbf7ea'); } else { win(2.4, 1.8, 4.6, 1.2, { fr: '#e9e7df', thin: 1, n: 5, bare: 1 }); } });
    box(a + 3.6, b + d, 3.2, 1, 3.15, 0.25, ac); for (const x of [a + 3.8, a + 6.5]) ln([x, b + d + 0.9, 0], [x, b + d + 0.9, 3.2], '#8d9296', 0.5);
    box(a + 1.4, b + 1.2, 3, 2.6, 9, 1.5, '#b3b2aa', { top: '#8b8982' }); box(a + 6, b + 2.4, 2, 1.4, 9, 0.9, '#9ba0a0', { t: 'plech' }); for (const x of [2.2, 6, 9.6]) lathe(a + x, b + d + 1.35, 0, [[0.5, 0], [0.62, 0.55], [0.4, 0.56]], '#c4c0b4', 10);
  } },
  { id: 'postmoderna', type: 3, from: 1992, to: 2009, name: 'Městský dům z 90. let', text: 'městský dům s obchodem z devadesátých let (postmoderna)', sh: [[0.8, 1.2, 9.8, 9.2, 10.2]], draw(v) {
    pave('#b9a99a'); const a = 0.8, b = 1.2, w = 9.8, d = 9.2, wall = ['#f0c987', '#e7a893', '#bcd3c6'][v], c = ['#3f6f68', '#a8493a', '#44617e'][v], fr = ['#f8f6ee', '#f8f6ee', '#f8f6ee'][v], tr = '#fbf3e0';
    box(a, b, w, d, 0, 10, wall, { t: 'omitka', top: false }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 3.5, '#c9a68c'); rust(n, 3.5, 0.7); const k = 4; for (const z of [4.3, 7.3]) row(k, 0.2, n - 2.4, z, 1.2, 1.7, { fr, s: 0.12, sc: tr }); R(0, 3.5, n, 0.3, tr); R(0, 9.6, n, 0.4, tr); });
    F(a, b + d, 0, () => { shop(0.4, 4.6, 2.7, c, { n: 3 }); door(5.6, 1.3, 2.5, c, { s: 0.1, glass: 1 }); }); E(a + w, b + d, 0, () => { row(3, 2.4, d - 2.8, 0.5, 1.7, 2.3, { fr: c, n: 1, bare: 1 }); });
    gable(a, b, w, d, 10, 3.9, 'a', { c, t: c === '#a8493a' ? 'taska' : 'plech', wall, wt: 'omitka', ov: 0.4, og: 0.2, trim: tr, fn: n => { O(n / 2, 1.6, 0.75, tr); O(n / 2, 1.6, 0.58, GLASS); } });
    lathe(a + w - 0.5, b + d - 0.5, 0, [[1.5, 0], [1.5, 11.2], [1.75, 11.2], [1.75, 11.5], [0, 15.4]], wall, 14);   // nárožní věžička
    lathe(a + w - 0.5, b + d - 0.5, 11.5, [[1.8, 0], [1.1, 1.8], [0.05, 4.2]], c, 14); for (const z of [0.6, 4.4, 7.6]) { ringWin(a + w - 0.5, b + d - 0.5, z, 1.55, 2, 10); lathe(a + w - 0.5, b + d - 0.5, z + 2.5, [[1.62, 0], [1.62, 0.25]], tr, 14); }
    dormer(a + 1.2, b + d - 0.8, 1.8, 10.6, 1.4, 2, wall, { c, r: 0.9 }); dormer(a + 4.6, b + d - 0.8, 1.8, 10.6, 1.4, 2, wall, { c, r: 0.9 });
  } },
  { id: 'soucasny3', type: 3, from: 2008, to: 9999, name: 'Současný městský dům', text: 'současný městský dům s obchodem v přízemí', sh: [[0.8, 1.2, 10, 9.4, 9.6], [2, 1.2, 7.4, 7.4, 12.4]], draw(v) {
    pave('#bdbbb4'); const a = 0.8, b = 1.2, w = 10, d = 9.4, wall = ['#f1efe9', '#b5563f', '#d9d5cb'][v], t = v === 1 ? 'cihla' : 'omitka', fr = '#2f3336';
    box(a, b, w, d, 0, 9.8, wall, { t, top: '#8f8d87' }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 3.4, '#3a3e41'); const k = f ? 4 : 4, s = n / k; for (let i = 0; i < k; i++) { R(i * s + 0.12, 0.15, s - 0.24, 2.95, '#547080'); g.fillStyle = 'rgba(255,230,175,.34)'; g.fillRect(i * s + 0.12, 0.15, s - 0.24, 1.3); g.fillStyle = 'rgba(215,233,240,.32)'; Q2([[i * s + 0.12, 3.1], [i * s + s * 0.5, 3.1], [i * s + 0.3, 0.2], [i * s + 0.12, 0.2]]); }
      for (const z of [4, 7]) for (let i = 0; i < 5; i++) { const s2 = (n - 0.6) / 5, u = 0.3 + i * s2 + ((i + (z > 5 ? 1 : 0)) % 2 ? 0.55 : 0.2); win(u, z, 1.15, 2.2, { fr, thin: 1, n: 1, sill: false }); R(u + ((i % 2) ? -0.5 : 1.15), z, 0.5, 2.2, v === 1 ? '#8a3f2e' : '#a98a66'); } D(0, 3.36, n, 0.1, 0.4); D(0, 6.55, n, 0.05, 0.2); });
    balcony(true, a + 2.5, 2.2, 7, { at: b + d, d: 1, k: 'g', c: '#4a4e51' }); balcony(true, a + 6.4, 2.2, 4, { at: b + d, d: 1, k: 'g', c: '#4a4e51' });
    F(a, b + d, 9.8, () => { g.fillStyle = 'rgba(160,195,205,.5)'; g.fillRect(0, 0, w, 0.95); R(0, 0.92, w, 0.07, '#4a4e51'); }); box(a + 1.2, b, w - 2.6, d - 2, 9.8, 2.7, ['#8b8e8f', '#e9e6df', '#5b5f62'][v], { t: 'late', top: '#a19f98' }); F(a + 1.2, b + d - 2, 9.8, () => row(3, 0.3, w - 3.2, 0.1, 1.8, 2.2, { fr, thin: 1, n: 2, sill: false, bare: 1 })); E(a + w - 1.4, b + d - 2, 9.8, () => row(3, 0.3, d - 2.6, 0.7, 1.3, 1.5, { fr, thin: 1, n: 1, sill: false }));
  } },
  // ---- činžovní a bytové domy ----
  { id: 'neorenesance', type: 4, from: 1700, to: 1899, name: 'Novorenesanční činžovní dům', text: 'novorenesanční činžovní dům se zdobenou fasádou', sh: [[0.6, 0.7, 10.4, 10.4, 15.4]], draw(v) {
    pave(); const a = 0.6, b = 0.7, w = 10.4, d = 10.4, wall = ['#dfc48c', '#c79a7e', '#cfc5a8'][v], tr = '#f1e9d6';
    box(a, b, w, d, 0, 15.4, wall, { t: 'omitka', top: false }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 4.2, '#c5b698'); rust(n, 4.2, 0.5); R(0, 0, n, 0.7, '#9b9282'); const k = 5; row(k, 0.3, n - 0.6, 5.1, 1, 2, { s: 0.18, sc: tr, tr: 1, hood: 't' }); row(k, 0.3, n - 0.6, 8.8, 1, 1.9, { s: 0.17, sc: tr, tr: 1, hood: 'o' }); row(k, 0.3, n - 0.6, 12.3, 1, 1.6, { s: 0.15, sc: tr, tr: 1 });
      for (const u of [0, n - 0.55]) for (let y = 4.4; y < 14.4; y += 0.56) R(u, y, 0.55, 0.46, tr, 0.98); for (let u = 0.25; u < n; u += 0.7) R(u, 14.5, 0.3, 0.7, tr, 0.9); if (!f) row(4, 1.4, n - 2, 1.4, 1.1, 1.7, { s: 0.14, sc: tr, arch: 1 }); });
    F(a, b + d, 0, () => { door(4.4, 1.6, 2.7, '#5d3a20', { sc: tr, arch: 1 }); [0.7, 2.5, 6.6, 8.5].forEach(u => win(u, 1.4, 1.1, 1.6, { s: 0.14, sc: tr, arch: 1 })); });
    band(a, b, w, d, 4.2, 0.32, tr, 0.18); band(a, b, w, d, 7.9, 0.2, tr, 0.1); band(a, b, w, d, 11.5, 0.2, tr, 0.1); band(a, b, w, d, 15.2, 0.5, tr, 0.5); balcony(true, a + 4.2, 2, 5, { at: b + d, d: 0.9, slab: tr });
    hip(a, b, w, d, 15.7, 2.8, 4.6, 'a', { c: RED[v], t: 'taska', ov: 0.35 }); dormer(a + 1.6, b + d - 1, 1.2, 16.1, 1, 1.5, tr, { c: RED[v], n: 1 }); dormer(a + 7.4, b + d - 1, 1.2, 16.1, 1, 1.5, tr, { c: RED[v], n: 1 }); chimney(a + 2.4, b + 3, 16.8, 2.2, 0.9); chimney(a + 7.2, b + 3, 16.8, 2.2, 0.9); pipe(a + w + 0.05, b + d + 0.05, 15);
  } },
  { id: 'secese', type: 4, from: 1899, to: 1918, name: 'Secesní činžovní dům', text: 'secesní činžovní dům s arkýřem a štukovou výzdobou', sh: [[0.6, 0.7, 10.4, 10.2, 15.4], [9, 9, 2.6, 2.6, 18]], draw(v) {
    pave(); const a = 0.6, b = 0.7, w = 10.4, d = 10.2, wall = ['#e9e0c4', '#d5dcc0', '#ecd0b4'][v], tr = '#faf5e8', gr = ['#4f7d6a', '#7a5a3a', '#4a6a86'][v], au = '#c9a24a';
    box(a, b, w, d, 0, 15.2, wall, { t: 'omitka', top: false }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 3.9, '#c8b99c'); for (let v2 = 0.5; v2 < 3.9; v2 += 0.42) D(0, v2, n, 0.06, 0.2); R(0, 0, n, 0.6, '#8f8778'); for (const [z, h] of [[4.8, 1.9], [8.3, 1.9], [11.7, 1.8]]) { row(4, 0.3, n - 2.6, z, 1.1, h, { s: 0.13, sc: tr, tr: 1, fr: gr, sill: tr, arch: z > 11 }); for (let i = 0; i < 4; i++) { const u = 0.3 + (i + 0.5) * (n - 2.6) / 4; if (z < 11) { O(u, z + h + 0.42, 0.34, au, 1, true); R(u - 0.7, z + h + 0.34, 1.4, 0.1, tr); } R(u - 0.45, z - 0.75, 0.9, 0.42, gr, 1.12); O(u, z - 0.54, 0.15, au); } } g.strokeStyle = shade(tr, L); g.lineWidth = 0.16; for (let u = 0.6; u < n - 2; u += 1.5) { g.beginPath(); g.arc(u + 0.6, 14.5, 0.55, 0, Math.PI, true); g.stroke(); O(u + 0.6, 14.5, 0.13, au); } });
    F(a, b + d, 0, () => { shop(0.5, 3.4, 2.8, gr, { n: 2 }); door(4.6, 1.5, 2.6, '#5d3a20', { sc: tr, arch: 1 }); shop(6.5, 2, 2.8, gr, { n: 1 }); }); E(a + w, b + d, 0, () => row(4, 2.4, d - 2.7, 1.3, 1, 1.6, { s: 0.12, sc: tr, arch: 1, fr: gr }));
    band(a, b, w, d, 3.9, 0.28, tr, 0.16); balcony(true, a + 2.5, 1.9, 8.2, { at: b + d, c: gr, slab: tr }); balcony(true, a + 4.6, 1.9, 11.6, { at: b + d, c: gr, slab: tr }); band(a, b, w, d, 15, 0.42, tr, 0.5);
    taper(a - 0.1, b - 0.1, w + 0.2, d + 0.2, 15.42, 2, 1.1, ['#8c4a3a', '#5a5f63', '#96503c'][v], v === 1 ? 'eternit' : 'taska', '#6d655c'); gable(a + 2.6, b + d - 3, 3.4, 3.05, 15.4, 2, 'b', { c: '#8c4a3a', t: 'taska', wall, wt: 'omitka', ov: 0.1, og: 0.1, trim: tr, fn: n => { O(n / 2, 0.6, 0.45, tr, 1, true); O(n / 2, 0.6, 0.32, GLASS, 1, true); } });
    lathe(a + w - 0.7, b + d - 0.7, 3.9, [[0.5, 0], [1.6, 0.8], [1.6, 12.6], [1.85, 12.6], [1.85, 13], [1.5, 13.01]], wall, 12); for (const z of [5.4, 8.8, 12.2]) { ringWin(a + w - 0.7, b + d - 0.7, z, 1.64, 2, 9); lathe(a + w - 0.7, b + d - 0.7, z - 0.75, [[1.68, 0], [1.68, 0.3]], gr, 14); }   // nárožní arkýř s bání
    lathe(a + w - 0.7, b + d - 0.7, 16.9, [[1.75, 0], [1.85, 0.6], [1.5, 1.5], [0.7, 2.3], [0.35, 2.7], [0.42, 3.1], [0.05, 4.2]], '#5f9580', 12); chimney(a + 2, b + 2.6, 17, 1.9, 0.9); chimney(a + 6.2, b + 2.4, 17, 1.9, 0.9);
  } },
  { id: 'cihlovy', type: 4, from: 1919, to: 1932, name: 'Prvorepublikový činžovní dům', text: 'prvorepublikový činžovní dům s cihlovými pásy', sh: [[0.6, 0.8, 10.4, 10, 15]], draw(v) {
    pave(); const a = 0.6, b = 0.8, w = 10.4, d = 10, wall = ['#dccba4', '#cfb48e', '#d8d2bc'][v], br = ['#a9553e', '#9c4a36', '#b0603f'][v], tr = '#efe6d0';
    box(a, b, w, d, 0, 15, wall, { t: 'brizolit', top: false }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 3.6, br); X('cihla', 0, 0, n, 3.6); R(0, 0, n, 0.6, '#8f8778'); for (const z of [4.6, 7.9, 11.2]) { R(0.35, z - 0.1, n - 0.7, 1.75, br); X('cihla', 0.35, z - 0.1, n - 0.7, 1.75); row(5, 0.35, n - 0.7, z, 1.15, 1.55, { s: 0.1, sc: tr, tr: 1, n: 3 }); } R(0, 13.8, n, 0.25, tr); if (!f) row(4, 0.5, n - 1, 1.2, 1.1, 1.5, { s: 0.1, sc: tr }); });
    F(a, b + d, 0, () => { R(4.1, 0, 2.2, 3.4, tr); door(4.45, 1.5, 2.5, '#4a3526', { s: 0, glass: 1 }); Q([[4, 3.2], [6.4, 3.2], [5.2, 4.1]], tr, 1.06); [0.7, 2.4, 6.9, 8.6].forEach(u => win(u, 1.2, 1.1, 1.5, { s: 0.1, sc: tr })); });
    box(a + 3.9, b + d, 2.6, 0.7, 4.1, 9.6, wall, { t: 'brizolit', top: tr }); F(a + 3.9, b + d + 0.7, 4.1, () => { for (const z of [0.5, 3.8, 7.1]) { win(0.4, z, 1.8, 1.6, { s: 0.1, sc: tr, tr: 1, n: 3 }); R(0.3, z - 0.7, 2, 0.4, br); } }); E(a + 6.5, b + d + 0.7, 4.1, () => { for (const z of [0.5, 3.8, 7.1]) R(0.15, z, 0.4, 1.6, GLASS); });   // arkýř
    band(a, b, w, d, 3.6, 0.25, tr, 0.12); band(a, b, w, d, 14.8, 0.45, tr, 0.4); gable(a, b, w, d, 15.2, 3.6, 'a', { c: RED[v], t: 'taska', wall: br, wt: 'cihla', ov: 0.4, og: 0.1, trim: tr, fn: n => row(2, n / 2 - 2, 4, 0.5, 0.9, 1.2, { s: 0.08, sc: tr }) });
    dormer(a + 1.3, b + d - 1.2, 1.5, 16.1, 1.1, 1.8, tr, { c: RED[v], flat: 1 }); dormer(a + 7.4, b + d - 1.2, 1.5, 16.1, 1.1, 1.8, tr, { c: RED[v], flat: 1 }); chimney(a + 3, b + 3.2, 17.4, 2, 0.9); chimney(a + 7, b + 3.2, 17.4, 2, 0.9);
  } },
  { id: 'funkccinzak', type: 4, from: 1930, to: 1949, name: 'Funkcionalistický činžovní dům', text: 'funkcionalistický činžovní dům s hladkou fasádou a balkony', sh: [[0.6, 0.8, 10.4, 9.8, 15.4], [1.8, 0.8, 8, 7.6, 18]], draw(v) {
    pave('#b3b0a8'); const a = 0.6, b = 0.8, w = 10.4, d = 9.8, wall = ['#ece7d8', '#d8c9a4', '#cfd6d2'][v], fr = ['#4a5458', '#5a4334', '#3f5a68'][v];
    box(a, b, w, d, 0, 15.4, wall, { t: 'brizolit', top: '#8a867d' }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 3.2, ['#8b5a44', '#7d7a72', '#6d7a80'][v]); X('dlazba', 0, 0, n, 3.2); for (let i = 0; i < 4; i++) { const z = 4 + i * 2.95; if (f) { win(0.5, z, 2.6, 1.5, { fr, thin: 1, n: 4 }); win(7.3, z, 2.6, 1.5, { fr, thin: 1, n: 4 }); win(3.7, z - 0.75, 0.9, 2.25, { fr, thin: 1, n: 1, sill: false }); win(4.65, z, 1.9, 1.5, { fr, thin: 1, n: 3 }); } else { win(0.5, z, 3, 1.5, { fr, thin: 1, n: 4 }); win(5, z, 1.5, 1.5, { fr, thin: 1 }); win(7.6, z, 1.5, 1.5, { fr, thin: 1 }); } } });
    F(a, b + d, 0, () => { shop(0.4, 3.6, 2.5, fr, { n: 2 }); door(4.6, 1.3, 2.5, fr, { s: 0, glass: 1 }); shop(6.5, 3.4, 2.5, fr, { n: 2 }); }); E(a + w, b + d, 0, () => { win(0.6, 0.8, 2.6, 1.6, { fr, thin: 1, n: 3 }); win(5, 1, 3.6, 1.2, { fr, thin: 1, n: 5 }); });
    box(a + 4.2, b + d, 2.2, 1.1, 2.7, 0.18, '#d8d4c8'); for (let i = 0; i < 4; i++) balcony(true, a + 3.5, 3.3, 3.35 + i * 2.95, { at: b + d, d: 1, k: i % 2 ? 'm' : 'm', c: '#dde1e0', slab: '#d9d4c6' });
    band(a, b, w, d, 15.2, 0.3, '#f3efe2', 0.14, '#8a867d'); box(a + 1.2, b, w - 2.4, d - 2.2, 15.5, 2.6, wall, { t: 'brizolit', top: '#8a867d' }); F(a + 1.2, b + d - 2.2, 15.5, () => { row(4, 0.3, w - 3, 0.7, 1.5, 1.35, { fr, thin: 1, n: 3 }); }); E(a + w - 1.2, b + d - 2.2, 15.5, () => row(3, 0.3, d - 2.8, 0.7, 1.4, 1.35, { fr, thin: 1 }));
    F(a, b + d, 15.5, () => { for (const y of [0.4, 0.9]) R(0, y, w, 0.06, '#dde1e0'); for (let u = 0; u <= w; u += 1.3) R(u, 0, 0.07, 0.95, '#dde1e0'); }); chimney(a + 3, b + 2, 18.1, 1, 0.8, '#b9b3a4'); ln([a + 7, b + 3, 18.1], [a + 7, b + 3, 21.4], '#555', 0.45);
  } },
  { id: 'dvouletka', type: 4, from: 1947, to: 1955, name: 'Dvouletkový dům', text: 'cihlový dvouletkový bytový dům se sedlovou střechou', sh: [[0.5, 1.8, 11, 7.8, 13]], bush: [[1, 11, 1.8], [3, 11.1, 2], [9.6, 11, 2]], draw(v) {
    lawn(); path(5.2, 9.6, 1.5, 2.2); const a = 0.5, b = 1.8, w = 11, d = 7.8, wall = ['#d9b77a', '#cfa86c', '#d6c79c'][v], fr = '#f3efe3';
    box(a, b, w, d, 0, 12.6, wall, { t: 'brizolit', top: false }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 1.1, '#9a9284'); X('beton', 0, 0, n, 1.1); for (let i = 0; i < 4; i++) { const z = 2.1 + i * 2.75; if (f) { [0.7, 2.7, 6.9, 8.9].forEach((u, j) => win(u, z, 1.4, 1.45, { fr, s: 0.09, sc: '#e9dfc6' })); } else { win(1.2, z, 0.9, 1.4, { fr, s: 0.09, sc: '#e9dfc6' }); win(5.4, z, 0.9, 1.4, { fr, s: 0.09, sc: '#e9dfc6' }); } } });
    F(a, b + d, 0, () => { R(4.65, 0, 1.7, 12.2, '#e6d9b8', 0.98); door(4.85, 1.3, 2.3, '#5b4a34', { s: 0, glass: 1 }); for (const z of [3.6, 6.3, 9.1]) win(5, z, 1, 1.5, { fr, tr: 1 }); }); E(a + w, b + d, 0, () => { win(1.2, 0.3, 0.9, 0.5, { n: 1, sill: false }); win(5.4, 0.3, 0.9, 0.5, { n: 1, sill: false }); });
    box(a + 4.5, b + d, 2, 1.1, 2.6, 0.18, '#cfc8b6'); for (let i = 1; i < 4; i++) { balcony(true, a + 2.4, 2, 1.35 + i * 2.75, { at: b + d, d: 0.9, k: i % 2 ? 'm' : 'm', c: '#6f7f78' }); balcony(true, a + 6.6, 2, 1.35 + i * 2.75, { at: b + d, d: 0.9, c: '#6f7f78' }); }
    gable(a, b, w, d, 12.6, 3.6, 'a', { c: ['#a3553c', '#96503c', '#b0623f'][v], t: 'taska', wall, wt: 'brizolit', ov: 0.5, og: 0.2, trim: '#a59c8a', fn: n => row(2, n / 2 - 1.6, 3.2, 0.7, 0.7, 0.8, { fr }) }); chimney(a + 2.6, b + 3.2, 14.6, 2.2, 0.9); chimney(a + 7.6, b + 3.2, 14.6, 2.2, 0.9);
  } },
  { id: 'sorela', type: 4, from: 1951, to: 1961, name: 'Bytový dům ve stylu sorela', text: 'bytový dům v socialistickém realismu, tzv. sorela', sh: [[0.5, 0.9, 11, 9.6, 16]], draw(v) {
    pave('#b6ad9b'); const a = 0.5, b = 0.9, w = 11, d = 9.6, wall = ['#d9b98a', '#c98f70', '#b9a283'][v], tr = '#f1e7d0', st = '#b9a98a';
    box(a, b, w, d, 0, 15.8, wall, { t: 'brizolit', top: false }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 4, st); rust(n, 4, 0.57); R(0, 0, n, 0.8, '#8f8674'); for (let i = 0; i < 4; i++) row(5, 0.5, n - 1, 4.9 + i * 2.75, 1.1, 1.5, { s: 0.12, sc: tr, tr: 1, hood: i === 0 ? 't' : 0 }); for (const u of [0, n - 0.5]) for (let y = 4.3; y < 14.8; y += 0.57) R(u, y, 0.5, 0.46, tr, 0.97); if (!f) row(4, 0.7, n - 1.4, 1.5, 1.1, 1.5, { s: 0.12, sc: tr }); });
    F(a, b + d, 0, () => { R(4.1, 0, 2.8, 3.9, tr); door(4.7, 1.6, 2.6, '#5a3f28', { sc: st, arch: 1 }); [0.8, 2.6, 7.4, 9.2].forEach(u => win(u, 1.5, 1.1, 1.5, { s: 0.12, sc: tr })); R(4.2, 6.7, 2.6, 0.75, '#9a5a42'); for (let i = 0; i < 4; i++) O(4.55 + i * 0.65, 7.08, 0.24, tr); for (const u of [3.9, 6.8]) { R(u, 4.2, 0.35, 10.6, tr, 0.96); } });
    band(a, b, w, d, 4, 0.3, tr, 0.16); balcony(true, a + 4.5, 2, 4.75, { at: b + d, d: 0.9, slab: tr }); for (const x of [0.6, 8.6]) for (const z of [7.5, 13]) balcony(true, a + x, 1.8, z, { at: b + d, d: 0.8, slab: tr });
    both(a, b, w, d, 15, n => { for (let u = 0.2; u < n; u += 0.75) R(u, 0, 0.32, 0.6, tr, 0.9); }); band(a, b, w, d, 15.5, 0.5, tr, 0.5); hip(a, b, w, d, 16, 3, 5.4, 'a', { c: RED[v], t: 'taska', ov: 0.4 });
    F(a + 3, b + d + 0.05, 16, () => { Q([[0, 0], [5, 0], [5, 0.9], [4.2, 1], [4.2, 1.9], [3.2, 2.1], [2.5, 3.1], [1.8, 2.1], [0.8, 1.9], [0.8, 1], [0, 0.9]], wall); g.strokeStyle = shade(tr, L); g.lineWidth = 0.2; g.stroke(); R(0.35, 0.15, 4.3, 0.62, '#6f655a'); for (let u = 0.6; u < 4.5; u += 0.5) O(u, 0.46, 0.16, tr); O(2.5, 2.3, 0.28, '#6f655a'); row(2, 1.2, 2.6, 0.5, 0.7, 1, { s: 0.08, sc: tr }); for (const u of [0.1, 0.9, 4.1, 4.9]) R(u - 0.12, u > 0.5 && u < 4.5 ? 1.9 : 0.9, 0.24, 0.7, tr); });   // atikový štít jako na porubských „Věžičkách“
    chimney(a + 1.8, b + 3, 17.4, 2, 0.9); chimney(a + 8, b + 3, 17.4, 2, 0.9);
  } },
  { id: 'panelak', type: 4, from: 1957, to: 1974, name: 'Panelový dům (T06B)', text: 'panelový dům, starší řadová soustava (G57, T06B)', sh: [[0.3, 2, 11.4, 7.6, 14.6]], bush: [[1.4, 11, 2], [3.4, 11.1, 1.7], [9.4, 11, 2.2]], draw(v) {
    lawn(); path(4.9, 9.6, 1.8, 2.2, '#a9a7a0'); const a = 0.3, b = 2, w = 11.4, d = 7.6, wall = ['#c9c7bf', '#c4bfae', '#bfc4c4'][v], pa = ['#b8a27e', '#8fa9a4', '#b98f78'][v], fl = 5, z0 = 0.9, fh = 2.8;
    box(a, b, w, d, 0, z0 + fl * fh, wall, { t: 'beton', top: '#6f6c66' }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, z0, '#8d8a82');
      for (let i = 0; i < fl; i++) { const z = z0 + i * fh; D(0, z, n, 0.09, 0.32); if (f) { for (let j = 0; j < 3; j++) { const u = 0.15 + j * 3.75; R(u, z + 0.75, 3.45, 1.55, pa, 1.02); if (j === 1) { win(u + 1, z + 0.8, 1.4, 1.4, { thin: 1 }); } else { win(u + 0.2, z + 0.85, 1.35, 1.4, { thin: 1, sill: false }); win(u + 1.9, z + 0.85, 1.35, 1.4, { thin: 1, sill: false }); } D(u + 3.52, z, 0.08, fh, 0.3); } } else { D(3.75, z, 0.08, fh, 0.26); if (n) win(5, z + 0.95, 0.8, 1.2, { thin: 1, n: 1, sill: false }); } } });
    F(a, b + d, 0, () => { door(4.9, 1.6, 2.4, '#7f8a8c', { s: 0, glass: 1 }); [1, 2.8, 8.4, 10].forEach(u => win(u, 0.25, 0.8, 0.45, { n: 1, sill: false })); }); box(a + 4.5, b + d, 2.4, 1.3, 2.7, 0.2, '#b4b1a8');
    for (let i = 1; i < fl; i++) for (const x of [2, 9.2]) balcony(true, a + x - 0.15, 1.75, z0 + i * fh + 0.05, { at: b + d, d: 0.9, k: 'p', c: ['#d8d2bf', '#a8c0bd', '#d0a68e'][v] });
    band(a, b, w, d, z0 + fl * fh, 0.35, '#a8a59c', 0.05, '#6f6c66'); box(a + 4.4, b + 1.6, 2.8, 2.6, z0 + fl * fh + 0.35, 1.9, '#b9b6ad', { t: 'beton', top: '#8a8780' }); for (const x of [1.6, 9.4]) lathe(a + x, b + 3.4, z0 + fl * fh + 0.3, [[0.25, 0], [0.25, 0.9], [0.4, 0.95], [0.1, 1.2]], '#8f9396', 8); ln([a + 6, b + 3, 17], [a + 6, b + 3, 20], '#4a4a48', 0.45); ln([a + 5.4, b + 3, 19], [a + 6.6, b + 3, 19], '#4a4a48', 0.4);
  } },
  { id: 'vezak', type: 4, from: 1972, to: 1994, name: 'Panelový věžový dům', text: 'sídlištní panelový dům s lodžiemi ze 70. a 80. let', sh: [[1, 1, 9.8, 9.4, 20.6]], bush: [[1.2, 11, 2], [10.9, 11, 2.2]], draw(v) {
    lawn(); path(4.6, 10.4, 2.6, 1.4, '#a9a7a0'); const a = 1, b = 1, w = 9.8, d = 9.4, wall = ['#d0cdc4', '#c9c2b0', '#c6cbcc'][v], ac = ['#c07a4a', '#6d8f9c', '#a8a05a'][v], fl = 7, z0 = 0.5, fh = 2.8, H = z0 + fl * fh;
    box(a, b, w, d, 0, H, wall, { t: 'beton', top: '#6f6c66' });
    both(a, b, w, d, 0, (n, f) => { R(0, 0, n, z0 + fh, '#9f9c94'); X('beton', 0, 0, n, z0 + fh); const s = n / 3; for (let i = 0; i < fl; i++) { const z = z0 + i * fh; D(0, z, n, 0.09, 0.34); for (let j = 1; j < 3; j++) D(j * s - 0.04, z, 0.08, fh, 0.3);
      if (!i) { if (!f) for (let j = 0; j < 3; j++) win(j * s + s / 2 - 0.6, z + 1.2, 1.2, 0.7, { thin: 1, sill: false }); continue; }
      for (let j = 0; j < 3; j++) { if (f ? j === 1 : j !== 1) { R(j * s + 0.12, z + 0.12, s - 0.24, fh - 0.3, '#6e6b66', 0.72); R(j * s + 0.35, z + 0.2, 0.85, 2.05, '#eceadf', 0.9); R(j * s + 0.43, z + 0.28, 0.69, 1.9, GLASS, 0.85); R(j * s + 1.3, z + 0.9, s - 1.7, 1.35, '#eceadf', 0.9); R(j * s + 1.38, z + 0.98, s - 1.86, 1.2, GLASS, 0.85); D(j * s + 0.12, z + 1.9, s - 0.24, 0.6, 0.35); R(j * s + 0.12, z + 0.1, s - 0.24, 1.05, i % 2 ? ac : '#e2dfd5'); X('beton', j * s + 0.12, z + 0.1, s - 0.24, 1.05); D(j * s + 0.12, z + 1.07, s - 0.24, 0.08, 0.25); }
        else win(j * s + s / 2 - 0.95, z + 0.95, 1.9, 1.35, { thin: 1, n: 3, sill: '#e8e6de' }); } } });
    F(a, b + d, 0, () => { R(3.4, 0, 3, 2.7, '#5f7580'); door(4.1, 1.6, 2.4, '#c9cdcb', { s: 0, glass: 1 }); }); box(a + 3.1, b + d, 3.6, 1.3, 2.7, 0.22, '#b4b1a8'); band(a, b, w, d, H, 0.4, ac, 0.03, '#6f6c66');
    box(a + 3.4, b + 2, 3.2, 3.4, H + 0.4, 2.3, '#c4c1b8', { t: 'beton', top: '#8a8780' }); F(a + 3.4, b + 5.4, H + 0.4, () => R(1.1, 0.1, 0.9, 1.7, '#5a5f60')); for (const [x, y] of [[1.4, 2.4], [8.2, 2.4]]) lathe(a + x, b + y, H + 0.4, [[0.28, 0], [0.28, 0.9], [0.45, 0.95], [0.1, 1.2]], '#8f9396', 8); ln([a + 4.4, b + 3, H + 2.6], [a + 4.4, b + 3, H + 5.2], '#4a4a48', 0.45);
  } },
  { id: 'bytovy90', type: 4, from: 1993, to: 2009, name: 'Bytový dům z přelomu tisíciletí', text: 'bytový dům z přelomu tisíciletí s mansardou a balkony', sh: [[0.7, 1.4, 10.4, 8.8, 14]], bush: [[1.2, 11.1, 1.6], [2.6, 11.2, 1.6], [9.4, 11.1, 1.8]], draw(v) {
    lawn(); path(4.6, 10, 2, 1.8, '#c0a898'); const a = 0.7, b = 1.4, w = 10.4, d = 8.8, wall = ['#f2d79c', '#efb69a', '#d5e0c0'][v], w2 = ['#e09a5e', '#d9d2c4', '#f0ead8'][v], c = ['#a8493a', '#5a5f63', '#8f4335'][v], fr = '#fbfaf5';
    box(a, b, w, d, 0, 12, wall, { t: 'omitka', top: false }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, 3, w2); X('omitka', 0, 0, n, 3); R(0, 2.9, n, 0.16, '#fbf6ea'); if (f) R(3.7, 0, 2.6, 12, w2); for (let i = 1; i < 4; i++) { const z = 0.95 + i * 2.95; if (f) { win(0.6, z - 0.75, 1.9, 2.2, { fr, n: 3, sill: false }); win(7.9, z - 0.75, 1.9, 2.2, { fr, n: 3, sill: false }); win(4.3, z - 1.2, 1.4, 1.4, { fr, s: 0.08, sc: fr }); } else row(3, 0.4, n - 0.8, z, 1.4, 1.4, { fr, s: 0.08, sc: '#fbf6ea' }); } });
    F(a, b + d, 0, () => { for (const u of [0.5, 7.5]) { R(u, 0, 2.5, 2.2, '#d9d6cc'); for (let y = 0.3; y < 2.1; y += 0.4) D(u, y, 2.5, 0.05, 0.2); } door(4.4, 1.3, 2.2, '#8a5a34', { s: 0.1, glass: 1 }); }); E(a + w, b + d, 0, () => row(3, 0.4, d - 0.8, 1.1, 1.2, 1.1, { fr }));
    for (let i = 1; i < 4; i++) for (const x of [0.4, 7.6]) balcony(true, a + x, 2.5, 0.1 + i * 2.95, { at: b + d, d: 1.1, c: ['#7a4a2c', '#4d5a60', '#5a7a5c'][v], slab: '#e9e2d2' }); balcony(false, b + 3, 3, 6, { at: a + w, d: 1.1, c: '#7a4a2c', slab: '#e9e2d2' });
    band(a, b, w, d, 11.8, 0.3, '#fbf6ea', 0.2); taper(a - 0.15, b - 0.15, w + 0.3, d + 0.3, 12.1, 2.6, 1, c, v === 1 ? 'eternit' : 'taska', '#77706a'); for (const x of [1.2, 4.3, 7.4]) dormer(a + x, b + d - 0.35, 1.9, 12.3, 1.5, 1.3, wall, { c, t: 'plech', r: 0.7 }); hip(a + 0.9, b + 0.9, w - 1.8, d - 1.8, 14.7, 1.1, 3, 'a', { c, t: 'taska', ov: 0.02 }); lathe(a + 4, b + 3.4, 15, [[0.22, 0], [0.22, 1.6]], '#a7abad', 8);
  } },
  { id: 'soucasny', type: 4, from: 2006, to: 9999, name: 'Současný bytový dům', text: 'současný bytový dům s velkými okny a lodžiemi', sh: [[0.6, 0.9, 10.6, 9.6, 17], [2, 0.9, 7.6, 7.4, 20]], bush: [[1.3, 11.2, 1.4], [2.5, 11.2, 1.4], [3.7, 11.2, 1.4]], draw(v) {
    pave('#c2c0b9'); T(0.4, 10.6, 0, () => { R(0, 0, 4, 1.1, '#7fb05c'); X('trava', 0, 0, 4, 1.1); }); const a = 0.6, b = 0.9, w = 10.6, d = 9.6, wall = ['#f2f1ed', '#dcd8cf', '#f0efe9'][v], ac = ['#a77b52', '#a94f3a', '#565b5f'][v], at = ['late', 'cihla', 'omitka'][v], fr = '#33373a', fl = 5, fh = 3, z0 = 2.2 + 0.1;
    box(a, b, w, d, 0, z0 + fl * fh, wall, { t: 'omitka', top: '#97958f' }); both(a, b, w, d, 0, (n, f) => { R(0, 0, n, z0 + 0.4, '#4a4e51'); for (let i = 0; i < fl; i++) { const z = z0 + i * fh, o = i % 2; if (i) D(0, z, n, 0.05, 0.14);
      const lod = u => { R(u, z + 0.1, 3, 2.6, ac); X(at, u, z + 0.1, 3, 2.6); R(u + 0.3, z + 0.12, 2.4, 2.3, fr); R(u + 0.38, z + 0.2, 1.1, 2.15, '#54707f'); R(u + 1.54, z + 0.2, 1.1, 2.15, '#54707f', 0.92); D(u, z + 2.2, 3, 0.5, 0.35); g.fillStyle = 'rgba(165,200,210,.5)'; g.fillRect(u, z + 0.1, 3, 0.95); R(u, z + 1, 3, 0.07, '#5a5f62'); };
      if (f) { lod(o ? 0.5 : 6.9); win(o ? 4.4 : 0.8, z + 0.2, 1.3, 2.2, { fr, thin: 1, n: 1, sill: false }); win(o ? 6.6 : 2.9, z + 0.2, 1.3, 2.2, { fr, thin: 1, n: 1, sill: false }); win(o ? 8.8 : 5, z + 0.2, 0.9, 2.2, { fr, thin: 1, n: 1, sill: false }); } else { lod(o ? 0.3 : 5.9); win(o ? 4.4 : 0.8, z + 0.2, 1.2, 2.2, { fr, thin: 1, n: 1, sill: false }); win(o ? 7 : 3.4, z + 0.2, 1.2, 2.2, { fr, thin: 1, n: 1, sill: false }); } } });
    F(a, b + d, 0, () => { R(0.5, 0, 3.2, 2.2, '#b9bcbc'); for (let y = 0.25; y < 2.1; y += 0.22) D(0.5, y, 3.2, 0.05, 0.22); door(4.6, 1.7, 2.3, fr, { s: 0, glass: 1 }); win(7, 0.3, 3, 1.9, { fr, thin: 1, n: 3, sill: false, bare: 1 }); }); E(a + w, b + d, 0, () => row(4, 0.4, d - 0.8, 0.7, 1.6, 1.2, { fr, thin: 1, sill: false }));
    const H = z0 + fl * fh; band(a, b, w, d, H - 0.15, 0.3, wall, 0.02, '#97958f'); F(a, b + d, H + 0.15, () => { g.fillStyle = 'rgba(165,200,210,.5)'; g.fillRect(0, 0, w, 0.95); R(0, 0.92, w, 0.07, '#5a5f62'); });
    box(a + 1.4, b, w - 3, d - 2.2, H + 0.15, 2.8, ac, { t: at, top: '#a3a19b' }); F(a + 1.4, b + d - 2.2, H + 0.15, () => row(3, 0.3, w - 3.6, 0.1, 1.9, 2.3, { fr, thin: 1, n: 2, sill: false, bare: 1 })); E(a + w - 1.6, b + d - 2.2, H + 0.15, () => row(3, 0.3, d - 2.8, 0.2, 1.3, 2.1, { fr, thin: 1, n: 1, sill: false }));
  } },
  // ---- kostely a veřejné stavby ----
  { id: 'kostelbaroko', type: 5, from: 1600, to: 1849, name: 'Barokní kostel', text: 'barokní kostel s cibulovou bání', sh: [[2.4, 1, 5.8, 9, 8.6], [3.4, 7.6, 3.8, 3.8, 18]], bush: [[1.2, 10.8, 2.6], [10.6, 10.4, 2.8], [10.8, 3, 2.6]], draw(v) {
    lawn(); path(4.4, 11, 1.9, 0.8); path(7.4, 4, 4, 1.2, '#cdbf9f'); const wall = ['#f0dca4', '#f2e9d4', '#ecc8a0'][v], tr = '#fbf7ec', cu = '#5c9480';
    lathe(5.3, 2.4, 0, [[2.3, 0], [2.3, 6]], wall, 10); lathe(5.3, 2.4, 6, [[2.6, 0], [0.1, 3]], OLD[v], 10);   // závěr kněžiště
    const a = 2.4, b = 2.6, w = 5.8, d = 5.6; box(a, b, w, d, 0, 7.2, wall, { t: 'omitka', top: false }); E(a + w, b + d, 0, () => { R(0, 0, d, 0.7, '#b9ae98'); R(0, 6.8, d, 0.35, tr); for (const u of [0, 2.7, d - 0.4]) R(u, 0.7, 0.4, 6.1, tr); for (const u of [1.05, 3.6]) win(u, 2.6, 0.95, 2.4, { arch: 1, s: 0.16, sc: tr, n: 2 }); });
    F(a, b + d, 0, () => { R(0, 6.8, w, 0.35, tr); }); gable(a, b, w, d, 7.2, 4, 'b', { c: OLD[v], t: 'taska', wall, wt: 'omitka', ov: 0.35, og: 0.1 }); lathe(5.3, 4.4, 11, [[0.45, 0], [0.45, 0.9], [0.65, 0.95], [0.5, 1.4], [0.1, 1.9], [0.05, 2.6]], cu, 8);
    const ta = 3.4, tb = 7.6, tw = 3.8, H = 15; box(ta, tb, tw, tw, 0, H, wall, { t: 'omitka' }); both(ta, tb, tw, tw, 0, (n, f) => { R(0, 0, n, 0.8, '#b9ae98'); for (const u of [0, n - 0.45]) R(u, 0.8, 0.45, H - 0.8, tr); for (const z of [6.2, 10.4, H - 0.4]) { R(-0.1, z, n + 0.2, 0.36, tr); D(0, z - 0.14, n, 0.14, 0.22); } win(n / 2 - 0.5, 11.2, 1, 1.9, { arch: 1, s: 0.14, sc: tr, gl: '#2b2724', n: 2, bare: 1 }); O(n / 2, 9.3, 0.75, tr); O(n / 2, 9.3, 0.6, '#2f3b46'); R(n / 2 - 0.04, 9.3, 0.08, 0.48, '#e2c878'); R(n / 2, 9.26, 0.34, 0.08, '#e2c878');
      if (f) { door(n / 2 - 0.65, 1.3, 2.5, '#5d3a20', { sc: tr, arch: 1 }); Q([[n / 2 - 1.1, 3.6], [n / 2 + 1.1, 3.6], [n / 2, 4.3]], tr); win(n / 2 - 0.4, 4.7, 0.8, 0.9, { s: 0.12, sc: tr }); } else win(n / 2 - 0.4, 3.4, 0.8, 1.6, { arch: 1, s: 0.12, sc: tr }); });
    lathe(ta + tw / 2, tb + tw / 2, H, [[2.5, 0], [2.3, 0.7], [1.5, 1.5], [1.35, 2], [1.75, 2.7], [1.8, 3.3], [1.4, 4.1], [0.7, 4.8], [0.5, 5.2], [0.55, 6.1, '#e8dcc0'], [0.75, 6.2], [0.7, 6.7], [0.25, 7.3], [0.06, 8.2]], cu, 12); cross(ta + tw / 2, tb + tw / 2, H + 8, 1.7);
    fence('zed', [4, 6.8], '#4a4f4a');
  } },
  { id: 'novogotika', type: 5, from: 1850, to: 1919, name: 'Novogotický kostel', text: 'novogotický kostel z režných cihel se štíhlou věží', sh: [[2.2, 1, 6.2, 8.4, 9], [3.3, 7.4, 4, 4, 20]], bush: [[1.2, 10.8, 2.4], [10.7, 10.6, 2.6]], draw(v) {
    lawn(); path(4.4, 11.2, 1.9, 0.6); const br = ['#b5654a', '#c9b48c', '#a8583f'][v], t = v === 1 ? 'kamen' : 'cihla', tr = '#e9dcc0', sl = '#545c62';
    lathe(5.3, 2.2, 0, [[2.2, 0], [2.2, 6.4]], br, 8); lathe(5.3, 2.2, 6.4, [[2.4, 0], [0.1, 4]], sl, 8); const a = 2.2, b = 2.4, w = 6.2, d = 5.6;
    const got = (u, v2, w2, h, o = {}) => { Q([[u - 0.12, v2 - 0.1], [u + w2 + 0.12, v2 - 0.1], [u + w2 + 0.12, v2 + h], [u + w2 / 2, v2 + h + w2 * 1.05], [u - 0.12, v2 + h]], tr); Q([[u, v2], [u + w2, v2], [u + w2, v2 + h], [u + w2 / 2, v2 + h + w2 * 0.86], [u, v2 + h]], o.gl || '#3d4f63'); if (!o.p) { R(u + w2 / 2 - 0.05, v2, 0.1, h + 0.4, tr); R(u, v2 + h * 0.5, w2, 0.07, tr); } };   // lomené okno
    box(a, b, w, d, 0, 7.2, br, { t, top: false }); E(a + w, b + d, 0, () => { R(0, 0, d, 0.8, '#a59c8a'); got(1, 2.2, 0.95, 3); got(3.6, 2.2, 0.95, 3); R(0, 6.9, d, 0.3, tr); }); for (const y of [0.1, 2.6, 5]) { box(a + w, b + d - y - 0.55, 0.7, 0.55, 0, 4.4, br, { t }); slope([[a + w + 0.75, b + d - y - 0.6, 4.4], [a + w + 0.75, b + d - y, 4.4], [a + w, b + d - y, 5.6], [a + w, b + d - y - 0.6, 5.6]], tr); }
    F(a, b + d, 0, () => {}); gable(a, b, w, d, 7.2, 5.6, 'b', { c: sl, t: 'eternit', wall: br, wt: t, ov: 0.3, og: 0.1, trim: tr });
    const ta = 3.3, tb = 7.4, tw = 4, H = 16; box(ta, tb, tw, tw, 0, H, br, { t }); both(ta, tb, tw, tw, 0, (n, f) => { R(0, 0, n, 0.8, '#a59c8a'); for (const z of [5.6, 10.6, H - 0.35]) R(-0.08, z, n + 0.16, 0.32, tr); for (const u of [0, n - 0.5]) { R(u, 0.8, 0.5, 11.5, br, 1.1); X(t, u, 0.8, 0.5, 11.5); } got(n / 2 - 1.05, 11.4, 0.8, 2.6, { gl: '#26211f', p: 1 }); got(n / 2 + 0.25, 11.4, 0.8, 2.6, { gl: '#26211f', p: 1 }); O(n / 2, 9.4, 0.7, tr); O(n / 2, 9.4, 0.56, '#f7f2e4'); R(n / 2 - 0.04, 9.4, 0.08, 0.45, '#2a2a2a'); R(n / 2, 9.36, 0.32, 0.08, '#2a2a2a');
      if (f) { got(n / 2 - 0.75, 0.1, 1.5, 2.4, { gl: '#4f3220', p: 1 }); O(n / 2, 6.9, 0.85, tr); O(n / 2, 6.9, 0.68, '#3d4f63'); for (let i = 0; i < 3; i++) { g.save(); g.translate(n / 2, 6.9); g.rotate(i * Math.PI / 3); R(-0.68, -0.05, 1.36, 0.1, tr); g.restore(); } } else got(n / 2 - 0.45, 6.4, 0.9, 1.8); });
    both(ta, tb, tw, tw, H, n => Q([[n / 2 - 1.2, 0], [n / 2 + 1.2, 0], [n / 2, 2]], br)); lathe(ta + tw / 2, tb + tw / 2, H, [[2.3, 0], [0.08, 9.4]], sl, 8); for (const [x, y] of [[0.2, tw - 0.2], [tw - 0.2, tw - 0.2], [tw - 0.2, 0.2]]) lathe(ta + x, tb + y, H, [[0.34, 0], [0.34, 0.9], [0.02, 2.6]], tr, 6); cross(ta + tw / 2, tb + tw / 2, H + 9.2, 1.6);
  } },
  { id: 'husuvsbor', type: 5, from: 1920, to: 1949, name: 'Funkcionalistický kostel', text: 'funkcionalistický kostel s hranolovou věží', sh: [[2.2, 1, 6.6, 7.6, 9], [3.9, 8.4, 3.2, 2.6, 19]], bush: [[1.3, 10.4, 2.2], [10.4, 10.4, 2.4]], draw(v) {
    pave('#bab4a6'); const wall = ['#efeadc', '#f3f1ea', '#e2d6b8'][v], fr = '#6f7d80';
    for (let i = 3; i >= 0; i--) { const h = 7 + i * 1.3, b = 6.7 - i * 1.9; box(2.2, b, 6.6, 1.9, 0, h, wall, { t: 'omitka', top: '#96938b' }); F(2.2, b + 1.9, h - 1.3, () => { if (i) win(0.4, 0.12, 5.8, 0.95, { fr, thin: 1, n: 7, sill: false, bare: 1 }); }); E(8.8, b + 1.9, 0, () => { win(0.4, 1.2, 1.1, h - 2.4, { fr, thin: 1, n: 2, sill: false }); for (let y = 1.9; y < h - 1.4; y += 0.8) R(0.4, y, 1.1, 0.07, fr); R(0, h - 0.25, 1.9, 0.25, '#d9d3c2'); R(0, 0, 1.9, 0.4, '#a8a294'); }); }   // loď po stupních stoupá od věže dozadu (podle kostela ve Vršovicích)
    F(2.2, 8.6, 0, () => { win(0.45, 3.4, 0.8, 3, { fr, thin: 1, n: 1, sill: false }); win(5.35, 3.4, 0.8, 3, { fr, thin: 1, n: 1, sill: false }); R(0, 0, 6.6, 0.4, '#a8a294'); });
    const ta = 3.9, tb = 8.4, tw = 3.2, td = 2.4, H = 17.4, T2 = 3.4; box(ta, tb, tw, td, 0, H, wall, { t: 'omitka', top: '#a9a69c' });
    F(ta, tb + td, 0, () => { R(1.2, 3.8, 0.8, 9.6, '#93a3a6'); for (let y = 4.4; y < 13.4; y += 0.7) R(1.2, y, 0.8, 0.08, wall); R(1.05, 13.8, 1.1, 3.1, '#4a4a48'); for (let y = 14; y < 16.9; y += 0.42) R(1.05, y, 1.1, 0.14, '#c9c5b8'); });
    E(ta + tw, tb + td, 0, () => { for (const u of [0.3, 1.3]) for (let i = 0; i < 6; i++) R(u, 13.9 + i * 0.52, 0.8, 0.34, '#38342f'); });
    box(ta + 0.35, tb + 0.3, tw - 0.7, td - 0.6, H, T2, wall, { t: 'omitka', top: '#a9a69c' });   // horní díl věže ustupuje, na něm hodiny
    F(ta + 0.35, tb + td - 0.3, H, () => { O(1.25, 1.7, 0.86, '#4a4a48'); O(1.25, 1.7, 0.74, '#f7f5ee'); R(1.21, 1.7, 0.08, 0.5, '#2a2a2a'); R(1.25, 1.66, 0.4, 0.08, '#2a2a2a'); }); E(ta + tw - 0.35, tb + td - 0.3, H, () => { O(0.9, 1.7, 0.7, '#5b6468'); O(0.9, 1.7, 0.58, '#eceae2'); R(0.86, 1.7, 0.08, 0.4, '#2a2a2a'); });
    ln([ta + tw / 2, tb + 1.2, H + T2], [ta + tw / 2, tb + 1.2, H + T2 + 3.4], '#c9a83a', 0.8); { const p = pt(ta + tw / 2, tb + 1.2, H + T2 + 2.3); g.fillStyle = '#c9a83a'; g.fillRect(p[0] - 1.4, p[1] - 0.4, 2.8, 0.8); }
    F(ta - 1.2, tb + td + 0.02, 0, () => { R(0, 0, tw + 2.4, 2.7, '#8f8c80'); R(1.8, 0.05, 1, 2.4, '#4a5a62'); R(2.95, 0.05, 1, 2.4, '#4a5a62'); });   // široký portikus
    box(ta - 1.4, tb + td, tw + 2.8, 1, 2.7, 0.6, wall, { top: '#a9a69c' }); for (const x of [ta - 1.35, ta + 0.95, ta + tw - 1.2, ta + tw + 1.1]) box(x, tb + td + 0.72, 0.25, 0.25, 0, 2.7, '#e6dfcc'); F(ta - 1.4, tb + td + 1, 2.7, () => { for (let u = 0.3; u < tw + 2.4; u += 0.34) R(u, 0.2, 0.18, 0.22, '#5d5a50'); });
  } },
  { id: 'kulturak', type: 5, from: 1950, to: 1990, name: 'Kulturní dům', text: 'kulturní dům z doby socialismu', sh: [[0.7, 1.6, 10.4, 8, 7.4], [3.4, 1.6, 5.4, 4.4, 11]], bush: [[1.2, 11, 1.8], [10.8, 11, 1.8]], draw(v) {
    pave('#b0ada4'); const a = 0.7, b = 1.6, w = 10.4, d = 7.8, st = ['#cdbb96', '#c9ccc8', '#b9a27e'][v], ac = ['#a8412f', '#3c6f8a', '#b3862f'][v];
    box(a + 2.4, b, 6, 4.6, 0, 12, st, { t: 'dlazba', top: '#77756f' }); E(a + 8.4, b + 4.6, 0, () => D(0, 0, 4.6, 11, 0.04)); box(a, b + 0.6, w, d - 0.6, 0, 7, '#d9d5ca', { t: 'beton', top: '#7d7b75' });
    F(a, b + d, 0, () => { for (let i = 0; i < 8; i++) { const s = (w - 0.8) / 8, u = 0.4 + i * s; R(u + 0.06, 0.5, s - 0.12, 5.4, '#4c6675'); g.fillStyle = 'rgba(255,226,160,.3)'; g.fillRect(u + 0.06, 0.5, s - 0.12, 2.2); g.fillStyle = 'rgba(210,230,238,.26)'; g.fillRect(u + 0.06, 3.4, (s - 0.12) * 0.5, 2.5); R(u + 0.06, 3, s - 0.12, 0.14, '#d6d9d6'); } R(4, 0, 2.4, 2.6, '#c9cdcb'); for (let i = 0; i < 3; i++) R(4.1 + i * 0.77, 0.05, 0.66, 2.4, '#5a7482'); });
     E(a + w, b + d, 0, () => { R(0.3, 0.6, 2.6, 5.2, ac); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const q = (i * 3 + j * 2) % 4; R(0.4 + j * 0.82, 0.7 + i * 1.02, 0.74, 0.92, ['#e8c46a', '#d9d2bf', '#4f7f8c', '#c46a4a'][q]); } row(2, 3.4, 3.4, 4, 1.2, 1.3, { thin: 1, fr: '#e4e2da' }); row(2, 3.4, 3.4, 1.1, 1.2, 1.3, { thin: 1, fr: '#e4e2da' }); });   // mozaika na boční stěně
    band(a, b + 0.6, w, d - 0.6, 6.5, 0.7, '#ece8dd', 0.35, '#7d7b75'); box(a + 2.8, b + d, 4.8, 1.7, 3, 0.28, '#ece8dd'); for (const x of [a + 3, a + 7.3]) box(x, b + d + 1.4, 0.2, 0.2, 0, 3, '#c9c5ba'); box(a + 3, b + d, 4.4, 1.3, 0, 0.3, '#c4c0b4'); for (let i = 0; i < 3; i++) ln([a + 8.6 + i * 0.8, 11.2, 0], [a + 8.6 + i * 0.8, 11.2, 8.4], '#d9dcdc', 0.42);
  } },
  { id: 'novykostel', type: 5, from: 1990, to: 9999, name: 'Moderní kostel', text: 'moderní kostel s oválnou lodí a štíhlou věží', sh: [[2, 2, 7.6, 7.2, 7], [9.4, 8.8, 1.6, 1.6, 20]], bush: [[1.4, 10.8, 2], [3, 11.1, 1.8], [10.9, 5, 2.4]], draw(v) {
    lawn(); path(4.6, 8.6, 6.6, 3, '#c9c5ba'); const wall = ['#f1eee6', '#e9dcc0', '#dfe3e2'][v], rf = ['#6d8f86', '#5c6468', '#7a5a48'][v], x = 5.6, y = 5.4, n = 28;
    lathe(x, y, 0, [[4.3, 0], [4.3, 0.5, '#a8a498'], [4.3, 0.51], [4.3, 5.4]], wall, n); lathe(x, y, 1, [[4.33, 0], [4.33, 1.2]], '#4a6472', n); lathe(x, y, 4.1, [[4.33, 0], [4.33, 1]], '#4a6472', n); for (let i = 0; i < n; i += 2) { const t = (i + 0.5) / n * 6.2832; if (Math.cos(t) + Math.sin(t) > 0) ln([x + Math.cos(t) * 4.36, y + Math.sin(t) * 4.36, 0.5], [x + Math.cos(t) * 4.36, y + Math.sin(t) * 4.36, 5.4], shade(wall, 0.95), 0.6); }
    lathe(x, y, 5.4, [[4.7, 0], [4.7, 0.3], [3.2, 1.3], [1.6, 2], [1.5, 2.6, '#54707f'], [1.6, 2.7], [0.1, 3.6]], rf, n); box(4.6, 9, 2.6, 1.6, 0, 3, wall, { t: 'omitka', top: rf }); F(4.6, 10.6, 0, () => { R(0.35, 0, 1.9, 2.6, '#33373a'); R(0.45, 0.05, 0.8, 2.45, '#5f7c8a'); R(1.35, 0.05, 0.8, 2.45, '#5f7c8a'); });
    const ta = 9.4, tb = 8.9; box(ta, tb, 0.45, 1.6, 0, 20, wall, { t: 'beton' }); box(ta + 1.1, tb, 0.45, 1.6, 0, 21.4, wall, { t: 'beton' }); for (const z of [5, 10, 15.4, 18.6]) box(ta + 0.45, tb + 0.4, 0.65, 0.8, z, 0.3, '#b9b5a9'); for (const z of [16.2, 17.4]) lathe(ta + 0.78, tb + 0.8, z, [[0.34, 0], [0.24, 0.5], [0.1, 0.62]], '#b98f3a', 8); cross(ta + 1.32, tb + 0.8, 21.4, 2.4);
  } },
];

// ---------- výběr podoby a hotové obrázky ----------
const byType = []; STYLES.forEach((s, i) => { s.i = i; (byType[s.type] = byType[s.type] || []).push(s); });
// Podoba domu typu type postaveného v roce year. Když se v tom roce stavělo víc podob, rozhodne číslo h (0–1), novější podoba má větší šanci.
export function styleOf(type, year, h) {
  const all = byType[type] || byType[1], l = all.filter(s => year >= s.from && year <= s.to);
  if (!l.length) return all.reduce((a, s) => Math.abs(s.from - year) < Math.abs(a.from - year) ? s : a);
  return l[Math.floor(Math.pow(h, 0.7) * l.length)] || l[l.length - 1];
}
// Podoba domu na poli (x, y): výběr závisí jen na poloze, takže kreslení i okno s informacemi dají totéž.
export const styleAt = (type, year, x, y) => { const n = Math.sin((x * 3 + 1) * 127.1 + (y * 7 + 2) * 311.7) * 43758.5453; return styleOf(type, year, n - Math.floor(n)); };
const TOP = [0, -21, -21, -28, BOX.y, BOX.y];   // horní okraj obrázku podle typu domu (nízké domy mají menší obrázek)
const MAX = 7e6, ready = new Map(); let used = 0;   // hotové obrázky; nejdéle nepoužité se zahodí, když jich je moc (7 milionů bodů ≈ 28 MB)
export function clearHouses() { ready.forEach(c => { c.width = 0; }); ready.clear(); used = 0; }
let frame = 0, direct = false;   // direct = kreslí se rovnou na obrazovku (velké přiblížení)
export function houseFrame(d) { direct = d; if (d) frame++; }   // volá se na začátku každého snímku
export const houseVisible = (st, sx, sy, z, w, h) => sx + 19 * z > 0 && sx - 19 * z < w && sy + 18 * z > 0 && sy + TOP[st.type] * z < h;   // je z domu na obrazovce aspoň kousek? (sx, sy) = horní roh pole
export const houseScale = s => Math.min(8, Math.pow(2, Math.ceil(Math.log2(s) * 2 - 1e-6) / 2));   // stupně po √2, ať se při přibližování nekreslí pořád znovu
function sprite(st, v, fl, S) {
  const key = look.level + ':' + (st.i * 6 + v * 2 + (fl ? 1 : 0)) + ':' + S.toFixed(3); let cv = ready.get(key);
  if (cv) { ready.delete(key); ready.set(key, cv); cv.f = frame; return cv; }
  cv = document.createElement('canvas'); cv.width = Math.ceil(BOX.w * S); cv.height = Math.ceil((BOX.y + BOX.h - TOP[st.type]) * S); used += cv.width * cv.height;
  g = cv.getContext('2d'); g.setTransform(S, 0, 0, S, -BOX.x * S, -TOP[st.type] * S); g.lineJoin = 'round'; g.lineCap = 'butt'; flip = !!fl; L = 1; seed = 101 + st.i * 7919 + v * 104729; st.draw(v); g = null;
  cv.f = frame; ready.set(key, cv); for (const [k, c] of ready) { if (used <= MAX) break; if (c === cv || direct && c.f >= frame - 1) continue;   // obrázky vidět na obrazovce se nezahazují, jinak by se kreslily každý snímek znovu
    used -= c.width * c.height; c.width = 0; ready.delete(k); }
  return cv;
}
// Nakreslí dům horním rohem pole do bodu (x, y). S = v jakém měřítku má být obrázek; tr = { a, e, f } posun a měřítko plátna (pak se kopíruje přesně na jeho body).
export function drawHouseArt(ctx, st, v, fl, x, y, S, tr) {
  const cv = sprite(st, v, fl, S);
  if (!tr) { ctx.drawImage(cv, x + BOX.x, y + TOP[st.type], cv.width / S, cv.height / S); return; }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(cv, Math.round((x + BOX.x) * tr.a + tr.e), Math.round((y + TOP[st.type]) * tr.a + tr.f)); ctx.restore();
}
// Přidá do cesty p vržený stín domu (směrem +x na mapě, stejně jako u stromů).
export function houseShadow(p, st, fl, x, y) {
  st.sh.forEach(([a, b, w, d, h]) => { const q = h * 0.55, X0 = fl ? b : a, Y0 = fl ? a : b, X1 = X0 + (fl ? d : w) + q, Y1 = Y0 + (fl ? w : d);
    [[X0, Y0], [X1, Y0 + q * 0.06], [X1, Y1 + q * 0.06], [X0, Y1]].forEach(([u, t], i) => { const sx = x + (u - t) * PX, sy = y + (u + t) * PY; if (i) p.lineTo(sx, sy); else p.moveTo(sx, sy); }); p.closePath(); });
}
// Keře patřící k domu: [x, y, poloměr] v pixelech od horního rohu pole.
export const houseBushes = (st, fl) => (st.bush || []).map(([a, b, r]) => [(fl ? b - a : a - b) * PX, (a + b) * PY, r]);
