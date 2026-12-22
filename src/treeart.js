// Stromy na mapě, celé kreslené kódem (žádné obrázky). Mapu ani plátno hry neznají: renderer.js se zeptá,
// jaké stromy na poli rostou (forestTrees, plantedTrees), a nakreslí je hotovými obrázky z drawTree().
// Druhy a jejich podoby (varianty) jsou pevně dané, každá se nakreslí jen jednou do společného plátna (atlasu)
// v měřítku mapy. Obrázků je proto vždy nejvýš tolik, kolik je podob dohromady (TOTAL).
// Souřadnice: pata kmene je [0, 0], y roste dolů, jednotka = pixel mapy. Světlo jde zleva shora jako u budov.
import { hash } from './generation.js';

export const TREE_H = 21;                                  // nejvyšší strom v pixelech mapy (podle toho se hlídá voda a přesahy)
const BOX = { x: -9.5, y: -TREE_H - 1, w: 19, h: 25 };      // místo pro jeden strom v atlasu (od paty kmene)
const REACH = { spruce: [7.6, 22], pine: [8.2, 21], oak: [8.6, 20], birch: [5.8, 19.5], bush: [4.6, 6], sapling: [4.4, 11], stump: [2.8, 3.5] };   // kam druh opravdu sahá (do stran, nahoru); jen tolik se kopíruje
const VARIANTS = { spruce: 6, pine: 3, oak: 6, birch: 3, bush: 3, sapling: 4, stump: 2 };   // kolik podob má který druh
const SIZES = [1, 0.84, 0.93, 0.8, 0.97, 0.88];              // různé velikosti stromů (podle podoby)
const COLS = 6, FIRST = {};
const TOTAL = Object.keys(VARIANTS).reduce((n, k) => { FIRST[k] = n; return n + VARIANTS[k]; }, 0);

// ---------- pomocné kreslení ----------
let g = null, seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // stejná podoba vyjde pokaždé stejně
const rr = (a, b) => a + (b - a) * rnd();
const rgb = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
// Barva z palety [tmavá … světlá] podle osvětlení t (0 = stín, 1 = plné světlo).
function tone(pal, t) {
  t = Math.max(0, Math.min(0.999, t)) * (pal.length - 1); const i = t | 0, f = t - i, a = pal[i], b = pal[i + 1];
  return 'rgb(' + a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(',') + ')';
}
const pals = list => list.map(p => p.split(' ').map(rgb));
function poly(pts, col) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = col; g.fill(); }
function oval(x, y, rx, ry, col, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 6.2832); g.fillStyle = col; g.fill(); }
function stroke(pts, col, w) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = col; g.lineWidth = w; g.stroke(); }
// Trs listí: kulatý tvar s nepravidelným okrajem.
function tuft(x, y, rx, ry, col, rough = 0.16, n = 9) {
  const p = []; for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + rr(-0.2, 0.2), r = 1 + rr(-rough, rough); p.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]); }
  g.beginPath();
  for (let i = 0; i <= n; i++) { const a = p[i % n], b = p[(i + 1) % n], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; if (i) g.quadraticCurveTo(a[0], a[1], mx, my); else g.moveTo(mx, my); }
  g.fillStyle = col; g.fill();
}
// Kmen od paty do výšky h: levá strana na světle, pravá ve stínu; bend = o kolik se nahoře vychýlí.
function trunk(h, w0, w1, bend, light, dark) {
  const m = bend * 0.35;
  poly([[-w0 - 0.35, 0.15], [-w0 * 0.8, -h * 0.25], [m - (w0 + w1) / 2, -h * 0.55], [bend - w1, -h], [bend + w1, -h], [m + (w0 + w1) / 2, -h * 0.55], [w0 * 0.8, -h * 0.25], [w0 + 0.35, 0.15], [0, 0.6]], light);
  poly([[0.05, 0.6], [0.1, -h * 0.25], [m + 0.1, -h * 0.55], [bend + w1 * 0.1, -h], [bend + w1, -h], [m + (w0 + w1) / 2, -h * 0.55], [w0 * 0.8, -h * 0.25], [w0 + 0.35, 0.15]], dark);
}

// ---------- jednotlivé druhy ----------
const SPRUCE = pals(['#12301f #1e4a2d #2c6239 #41804a #5c9a58', '#132f22 #1e492f #2c613c #437d4d #63975f', '#17331c #26502a #386a36 #528847 #72a358']);
// Smrk: patra větví odspodu nahoru, každé z několika větví s nepravidelnými konci; vlevo světlejší, pod patrem stín.
function spruce(v, H = 19.6, W = 6.1, n = 7) {
  const pal = SPRUCE[v % 3]; if (v & 1) { W *= 0.86; H += 0.6; } if (v > 3) { H -= 2.4; W *= 1.05; }
  trunk(4, 0.75, 0.6, 0, '#6b4a30', '#46301f');
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1), yb = -2 - f * (H - 5), hw = W * Math.pow(1 - f, 0.9) + 0.75, yt = yb - 4.6 + f * 1.4, m = Math.max(3, 7 - Math.round(f * 4)), skew = rr(-0.4, 0.4) * (1 - f);
    const at = (u, out) => [skew + u * hw * out * rr(0.9, 1.12), yb + (1 - u * u) * hw * 0.22 + rr(-0.4, 0.4) - (1 - out) * 3.4];
    const tips = [], gaps = [];
    for (let j = 0; j < m; j++) tips.push(at(m > 1 ? j / (m - 1) * 2 - 1 : 0, 1));
    for (let j = 0; j <= m; j++) gaps.push(at((j - 0.5) / (m - 1) * 2 - 1, 0.74));
    gaps[0] = [skew - hw * 0.66, yb - 1.5]; gaps[m] = [skew + hw * 0.66, yb - 1.5];
    const rim = []; for (let j = 0; j < m; j++) rim.push(gaps[j], tips[j]); rim.push(gaps[m], [0, yt]);
    g.globalAlpha = 0.55; poly(rim.map(p => [p[0] * 0.96 + 0.25, p[1] + 0.95]), tone(pal, 0)); g.globalAlpha = 1;   // stín pod patrem
    for (let j = 0; j < m; j++) { const u = j / (m - 1) * 2 - 1; poly([[skew * 0.3, yt], gaps[j], tips[j], gaps[j + 1]], tone(pal, 0.46 - u * 0.36 + rr(-0.09, 0.09) + f * 0.08)); }
    for (let j = 0; j < Math.ceil(m / 2); j++) { const t = tips[j], c = gaps[j + 1]; stroke([[t[0] * 0.95, t[1] - 0.35], [(t[0] + c[0]) / 2 * 0.8, (t[1] + yt) / 2]], tone(pal, 0.86 - j * 0.12), 0.45); }   // osvětlené větvičky
  }
  poly([[-0.55, -H + 1.6], [0, -H - 0.9], [0.55, -H + 1.6]], tone(pal, 0.6));
}
const PINE = pals(['#1c3a26 #2d5535 #467445 #64915a #84ab6c', '#1a3826 #2a5236 #406e45 #5f8b57 #82a86c', '#233a20 #38572c #537639 #72934b #93ae62']);
// Borovice: vysoký rezavý kmen a nahoře plochá koruna z oddělených pater jehličí.
function pine(v) {
  const pal = PINE[v], b = [0.9, -1.1, 0.3][v];
  trunk(17, 0.85, 0.45, b, '#a8683f', '#6d3f28');
  poly([[-1.1, 0.15], [-0.75, -5], [-0.1, -4.2], [0.6, -5.2], [1.15, 0.15], [0, 0.6]], '#6f5240'); poly([[0.1, 0.6], [0.1, -4.4], [0.6, -5.2], [1.15, 0.15]], '#4b382d');   // dole šedohnědá kůra
  const L = [[-3.5, -12.6, 3.1, 1.5], [3.7, -13.6, 3, 1.5], [-0.6 + b, -14.4, 3, 1.5], [-2.9 + b, -16.4, 3.4, 1.7], [2.6 + b, -16.9, 3.2, 1.7], [b, -18.5, 3.6, 1.8]];
  if (v === 1) { L[0][1] -= 0.9; L[1][1] += 1.6; L[1][0] -= 0.4; } if (v === 2) { L.splice(2, 1); L[0][0] += 0.5; L[0][1] += 1.2; }
  L.forEach(([x, y, rx], i) => { if (i < 3) stroke([[b * 0.6, y + 2.6], [x * 0.55, y + 1.1], [x, y + 0.5]], '#7d4c30', 0.6); });
  L.forEach(([x, y, rx, ry]) => {
    const lit = 0.52 - x * 0.055 - (y + 15) * 0.03;
    tuft(x + 0.35, y + 0.75, rx, ry, tone(pal, lit - 0.5), 0.2, 11); tuft(x, y, rx * 0.96, ry * 0.9, tone(pal, lit - 0.12), 0.22, 11);
    tuft(x - rx * 0.18, y - ry * 0.32, rx * 0.66, ry * 0.5, tone(pal, lit + 0.16), 0.25, 9);
    for (let i = 0; i < 9; i++) { const a = rr(0, 6.28), d = rr(0.4, 1.08), px = x + Math.cos(a) * rx * d, py = y + Math.sin(a) * ry * d; stroke([[px, py + 0.3], [px + rr(-0.6, 0.6), py - 0.6]], tone(pal, lit + 0.12 - Math.cos(a) * 0.18 - Math.sin(a) * 0.3), 0.4); }   // jehličí na okraji
  });
}
// Koruna listnatého stromu: trsy listí od spodních k horním, každý má tmavý spodek, střed a světlou plošku vlevo nahoře; po okraji drobné listy.
function crown(cx, cy, RX, RY, pal, n, r, leaves, solid = 1) {
  const c = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + rr(-0.25, 0.25), d = rr(0.58, 0.76); c.push([cx + Math.cos(a) * RX * d, cy + Math.sin(a) * RY * d, r * rr(0.85, 1.15)]); }
  c.push([cx + rr(-0.6, 0.6), cy + 1, r * 1.2], [cx - RX * 0.2, cy - RY * 0.26, r * 1.12]);
  c.sort((p, q) => q[1] - p[1]);
  const lit = (x, y) => 0.5 - (x - cx) / RX * 0.24 - (y - cy) / RY * 0.3;
  if (solid) tuft(cx + 0.3, cy + 0.5, RX * 0.8, RY * 0.8, tone(pal, 0.05), 0.1, 11);
  c.forEach(([x, y, q]) => {
    const t = lit(x, y);
    tuft(x + q * 0.12, y + q * 0.2, q * 1.04, q * 0.96, tone(pal, t - 0.32), 0.14); tuft(x - q * 0.06, y - q * 0.08, q * 0.9, q * 0.8, tone(pal, t), 0.16);
    tuft(x - q * 0.24, y - q * 0.32, q * 0.52, q * 0.42, tone(pal, t + 0.2), 0.22, 8);
  });
  for (let i = 0; i < leaves; i++) { const a = rr(0, 6.28), d = Math.sqrt(rr(0.12, 1.12)), x = cx + Math.cos(a) * RX * d, y = cy + Math.sin(a) * RY * d; oval(x, y, rr(0.35, 0.62), rr(0.25, 0.42), tone(pal, lit(x, y) + rr(-0.3, 0.34)), rr(0, 3)); }
}
const OAK = pals(['#1f3d1a #2f5a24 #467a31 #639a42 #8cb95a', '#24421c #386128 #528238 #72a34b #9bc066', '#29411a #435f24 #638232 #85a245 #abbf60']);
// Dub (0, 2, 4: široká koruna) a buk (1, 3, 5: užší a vyšší, hladký šedý kmen).
function oak(v) {
  const pal = OAK[v % 3], beech = v & 1;
  if (beech) trunk(8, 0.95, 0.6, 0.2, '#8d8577', '#5d574d'); else trunk(7, 1.15, 0.8, -0.3, '#6e5238', '#453222');
  stroke([[0, -5], [-2.4, -8]], beech ? '#7a7366' : '#5a4230', 0.8); stroke([[0.1, -5], [2.6, -8.2]], beech ? '#5d574d' : '#453222', 0.8);
  if (beech) crown(0, -12.1, 5.7, 6.6 - (v === 5 ? 1.2 : 0), pal, 8, 2.5, 30); else crown(rr(-0.4, 0.4), -10.7, 7.1 - (v === 4 ? 0.9 : 0), 5.9 - (v === 4 ? 0.7 : 0), pal, 9, 2.75, 34);
}
const BIRCH = pals(['#3d6228 #5c8436 #7fa648 #a3c262 #c8da86', '#456a2a #668d39 #8bae4c #b0c868 #d2de8c', '#3a6330 #568540 #78a653 #9cc26c #c2d98f']);
// Bříza: štíhlý bílý kmen s černými skvrnami a řídká světlá koruna, kterou je kmen vidět.
function birch(v) {
  const pal = BIRCH[v], b = [0.8, -0.9, 0.4][v], H = [18, 17, 18.8][v], x = y => (y / H) * (y / H) * b;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stroke([[x(8 + i * 2.5), -7 - i * 2.6], [s * 1.6 + b * 0.5, -9.4 - i * 2.5], [s * rr(2.6, 3.4), -9.2 - i * 2.4]], '#6f6a62', 0.35);
  crown(b * 0.6 + 0.2, -11.6, 3.9, 5.6, pal, 7, 1.55, 16, 0);
  trunk(H - 2, 0.72, 0.3, b, '#f2f0e8', '#b9b6ac');
  for (let y = 0.9; y < H - 4; y += rr(1.1, 2)) { const w = rr(0.45, 0.95), l = rnd() < 0.5; g.fillStyle = '#26241f'; g.fillRect(x(y) + (l ? -0.7 : 0.75 - w), -y, w, rr(0.28, 0.6)); }
  poly([[-1.05, 0.15], [-0.7, -1.3], [0, -0.7], [0.7, -1.5], [1.05, 0.15], [0, 0.6]], '#3a352e');   // tmavá pata kmene
  [[-1.7, -8.6], [1.9, -9.6], [-0.5, -12], [1.5, -13.2], [-1.5, -14.9], [0.5, -16.6]].forEach(([dx, y]) => { const cx = dx + b * 0.6, t = 0.55 - dx * 0.07 - (y + 12) * 0.025; tuft(cx + 0.2, y + 0.3, 1.5, 1.15, tone(pal, t - 0.25), 0.24); tuft(cx - 0.1, y - 0.1, 1.25, 0.85, tone(pal, t + 0.08), 0.26); });
  for (let i = 0; i < 46; i++) { const a = rr(0, 6.28), d = Math.sqrt(rr(0.05, 1.15)), px = b * 0.6 + Math.cos(a) * 4.4 * d, py = -11.4 + Math.sin(a) * 6.3 * d; oval(px, py, rr(0.28, 0.46), rr(0.32, 0.6), tone(pal, 0.55 - Math.cos(a) * d * 0.22 - Math.sin(a) * d * 0.26 + rr(-0.2, 0.25)), rr(-0.4, 0.4)); }
}
function bush(v) {
  const pal = OAK[v];
  [[1.6, -1.5, 1.7], [-1.6, -1.6, 1.8], [0.1, -2.5, 2]].forEach(([x, y, q]) => { const t = 0.5 - x * 0.09; tuft(x + 0.25, y + 0.3, q * 1.06, q * 0.9, tone(pal, t - 0.38), 0.14); tuft(x, y - 0.05, q * 0.92, q * 0.74, tone(pal, t - 0.02), 0.18); tuft(x - 0.45, y - 0.6, q * 0.5, q * 0.36, tone(pal, t + 0.24), 0.24, 8); });
  for (let i = 0; i < 12; i++) { const a = rr(0, 6.28); oval(Math.cos(a) * rr(1.4, 3.2), -2 + Math.sin(a) * rr(0.8, 2), 0.36, 0.26, tone(pal, 0.5 - Math.cos(a) * 0.2 - Math.sin(a) * 0.3), rr(0, 3)); }
  if (v === 2) for (let i = 0; i < 6; i++) oval(rr(-2.6, 2.4), rr(-3.8, -1), 0.3, 0.3, '#f1ece0');   // kvetoucí keř
}
// Mladý stromek: 0 a 1 jehličnatý, 2 a 3 listnatý na tenkém kmínku.
function sapling(v) {
  if (v < 2) { spruce(v ? 2 : 0, 8.2, 2.9, 4); return; }
  const pal = v === 2 ? OAK[1] : BIRCH[0];
  trunk(5, 0.42, 0.28, v === 2 ? 0.2 : -0.3, v === 2 ? '#7a5c40' : '#eceadf', v === 2 ? '#4f3a28' : '#aeab9f');
  crown(0, -5.9, 2.5, 2.7, pal, 5, 1.15, 12);
}
function stump(v) {
  const r = v ? 1.25 : 1.6;
  poly([[-r - 0.4, 0.2], [-r, -1.7], [r, -1.7], [r + 0.5, 0.3], [0, 0.9]], '#5b432e'); poly([[0.2, 0.9], [0.3, -1.7], [r, -1.7], [r + 0.5, 0.3]], '#3f2d1f');
  oval(0, -1.7, r, r * 0.5, '#c79a62'); oval(0, -1.7, r * 0.66, r * 0.32, '#dcb67e'); oval(0, -1.7, r * 0.25, r * 0.12, '#a87b48');
}
const PAINT = { spruce, pine, oak, birch, bush, sapling, stump };

const sizeOf = t => t.kind === 'bush' || t.kind === 'sapling' || t.kind === 'stump' ? 1 : SIZES[t.v];

// ---------- společné plátno hotových stromů (atlas) ----------
let atlas = null, atlasG = null, atlasS = 0, lastS = 0, ready = [];
export function clearTrees() { if (atlas) atlas.width = 0; atlas = null; atlasS = 0; }
// Připraví atlas pro měřítko S (kolik bodů plátna má jeden pixel mapy). Při změně měřítka se stromy nakreslí znovu.
// smooth = přiblížení se mění plynule (velké přiblížení): během změny se používá starý atlas a nový se nakreslí, až se přiblížení ustálí.
export function setTreeScale(S, smooth) {
  const still = S === lastS; lastS = S;
  if (atlas && (atlasS === S || (smooth && !still && S < atlasS * 1.6 && S > atlasS * 0.6))) return atlasS !== S;   // true = je potřeba ještě jeden snímek
  if (!atlas) { atlas = document.createElement('canvas'); atlasG = atlas.getContext('2d'); }
  atlas.width = Math.ceil(BOX.w * S) * COLS; atlas.height = Math.ceil(BOX.h * S) * Math.ceil(TOTAL / COLS);   // nastavení velikosti plátno vymaže
  atlasS = S; ready = []; return false;
}
function prepare(t, i, ax, ay) {   // nakreslí podobu stromu do jejího políčka v atlasu (jen poprvé)
  const k = atlasS * sizeOf(t);
  ready[i] = true; g = atlasG; g.setTransform(k, 0, 0, k, ax - BOX.x * atlasS, ay - BOX.y * atlasS); g.lineCap = g.lineJoin = 'round';
  seed = 7919 + i * 104729; PAINT[t.kind](t.v);
}
// Nakreslí strom t = { kind, v, s } patou kmene do bodu (x, y); s = zmenšení proti atlasu. clip = [x0, y0, x1, y1]: jen část stromu v tomto obdélníku.
// Strom v měřítku atlasu se jen zkopíruje na celé body plátna (rychlé a ostré), jinak se obrázek zmenší. tr = posun a měřítko plátna { a, e, f }, na kterém má drawTree kreslit v bodech plátna.
export function drawTree(ctx, t, x, y, clip, tr) {
  const i = FIRST[t.kind] + t.v, cw = Math.ceil(BOX.w * atlasS), ch = Math.ceil(BOX.h * atlasS), ax = i % COLS * cw, ay = (i / COLS | 0) * ch, R = REACH[t.kind];
  const u = Math.floor((-R[0] - BOX.x) * atlasS), v = Math.floor((-R[1] - BOX.y) * atlasS), w = cw - 2 * u, h = ch - v;   // používaná část políčka
  if (tr) {   // strom mimo plátno se přeskočí
    const k = t.s * tr.a / atlasS, m = Math.abs(k - 1) < 1e-6 ? 1 : k, px = Math.round(x * tr.a + tr.e + (BOX.x * atlasS + u) * m), py = Math.round(y * tr.a + tr.f + (BOX.y * atlasS + v) * m);
    if (px > ctx.canvas.width || py > ctx.canvas.height || px + w * m < 0 || py + h * m < 0) return;
    if (!ready[i]) prepare(t, i, ax, ay);
    ctx.drawImage(atlas, ax + u, ay + v, w, h, px, py, w * m, h * m); return;
  }
  if (!ready[i]) prepare(t, i, ax, ay);
  const k = t.s / atlasS, x0 = x + (BOX.x + u / atlasS) * t.s, y0 = y + (BOX.y + v / atlasS) * t.s;   // k = kolik pixelů mapy má jeden bod atlasu
  if (!clip) { ctx.drawImage(atlas, ax + u, ay + v, w, h, x0, y0, w * k, h * k); return; }
  const a = Math.max(x0, clip[0]), b = Math.max(y0, clip[1]), c = Math.min(x0 + w * k, clip[2]), d = Math.min(y0 + h * k, clip[3]);
  if (c > a && d > b) ctx.drawImage(atlas, ax + u + (a - x0) / k, ay + v + (b - y0) / k, (c - a) / k, (d - b) / k, a, b, c - a, d - b);
}
// Přidá do cesty p vržený stín stromu (doprava dolů, od světla). Všechny stíny se pak vyplní najednou, aby se překryté neztmavovaly.
const SHADOW = { spruce: [4.6, 6.4, 2.3], pine: [6.4, 4.4, 2], oak: [4.2, 7, 3], birch: [4.6, 5.2, 1.9], bush: [1, 3.4, 1.4], sapling: [1.8, 2.7, 1.1], stump: [0.7, 2, 0.9] };   // vzdálenost, délka a šířka
const RING = Array.from({ length: 14 }, (_, i) => [Math.cos(i / 14 * 6.2832), Math.sin(i / 14 * 6.2832), i % 2 ? 1 : -1]);
function ring(p, x, y, a, b, r, rough) {   // ovál z úseček (vyplní se rychleji než elipsa), rough = nerovný okraj jako od listí
  const c = Math.cos(r), s = Math.sin(r);
  for (let i = 0; i < 14; i++) { const [u, v, w] = RING[i], q = 1 + w * rough * 0.5, X = u * a * q, Y = v * b * q; if (i) p.lineTo(x + X * c - Y * s, y + X * s + Y * c); else p.moveTo(x + X * c - Y * s, y + X * s + Y * c); }
  p.closePath();
}
export function treeShadow(p, t, x, y) {
  const [d, a, b] = SHADOW[t.kind], k = t.s * sizeOf(t), cx = x + d * 0.9 * k, cy = y + d * 0.42 * k, r = 0.4;
  ring(p, cx, cy, a * k, b * k, r, 0.08);
  if (t.kind !== 'bush' && t.kind !== 'stump') ring(p, x, y + 0.2, 2.4 * k, 1.1 * k, 0, 0);   // tma u paty kmene
}

// ---------- jaké stromy na poli rostou ----------
const SPOTS = [[2, 1], [-7, 3], [7, 5], [-1, 8]];   // místa pat kmenů na poli (od středu pole)
// Ráz lesa se mění pozvolna: někde převládají smrky, jinde listnáče nebo borovice (0 = jehličnatý, 1 = listnatý).
const stand = (x, y) => 0.5 + 0.27 * Math.sin(x * 0.31 + y * 0.17 + 1.1) + 0.23 * Math.sin(y * 0.37 - x * 0.21);
function species(x, y, j) {
  const a = hash(x * 7 + j, y * 3 + j), b = hash(x * 13 + j * 5, y * 17 + 3), leafy = 0.12 + 0.76 * stand(x, y);
  const dry = stand(y + 40, x - 25);   // kde je sucho, rostou borovice a břízy
  if (a >= leafy) return b < 0.1 + 0.34 * (dry > 0.6 ? 1 : 0) ? 'pine' : 'spruce';
  return b < 0.14 + 0.28 * (dry > 0.55 ? 1 : 0) ? 'birch' : 'oak';
}
function treeAt(x, y, j, kind) {
  const h = hash(x * 3 + j * 11, y * 5 + j * 7), u = hash(x * 19 + j, y * 23 + j * 3), w = hash(x * 29 + j * 13, y * 31 + 7), sp = SPOTS[j];
  return { kind, v: Math.floor(h * VARIANTS[kind]), s: 1, x: sp[0] + (u - 0.5) * 2.4, y: sp[1] + (w - 0.5) * 1.8 };
}
const byDepth = (a, b) => a.y - b.y;
// Stromy lesního pole. stock = zbylé dřevo (čím méně, tím méně stromů), max = kolik stromů nejvýš (kvalita grafiky), low = nižší stromy (před tratí nebo silnicí, aby nezakrývaly vozidla).
// Druh, podoba i místo stromu závisí jen na poli a pořadí stromu, takže se při posunu mapy ani při kácení nemění.
export function forestTrees(x, y, stock, max, low) {
  const gap = hash(x * 5, y * 11) < 0.35, full = Math.max(1, max - (gap ? 1 : 0)), n = Math.max(1, Math.min(full, Math.ceil(stock / 5))), out = [];   // část polí je řidší, aby byla mezi stromy vidět zem
  for (let j = 0; j < n; j++) out.push(treeAt(x, y, j, species(x, y, j)));
  for (let j = n; j < full; j++) out.push(treeAt(x, y, j, 'stump'));   // vykácené stromy nechají pařez
  if (max > 1 && stock > 5) { const h = hash(x * 17 + 5, y * 9 + 2), j = gap ? max - 1 : 3; if (h < (gap ? 0.75 : 0.18)) out.push(treeAt(x, y, j, h < (gap ? 0.4 : 0.1) ? 'bush' : 'sapling')); }   // podrost ve volném místě
  if (low) out.forEach(t => { t.s *= 0.84; });
  return out.sort(byDepth);
}
// Vysázené stromky (stupeň růstu 0 až 2) stojí tam, kde z nich vyroste les, jehličnaté tam, kde budou jehličnany.
export function plantedTrees(x, y, stage, max) {
  const out = [];
  for (let j = 0; j < max; j++) { const t = treeAt(x, y, j, 'sapling'), k = species(x, y, j); t.v = (k === 'spruce' || k === 'pine' ? 0 : 2) + (t.v & 1); t.s = [0.5, 0.7, 0.9][stage]; out.push(t); }
  return out.sort(byDepth);
}
// Oddálená mapa: na poli lesa jsou jen dvě jednoduché koruny v barvách druhů, které na něm opravdu rostou. Vrací [x, y, poloměr, tmavá, světlá].
const FAR = { spruce: ['#1f4a2e', '#35703f'], pine: ['#2c5535', '#4a7848'], oak: ['#34612a', '#5a8f3c'], birch: ['#517a34', '#82a84b'] };
export const farTrees = (x, y, stock) => (stock > 5 ? [0, 2] : [0]).map(j => { const t = treeAt(x, y, j, 'oak'); return [t.x * 0.8 - 1, t.y - 5, 3.4 + t.v * 0.2, ...FAR[species(x, y, j)]]; });
export const bushFor = (x, y, r) => ({ kind: 'bush', v: Math.floor(hash(x * 41, y * 43) * VARIANTS.bush), s: r / 2.6 });   // keř u domu
