// Kreslení na canvas. Jen čte stav hry, nic nepočítá. Vše je kreslené kódem (žádné obrázky).
import { N, TW, TH, T, B, SIZE } from './config.js';
import { state } from './state.js';
import { cam } from './camera.js';
import { hash } from './generation.js';
import { canPlace } from './buildings.js';
import { settings } from './settings.js';

const HW = TW / 2, HH = TH / 2;
const P = (x, y) => [(x - y) * HW, (x + y) * HH];   // bod mapy (v polích) -> bod v "světě"
const GRASS = ['#6fae52', '#68a64b', '#77b45a'], FOREST = ['#4d8a3a', '#48823a'], DIRT = ['#8d8266', '#867b60'];
// Kvalita grafiky: kolik bodů se kreslí (dpr), od kdy se zjednoduší (lod), kolik stromů na poli a jestli se animuje voda a kouř.
const QUALITY = {
  low:    { dpr: 1,   lod: 1.3, trees: 2, anim: false, vignette: false },
  medium: { dpr: 1.5, lod: 1.0, trees: 3, anim: true,  vignette: true },
  high:   { dpr: 2,   lod: 0.8, trees: 4, anim: true,  vignette: true },
};
const Q = () => QUALITY[settings.quality] || QUALITY.medium;
let canvas, ctx, dpr = 1, now = 0, vw = 0, vh = 0;

export function initRenderer(c) { canvas = c; ctx = c.getContext('2d'); resize(); window.addEventListener('resize', resize); }
// Přepočítá rozlišení plátna (volá se i po změně kvality v Nastavení).
export function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, Q().dpr);
  canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr); draw();
}

// ---------- pomocné kreslení ----------
const cache = {};
function shade(hex, f) {   // zesvětlí (f > 1) nebo ztmaví (f < 1) barvu
  f = Math.round(f * 50) / 50; const k = hex + f; if (cache[k]) return cache[k];
  const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, v * f)) | 0;
  return (cache[k] = 'rgb(' + c((n >> 16) & 255) + ',' + c((n >> 8) & 255) + ',' + c(n & 255) + ')');
}
function poly(pts, fill) {
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function line(a, b, col, w) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); }
function diamond(sx, sy, col) { poly([[sx, sy], [sx + HW, sy + HH], [sx, sy + TH], [sx - HW, sy + HH]], col); }
function ellipse(x, y, rx, ry, col) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.2832); ctx.fillStyle = col; ctx.fill(); }
function circle(x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = col; ctx.fill(); }

// Kvádr na mapě: pole [x0, x0+w] × [y0, y0+d] (v polích), výška od z0 do z0+h (pixely). Vidět je levá a pravá stěna a horní plocha.
function box(x0, y0, w, d, z0, h, col, topCol) {
  const zt = z0 + h, A = P(x0, y0), Bb = P(x0 + w, y0), C = P(x0 + w, y0 + d), D = P(x0, y0 + d);
  poly([[D[0], D[1] - z0], [C[0], C[1] - z0], [C[0], C[1] - zt], [D[0], D[1] - zt]], shade(col, 0.82));    // levá stěna
  poly([[Bb[0], Bb[1] - z0], [C[0], C[1] - z0], [C[0], C[1] - zt], [Bb[0], Bb[1] - zt]], shade(col, 0.62)); // pravá stěna
  poly([[A[0], A[1] - zt], [Bb[0], Bb[1] - zt], [C[0], C[1] - zt], [D[0], D[1] - zt]], topCol || shade(col, 1.12)); // horní plocha
}
// Obdélník na levé stěně kvádru (okna, dveře): u0..u1 = část šířky (0 až 1), z0..z1 = výška.
function wallL(x0, y0, w, d, u0, u1, z0, z1, col) {
  const a = P(x0 + w * u0, y0 + d), b = P(x0 + w * u1, y0 + d);
  poly([[a[0], a[1] - z0], [b[0], b[1] - z0], [b[0], b[1] - z1], [a[0], a[1] - z1]], col);
}
function wallR(x0, y0, w, d, u0, u1, z0, z1, col) {
  const a = P(x0 + w, y0 + d * u0), b = P(x0 + w, y0 + d * u1);
  poly([[a[0], a[1] - z0], [b[0], b[1] - z0], [b[0], b[1] - z1], [a[0], a[1] - z1]], col);
}
function label(text, sx, sy, color) {
  const w = text.length * 5.6 + 8;   // tmavý podklad, aby byl text čitelný na čemkoli
  ctx.fillStyle = 'rgba(20,28,27,.72)'; ctx.fillRect(sx - w / 2, sy - 9, w, 12);
  ctx.fillStyle = color; ctx.fillText(text, sx, sy);
}

// ---------- terén ----------
const inM = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
const isWater = (x, y) => inM(x, y) && state.map[y][x] === T.WATER;
const NB = [[-1, 0], [0, -1], [1, 0], [0, 1]];   // sousedé: západ, sever, východ, jih

// Hrany pole (k = 0 západní, 1 severní, 2 východní, 3 jižní) jako dvojice bodů.
function edge(sx, sy, k) {
  const Tt = [sx, sy], R = [sx + HW, sy + HH], Bm = [sx, sy + TH], L = [sx - HW, sy + HH];
  return [[Tt, L], [Tt, R], [R, Bm], [L, Bm]][k];
}

function tree(cx, by, kind) {
  ellipse(cx, by, 5, 1.8, 'rgba(0,0,0,.22)');                 // stín
  ctx.fillStyle = '#5a3b22'; ctx.fillRect(cx - 1, by - 4, 2, 4);
  if (kind === 0) {   // smrk
    poly([[cx, by - 17], [cx + 5.5, by - 7], [cx - 5.5, by - 7]], '#2b6a38');
    poly([[cx, by - 11], [cx + 7, by - 2], [cx - 7, by - 2]], '#245c31');
    poly([[cx, by - 17], [cx, by - 7], [cx - 5.5, by - 7]], '#3a8346');
    poly([[cx, by - 11], [cx, by - 2], [cx - 7, by - 2]], '#2f7340');
  } else {            // listnatý strom
    circle(cx, by - 9, 6, '#4a9338'); circle(cx + 2, by - 11, 4.5, '#5fae45'); circle(cx - 2, by - 12, 3, '#78c258');
  }
}
const TREE_SPOTS = [[2, -4], [-7, -1], [7, 0], [-1, 4]];

function groundTile(x, y, sx, sy, lod) {
  const t = state.map[y][x], h = hash(x, y), b = state.bld[y][x];
  if (t === T.WATER) {
    const wv = Math.sin(now * 1.4 + x * 0.9 + y * 0.6) * 0.5 + 0.5;
    diamond(sx, sy, shade('#3a86c2', 0.88 + 0.2 * wv));
    if (!lod && h > 0.5) {   // třpyt
      const ph = (now * 0.5 + h * 7) % 1, a = Math.sin(ph * 3.14);
      line([sx - 5 + ph * 8, sy + HH - 2 + h * 3], [sx - 1 + ph * 8, sy + HH - 2 + h * 3], 'rgba(255,255,255,' + (0.5 * a).toFixed(2) + ')', 1);
    }
    NB.forEach(([dx, dy], k) => { if (inM(x + dx, y + dy) && !isWater(x + dx, y + dy)) { const e = edge(sx, sy, k); line(e[0], e[1], 'rgba(255,255,255,' + (0.35 + 0.2 * wv).toFixed(2) + ')', 1.6); } });
    return;
  }
  let col;
  if (b) col = b >= B.DEPOT && b <= B.UNLOAD ? '#9b9686' : DIRT[(h * 2) | 0];
  else if (t === T.FOREST) col = FOREST[(h * 2) | 0];
  else col = GRASS[(h * 3) | 0];
  diamond(sx, sy, col);
  // plastický dojem: světlé horní hrany, tmavé spodní (při oddálení se vynechává)
  if (!lod) {
  ctx.beginPath(); ctx.moveTo(sx - HW, sy + HH); ctx.lineTo(sx, sy); ctx.lineTo(sx + HW, sy + HH); ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - HW, sy + HH); ctx.lineTo(sx, sy + TH); ctx.lineTo(sx + HW, sy + HH); ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.stroke();
  }
  if (!lod && !b && t === T.GRASS) {   // trsy trávy a květiny
    const h2 = hash(x * 3 + 1, y * 7 + 2), h3 = hash(x * 5 + 3, y * 2 + 9);
    if (h > 0.45) { ctx.fillStyle = '#58933f'; const gx = sx + (h2 - 0.5) * 16, gy = sy + HH + (h3 - 0.5) * 7; ctx.fillRect(gx, gy, 1, 2); ctx.fillRect(gx + 2, gy + 1, 1, 2); }
    if (h3 > 0.92) circle(sx + (h2 - 0.5) * 14, sy + HH + (h - 0.5) * 6, 1.1, h2 > 0.5 ? '#f3e86a' : '#f4f4f0');
  }
  NB.forEach(([dx, dy], k) => { if (isWater(x + dx, y + dy)) { const e = edge(sx, sy, k); line(e[0], e[1], '#d6c68f', 2.4); } });   // písčitý břeh
}

// Cesta a most: ramena od středu pole ke spojeným sousedům.
const ARMS = [[1, 0, 0.5, 1.5], [-1, 0, -0.5, 0.5], [0, 1, -0.5, 1.5], [0, -1, 0.5, 0.5]];
function roadLayer(x, y, sx, sy, bridge) {
  const cx = sx, cy = sy + HH, ends = [];
  ARMS.forEach(([dx, dy, a, b]) => {
    const nx = x + dx, ny = y + dy; if (!inM(nx, ny)) return;
    const pass = state.road[ny][nx] || state.bridge[ny][nx] || (state.bld[ny][nx] >= B.DEPOT && state.bld[ny][nx] <= B.UNLOAD);
    if (pass || (bridge && state.map[ny][nx] !== T.WATER)) ends.push([sx + a * HW, sy + b * HH]);
  });
  const lift = bridge ? 2 : 0;
  if (bridge) { ellipse(cx, cy + 3, 7, 3.5, 'rgba(0,0,0,.22)'); ends.forEach(e => line([cx, cy + 3], [e[0], e[1] + 3], 'rgba(0,0,0,.2)', 7)); }
  const c0 = [cx, cy - lift];
  ends.forEach(e => line(c0, [e[0], e[1] - lift], bridge ? '#5c4125' : '#5f5c52', bridge ? 9 : 8));
  circle(c0[0], c0[1], bridge ? 4.4 : 4, bridge ? '#5c4125' : '#5f5c52');
  ends.forEach(e => line(c0, [e[0], e[1] - lift], bridge ? '#a67c4a' : '#8d897a', bridge ? 6.6 : 6));
  circle(c0[0], c0[1], bridge ? 3.2 : 3, bridge ? '#a67c4a' : '#8d897a');
  ctx.setLineDash(bridge ? [1.2, 2.6] : [3, 3]);
  ends.forEach(e => line(c0, [e[0], e[1] - lift], bridge ? 'rgba(80,55,30,.55)' : '#e6dfae', bridge ? 6.4 : 0.9));
  ctx.setLineDash([]);
}

// ---------- budovy ----------
function drawLumber(ox, oy) {
  const stock = state.bw[oy][ox] || 0;
  box(ox + 0.35, oy + 0.3, 1.35, 1.1, 0, 9, '#8a6238');                    // hlavní chata
  box(ox + 0.2, oy + 0.15, 1.65, 1.4, 9, 3, '#5a3b22', '#7a3b25');         // střecha
  box(ox + 0.6, oy + 0.5, 0.9, 0.7, 12, 2, '#6a2f20', '#9a4a33');
  wallL(ox + 0.35, oy + 0.3, 1.35, 1.1, 0.12, 0.34, 0, 6, '#3a2412'); wallL(ox + 0.35, oy + 0.3, 1.35, 1.1, 0.5, 0.82, 3, 7, '#f1dc9a');
  wallR(ox + 0.35 + 1.0, oy + 0.3, 0.35, 1.1, 0.3, 0.7, 3, 7, '#d9c27a');
  box(ox + 2.0, oy + 0.45, 0.8, 0.8, 0, 6, '#7a5a35'); box(ox + 1.9, oy + 0.35, 1.0, 1.0, 6, 2, '#5a3b22', '#7a3b25');   // kůlna
  const ph = 2 + Math.min(10, stock / 3);                                    // hromada klád roste s množstvím dřeva
  box(ox + 0.4, oy + 1.75, 1.7, 0.95, 0, ph, '#9a6a3a', '#b48250');
  for (let i = 0; i < 3; i++) wallL(ox + 0.4, oy + 1.75, 1.7, 0.95, 0.04, 0.96, ph * (i + 0.5) / 3.2, ph * (i + 0.5) / 3.2 + 0.8, '#6d4524');
  box(ox + 2.35, oy + 1.9, 0.5, 0.5, 0, 3, '#c8a96a');                       // štos prken
  line(P(ox + 2.6, oy + 2.6), [P(ox + 2.6, oy + 2.6)[0], P(ox + 2.6, oy + 2.6)[1] - 15], '#6b6b6b', 1);   // vlajka
  poly([[P(ox + 2.6, oy + 2.6)[0], P(ox + 2.6, oy + 2.6)[1] - 15], [P(ox + 2.6, oy + 2.6)[0] + 7, P(ox + 2.6, oy + 2.6)[1] - 13], [P(ox + 2.6, oy + 2.6)[0], P(ox + 2.6, oy + 2.6)[1] - 11]], '#3a8a3a');
}
function drawSawmill(ox, oy, p) {
  const wood = p ? p.wood : 0, planks = p ? p.planks : 0;
  box(ox + 0.4, oy + 0.4, 2.4, 1.8, 0, 14, '#a3794a');                       // hala
  box(ox + 0.25, oy + 0.25, 2.7, 2.1, 14, 3, '#6b2f22', '#b5412f');         // střecha
  box(ox + 0.7, oy + 0.8, 2.0, 0.9, 17, 2.5, '#8a3a2a', '#c4553d');
  for (let i = 0; i < 3; i++) wallL(ox + 0.4, oy + 0.4, 2.4, 1.8, 0.08 + i * 0.12, 0.16 + i * 0.12, 6, 11, '#f1dc9a');   // okna
  wallL(ox + 0.4, oy + 0.4, 2.4, 1.8, 0.5, 0.8, 0, 11, '#3a2412'); wallL(ox + 0.4, oy + 0.4, 2.4, 1.8, 0.52, 0.78, 0, 9.5, '#5a3b22');   // vrata
  wallR(ox + 2.8, oy + 0.4, 0, 1.8, 0.2, 0.45, 5, 10, '#f1dc9a');
  box(ox + 2.45, oy + 0.55, 0.45, 0.45, 14, 17, '#7d7266');                  // komín
  box(ox + 2.4, oy + 0.5, 0.55, 0.55, 29, 2, '#4a4540');
  const [sx, sy] = P(ox + 2.67, oy + 0.77);                                  // kouř (jen když pila pracuje)
  const working = wood > 0 ? 1 : 0.35;
  for (let i = 0; i < 4; i++) { const ph = (now * 0.5 + i / 4) % 1; circle(sx + ph * 6 + Math.sin(now + i) * 1.5, sy - 32 - ph * 22, 2.5 + ph * 4, 'rgba(225,225,225,' + (0.5 * (1 - ph) * working).toFixed(2) + ')'); }
  const lh = 2 + Math.min(11, wood / 2);                                     // hromada klád před halou
  box(ox + 0.35, oy + 2.75, 2.0, 0.95, 0, lh, '#9a6a3a', '#b48250');
  for (let i = 0; i < 3; i++) wallL(ox + 0.35, oy + 2.75, 2.0, 0.95, 0.04, 0.96, lh * (i + 0.5) / 3.2, lh * (i + 0.5) / 3.2 + 0.8, '#6d4524');
  const ph2 = 2 + Math.min(14, planks / 4);                                  // štos prken vedle haly
  box(ox + 2.95, oy + 1.6, 0.85, 1.9, 0, ph2, '#d9bd82', '#ecd29a');
  for (let i = 0; i < 3; i++) wallR(ox + 2.95, oy + 1.6, 0.85, 1.9, 0.04, 0.96, ph2 * (i + 0.5) / 3.2, ph2 * (i + 0.5) / 3.2 + 0.7, '#b99c62');
}
function drawDepot(ox, oy) {
  box(ox + 0.2, oy + 0.3, 1.6, 1.4, 0, 11, '#8f949b');
  box(ox + 0.1, oy + 0.2, 1.8, 1.6, 11, 2, '#3d424a', '#565c66');
  wallL(ox + 0.2, oy + 0.3, 1.6, 1.4, 0.08, 0.46, 0, 8, '#4a5058'); wallL(ox + 0.2, oy + 0.3, 1.6, 1.4, 0.54, 0.92, 0, 8, '#4a5058');
  for (let i = 1; i < 4; i++) { wallL(ox + 0.2, oy + 0.3, 1.6, 1.4, 0.08, 0.46, i * 2, i * 2 + 0.5, '#5c636b'); wallL(ox + 0.2, oy + 0.3, 1.6, 1.4, 0.54, 0.92, i * 2, i * 2 + 0.5, '#5c636b'); }
  wallL(ox + 0.2, oy + 0.3, 1.6, 1.4, 0.0, 1.0, 9, 10.2, '#e0b030');          // žlutý pruh
}
function drawStation(ox, oy, load) {
  const roof = load ? '#3b6fb5' : '#d98a2b';
  box(ox + 0.1, oy + 0.1, 1.8, 1.8, 0, 1.5, '#cfc8b0');                       // nástupiště
  const [a, b] = P(ox + 1.0, oy + 1.9); line([a - 14, b - 1], [a + 14, b - 1], 'rgba(235,200,60,.9)', 1.2);
  [[0.25, 0.25], [1.55, 0.25], [0.25, 1.0], [1.55, 1.0]].forEach(([u, v]) => box(ox + u, oy + v, 0.1, 0.1, 1.5, 8, '#6b6b6b'));
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.55;                      // průhledná střecha, aby bylo vidět auto pod ní
  box(ox + 0.1, oy + 0.15, 1.8, 1.1, 9.5, 2.2, shade(roof, 0.8), roof);       // přístřešek
  ctx.globalAlpha = ga;
  box(ox + 1.7, oy + 1.55, 0.07, 0.07, 1.5, 12, '#555');                      // sloupek s cedulí
  box(ox + 1.55, oy + 1.5, 0.37, 0.07, 10, 5, roof, shade(roof, 1.2));
}
function drawBuilding(code, ox, oy) {
  if (code === B.LUMBER) drawLumber(ox, oy);
  else if (code === B.SAWMILL) drawSawmill(ox, oy, state.sawmills.find(s => s.x === ox && s.y === oy));
  else if (code === B.DEPOT) drawDepot(ox, oy);
  else drawStation(ox, oy, code === B.LOAD);
}

// ---------- nákladní auto ----------
function truck(k) {
  const f = k.face || 0, alongX = f % 2 === 0, sg = (f === 0 || f === 1) ? 1 : -1, L = 0.85, W = 0.42, CL = 0.3;
  const cx = k.x + 0.5, cy = k.y + 0.5, sp = P(cx, cy);
  ellipse(sp[0], sp[1] + 1, 12, 5, 'rgba(0,0,0,.25)');
  const x0 = alongX ? cx - L / 2 : cx - W / 2, y0 = alongX ? cy - W / 2 : cy - L / 2, w = alongX ? L : W, d = alongX ? W : L;
  const cabAt = sg > 0 ? L - CL : 0, bedAt = sg > 0 ? 0 : CL;
  const part = (at, len, z0, h, col, top) => alongX ? box(x0 + at, y0, len, d, z0, h, col, top) : box(x0, y0 + at, w, len, z0, h, col, top);
  if (sg < 0) part(cabAt, CL, 2, 9, '#c0392b');                               // kabina vzadu (když jede od diváka)
  part(0, L, 0, 2.5, '#2a2a2a');                                              // podvozek s koly
  part(bedAt, L - CL, 2, 4, '#7b8088');                                       // ložná plocha
  if (k.load > 0) { part(bedAt + 0.03, L - CL - 0.06, 6, 3.5, '#8b5a2b', '#a47443'); }
  if (sg > 0) part(cabAt, CL, 2, 9, '#c0392b');
  if (state.truckSel === k) { ctx.beginPath(); ctx.ellipse(sp[0], sp[1] - 3, 17, 9, 0, 0, 6.2832); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1.5; ctx.stroke(); }
}

// ---------- hlavní kreslení ----------
function footprint(ox, oy, s, col, w) {
  const a = P(ox, oy), b = P(ox + s, oy), c = P(ox + s, oy + s), d = P(ox, oy + s);
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
}

export function draw() {
  const q = Q();
  now = q.anim ? Date.now() / 1000 : 0; vw = canvas.clientWidth; vh = canvas.clientHeight;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1d2b2a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const z = cam.z, s = z * dpr; ctx.setTransform(s, 0, 0, s, cam.x * dpr, cam.y * dpr); ctx.imageSmoothingEnabled = false;

  const lod = z < q.lod;   // při oddálení se kreslí jednodušeji
  const byTile = {};     // auta podle pole, aby se kreslila ve správném pořadí s budovami
  state.trucks.forEach(k => { if (!k.out) return; const key = Math.round(k.y) * N + Math.round(k.x); (byTile[key] = byTile[key] || []).push(k); });
  // seznam viditelných polí v pořadí zezadu dopředu (x, y po dvojicích)
  const vis = [];
  for (let d = 0; d <= 2 * N - 2; d++) for (let x = Math.max(0, d - N + 1); x <= Math.min(d, N - 1); x++) {
    const y = d - x, px = (x - y) * HW * z + cam.x, py = (x + y) * HH * z + cam.y;
    if (px < -90 * z || px > vw + 90 * z || py < -140 * z || py > vh + 100 * z) continue;   // mimo obrazovku
    vis.push(x, y);
  }
  // 1. průchod: celý podklad (terén, silnice, mosty), aby nic plochého nepřekrylo auto ani budovu
  for (let i = 0; i < vis.length; i += 2) {
    const x = vis[i], y = vis[i + 1], sx = (x - y) * HW, sy = (x + y) * HH;
    groundTile(x, y, sx, sy, lod);
    if (state.road[y][x]) roadLayer(x, y, sx, sy, false);
    if (state.bridge[y][x]) roadLayer(x, y, sx, sy, true);
  }
  // náhled čáry (silnice, most, buldozer): zelená pole se postaví, červená ne
  if (state.line) state.line.tiles.forEach(t => { const p = P(t.x, t.y); diamond(p[0], p[1], t.ok ? 'rgba(80,230,80,.5)' : 'rgba(235,70,60,.5)'); });
  // 2. průchod: stromy, auta a budovy v pořadí zezadu dopředu
  for (let i = 0; i < vis.length; i += 2) {
    const x = vis[i], y = vis[i + 1], sx = (x - y) * HW, sy = (x + y) * HH, b = state.bld[y][x], t = state.map[y][x];
    if (t === T.FOREST && !b) {   // stromy: čím méně dřeva, tím méně stromů
      const n = lod ? 1 : Math.max(1, Math.min(q.trees, Math.ceil(state.stock[y][x] / 5)));
      if (lod) circle(sx, sy + HH - 3, 6.5, hash(x * 7, y * 3) < 0.55 ? '#2b6a38' : '#4a9338');
      else for (let j = 0; j < n; j++) { const sp = TREE_SPOTS[j], kind = hash(x * 7 + j, y * 3 + j) < 0.55 ? 0 : 1; tree(sx + sp[0], sy + HH + sp[1] + 5, kind); }
    }
    if (byTile[y * N + x]) byTile[y * N + x].forEach(truck);   // auto stojí před budovami za sebou a pod střechami před sebou
    if (b) { const o = state.org[y][x], sz = SIZE[b]; if (o.x + sz - 1 === x && o.y + sz - 1 === y) drawBuilding(b, o.x, o.y); }
  }
  // náhled stavby (zelený = lze postavit, červený = nelze)
  if (state.ghost) {
    const g = state.ghost, c = canPlace(g.mode, g.x, g.y);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const p = P(g.x + i, g.y + j); diamond(p[0], p[1], c.ok ? 'rgba(80,230,80,.55)' : 'rgba(235,70,60,.55)'); }
    if (c.ok) { ctx.globalAlpha = 0.65; drawBuilding(c.code, g.x, g.y); ctx.globalAlpha = 1; }
  }
  if (state.infoSel) { const o = state.infoSel, b = state.bld[o.y][o.x]; if (b) footprint(o.x, o.y, SIZE[b], '#ffe27a', 1.6); }
  ctx.font = 'bold 9px Georgia'; ctx.textAlign = 'center';
  state.lumbers.forEach(m => { const p = P(m.x + 1.5, m.y + 1.5); label('' + state.bw[m.y][m.x], p[0], p[1] - 34, '#ffe27a'); });
  state.sawmills.forEach(f => { const p = P(f.x + 2, f.y + 2); label('' + f.planks, p[0], p[1] - 52, '#f4f0e0'); });
  state.stations.forEach(st => { const p = P(st.x + 1, st.y + 1); label('Z' + st.id, p[0], p[1] - 22, st.kind === 'load' ? '#a8d4ff' : '#ffd9a0'); });
  state.pops.forEach(p => { const q = P(p.x + 0.5, p.y + 0.5); label(p.text, q[0], q[1] - 8 - p.t * 0.4, p.color || '#8dff8d'); });
  if (state.sel) footprint(state.sel.x, state.sel.y, 1, '#ffe27a', 1.5);

  // jemné ztmavení okrajů obrazovky (v nízké kvalitě se vynechává)
  if (!q.vignette) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const cw = canvas.width, ch = canvas.height, g2 = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
  g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,.38)'); ctx.fillStyle = g2; ctx.fillRect(0, 0, cw, ch);
}
