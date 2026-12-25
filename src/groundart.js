// Podklad mapy kreslený kódem (žádné obrázky): louka, břehy, voda, půda pod lesem a podniky, povrch štěrku a silnic.
// renderer.js zavolá paintGround() pro jeden obdélník mezipaměti; vodu pod ním kreslí každý snímek paintWater().
// Vše vychází jen z polohy (hash), takže se při posunu ani překreslení nic nezmění.
// Souřadnice: pixely mapy (pole 32 × 16). Textury se nakreslí jednou pro dané měřítko S (bodů plátna na pixel mapy) a pak se jen vkládají.
import { N, NY, TW, TH, T, B, HSTEP, isRoadBld } from './config.js';
import { state } from './state.js';
import { hash, makeRng } from './generation.js';
import { tileCorners, foundLevel, maxHeight, landCorners } from './world.js';
import { drawTree, bushFor, TREE_H } from './treeart.js';
import { paintFields, isCrop } from './fields.js';
import { look, inSeason, snowOn, snowVeil, SNOW_RGB, GRASS_VEIL, LITTER } from './seasons.js';

const HW = TW / 2, HH = TH / 2, TAU = 6.2832;
const inM = (x, y) => x >= 0 && y >= 0 && x < N && y < NY;
const isW = (x, y) => inM(x, y) && state.map[y][x] === T.WATER;
const smooth = t => t * t * (3 - 2 * t), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function canvasOf(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
// Plynulý šum podle polohy; px, py = po kolika buňkách se opakuje (0 = neopakuje se).
function noise(x, y, px = 0, py = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi), m = (a, p) => p ? ((a % p) + p) % p : a;
  const h = (a, b) => hash(m(a, px) + 17, m(b, py) + 31), a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ---------- textury ----------
const TINT_W = 256, TINT_H = 128, TINT_PX = 8;   // odstíny louky: obrázek 256 × 128, jeden bod = 8 px mapy (opakuje se po 64 polích)
const MEADOW = [[86, 137, 58], [101, 154, 66], [122, 168, 76], [150, 172, 86]];   // od svěží po suchou trávu
let tintCv = null, tintP = null;
// Tráva jako vrstvy výplní zdola nahoru, stejně jako ji skládá paintGround (hrbol a svahy u portálu tunelu): louka, sníh, stébla, závoj období, sněhové skvrny. Volá se pro každou vrstvu fill(výplň, krytí).
export function meadowLayers(g, S, lod, fill) {
  const lv = look.level; fill(tintP || '#6a9a48', 1); if (lv) fill(snowVeil([0, 0.3, 0.6, 0.96][lv] / look.snow), 1);
  if (!lod) fill(texture('grass', S > 4 ? 4 : S), lv === 3 ? 0.13 : 1);
  if (lv < 3 && GRASS_VEIL[look.leaf]) fill(GRASS_VEIL[look.leaf], 1); if (lv) fill(snowPatches(g), 1);
}
function tint() {
  if (tintCv) return tintCv;
  tintCv = canvasOf(TINT_W, TINT_H); const g = tintCv.getContext('2d'), im = g.createImageData(TINT_W, TINT_H);
  for (let y = 0; y < TINT_H; y++) for (let x = 0; x < TINT_W; x++) {
    const n = 0.5 * noise(x / 32, y / 16, 8, 8) + 0.3 * noise(x / 12.8 + 50, y / 6.4, 20, 20) + 0.2 * noise(x / 4 + 90, y / 2, 64, 64);
    const t = clamp((n - 0.24) / 0.52, 0, 0.999) * 2.7, i = Math.min(2, t | 0), f = t - i, a = MEADOW[i], b = MEADOW[i + 1], k = (y * TINT_W + x) * 4;
    for (let c = 0; c < 3; c++) im.data[k + c] = a[c] + (b[c] - a[c]) * f; im.data[k + 3] = 255;
  }
  g.putImageData(im, 0, 0); return tintCv;
}
// Prázdné opakující se plátno w × h px mapy; put(x, y, r, fn) nakreslí fn i přes okraj na protější straně.
function tile(w, h, R, paint) {
  const cv = canvasOf(Math.max(1, Math.round(w * R)), Math.max(1, Math.round(h * R))), g = cv.getContext('2d'); g.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0); g.lineCap = 'round';
  paint(g, (x, y, r, fn) => { for (const dx of x < r ? [0, w] : x > w - r ? [0, -w] : [0]) for (const dy of y < r ? [0, h] : y > h - r ? [0, -h] : [0]) fn(x + dx, y + dy); });
  const p = g.createPattern(cv, 'repeat'); p.setTransform(new DOMMatrix().scale(w / cv.width, h / cv.height)); return p;
}
// Stébla: tisíce krátkých tahů v několika odstínech, místy hustší trsy.
function grassTile(R) {
  return tile(256, 128, R, (g, put) => {
    const r = makeRng(11), far = R < 1.3;
    [['rgba(42,86,26,.34)', 1500], ['rgba(58,110,36,.38)', 1100], ['rgba(170,200,98,.36)', 1200], ['rgba(205,214,130,.32)', 520]].forEach(([col, n], k) => {
      g.strokeStyle = col; g.lineWidth = far ? 0.75 : 0.36; g.beginPath();
      for (let i = 0; i < (far ? n * 0.4 : n); i++) {
        let x = r() * 256, y = r() * 128; if (noise(x / 16, y / 8, 16, 16) < r() * 0.75) { x = r() * 256; y = r() * 128; }
        const h = 0.7 + r() * 1.3, l = (r() - 0.45) * 0.9; put(x, y, 2.5, (X, Y) => { g.moveTo(X, Y); g.lineTo(X + l, Y - h); });
      }
      g.stroke();
    });
  });
}
// Zrnitý povrch: kamínky s tmavým spodkem. base = null: jen rozházené kameny na průhledném pozadí (měkký okraj štěrku).
function gravelTile(R, base, cols, n, r0, r1, seed, dark) {
  return tile(64, 64, R, (g, put) => {
    const r = makeRng(seed); if (base) { g.fillStyle = base; g.fillRect(0, 0, 64, 64); } if (R < 1.3) { n *= 0.6; r0 *= 1.2; }
    for (let i = 0; i < n; i++) { const x = r() * 64, y = r() * 64, a = r0 + r() * (r1 - r0), c = cols[r() * cols.length | 0]; put(x, y, 2, (X, Y) => { if (dark) { g.fillStyle = dark; g.beginPath(); g.ellipse(X + 0.12, Y + a * 0.42, a, a * 0.66, 0, 0, TAU); g.fill(); } g.fillStyle = c; g.beginPath(); g.ellipse(X, Y, a, a * 0.66, 0, 0, TAU); g.fill(); }); }
  });
}
// Vlnky na vodě: krátké vodorovné obloučky, světlé a tmavé.
function waveTile(R) {
  return tile(192, 96, R, (g, put) => {
    const r = makeRng(5);
    [['rgba(255,255,255,.17)', 90], ['rgba(14,52,92,.2)', 110]].forEach(([c, n]) => { g.strokeStyle = c; g.beginPath(); g.lineWidth = 0.7;
      for (let i = 0; i < n; i++) { const x = r() * 192, y = r() * 96, w = 2 + r() * 4.5; put(x, y, 8, (X, Y) => { g.moveTo(X - w, Y); g.quadraticCurveTo(X - w / 2, Y - 1.1, X, Y); g.quadraticCurveTo(X + w / 2, Y + 0.9, X + w, Y); }); } g.stroke(); });
  });
}
// Sníh na zemi: v prvních stupních jen místy (1 a 2), při plném sněhu jemné závěje. Jeden bod = 2 px mapy, stačí pro všechna přiblížení.
const patches = [];
function snowPatches(g) {
  const lv = look.level; if (patches[lv]) return patches[lv];
  const w = 256, h = 128, cv = canvasOf(w, h), c = cv.getContext('2d'), im = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const n = 0.55 * noise(x / 16, y / 8, 16, 16) + 0.3 * noise(x / 6.4 + 50, y / 3.2, 40, 40) + 0.15 * noise(x / 2 + 90, y, 128, 128), k = (y * w + x) * 4;
    if (lv === 3) { const q = clamp((n - 0.5) * 3, -1, 1); im.data[k] = q > 0 ? 255 : 176; im.data[k + 1] = q > 0 ? 255 : 194; im.data[k + 2] = q > 0 ? 255 : 220; im.data[k + 3] = Math.abs(q) * (q > 0 ? 110 : 62); continue; }
    SNOW_RGB.forEach((v, i) => { im.data[k + i] = v; }); im.data[k + 3] = 235 * smooth(clamp((n - (lv === 1 ? 0.5 : 0.36)) / 0.12, 0, 1));
  }
  c.putImageData(im, 0, 0); const p = g.createPattern(cv, 'repeat'); p.setTransform(new DOMMatrix().scale(2)); return (patches[lv] = p);
}
const MAKE = {
  grass: grassTile, wave: waveTile,
  ballast: R => gravelTile(R, '#857e72', ['#aea696', '#9a9183', '#746d62', '#8e8374', '#bdb5a7', '#807769'], 1500, 0.42, 0.85, 21, 'rgba(48,42,34,.55)'),
  scatter: R => gravelTile(R, null, ['#968c7c', '#857b6b', '#a69c8b', '#726a5c'], 560, 0.4, 0.8, 23, 'rgba(48,46,28,.4)'),
  soil: R => gravelTile(R, null, ['rgba(92,76,52,.5)', 'rgba(176,160,126,.5)', 'rgba(120,102,72,.5)', 'rgba(150,140,118,.55)'], 520, 0.25, 0.6, 27, null),
  road: R => gravelTile(R, '#8f8a7b', ['rgba(255,250,230,.1)', 'rgba(60,54,42,.11)', 'rgba(255,250,230,.07)', 'rgba(40,36,28,.08)'], 1500, 0.2, 0.5, 31, null),
  verge: R => gravelTile(R, '#77705f', ['#8b8370', '#655e4e', '#7d8558', '#968d79'], 900, 0.35, 0.8, 33, null),
  // zasněžená silnice: uježděný sníh prosvítá šedou vozovkou, krajnice je bílá (vlastní textury, protože pásy sousedních polí se překrývají)
  roadSnow: R => gravelTile(R, '#b9babb', ['rgba(255,255,255,.3)', 'rgba(110,108,104,.16)', 'rgba(255,255,255,.22)', 'rgba(90,88,84,.12)'], 1500, 0.2, 0.6, 31, null),
  vergeSnow: R => gravelTile(R, '#e2e7ec', ['#f2f5f8', '#d3dae2', '#eef2f6', '#c4c8c8'], 900, 0.35, 0.8, 33, null),
};
// Textura vozovky a krajnice podle toho, jestli leží sníh.
export const roadTex = (name, S) => texture(look.level > 1 ? name + 'Snow' : name, S);
const sets = new Map();   // měřítko -> textury (nejvýš tři měřítka)
export function texture(name, S) {
  let s = sets.get(S); if (!s) { if (sets.size > 2) sets.delete(sets.keys().next().value); sets.set(S, s = {}); }
  return s[name] || (s[name] = MAKE[name](S));
}

// ---------- drobnosti na louce ----------
// Hotové obrázky v jednom plátně; políčko 16 × 12 px mapy, bod [8, 9] = místo na zemi.
const CW = 16, CH = 12, OX = 8, OY = 9;
const blades = (g, r, x, y, n, w, h, cols) => { for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1 + (r() - 0.5) * 0.3, q = h * (1 - Math.abs(u) * 0.45) * (0.75 + r() * 0.4); g.strokeStyle = cols[r() * cols.length | 0]; g.lineWidth = 0.38; g.beginPath(); g.moveTo(x + u * w * 0.4, y); g.quadraticCurveTo(x + u * w * 0.5, y - q * 0.6, x + u * w, y - q); g.stroke(); } };
const dot = (g, x, y, r, c, k = 0.8) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * k, 0, 0, TAU); g.fill(); };
const GREEN = ['#3f7a2b', '#5c9a3a', '#7fb350', '#98bf62'], DRY = ['#86994a', '#9cab58', '#b0b66c', '#76903f'], FERN = ['#2f6426', '#447f30', '#5c9640'];
const petals = (cols, n) => (g, r) => {
  for (let i = 0; i < n; i++) { const a = r() * TAU, d = Math.pow(r(), 1.2) * 6 + 0.3, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.55; blades(g, r, x, y + 0.4, 2, 0.5, 1.1, GREEN); dot(g, x + 0.1, y - 0.55, 0.38, 'rgba(30,50,16,.35)'); dot(g, x, y - 0.78, 0.28 + r() * 0.12, cols[r() * cols.length | 0]); }
};
const stone = (g, x, y, s) => { dot(g, x + 0.5 * s, y + 0.15, 1.5 * s, 'rgba(24,40,16,.3)', 0.45); g.fillStyle = '#77746b'; g.beginPath(); g.moveTo(x - 1.4 * s, y); g.lineTo(x - 0.9 * s, y - 1.1 * s); g.lineTo(x + 0.3 * s, y - 1.4 * s); g.lineTo(x + 1.3 * s, y - 0.6 * s); g.lineTo(x + 1.3 * s, y + 0.1 * s); g.lineTo(x, y + 0.4 * s); g.fill();
  g.fillStyle = '#a8a497'; g.beginPath(); g.moveTo(x - 1.3 * s, y - 0.2 * s); g.lineTo(x - 0.9 * s, y - 1.1 * s); g.lineTo(x + 0.3 * s, y - 1.4 * s); g.lineTo(x + 0.4 * s, y - 0.6 * s); g.lineTo(x - 0.3 * s, y - 0.1 * s); g.fill(); };
const SPRITES = [
  (g, r) => { dot(g, 0.3, 0.1, 1.7, 'rgba(30,66,18,.3)', 0.4); blades(g, r, 0, 0.2, 9, 1.8, 3, GREEN); },
  (g, r) => { dot(g, 0.3, 0.1, 2.2, 'rgba(30,66,18,.28)', 0.4); blades(g, r, -1, 0, 7, 1.5, 2.4, GREEN); blades(g, r, 1.2, 0.5, 7, 1.4, 2, GREEN); },
  (g, r) => { dot(g, 0, 0.2, 4.4, 'rgba(70,96,34,.2)', 0.42); for (let i = 0; i < 9; i++) blades(g, r, (r() - 0.5) * 8, (r() - 0.5) * 3, 4, 0.9, 2.6, DRY); },
  petals(['#f7f5ea', '#ffffff', '#f2ecd2'], 11), petals(['#f3d94a', '#f7e67a', '#e9c53a'], 12), petals(['#b79ad8', '#8f7cc9', '#d7c3ea'], 10), petals(['#d8433a', '#e2604f', '#f3e9d2'], 8),
  petals(['#f7f5ea', '#ffffff', '#f2ecd2'], 7), petals(['#f3d94a', '#f7e67a', '#e9c53a'], 8), petals(['#b79ad8', '#8f7cc9', '#d7c3ea'], 8), petals(['#d8433a', '#e2604f', '#f3e9d2'], 5),
  petals(['#f7f5ea', '#ffffff', '#f2ecd2'], 15), petals(['#f3d94a', '#f7e67a', '#e9c53a'], 15), petals(['#b79ad8', '#8f7cc9', '#d7c3ea'], 12), petals(['#d8433a', '#e2604f', '#f3e9d2'], 9),
  g => stone(g, 0, 0, 1), g => { stone(g, -1.6, -0.6, 0.75); stone(g, 0.8, 0.5, 1.05); },
  (g, r) => { for (let i = 0; i < 9; i++) dot(g, (r() - 0.5) * 6, (r() - 0.5) * 2.4, 2.1, 'rgba(140,116,78,.17)', 0.5); for (let i = 0; i < 10; i++) dot(g, (r() - 0.5) * 7, (r() - 0.5) * 3, 0.32, i % 2 ? '#a5916b' : '#7c6848'); blades(g, r, 3.4, 0.8, 5, 1.2, 1.8, GREEN); },
  (g, r) => { for (let i = 0; i < 5; i++) blades(g, r, (r() - 0.5) * 7, (r() - 0.5) * 3, 5, 1.3, 1.9, FERN); },
  (g, r) => { for (let i = 0; i < 4; i++) blades(g, r, (r() - 0.5) * 6, (r() - 0.5) * 2.4, 4, 0.9, 2.5, ['#a08f62', '#b8a878', '#8a7a52', '#c9bb8e']); },   // suchá tráva (zima)
];
const [TUFT, TUFT2, TALL, WHITE, , , , , , , , , , , , STONE, STONES, BARE, FERNS, STRAW] = SPRITES.map((_, i) => i);
let atlas = null, atlasS = 0;
function sprite(g, i, x, y, S) {
  if (!atlas || atlasS !== S) {
    atlas = canvasOf(Math.ceil(CW * S) * SPRITES.length, Math.ceil(CH * S)); atlasS = S; const a = atlas.getContext('2d'); a.lineCap = 'round';
    SPRITES.forEach((f, k) => { a.setTransform(S, 0, 0, S, k * Math.ceil(CW * S) + OX * S, OY * S); f(a, makeRng(k * 97 + 5)); });
  }
  const w = Math.ceil(CW * S), [l, t, r, b] = i < TALL ? [2.8, 4.2, 3.4, 1.4] : i >= STONE && i <= STONES ? [3.4, 2.6, 3.4, 1.4] : [7.6, 5.2, 7.6, 2.8], u = Math.floor((OX - l) * S), v = Math.floor((OY - t) * S), cw = Math.ceil((l + r) * S), ch = Math.ceil((t + b) * S);   // kopíruje se jen využitá část políčka
  g.drawImage(atlas, i * w + u, v, cw, ch, x - OX + u / S, y - OY + v / S, cw / S, ch / S);
}
function details(g, S, x, y, X, Y, z) {
  const put = (i, k) => { const u = 0.12 + 0.76 * hash(x * 3 + k * 7, y * 5 + k), v = 0.12 + 0.76 * hash(x * 11 + k, y * 13 + k * 5); sprite(g, i, X + (u - v) * HW, Y + (u + v) * HH - z(u, v), S); };
  if (state.map[y][x] === T.FOREST) { if (look.level === 3) return; if (hash(x * 9, y * 4) < 0.7) put(FERNS, 1); if (hash(x * 4, y * 9) < 0.35) put(TUFT2, 2); return; }
  const h = hash(x * 3 + 1, y * 7 + 2), h2 = hash(x * 5 + 3, y * 2 + 9), wild = noise(x / 5 + 7, y / 5 + 3);
  const warm = inSeason(), snow = look.level === 3;
  if (!snow) { if (h < 0.72) put(!warm ? (look.leaf === 'bare' ? STRAW : TALL) : h < 0.36 ? TUFT : TUFT2, 1); if (h2 < 0.4) put(warm ? TUFT : STRAW, 2); }
  if (!warm) { if (snow && h < 0.14) put(STRAW, 5); }   // na podzim a v zimě jen suchá tráva, žádné květy
  else if (wild > 0.6 && h2 > 0.35) { const k = Math.floor(noise(x / 9 + 40, y / 9) * 7.9) % 4; put(WHITE + k + 4 * (h * 2.99 | 0), 3); if (h > 0.6) put(WHITE + (h2 > 0.65 ? 1 : 0) + 4 * (h2 * 2.99 | 0), 4); }
  else if (h2 > 0.965) put(WHITE + (h * 4 | 0), 3);
  if (wild < 0.32 && h < 0.4) put(warm ? TALL : STRAW, 5);
  if (h > 0.955) put(STONE, 6); else if (h > 0.935) put(STONES, 6); else if (h > 0.9) { if (!snow) put(BARE, 6); } else if (h > 0.87) { const u = 0.3 + 0.4 * h2, t = bushFor(x, y, 1.7 + h2 * 0.7); g.fillStyle = 'rgba(14,34,14,.25)'; g.beginPath(); g.ellipse(X + (u - 0.5) * HW + 1, Y + (u + 0.5) * HH - z(u, 0.5) - 0.2, 3.4 * t.s, 1.3 * t.s, 0, 0, TAU); g.fill(); drawTree(g, t, X + (u - 0.5) * HW, Y + (u + 0.5) * HH - z(u, 0.5)); }
}

// ---------- pole a břehy ----------
const SIDE = [[0, -1], [1, 0], [0, 1], [-1, 0]];                 // strana i vede z rohu i do rohu i + 1 (rohy: 0 horní, 1 pravý, 2 dolní, 3 levý) a sousedí s tímto polem
const DIAG = [[-1, -1], [1, -1], [1, 1], [-1, 1]], CO = [[0, 0], [1, 0], [1, 1], [0, 1]];
const CUT = 0.32;                                               // jak velký kus rohu břehu se zaoblí
const bump = (cx, cy) => 0.03 + 0.09 * hash(cx * 7 + 3, cy * 13 + 1);   // o kolik břeh v rohu mřížky přesahuje do vody
// Obrys pole u vody: rovné hrany k sousedům, k vodě zvlněný břeh se zaoblenými rohy. L = plocha, S = břehová čára.
function landPath(L, Sh, x, y, X, Y, c) {
  const hz = (u, v) => (c[0] * (1 - u) * (1 - v) + c[1] * u * (1 - v) + c[2] * u * v + c[3] * (1 - u) * v) * HSTEP;
  const pt = (u, v) => [X + (u - v) * HW, Y + (u + v) * HH - hz(clamp(u, 0, 1), clamp(v, 0, 1))];   // za hranou pole už se výška nemění (voda je na hladině 0)
  const wet = SIDE.map(([dx, dy]) => isW(x + dx, y + dy));
  const cut = state.bld[y][x] || state.road[y][x] || state.rail[y][x] ? 0.12 : CUT, dry = i => { const [dx, dy] = DIAG[i]; return inM(x + dx, y + dy) && !isW(x + dx, y + dy); };
  let first = true; const to = p => { if (first) { L.moveTo(p[0], p[1]); first = false; } else L.lineTo(p[0], p[1]); };
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, A = CO[i], E = [CO[j][0] - A[0], CO[j][1] - A[1]], O = SIDE[i], at = (t, o) => pt(A[0] + E[0] * t + O[0] * o, A[1] + E[1] * t + O[1] * o);
    if (!wet[i]) { if (!wet[(i + 3) % 4] || dry(i)) to(at(0, 0)); if (!wet[j] || dry(j)) to(at(1, 0)); continue; }
    const a0 = wet[(i + 3) % 4] && !dry(i) ? 1 : dry(i) ? 2 : 0, a1 = wet[j] && !dry(j) ? 1 : dry(j) ? 2 : 0;   // roh: 0 břeh pokračuje rovně, 1 špička pevniny (zaoblí se), 2 kout zálivu (vyplní se)
    const gx = x + A[0], gy = y + A[1], u0 = a0 === 1 ? cut : a0 === 2 ? CUT : 0, u1 = a1 === 1 ? 1 - cut : a1 === 2 ? 1 - CUT : 1, h = k => hash(gx * 5 + k * 3 + i, gy * 9 + k);
    const P = [at(u0, a0 ? 0.02 : bump(gx, gy))]; for (let k = 1; k < 4; k++) P.push(at(u0 + (u1 - u0) * k / 4, 0.02 + 0.12 * h(k))); P.push(at(u1, a1 ? 0.02 : bump(x + CO[j][0], y + CO[j][1])));
    if (a0 === 2) { const q = at(0, CUT), m = at(0.07, 0.07); to(at(0, 0)); to(q); L.quadraticCurveTo(m[0], m[1], P[0][0], P[0][1]); Sh.moveTo(q[0], q[1]); Sh.quadraticCurveTo(m[0], m[1], P[0][0], P[0][1]); }
    else { if (!a0) to(at(0, 0)); to(P[0]); Sh.moveTo(P[0][0], P[0][1]); }
    for (let k = 1; k < 4; k++) { const e = k === 3 ? P[4] : [(P[k][0] + P[k + 1][0]) / 2, (P[k][1] + P[k + 1][1]) / 2]; L.quadraticCurveTo(P[k][0], P[k][1], e[0], e[1]); Sh.quadraticCurveTo(P[k][0], P[k][1], e[0], e[1]); }
    if (a1 === 1) { const q = pt(CO[j][0] + (CO[(j + 1) % 4][0] - CO[j][0]) * cut + SIDE[j][0] * 0.02, CO[j][1] + (CO[(j + 1) % 4][1] - CO[j][1]) * cut + SIDE[j][1] * 0.02), m = at(0.98, 0); L.quadraticCurveTo(m[0], m[1], q[0], q[1]); Sh.quadraticCurveTo(m[0], m[1], q[0], q[1]); }
    else to(at(1, 0));
  }
  L.closePath();
}
// Měkké plochy: barva půdy a stínování svahu se kreslí do malinkého plátna (1 bod = LOW px mapy) a zvětší se, tím se mezi poli plynule rozmažou.
const LOW = 8, PAD = 2; let low = null, mud = null;
const soilOf = (x, y) => look.level === 3 ? null : LITTER[look.leaf] && !state.bld[y][x] && state.map[y][x] === T.FOREST ? LITTER[look.leaf][hash(x, y) < 0.5 ? 0 : 1] : state.bld[y][x] === B.HOUSE ? 'rgba(120,122,80,.5)' : !state.bld[y][x] && state.map[y][x] === T.FOREST ? (hash(x, y) < 0.5 ? 'rgba(38,70,28,.62)' : 'rgba(48,76,30,.55)') : null;   // hrabanka v lese, udupaná tráva u domů
const mudOf = b => !b || b === B.HOUSE || b === B.STOP || b === B.RSTOP || b === B.AIRPORT || b === B.AIRPORT_L || b === B.HELIPORT ? null : snowOn(isRoadBld(b) ? 'rgba(150,145,128,.92)' : 'rgba(136,120,90,.95)', 0.55);   // holá zem pod podniky a zastávkami (zakryje i stébla)

// Nakreslí podklad obdélníku { x, y, w, h } (px mapy, x a y násobky LOW). each(fn) projde pole, která do něj zasahují.
// Voda je v obdélníku celá (i s mělčinou a pěnou), jen stojí; vrací plochu, na které ji paintWater() každý snímek rozvlní (null = žádná).
export function paintGround(g, S, rect, each, lod) {
  const L = new Path2D(), F = new Path2D(), Sh = new Path2D(), D = new Path2D(), W = new Path2D(), M = new Path2D(), open = [], found = [], edges = []; let rim = false, live = false, wet = false, anyF = false;
  if (!low) { low = canvasOf(1, 1); mud = canvasOf(1, 1); }
  const lw = rect.w / LOW + 2 * PAD, lh = rect.h / LOW + 2 * PAD, prep = cv => { cv.width = lw; cv.height = lh; const l = cv.getContext('2d'); l.setTransform(1 / LOW, 0, 0, 1 / LOW, PAD - rect.x / LOW, PAD - rect.y / LOW); return l; }, l = prep(low), bare = [];
  if (!tintP) { tintP = g.createPattern(tint(), 'repeat'); tintP.setTransform(new DOMMatrix().scale(TINT_PX)); }
  l.fillStyle = tintP; l.fillRect(rect.x - PAD * LOW, rect.y - PAD * LOW, rect.w + 2 * PAD * LOW, rect.h + 2 * PAD * LOW);
  const lv = look.level; if (lv) { l.fillStyle = snowVeil([0, 0.3, 0.6, 0.96][lv] / look.snow); l.fillRect(rect.x - PAD * LOW, rect.y - PAD * LOW, rect.w + 2 * PAD * LOW, rect.h + 2 * PAD * LOW); }   // sníh pod stínováním svahů
  each((x, y) => {
    const X = (x - y) * HW, Y = (x + y) * HH; if (X < rect.x - 34 || X > rect.x + rect.w + 34 || Y < rect.y - 34) return;   // dál už do obdélníku nic nezasáhne
    if (state.map[y][x] === T.WATER) {   // o kousek větší než pole: pod zaoblené břehy
      const e = 0.36, a = Math.max(0, x - e), b = Math.min(N, x + 1 + e), c = Math.max(0, y - e), d = Math.min(NY, y + 1 + e); W.moveTo((a - c) * HW, (a + c) * HH); W.lineTo((b - c) * HW, (b + c) * HH); W.lineTo((b - d) * HW, (b + d) * HH); W.lineTo((a - d) * HW, (a + d) * HH); W.closePath(); wet = true; rim = rim || !x || !y || x === N - 1 || y === NY - 1;
      if (X >= rect.x && X < rect.x + rect.w && Y + HH >= rect.y && Y + HH < rect.y + rect.h && waves(M, x, y)) live = true; return;
    }
    const c = landCorners(x, y), fnd = foundLevel(x, y) >= 0, q = [[X, Y - c[0] * HSTEP], [X + HW, Y + HH - c[1] * HSTEP], [X, Y + TH - c[2] * HSTEP], [X - HW, Y + HH - c[3] * HSTEP]];
    const fill = p => { p.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) p.lineTo(q[i][0], q[i][1]); p.closePath(); };
    if (fnd) { found.push([x, y, c, q]); fill(F); anyF = true; } else if (isW(x - 1, y) || isW(x + 1, y) || isW(x, y - 1) || isW(x, y + 1)) landPath(L, Sh, x, y, X, Y, c); else fill(L);
    const soil = soilOf(x, y), gx = (c[1] + c[2] - c[0] - c[3]) / 2, gy = (c[2] + c[3] - c[0] - c[1]) / 2, k = 0.2 * gx - 0.13 * gy;   // plocha natočená doleva nahoru (ke světlu) je světlejší, opačná tmavší
    if (soil || k) { l.beginPath(); for (let i = 0; i < 4; i++) l.lineTo(q[i][0], q[i][1]); l.closePath(); if (soil) { l.fillStyle = soil; l.fill(); } if (k) { l.fillStyle = k > 0 ? (lv === 3 ? 'rgba(255,255,255,' : 'rgba(255,246,170,') + Math.min(0.34, k * 1.15).toFixed(3) + ')' : (lv === 3 ? 'rgba(62,84,128,' : 'rgba(12,38,16,') + Math.min(0.42, -k * 1.5).toFixed(3) + ')'; l.fill(); } }
    const m = mudOf(state.bld[y][x]); if (m) { fill(D); bare.push([m, q]); }
    if (!lod && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x] && !state.tunnel[y][x]) open.push([x, y, X, Y, c]);
    if ((x === N - 1 && (c[1] || c[2])) || (y === NY - 1 && (c[3] || c[2]))) edges.push([x, y, X, Y, q]);
  });
  const all = p => { g.fillStyle = p; g.fillRect(rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8); };
  const spread = (cv, a = 0, b = 0, c = lw, d = lh) => g.drawImage(cv, a, b, c - a, d - b, rect.x + (a - PAD) * LOW, rect.y + (b - PAD) * LOW, (c - a) * LOW, (d - b) * LOW), quad = (a, b, c, d, col) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fillStyle = col; g.fill(); };
  const inside = (a, b) => { const x = (a / HW + b / HH) / 2, y = (b / HH - a / HW) / 2; return x > 0 && y > 0 && x < N && y < NY; }, low1 = rect.y + rect.h + maxHeight() * HSTEP + 8;
  const full = !wet && inside(rect.x - 8, rect.y - 8) && inside(rect.x + rect.w + 8, rect.y - 8) && inside(rect.x - 8, low1) && inside(rect.x + rect.w + 8, low1);   // samá souš uvnitř mapy: tvar pevniny není potřeba
  if (!full) { g.fillStyle = '#6a9a48'; g.fill(L); if (anyF) g.fill(F); g.globalCompositeOperation = 'source-atop'; }   // dál se kreslí jen na pevninu, voda zůstane průhledná
  spread(low); g.globalAlpha = lv === 3 ? 0.13 : 1; all(texture('grass', S)); g.globalAlpha = 1;
  if (lv < 3 && GRASS_VEIL[look.leaf]) all(GRASS_VEIL[look.leaf]); if (lv) all(snowPatches(g));
  if (bare.length) {
    const d = prep(mud), bx = [lw, lh, 0, 0]; bare.forEach(([m, q]) => { q.forEach(([X, Y]) => { const a = (X - rect.x) / LOW + PAD, b = (Y - rect.y) / LOW + PAD; bx[0] = Math.min(bx[0], a - 2); bx[1] = Math.min(bx[1], b - 2); bx[2] = Math.max(bx[2], a + 2); bx[3] = Math.max(bx[3], b + 2); }); d.beginPath(); q.forEach(p => d.lineTo(p[0], p[1])); d.fillStyle = m; d.fill(); });
    const [a, b, c, e] = [Math.max(0, Math.floor(bx[0])), Math.max(0, Math.floor(bx[1])), Math.min(lw, Math.ceil(bx[2])), Math.min(lh, Math.ceil(bx[3]))]; if (c > a && e > b) spread(mud, a, b, c, e);   // jen kus plátna, kde nějaká holá zem je
    g.fillStyle = texture('soil', S); g.fill(D);
  }
  g.lineJoin = g.lineCap = 'round';   // břeh: suchý písek, světlý pruh a mokrý okraj
  const line = (c, w, k = 0) => { g.strokeStyle = snowOn(c, k); g.lineWidth = w; g.stroke(Sh); };
  if (wet) {
    if (!lod) { line('rgba(196,178,120,.28)', 9, 0.9); line('rgba(208,190,136,.6)', 5.4, 0.9); } line('rgba(222,206,156,.85)', 3, 0.75); if (!lod) line('rgba(150,128,84,.8)', 1.1);
    g.globalCompositeOperation = 'destination-over'; if (rim) { g.save(); g.clip(W); }   // voda se podloží pod břeh (co se kreslí dřív, je nahoře); na okraji mapy nesmí mělčina přetéct ven
    if (!lod) { line('rgba(236,248,248,.5)', 2.8); g.fillStyle = texture('wave', S); g.fill(W); line('rgba(118,186,184,.36)', 9, 0.7);   // v zimě led u břehu
      line('rgba(82,160,176,.3)', 17); } g.fillStyle = '#34759f'; g.fill(W); if (rim) g.restore();
  }
  g.globalCompositeOperation = 'source-over'; g.lineJoin = 'miter'; g.lineCap = 'butt';
  paintFields(g, S, each, lod);   // políčka kolem farem
  open.forEach(([x, y, X, Y, c]) => isCrop(x, y) || details(g, S, x, y, X, Y, (u, v) => (c[0] * (1 - u) * (1 - v) + c[1] * u * (1 - v) + c[2] * u * v + c[3] * (1 - u) * v) * HSTEP));
  if (anyF) {   // základy staveb na svahu: opěrné zdi od rovné plošiny dolů k terénu souseda na východní a jižní hraně
    found.forEach(([x, y, c, q]) => {
      const e = inM(x + 1, y) ? landCorners(x + 1, y) : [0, 0, 0, 0], s = inM(x, y + 1) ? landCorners(x, y + 1) : [0, 0, 0, 0];
      const wall = (a, b, da, db, col, joint) => { if (da <= 0 && db <= 0) return; const A = q[a], C = q[b], ha = Math.max(0, da) * HSTEP, hb = Math.max(0, db) * HSTEP; quad(A, C, [C[0], C[1] + hb], [A[0], A[1] + ha], col);
        if (lod) return; g.strokeStyle = joint; g.lineWidth = 0.35; g.beginPath(); for (let z = 2.6; z < Math.max(ha, hb); z += 2.6) { const t0 = ha >= z ? 0 : (z - ha) / (hb - ha), t1 = hb >= z ? 1 : (ha - z) / (ha - hb); g.moveTo(A[0] + (C[0] - A[0]) * t0, A[1] + (C[1] - A[1]) * t0 + z); g.lineTo(A[0] + (C[0] - A[0]) * t1, A[1] + (C[1] - A[1]) * t1 + z); } g.stroke(); };
      wall(1, 2, c[1] - e[0], c[2] - e[3], '#7f7a6c', '#6a6558'); wall(3, 2, c[3] - s[0], c[2] - s[1], '#a09a88', '#8a8474');
    });
  }
  edges.forEach(([x, y, X, Y, q]) => {   // okraj mapy: boční stěna hlíny dolů k hladině 0
    if (x === N - 1) quad(q[1], q[2], [X, Y + TH + 3], [X + HW, Y + HH + 3], '#6b5a3f'); if (y === NY - 1) quad(q[3], q[2], [X, Y + TH + 3], [X - HW, Y + HH + 3], '#866f4e');
  });
  return live ? M : null;
}

// Přidá do cesty M vodní pole, které se může vlnit: ne pod mostem a ne tam, kam sahají stromy a domy z mezipaměti. U břehu je plocha menší, aby vlnky nejezdily po písku.
function waves(M, x, y) {
  if (state.bridge[y][x]) return false;
  for (let j = -1; j <= 3; j++) for (let i = -1; i <= 3; i++) {
    const a = x + i, b = y + j, d = i + j; if (d < 0 || !inM(a, b)) continue;
    if ((state.map[b][a] === T.FOREST || state.bld[b][a] === B.HOUSE) && (d < 2 || Math.max(...tileCorners(a, b)) * HSTEP + (state.bld[b][a] ? 40 : TREE_H + 3) > d * HH)) return false;
  }
  const land = (i, j) => inM(x + i, y + j) && !isW(x + i, y + j), q = 0.17, u0 = land(-1, 0) ? q : 0, u1 = land(1, 0) ? 1 - q : 1, v0 = land(0, -1) ? q : 0, v1 = land(0, 1) ? 1 - q : 1;
  [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].forEach(([u, v], i) => { const X = (x + u - y - v) * HW, Y = (x + u + y + v) * HH; if (i) M.lineTo(X, Y); else M.moveTo(X, Y); }); M.closePath(); return true;
}
// Pohyblivé vlnky nad stojící vodou (každý snímek): list = plochy z paintGround() viditelných obdélníků, now = čas v sekundách (0 = animace vypnutá), S = měřítko textury.
export function paintWater(g, list, now, S) {
  if (!now) return; const p = texture('wave', S), k = 1 / S;
  p.setTransform(new DOMMatrix().translate(now * 2.4 % 192 + 70, 40 + Math.sin(now * 0.8)).scale(k)); g.fillStyle = p; list.forEach(w => { if (w) g.fill(w); });
  p.setTransform(new DOMMatrix().scale(k));
}
