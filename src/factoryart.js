// Vzhled podniků (doly, lom, elektrárna, huť, továrna, pila …). Vše je kreslené kódem, předlohy viz NAVRH-fotky-podniku.md.
// Každý podnik je malý model v METRECH: x a y po zemi (0 = zadní roh pozemku, pole = 12 m), z = výška. O barvu stěn podle
// natočení ke slunci, textury a vržené stíny se starají pomůcky níže, takže stejné rozměry půjde použít i pro 3D modely.
// Nehybná část se nakreslí jednou do obrázku (podle druhu, úrovně a zvětšení), zásoby jsou samostatné malé obrázky
// a každý snímek se kreslí jen kouř a točící se části.
import { look, snowOn, snowVeil, snowHold } from './seasons.js';
import { B, SIZE } from './config.js';
import { sandpitArt } from './sandpitart.js';
import { breweryArt } from './breweryart.js';
import { hqArt } from './hqart.js';
import { nuclearArt } from './nuclearart.js';

const KX = 16 / 12, KY = 8 / 12, KZ = 1.667;             // metr → pixely mapy: do stran, dolů, nahoru
const SUN = [-0.15, 0.43];                                // o kolik se posune stín na zemi na 1 m výšky (opačně), slunce svítí zleva
let g = null, res = 8, mode = 'draw', hulls = [], seed = 1;
let K = null;   // stavebnice 3D modelů (lab/models/industry.js): když je nastavená, stejné popisy podniků místo kreslení staví tělesa; v běžné hře je vždy null

// ---------- náhoda a barvy ----------
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rnd();
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const hex = c => c[0] === '#' ? c : '#' + c.match(/\d+/g).slice(0, 3).map(v => (+v).toString(16).padStart(2, '0')).join('');
const mul = (h, f) => 'rgb(' + rgb(h).map(v => Math.max(0, Math.min(255, Math.round(v * f)))).join(',') + ')';
let VIEW = null;   // [cos, sin] natočení mapy pro kouř a pohyb (animate); zatím ho používá jen zkouška, v běžné hře je vždy null
const proj = (x, y, z = 0) => { if (VIEW) [x, y] = [x * VIEW[0] + y * VIEW[1], y * VIEW[0] - x * VIEW[1]]; const q = [(x - y) * KX, (x + y) * KY - z * KZ]; if (K) q.p = [x, y, z]; return q; };

// ---------- textury (vzorek w × h metrů se kreslí jen jednou pro dané zvětšení) ----------
const TEX = {
  brick:   { w: 4, h: 3.2, base: '#a4553c', draw(t) { courses(t, 4, 3.2, 0.4, 0.8, ['#b5634a', '#974a34', '#ad5a3f', '#8d4531', '#bd6f52'], '#7c4333', 0.05); } },
  brickD:  { w: 4, h: 3.2, base: '#7d4334', draw(t) { courses(t, 4, 3.2, 0.4, 0.8, ['#8a4b3a', '#70392c', '#834637', '#653329', '#93523f'], '#552d24', 0.05); } },
  brickY:  { w: 4, h: 3.2, base: '#c9a468', draw(t) { courses(t, 4, 3.2, 0.4, 0.8, ['#d3b077', '#bd975c', '#cda86c', '#b48d54', '#dbba85'], '#9d7c4c', 0.05); } },
  stone:   { w: 6, h: 4.8, base: '#a39c8c', draw(t) { courses(t, 6, 4.8, 0.8, 1.2, ['#aca595', '#989181', '#b5ae9f', '#8d8677', '#a29a88'], '#777062', 0.09, 0.5); } },
  plaster: { w: 6, h: 6, base: '#ddd2b8', draw(t) { speck(t, 6, 6, 70, ['rgba(255,250,235,.35)', 'rgba(120,105,80,.14)', 'rgba(150,130,100,.12)'], 0.2, 0.9); } },
  white:   { w: 6, h: 6, base: '#e6e2d6', draw(t) { speck(t, 6, 6, 70, ['rgba(255,255,250,.4)', 'rgba(120,110,90,.13)'], 0.2, 0.9); } },
  concrete:{ w: 6, h: 6, base: '#b3b0a6', draw(t) { speck(t, 6, 6, 60, ['rgba(255,255,255,.14)', 'rgba(70,68,60,.12)'], 0.2, 0.9); for (let i = 1; i < 6; i += 2) { bar(t, 0, i, 6, 0.06, 'rgba(70,68,60,.3)'); } } },
  planksV: { w: 4, h: 6, base: '#8a6440', draw(t) { boards(t, 4, 6, 0.4, true, ['#93693f', '#7f5a38', '#a0764a', '#75522f', '#8b6643'], '#4d3722'); } },
  planksH: { w: 6, h: 4, base: '#9a7046', draw(t) { boards(t, 6, 4, 0.5, false, ['#a3774a', '#8c653e', '#b08352', '#815c38'], '#553b23'); } },
  planksG: { w: 4, h: 6, base: '#7d7467', draw(t) { boards(t, 4, 6, 0.4, true, ['#867c6e', '#70685c', '#91877a', '#665e53'], '#3f3a33'); } },
  redwood: { w: 4, h: 6, base: '#7a3a2b', draw(t) { boards(t, 4, 6, 0.4, true, ['#83402f', '#6d3225', '#8d4936', '#652d20'], '#3f1c14'); } },
  tiles:   { w: 5, h: 4, base: '#a34a33', draw(t) { tilesTex(t, 5, 4, ['#ad513a', '#97422d', '#b85d43', '#8a3b28', '#c0674a']); } },
  tilesD:  { w: 5, h: 4, base: '#7f4132', draw(t) { tilesTex(t, 5, 4, ['#884839', '#74392b', '#925141', '#693224']); } },
  slate:   { w: 5, h: 4, base: '#5f646b', draw(t) { tilesTex(t, 5, 4, ['#666b73', '#575c63', '#70757d', '#4f545b']); } },
  shingle: { w: 5, h: 4, base: '#7a6650', draw(t) { tilesTex(t, 5, 4, ['#84705a', '#6d5a46', '#8f7b64', '#614f3c']); } },
  tar:     { w: 6, h: 6, base: '#55524e', draw(t) { speck(t, 6, 6, 60, ['rgba(255,255,255,.07)', 'rgba(0,0,0,.12)'], 0.2, 1); for (let i = 0; i < 6; i += 1.5) bar(t, i, 0, 0.09, 6, 'rgba(20,18,16,.5)'); } },
  sheet:   { w: 4, h: 4, base: '#7f8a8d', draw(t) { for (let i = 0; i < 10; i++) { bar(t, i * 0.4, 0, 0.13, 4, 'rgba(255,255,255,.22)'); bar(t, i * 0.4 + 0.24, 0, 0.13, 4, 'rgba(0,0,0,.2)'); } rustSpots(t, 4, 4, 9); } },
  sheetR:  { w: 4, h: 4, base: '#80594a', draw(t) { for (let i = 0; i < 10; i++) { bar(t, i * 0.4, 0, 0.13, 4, 'rgba(255,255,255,.15)'); bar(t, i * 0.4 + 0.24, 0, 0.13, 4, 'rgba(0,0,0,.2)'); } rustSpots(t, 4, 4, 16); } },
  dirt:    { w: 12, h: 12, base: '#8c7f68', draw(t) { ground(t, ['#978a72', '#7e725c', '#a09379', '#746852'], 330); } },
  coalDirt:{ w: 12, h: 12, base: '#5d5850', draw(t) { ground(t, ['#66615a', '#4d4943', '#726c63', '#403d39'], 330); } },
  gravel:  { w: 12, h: 12, base: '#a29b8a', draw(t) { ground(t, ['#aea797', '#918a79', '#bab4a5', '#857e6e'], 420); } },
  redDirt: { w: 12, h: 12, base: '#8d6a56', draw(t) { ground(t, ['#98745f', '#7c5a48', '#a5806a', '#6e4f3f'], 330); } },
  cobble:  { w: 6, h: 6, base: '#8f897c', draw(t) { courses(t, 6, 6, 0.6, 0.6, ['#99937f', '#857f72', '#a29c8f', '#7a7568'], '#757063', 0.07, 0.4); } },
  grass:   { w: 12, h: 12, base: '#6da04f', draw(t) { ground(t, ['#75aa55', '#639548', '#7eb35e', '#5b8b42'], 330); } },
  wheat:   { w: 6, h: 6, base: '#d2ae4a', draw(t) { crop(t, ['#e2c263', '#bd9838', '#d9b752', '#a98530']); } },
  wheatY:  { w: 6, h: 6, base: '#b5ac4c', draw(t) { crop(t, ['#c5bd5e', '#9d963c', '#aea546', '#8d8a38']); } },
  wheatG:  { w: 6, h: 6, base: '#86a848', draw(t) { crop(t, ['#97ba57', '#72953a', '#8db14d', '#668633']); } },
};
function bar(t, x, y, w, h, c) { t.fillStyle = c; t.fillRect(x, y, w, h); }
function courses(t, W, H, ch, bw, cols, joint, j, jit = 0) {   // vrstvy cihel nebo kvádrů, každá druhá posunutá o půl
  bar(t, 0, 0, W, H, joint);
  for (let r = 0; r < Math.round(H / ch); r++) for (let i = -1; i < Math.round(W / bw); i++) {
    const x = i * bw + (r % 2) * bw / 2, c = cols[(rnd() * cols.length) | 0], k = jit ? rr(-jit, jit) * 0.12 : 0;
    bar(t, x + j / 2, r * ch + j / 2, bw - j + k, ch - j, c); if (x + bw > W) bar(t, x - W + j / 2, r * ch + j / 2, bw - j, ch - j, c);
  }
}
function speck(t, W, H, n, cols, a, b) { for (let i = 0; i < n; i++) { t.fillStyle = cols[i % cols.length]; const x = rnd() * W, y = rnd() * H, r = rr(a, b); for (const dx of [0, -W, W]) { t.beginPath(); t.ellipse(x + dx, y, r, r * 0.6, 0, 0, 6.3); t.fill(); } } }
function rustSpots(t, W, H, n) { for (let i = 0; i < n; i++) bar(t, rnd() * W, rnd() * H, rr(0.1, 0.3), rr(0.4, 1.6), 'rgba(140,80,45,.3)'); }
function boards(t, W, H, s, vert, cols, joint) {
  const L = vert ? W : H; for (let i = 0; i < Math.round(L / s); i++) { const c = cols[(rnd() * cols.length) | 0]; if (vert) { bar(t, i * s, 0, s, H, c); bar(t, i * s, 0, 0.07, H, joint); bar(t, i * s + s * 0.5, rnd() * H * 0.6, 0.04, rr(0.6, 2), 'rgba(40,25,12,.3)'); } else { bar(t, 0, i * s, W, s, c); bar(t, 0, i * s, W, 0.08, joint); bar(t, rnd() * W * 0.6, i * s + s * 0.5, rr(0.6, 2), 0.04, 'rgba(40,25,12,.3)'); } }
}
function tilesTex(t, W, H, cols) {   // řady tašek: spodní okraj řady vrhá stín
  for (let r = 0; r < H / 0.5; r++) for (let i = 0; i < W / 0.5; i++) { bar(t, i * 0.5, r * 0.5, 0.5, 0.5, cols[(rnd() * cols.length) | 0]); bar(t, i * 0.5 + (r % 2) * 0.25, r * 0.5, 0.05, 0.5, 'rgba(40,15,8,.28)'); }
  for (let r = 0; r < H / 0.5; r++) { bar(t, 0, r * 0.5, W, 0.1, 'rgba(35,12,6,.42)'); bar(t, 0, r * 0.5 + 0.1, W, 0.08, 'rgba(255,225,200,.13)'); }
}
function ground(t, cols, n) { for (let i = 0; i < n; i++) { t.fillStyle = cols[i % cols.length]; t.globalAlpha = rr(0.25, 0.8); const x = rnd() * 12, y = rnd() * 12, r = rr(0.12, i % 7 ? 0.35 : 1.1); for (const dx of [0, 12, -12]) for (const dy of [0, 12, -12]) { if (x + dx < -1.2 || x + dx > 13.2 || y + dy < -1.2 || y + dy > 13.2) continue; t.beginPath(); t.ellipse(x + dx, y + dy, r, r * 0.8, 0, 0, 6.3); t.fill(); } } t.globalAlpha = 1; }
function crop(t, cols) { for (let i = 0; i < 12; i++) { bar(t, 0, i * 0.5, 6, 0.5, cols[i % 2]); for (let k = 0; k < 10; k++) bar(t, rnd() * 6, i * 0.5 + rnd() * 0.3, rr(0.1, 0.4), 0.18, cols[2 + (k & 1)]); } }

const patterns = new Map(); let patCtx = null;
function pattern(name) {
  const k = name + res; let p = patterns.get(k); if (p) return p;
  const T = TEX[name], cv = document.createElement('canvas'); cv.width = Math.round(T.w * res); cv.height = Math.round(T.h * res);
  const t = cv.getContext('2d'); t.scale(cv.width / T.w, cv.height / T.h); bar(t, 0, 0, T.w, T.h, T.base); const s = seed; seed = 4711 + name.length * 97; T.draw(t); seed = s;
  p = (patCtx || t).createPattern(cv, 'repeat'); p.setTransform(new DOMMatrix().scale(T.w / cv.width, T.h / cv.height));
  if (patterns.size > 90) patterns.clear(); patterns.set(k, p); return p;
}
const paint = m => TEX[m] ? pattern(m) : m;                 // název textury, nebo barva

// ---------- plochy v prostoru ----------
// Obal pro vržený stín: průměty všech bodů (na zemi) do jednoho konvexního obrysu.
function hull(pts) {
  const p = pts.map(([x, y, z = 0]) => proj(x - SUN[0] * z, y - SUN[1] * z)).sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = list => { const o = []; for (const q of list) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (q[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (q[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; };
  hulls.push([...half(p), ...half(p.slice().reverse())]);
}
function castShadows(alpha = 0.27) {
  g.beginPath(); hulls.forEach(h => { h.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); }); g.fillStyle = 'rgba(18,24,30,' + alpha + ')'; g.fill('nonzero'); hulls = [];
}
const lit = (nx, ny, nz) => { const l = Math.hypot(nx, ny, nz) || 1; return 0.66 + 0.5 * Math.max(0, (-0.15 * nx + 0.43 * ny + nz) / l / 1.1); };
// Rovina s počátkem o a směry u, v (na metr); uvnitř fn se kreslí v metrech (a podél u, b podél v).
let hold = 0;   // kolik sněhu udrží rovina, na kterou se právě kreslí (0 = stěna)
function plane(o, u, v, fn) {
  if (mode !== 'draw') return;
  if (K) { const G = g; g = K.open(o, u, v); fn(g); g = G; return K.close(); }   // 3D: obrázek stěny se maluje do textury
  const O = proj(...o), U = proj(...u), V = proj(...v); g.save(); g.transform(U[0], U[1], V[0], V[1], O[0], O[1]); const h0 = hold; hold = look.snow ? snowHold(Math.abs(u[0] * v[1] - u[1] * v[0])) : 0; fn(g); hold = h0; g.restore();
}
function dim(f) { if (K) return 'rgba(0,0,0,0)'; return f < 1 ? 'rgba(14,12,18,' + (1 - f).toFixed(3) + ')' : 'rgba(255,246,225,' + Math.min(0.4, (f - 1) * 1.2).toFixed(3) + ')'; }
function shape(pts) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); }
// Mnohoúhelník v rovině stěny: textura + osvětlení + jemné ztmavení dole.
function fillShape(pts, m, f, low = true) {
  if (K) K.face(pts, g, paint(m));
  shape(pts); g.fillStyle = paint(m); g.fill(); g.fillStyle = dim(f); g.fill(); if (hold && !K) { g.fillStyle = snowVeil(0.92 * hold, Math.min(1.02, 0.5 + 0.48 * f)); g.fill(); }
  if (low) { const h = Math.max(...pts.map(p => p[1])), gr = g.createLinearGradient(0, 0, 0, Math.min(h, 3)); gr.addColorStop(0, 'rgba(20,14,10,.3)'); gr.addColorStop(1, 'rgba(20,14,10,0)'); g.fillStyle = gr; g.fill(); }
}
const rect = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(a, b, w, h); };
// Stěna L (levá, přivrácená ke slunci: y = const) a R (pravá, ve stínu: x = const). a jde vždy zleva doprava, b nahoru.
const wallL = (x, y, z, fn) => plane([x, y, z], [1, 0, 0], [0, 0, 1], fn);
const wallR = (x, y, z, fn) => plane([x, y, z], [0, -1, 0], [0, 0, 1], fn);
const floor = (x, y, z, fn) => plane([x, y, z], [1, 0, 0], [0, 1, 0], fn);
const fL = lit(0, 1, 0), fR = lit(1, 0, 0), fT = lit(0, 0, 1);

// Kvádr. o = { l, r } malování na levou a pravou stěnu (v metrech od levého dolního rohu), top = materiál vrchu.
function block(x, y, w, d, z, h, m, top, o = {}) {
  if (mode === 'shadow') { hull([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z], [x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]]); return; }
  if (K && !TEX[m] && !TEX[top] && !o.l && !o.r && !o.t) return K.box(x, y, w, d, z, h, m, top === null ? null : top || m);
  const L = wallL(x, y + d, z, () => { fillShape([[0, 0], [w, 0], [w, h], [0, h]], m, fL, z < 1); if (o.l) o.l(w, h); });
  const R = wallR(x + w, y + d, z, () => { fillShape([[0, 0], [d, 0], [d, h], [0, h]], m, fR, z < 1); if (o.r) o.r(d, h); });
  if (K) { K.again(L, [x + w, y, z], [-1, 0, 0], [0, 0, 1]); K.again(R, [x, y, z], [0, 1, 0], [0, 0, 1]); }   // odvrácené stěny vypadají stejně
  if (top !== null) floor(x, y, z + h, () => { fillShape([[0, 0], [w, 0], [w, d], [0, d]], top || m, fT, false); if (o.t) o.t(w, d); });
}
// Sedlová střecha nad obdélníkem: hřeben podél 'x' nebo 'y', z = okap, h = převýšení, ov = přesah. m = krytina, gm = štít. rows = maluj na přivrácenou střechu.
function gable(x, y, w, d, z, h, ax, m, gm, o = {}) {
  const ov = o.ov === undefined ? 0.6 : o.ov, e = o.e === undefined ? 0.5 : o.e, X = ax === 'x', L = X ? w : d, D = X ? d : w, half = D / 2, dz = h * ov / half, s = Math.hypot(half + ov, h + dz), k = 1 / s;
  if (mode === 'shadow') { hull(X ? [[x - e, y - ov, z], [x + w + e, y - ov, z], [x + w + e, y + d + ov, z], [x - e, y + d + ov, z], [x - e, y + half, z + h], [x + w + e, y + half, z + h]] : [[x - ov, y - e, z], [x + w + ov, y - e, z], [x + w + ov, y + d + e, z], [x - ov, y + d + e, z], [x + half, y - e, z + h], [x + half, y + d + e, z + h]]); return; }
  const slope = (sgn, f) => X   // b jde od okapu k hřebeni
    ? plane([x - e, y + half + sgn * (half + ov), z - dz], [1, 0, 0], [0, -sgn * (half + ov) * k, (h + dz) * k], () => { fillShape([[0, 0], [L + 2 * e, 0], [L + 2 * e, s], [0, s]], m, f, false); if (sgn > 0) { rect(0, 0, L + 2 * e, 0.22, 'rgba(25,18,14,.55)'); rect(0, s - 0.35, L + 2 * e, 0.35, 'rgba(255,240,220,.2)'); if (o.roof) o.roof(L + 2 * e, s); } })
    : plane([x + half + sgn * (half + ov), y + d + e, z - dz], [0, -1, 0], [-sgn * (half + ov) * k, 0, (h + dz) * k], () => { fillShape([[0, 0], [L + 2 * e, 0], [L + 2 * e, s], [0, s]], m, f, false); if (sgn > 0) { rect(0, 0, L + 2 * e, 0.22, 'rgba(20,14,12,.55)'); rect(0, s - 0.35, L + 2 * e, 0.35, 'rgba(255,240,220,.16)'); if (o.roof) o.roof(L + 2 * e, s); } });
  const n = X ? [0, h, half] : [h, 0, half], S = slope(-1, lit(-n[0], -n[1], n[2]));
  // štít (pod předním přesahem)
  if (gm) { const tri = () => { fillShape([[0, 0], [D, 0], [half, h]], gm, X ? fR : fL, false); if (o.gable) o.gable(D, h); }; const T = X ? wallR(x + w, y + d, z, tri) : wallL(x, y + d, z, tri); if (K) X ? K.again(T, [x, y, z], [0, 1, 0], [0, 0, 1]) : K.again(T, [x + w, y, z], [-1, 0, 0], [0, 0, 1]); }
  const S2 = slope(1, lit(n[0], n[1], n[2])); if (K) return K.slab([S, S2], 0.24, o.verge || '#4a3a2c');
  // čelní prkno (štítová lišta)
  if (o.verge !== null && e > 0) { const c = o.verge || '#4a3a2c', V = (a, b) => X ? proj(x + w + e, y + half + a, b) : proj(x + half + a, y + d + e, b); [[-1, 0.75], [1, 1]].forEach(([q, f]) => { const A = V(q * (half + ov), z - dz), C = V(0, z + h); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(C[0], C[1]); g.lineTo(C[0], C[1] + 0.75); g.lineTo(A[0], A[1] + 0.75); g.closePath(); g.fillStyle = mul(c, f); g.fill(); }); }
}
// Pultová střecha: vyšší je zadní hrana (dir 'y': klesá k levé stěně) nebo klesá k pravé stěně (dir 'x').
function lean(x, y, w, d, z, h, dir, m, gm, ov = 0.5) {
  if (mode === 'shadow') { hull([[x, y, z + h], [dir === 'y' ? x + w : x, dir === 'y' ? y : y + d, z + h], [x, y + d, z], [x + w, y, z], [x + w, y + d, z]]); return; }
  const D = dir === 'y' ? d : w, s = Math.hypot(D + ov, h * (D + ov) / D), k = 1 / s, dz = h * ov / D, f = dir === 'y' ? lit(0, h, D) : lit(h, 0, D), L = dir === 'y' ? w : d;
  if (dir === 'y') { if (gm) { const T = wallR(x + w, y + d, z, () => fillShape([[0, 0], [d, 0], [d, h]], gm, fR, false)); if (K) K.again(T, [x, y + d, z], [0, -1, 0], [0, 0, 1], true); } const S = plane([x - ov, y + d + ov, z - dz], [1, 0, 0], [0, -(D + ov) * k, (h + dz) * k], () => { fillShape([[0, 0], [L + 2 * ov, 0], [L + 2 * ov, s], [0, s]], m, f, false); rect(0, 0, L + 2 * ov, 0.2, 'rgba(25,18,14,.5)'); }); if (K) K.slab([S], 0.18, '#4a3a2c'); }
  else { if (gm) { const T = wallL(x, y + d, z, () => fillShape([[0, 0], [w, 0], [0, h]], gm, fL, false)); if (K) K.again(T, [x, y, z], [1, 0, 0], [0, 0, 1], true); } const S = plane([x + w + ov, y + d + ov, z - dz], [0, -1, 0], [-(D + ov) * k, 0, (h + dz) * k], () => { fillShape([[0, 0], [L + 2 * ov, 0], [L + 2 * ov, s], [0, s]], m, f, false); rect(0, 0, L + 2 * ov, 0.2, 'rgba(20,14,12,.5)'); }); if (K) K.slab([S], 0.18, '#4a3a2c'); }
}

// ---------- detaily stěn (kreslí se uvnitř wallL / wallR, v metrech) ----------
function archPath(a, b, w, h, rise) { g.beginPath(); g.moveTo(a, b); g.lineTo(a + w, b); g.lineTo(a + w, b + h - rise); g.quadraticCurveTo(a + w, b + h, a + w / 2, b + h); g.quadraticCurveTo(a, b + h, a, b + h - rise); g.closePath(); }
// Okno: šambrána, rám, sklo s odleskem, příčky nx × ny, parapet. o.arch = výška oblouku.
function win(a, b, w, h, o = {}) {
  const R = o.arch || 0, fr = o.frame || '#e4dcc8', sur = o.sur === undefined ? '#cbb795' : o.sur, gl = o.glass || '#3f4d57', e = o.edge || 0.22, nx = o.nx || 2, ny = o.ny || 2;
  if (sur) { archPath(a - e, b - e * 0.4, w + 2 * e, h + e * 1.5, R ? R + e : 0.001); g.fillStyle = sur; g.fill(); }
  archPath(a, b, w, h, R || 0.001); g.fillStyle = gl; g.fill(); g.save(); g.clip();
  const gr = g.createLinearGradient(a, b + h, a + w, b); gr.addColorStop(0, 'rgba(10,14,18,.45)'); gr.addColorStop(0.45, 'rgba(170,200,215,.35)'); gr.addColorStop(1, 'rgba(120,150,165,.1)'); g.fillStyle = gr; g.fillRect(a, b, w, h);
  const t = o.bar || 0.12; for (let i = 1; i < nx; i++) rect(a + w * i / nx - t / 2, b, t, h, fr); for (let i = 1; i < ny; i++) rect(a, b + h * i / ny - t / 2, w, t, fr);
  g.strokeStyle = fr; g.lineWidth = t * 2.2; archPath(a, b, w, h, R || 0.001); g.stroke(); rect(a, b + h - 0.35 - R * 0.3, w, 0.35 + R * 0.3, 'rgba(0,0,0,.25)'); g.restore();
  if (o.sill !== null) rect(a - e - 0.05, b - e * 0.4 - 0.2, w + 2 * e + 0.1, 0.24, o.sill || '#d9ceb6');
  if (K) { if (sur) K.frame([a - e, b - e * 0.4, w + 2 * e, h + e * 1.5, R ? R + e : 0], [a, b, w, h, R], 0.14); if (o.sill !== null) K.raise(a - e - 0.05, b - e * 0.4 - 0.2, w + 2 * e + 0.1, 0.24, 0.26); }
}
const wins = (n, L, b, w, h, o = {}) => { const p0 = o.from || 0, sp = ((o.to || L) - p0) / n; for (let i = 0; i < n; i++) if (!o.skip || !o.skip.includes(i)) win(p0 + sp * (i + 0.5) - w / 2, b, w, h, o); };
// Vrata: prkenná dvoukřídlá, s rámem; o.arch jako u okna, o.open = tmavý vjezd.
function gate(a, b, w, h, c = '#5b4630', o = {}) {
  const R = o.arch || 0; if (o.sur !== null) { archPath(a - 0.25, b, w + 0.5, h + 0.3, R ? R + 0.25 : 0.001); g.fillStyle = o.sur || '#cbb795'; g.fill(); }
  archPath(a, b, w, h, R || 0.001); g.fillStyle = o.open ? '#191614' : c; g.fill(); g.save(); g.clip();
  if (!o.open) { for (let i = 0; i < w; i += 0.4) rect(a + i, b, 0.06, h, 'rgba(0,0,0,.28)'); rect(a + w / 2 - 0.08, b, 0.16, h, 'rgba(0,0,0,.5)'); [0.18, 0.75].forEach(t => rect(a, b + h * t, w, 0.22, 'rgba(255,240,210,.16)')); }
  else { const gr = g.createLinearGradient(0, b, 0, b + h); gr.addColorStop(0, 'rgba(255,220,170,.16)'); gr.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = gr; g.fillRect(a, b, w, h); }
  g.restore(); if (K && o.sur !== null) K.frame([a - 0.25, b, w + 0.5, h + 0.3, R ? R + 0.25 : 0], [a, b, w, h, R], 0.16);
}
const cornice = (L, b, c = '#cbb795', t = 0.35) => { rect(0, b, L, t, c); rect(0, b - 0.25, L, 0.25, 'rgba(0,0,0,.25)'); if (K) K.raise(0, b, L, Math.max(0.12, t - 0.16), 0.14); };
const plinth = (L, h = 0.9, c = '#8b8478') => { rect(0, 0, L, h, c); rect(0, h, L, 0.12, 'rgba(0,0,0,.25)'); if (K) K.raise(0, 0, L, h, 0.1); };
const piers = (n, L, h, w, c) => { for (let i = 0; i <= n; i++) { const a = Math.min(L - w, Math.max(0, L * i / n - w / 2)); rect(a, 0, w, h, c); rect(a + w, 0, 0.14, h, 'rgba(0,0,0,.25)'); if (K) K.raise(a, 0, w, h, 0.16); } };   // pilíře (lizény)
const stain = (a, b, w, h, c = 'rgba(30,24,20,.2)') => { const gr = g.createLinearGradient(0, b + h, 0, b); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(30,24,20,0)'); g.fillStyle = gr; g.fillRect(a, b, w, h); };

// ---------- válce, komíny, hromady, konstrukce ----------
const EL = Math.SQRT2 * KX, EM = Math.SQRT2 * KY;        // poloosy kružnice o poloměru 1 m
function roundGrad(cx, r, c) { const gr = g.createLinearGradient(cx - r, 0, cx + r, 0); gr.addColorStop(0, mul(c, 0.82)); gr.addColorStop(0.28, mul(c, 1.12)); gr.addColorStop(0.6, mul(c, 0.8)); gr.addColorStop(1, mul(c, 0.5)); return gr; }
// Válec nebo komolý kužel: poloměr dole r0, nahoře r1. o: rows = vodorovné spáry po tolika metrech, joints = svislé spáry, top = barva vršku (null = nic), hole = díra.
function cyl(x, y, z, h, r0, r1, c, o = {}) {
  if (mode === 'shadow') { const P = []; for (let i = 0; i < 8; i++) { const a = i * 0.785; P.push([x + Math.cos(a) * r0, y + Math.sin(a) * r0, z], [x + Math.cos(a) * r1, y + Math.sin(a) * r1, z + h]); } hull(P); return; }
  if (K) return K.cyl(x, y, z, h, r0, r1, c, o);
  const [cx, by] = proj(x, y, z), ty = by - h * KZ, R = q => (r0 + (r1 - r0) * q) * EL, prof = o.prof || (q => R(q)), n = o.prof ? 14 : 1;
  g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(cx - prof(i / n), by - h * KZ * i / n); for (let i = n; i >= 0; i--) g.lineTo(cx + prof(i / n), by - h * KZ * i / n); g.ellipse(cx, by, prof(0), prof(0) / 2, 0, 0, Math.PI); g.closePath();
  g.fillStyle = roundGrad(cx, Math.max(prof(0), prof(1)), c); g.fill(); g.save(); g.clip();
  if (o.rows) { const N = Math.round(h / o.rows); g.lineWidth = Math.max(0.12, 0.05 * KZ); for (let i = 1; i < N; i++) { const q = i / N, p = prof(q), yy = by - h * KZ * q; g.beginPath(); g.ellipse(cx, yy, p, p / 2, 0, 0, Math.PI); g.strokeStyle = i % 2 ? 'rgba(20,10,8,.3)' : 'rgba(255,225,205,.12)'; g.stroke(); } }
  if (o.joints) { g.lineWidth = 0.18; g.strokeStyle = 'rgba(15,12,12,.28)'; for (let i = 1; i < o.joints; i++) { const a = Math.PI * i / o.joints; g.beginPath(); for (let k = 0; k <= 6; k++) { const q = k / 6, p = prof(q); g.lineTo(cx + Math.cos(a) * p, by - h * KZ * q + Math.sin(a) * p / 2); } g.stroke(); } }
  (o.bands || []).forEach(([a, b, col]) => { const q0 = a / h, q1 = b / h; g.beginPath(); g.ellipse(cx, by - h * KZ * q0, prof(q0), prof(q0) / 2, 0, 0, Math.PI); g.ellipse(cx, by - h * KZ * q1, prof(q1), prof(q1) / 2, 0, Math.PI, 0, true); g.closePath(); g.fillStyle = roundGrad(cx, prof(q0), col); g.fill(); });
  if (o.soot) { const gr = g.createLinearGradient(0, ty, 0, ty + o.soot * KZ); gr.addColorStop(0, 'rgba(15,12,12,.65)'); gr.addColorStop(1, 'rgba(15,12,12,0)'); g.fillStyle = gr; g.fillRect(cx - 40, ty, 80, o.soot * KZ); }
  if (o.after) o.after(cx, by, prof); g.restore();
  if (o.top !== null) { const p = prof(1); g.beginPath(); g.ellipse(cx, ty, p, p / 2, 0, 0, 6.3); g.fillStyle = snowOn(o.top || mul(c, 1.05), o.hole ? 0.3 : 1); g.fill(); if (o.hole) { g.beginPath(); g.ellipse(cx, ty, p * 0.72, p * 0.36, 0, 0, 6.3); g.fillStyle = o.hole === true ? '#1b1816' : o.hole; g.fill(); } }
}
// Kuželová střecha
function cone(x, y, z, h, r, c, o = {}) {
  if (mode === 'shadow') { hull([[x - r, y, z], [x + r, y, z], [x, y - r, z], [x, y + r, z], [x, y, z + h]]); return; }
  if (K) return K.cone(x, y, z, h, r, c, o);
  if (look.snow) c = hex(snowOn(c, snowHold(r / Math.hypot(r, h))));
  const [cx, by] = proj(x, y, z), p = r * EL; g.beginPath(); g.ellipse(cx, by, p, p / 2, 0, 0, 6.3); g.fillStyle = mul(c, 0.8); g.fill(); g.beginPath(); g.moveTo(cx - p, by); g.lineTo(cx, by - h * KZ); g.lineTo(cx + p, by); g.ellipse(cx, by, p, p / 2, 0, 0, Math.PI); g.closePath(); g.fillStyle = roundGrad(cx, p, c); g.fill();
  if (o.ribs) { g.strokeStyle = 'rgba(15,12,12,.3)'; g.lineWidth = 0.2; for (let i = 1; i < o.ribs; i++) { const a = Math.PI * i / o.ribs; g.beginPath(); g.moveTo(cx, by - h * KZ); g.lineTo(cx + Math.cos(a) * p, by + Math.sin(a) * p / 2); g.stroke(); } }
}
// Zděný komín: patka, dřík, hlavice, ochoz a hromosvod.
function stack(x, y, h, r, c = '#9b5744', o = {}) {
  if (o.base !== 0) { const b = o.base || 4; block(x - r * 1.35, y - r * 1.35, r * 2.7, r * 2.7, 0, b, o.bm || 'brick', '#a8624c'); }
  const z = o.base === 0 ? 0 : (o.base || 4); cyl(x, y, z, h - z, r, r * 0.68, c, { rows: 0.8, soot: h * 0.22, bands: o.bands, top: null });
  cyl(x, y, h - 1.6, 1.6, r * 0.8, r * 0.86, mul2(c, 0.85), { rows: 0.8, top: mul(c, 0.75), hole: true });
  if (mode === 'draw') { const a = proj(x + r * 0.5, y + r * 0.9, z), b = proj(x + r * 0.35, y + r * 0.6, h - 1.6); seg(a, b, 'rgba(40,34,32,.6)', 0.3); }
}
const mul2 = (h, f) => '#' + rgb(h).map(v => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0')).join('');
function seg(a, b, c, w) { if (K) return K.line(a, b, c, w); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
// Nosník mezi dvěma body v prostoru; w v metrech.
function beam(p, q, c, w = 0.3) {
  if (mode === 'shadow') { const n = [[-w / 2, 0], [w / 2, 0], [0, w / 2], [0, -w / 2]]; hull([...n.map(([a, b]) => [p[0] + a, p[1] + b, p[2]]), ...n.map(([a, b]) => [q[0] + a, q[1] + b, q[2]])]); return; }
  if (K) return K.bar(p, q, c, w);
  const a = proj(...p), b = proj(...q), W = w * 1.5; seg(a, b, mul(c, 0.62), W); seg([a[0] - W * 0.2, a[1] - W * 0.12], [b[0] - W * 0.2, b[1] - W * 0.12], mul(c, 1.12), W * 0.5);
}
// Příhradový nosník: dvě hrany p→q a r→s a mezi nimi křížové výplně na n polí.
function truss(p, q, r, s, n, c, w = 0.28, x = true) {
  const at = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  if (mode === 'draw') for (let i = 0; i < n; i++) { const a = at(p, q, i / n), b = at(p, q, (i + 1) / n), d = at(r, s, i / n), e = at(r, s, (i + 1) / n), W = w * 0.75; seg(proj(...a), proj(...e), mul(c, 0.7), W); if (x) seg(proj(...d), proj(...b), mul(c, 0.7), W); seg(proj(...b), proj(...e), mul(c, 0.85), W); }
  beam(p, q, c, w); beam(r, s, c, w);
}
// Hromada sypkého materiálu: nepravidelný kužel s osvětlenou levou stranou a kusy na povrchu. cols = [tmavá, střední, světlá]
function heap(x, y, rx, ry, h, cols, lump = 0.45, sd = 7) {
  if (mode === 'shadow') { const P = [[x, y, h]]; for (let i = 0; i < 10; i++) P.push([x + Math.cos(i * 0.628) * rx, y + Math.sin(i * 0.628) * ry, 0]); hull(P); return; }
  if (K) return K.heap(x, y, rx, ry, h, cols, lump, sd);
  if (look.snow) cols = [cols[0], hex(snowOn(cols[1], 0.3)), hex(snowOn(cols[2], 0.75))];   // na haldě sníh jen na osvětlené straně
  seed = sd * 131 + 17; const [cx, cy] = proj(x, y), N = 26, pts = [], top = h * KZ;
  const surf = (a, q) => { const X = x + Math.cos(a) * rx * q, Y = y + Math.sin(a) * ry * q, z = h * Math.pow(Math.max(0, Math.cos(Math.min(1, q) * 1.5708)), 1.15); return proj(X, Y, z); };
  const rim = []; for (let i = 0; i < N; i++) rim.push(surf(i / N * 6.2832, 1 + rr(-0.06, 0.07)));
  for (let k = 0; k < 7; k++) for (let i = 0; i < N; i++) pts.push(surf(i / N * 6.2832, k / 7));
  // obrys = konvexní obal bodů povrchu
  const P = [...pts, ...rim].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = l => { const o = []; for (const q of l) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (q[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (q[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(q); } o.pop(); return o; }, H = [...half(P), ...half(P.slice().reverse())];
  shape(H); g.fillStyle = cols[1]; g.fill(); g.save(); g.clip();
  const C = cols.map(rgb), tone = t => { t = Math.max(0, Math.min(1.99, t * 2)); const i = t | 0, f = t - i; return 'rgb(' + C[i].map((v, k) => Math.round(v + (C[Math.min(2, i + 1)][k] - v) * f)).join(',') + ')'; }, light = a => 0.42 + 0.5 * (Math.sin(a) * 0.8 - Math.cos(a) * 0.5);   // strana ke slunci (+y) světlá, od slunce tmavá
  for (let k = 6; k >= 0; k--) for (let i = 0; i < N; i++) { const a = i / N * 6.2832, b = (i + 1) / N * 6.2832; shape([surf(a, k / 7), surf(b, k / 7), surf(b, (k + 1.15) / 7), surf(a, (k + 1.15) / 7)]); g.fillStyle = tone(light(a + 0.12) * (0.75 + 0.05 * k) + (k < 2 ? 0.2 : 0) + rr(-0.09, 0.09)); g.fill(); }
  const n = Math.min(800, 90 + rx * ry * 22); for (let i = 0; i < n; i++) { const a = rnd() * 6.2832, q = Math.sqrt(rnd()) * 1.02, p = surf(a, q), s = lump * rr(0.5, 1.2); g.beginPath(); g.moveTo(p[0] - s, p[1]); g.lineTo(p[0] - s * 0.2, p[1] - s * 0.8); g.lineTo(p[0] + s, p[1] - s * 0.1); g.lineTo(p[0] + s * 0.2, p[1] + s * 0.6); g.closePath(); g.fillStyle = tone(light(a) + rr(-0.35, 0.4)); g.globalAlpha = rr(0.4, 0.95); g.fill(); }
  g.globalAlpha = 1; g.restore();
  for (let i = 0; i < 14; i++) { const p = surf(rnd() * 6.2832, rr(1.02, 1.18)), s = lump * rr(0.3, 0.7); g.fillStyle = cols[1]; g.fillRect(p[0] - s / 2, p[1] - s / 2, s, s * 0.7); }
}
const COAL = ['#17171a', '#2b2b30', '#55555e'], ORE = ['#4d261a', '#7c4230', '#ab6a4c'], STONE = ['#6f6c63', '#98958a', '#c4c1b5'], GRAIN = ['#a27a26', '#cda544', '#efd280'], CLAY = ['#6d4a32', '#94694a', '#b88b66'], SAND = ['#94764c', '#bd9d6c', '#dcc294'], SLAG = ['#3f3b3a', '#5d5856', '#7d7774'];
// Kulatina podél osy x: řady klád od země nahoru, vpravo jsou vidět řezy.
function logs(x, y, L, D, rows, r = 0.42) {
  const per = Math.max(1, Math.floor(D / (2 * r)));
  if (mode === 'shadow') { hull([[x, y, 0], [x + L, y, 0], [x + L, y + D, 0], [x, y + D, 0], [x, y + D * 0.2, rows * r * 1.8], [x + L, y + D * 0.2, rows * r * 1.8], [x, y + D * 0.8, rows * r * 1.8], [x + L, y + D * 0.8, rows * r * 1.8]]); return; }
  seed = 91; for (let j = 0; j < rows; j++) for (let i = 0; i < per - j; i++) {
    const cy = y + r + i * 2 * r + j * r, cz = r + j * r * 1.75, e = rr(-0.5, 0.5), a = proj(x + rr(-0.4, 0.2), cy, cz), b = proj(x + L + e, cy, cz), c = ['#8a6038', '#76502d', '#9b7045', '#6b4728'][(rnd() * 4) | 0];
    if (K) { K.log([x + rr(-0.4, 0.2), cy, cz], [x + L + e, cy, cz], r, c); continue; }
    seg(a, b, mul(c, 0.62), r * 2.9); seg([a[0] - 0.1, a[1] - r * 0.55], [b[0] - 0.1, b[1] - r * 0.55], mul(c, 1.05), r * 1.5);
    wallR(x + L + e, cy, cz, () => { [['#6b4a2c', r], ['#d3ab72', r * 0.84], ['#b98d56', r * 0.5], ['#cfa569', r * 0.36]].forEach(([k, q]) => { g.beginPath(); g.arc(0, 0, q, 0, 6.3); g.fillStyle = k; g.fill(); }); });
  }
}
// Hráň řeziva: vrstvy prken s proložkami.
function lumber(x, y, w, d, h, sd = 3) {
  if (h <= 0) return; if (mode === 'draw') seed = sd * 77 + 5; const n = Math.max(1, Math.round(h / 0.45)), hh = n * 0.45;
  const side = L => { for (let i = 0; i < n; i++) { const c = ['#dcb67c', '#cfa66a', '#e6c48e', '#c99e62'][(rnd() * 4) | 0]; rect(0, i * 0.45, L, 0.32, c); rect(0, i * 0.45 + 0.32, L, 0.13, '#5f4426'); } for (let a = 0.2; a < L; a += Math.max(1.4, L / 4)) for (let i = 0; i < n; i++) rect(a, i * 0.45 + 0.3, 0.25, 0.17, '#c9a56c'); };
  block(x, y, w, d, 0.3, hh, '#d9b27a', '#e6c48e', { l: L => { side(L); rect(0, 0, L, hh, dim(fL)); }, r: L => { side(L); for (let a = 0; a < L; a += 0.35) rect(a, 0, 0.05, hh, 'rgba(60,40,20,.35)'); rect(0, 0, L, hh, dim(fR)); }, t: (W, D) => { for (let b = 0; b < D; b += 0.35) rect(0, b, W, 0.06, 'rgba(90,60,30,.45)'); } });
}
// Paleta cihel
function bricks(x, y, w, d, h) { block(x, y, w, d, 0, h, 'brick', '#c4714f', { t: (W, D) => { for (let a = 0; a < W; a += 0.5) rect(a, 0, 0.07, D, 'rgba(70,30,20,.4)'); for (let b = 0; b < D; b += 0.35) rect(0, b, W, 0.06, 'rgba(70,30,20,.3)'); } }); }
function crate(x, y, w, d, z, h, c = '#b18a58') { const f = L => { g.strokeStyle = mul(c, 0.62); g.lineWidth = 0.2; g.strokeRect(0.1, 0.1, L - 0.2, h - 0.2); g.beginPath(); g.moveTo(0.1, 0.1); g.lineTo(L - 0.1, h - 0.1); g.stroke(); }; block(x, y, w, d, z, h, c, mul2(c, 1.15), { l: f, r: f, t: (W, D) => { for (let a = 0.4; a < W; a += 0.45) rect(a, 0, 0.06, D, 'rgba(60,40,20,.35)'); } }); }
function sack(x, y, z, c = '#d9cba8') { if (mode === 'shadow') { hull([[x - 0.6, y - 0.4, z], [x + 0.6, y + 0.4, z], [x, y, z + 0.8]]); return; } if (K) return K.sack(x, y, z, c); const [a, b] = proj(x, y, z); g.beginPath(); g.ellipse(a, b - 0.8, 1.15, 0.85, 0.15, 0, 6.3); g.fillStyle = mul(c, 0.68); g.fill(); g.beginPath(); g.ellipse(a - 0.18, b - 1.0, 0.92, 0.6, 0.15, 0, 6.3); g.fillStyle = mul(c, 1.03); g.fill(); g.fillStyle = mul(c, 0.55); g.fillRect(a + 0.7, b - 1.5, 0.35, 0.35); }
function drum(x, y, z = 0, c = '#5d6e78') { cyl(x, y, z, 0.95, 0.32, 0.32, c, { rows: 0.32 }); }

// ---------- země, koleje, ploty ----------
const yard = (n, m, o = {}) => floor(0, 0, 0, () => {   // dvůr s měkkým nerovným okrajem
  const L = n * 12, e = o.pad === undefined ? 0.9 : o.pad; seed = n * 53 + m.length; g.beginPath(); const st = L / 1.5 | 0, p = [];
  for (let k = 0; k < 4; k++) for (let i = 0; i < st; i++) { const t = e + (L - 2 * e) * i / st, j = rr(-0.45, 0.45) + e; p.push(k === 0 ? [t, j] : k === 1 ? [L - j, t] : k === 2 ? [L - t, L - j] : [j, L - t]); }
  p.forEach((q, i) => { const r = p[(i + 1) % p.length], x = (q[0] + r[0]) / 2, y = (q[1] + r[1]) / 2; if (i) g.quadraticCurveTo(q[0], q[1], x, y); else g.moveTo(x, y); }); g.closePath(); g.fillStyle = paint(m); g.fill(); if (hold && !K) { g.fillStyle = snowVeil(0.55); g.fill(); } g.strokeStyle = hold && !K ? 'rgba(150,160,175,.4)' : 'rgba(60,70,35,.35)'; g.lineWidth = 0.5; g.stroke();
});
const area = (x, y, w, d, m, a = 1) => floor(x, y, 0, () => { g.globalAlpha = a; rect(0, 0, w, d, paint(m)); if (hold && !K) rect(0, 0, w, d, snowVeil(0.6)); g.globalAlpha = 1; });
const ruts = (pts, w = 1.5) => floor(0, 0, 0, () => { g.lineJoin = 'round'; for (const o of [-w / 2, w / 2]) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0] + o, p[1] + o) : g.moveTo(p[0] + o, p[1] + o)); g.strokeStyle = 'rgba(50,40,30,.28)'; g.lineWidth = 0.45; g.stroke(); } });   // vyjeté koleje od vozů
const puddle = (x, y, r) => floor(x, y, 0, () => { g.beginPath(); g.ellipse(0, 0, r, r * 0.6, 0.4, 0, 6.3); g.fillStyle = 'rgba(70,85,95,.5)'; g.fill(); });
// Úzkorozchodná nebo vlečková kolej podél x ('x') nebo y; gauge v metrech
function track(x, y, L, ax = 'x', gauge = 1.435, bed = true) {
  const f = () => { if (bed) rect(0, -gauge * 0.95, L, gauge * 1.9, 'rgba(110,100,88,.85)'); for (let a = 0.3; a < L; a += gauge > 1 ? 0.9 : 0.7) rect(a, -gauge * 0.8, 0.28, gauge * 1.6, '#4c3a2a'); [-1, 1].forEach(s => { rect(0, s * gauge / 2 - 0.1, L, 0.2, '#6b625a'); rect(0, s * gauge / 2 - 0.07, L, 0.09, '#d2d0cc'); }); };
  if (ax === 'x') floor(x, y, 0, f); else plane([x, y, 0], [0, 1, 0], [1, 0, 0], f);
  if (K) for (const s of [-1, 1]) { const o = s * gauge / 2; ax === 'x' ? K.box(x, y + o - 0.05, L, 0.1, 0, 0.16, '#a7a29b') : K.box(x + o - 0.05, y, 0.1, L, 0, 0.16, '#a7a29b'); }
}
// Důlní vozík (huntík): korba s nákladem na úzké koleji podél x
function tub(x, y, cols) { block(x - 0.75, y - 0.45, 1.5, 0.9, 0.35, 0.95, '#6a5f58', cols ? cols[1] : '#2c2826', { l: (w, h) => { rect(0, h - 0.15, w, 0.15, 'rgba(255,255,255,.25)'); rect(0.2, 0, 0.12, h, 'rgba(0,0,0,.35)'); rect(w - 0.35, 0, 0.12, h, 'rgba(0,0,0,.35)'); } }); if (K) { [-0.45, 0.45].forEach(d => K.wheel(x + d, y, 0.28, 0.28, 1)); if (cols) K.heap(x, y, 0.8, 0.5, 0.5, cols, 0.18, 3, 1.25); return; } if (mode === 'draw') [[-0.45], [0.45]].forEach(([d]) => { const p = proj(x + d, y + 0.45, 0.25); g.beginPath(); g.ellipse(p[0], p[1], 0.38, 0.42, 0, 0, 6.3); g.fillStyle = '#201d1c'; g.fill(); }); if (cols && mode === 'draw') { const p = proj(x, y, 1.35); g.beginPath(); g.ellipse(p[0], p[1], 1.15, 0.6, 0, 3.14, 6.28); g.fillStyle = cols[2]; g.fill(); } }
// Plot podél x nebo y: sloupky a plaňky (wood), nebo sloupky a pletivo
function fence(x, y, L, ax, o = {}) {
  if (mode === 'shadow') return; if (K && !o.mesh) return K.planks(x, y, L, ax, o.h || 1.7, o.c || '#8d7a60'); const h = o.h || 1.7, c = o.c || '#8d7a60', at = (a, z) => ax === 'x' ? proj(x + a, y, z) : proj(x, y + a, z), n = Math.max(1, Math.round(L / 3));
  if (o.mesh) { g.globalAlpha = 0.35; for (let i = 1; i < 4; i++) seg(at(0, h * i / 4), at(L, h * i / 4), '#5b6166', 0.16); g.globalAlpha = 1; }
  else (ax === 'x' ? wallL : wallR)(x, ax === 'x' ? y : y + L, 0, () => { for (let a = 0; a < L; a += 0.42) { rect(a, 0.1, 0.27, h - 0.1, a % 1.26 < 0.4 ? mul(c, 1.05) : mul(c, 0.9)); } rect(0, h * 0.3, L, 0.12, mul(c, 0.6)); rect(0, h * 0.78, L, 0.12, mul(c, 0.6)); if (ax === 'y') rect(0, 0, L, h, 'rgba(14,12,18,.22)'); });
  for (let i = 0; i <= n; i++) seg(at(L * i / n, 0), at(L * i / n, h + 0.15), o.mesh ? '#6d7277' : mul(c, 0.62), 0.42);
}
function bush(x, y, r = 1) { if (mode === 'shadow') { hull([[x - r, y, 0], [x + r, y, 0], [x, y, r * 1.4]]); return; } if (K) return K.bush(x, y, r); const [a, b] = proj(x, y); [['#38662f', 0, 0.8, 1.35], ['#4d8240', -0.25, 1, 1.05], ['#6fa556', -0.5, 1.3, 0.62]].forEach(([c, dx, dy, k]) => { g.beginPath(); g.ellipse(a + dx * r, b - dy * r, r * k, r * k * 0.8, 0, 0, 6.3); g.fillStyle = c; g.fill(); }); }
function lamp(x, y, h = 5) { beam([x, y, 0], [x, y, h], '#4b4f53', 0.16); if (K) { K.box(x - 0.35, y - 0.35, 0.7, 0.7, h, 0.25, '#2f3236'); return K.box(x - 0.2, y - 0.2, 0.4, 0.4, h - 0.25, 0.25, '#f6e7b0'); } if (mode === 'draw') { const p = proj(x, y, h); g.fillStyle = '#2f3236'; g.fillRect(p[0] - 0.9, p[1] - 0.5, 1.8, 0.5); g.fillStyle = '#f6e7b0'; g.fillRect(p[0] - 0.5, p[1], 1, 0.4); } }
function vent(x, y, z, r = 0.6) { cyl(x, y, z, 1.4, r, r, '#8a8f91', { top: null }); cone(x, y, z + 1.4, 0.8, r * 1.5, '#7a8083'); }
function pipe(pts, c, w = 0.5) { for (let i = 1; i < pts.length; i++) beam(pts[i - 1], pts[i], c, w); }
// Krytý šikmý most (dopravník) z bodu p do bodu q podél y nebo x: w = šířka, h = výška boků
function gallery(p, q, w, h, m, roofM = 'sheetR') {
  const X = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]), L = Math.hypot(X ? q[0] - p[0] : q[1] - p[1], q[2] - p[2]), o = X ? [0, w / 2] : [w / 2, 0], lo = X ? (p[0] < q[0] ? p : q) : (p[1] > q[1] ? p : q), hi = lo === p ? q : p, u = [(hi[0] - lo[0]) / L, (hi[1] - lo[1]) / L, (hi[2] - lo[2]) / L];
  if (mode === 'shadow') { hull([p, q].flatMap(a => [[a[0] - o[0], a[1] - o[1], a[2]], [a[0] + o[0], a[1] + o[1], a[2] + h]])); return; }
  const A = plane([lo[0] + o[0], lo[1] + o[1], lo[2]], u, [0, 0, 1], () => { fillShape([[0, 0], [L, 0], [L, h], [0, h]], m, X ? fL : fR, false); for (let a = 0.8; a < L - 0.8; a += 1.8) win(a, h * 0.4, 0.9, h * 0.35, { sur: null, sill: null, ny: 1 }); rect(0, 0, L, 0.2, 'rgba(0,0,0,.4)'); });
  plane([lo[0] - o[0], lo[1] - o[1], lo[2] + h], u, X ? [0, 1, 0] : [1, 0, 0], () => fillShape([[0, -0.2], [L, -0.2], [L, w + 0.2], [0, w + 0.2]], roofM, fT * 0.95, false));
  if (K) { K.again(A, [lo[0] - o[0], lo[1] - o[1], lo[2]], u, [0, 0, 1], true); K.sheet([lo, hi].flatMap((e, i) => (i ? [1, -1] : [-1, 1]).map(k => [e[0] + k * o[0], e[1] + k * o[1], e[2] - 0.03])), '#4b4744'); }
}
// Zužující se hranolová věž: horní podstava je z každé strany o ins menší
function taper(x, y, w, d, z, h, ins, m, o = {}) {
  if (mode === 'shadow') { hull([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z], [x + ins, y + ins, z + h], [x + w - ins, y + ins, z + h], [x + w - ins, y + d - ins, z + h], [x + ins, y + d - ins, z + h]]); return; }
  plane([x, y + d, z], [1, 0, 0], [0, -ins / h, 1], () => { fillShape([[0, 0], [w, 0], [w - ins, h], [ins, h]], m, fL, z < 1); if (o.l) o.l(w, h); });
  plane([x + w, y + d, z], [0, -1, 0], [-ins / h, 0, 1], () => { fillShape([[0, 0], [d, 0], [d - ins, h], [ins, h]], m, fR, z < 1); if (o.r) o.r(d, h); });
  if (o.top) floor(x + ins, y + ins, z + h, () => rect(0, 0, w - 2 * ins, d - 2 * ins, snowOn(o.top)));
}
// Valbová střecha (čtyři šikmé plochy) s hřebenem podél x nebo stan (rl = délka hřebene)
function hip(x, y, w, d, z, h, m, ov = 0.5, rl = Math.max(0, w - d)) {
  const X0 = x - ov, X1 = x + w + ov, Y0 = y - ov, Y1 = y + d + ov, cy = y + d / 2, a = x + w / 2 - rl / 2, b = x + w / 2 + rl / 2, T = z + h;
  if (mode === 'shadow') { hull([[X0, Y0, z], [X1, Y0, z], [X1, Y1, z], [X0, Y1, z], [a, cy, T], [b, cy, T]]); return; }
  const D = Y1 - cy, s1 = Math.hypot(D, h), E = X1 - b, s2 = Math.hypot(E, h), W = X1 - X0, H = Y1 - Y0;
  plane([X0, Y0, z], [1, 0, 0], [0, D / s1, h / s1], () => fillShape([[0, 0], [W, 0], [b - X0, s1], [a - X0, s1]], m, lit(0, -h, D), false));
  plane([X0, Y0, z], [0, 1, 0], [(a - X0) / Math.hypot(a - X0, h), 0, h / Math.hypot(a - X0, h)], () => fillShape([[0, 0], [H, 0], [H / 2, Math.hypot(a - X0, h)]], m, lit(-h, 0, a - X0), false));
  plane([X1, Y1, z], [0, -1, 0], [-E / s2, 0, h / s2], () => { fillShape([[0, 0], [H, 0], [H / 2, s2]], m, lit(h, 0, E), false); rect(0, 0, H, 0.2, 'rgba(20,14,12,.5)'); });
  plane([X0, Y1, z], [1, 0, 0], [0, -D / s1, h / s1], () => { fillShape([[0, 0], [W, 0], [b - X0, s1], [a - X0, s1]], m, lit(0, h, D), false); rect(0, 0, W, 0.2, 'rgba(20,14,12,.5)'); });
  const R = proj(b, cy, T); seg(R, proj(X1, Y1, z), 'rgba(255,235,215,.25)', 0.4); if (rl) seg(proj(a, cy, T), R, 'rgba(255,235,215,.25)', 0.4);
}
// Plechový komín na střeše (z = kde začíná, h = výška nad tím)
function stackS(x, y, z, h, r = 0.45, c = '#5a4f4a') { cyl(x, y, z, h, r, r, c, { rows: 1.6, top: '#3a3533', hole: true, soot: h * 0.3 }); cyl(x, y, z + h * 0.55, 0.3, r * 1.25, r * 1.25, '#3d3836', { top: null }); }
// Skalní stěna lomu: pruh skály podél x od y0 do y1 vysoký h, nahoře nerovná hrana s trávou nebo sutí
function facets(L, h, sd, dark) {
  seed = sd; const cols = ['#a39c8d', '#8f8879', '#b5ae9f', '#7e776a', '#c3bdae', '#998f7c'], top = []; let a = 0; while (a < L) { top.push([a, h + rr(-0.7, 0.5)]); a += rr(1.2, 3); } top.push([L, h * 0.9]);
  shape([[0, 0], ...top, [L, 0]]); g.save(); g.clip(); rect(0, 0, L, h + 1, '#90897b');
  for (let b = h + 0.6; b > -1; b -= rr(0.9, 1.7)) for (let x = -1; x < L; ) { const w = rr(0.8, 2.6), hh = rr(1, 2.2), k = rr(-0.3, 0.3); g.beginPath(); g.moveTo(x + k, b); g.lineTo(x + w * 0.6, b + rr(-0.2, 0.3)); g.lineTo(x + w + k * 0.5, b - rr(0, 0.4)); g.lineTo(x + w - 0.1, b - hh); g.lineTo(x + rr(-0.1, 0.3), b - hh + rr(-0.2, 0.2)); g.closePath(); g.fillStyle = cols[(rnd() * 6) | 0]; g.fill(); g.strokeStyle = 'rgba(45,38,30,.25)'; g.lineWidth = 0.1; g.stroke(); rect(x + 0.15, b - 0.22, w * 0.6, 0.14, 'rgba(255,250,235,.3)'); x += w * 0.92; }
  for (let i = 0; i < L / 3; i++) { const x = rnd() * L; g.beginPath(); g.moveTo(x, h + 1); g.lineTo(x + rr(-0.8, 0.8), h * 0.5); g.lineTo(x + rr(-0.8, 0.8), 0); g.strokeStyle = 'rgba(40,33,26,.35)'; g.lineWidth = rr(0.12, 0.3); g.stroke(); }
  for (let i = 0; i < L / 5; i++) stain(rnd() * L, 0, rr(0.8, 2), h, 'rgba(120,80,40,.22)');
  rect(0, 0, L, h + 1, dim(dark ? fR * 0.92 : fL)); const gr = g.createLinearGradient(0, 0, 0, h * 0.5); gr.addColorStop(0, 'rgba(25,20,15,.4)'); gr.addColorStop(1, 'rgba(25,20,15,0)'); g.fillStyle = gr; g.fillRect(0, 0, L, h * 0.5); g.restore();
}
function rock(x, y, w, d, h, sd, m) {
  if (K) {   // 3D: stejně malovaná skála na rozeklaných stěnách
    const H = h - 0.3, side = (at, L, q) => at(() => { K.face([[0, 0], [L, 0], [L, H], [0, H]], g, '#90897b'); K.rough(sd + q, 1.1); facets(L, H, sd + q, q); });
    floor(x, y, H, () => { K.face([[0, 0], [w, 0], [w, d], [0, d]], g, paint(m)); K.rough(sd, 0.35); });
    K.again(side(f => wallL(x, y + d, 0, f), w, 0), [x + w, y, 0], [-1, 0, 0], [0, 0, 1]); K.again(side(f => wallR(x + w, y + d, 0, f), d, 1), [x, y, 0], [0, 1, 0], [0, 0, 1]); return K.scree(x, y, w, d, sd);
  }
  floor(x, y, h - 0.4, () => rect(0, 0, w, d, paint(m))); wallL(x, y + d, 0, () => facets(w, h - 0.3, sd, false)); wallR(x + w, y + d, 0, () => facets(d, h - 0.3, sd + 1, true)); }
function ledge() { if (K) { K.lift = 10.7; [[4, 2.6], [9, 3.6], [15, 2.4], [20, 3.6]].forEach(([x, y], i) => bush(x, y, 0.9 + (i % 2) * 0.5)); K.lift = 0; return; } [[4, 2.6], [9, 3.6], [15, 2.4], [20, 3.6]].forEach(([x, y], i) => { g.save(); g.translate(0, -10.2 * KZ); bush(x, y, 0.9 + (i % 2) * 0.5); g.restore(); }); }
function stones(x, y, n) { if (mode === 'shadow') return; seed = x * 31; for (let i = 0; i < n; i++) { const w = rr(0.4, 1.3), a = x + rr(-4, 4), b = y + rr(-1.4, 2.2); block(a, b, w, w * 0.8, 0, w * 0.7, ['#a39c8d', '#8f8879', '#b5ae9f'][i % 3], '#c3bdae'); } }
// Rovnaná polena: stěna z konců polínek (podél x), výška h
function logsEnd(x, y, w, h) { block(x, y, w, 1.1, 0, h, '#5d452e', '#8a6846', { l: () => { seed = 57; for (let b = 0.2; b < h; b += 0.36) for (let a = 0.2 + rnd() * 0.15; a < w; a += 0.4) { g.beginPath(); g.arc(a, b, 0.18, 0, 6.3); g.fillStyle = ['#caa066', '#b88c55', '#d9b57c', '#a67c4a'][(rnd() * 4) | 0]; g.fill(); } } }); }
// Žebřinový vůz podél x
function cart(x, y) {
  const W = (a, b) => { if (mode !== 'draw') return; if (K) return K.spokes(x + a, y + b, 0.75, 0.7); wallL(x + a, y + b, 0.75, () => { g.strokeStyle = '#4a3422'; g.lineWidth = 0.16; g.beginPath(); g.arc(0, 0, 0.7, 0, 6.3); for (let i = 0; i < 4; i++) { const q = i * 0.785; g.moveTo(-Math.cos(q) * 0.7, -Math.sin(q) * 0.7); g.lineTo(Math.cos(q) * 0.7, Math.sin(q) * 0.7); } g.stroke(); }); };
  W(0.8, 0); W(3.4, 0); block(x, y + 0.2, 4.2, 1.3, 0.9, 0.25, '#7a5838', '#8d6844'); [[0.2], [1.55]].forEach(([b]) => { beam([x, y + b, 1.9], [x + 4.2, y + b, 1.9], '#8a6440', 0.12); for (let a = 0; a < 4.3; a += 0.7) beam([x + a, y + b, 1.1], [x + a, y + b, 1.9], '#8a6440', 0.09); }); W(0.8, 1.7); W(3.4, 1.7); beam([x + 4.2, y + 0.85, 0.9], [x + 6.4, y + 0.85, 0.3], '#7a5838', 0.15);
}
// Kopka slámy: oblý stoh s hrotem a vrstvami stébel
function stohy(x, y, r) {
  if (K) return K.stook(x, y, r);
  cyl(x, y, 0, r * 0.9, r * 0.92, r, '#cda54c', { top: null, after: (cx, by, p) => straw(cx, by, r) }); cone(x, y, r * 0.9, r * 1.15, r * 1.04, '#d8b25a');
  if (mode === 'draw') { const [cx, by] = proj(x, y, r * 0.9); g.save(); g.beginPath(); g.moveTo(cx - r * 1.04 * EL, by); g.lineTo(cx, by - r * 1.15 * KZ); g.lineTo(cx + r * 1.04 * EL, by); g.ellipse(cx, by, r * 1.04 * EL, r * 0.52 * EL, 0, 0, Math.PI); g.clip(); straw(cx, by, r); g.restore(); const q = proj(x, y, r * 2.05); seg(q, [q[0], q[1] - 1.4], '#7a5838', 0.25); }
}
function straw(cx, by, r) { if (K) return; seed = 71; for (let i = 0; i < 70; i++) { const a = cx + rr(-1, 1) * r * EL, b = by + rr(-r * 2, r); seg([a, b], [a + rr(-0.4, 0.4), b + rr(0.5, 1.3)], ['rgba(245,220,140,.7)', 'rgba(140,100,35,.55)', 'rgba(190,150,70,.7)'][i % 3], 0.18); } }
// Plechová oblouková střecha na čtyřech sloupcích (hřeben podél y): z = plošina, t = výška okapu, h = vzepětí
function vault(x, y, w, d, z, t, h) {
  [[x, y + d], [x + w, y], [x + w, y + d]].forEach(([a, b]) => beam([a, b, z], [a, b, t], '#6c6f70', 0.24));
  if (K) return K.vault(x, y, w, d, t, h);
  for (let i = 0; i < 6; i++) { const p = q => [x - 0.4 + (w + 0.8) * q, t + h * Math.sin(Math.PI * (0.12 + 0.76 * q)) - h * 0.37], a = p(i / 6), b = p((i + 1) / 6), P = [proj(a[0], y + d + 0.6, a[1]), proj(b[0], y + d + 0.6, b[1]), proj(b[0], y - 0.6, b[1]), proj(a[0], y - 0.6, a[1])]; shape(P); g.fillStyle = mul(hex(snowOn('#85705f', 0.85)), [0.95, 1.08, 1.15, 1.05, 0.88, 0.7][i]); g.fill(); seg(P[0], P[1], '#4d4038', 0.3); }
}
const at3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function dome(x, y, z, r, h, c) {
  if (mode === 'shadow') { hull([[x - r, y, z], [x + r, y, z], [x, y - r, z], [x, y + r, z], [x, y, z + h]]); return; }
  if (K) return K.dome(x, y, z, r, h, c);
  if (look.snow) c = hex(snowOn(c, 0.6));
  const [cx, by] = proj(x, y, z), p = r * EL; g.beginPath(); g.moveTo(cx - p, by); g.bezierCurveTo(cx - p, by - h * KZ * 1.1, cx + p, by - h * KZ * 1.1, cx + p, by); g.ellipse(cx, by, p, p / 2, 0, 0, Math.PI); g.fillStyle = roundGrad(cx, p, c); g.fill(); g.strokeStyle = 'rgba(15,12,12,.25)'; g.lineWidth = 0.2; g.beginPath(); g.ellipse(cx, by, p, p / 2, 0, 0, Math.PI); g.stroke();
}
// Kruhová lávka se zábradlím kolem pece; čtvercové zábradlí plošiny
function ringW(x, y, z, r) { if (mode !== 'draw') return; if (K) return K.walk(x, y, z, r); const [cx, cy] = proj(x, y, z), p = r * EL; g.beginPath(); g.ellipse(cx, cy, p, p / 2, 0, 0, Math.PI); g.strokeStyle = '#3f3b39'; g.lineWidth = 0.9; g.stroke(); g.beginPath(); g.ellipse(cx, cy - 1.1 * KZ, p, p / 2, 0, 0, Math.PI); g.strokeStyle = 'rgba(105,108,110,.95)'; g.lineWidth = 0.22; g.stroke(); for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; seg([cx + Math.cos(a) * p, cy + Math.sin(a) * p / 2], [cx + Math.cos(a) * p, cy + Math.sin(a) * p / 2 - 1.1 * KZ], 'rgba(105,108,110,.95)', 0.18); } }
function ringRail(x, y, w, z) { if (mode !== 'draw') return; [[x, y + w, x + w, y + w], [x + w, y, x + w, y + w]].forEach(([a, b, c, d]) => { [0.6, 1.2].forEach(h => seg(proj(a, b, z + h), proj(c, d, z + h), '#777b7e', 0.17)); for (let i = 0; i <= 5; i++) { const X = a + (c - a) * i / 5, Y = b + (d - b) * i / 5; seg(proj(X, Y, z), proj(X, Y, z + 1.2), '#777b7e', 0.17); } }); }
// Pánvový vůz na vlečce
function ladle(x, y) { block(x - 1.9, y - 0.9, 3.8, 1.8, 0.6, 0.4, '#3d3a39', '#55504e'); if (K) [-1.2, 1.2].forEach(d => K.wheel(x + d, y, 0.42, 0.42, 1.435)); else if (mode === 'draw') [-1.2, 1.2].forEach(d => { const p = proj(x + d, y + 0.9, 0.5); g.beginPath(); g.ellipse(p[0], p[1], 0.7, 0.8, 0, 0, 6.3); g.fillStyle = '#1d1b1a'; g.fill(); }); cyl(x, y, 1, 1.7, 0.85, 1.25, '#5b504a', { rows: 0.8, top: '#4a413c', hole: '#c9562a' }); }
// Svazek ocelových sochorů podél x
function billets(x, y, w, d, z) { const c = '#7b8791'; block(x, y, w, d, z, 0.8, c, '#9aa7b2', { l: L => { [0.27, 0.54].forEach(b => rect(0, b, L, 0.06, 'rgba(20,24,30,.5)')); [0.18, 0.8].forEach(t => rect(L * t, 0, 0.16, 0.8, '#3d434a')); }, r: L => { for (let a = 0; a < L; a += 0.3) for (let b = 0; b < 0.8; b += 0.27) { rect(a, b, 0.25, 0.22, (a * 10 + b * 7 | 0) % 2 ? '#8996a1' : '#626d77'); } }, t: (W, D) => { for (let b = 0; b < D; b += 0.3) rect(0, b, W, 0.06, 'rgba(25,30,38,.5)'); } }); }
// Plošinový vagon na vlečce
function hand(x, y) { block(x - 4, y - 1.3, 8, 2.6, 0.9, 0.5, '#6b4e38', 'planksH'); if (K) [-2.8, 2.8].forEach(d => K.wheel(x + d, y, 0.46, 0.46, 1.435)); else if (mode === 'draw') [-2.8, 2.8].forEach(d => { const p = proj(x + d, y + 1.2, 0.5); g.beginPath(); g.ellipse(p[0], p[1], 0.75, 0.85, 0, 0, 6.3); g.fillStyle = '#1d1b1a'; g.fill(); }); }

// ---------- obrázky do mezipaměti ----------
// Od každého obrázku se drží jen jedno zvětšení. Při změně přiblížení se chvíli používá starý obrázek; jakmile se zvětšení ustálí,
// překreslí se postupně přesně v bodech obrazovky. Takový obrázek se jen kopíruje bez přepočítávání: je to rychlejší a ostřejší.
const sprites = new Map(), S_CAP = 8, MAX_PX = 7e6, BUDGET = 7, SETTLE = 220;   // největší zvětšení, nejvíc bodů celkem, ms na snímek, za kolik ms je přiblížení ustálené
let px = 0, frame = 0, spent = 0, waiting = false, seenS = 0, seenT = 0;
export function plantFrame() { frame++; spent = 0; waiting = false; if (px > MAX_PX) trim(); }   // volá se na začátku snímku
export const plantsWaiting = () => waiting;
function trim() { for (const [k, s] of [...sprites].sort((a, b) => a[1].used - b[1].used)) { if (px <= MAX_PX || s.used >= frame - 1) break; px -= s.cv.width * s.cv.height; s.cv.width = 0; sprites.delete(k); } }
// V jakém zvětšení má obrázek být: ustálené přiblížení přesně, jinak nechat starý, dokud není moc hrubý nebo moc velký.
function scaleFor(s) {
  const t = performance.now(); if (s !== seenS) { seenS = s; seenT = t; }
  return { S: Math.min(S_CAP, s), calm: t - seenT >= SETTLE };
}
// Vodorovné pruhy obrázku, ve kterých něco je: nad dvorem bývá jen komín a prázdné okolí by se zbytečně kopírovalo.
// Obrázek se třikrát zmenší na polovinu (nic tenkého se neztratí) a hledá se v malém.
let half = null;
function strips(cv) {
  half = half || [0, 1, 2].map(() => document.createElement('canvas')); let a = cv, w = cv.width, h = cv.height;
  for (const c of half) { const W = Math.ceil(w / 2), H = Math.ceil(h / 2); c.width = W; c.height = H; c.getContext('2d', { willReadFrequently: true }).drawImage(a, 0, 0, w, h, 0, 0, w / 2, h / 2); a = c; w = W; h = H; }
  const d = half[2].getContext('2d').getImageData(0, 0, w, h).data, o = [], R = 4;
  for (let y = 0; y < h; y += R) {
    let x0 = w, x1 = -1; for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + R); v++) for (let x = 0; x < w; x++) if (d[(v * w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
    if (x1 < 0) continue;
    const X = Math.max(0, x0 - 1) * 8, Y = y * 8, W = Math.min(cv.width, (x1 + 2) * 8) - X, H = Math.min(cv.height, (y + R) * 8) - Y, l = o[o.length - 1];
    if (l && l[1] + l[3] === Y && Math.abs(l[0] - X) < 24 && Math.abs(l[2] - W) < 24) { const e = Math.max(l[0] + l[2], X + W); l[0] = Math.min(l[0], X); l[2] = e - l[0]; l[3] += H; } else o.push([X, Y, W, H]);
  }
  return o;
}
// key = co je na obrázku, box = [x0, y0, x1, y1] v pixelech mapy, want = zvětšení, fn = kreslení. ctx má počátek na celém bodu obrazovky.
function sprite(ctx, key, box, want, fn) {
  let s = sprites.get(key); const S = want.S;
  if (!s || s.lk !== look.level || (s.S !== S && (want.calm || s.S < S * 0.6 || s.S > S * 2.2))) {
    if (spent > (s ? BUDGET : 40)) { waiting = true; if (!s) return; }   // nový podnik smí snímek zdržet víc, ale ne všechny naráz (dokreslí se v dalším snímku)
    else {
      const t0 = performance.now(), cv = s ? s.cv : document.createElement('canvas'), x0 = Math.floor(box[0] * S), y0 = Math.floor(box[1] * S); if (s) px -= cv.width * cv.height;
      cv.width = Math.ceil(box[2] * S) - x0; cv.height = Math.ceil(box[3] * S) - y0; px += cv.width * cv.height;
      const c = cv.getContext('2d'); patCtx = patCtx || document.createElement('canvas').getContext('2d'); c.setTransform(S, 0, 0, S, -x0, -y0);
      g = c; res = Math.max(4, Math.min(20, Math.round(S * 1.9 / 2) * 2)); hulls = []; mode = 'draw'; fn(); g = null;
      s = { cv, S, x0, y0, lk: look.level, used: frame, parts: strips(cv) }; sprites.set(key, s); spent += performance.now() - t0;
    }
  }
  if (s.S !== S || s.lk !== look.level) waiting = true;   // ještě se dokreslí v přesném zvětšení
  s.used = frame; const k = 1 / s.S; if (s.S !== S) ctx.drawImage(s.cv, s.x0 * k, s.y0 * k, s.cv.width * k, s.cv.height * k);   // jiné zvětšení: vcelku, mezi pruhy by byly vidět švy
  else for (const [x, y, w, h] of s.parts) ctx.drawImage(s.cv, x, y, w, h, (s.x0 + x) * k, (s.y0 + y) * k, w * k, h * k);
}
const twice = fn => { mode = 'shadow'; fn(); castShadows(); mode = 'draw'; fn(); };   // nejdřív stíny všech částí, pak části samotné

// ---------- kouř a pohyb (každý snímek) ----------
const puffs = {};
function puff(col) {
  if (puffs[col]) return puffs[col]; const c = document.createElement('canvas'); c.width = c.height = 48; const t = c.getContext('2d'), s = seed; seed = 23;
  for (let i = 0; i < 9; i++) { const a = i * 0.7, d = i ? rr(5, 10) : 0, x = 24 + Math.cos(a) * d, y = 24 + Math.sin(a) * d, r = i ? rr(8, 13) : 14, gr = t.createRadialGradient(x - r * 0.25, y - r * 0.3, 0, x, y, r); gr.addColorStop(0, 'rgba(' + col + ',.5)'); gr.addColorStop(1, 'rgba(' + col + ',0)'); t.fillStyle = gr; t.fillRect(0, 0, 48, 48); }
  seed = s; return (puffs[col] = c);
}
const WHITE = '240,241,240', GREY = '176,174,170', DARKS = '84,80,78';
function smoke(ctx, x, y, z, now, o = {}) {
  const [cx, cy] = proj(x, y, z), n = o.n || 6, img = puff(o.col || GREY), a0 = ctx.globalAlpha, r0 = o.r || 2, rise = o.rise || 26, sp = o.speed || 0.16, al = o.a === undefined ? 0.8 : o.a; if (al <= 0) return;
  for (let i = 0; i < n; i++) { const q = (now * sp + i / n + (x * 7 % 1)) % 1, r = r0 * (1 + q * 3.2), X = cx + q * q * rise * 0.6 + Math.sin(now * 0.7 + i * 2.1) * q * 2, Y = cy - q * rise - r0 * 0.3; ctx.globalAlpha = a0 * al * Math.min(1, q * 7) * (1 - q) * 1.15; ctx.drawImage(img, X - r * 1.5, Y - r * 1.5, r * 3, r * 3); }
  ctx.globalAlpha = a0;
}
function glow(ctx, x, y, z, r, a, col = '255,140,40') { const [cx, cy] = proj(x, y, z), a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * a; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(puff(col), cx - r * 1.5, cy - r * 1.5, r * 3, r * 3); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = a0; }
// Kolo ve svislé rovině podél x (lanovnice, setrvačník): poloměr r, natočení a
function wheel(x, y, z, r, a, c = '#3c3f44', n = 6) { wallL(x, y, z, () => { g.lineWidth = r * 0.16; g.strokeStyle = c; g.beginPath(); for (let i = 0; i < n / 2; i++) { const q = a + i * 6.2832 / n; g.moveTo(-Math.cos(q) * r, -Math.sin(q) * r); g.lineTo(Math.cos(q) * r, Math.sin(q) * r); } g.stroke(); g.lineWidth = r * 0.22; g.beginPath(); g.arc(0, 0, r * 0.9, 0, 6.3); g.stroke(); g.lineWidth = r * 0.07; g.strokeStyle = '#8f969c'; g.beginPath(); g.arc(0, 0, r * 0.98, 0, 6.3); g.stroke(); g.fillStyle = '#17181a'; g.beginPath(); g.arc(0, 0, r * 0.17, 0, 6.3); g.fill(); }); }

// Kolik je na skladě: 0 až n stupňů (odmocnina, ať je první dodávka hned vidět).
const step = (v, max, n) => K ? (v > 0 ? Math.round(n * Math.min(4, Math.ceil(4 * Math.sqrt(v / max))) / 4) : 0) : v > 0 ? Math.max(1, Math.min(n, Math.ceil(n * Math.sqrt(v / max)))) : 0;
export const hasPlantArt = code => !!PLANTS[code];
// Nakreslí podnik se zadním rohem na poli (ox, oy). m = údaje podniku (sklady, úroveň lv), now = čas v s, s = bodů obrazovky na pixel mapy.
export function drawPlant(ctx, code, ox, oy, m, now, s) {
  const p = PLANTS[code], n = SIZE[code], lv = p.key ? p.key(m) : Math.max(1, Math.min(3, (m && m.lv) || 1)), S = scaleFor(s);   // key = podoba, která nezávisí jen na úrovni (jaderná elektrárna a její staveniště)
  ctx.save(); ctx.translate((ox - oy) * 16, (ox + oy) * 8);
  const t = ctx.getTransform(); ctx.setTransform(t.a, 0, 0, t.d, Math.round(t.e), Math.round(t.f));   // na celé body obrazovky
  sprite(ctx, code + 'L' + lv, [-n * 16 - 2, -p.up, n * 16 + (p.right || 16), n * 16 + 2], S, () => { p.ground(lv); twice(() => p.body(lv)); });
  // zásoby: [klíč, [x, y, šířka, hloubka, výška] v metrech, kreslení]
  if (p.stock) for (const [k, [x, y, w, d, h], fn] of p.stock(m || {}, lv)) sprite(ctx, code + k, [proj(x, y + d)[0] - 3, proj(x, y, h)[1] - 3, proj(x + w, y)[0] + 3 + h * 0.7, proj(x + w, y + d)[1] + 3], S, () => twice(fn));
  if (p.anim) { g = ctx; mode = 'draw'; p.anim(ctx, m || {}, now, lv); g = null; }
  ctx.restore();
}

// Pro 3D modely (lab/): popisy podniků a běh s jinou stavebnicí. build(kit, fn) = co fn nakreslí, postaví se jako tělesa; animate = jen kouř a pohyb v dané velikosti pole; turn = natočení mapy kolem středu podniku v radiánech (stejně jako rotation.y modelu), místa kouře, kol a křídel se otočí s ním.
export const plantOf = code => PLANTS[code];
export { plane, fillShape, rect, wallL, wallR, floor, block, gable, lean, hip, win, wins, gate, cornice, plinth, piers, cyl, cone, beam, truss, lamp, vent, fence, heap };   // pomůcky i pro popisy dep, nádraží a zastávek (lab/models/transport.js)
export function build(kit, fn) { const old = [g, mode, res, seed]; K = kit; g = kit.none; mode = 'draw'; res = kit.res; try { return fn(); } finally { K = null; [g, mode, res, seed] = old; } }
export function animate(ctx, code, m, now, lv, turn = 0) {
  const p = PLANTS[code]; if (!p.anim) return; g = ctx; mode = 'draw';
  if (turn) { const c = SIZE[code] * 6, a = proj(c, c); VIEW = [Math.cos(turn), Math.sin(turn)]; const b = proj(c, c); ctx.save(); ctx.translate(a[0] - b[0], a[1] - b[1]); }
  p.anim(ctx, m, now, lv); if (turn) { VIEW = null; ctx.restore(); } g = null;
}

// ---------- jednotlivé podniky ----------
// up = kolik pixelů nad zadní roh podnik sahá, ground = povrch dvora, body(lv) = stavby, stock = zásoby, anim = pohyb
const PLANTS = {
  // Uhelný důl podle ostravských dolů: zděná strojovna, ocelová těžní věž se vzpěrami, šachetní budova, šikmý most do třídírny.
  [B.COAL]: {
    up: 48, right: 26,
    ground() { yard(3, 'coalDirt'); area(28, 14, 5, 21.4, 'gravel', 0.8); track(30.5, 14, 21.6, 'y'); track(3, 17.6, 15, 'x', 0.6, false); ruts([[2, 33], [12, 33.5], [20, 32], [25, 35]]); puddle(21, 32, 1.5); },
    body(lv) {
      if (lv >= 2) {   // kotelna s komínem
        block(23, 2, 10, 5.5, 0, 5, 'brickD', 'tar', { l: (L, h) => { plinth(L); wins(4, L, 1.6, 1.3, 2.2, { arch: 0.5 }); cornice(L, h - 0.4); }, r: L => wins(2, L, 1.6, 1.3, 2.2, { arch: 0.5 }) });
        stack(31, 3.6, 31, 1.35);
      }
      // strojovna: vysoká okna s oblouky, lizény, sedlová střecha
      const W = (n, L, h) => { plinth(L, 1.1); piers(n, L, h, 0.7, '#8f4a35'); wins(n, L, 1.8, L / n - 1.7, 4.4, { arch: 0.9, nx: 3, ny: 4 }); cornice(L, h - 0.55, '#d3bf9c', 0.55); };
      block(3, 3.5, 11, 10, 0, 7.6, 'brick', null, { l: (L, h) => W(4, L, h), r: (L, h) => { plinth(L, 1.1); wins(1, L, 1.6, 2, 3.4, { from: 0, to: 4, arch: 0.8 }); wins(1, L, 1.6, 2, 3.4, { from: 6, to: 10, arch: 0.8 }); rect(4.2, 5, 1.6, 1.6, '#171513'); cornice(L, h - 0.55, '#d3bf9c', 0.55); } });
      gable(3, 3.5, 11, 10, 7.6, 3.4, 'x', 'tar', 'brick', { gable: D => { win(D / 2 - 0.7, 0.7, 1.4, 1.5, { arch: 0.7 }); } });
      vent(6, 8.5, 10.7, 0.5); vent(10, 8.5, 10.7, 0.5);
      // šachetní budova
      block(18.5, 5.5, 9, 9, 0, 8, 'brick', 'tar', { l: (L, h) => { plinth(L); piers(3, L, h, 0.6, '#8f4a35'); gate(3.3, 0, 2.6, 3.6, '#4b5257'); wins(3, L, 4.6, 1.6, 2, {}); cornice(L, h - 0.4); }, r: (L, h) => { plinth(L); piers(3, L, h, 0.6, '#8f4a35'); wins(3, L, 1.6, 1.5, 5, { ny: 5 }); cornice(L, h - 0.4); }, t: (w, d) => { rect(0, d - 0.5, w, 0.5, 'rgba(255,240,220,.3)'); rect(w - 0.5, 0, 0.5, d, 'rgba(255,240,220,.25)'); } });
      // těžní věž: čtyři nohy s příhradami, vzpěry ke strojovně, plošina kladek
      const c = '#6c6f70', q = [[20.4, 7.8], [25.2, 7.8], [25.2, 12.2], [20.4, 12.2]], t = [[21.6, 8.4], [24, 8.4], [24, 11.6], [21.6, 11.6]], Z = 24;
      [[0, 1], [0, 3]].forEach(([a, b]) => truss([...q[a], 8], [...t[a], Z], [...q[b], 8], [...t[b], Z], 5, c, 0.26));
      [8.6, 11.4].forEach(y => truss([15.6, y, 0], [21.4, y, Z - 1], [17, y, 0], [22.4, y, Z - 1], 8, c, 0.36));
      [[3, 2], [1, 2]].forEach(([a, b]) => truss([...q[a], 8], [...t[a], Z], [...q[b], 8], [...t[b], Z], 5, c, 0.32));
      block(20.6, 7.8, 4.6, 4.6, Z, 0.4, '#55585a', '#7b7f80');
      if (mode === 'draw') [[20.6, 12.4, 25.2, 12.4], [25.2, 7.8, 25.2, 12.4]].forEach(([a, b, e, f]) => { [0.7, 1.4].forEach(h => seg(proj(a, b, Z + h), proj(e, f, Z + h), '#6c6f70', 0.18)); for (let i = 0; i <= 3; i++) { const X = a + (e - a) * i / 3, Y = b + (f - b) * i / 3; seg(proj(X, Y, Z), proj(X, Y, Z + 1.4), '#6c6f70', 0.18); } });
      // šikmý most do třídírny a třídírna na sloupech nad kolejí
      if (mode === 'draw') { [[28, 16.5], [29.8, 16.5]].forEach(([x, y]) => beam([x, y, 0], [x, y, 5.6], '#77736a', 0.35)); }
      gallery([28.9, 13.4, 5.6], [28.9, 20.6, 8.2], 2.2, 2.2, 'sheet');
      [[27.4, 21], [33.4, 21], [27.4, 28], [33.4, 28]].forEach(([x, y]) => block(x - 0.35, y - 0.35, 0.7, 0.7, 0, 4.6, 'concrete'));
      block(26.6, 20.2, 7.6, 8.6, 4.6, 6.2, 'sheet', null, { l: (L, h) => { wins(3, L, 2.6, 1.6, 1.8, { sur: null, nx: 3 }); rect(0, 0, L, 0.35, '#4b5257'); stain(0, 0, L, 2.4); }, r: (L, h) => { wins(4, L, 2.6, 1.4, 1.8, { sur: null }); rect(0, 0, L, 0.35, '#4b5257'); stain(0, 0, L, 2.4); } });
      gable(26.6, 20.2, 7.6, 8.6, 10.8, 1.9, 'y', 'sheetR', 'sheet', { ov: 0.4, e: 0.3 });
      if (lv >= 3) [21.4, 27].forEach(y => { cyl(22.6, y, 0, 9.5, 2.4, 2.4, '#b0ada3', { rows: 1.2, top: '#8f8c84' }); cone(22.6, y, 9.5, 1.6, 2.6, '#7d5a4b', { ribs: 7 }); });   // zásobníky
      tub(6, 17.6, COAL); tub(7.8, 17.6, COAL); tub(9.6, 17.6, null);
      lamp(20, 17); fence(1.4, 34.8, 24, 'x', { mesh: 1 }); fence(34.8, 1.4, 12, 'y', { mesh: 1 });
    },
    stock: m => { const n = step(m.coal, 300, 8), r = 2.6 + n * 0.5; return n ? [['c' + n, [10.5 - r, 25.8 - r, 2 * r, 2 * r, r * 0.75], () => heap(10.5, 25.8, r * 1.1, r, r * 0.68, COAL, 0.5, 5)]] : []; },
    anim(ctx, m, now, lv) {
      const run = m.reserve > 0 && !(m.coal >= 300) ? 1 : 0, a = now * 2.2 * run;
      [9.2, 10.9].forEach((y, i) => { seg(proj(23.6, y, 26.4), proj(14, y, 6), 'rgba(25,25,28,.75)', 0.22); wheel(22.8, y, 26, 2, i ? a : -a, '#3b3e42', 8); });
      vault(20.4, 7.6, 5, 5, 24.4, 28.2, 1.3);   // oblouková stříška nad koly
      if (lv >= 2) smoke(ctx, 31, 3.6, 31, now, { col: GREY, a: run ? 0.8 : 0.25, r: 2.2 });
    },
  },
  // Rudný důl podle příbramských dolů Vojtěch a Ševčiny: patrová šachetní budova z lomového kamene s červeným cihelným nárožím, nahoře železná věž s koly pod obloukovou stříškou.
  [B.IRON]: {
    up: 44, right: 12,
    ground() { yard(3, 'redDirt'); track(8, 22, 18, 'x', 0.7); track(3, 32, 26, 'x', 0.7, false); ruts([[3, 28], [12, 28.5], [22, 29], [34, 33]]); puddle(6, 26, 1.4); },
    body(lv) {
      if (lv >= 3) stack(32.5, 4, 24, 1.1);
      bush(2.4, 12.4, 0.8);
      // strojovna s parním strojem
      block(21, 5, 12, 9, 0, 5.8, 'plaster', null, { l: (L, h) => { plinth(L, 1, '#8f8779'); wins(4, L, 1.8, 1.3, 2.8, { arch: 0.6, ny: 3, sur: '#a2563f' }); cornice(L, h - 0.45, '#a2563f', 0.3); }, r: (L, h) => { plinth(L, 1, '#8f8779'); gate(1, 0, 2.2, 3.2, '#4d5a4a', { arch: 0.7, sur: '#a2563f' }); wins(2, L, 1.8, 1.3, 2.8, { from: 4, arch: 0.6, ny: 3, sur: '#a2563f' }); cornice(L, h - 0.45, '#a2563f', 0.3); } });
      gable(21, 5, 12, 9, 5.8, 3.6, 'x', 'tiles', 'plaster', { gable: D => win(D / 2 - 0.6, 0.8, 1.2, 1.3, { arch: 0.5, sur: '#a2563f' }) });
      stackS(30, 7.5, 7, 6.5);
      // šachetní budova: tři patra z lomového kamene, nároží a šambrány z červených cihel, nahoře atika a železná věž s koly
      const RB = '#a4503f', o3 = { sur: RB, arch: 0.45, nx: 2, ny: 3, frame: '#d8cfae', sill: RB, edge: 0.3 };
      const fl = (L, h) => { plinth(L, 0.8, '#8d877b'); [4.6, 8.8].forEach(b => { rect(0, b, L, 0.45, RB); rect(0, b, L, 0.12, 'rgba(0,0,0,.3)'); }); [0, L - 1.1].forEach(a => { rect(a, 0, 1.1, h, paint('brick')); }); rect(1.1, 0, 0.14, h, 'rgba(0,0,0,.25)'); };
      block(9, 6, 11, 11, 0, 13, 'stone', 'tar', { l: (L, h) => { fl(L, h); gate(4.1, 0, 2.8, 3.5, '#7a3d2c', { sur: '#d8cfae', arch: 0.5 }); wins(1, L, 1.4, 1.4, 2.1, { ...o3, from: 1.2, to: 4 }); wins(1, L, 1.4, 1.4, 2.1, { ...o3, from: 7, to: 9.8 }); [5.5, 9.7].forEach(b => wins(3, L, b, 1.4, 2.3, { ...o3, from: 1.2, to: 9.8 })); rect(3.4, 4.75, 4.2, 0.6, '#e6dfc2'); rect(3.9, 4.95, 3.2, 0.2, '#4a4338'); rect(0, h - 0.7, L, 0.7, RB); rect(0, 0, L, h, dim(fL)); }, r: (L, h) => { fl(L, h); [1.4, 5.5, 9.7].forEach(b => wins(3, L, b, 1.3, 2.2, { ...o3, from: 1.2, to: 9.8 })); rect(0, h - 0.7, L, 0.7, RB); rect(0, 0, L, h, dim(0.86)); } });
      [[9, 16.4, 11, 0.6], [19.4, 6, 0.6, 11]].forEach(([x, y, w, d]) => block(x, y, w, d, 13, 0.9, '#d9cfae', '#e6dfc2')); [[9, 16], [19, 16], [19, 6]].forEach(([x, y]) => block(x, y, 1, 1, 13, 1.7, 'brick', '#d9cfae'));
      const c = '#4b4a49'; [[12, 9, 17, 9], [12, 9, 12, 14], [12, 14, 17, 14], [17, 9, 17, 14]].forEach(([a, b, e, f]) => truss([a, b, 13], [a, b, 20.4], [e, f, 13], [e, f, 20.4], 3, c, 0.28)); block(11.4, 8.4, 6.2, 6.2, 20.4, 0.4, c, '#6a6866'); ringRail(11.4, 8.4, 6.2, 20.8);
      gallery([9, 21.8, 2.6], [26, 21.8, 2.6], 1.4, 0.001, 'planksH', 'planksH');   // vyvážecí most
      if (mode === 'draw') for (let x = 10; x < 26; x += 3) { beam([x, 21.2, 0], [x, 21.4, 2.5], '#6b4e34', 0.3); beam([x, 22.8, 0], [x, 22.4, 2.5], '#6b4e34', 0.3); beam([x, 22.8, 0], [x + 1.6, 22.4, 2.5], '#5a412b', 0.2); }
      beam([9, 22.5, 3.5], [26, 22.5, 3.5], '#6b4e34', 0.14);
      if (lv >= 2) { block(2.2, 13.4, 5.8, 4.4, 0, 3.4, 'stone', null, { l: L => { gate(0.8, 0, 1.8, 2.5, '#5a3f2c', { sur: '#a4503f' }); win(3.7, 1.1, 1.1, 1.3, { sur: '#a4503f' }); }, r: L => win(L / 2 - 0.6, 1.1, 1.2, 1.3, { sur: '#a4503f' }) }); gable(2.2, 13.4, 5.8, 4.4, 3.4, 2, 'x', 'slate', 'stone', { ov: 0.4 }); block(3.4, 14, 0.8, 0.8, 4.6, 2.6, 'brick', '#3a302c'); }   // kovárna
      else { block(3.2, 14, 4.2, 3, 0, 2.6, 'planksG', null, { l: L => gate(1.2, 0, 1.4, 2, '#4f463c', { sur: null }) }); lean(3.2, 14, 4.2, 3, 2.6, 1, 'y', 'tar', 'planksG', 0.3); }
      logs(3, 19, 4, 2.6, 2, 0.22); fence(1.4, 34.6, 19, 'x', { c: '#7f6b52' }); lamp(20.5, 19); bush(33.6, 17, 0.9);
      tub(12, 32, ORE); tub(13.8, 32, ORE); tub(15.6, 32, null);
    },
    stock: m => { const n = step(m.ore, 300, 8), r = 2.4 + n * 0.5; return n ? [['o' + n, [28 - r, 26 - r, 2 * r, 2 * r, r * 0.75], () => heap(28, 26, r * 1.05, r, r * 0.68, ORE, 0.5, 9)]] : []; },
    anim(ctx, m, now, lv) {
      const run = m.ore < 300 ? 1 : 0, a = now * 2 * run;
      wheel(14.4, 10.2, 22.9, 1.7, a, '#33312f', 6); wheel(14.4, 12.8, 22.9, 1.7, -a, '#33312f', 6); vault(11.7, 8.7, 5.6, 5.6, 20.8, 24.8, 1.6);
      const t = run ? (now * 0.05) % 1 : 0.3, x = t < 0.5 ? 10 + t * 30 : 25 - (t - 0.5) * 30; g.save(); g.translate(0, -2.6 * KZ); tub(x, 21.8, t < 0.5 ? ORE : null); g.restore();
      if (m && lv >= 1) smoke(ctx, 30, 7.5, 13.5, now, { col: WHITE, a: 0.55 * run, r: 1.1, rise: 15, n: 5 });
      if (lv >= 3) smoke(ctx, 32.5, 4, 24, now, { a: 0.8 * run });
    },
  },
  // Kamenolom: jámová stěna ve třech etážích, kolejiště s vozíky, derikový jeřáb, dřevěná drtírna s dopravníkem.
  [B.QUARRY]: {
    up: 26, right: 8,
    ground() { yard(3, 'gravel', { pad: 0.5 }); track(13, 24.4, 13, 'x', 0.7, false); ruts([[17, 35], [18, 29], [20, 24], [26, 19], [33, 17]], 1.7); puddle(20, 21, 1.6); },
    body(lv) {
      if (mode === 'shadow') { hull([[1, 1, 0], [34.5, 1, 0], [34.5, 6, 0], [1, 6, 0], [1, 1, 11], [23, 1, 11], [34.5, 1, 4.6], [34.5, 6, 4.6]]); hull([[6, 6, 0], [9.6, 19.8, 0], [6, 6, 9], [9.6, 19.8, 4]]); }
      else {   // skála klesá od rohu do stran, před ní nižší etáž
        const top = (x, y, w, d, h, sd) => rock(x, y, w, d, h, sd, h > 6 ? 'grass' : 'gravel');
        top(1, 1, 22, 5, 11, 41); ledge(); top(23, 1.3, 6.5, 4.6, 8, 42); top(29.5, 1.6, 5, 4.2, 4.6, 40);
        top(1, 6, 4.8, 12, 9.6, 47); top(1.2, 18, 4.4, 6.5, 6.6, 48); top(1.4, 24.5, 4, 4.6, 3.6, 46);
        top(5.8, 6, 20, 4.4, 5.8, 43); top(25.8, 5.9, 6.4, 3.6, 3, 44); top(5.8, 10.4, 3.8, 9.4, 4.4, 49); top(5.6, 19.8, 3.4, 4, 2.2, 45);
      }
      // závěsný (derikový) jeřáb: stožár s kotvami
      const c = '#8a6a3a'; block(25, 14.6, 2.4, 2.4, 0, 0.7, 'concrete'); truss([25.8, 15.8, 0.7], [26.05, 15.8, 14], [26.8, 15.8, 0.7], [26.45, 15.8, 14], 8, c, 0.24);
      if (mode === 'draw') [[34, 13.6, 0], [31, 26, 0], [15, 13, 0]].forEach(p => seg(proj(26.2, 15.8, 14), proj(...p), 'rgba(40,40,42,.55)', 0.18));
      block(28.6, 14.6, 3.4, 2.8, 0, 2.6, 'planksG', null, { l: L => win(1, 1, 1.4, 1, { sur: null }), r: L => gate(0.6, 0, 1.4, 2, '#4f463c', { sur: null }) }); gable(28.6, 14.6, 3.4, 2.8, 2.6, 1.1, 'x', 'sheetR', 'planksG', { ov: 0.3, e: 0.3 });   // bouda s vrátkem
      if (lv >= 2) { block(28.4, 18.8, 5.4, 4, 0, 3.4, 'brick', null, { l: L => wins(2, L, 1.1, 1.1, 1.4), r: L => gate(1, 0, 2, 2.6, '#4b5257') }); lean(28.4, 18.8, 5.4, 4, 3.4, 1.2, 'y', 'tar', 'brick', 0.35); stackS(32.6, 19.6, 4, 5); }   // kompresorovna
      // drtírna s násypkou nahoře a dopravníkem
      block(8.6, 26.6, 7.6, 6.4, 0, 2.2, 'stone', 'gravel'); block(8.9, 26.9, 7, 5.8, 2.2, 7.4, 'planksG', null, { l: (L, h) => { gate(0.8, 0, 2.4, 2.6, '#37302a', { open: 1, sur: null }); wins(2, L, 4.6, 1.2, 1.4, { sur: '#4c443a' }); rect(0, 3.4, L, 0.25, 'rgba(0,0,0,.35)'); }, r: (L, h) => { wins(2, L, 4.6, 1.2, 1.4, { sur: '#4c443a' }); wins(2, L, 1, 1.2, 1.4, { sur: '#4c443a' }); rect(0, 3.4, L, 0.25, 'rgba(0,0,0,.35)'); } });
      gable(8.9, 26.9, 7, 5.8, 9.6, 2.4, 'x', 'sheetR', 'planksG', { ov: 0.4, e: 0.4, gable: D => win(D / 2 - 0.5, 0.4, 1, 1, { sur: null }) });
      if (lv >= 3) { block(9.6, 21.2, 4.6, 4.6, 2.6, 5.4, 'sheet', 'sheetR'); [[10, 25.6], [13.8, 25.6], [13.8, 21.6]].forEach(([x, y]) => beam([x, y, 0], [x, y, 2.8], '#62676b', 0.4)); }   // zásobník drtě
      truss([15.9, 29.6, 3.2], [22.8, 29.6, 6.4], [15.9, 29.6, 4], [22.8, 29.6, 7.2], 6, '#6a6f73', 0.18); truss([15.9, 31, 3.2], [22.8, 31, 6.4], [15.9, 31, 4], [22.8, 31, 7.2], 6, '#6a6f73', 0.22); beam([21, 29.6, 0], [21.6, 29.6, 5.8], '#62676b', 0.25); beam([21, 31, 0], [21.6, 31, 5.8], '#62676b', 0.25);
      plane([15.9, 29.6, 4], [0.907, 0, 0.421], [0, 1, 0], () => { if (K) K.face([[0, 0], [7.6, 0], [7.6, 1.4], [0, 1.4]], g, '#3a3937'); rect(0, 0, 7.6, 1.4, '#3a3937'); });
      tub(16, 24.4, STONE); tub(17.8, 24.4, STONE); tub(22, 24.4, null); stones(22, 14.4, 9); lamp(18.2, 32.6);
    },
    stock: m => { const n = step(m.stone, 300, 8), r = 2.4 + n * 0.5; return n ? [['k' + n, [25.6 - r * 1.2, 29.6 - r, 2.4 * r, 2 * r, r * 0.75], () => heap(25.6, 29.6, r * 1.1, Math.min(r, 5.4), r * 0.66, STONE, 0.6, 11)]] : []; },
    anim(ctx, m, now) {
      const w = m.stone < 300 ? 1 : 0, a = 0.9 + Math.sin(now * 0.25) * 0.55 * w, L = 8.5, tx = 26.2 - Math.cos(a) * L * 0.75, ty = 16 + Math.sin(a) * L * 0.6, z = 5.4 + Math.sin(now * 0.5) * 1.6 * w;   // rameno se otáčí nad etáží
      truss([26.2, 15.9, 1.6], [tx, ty, 11.5], [26.2, 15.9, 2.3], [tx, ty, 12], 7, '#9a7742', 0.2); seg(proj(26.2, 15.8, 14), proj(tx, ty, 12), 'rgba(35,35,38,.8)', 0.2); seg(proj(tx, ty, 11.6), proj(tx, ty, z), 'rgba(35,35,38,.9)', 0.2);
      block(tx - 0.8, ty - 0.6, 1.6, 1.2, z - 1.2, 1.2, '#a09d92', '#c2bfb3');
    },
  },
  // Lesní těžba: roubená hájovna s kamennou podezdívkou a šindelem, kůlna na dříví, skládka klád, pařezy.
  [B.LUMBER]: {
    up: 14, right: 8,
    ground() { area(3, 15.4, 30, 3, 'dirt', 0.75); area(14, 18, 9, 15.5, 'dirt', 0.6); ruts([[2, 17], [12, 16.6], [22, 17.2], [34, 16.6]]); ruts([[18, 18], [19, 26], [18.4, 35]]); area(20, 20, 13, 12.5, 'dirt', 0.5); },
    body(lv) {
      // hájovna 10 × 7 m
      const lg = (L, h) => { for (let b = 0; b < h; b += 0.42) rect(0, b, L, 0.09, 'rgba(225,215,190,.75)'); rect(0, 0, 0.35, h, 'rgba(60,38,20,.5)'); rect(L - 0.35, 0, 0.35, h, 'rgba(60,38,20,.5)'); };
      const wo = { sur: '#e9e4d6', nx: 2, ny: 2, sill: '#6b4a2e' };
      block(3.5, 4, 11, 7.4, 0, 0.9, 'stone'); block(3.7, 4.2, 10.6, 7, 0.9, 2.7, 'planksH', null, { l: (L, h) => { lg(L, h); wins(2, L, 0.8, 1.1, 1.2, { ...wo, to: 5.4 }); gate(6.2, -0.1, 1.2, 2.2, '#3f5a44', { sur: '#e9e4d6' }); win(8.6, 0.8, 1.1, 1.2, wo); }, r: (L, h) => { lg(L, h); wins(2, L, 0.8, 1.1, 1.2, wo); } });
      gable(3.7, 4.2, 10.6, 7, 3.6, 4.4, 'x', 'shingle', 'planksV', { ov: 0.9, e: 0.8, gable: D => { win(D / 2 - 0.5, 0.9, 1, 1.1, wo); win(D / 2 - 1.9, 0.5, 0.6, 0.6, wo); win(D / 2 + 1.3, 0.5, 0.6, 0.6, wo); } });
      block(8.4, 6.6, 0.9, 0.9, 6.6, 2.7, 'brick', '#3a302c'); block(9.6, 11.4, 1.8, 1, 0, 0.5, 'stone');
      // kůlna na palivo: otevřená, uvnitř polena
      const shed = (x, y, w, d) => { block(x, y, w, 0.3, 0, 2.8, 'planksG'); logsEnd(x + 0.4, y + d - 1.4, w - 0.8, 2.1); [[x, y + d], [x + w / 2, y + d], [x + w, y + d], [x + w, y]].forEach(([a, b]) => beam([a, b, 0], [a, b, 2.7], '#6b4e34', 0.3)); gable(x, y, w, d, 2.7, 1.8, 'x', 'planksG', 'planksV', { ov: 0.6 }); };
      shed(19.5, 4.5, 7, 4.4); if (lv >= 2) shed(4, 24.6, 6.4, 4.2);
      if (lv >= 3) {   // nakládací jeřáb z kulatiny
        [[27, 13.5], [30.6, 13.5], [28.8, 10]].forEach(([x, y]) => beam([x, y, 0], [28.8, 12.2, 10.4], '#8a6440', 0.4)); beam([28.8, 12.2, 9.2], [23.6, 18.6, 11], '#8a6440', 0.42); if (mode === 'draw') { seg(proj(23.6, 18.6, 11), proj(23.6, 18.6, 3.4), '#2d2d30', 0.2); seg(proj(28.8, 12.2, 10.4), proj(23.6, 18.6, 11), '#2d2d30', 0.18); } beam([21.2, 18.6, 3], [26, 18.6, 3], '#a37a4c', 0.7);
      }
      // žebřiňák, kozy na řezání, špalek, pařezy
      cart(28.6, 5.2); beam([16, 13, 0], [16.8, 13.8, 1.3], '#7a5838', 0.2); beam([16.8, 13, 0], [16, 13.8, 1.3], '#7a5838', 0.2); beam([18.2, 13, 0], [19, 13.8, 1.3], '#7a5838', 0.2); beam([19, 13, 0], [18.2, 13.8, 1.3], '#7a5838', 0.2); beam([15.4, 13.4, 1], [19.8, 13.4, 1], '#a37a4c', 0.45);
      [[3, 21], [5.4, 33], [9, 32.4], [32.4, 21], [12.6, 21.4], [2.6, 14.2]].forEach(([x, y], i) => cyl(x, y, 0, 0.55, 0.5 + (i % 2) * 0.12, 0.42, '#6f5137', { top: '#cda56b' }));
      bush(33, 2.8, 1.2); bush(33.6, 33.6, 1); fence(2.4, 12.8, 5.4, 'x', { h: 1.1, c: '#9a8262' });
    },
    stock: m => { const n = step(m.wood, 100, 8), a = Math.min(5, n), b = Math.max(0, n - 3); return [...(n ? [['w' + a, [20.4, 20.6, 12.4, 5.4, a * 0.9], () => logs(20.8, 20.9, 11.2, 4.8, a)]] : []), ...(b ? [['v' + b, [20.4, 27.4, 12.4, 5.4, b * 0.9], () => logs(20.8, 27.7, 11.2, 4.8, b)]] : [])]; },
    anim(ctx, m, now) { if (m.wood > 0) smoke(ctx, 8.8, 7, 9.4, now, { col: WHITE, a: 0.55, r: 0.9, rise: 14, n: 5, speed: 0.13 }); },
  },
  // Pila: prkenná hala na kamenné podezdívce s gatrem, zděná kotelna s parním strojem a plechovým komínem, odsávání pilin, sklad řeziva.
  [B.SAWMILL]: {
    up: 34, right: 12,
    ground() { yard(4, 'dirt'); area(3, 22, 21, 23, 'gravel', 0.35); track(13.4, 19.4, 9, 'y', 0.9, false); ruts([[25, 21], [25.4, 32], [24.6, 47]]); ruts([[26, 25], [36, 24.4], [47, 25]]); area(33.4, 17.5, 6, 5, '#d8b878', 0.8); },
    body(lv) {
      if (lv >= 3) stack(43.4, 4, 24, 1.05);
      // kotelna
      block(33, 5, 8.4, 9, 0, 5.2, 'brick', null, { l: (L, h) => { plinth(L); gate(0.9, 0, 2.2, 3, '#4b3a2a', { arch: 0.6 }); wins(2, L, 1.5, 1.3, 2.4, { from: 3.6, arch: 0.6, ny: 3 }); cornice(L, h - 0.4); }, r: (L, h) => { plinth(L); wins(3, L, 1.5, 1.3, 2.4, { arch: 0.6, ny: 3 }); cornice(L, h - 0.4); } });
      gable(33, 5, 8.4, 9, 5.2, 2.6, 'y', 'tilesD', 'brick', { gable: D => win(D / 2 - 0.6, 0.5, 1.2, 1.2, { arch: 0.6 }) });
      stackS(37.2, 8, 7, 11, 0.6); if (mode === 'draw') [[33.4, 14, 5.2], [41, 13.6, 5.2], [41, 5.4, 5.2]].forEach(p => seg(proj(37.2, 8, 16), proj(...p), 'rgba(40,40,42,.5)', 0.13));
      // hala 27 × 13 m
      const bv = (L, h) => { rect(0, h - 0.35, L, 0.35, '#5a4028'); rect(0, 0, L, 0.3, '#5a4028'); };
      block(4.6, 4.6, 26.8, 13.8, 0, 1, 'stone'); block(5, 5, 26, 13, 1, 5.6, 'planksV', null, { l: (L, h) => { bv(L, h); gate(6.4, -1, 4.6, 5, '#000', { open: 1, sur: '#5a4028' }); wins(4, L, 2.2, 2.4, 1.9, { from: 11.8, nx: 4, sur: '#5a4028', sill: '#5a4028' }); wins(2, L, 2.2, 1.8, 1.9, { to: 6, nx: 3, sur: '#5a4028', sill: '#5a4028' }); }, r: (L, h) => { bv(L, h); gate(1.2, -1, 3, 4, '#6b4b30', { sur: '#5a4028' }); wins(3, L, 2.2, 1.7, 1.9, { from: 4.8, nx: 3, sur: '#5a4028', sill: '#5a4028' }); } });
      if (mode === 'draw') {   // gatr a kláda na vozíku ve vratech
        wallL(12.6, 16.4, 0, () => { g.strokeStyle = '#59636a'; g.lineWidth = 0.35; g.strokeRect(0.4, 0.4, 2.6, 3); for (let i = 1; i < 6; i++) rect(0.4 + i * 0.43, 0.6, 0.09, 2.7, '#aab3b8'); }); }
      block(12.4, 18.8, 2, 6.4, 0.3, 0.4, '#5d5349', '#75695c'); beam([13.4, 17, 1.2], [13.4, 25.6, 1.2], '#8a6038', 1); if (mode === 'draw') wallL(13.4, 25.7, 1.2, () => { [['#6b4a2c', 0.52], ['#d3ab72', 0.44], ['#b98d56', 0.25]].forEach(([c, q]) => { g.beginPath(); g.arc(0, 0, q, 0, 6.3); g.fillStyle = c; g.fill(); }); });
      gable(5, 5, 26, 13, 6.6, 4.8, 'x', 'tiles', 'planksV', { ov: 1, e: 0.9, gable: D => { wins(3, D, 0.6, 1.3, 1.6, { from: 3, to: D - 3, sur: '#5a4028', sill: null }); }, roof: (L, h) => { [6, 13, 20].forEach(a => { rect(a, h * 0.32, 2.6, 1.8, '#4a4038'); rect(a + 0.2, h * 0.32 + 0.2, 2.2, 1.4, '#8fa7b2'); rect(a + 1.2, h * 0.32 + 0.2, 0.15, 1.4, '#4a4038'); }); } });
      block(11, 10.3, 14, 2.4, 11, 1.1, 'planksG', null, { l: L => { for (let a = 0.4; a < L; a += 0.8) rect(a, 0.2, 0.5, 0.7, 'rgba(20,16,12,.65)'); } }); gable(11, 10.3, 14, 2.4, 12.1, 0.8, 'x', 'tiles', 'planksG', { ov: 0.4, e: 0.4 });   // větrací nástavba na hřebeni
      if (lv >= 2) { block(17.6, 18.6, 12, 4, 0, 3.4, 'planksV', null, { l: L => { gate(1.6, 0, 2.6, 2.8, '#6b4b30', { sur: '#5a4028' }); wins(3, L, 1.2, 1.4, 1.3, { from: 5, sur: '#5a4028', sill: null }); } }); lean(17.6, 18.6, 12, 4, 3.4, 2, 'y', 'tar', 'planksV', 0.4); }   // přístavek truhlárny
      // odsávání pilin: potrubí a zásobník na nohách
      pipe([[31, 12, 7.6], [35.4, 17.6, 9.4]], '#7d868b', 0.55); [[33.9, 18.3], [36.9, 18.3], [36.9, 21.3], [33.9, 21.3]].forEach(([x, y]) => beam([x, y, 0], [x, y, 4], '#6b4e34', 0.35)); block(33.7, 18.1, 3.4, 3.4, 3.8, 3.4, 'planksV', null); hip(33.7, 18.1, 3.4, 3.4, 7.2, 1.2, 'sheetR', 0.3, 0); cone(35.4, 17.8, 8.2, 1.6, 0.9, '#8b9398'); heap(35.4, 21, 2, 1.7, 1.2, SAND, 0.25, 4);
      fence(1.6, 46.6, 20, 'x', { c: '#8d7a60' }); lamp(24, 23.5); lamp(43, 24);
    },
    stock: m => {
      const n = step(m.wood, 200, 9), a = Math.min(6, n), b = Math.max(0, n - 3), k = step(m.planks, 300, 9), o = [];
      if (a) o.push(['w' + a, [3, 28, 17.4, 7, a * 0.9], () => logs(3.4, 28.4, 16, 6, a)]);
      if (b) o.push(['v' + b, [3, 37, 17.4, 7, b * 0.9], () => logs(3.4, 37.4, 16, 6, b)]);
      if (k) o.push(['p' + k, [27, 27, 20, 19, 5], () => { for (let i = 0; i < k; i++) { const x = 27.4 + (i % 3) * 6.4, y = 27.4 + Math.floor(i / 3) * 6; lumber(x, y, 5.2, 4, 2.4 + (i * 7 % 3) * 0.5, i + 1); if (i < 6) lean(x, y, 5.2, 4, 3 + (i * 7 % 3) * 0.5, 0.6, 'y', 'planksG', null, 0.35); } }]);
      return o;
    },
    anim(ctx, m, now, lv) { const w = m.wood > 0 ? 1 : 0.3; smoke(ctx, 37.2, 8, 18, now, { a: 0.8 * w, r: 1.4, rise: 22 }); if (lv >= 3) smoke(ctx, 43.4, 4, 24, now, { a: 0.8 * w, r: 1.8 }); },
  },
  // Statek: omítnuté stavení se štítem do dvora, stodola se zděnými pilíři a prkennou výplní, pole v pruzích, hnojiště, studna; od 2. úrovně silo.
  [B.FARM]: {
    up: 16, right: 10,
    ground() { area(12, 12, 22, 11, 'dirt', 0.9); area(21, 22, 13, 12.5, 'dirt', 0.8); ruts([[34, 17], [24, 17], [16, 16]]); ruts([[22, 34.6], [23, 24], [26, 18]]); puddle(18, 20, 1.3); },
    body(lv) {
      // stodola 19 × 9 m
      const pil = (L, h, n) => { for (let i = 0; i <= n; i++) { const a = Math.min(L - 1, Math.max(0, L * i / n - 0.5)); rect(a, 0, 1, h, paint('plaster')); rect(a + 1, 0, 0.12, h, 'rgba(0,0,0,.3)'); } rect(0, h - 0.4, L, 0.4, paint('plaster')); };
      block(14, 2.4, 19, 9, 0, 5, 'planksV', null, { l: (L, h) => { plinth(L, 0.6, '#9a9284'); pil(L, h, 4); gate(5.9, 0, 3.4, 4.2, '#6a4a30', { sur: null }); gate(9.7, 0, 3.4, 4.2, '#6a4a30', { sur: null }); rect(0, 0, L, h, dim(fL)); }, r: (L, h) => { plinth(L, 0.6, '#9a9284'); pil(L, h, 2); rect(0, 0, L, h, dim(fR)); } });
      gable(14, 2.4, 19, 9, 5, 4.9, 'x', 'tiles', 'planksV', { ov: 0.8, e: 0.6, gable: D => { win(D / 2 - 0.5, 1.4, 1, 1.2, { sur: '#5a4028', sill: null }); rect(0, 0, D, 0.25, '#5a4028'); }, roof: (L, h) => { [4.5, 14].forEach(a => { rect(a, h * 0.35, 0.9, 0.7, 'rgba(20,10,8,.6)'); }); } });
      if (lv >= 2) { cyl(30.4, 14, 0, 10.5, 1.9, 1.9, '#b9b3a4', { rows: 0.9, joints: 7 }); cone(30.4, 14, 10.5, 1.7, 2.15, '#7f5344', { ribs: 8 }); beam([28.7, 14.9, 0], [28.7, 14.9, 10.5], '#5d5f61', 0.14); }   // silo
      // obytné stavení 8 × 15 m, štít do návsi
      const w2 = { sur: '#f6f1e4', nx: 2, ny: 2, sill: '#b9ad95' };
      block(2.6, 2.8, 8, 14.6, 0, 3.6, 'white', null, { l: (L, h) => { plinth(L, 0.7, '#8d8576'); wins(3, L, 1.2, 1.1, 1.5, w2); rect(0, h - 0.3, L, 0.3, '#c9b48c'); }, r: (L, h) => { plinth(L, 0.7, '#8d8576'); wins(2, L, 1.2, 1.1, 1.5, { ...w2, to: 5.6 }); gate(6.4, 0, 1.3, 2.3, '#4b6a4f', { sur: '#d9cdb0' }); wins(3, L, 1.2, 1.1, 1.5, { ...w2, from: 8 }); rect(0, h - 0.3, L, 0.3, '#c9b48c'); } });
      gable(2.6, 2.8, 8, 14.6, 3.6, 4.3, 'y', 'tiles', 'white', { ov: 0.6, e: 0.3, verge: '#d9cdb0', gable: D => { wins(2, D, 0.8, 1, 1.3, { ...w2, from: 1.8, to: D - 1.8 }); g.beginPath(); g.arc(D / 2, 3, 0.4, 0, 6.3); g.fillStyle = '#3f4d57'; g.fill(); rect(1, 0, D - 2, 0.2, '#c9b48c'); } });
      block(5.6, 6.4, 1, 1, 6.6, 2.6, 'white', '#5a4a42'); block(6.4, 12.4, 0.9, 0.9, 6.8, 2.2, 'white', '#5a4a42');
      if (lv >= 3) { [[13, 18.2], [20.5, 18.2]].forEach(([x, y]) => 0); block(13, 13.2, 9.5, 0.3, 0, 3.2, 'planksG'); cart(14, 14.8); [[13, 18], [17.7, 18], [22.4, 18], [22.4, 13.4]].forEach(([x, y]) => beam([x, y, 0], [x, y, 3], '#6b4e34', 0.35)); lean(13, 13.2, 9.5, 4.8, 3, 1.2, 'y', 'tilesD', null, 0.5); }   // kolna na vozy
      else cart(16, 14.6);
      // hnojiště, studna s pumpou, plot, stromek
      block(12, 19.6, 3.6, 2.6, 0, 0.5, 'stone', '#5b4630'); heap(13.8, 20.9, 1.5, 1.1, 1, ['#3f2c1c', '#5f452c', '#85653f'], 0.25, 3); cyl(24.4, 15.6, 0, 0.9, 0.9, 0.9, '#a39c8c', { rows: 0.45, top: '#5b4630' }); beam([24.4, 15.6, 0.9], [24.4, 15.6, 2.4], '#4c5257', 0.25);
      fence(1.6, 18.4, 9.4, 'x', { h: 1.1, c: '#a5937a' }); bush(3, 19.4, 0.8); bush(6, 19.4, 0.7); bush(33.8, 12.6, 0.9); fence(34.8, 24.6, 9.6, 'y', { h: 1.1, c: '#a5937a' });
    },
    stock: m => {   // barva pole a stohy podle zásoby obilí
      const n = step(m.grain, 300, 8), f = n > 3 ? 'wheat' : n > 1 ? 'wheatY' : 'wheatG', r = 1.9 + n * 0.17, o = [['f' + f, [1.4, 21.8, 18.6, 13, 1], () => { block(1.6, 22, 18, 12.4, 0, 0.55, f, f, { t: (W, D) => { for (let i = 1; i < 4; i++) rect(0, D * i / 4 - 0.25, W, 0.5, 'rgba(110,84,50,.75)'); } }); }]];
      if (n) o.push(['g' + n, [21.4, 22.6, 13, 12.4, 6], () => { const k = Math.ceil(n / 2), P = [[25, 26], [30.4, 25.4], [26, 31.4], [31.4, 31]]; for (let i = 0; i < k; i++) stohy(P[i][0], P[i][1], i === k - 1 && n % 2 ? r * 0.75 : r); for (let i = 0; i < n; i++) sack(22.8 + i * 1.35, 34.4, 0); }]);
      return o;
    },
    anim(ctx, m, now) { smoke(ctx, 6.1, 6.9, 9.3, now, { col: WHITE, a: 0.5, r: 0.8, rise: 13, n: 5, speed: 0.12 }); },
  },
  // Mlýn: zděný větrný mlýn holandského typu se šindelovou střechou a čtyřmi lopatkami, vedle třípatrová mlýnice s rampou.
  [B.MILL]: {
    up: 26, right: 12,
    ground() { yard(4, 'cobble', { pad: 1 }); area(1.6, 1.6, 21, 22, 'dirt', 0.85); area(1.6, 1.6, 6, 22, 'grass', 0.8); ruts([[3, 34], [16, 33.6], [30, 34.4], [46, 33.8]]); ruts([[23, 46], [22.6, 34], [23, 24]]); },
    body(lv) {
      if (lv >= 3) [[43.6, 5.4], [43.6, 11]].forEach(([x, y]) => { cyl(x, y, 0, 16, 2.6, 2.6, '#b9b3a4', { rows: 1.2 }); cone(x, y, 16, 1.8, 2.8, '#6d7478', { ribs: 8 }); });   // obilní sila
      bush(20, 2.6, 1.2); bush(3.4, 4.6, 1.1);
      // mlýnice
      const w = { arch: 0.35, sur: '#a2563f', nx: 2, ny: 3 }, fl = (n, L, h) => { plinth(L, 1.1, '#8f8779'); [4.6, 7.8].forEach(b => rect(0, b, L, 0.28, '#a2563f')); wins(n, L, 5.2, 1.2, 1.9, w); wins(n, L, 8.4, 1.2, 1.8, w); cornice(L, h - 0.5, '#a2563f', 0.35); };
      block(24, 5, 16.6, 12, 0, 11, 'plaster', null, { l: (L, h) => { fl(5, L, h); gate(3.4, 1.1, 2, 2.9, '#5b4630', { sur: '#a2563f' }); gate(10.8, 1.1, 2, 2.9, '#5b4630', { sur: '#a2563f' }); wins(1, L, 1.8, 1.2, 1.9, { ...w, from: 6.6, to: 10 }); }, r: (L, h) => { fl(4, L, h); wins(4, L, 1.8, 1.2, 1.9, w); } });
      gable(24, 5, 16.6, 12, 11, 5, 'x', 'tiles', 'plaster', { ov: 0.8, e: 0.4, gable: D => { wins(2, D, 0.7, 1.2, 1.7, { ...w, from: 3, to: D - 3 }); }, roof: (L, h) => [3.2, 8, 12.8].forEach(a => { rect(a, h * 0.3, 1.8, 0.35, 'rgba(20,10,8,.4)'); rect(a, h * 0.32, 1.8, 1.2, '#6b4a36'); rect(a + 0.25, h * 0.32 + 0.2, 1.3, 0.8, '#3f4d57'); }) });
      block(30.6, 16.9, 1.6, 1.4, 11, 2.2, 'planksV', null); gable(30.6, 16.9, 1.6, 1.4, 13.2, 0.9, 'y', 'tilesD', 'planksV', { ov: 0.3, e: 0.5 }); beam([31.4, 18.8, 12.4], [31.4, 18.8, 3.4], '#6b5a44', 0.09);   // výtah na pytle
      block(24.6, 17, 15.4, 3.4, 0, 1.1, 'stone', 'concrete'); if (mode === 'draw') [[26, 20.4], [32, 20.4], [38.6, 20.4]].forEach(([x, y]) => beam([x, y, 1.1], [x, y, 4.3], '#6b4e34', 0.25)); lean(24.6, 17, 15.4, 3.4, 4.2, 0.9, 'y', 'sheetR', null, 0.4);   // rampa se stříškou
      if (lv >= 2) { block(37.4, 21.6, 7.6, 7, 0, 4.6, 'brick', null, { l: L => { plinth(L); gate(2.4, 0, 2.6, 3.2, '#5b4630', { arch: 0.5 }); }, r: L => { plinth(L); wins(3, L, 1.6, 1.2, 1.8, { arch: 0.4 }); } }); gable(37.4, 21.6, 7.6, 7, 4.6, 2.8, 'x', 'tilesD', 'brick', { gable: D => win(D / 2 - 0.5, 0.6, 1, 1.1, { arch: 0.4 }) }); }   // sklad mouky
      // větrný mlýn podle Kuželova: hodně kuželovitá věž z hrubě omítnutého kamene, málo malých oken
      cyl(12, 12.4, 0, 0.6, 5.7, 5.6, '#8f887a', { rows: 0.5, top: null }); cyl(12, 12.4, 0.6, 10.4, 5.5, 3.65, '#cbc5b4', { rows: 1.1, top: '#6b543c', after: (cx, by, p) => {
        const op = (a, b, w, h, c) => { if (K) return K.port(12, 12.4, 0.6 + b, p(b / 10.4) / EL, a, w * 0.85, h, c, '#b7a888', 0); const q = (b + 0.6) / 10.4, X = cx + Math.cos(a) * p(q), Y = by - b * KZ + Math.sin(a) * p(q) / 2, s = Math.abs(Math.sin(a)); g.fillStyle = '#b7a888'; g.fillRect(X - w * 0.75 * s - 0.35, Y - h * KZ - 0.35, w * 1.5 * s + 0.7, h * KZ + 0.7); g.fillStyle = c; g.fillRect(X - w * 0.75 * s, Y - h * KZ, w * 1.5 * s, h * KZ); g.fillStyle = '#e4dcc8'; if (c !== '#5b4630') { g.fillRect(X - 0.12, Y - h * KZ, 0.24, h * KZ); g.fillRect(X - w * 0.75 * s, Y - h * KZ * 0.55, w * 1.5 * s, 0.22); } };
        op(1.95, 5, 0.9, 1.1, '#2f3a41'); op(0.6, 4.2, 0.8, 1, '#2f3a41'); op(1.3, 8, 0.7, 0.9, '#2f3a41'); op(1.55, 0, 1.6, 2.5, '#5b4630'); } });
      cone(12, 12.4, 11, 5, 4.05, '#6a5846', { ribs: 16 });
      if (mode === 'draw') { const [cx, cy] = proj(12, 12.4, 11); for (let i = 1; i < 7; i++) { const q = 1 - i / 7.5, p = 4.05 * EL * q; g.beginPath(); g.ellipse(cx, cy - 5 * KZ * (1 - q), p, p / 2, 0, 0.1, Math.PI - 0.1); g.strokeStyle = 'rgba(30,20,12,.3)'; g.lineWidth = 0.25; g.stroke(); } }
      fence(1.8, 22.6, 12, 'x', { h: 1.1, c: '#a5937a' }); bush(3, 21.4, 1); cart(6, 27.4); lamp(23, 22);
    },
    stock: m => {
      const n = step(m.grain, 200, 8), k = step(m.food, 300, 8), r = 2.4 + n * 0.45, o = [];
      if (k) o.push(['s' + k, [24.6, 22.6, 12.6, 6.4, 3], () => { block(25, 23.4, 11.6, 4.8, 0, 0.3, 'planksH'); for (let j = 0; j < 3; j++) for (let i = 0; i < Math.min(16 - j * 2, k * 5 - j * 14); i++) sack(26 + (i % 8) * 1.32 + (j % 2) * 0.6, 24.6 + (i >> 3) * 1.5, 0.3 + j * 0.7); }]);
      if (n) o.push(['g' + n, [35 - r * 1.1, 38 - r, 2.2 * r, 2 * r, r * 0.7], () => heap(35, 38, r * 1.05, r, r * 0.6, GRAIN, 0.22, 13)]);
      return o;
    },
    anim(ctx, m, now) {   // lopatky v rovině věže obrácené k levému dolnímu rohu
      const a0 = now * (m.grain > 0 ? 0.75 : 0.1) % 6.2832, X = 12, Y = 17.2, Z = 13.2; beam([X, 14, 13.4], [X, Y, Z], '#4a3424', 0.6);
      plane([X, Y, Z], [1, 0, 0], [0, 0, 1], () => { for (let k = 0; k < 4; k++) { g.save(); g.rotate(a0 + k * 1.5708); rect(-0.16, 0, 0.32, 10.2, '#5d4630'); g.fillStyle = 'rgba(232,222,196,.5)'; g.fillRect(-1, 3, 2, 7); g.strokeStyle = '#7a624a'; g.lineWidth = 0.16; g.beginPath(); for (let b = 3; b < 10.1; b += 0.7) { g.moveTo(-1.05, b); g.lineTo(1.05, b); } [-1, 1].forEach(x => { g.moveTo(x, 3); g.lineTo(x, 10); }); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, 0, 0.55, 0, 6.3); g.fillStyle = '#33271c'; g.fill(); });
    },
  },
  // Studna: roubená stříška nad kamennou obrubou s rumpálem, čerpací stanice s valbovou střechou, zděná nádrž s vodou.
  [B.WELL]: {
    up: 6, right: 6,
    ground() { area(4, 9, 8.4, 9.4, 'cobble'); area(11, 11, 11.6, 3, 'dirt', 0.8); area(12.6, 14, 10, 8, 'gravel', 0.8); ruts([[23, 12.4], [16, 12.6], [12, 13]], 1.2); },
    body(lv) {
      // čerpací stanice
      const w = { arch: 0.5, sur: '#a2563f', nx: 2, ny: 3 };
      block(12.6, 2.6, 8.6, 6.6, 0, 4, 'plaster', null, { l: (L, h) => { plinth(L, 0.8, '#8f8779'); wins(1, L, 1.4, 1.2, 1.9, { ...w, to: 3.2 }); gate(3.7, 0, 1.4, 2.5, '#46616b', { sur: '#a2563f', arch: 0.4 }); wins(1, L, 1.4, 1.2, 1.9, { ...w, from: 5.6 }); cornice(L, h - 0.45, '#a2563f', 0.3); }, r: (L, h) => { plinth(L, 0.8, '#8f8779'); wins(2, L, 1.4, 1.2, 1.9, w); cornice(L, h - 0.45, '#a2563f', 0.3); } });
      hip(12.6, 2.6, 8.6, 6.6, 4, 2.7, 'tiles', 0.6); block(18, 5, 0.7, 0.7, 5.4, 1.7, 'brick', '#3a302c');
      if (lv >= 2) { cyl(4.6, 4.8, 0, 6, 2.2, 2.2, '#7f939c', { rows: 1.2, top: '#93a5ad' }); cone(4.6, 4.8, 6, 1, 2.3, '#6d7f88', { ribs: 8 }); pipe([[6.8, 5.4, 1], [12.6, 5.4, 1]], '#5f7078', 0.4); }
      if (lv >= 3) { block(17.6, 15.6, 4.4, 4.4, 0, 3, 'brick', null, { l: L => gate(1.4, 0, 1.5, 2.3, '#46616b', {}), r: L => win(1.6, 1.1, 1.2, 1.3) }); hip(17.6, 15.6, 4.4, 4.4, 3, 1.6, 'slate', 0.4, 0); }
      bush(2.4, 9.4, 0.9);
      // studna
      cyl(8.2, 13.6, 0, 1.1, 1.75, 1.7, '#a8a192', { rows: 0.37, joints: 8, top: '#bab3a4', hole: '#22282b' });
      [[6.2, 11.9], [10.2, 11.9]].forEach(([x, y]) => beam([x, y, 0], [x, y, 3.1], '#6b4e34', 0.3)); beam([6.2, 13.6, 2], [10.2, 13.6, 2], '#8a6440', 0.5); if (mode === 'draw') { seg(proj(8.2, 13.6, 2), proj(8.2, 13.6, 0.9), '#3a3025', 0.18); }
      [[6.2, 15.3], [10.2, 15.3]].forEach(([x, y]) => beam([x, y, 0], [x, y, 3.1], '#7a5838', 0.3)); gable(5.8, 11.5, 4.8, 4.2, 3.1, 2, 'x', 'shingle', 'planksV', { ov: 0.5, e: 0.4 });
      cyl(11.4, 15.6, 0, 0.8, 0.38, 0.45, '#8a6440', { rows: 0.4, top: '#4a88ac' });
      fence(1.4, 22.6, 11, 'x', { h: 1.1, c: '#a5937a' }); bush(2.4, 20.8, 0.9); bush(22.6, 9.6, 0.7);
    },
    stock: m => { const n = step(m.water, 300, 6), z = 0.2 + n * 0.17; return [['n' + n, [12.6, 15.4, 4.6, 5.4, 1.4], () => { if (mode === 'shadow') { block(12.6, 15.6, 4.4, 5, 0, 1.3, 'stone'); return; } block(12.6, 15.6, 4.4, 5, 0, 1.3, 'stone', '#b4ad9d'); floor(13.1, 16.1, K ? 1.34 : 1.3, () => { if (K) K.face([[0, 0], [3.4, 0], [3.4, 4], [0, 4]], g, '#4f4b43'); rect(0, 0, 3.4, 4, '#4f4b43'); g.save(); shape([[0, 0], [3.4, 0], [3.4, 4], [0, 4]]); g.clip(); if (n) { const o = (1.3 - z) * 1.25; rect(o, o, 4, 4, '#3f7ea6'); rect(o + 0.3, o + 0.3, 1.6, 0.12, 'rgba(235,248,255,.7)'); rect(o + 1, o + 1, 1.2, 0.12, 'rgba(235,248,255,.5)'); } g.restore(); }); }]]; },
  },
  // Vodojem: zděný dřík s okénky, ocelová nádrž pod plechovou střechou, na ní vodoznak (kolik je uvnitř vody).
  [B.TOWER]: {
    up: 36, right: 14,
    ground() { area(1, 1, 10, 10, 'gravel', 0.9); area(4.6, 8.6, 2.4, 3.2, 'cobble'); },
    body() {
      cyl(6, 6, 0, 1.4, 3.2, 3.1, '#9a9284', { rows: 0.5, top: '#aaa294' });
      cyl(6, 6, 1.4, 13, 2.75, 2.35, '#a65a44', { rows: 0.55, joints: 9, top: null, bands: [[0, 0.4, '#d3bf9c'], [6, 6.5, '#d3bf9c'], [12.2, 13, '#d3bf9c']], after: (cx, by, p) => {
        const op = (a, b, w, h, c) => { if (K) return K.port(6, 6, 1.4 + b, p(b / 13) / EL, a, w * 1.1, h * 0.68, c, '#d3bf9c', 0.3); const X = cx + Math.cos(a) * p(b / 13), Y = by - b * KZ + Math.sin(a) * p(b / 13) / 2; g.beginPath(); g.moveTo(X - w - 0.3, Y + 0.3); g.lineTo(X - w - 0.3, Y - h); g.quadraticCurveTo(X, Y - h - w * 1.6, X + w + 0.3, Y - h); g.lineTo(X + w + 0.3, Y + 0.3); g.fillStyle = '#d3bf9c'; g.fill(); g.beginPath(); g.moveTo(X - w, Y); g.lineTo(X - w, Y - h); g.quadraticCurveTo(X, Y - h - w * 1.3, X + w, Y - h); g.lineTo(X + w, Y); g.fillStyle = c; g.fill(); if (c[1] === '3') { g.fillStyle = '#e4dcc8'; g.fillRect(X - 0.12, Y - h - 0.6, 0.24, h + 0.6); g.fillRect(X - w, Y - h * 0.5, w * 2, 0.22); } };
        op(1.85, 0, 0.95, 3.6, '#5b4630'); [3, 8].forEach(b => { op(2.35, b + 0.4, 0.55, 2.2, '#3f4d57'); op(1.1, b, 0.6, 2.2, '#3f4d57'); }); } });
      cyl(6, 6, 14.4, 1.3, 2.5, 3.7, '#8a8f8f', { top: null }); cyl(6, 6, 15.7, 5.6, 3.7, 3.7, '#8fa3a8', { rows: 1.4, joints: 10, top: '#6d7f88', bands: [[0, 0.35, '#5f7078'], [5.2, 5.6, '#5f7078']] });
      if (mode === 'draw') { const [cx, cy] = proj(6, 6, 15.7), p = 4.1 * EL; if (K) K.walk(6, 6, 15.7, 4.1); else for (const z of [0, 1.1]) { g.beginPath(); g.ellipse(cx, cy - z * KZ, p, p / 2, 0, z ? 0 : 0, Math.PI); g.strokeStyle = z ? 'rgba(60,66,70,.9)' : '#4b5257'; g.lineWidth = z ? 0.25 : 0.7; g.stroke(); } for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; seg([cx + Math.cos(a) * p, cy + Math.sin(a) * p / 2], [cx + Math.cos(a) * p, cy + Math.sin(a) * p / 2 - 1.1 * KZ], 'rgba(60,66,70,.9)', 0.2); } }
      cone(6, 6, 21.3, 2.9, 4.2, '#7d5344', { ribs: 11 }); cyl(6, 6, 23.6, 0.9, 0.5, 0.5, '#5f7078', { top: null }); cone(6, 6, 24.5, 0.8, 0.75, '#5a4038');
      bush(1.8, 10.2, 0.7); bush(10.4, 2.4, 0.8);
    },
    stock: m => { const n = step(m.water, 200, 8); return [['v' + n, [3, 3, 7, 7, 22], () => { if (mode === 'shadow') return; if (K) return K.gauge(6, 6, 16.4, 3.7, n / 8); const [cx, cy] = proj(6, 6, 16.9), X = cx - 1.7, Y = cy + 2.2; g.fillStyle = '#2f373c'; g.fillRect(X - 0.95, Y - 6.4, 1.9, 6.8); g.fillStyle = '#eceadf'; g.fillRect(X - 0.65, Y - 6.1, 1.3, 6.2); if (n) { g.fillStyle = '#2f7fb8'; g.fillRect(X - 0.65, Y + 0.1 - 6.2 * n / 8, 1.3, 6.2 * n / 8); } g.fillStyle = '#2f373c'; for (let i = 1; i < 6; i++) g.fillRect(X - 0.65, Y - i * 1.02, 0.6, 0.14); g.fillStyle = '#c0392b'; g.fillRect(X - 0.95, Y - 0.05 - 6.2 * n / 8, 1.9, 0.4); }]]; },
  },
  // Kruhová cihelna: dlouhá Hoffmannova pec s klenutými vstupy do komor, nad ní sušárna pod velkou taškovou střechou, vysoký komín, kůlny na sušení.
  [B.BRICK]: {
    up: 44, right: 26,
    ground() { yard(4, 'redDirt'); track(3, 22.6, 34, 'x', 0.6, false); track(37, 22.6, 20, 'y', 0.6, false); ruts([[2, 44], [16, 44.4], [30, 45], [46, 44]]); puddle(30, 26, 1.8); area(36, 29, 11, 14, 'dirt', 0.5); },
    body(lv) {
      if (lv >= 3) stack(5, 3, 27, 1.2);
      stack(41.6, 7.4, 39, 1.75, '#9b5744', { base: 6 }); block(35, 6.4, 5, 2.4, 0, 1.8, 'brick', 'brickD');   // kouřovod do komína
      // pec: šikmé zdi s oblouky vstupů
      const arc = (n, L, h) => { plinth(L, 0.5, '#7a4536'); for (let i = 0; i < n; i++) { const a = L * (i + 0.5) / n; archPath(a - 1.35, 0, 2.7, 3.3, 1.35); g.fillStyle = '#c88a68'; g.fill(); archPath(a - 1, 0, 2, 2.9, 1); g.fillStyle = i % 3 === 1 ? '#94543f' : '#1c1412'; g.fill(); if (K) K.frame([a - 1.35, 0, 2.7, 3.3, 1.35], [a - 1, 0, 2, 2.9, 1], 0.16); if (i % 3 !== 1) { const gr = g.createLinearGradient(0, 0, 0, 2.4); gr.addColorStop(0, 'rgba(255,150,70,.35)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gr; g.fill(); } else for (let b = 0.4; b < 2.6; b += 0.4) rect(a - 0.9, b, 1.8, 0.07, 'rgba(50,20,12,.5)'); } rect(0, h - 0.35, L, 0.35, '#c88a68'); };
      block(3.6, 4, 31, 15, 0, 4.2, 'brick', '#6b4b3a', { l: (L, h) => arc(9, L, h), r: (L, h) => arc(4, L, h) });
      // patro sušárny: prkna, řada malých oken a větracích žaluzií; přes celý hřeben větrací nástavba (podle Šárovcovy Lhoty)
      const lou = (n, L, h) => { for (let i = 0; i < n; i++) { const a = L * (i + 0.5) / n, w = 1.5; if (i % 3 === 1) { rect(a - w / 2, 1.5, w, 2, '#2d2119'); for (let b = 1.6; b < 3.4; b += 0.4) rect(a - w / 2, b, w, 0.2, '#9c7650'); } else win(a - 0.55, 1.6, 1.1, 1.7, { sur: '#5a4028', sill: null }); } rect(0, 0, L, 0.3, '#5a4028'); rect(0, h - 0.3, L, 0.3, '#5a4028'); };
      block(4.6, 5, 29, 13, 4.2, 4.8, 'planksV', null, { l: (L, h) => lou(10, L, h), r: (L, h) => lou(4, L, h) });
      gable(4.6, 5, 29, 13, 9, 3.3, 'x', 'tiles', 'planksV', { ov: 0.9, e: 0.7, gable: D => wins(2, D, 0.5, 1.1, 1.2, { from: 3.6, to: D - 3.6, sur: '#5a4028', sill: null }) });
      block(7, 10.1, 24.2, 2.8, 11.4, 1.7, 'planksV', null, { l: L => { for (let a = 0.7; a < L - 1; a += 2.1) rect(a, 0.45, 1.4, 0.9, 'rgba(24,17,12,.75)'); }, r: L => rect(0.8, 0.45, L - 1.6, 0.9, 'rgba(24,17,12,.75)') });
      gable(7, 10.1, 24.2, 2.8, 13.1, 0.8, 'x', 'tilesD', 'planksV', { ov: 0.4, e: 0.4 });
      // kůlny na sušení cihel: police pod nízkou střechou
      const shed = (x, y, w, d) => {
        block(x, y, w, d, 0, 0.3, 'dirt', 'dirt'); block(x + 0.6, y + 0.6, w - 1.2, d - 1.4, 0.3, 2.2, '#a8694c', '#b57556', { l: L => { for (let b = 0; b < 2.2; b += 0.55) { rect(0, b, L, 0.1, '#5a4028'); for (let a = 0.1; a < L; a += 0.42) rect(a, b + 0.1, 0.3, 0.36, ['#bd7a58', '#a8644a', '#c98a66'][(a * 7 | 0) % 3]); } for (let a = 0; a < L; a += 2.4) rect(a, 0, 0.16, 2.2, '#4a3422'); }, r: L => { for (let b = 0; b < 2.2; b += 0.55) rect(0, b, L, 0.1, '#5a4028'); rect(0, 0, L, 2.2, dim(0.8)); } });
        for (let i = 0; i <= 4; i++) beam([x + w * i / 4, y + d, 0], [x + w * i / 4, y + d, 2.9], '#6b4e34', 0.26); beam([x + w, y, 0], [x + w, y, 2.9], '#6b4e34', 0.26); gable(x, y, w, d, 2.9, 1.8, 'x', 'tilesD', 'planksV', { ov: 0.8, e: 0.5 });
      };
      shed(3, 25, 16.5, 5); if (lv >= 2) shed(3, 34.4, 16.5, 5);
      // lisovna u hlíny
      block(39, 14, 6.6, 6.4, 0, 4, 'brick', null, { l: (L, h) => { plinth(L); gate(0.9, 0, 2, 2.8, '#4b5257', { arch: 0.4 }); win(4, 1.4, 1.4, 1.7, { arch: 0.4 }); cornice(L, h - 0.35); }, r: (L, h) => { plinth(L); wins(2, L, 1.4, 1.3, 1.7, { arch: 0.4 }); cornice(L, h - 0.35); } }); gable(39, 14, 6.6, 6.4, 4, 2.6, 'x', 'tilesD', 'brick', { gable: D => win(D / 2 - 0.5, 0.5, 1, 1.1, { arch: 0.4 }) });
      tub(22, 22.6, CLAY); tub(23.8, 22.6, CLAY); tub(26.6, 22.6, null); fence(1.6, 46.6, 12, 'x'); lamp(21, 32); lamp(36, 44);
    },
    stock: m => {
      const n = step(m.bricks, 300, 12), k = step(m.stone, 200, 8), r = 2 + k * 0.42, o = [];
      if (n) o.push(['c' + n, [21.6, 29, 12.6, 15.6, 3], () => { for (let i = 0; i < n; i++) bricks(22 + (i % 3) * 4, 29.6 + (i / 3 | 0) * 3.7, 3.2, 2.5, 1.5 + (i * 5 % 3) * 0.35); }]);
      if (k) o.push(['h' + k, [41 - r * 1.1, 34.6 - r, r * 2.2, r * 2, r * 0.75], () => heap(41, 34.6, r, r, r * 0.66, STONE, 0.5, 15)]);
      return o;
    },
    anim(ctx, m, now, lv) { const f = m.stone > 0 || m.bricks > 0 ? 1 : 0.25; smoke(ctx, 41.6, 7.4, 39, now, { col: GREY, a: 0.85 * f, r: 2.4, rise: 30, n: 7 }); if (lv >= 3) smoke(ctx, 5, 3, 27, now, { a: 0.8 * f, r: 2 }); },
  },
  // Huť: vysoká pec v ocelové konstrukci se šikmou zavážkou, tři ohřívače větru s kopulemi, prašník a plynové potrubí, licí hala, rudný dvůr.
  [B.SMELTER]: {
    up: 66, right: 24,
    ground() { yard(4, 'coalDirt'); area(34, 18, 12.6, 27, 'dirt', 0.5); track(2, 34.6, 31, 'x'); track(33.2, 17, 29, 'y', 0.9); ruts([[2, 44.6], [14, 45], [30, 44.4]]); puddle(8, 40, 1.8); },
    body(lv) {
      stack(4.6, 5, 40, 1.8, '#8d5140');
      if (lv >= 3) stack(43.6, 4.6, 34, 1.5, '#8d5140');
      // ohřívače větru: ocelové válce s kopulí, lávka nahoře
      const st = [[10.4, 5.2], [16.6, 5.2], [22.8, 5.2]]; if (lv >= 2) st.push([10.4, 12]);
      st.forEach(([x, y]) => { cyl(x, y, 0, 1, 2.9, 2.9, '#8d877b', { top: null }); cyl(x, y, 1, 18, 2.55, 2.55, '#6e5a50', { rows: 1.8, joints: 8, top: null, bands: [[9, 9.5, '#4a403a']] }); dome(x, y, 19, 2.55, 2.3, '#7b655a'); cyl(x, y, 21, 1, 0.5, 0.5, '#4a403a'); });
      pipe([[10.4, 7.9, 3], [22.8, 7.9, 3], [27.5, 10.4, 3]], '#8a5a44', 0.8);
      if (mode === 'draw') { [0.6, 1.3].forEach(h => seg(proj(8, 7.8, 18.6 + h), proj(25.4, 7.8, 18.6 + h), '#5f666b', 0.18)); } beam([8, 7.8, 18.6], [25.4, 7.8, 18.6], '#5b5450', 0.35);
      // vysoká pec
      const fx = 31, fy = 12.4; cyl(fx, fy, 0, 2, 5, 4.8, '#8a6a58', { rows: 0.5, top: '#77706a' });
      cyl(fx, fy, 2, 5, 3.4, 3.9, '#6a5148', { rows: 1.2, top: null }); cyl(fx, fy, 7, 13.5, 4.1, 2.6, '#70564b', { rows: 1.35, joints: 9, top: '#4f433d', bands: [[0, 0.6, '#443a35'], [6.4, 6.9, '#443a35'], [12.9, 13.5, '#443a35']] });
      [[-1, 1], [0.1, 1.35], [1.2, 0.8]].forEach(([a, b]) => beam([fx + a * 4.2, fy + b * 3.6, 0], [fx + a * 3.4, fy + b * 3, 20.6], '#4b4744', 0.55));
      [7, 14].forEach(z => ringW(fx, fy, z, z < 10 ? 5 : 4.2)); block(fx - 3.4, fy - 3.4, 6.8, 6.8, 20.4, 0.4, '#4b4744', '#6a6461'); ringRail(fx - 3.4, fy - 3.4, 6.8, 20.8);
      cyl(fx, fy, 20.8, 3, 1.9, 1.1, '#5d4a42', { top: '#3a302c' }); [[-2.4, 2.4], [2.4, 2.4], [2.4, -2.4]].forEach(([a, b]) => beam([fx + a, fy + b, 20.8], [fx + a * 0.6, fy + b * 0.6, 27], '#4b4744', 0.32)); block(fx - 1.7, fy - 1.7, 3.4, 3.4, 27, 0.5, '#4b4744', '#6a6461');
      // odvod plynu do prašníku
      pipe([[fx - 1, fy, 23], [fx - 1.4, fy, 28], [fx - 5.6, fy + 2.4, 25], [25.4, 16, 12]], '#7b5a4b', 1.3); cone(25.4, 16.2, 10, 2, 2, '#6e5a50'); cyl(25.4, 16.2, 4.6, 5.6, 2, 2, '#6e5a50', { rows: 1.4, joints: 6, top: null }); cone(25.4, 16.2, 10.2, 2.2, 2.05, '#77625a'); [[24, 17.4], [26.8, 17.4], [26.8, 15]].forEach(([x, y]) => beam([x, y, 0], [x, y, 5], '#4b4744', 0.35));
      // šikmý výtah (skip)
      truss([33.6, 13, 21.6], [41.4, 24.4, 0], [33.6, 13, 23.2], [42.2, 25.6, 0.8], 11, '#5a5654', 0.3); truss([35.4, 11.8, 21.6], [43.4, 23.2, 0], [35.4, 11.8, 23.2], [44.2, 24.4, 0.8], 11, '#6b6663', 0.34); beam([38, 19.2, 0], [38, 19.2, 10.6], '#5a5654', 0.35); beam([39.6, 18, 0], [39.6, 18, 10.6], '#5a5654', 0.35);
      if (mode === 'draw') { const p = at3([34.5, 12.4, 22], [42.4, 23.8, 0], 0.45); block(p[0] - 0.8, p[1] - 0.8, 1.6, 1.6, p[2] + 0.2, 1.4, '#4b4744', '#7c4230'); }
      // licí hala
      const w = { arch: 0.8, nx: 3, ny: 3 };
      block(3, 19, 25, 12.6, 0, 7.6, 'brick', null, { l: (L, h) => { plinth(L); piers(6, L, h, 0.8, '#8f4a35'); [1, 9.4, 17.8].forEach(a => { archPath(a + 0.9, 0, 4.4, 5.2, 1.6); g.fillStyle = '#c88a68'; g.fill(); archPath(a + 1.3, 0, 3.6, 4.7, 1.4); g.fillStyle = '#1b1310'; g.fill(); if (K) K.frame([a + 0.9, 0, 4.4, 5.2, 1.6], [a + 1.3, 0, 3.6, 4.7, 1.4], 0.2); }); wins(2, 4, 1.8, 1.2, 3.2, { ...w, nx: 2, from: 6.3, to: 9.7 }); wins(2, 4, 1.8, 1.2, 3.2, { ...w, nx: 2, from: 14.7, to: 18.1 }); cornice(L, h - 0.5); }, r: (L, h) => { plinth(L); piers(4, L, h, 0.7, '#8f4a35'); wins(4, L, 1.8, 1.6, 4, w); cornice(L, h - 0.5); } });
      gable(3, 19, 25, 12.6, 7.6, 3.6, 'x', 'sheetR', 'brick', { ov: 0.7, e: 0.5, gable: D => wins(3, D, 0.5, 1.2, 1.4, { from: 3.4, to: D - 3.4, arch: 0.6 }) });
      block(6, 24.1, 19, 2.6, 10.6, 1.5, 'sheet', null, { l: L => { for (let a = 0.4; a < L; a += 0.9) rect(a, 0.25, 0.55, 1, 'rgba(18,14,12,.75)'); } }); gable(6, 24.1, 19, 2.6, 12.1, 0.8, 'x', 'sheetR', 'sheet', { ov: 0.4, e: 0.4 });
      // struskový vůz a vůz na surové železo na vlečce
      ladle(6, 34.6); ladle(11, 34.6); lamp(30.6, 32); fence(1.6, 46.6, 26, 'x', { mesh: 1 });
    },
    stock: m => {
      const a = step(m.ore, 200, 8), b = step(m.coal, 200, 8), n = step(m.steel, 300, 12), r = 1.9 + a * 0.36, q = 1.9 + b * 0.36, o = [];
      if (a) o.push(['o' + a, [40.6 - r * 1.1, 30.4 - r, r * 2.2, r * 2, r * 0.8], () => heap(40.6, 30.4, r, r, r * 0.68, ORE, 0.45, 21)]);
      if (b) o.push(['c' + b, [40.6 - q * 1.1, 40.4 - q, q * 2.2, q * 2, q * 0.8], () => heap(40.6, 40.4, q, q, q * 0.68, COAL, 0.45, 22)]);
      if (n) o.push(['s' + n, [13.6, 37.4, 17, 7.6, 2.5], () => { for (let i = 0; i < n; i++) billets(14 + (i % 4) * 4.1, 37.8 + (i % 8 >> 2) * 3.4, 3.4, 2.4, i > 7 ? 0.95 : 0); }]);
      return o;
    },
    anim(ctx, m, now, lv) {
      const f = m.ore > 0 && m.coal > 0 ? 1 : 0.15, k = f * (0.8 + 0.2 * Math.sin(now * 5) * Math.sin(now * 3.1));
      [6.1, 14.5, 22.9].forEach((x, i) => glow(ctx, x, 31.8, 1.6, 2.6 + i % 2, k * 0.95)); glow(ctx, 31, 12.4, 24.6, 3.4, k * 0.7);
      smoke(ctx, 4.6, 5, 40, now, { col: DARKS, a: 0.85 * f, r: 2.6, rise: 32, n: 7 }); smoke(ctx, 31, 12.4, 28, now, { col: '196,150,110', a: 0.5 * f, r: 2, rise: 20, n: 5 }); smoke(ctx, 16, 25.4, 13, now, { col: WHITE, a: 0.45 * f, r: 2, rise: 16, n: 5 });
      if (lv >= 3) smoke(ctx, 43.6, 4.6, 34, now, { col: DARKS, a: 0.8 * f, r: 2.2 });
    },
  },
  // Strojírenská továrna: cihlová hala s pilovou (šedovou) střechou, kotelna s komínem, rampa s přístřeškem; od 2. úrovně patrová správní budova.
  [B.FACTORY]: {
    up: 52, right: 28,
    ground() { yard(4, 'cobble', { pad: 1 }); track(2, 41.4, 44, 'x'); ruts([[2, 33], [16, 32.6], [34, 33.4], [47, 33]]); puddle(20, 45, 1.4); },
    body(lv) {
      // kotelna a komín vzadu
      stack(43, 5, 37, 1.6); block(38.4, 9.6, 7.4, 8, 0, 6, 'brickD', 'tar', { l: (L, h) => { plinth(L); wins(2, L, 1.6, 1.8, 3, { arch: 0.7, ny: 3 }); cornice(L, h - 0.45); }, r: (L, h) => { plinth(L); gate(0.8, 0, 2.2, 3.2, '#4b5257', { arch: 0.5 }); wins(2, L, 1.6, 1.5, 3, { from: 3.4, arch: 0.7, ny: 3 }); cornice(L, h - 0.45); } });
      if (lv >= 3) { cyl(41, 13.4, 6, 3.4, 1.7, 1.7, '#7f939c', { rows: 1.1, top: '#93a5ad' }); cone(41, 13.4, 9.4, 0.9, 1.8, '#6d7f88', { ribs: 6 }); }
      // hala: pět pilových lodí po 6,6 m; prosklená strana míří doprava
      const X = 3.4, Y = 5, W = 6.6, D = 20, H = 6.2, n = 5, r = 2.9, w = { nx: 4, ny: 4, arch: 0.7 };
      if (mode === 'shadow') hull([[X, Y, 0], [X + n * W, Y, 0], [X + n * W, Y + D, 0], [X, Y + D, 0], [X, Y, H + r], [X + n * W, Y, H + r], [X + n * W, Y + D, H + r], [X, Y + D, H + 1]]);
      else {
        for (let i = 0; i < n; i++) {   // zezadu (zleva) dopředu: sklon, pak svislé prosklení
          const x = X + i * W, k = Math.hypot(W - 1.1, r);
          plane([x, Y + D, H], [0, -1, 0], [(W - 1.1) / k, 0, r / k], () => { fillShape([[0, 0], [D, 0], [D, k], [0, k]], 'tar', lit(-r, 0, W), false); });
          plane([x + W, Y + D, H], [0, -1, 0], [-0.354, 0, 0.935], () => { const h = 3.1; if (K) K.face([[0, 0], [D, 0], [D, h], [0, h]], g, '#4a4f52'); rect(0, 0, D, h, '#4a4f52'); rect(0.2, 0.3, D - 0.4, h - 0.6, '#5d7f90'); const gr = g.createLinearGradient(0, 0, D, h); gr.addColorStop(0, 'rgba(215,235,240,.55)'); gr.addColorStop(0.5, 'rgba(120,160,175,.15)'); gr.addColorStop(1, 'rgba(215,235,240,.4)'); g.fillStyle = gr; g.fillRect(0.2, 0.3, D - 0.4, h - 0.6); for (let a = 0.2; a < D; a += 0.9) rect(a, 0.3, 0.14, h - 0.6, '#3d4447'); rect(0, h * 0.5, D, 0.12, '#3d4447'); });
        }
      }
      if (K) for (let i = 0; i < n; i++) {   // 3D: zuby pilové střechy ve štítech jsou samostatné stěny
        const t = wallL(X + i * W, Y + D, H, () => { fillShape([[0, 0], [W, 0], [W - 1.1, r]], 'brick', 1, false); win(W - 2.6, 0.35, 1.2, 1.1, { nx: 2, ny: 1, sill: null }); }); K.again(t, [X + i * W, Y, H], [1, 0, 0], [0, 0, 1], true);
      }
      block(X, Y, n * W, D, 0, H, 'brick', null, { l: (L, h) => {
        plinth(L, 0.9); g.save(); for (let i = 0; i < n && !K; i++) { shape([[i * W, h - 0.01], [(i + 1) * W, h - 0.01], [(i + 1) * W - 1.1, h + r]]); g.fillStyle = paint('brick'); g.fill(); g.fillStyle = dim(fL); g.fill(); g.lineWidth = 0.35; g.strokeStyle = '#d3bf9c'; g.beginPath(); g.moveTo(i * W, h + 0.1); g.lineTo((i + 1) * W - 1.1, h + r); g.lineTo((i + 1) * W, h); g.stroke(); win((i + 1) * W - 2.6, h + 0.35, 1.2, 1.1, { nx: 2, ny: 1, sill: null }); } g.restore();
        piers(n, L, h, 0.8, '#8f4a35'); for (let i = 0; i < n; i++) if (i === 3) { gate(i * W + 1.4, 0, 3.8, 4.4, '#46525a', { arch: 0.7 }); } else win(i * W + 1.2, 1.5, W - 2.4, 3.6, w); rect(0, h - 0.5, L, 0.3, '#d3bf9c'); },
      r: (L, h) => { plinth(L, 0.9); piers(5, L, h, 0.7, '#8f4a35'); wins(5, L, 1.5, 2.6, 3.6, { ...w, nx: 3 }); rect(0, h - 0.5, L, 0.3, '#d3bf9c'); } });
      [8, 21, 27.6].forEach(x => vent(x, 9, H + (K ? 2.4 : 1.6), 0.5));
      // rampa s přístřeškem
      block(4, 25, 16, 4.4, 0, 1.1, 'concrete'); for (let x = 5; x < 20; x += 4.6) beam([x, 28.9, 1.1], [x, 28.9, 4.5], '#5d666c', 0.24); lean(4, 25, 16, 4.6, 4.4, 1, 'y', 'sheet', null, 0.4);
      if (lv >= 2) {   // správní budova
        const o = { nx: 2, ny: 3 }, f = (k, L, h) => { plinth(L, 1); wins(k, L, 1.9, 1.3, 2, o); wins(k, L, 5.2, 1.3, 2, o); wins(k, L, 8.5, 1.3, 1.9, o); [4.4, 7.8].forEach(b => rect(0, b, L, 0.25, '#d3bf9c')); cornice(L, h - 0.6, '#d3bf9c', 0.5); };
        block(38.2, 21, 8, 10.6, 0, 11.4, 'brickY', 'tar', { l: (L, h) => { f(3, L, h); gate(3.2, 0, 1.7, 3.2, '#5b4630', { arch: 0.6 }); }, r: (L, h) => f(4, L, h) }); block(38.2, 21, 8, 10.6, 11.4, 0.6, '#cbb795', 'tar'); block(43, 23.4, 1, 1, 12, 1.4, 'brick', '#3a302c');
      }
      hand(30, 41.4); lamp(24, 31); lamp(36, 37.4); fence(1.6, 46.6, 44, 'x', { mesh: 1 });
    },
    stock: m => {
      const n = step(m.goods, 300, 12), k = step(m.steel, 200, 8), o = [];
      if (n) o.push(['b' + n, [4.4, 30, 15.6, 8.4, 4], () => { for (let i = 0; i < n; i++) crate(4.8 + (i % 6) * 2.5, 30.6 + (i / 6 | 0) * 3.6, 2, 2, 0, 1.5 + (i * 5 % 3) * 0.3, ['#b18a58', '#a37d4e', '#bd9764'][i % 3]); }]);
      if (k) o.push(['t' + k, [22.6, 35, 16, 5, 3], () => { for (let i = 0; i < k; i++) billets(23 + (i % 4) * 3.9, 35.6, 3.4, 2.6, i > 3 ? 0.95 : 0); }]);
      return o;
    },
    anim(ctx, m, now) { smoke(ctx, 43, 5, 37, now, { a: m.steel > 0 ? 0.85 : 0.2, r: 2.3, rise: 28, n: 7 }); },
  },
  // Uhelná elektrárna z meziválečné doby: chladicí věže vzadu, vysoká kotelna s bunkry a dvěma komíny, strojovna s okny přes celou výšku, rozvodna, skládka uhlí.
  // Vedení (powerart.js) se připojuje portálem kdekoli na kraji pozemku, proto je okraj (asi 1 m) volný a blízko něj nestojí nic vysokého.
  [B.POWER]: {
    up: 46, right: 18,
    ground() { yard(4, 'gravel'); area(27.6, 27, 18.6, 19, 'coalDirt', 0.9); track(29.6, 27.4, 18, 'y'); area(2.4, 38.4, 21, 7.6, 'concrete', 0.9); ruts([[2, 37], [14, 36.8], [26, 37.4]]); },
    body(lv) {
      // chladicí věže (počet podle úrovně)
      [[9.6, 9.4], [38, 9.4], [23.8, 9.4]].slice(0, lv).forEach(([x, y]) => {
        const R = q => (5.6 - 2.1 * Math.sin(Math.min(1, q * 1.12) * 2.6)) * EL; cyl(x, y, 0, 0.5, 6.2, 6.2, '#8f8c84', { top: '#6b6963' });
        if (K) K.stilts(x, y, 0.5, 5.3, 1.8);
        else if (mode === 'draw') { const [cx, by] = proj(x, y, 0.5), p = 5.5 * EL; g.fillStyle = '#2f3132'; g.beginPath(); g.ellipse(cx, by, p, p / 2, 0, 0, Math.PI); g.lineTo(cx - p, by - 3); g.lineTo(cx + p, by - 3); g.fill(); for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; seg([cx + Math.cos(a) * p, by + Math.sin(a) * p / 2], [cx + Math.cos(a + 0.09) * p * 0.98, by - 3 + Math.sin(a) * p / 2], '#b9b6ac', 0.35); } }
        cyl(x, y, 2.2, 22, 5.5, 3.8, '#c3c0b6', { rows: 1.7, joints: 15, prof: R, top: '#a7a49b', hole: '#3f4244' });
      });
      // kotelna: vysoká hala, nad ní uhelné bunkry
      const b1 = { arch: 0.9, nx: 3, ny: 5 };
      block(4, 19.4, 21, 9, 0, 14.4, 'brick', 'tar', { l: (L, h) => { piers(6, L, h, 0.8, '#8f4a35'); wins(6, L, 9.2, 1.7, 3.4, { ...b1, ny: 4 }); cornice(L, h - 0.7, '#d3bf9c', 0.6); }, r: (L, h) => { plinth(L); piers(3, L, h, 0.8, '#8f4a35'); wins(3, L, 1.8, 1.6, 6, b1); wins(3, L, 9.2, 1.6, 3.4, { ...b1, ny: 4 }); cornice(L, h - 0.7, '#d3bf9c', 0.6); } });
      block(6, 21, 17, 5, 14.4, 3.6, 'sheet', 'tar', { l: (L, h) => wins(7, L, 1.1, 1.5, 1.4, { sur: null, nx: 3, ny: 2, sill: null }), r: (L, h) => wins(2, L, 1.1, 1.5, 1.4, { sur: null, nx: 3, ny: 2, sill: null }) });
      [9, 14.5, 20].forEach(x => vent(x, 23.4, 18, 0.7));
      stack(29.4, 20.4, 41, 1.7); stack(34.8, 20.4, 41, 1.7); block(25, 19.6, 12, 1.6, 0, 3, 'brick', 'brickD');
      // strojovna
      block(4, 28.4, 21, 7.4, 0, 8.4, 'brick', null, { l: (L, h) => { plinth(L, 1); piers(6, L, h, 0.8, '#8f4a35'); wins(6, L, 1.6, 2.1, 5.4, { ...b1, skip: [5] }); gate(18.1, 0, 2, 3.4, '#46525a', { arch: 0.6 }); win(18.2, 4.8, 1.8, 2.2, { arch: 0.6 }); cornice(L, h - 0.6, '#d3bf9c', 0.5); }, r: (L, h) => { plinth(L, 1); piers(2, L, h, 0.8, '#8f4a35'); wins(2, L, 1.6, 2, 5.4, b1); cornice(L, h - 0.6, '#d3bf9c', 0.5); } });
      gable(4, 28.4, 21, 7.4, 8.4, 2.3, 'x', 'slate', 'brick', { ov: 0.5, e: 0.4, gable: D => { g.beginPath(); g.arc(D / 2, 0.9, 0.6, 0, 6.3); g.fillStyle = '#d3bf9c'; g.fill(); g.beginPath(); g.arc(D / 2, 0.9, 0.42, 0, 6.3); g.fillStyle = '#3f4d57'; g.fill(); }, roof: (L, h) => { rect(2, h * 0.4, L - 4, h * 0.32, '#3d4447'); rect(2.2, h * 0.43, L - 4.4, h * 0.26, '#7c9caa'); for (let a = 2.2; a < L - 2; a += 0.9) rect(a, h * 0.42, 0.12, h * 0.28, '#3d4447'); } });
      // zauhlovací most od výsypky u koleje
      block(27.8, 34.4, 4, 4.4, 0, 3.4, 'concrete', 'tar', { l: () => rect(0.7, 0, 2.6, 2.6, '#1f1d1b') }); [[29.8, 31, 6.2], [29.8, 27.6, 10.2]].forEach(([x, y, z]) => { beam([x - 0.9, y, 0], [x - 0.6, y, z], '#5d666c', 0.3); beam([x + 0.9, y, 0], [x + 0.6, y, z], '#5d666c', 0.3); }); gallery([29.8, 36, 3.2], [29.8, 24, 14.6], 2, 2, 'sheet'); block(25, 22, 6, 2.2, 14.4, 2.4, 'sheet', 'sheetR');
      // rozvodna: transformátory a portály s izolátory
      const pg = x => { beam([x, 39.4, 0], [x, 39.4, 6.4], '#6d767d', 0.24); beam([x, 44.6, 0], [x, 44.6, 6.4], '#6d767d', 0.24); beam([x, 39.2, 6.2], [x, 44.8, 6.2], '#6d767d', 0.26); if (mode === 'draw') [40.4, 42, 43.6].forEach(y => { seg(proj(x, y, 6.1), proj(x, y, 5), '#7d4632', 0.55); }); };
      pg(4); if (mode === 'draw') [40.4, 42, 43.6].forEach(y => seg(proj(4, y, 5), proj(13, y, 5), 'rgba(35,38,42,.75)', 0.14)); pg(13);
      const tr = (x, y) => { block(x, y, 2.6, 2, 0.3, 2.5, '#7c9184', '#93a89a', { l: L => { for (let a = 0.2; a < L; a += 0.4) rect(a, 0.2, 0.2, 2, 'rgba(20,30,26,.5)'); }, r: L => { for (let a = 0.2; a < L; a += 0.4) rect(a, 0.2, 0.2, 2, 'rgba(20,30,26,.5)'); } }); if (mode === 'draw') [0.5, 1.3, 2.1].forEach(d => { const p = proj(x + d, y + 1, 2.8); seg(p, [p[0], p[1] - 2], '#7d4632', 0.6); g.fillStyle = '#d7dce1'; g.fillRect(p[0] - 0.35, p[1] - 2.5, 0.7, 0.6); }); };
      tr(6.4, 40.8); tr(15.6, 40.8); tr(19.4, 40.8); fence(2.4, 45.8, 21, 'x', { mesh: 1, h: 2 }); fence(23.4, 38.4, 7.4, 'y', { mesh: 1, h: 2 }); lamp(26, 40);
    },
    stock: m => { const n = step(m.coal, 200, 9), r = 2.2 + n * 0.46; return n ? [['c' + n, [38.6 - r * 1.15, 36.4 - r * 1.1, r * 2.3, r * 2.2, r * 0.8], () => heap(38.6, 36.4, r, r * 1.05, r * 0.66, COAL, 0.5, 31)]] : []; },
    anim(ctx, m, now, lv) {
      const f = m.coal > 0 ? 1 : 0.25; [[9.6, 9.4], [38, 9.4], [23.8, 9.4]].slice(0, lv).forEach(([x, y]) => smoke(ctx, x, y, 24.6, now, { col: WHITE, a: 0.8 * f, r: 4.4, rise: 24, n: 7, speed: 0.12 }));
      [29.4, 34.8].forEach(x => smoke(ctx, x, 20.4, 41, now, { a: 0.85 * f, r: 2.3, rise: 30, n: 7 }));
    },
  },
  [B.NUCLEAR]: nuclearArt({ proj, seg, block, cyl, dome, beam, area, yard, track, fence, lamp, rect, wins, gate, plinth, cornice, floor, heap, crate, smoke, EL, KZ, mode: () => mode, g: () => g }),
};
{ const A = breweryArt({ proj, seg, block, gable, hip, lean, cyl, cone, stack, beam, area, ruts, fence, bush, lamp, drum, sack, crate, cart, rect, win, wins, gate, plinth, cornice, floor, smoke, step, mode: () => mode, g: () => g, kit: () => K }); PLANTS[B.HOPYARD] = A.hopyard; PLANTS[B.BREWERY] = A.brewery; PLANTS[B.VINEYARD] = A.vineyard; }   // chmelnice, pivovar, vinohrad
PLANTS[B.SANDPIT] = sandpitArt({ proj, block, gable, heap, area, fence, beam, gate, wins, floor, step, mode: () => mode, g: () => g });   // pískovna (sandpitart.js)
PLANTS[B.HQ] = hqArt({ proj, block, gable, hip, beam, area, ruts, fence, bush, lamp, rect, win, wins, gate, plinth, cornice, floor, g: () => g });   // sídlo firmy (hqart.js)
