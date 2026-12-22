// Kreslení na canvas. Jen čte stav hry, nic nepočítá. Vše je kreslené kódem (žádné obrázky).
// Kvůli rychlosti na telefonu se nepohyblivé věci kreslí jednou do mezipaměti (viz část "mezipaměť").
import { N, TW, TH, T, B, SIZE, HSTEP, NEAR, isRoadBld, WAGONS, WAGON_M, LOCO_M, wagonLen, vehGap, locoLen, CARGO, REGROW_DAYS, industryOfCode } from './config.js';
import { drawCar } from './trainart.js';
import { hasPlantArt, drawPlant, plantFrame, plantsWaiting } from './factoryart.js';
import { TREE_H, clearTrees, setTreeScale, drawTree, treeShadow, forestTrees, plantedTrees, farTrees, bushFor } from './treeart.js';
import { waitingTotal } from './passengers.js';
import { state } from './state.js';
import { cam } from './camera.js';
import { hash } from './generation.js';
import { effWagons, locoOf, capOf } from './trucks.js';
import { signalRed, consistTrail } from './traffic.js';
import { isCrossing, crossingRailAxis, gateDown } from './crossing.js';
import { canPlace } from './buildings.js';
import { nearOf } from './config.js';
import { bridgeRun, deckHeight, DECK_H, btype, bridgeBase, isWired, rectDist, DOORS, depotDoor, doorFaces, bridgeAxis, stopAxis, laneAxis, slopeAxis, tileCorners, tileBase, groundAt, foundLevel, maxHeight, inTunnel, stationAtTile, stW, stH, dgLinks } from './world.js';
import { settings } from './settings.js';
import { drawPole, drawSpans, drawGantry, drawSubst, drawFeeders, powerTint, poleKeys, gantryAt } from './powerart.js';

const HW = TW / 2, HH = TH / 2;
let ROT = null;   // otočení kreslení vozidla o ±45° (šikmé koleje): { cx, cy, c, s } – body se otočí kolem středu vozidla
const P = (x, y) => {
  if (ROT) { const a = x - ROT.cx, b = y - ROT.cy; const nx = ROT.cx + a * ROT.c - b * ROT.s; y = ROT.cy + a * ROT.s + b * ROT.c; x = nx; }
  return [(x - y) * HW, (x + y) * HH];
};   // bod mapy (v polích) -> bod v "světě" (na hladině 0)
// Kopce: GZ = výška terénu v pixelech v bodě mapy, PZ = bod na povrchu terénu, tileQuad = čtyři rohy pole na jejich výškách.
const GZ = (fx, fy) => groundAt(fx, fy) * HSTEP;
const PZ = (fx, fy) => { const p = P(fx, fy); return [p[0], p[1] - GZ(fx, fy)]; };
// Opěrné zdi základu na viditelných hranách (východ a jih): od hrany plošiny dolů k terénu souseda.
function foundWalls(x, y, q4, c) {
  const e = inM(x + 1, y) ? tileCorners(x + 1, y) : [0, 0, 0, 0], s = inM(x, y + 1) ? tileCorners(x, y + 1) : [0, 0, 0, 0];
  const wall = (a, b, da, db, col) => { if (da <= 0 && db <= 0) return; poly([q4[a], q4[b], [q4[b][0], q4[b][1] + Math.max(0, db) * HSTEP], [q4[a][0], q4[a][1] + Math.max(0, da) * HSTEP]], col); };
  wall(1, 2, c[1] - e[0], c[2] - e[3], '#7f7a6c');   // východní stěna (vpravo dole)
  wall(3, 2, c[3] - s[0], c[2] - s[1], '#a09a88');   // jižní stěna (vlevo dole)
}
function tileQuad(x, y) {
  const c = tileCorners(x, y), sx = (x - y) * HW, sy = (x + y) * HH;
  return [[sx, sy - c[0] * HSTEP], [sx + HW, sy + HH - c[1] * HSTEP], [sx, sy + TH - c[2] * HSTEP], [sx - HW, sy + HH - c[3] * HSTEP]];
}
const QEDGE = [[0, 3], [0, 1], [1, 2], [3, 2]];   // hrana k (0 západ, 1 sever, 2 východ, 3 jih) jako dvojice rohů tileQuad
let maxLift = 0;   // nejvyšší výška terénu na mapě v pixelech (kvůli tomu, co je vidět)
const GRASS = ['#6fae52', '#68a64b', '#77b45a'], FOREST = ['#4d8a3a', '#48823a'], DIRT = ['#8d8266', '#867b60'];
// Kvalita grafiky: kolik bodů se kreslí (dpr), od kdy se zjednoduší (lod), kolik stromů na poli a jestli se animuje voda a kouř.
const QUALITY = {
  low:    { dpr: 1,   lod: 1.3, trees: 1, anim: false, vignette: false },
  medium: { dpr: 1.5, lod: 1.0, trees: 2, anim: true,  vignette: true },
  high:   { dpr: 2,   lod: 0.8, trees: 3, anim: true,  vignette: true },
};
const Q = () => QUALITY[settings.quality] || QUALITY.medium;
let canvas, ctx, dpr = 1, now = 0, vw = 0, vh = 0;

export function initRenderer(c) { canvas = c; ctx = c.getContext('2d'); resize(); window.addEventListener('resize', resize); }
// Přepočítá rozlišení plátna (volá se i po změně kvality v Nastavení).
export function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, Q().dpr);
  canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr);
  clearCache(); draw();
}

// ---------- pomocné kreslení ----------
const cache = {};
function shade(hex, f) {   // zesvětlí (f > 1) nebo ztmaví (f < 1) barvu
  f = Math.round(f * 50) / 50; const k = hex + f; if (cache[k]) return cache[k];
  const m = hex[0] === '#' ? null : hex.match(/\d+/g), n = m ? (m[0] << 16) + (m[1] << 8) + +m[2] : parseInt(hex.length === 4 ? hex.replace(/[^#]/g, '$&$&').slice(1) : hex.slice(1), 16), c = v => Math.max(0, Math.min(255, v * f)) | 0;   // umí i už ztmavenou barvu „rgb(…)“ (dřív z ní byla černá)
  return (cache[k] = 'rgb(' + c((n >> 16) & 255) + ',' + c((n >> 8) & 255) + ',' + c(n & 255) + ')');
}
// Totéž co shade(), ale vrací hex (barvu z té lze dál ztmavovat v box()).
function hexShade(hex, f) {
  const n = parseInt(hex.slice(1), 16), c = v => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0');
  return '#' + c((n >> 16) & 255) + c((n >> 8) & 255) + c(n & 255);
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
const cargoLook = k => k.cargo === 'mail' ? { color: '#e0b83a', top: '#f0d35a' } : CARGO[k.cargo] || CARGO.wood;   // barva nákladu na autě a vagónu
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
const STATION_TYPES_KEYS = ['stop', 'station', 'paxStop', 'paxStation'];
const inM = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
const isWater = (x, y) => inM(x, y) && state.map[y][x] === T.WATER;
const NB = [[-1, 0], [0, -1], [1, 0], [0, 1]];   // sousedé: západ, sever, východ, jih

// Hrany pole (k = 0 západní, 1 severní, 2 východní, 3 jižní) jako dvojice bodů.
function edge(sx, sy, k) {
  const Tt = [sx, sy], R = [sx + HW, sy + HH], Bm = [sx, sy + TH], L = [sx - HW, sy + HH];
  return [[Tt, L], [Tt, R], [R, Bm], [L, Bm]][k];
}

// Vlní se tahle voda? Ne pod mostem a ne vedle lesa (stromy z mezipaměti by animace vody překryla).
function animWater(x, y) {
  if (!isWater(x, y) || state.bridge[y][x]) return false;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (inM(x + dx, y + dy) && state.map[y + dy][x + dx] === T.FOREST) return false;
  // les na kopci před vodou může korunami sahat až nad ni
  if (maxLift) for (let dy = 0; dy <= 3; dy++) for (let dx = 0; dx <= 3; dx++)
    if (dx + dy > 1 && inM(x + dx, y + dy) && state.map[y + dy][x + dx] === T.FOREST && GZ(x + dx + 0.5, y + dy + 0.5) + TREE_H + 3 > (dx + dy) * HH) return false;
  return true;
}
// baked = kreslí se do mezipaměti (bez času): vlnící se voda jen v základní barvě, vlnky a její břehy přidá každý snímek waterLayer
function groundTile(x, y, sx, sy, lod, baked) {
  const t = state.map[y][x], h = hash(x, y), b = state.bld[y][x];
  if (t === T.WATER && baked && animWater(x, y)) { diamond(sx, sy, shade('#3a86c2', 0.88)); return; }
  if (t === T.WATER) {
    const wv = Math.sin((baked ? 0 : now) * 1.4 + x * 0.9 + y * 0.6) * 0.5 + 0.5;
    diamond(sx, sy, shade('#3a86c2', 0.88 + 0.2 * wv));
    if (!lod && !baked && h > 0.5) {   // třpyt
      const ph = (now * 0.5 + h * 7) % 1, a = Math.sin(ph * 3.14);
      line([sx - 5 + ph * 8, sy + HH - 2 + h * 3], [sx - 1 + ph * 8, sy + HH - 2 + h * 3], 'rgba(255,255,255,' + (0.5 * a).toFixed(2) + ')', 1);
    }
    NB.forEach(([dx, dy], k) => { if (inM(x + dx, y + dy) && !isWater(x + dx, y + dy)) { const e = edge(sx, sy, k); line(e[0], e[1], 'rgba(255,255,255,' + (0.35 + 0.2 * wv).toFixed(2) + ')', 1.6); } });
    return;
  }
  let col;
  if (b && b !== B.STOP && b !== B.RSTOP) col = isRoadBld(b) ? '#9b9686' : DIRT[(h * 2) | 0];   // průjezdná zastávka stojí na silnici v trávě
  else if (t === T.FOREST) col = FOREST[(h * 2) | 0];
  else col = GRASS[(h * 3) | 0];
  const q4 = tileQuad(x, y), c = tileCorners(x, y);
  // svah: plocha natočená doleva nahoru (ke světlu) je světlejší, opačná tmavší
  const gx = (c[1] + c[2] - c[0] - c[3]) / 2, gy = (c[2] + c[3] - c[0] - c[1]) / 2;
  poly(q4, gx || gy ? shade(col, 1 + 0.17 * gx - 0.12 * gy) : col);
  if (foundLevel(x, y) >= 0) foundWalls(x, y, q4, c);   // základ: opěrná zeď, kde plošina přečnívá nad okolním terénem
  // okraj mapy: boční stěna dolů k hladině 0
  if (x === N - 1 && (c[1] || c[2])) poly([q4[1], q4[2], [sx, sy + TH + 3], [sx + HW, sy + HH + 3]], '#6b5a3f');
  if (y === N - 1 && (c[3] || c[2])) poly([q4[3], q4[2], [sx, sy + TH + 3], [sx - HW, sy + HH + 3]], '#866f4e');
  // plastický dojem: světlé horní hrany, tmavé spodní (při oddálení se vynechává)
  if (!lod) {
  ctx.beginPath(); ctx.moveTo(q4[3][0], q4[3][1]); ctx.lineTo(q4[0][0], q4[0][1]); ctx.lineTo(q4[1][0], q4[1][1]); ctx.strokeStyle = 'rgba(255,255,255,.09)'; ctx.lineWidth = 1; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(q4[3][0], q4[3][1]); ctx.lineTo(q4[2][0], q4[2][1]); ctx.lineTo(q4[1][0], q4[1][1]); ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.stroke();
  }
  if (!lod && !b && t === T.GRASS) {   // trsy trávy a květiny (posunuté na výšku středu pole)
    const h2 = hash(x * 3 + 1, y * 7 + 2), h3 = hash(x * 5 + 3, y * 2 + 9), my = sy - GZ(x + 0.5, y + 0.5);
    if (h > 0.45) { ctx.fillStyle = '#58933f'; const gx2 = sx + (h2 - 0.5) * 16, gy2 = my + HH + (h3 - 0.5) * 7; ctx.fillRect(gx2, gy2, 1, 2); ctx.fillRect(gx2 + 2, gy2 + 1, 1, 2); }
    if (h3 > 0.92) circle(sx + (h2 - 0.5) * 14, my + HH + (h - 0.5) * 6, 1.1, h2 > 0.5 ? '#f3e86a' : '#f4f4f0');
  }
  // písčitý břeh (v mezipaměti jen k vodě, která se nevlní; břehy vlnící se vody kreslí waterLayer)
  NB.forEach(([dx, dy], k) => { if (isWater(x + dx, y + dy) && (!baked || !animWater(x + dx, y + dy))) { const e = QEDGE[k]; line(q4[e[0]], q4[e[1]], '#d6c68f', 2.4); } });
}

// ---------- silnice a mosty ----------
// Kreslí se v souřadnicích mapy (pole 1 × 1): okraje vedou podél os mapy a konce přesně po hraně pole,
// takže na sebe kusy silnice navazují bez mezer (dřív na spojích vykukovaly trojúhelníčky trávy).
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const EXT = 0.04;   // kus silnice o kousek přesahuje hranu pole, aby mezi poli nebyl vidět šev
const lifted = (pts, lift) => pts.map(([a, b]) => { const p = P(a, b); return [p[0], p[1] - lift - GZ(a, b)]; });   // body na povrchu terénu
// Obdélník od středu pole (x, y) k jeho hraně ve směru (dx, dy); w = poloviční šířka (v polích).
function armPts(x, y, dx, dy, w) {
  const cx = x + 0.5, cy = y + 0.5, ex = cx + dx * (0.5 + EXT), ey = cy + dy * (0.5 + EXT), px = -dy * w, py = dx * w;
  return [[cx + px - dx * w, cy + py - dy * w], [ex + px, ey + py], [ex - px, ey - py], [cx - px - dx * w, cy - py - dy * w]];
}
function band(x, y, arms, w, col) {
  const cx = x + 0.5, cy = y + 0.5;
  poly(lifted([[cx - w, cy - w], [cx + w, cy - w], [cx + w, cy + w], [cx - w, cy + w]], 0), col);
  arms.forEach(([dx, dy]) => poly(lifted(armPts(x, y, dx, dy, w), 0), col));
}
// Napojí se silnice na sousední pole? (silnice, zastávka, depo, nebo most, který vede tímto směrem)
function roadLink(x, y, dx, dy = 0) {   // (dx, dy) = směr od vlastního pole k sousednímu (x, y)
  if (!inM(x, y)) return false;
  const b = state.bld[y][x];
  const ax = dx ? 'x' : 'y';
  if (b === B.DEPOT) return doorFaces(x, y, -dx, -dy);   // do depa vedou silnice jen k vratům
  if (b === B.STOP) return stopAxis(x, y) === ax;   // na průjezdnou zastávku jen po její délce
  const la = state.road[y][x] && laneAxis(x, y); if (la && la !== ax) return false;   // na silnici na svahu jen po směru svahu
  if (state.tunnel[y][x] === (dx ? 1 : 2) && inTunnel(x, y)) return true;   // vjezd do silničního tunelu: silnice vede až k otvoru
  return state.road[y][x] || isRoadBld(b) || (state.bridge[y][x] && state.bridge[y][x] < 4 && bridgeAxis(x, y) === ax);
}
// Má pole silnici nakreslenou v podkladu? (silnice a vnitřek velkých zastávek)
const hasRoadLayer = (x, y) => { const b = state.bld[y][x]; return state.road[y][x] || b === B.LOAD || b === B.UNLOAD || b === B.PAX; };
// ---- koleje: štěrkové lože, pražce a dvě kolejnice; ke každému sousednímu poli s kolejí vede rameno, na svahu jen po jeho směru ----
let gauge = 0.09;   // kolejnice od osy koleje (v polích); 3D modely mají skutečný rozchod 1 435 mm = 0,06
const RAIL_ARM = [0, 0.17, 0.34];   // kde (od středu k okraji pole) leží pražce
// Ramena kolejí z pole (x, y): ke každému sousedovi s kolejí (nebo vratům železničního depa, nebo železničnímu mostu); na svahu jen po jeho směru.
function railArmsAt(x, y, sa) {
  return DIRS.filter(([dx, dy]) => inM(x + dx, y + dy) && (state.rail[y + dy][x + dx] === 1 || (state.tunnel[y + dy][x + dx] === (dx ? 3 : 4) && inTunnel(x + dx, y + dy)) || (state.bld[y + dy][x + dx] === B.RDEPOT && doorFaces(x + dx, y + dy, -dx, -dy)) || (state.bridge[y + dy][x + dx] > 3 && bridgeAxis(x + dx, y + dy) === (dx ? 'x' : 'y'))) && (!sa || sa === 'bad' || sa === (dx ? 'x' : 'y')));
}
// Zatáčka kolejí: rovná kolej se dvěma kolmými rameny bez přejezdu, budovy, mostu a svahu – vrací [rameno1, rameno2], jinak null. Kreslí se jako oblouk a vlaky po něm jedou.
function curveOf(x, y) {
  if (!inM(x, y) || !state.rail[y][x] || state.road[y][x] || state.bld[y][x] || state.bridge[y][x] || state.tunnel[y][x] || state.dg[y][x] || slopeAxis(x, y)) return null;
  const arms = railArmsAt(x, y, null);
  return arms.length === 2 && arms[0][0] * arms[1][0] + arms[0][1] * arms[1][1] === 0 ? arms : null;
}
// Oblouk uvnitř pole: čtvrtkružnice o poloměru půl pole kolem rohu mezi rameny; lože, pražce (radiálně) a dvě kolejnice.
function arcPoint(x, y, d1, d2, th, f) {
  const cx = x + 0.5 + 0.5 * (d1[0] + d2[0]), cy = y + 0.5 + 0.5 * (d1[1] + d2[1]), c = Math.cos(th), s = Math.sin(th);
  return [cx + (-0.5 * d2[0] * c - 0.5 * d1[0] * s) * f, cy + (-0.5 * d2[1] * c - 0.5 * d1[1] * s) * f];
}
function railCurve(x, y, [d1, d2]) {
  const at = (th, f) => { const q = arcPoint(x, y, d1, d2, th, f); return PZ(q[0], q[1]); }, N = 10, half = Math.PI / 2;
  const outer = [], inner = [];
  for (let i = 0; i <= N; i++) { outer.push(at(i / N * half, 1.4)); inner.push(at(i / N * half, 0.6)); }
  poly([...outer, ...inner.reverse()], '#6b6558');
  for (let i = 0; i < 6; i++) line(at((i + 0.5) / 6 * half, 0.66), at((i + 0.5) / 6 * half, 1.34), '#4f3d2b', 1.5);
  [1 - 2 * gauge, 1 + 2 * gauge].forEach(f => { ctx.beginPath(); for (let i = 0; i <= N; i++) { const q = at(i / N * half, f); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.strokeStyle = '#c4c7cc'; ctx.lineWidth = 0.9; ctx.stroke(); });
}
// Poloha vlaku na zatáčce: bod na přímé dráze (rameno – střed – rameno) se převede na oblouk.
function warpOnCurve(seg) {
  const tx = Math.round(seg.x), ty = Math.round(seg.y), arms = curveOf(tx, ty); if (!arms) return;
  const [d1, d2] = arms, lx = seg.x - tx, ly = seg.y - ty, a = lx * d1[0] + ly * d1[1], b = lx * d2[0] + ly * d2[1];
  const s = a > 0 ? 0.5 - Math.min(0.5, a) : 0.5 + Math.min(0.5, Math.max(0, b)), q = arcPoint(tx, ty, d1, d2, s * Math.PI / 2, 1);
  const e = 0.01, q2 = arcPoint(tx, ty, d1, d2, s * Math.PI / 2 + e, 1), an = Math.atan2(q2[1] - q[1], q2[0] - q[0]), h = headOf(seg);
  seg.ang = Math.cos(an - h) < 0 ? an + Math.PI : an;   // skutečný směr tečny (jen pro 3D modely, 2D kresba umí jen násobky 45°)
  seg.x = q[0] - 0.5; seg.y = q[1] - 0.5;
}
const headOf = it => it.ang != null ? it.ang : ((it.face || 0) * 90 + (it.rot || 0)) * Math.PI / 180;   // směr vozidla v rovině mapy
// Zlom o 45° na poli, kde rovná kolej s jedním ramenem přechází do jednoho šikmého spoje: kreslí se jako plynulý oblouk (kružnice dotýkající se obou směrů
// v polovině ramene) a vlak po něm plynule zatáčí místo skoku o 45°. Pole s víc rameny (výhybka) zůstávají se zlomem.
const BEND_T = 0.5, BEND_R = BEND_T / Math.tan(Math.PI / 8);
function bendOf(x, y) {
  if (!inM(x, y) || state.rail[y][x] !== 1 || !state.dg[y][x] || state.road[y][x] || state.bld[y][x] || state.bridge[y][x] || state.tunnel[y][x] || slopeAxis(x, y)) return null;
  const links = dgLinks(x, y); if (links.length !== 1) return null;
  const arms = railArmsAt(x, y, null); if (arms.length !== 1) return null;
  const A = arms[0], D = links[0], r = Math.SQRT1_2, m0 = [-A[0], -A[1]], m1 = [D[0] * r, D[1] * r];
  const th = Math.atan2(m0[0] * m1[1] - m0[1] * m1[0], m0[0] * m1[0] + m0[1] * m1[1]);   // ±45°
  return { A, D, m0, m1, a0: Math.atan2(m0[1], m0[0]), th, sg: Math.sign(th) };
}
// Bod oblouku pro s ∈ [−BEND_T, BEND_T] (s < 0 rovná strana, s > 0 šikmá): poloha vůči středu pole a směr jízdy a (rad).
function bendPt(b, s) {
  const f = (s + BEND_T) / (2 * BEND_T), a = b.a0 + b.th * f;
  return { x: b.A[0] * BEND_T + BEND_R / b.sg * (Math.sin(a) - Math.sin(b.a0)), y: b.A[1] * BEND_T - BEND_R / b.sg * (Math.cos(a) - Math.cos(b.a0)), a };
}
function warpOnBend(seg) {
  const tx = Math.round(seg.x), ty = Math.round(seg.y), b = bendOf(tx, ty); if (!b) return;
  const qx = seg.x - tx, qy = seg.y - ty, ds = qx * b.A[0] + qy * b.A[1], dd = qx * b.m1[0] + qy * b.m1[1];
  const onA = ds > 1e-4 && Math.abs(qx * b.A[1] - qy * b.A[0]) < 1e-3, onD = dd > 1e-4 && Math.abs(qx * b.m1[1] - qy * b.m1[0]) < 1e-3;
  const s = onA ? -ds : onD ? dd : 0; if (Math.abs(s) >= BEND_T) return;
  const p = bendPt(b, s), h = ((seg.face || 0) * 90 + (seg.rot || 0)) * Math.PI / 180, a0 = Math.cos(p.a - h) < 0 ? p.a + Math.PI : p.a,   // oblouk je popsán pro jízdu od rovné části k šikmé; při jízdě opačně se směr otočí (jinak byla lokomotiva čelem vzad)
    ang = Math.round(a0 / (Math.PI / 4)) * (Math.PI / 4), c = Math.cos(ang), sn = Math.sin(ang), face = Math.abs(sn) > Math.abs(c) + 1e-6 ? (sn > 0 ? 1 : 3) : (c > 0 ? 0 : 2);
  seg.ang = a0; seg.x = tx + p.x; seg.y = ty + p.y; seg.face = face; seg.rot = ((ang * 180 / Math.PI - face * 90 + 180) % 360 + 360) % 360 - 180;   // sprite jen po 45° (volné otočení o libovolný úhel vypadalo „bokem“ a blikalo); poloha jde po oblouku
}
function bendLayer(x, y, b) {
  const cx = x + 0.5, cy = y + 0.5, N = 8, at = (s, o) => { const p = bendPt(b, s); return PZ(cx + p.x - Math.sin(p.a) * o, cy + p.y + Math.cos(p.a) * o); }, sAt = i => -BEND_T + i / N * 2 * BEND_T;
  const left = [], right = [];
  for (let i = 0; i <= N; i++) { left.push(at(sAt(i), 0.2)); right.push(at(sAt(i), -0.2)); }
  poly([...left, ...right.reverse()], '#6b6558');
  for (let i = 0; i < 6; i++) { const s = -BEND_T + (i + 0.5) / 6 * 2 * BEND_T; line(at(s, 0.17), at(s, -0.17), '#4f3d2b', 1.5); }
  [gauge, -gauge].forEach(o => { ctx.beginPath(); for (let i = 0; i <= N; i++) { const q = at(sAt(i), o); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.strokeStyle = '#c4c7cc'; ctx.lineWidth = 0.9; ctx.stroke(); });
  // šikmý úsek od konce oblouku k rohu pole (dál pokračuje šikmé pole)
  const dx = b.D[0], dy = b.D[1], R = Math.SQRT1_2, px = -dy * R, py = dx * R, f0 = BEND_T * R;
  poly(lifted([[cx + dx * f0 - px * 0.2, cy + dy * f0 - py * 0.2], [cx + dx * 0.5 - px * 0.2, cy + dy * 0.5 - py * 0.2], [cx + dx * 0.5 + px * 0.2, cy + dy * 0.5 + py * 0.2], [cx + dx * f0 + px * 0.2, cy + dy * f0 + py * 0.2]], 0), '#6b6558');
  [0.39, 0.46].forEach(s => { const sx = cx + dx * s, sy = cy + dy * s; line(PZ(sx - px * 0.17, sy - py * 0.17), PZ(sx + px * 0.17, sy + py * 0.17), '#4f3d2b', 1.5); });
  [-gauge, gauge].forEach(o => line(PZ(cx + dx * f0 + px * o, cy + dy * f0 + py * o), PZ(cx + dx * 0.5 + px * o, cy + dy * 0.5 + py * o), '#c4c7cc', 0.9));
}
// Šikmé koleje (45°): z pole (x, y) vede ke každému spoji rameno od středu k rohu pole (tam navazuje rameno sousedního pole); lože, pražce kolmo k ramenu, dvě kolejnice.
function diagLayer(x, y) {
  const cx = x + 0.5, cy = y + 0.5, links = dgLinks(x, y), w = 0.2 / Math.SQRT2, R = Math.SQRT1_2;
  links.forEach(([dx, dy]) => {
    const px = -dy * R, py = dx * R;   // jednotkový směr kolmo k ramenu
    poly(lifted([[cx - px * 0.2, cy - py * 0.2], [cx + dx * 0.5 - px * 0.2, cy + dy * 0.5 - py * 0.2], [cx + dx * 0.5 + px * 0.2, cy + dy * 0.5 + py * 0.2], [cx + px * 0.2, cy + py * 0.2]], 0), '#6b6558');
  });
  poly(lifted([[cx - w, cy - w], [cx + w, cy - w], [cx + w, cy + w], [cx - w, cy + w]], 0), '#6b6558');
  links.forEach(([dx, dy]) => {
    const px = -dy * R, py = dx * R;
    [0.04, 0.17, 0.3, 0.43].forEach(s => { const sx = cx + dx * s, sy = cy + dy * s; line(PZ(sx - px * 0.17, sy - py * 0.17), PZ(sx + px * 0.17, sy + py * 0.17), '#4f3d2b', 1.5); });
    [-gauge, gauge].forEach(o => line(PZ(cx + px * o, cy + py * o), PZ(cx + dx * 0.5 + px * o, cy + dy * 0.5 + py * o), '#c4c7cc', 0.9));
  });
}
// Velké nádraží (víc kolejí): betonové podloží přes celé pole, takže nádraží působí jako jeden celek (jako v TTD); u ostrovních nástupišť světlejší pás.
function wideConcrete(x, y) {
  const st = stationAtTile(x, y); if (!st || !st.rail) return;
  if ((st.tracks || 1) < 2) { poly(lifted([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], 0), '#8f908f'); return; }   // jednoduché nádraží stojí celé na betonu
  const ax = st.axis !== 'y', row = ax ? y - st.y : x - st.x, n = st.tracks;
  const q = (u0, u1, v0, v1) => ax ? [[x + u0, y + v0], [x + u1, y + v0], [x + u1, y + v1], [x + u0, y + v1]] : [[x + v0, y + u0], [x + v0, y + u1], [x + v1, y + u1], [x + v1, y + u0]];
  poly(lifted(q(-0.002, 1.002, -0.002, 1.002), 0), '#8a8b8c');
  const edge = (v0, v1) => poly(lifted(q(0, 1, v0, v1), 0), '#aeaeaa');
  if (row % 2 === 1) edge(0, 0.2); else if (row + 1 < n || row === n - 1) edge(0.8, 1);
}
function railLayer(x, y) {
  const bd = bendOf(x, y); if (bd) { bendLayer(x, y, bd); return; }
  if (state.dg[y][x]) {
    diagLayer(x, y);
    if (state.rail[y][x] === 2) return;
    if (!railArmsAt(x, y, null).length) return;   // rovná část jen u spojů s rovnými sousedy
  }
  const cv = curveOf(x, y); if (cv) { railCurve(x, y, cv); return; }
  const sa = slopeAxis(x, y) || (state.bld[y][x] === B.RSTOP ? stopAxis(x, y) : null), cross = !!state.road[y][x];   // koleje nádraží vedou jen po jeho délce (sousední koleje se nepropojují křížem)
  let arms = railArmsAt(x, y, sa);
  if (!arms.length) arms = sa === 'y' ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];   // osamělé pole: krátký kus kolejí
  if (state.bld[y][x] === B.RSTOP) wideConcrete(x, y);
  if (!cross) band(x, y, arms, 0.2, '#6b6558');
  arms.forEach(([dx, dy]) => {
    const px = -dy, py = dx;
    RAIL_ARM.forEach(s => { const cx = x + 0.5 + dx * s, cy = y + 0.5 + dy * s; line(PZ(cx - px * 0.17, cy - py * 0.17), PZ(cx + px * 0.17, cy + py * 0.17), '#4f3d2b', 1.5); });
    [-gauge, gauge].forEach(o => line(PZ(x + 0.5 + px * o, y + 0.5 + py * o), PZ(x + 0.5 + dx * 0.54 + px * o, y + 0.5 + dy * 0.54 + py * o), '#c4c7cc', 0.9));
  });
  // závory přejezdu se hýbou, kreslí se každý snímek (drawGates)
}
// Vnitřek velké zastávky: asfaltová plocha přes celé pole, po okrajích zastávky obrubník (kromě vjezdů).
function stationYard(x, y) {
  const o = state.org[y][x];
  poly(lifted([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], 0), '#8d897a');
  DIRS.forEach(([dx, dy]) => {
    const nx = x + dx, ny = y + dy, no = inM(nx, ny) && state.org[ny][nx];
    if ((no && no.x === o.x && no.y === o.y) || roadLink(nx, ny, dx, dy)) return;   // uvnitř zastávky nebo vjezd
    const ex = x + 0.5 + dx * 0.5, ey = y + 0.5 + dy * 0.5;
    line(PZ(ex - dy * 0.5, ey - dx * 0.5), PZ(ex + dy * 0.5, ey + dx * 0.5), '#5f5c52', 1.6);
  });
}
function roadLayer(x, y) {
  if (!state.road[y][x]) { stationYard(x, y); return; }
  const sa = laneAxis(x, y);   // průjezdná zastávka nebo svah: silnice jen jedním směrem
  const arms = DIRS.filter(([dx, dy]) => roadLink(x + dx, y + dy, dx, dy) && (!sa || sa === (dx ? 'x' : 'y')));
  band(x, y, arms, 0.36, '#5f5c52');     // krajnice
  band(x, y, arms, 0.3, '#8d897a');    // vozovka
  arms.forEach(([dx, dy]) => {   // vjezd do velké zastávky přes celou šířku pole, aby mezi vjezdy nezůstala tráva
    const b = inM(x + dx, y + dy) && state.bld[y + dy][x + dx];
    if (b === B.LOAD || b === B.UNLOAD || b === B.PAX) poly(lifted(armPts(x, y, dx, dy, 0.5).map(([a, c], i) => i === 0 || i === 3 ? [a + dx * 0.5, c + dy * 0.5] : [a, c]), 0), '#8d897a');
  });
  ctx.setLineDash([3, 3]);
  arms.forEach(([dx, dy]) => line(PZ(x + 0.5, y + 0.5), PZ(x + 0.5 + dx * 0.5, y + 0.5 + dy * 0.5), '#e6dfae', 0.9));
  ctx.setLineDash([]);
  if (state.hole[y][x]) {   // výmol: tmavá díra s rozbitým okrajem a menší dírka vedle
    const a = PZ(x + 0.62, y + 0.38), b = PZ(x + 0.4, y + 0.66);
    ellipse(a[0], a[1], 5.5, 2.8, '#6e6a5d'); ellipse(a[0], a[1] + 0.4, 4.2, 2, '#2f2c25');
    ellipse(b[0], b[1], 2.8, 1.4, '#6e6a5d'); ellipse(b[0], b[1] + 0.2, 2, 1, '#2f2c25');
  }
}

// Výška mostu pod autem na místě (fx, fy) (střed auta); mimo most 0.
function truckLift(fx, fy) {
  const x = Math.round(fx - 0.5), y = Math.round(fy - 0.5);
  if (!inM(x, y) || !state.bridge[y][x]) return 0;
  const dx = bridgeAxis(x, y) === 'x' ? 1 : 0, dy = 1 - dx, r = bridgeRun(x, y, dx, dy);
  const u = r.i + (dx ? fx - x : fy - y);
  const bb = bridgeBase(x, y);
  return deckHeight(btype(state.bridge[y][x]), u, r.len, !!bb) + (bb ? bb * HSTEP - GZ(fx, fy) : 0);   // most přes údolí: mostovka leží ve své výšce, ne na terénu
}
// Most na poli (x, y): typ 1 dřevěný, 2 ocelový (příhradový), 3 lanový.
function bridgeLayer(x, y) {
  const type = btype(state.bridge[y][x]), isRail = state.bridge[y][x] > 3, dx = bridgeAxis(x, y) === 'x' ? 1 : 0, dy = 1 - dx;
  const r = bridgeRun(x, y, dx, dy), H = DECK_H[type] || 5, shift = bridgeBase(x, y) * HSTEP, fl = GZ(x + 0.5, y + 0.5) - shift - (state.map[y][x] === T.WATER ? 4 : 0);   // shift: výška mostu nad hladinou 0 (most přes údolí), fl: kde končí pilíře
  const flat = !!bridgeBase(x, y), Hd = flat ? 0 : H;
  const hd = t => deckHeight(type, r.i + Math.max(0, Math.min(1, t)), r.len, flat);   // výška mostovky v místě t tohoto pole
  // bod mostu: t = poloha podél mostu v poli (0 až 1), s = strana (-1 vzadu, 1 vpředu), w = vzdálenost od osy, h = výška (px)
  const at = (t, s, w, h) => { const p = dx ? P(x + t, y + 0.5 + s * w) : P(x + 0.5 + s * w, y + t); return [p[0], p[1] - h - shift]; };
  const TS = [-EXT, 0.25, 0.5, 0.75, 1 + EXT];
  // mostovka sleduje výšku (na rampách se svažuje), proto je složená z několika kousků
  const deck = (w, up, col) => poly([...TS.map(t => at(t, -1, w, hd(t) + up)), ...TS.slice().reverse().map(t => at(t, 1, w, hd(t) + up))], col);
  const path = (s, w, up, col, lw) => {   // čára podél mostu ve výšce mostovky + up
    ctx.beginPath(); TS.forEach((t, j) => { const q = at(t, s, w, hd(t) + up); if (j) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
    ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke();
  };
  poly([at(-EXT, -1, 0.38, fl), at(1 + EXT, -1, 0.38, fl), at(1 + EXT, 1, 0.38, fl), at(-EXT, 1, 0.38, fl)], 'rgba(0,0,0,.2)');   // stín na vodě
  const high = flat || hd(0.5) > H * 0.6;   // pilíře jen tam, kde je most nahoře (ne na rampě)
  let side;
  if (type === 2) {         // ocelový: betonový pilíř a příhradové nosníky po stranách
    if (high) line(at(0.5, 0, 0, hd(0.5)), at(0.5, 0, 0, fl), '#8f8a80', 4);
    side = s => {
      const c = '#3f6f9a';
      path(s, 0.36, 8, c, 1.3);
      [0, 0.5, 1].forEach(t => line(at(t, s, 0.36, hd(t)), at(t, s, 0.36, hd(t) + 8), c, 1));
      line(at(0, s, 0.36, hd(0)), at(0.5, s, 0.36, hd(0.5) + 8), c, 0.9); line(at(0.5, s, 0.36, hd(0.5) + 8), at(1, s, 0.36, hd(1)), c, 0.9);
    };
  } else if (type === 3) {  // lanový: pylony na koncích, lana prověšená přes celý most
    const top = Hd + 27, cable = u => Hd + 5 + (top - Hd - 5) * Math.pow(2 * u / r.len - 1, 2);
    side = s => {
      if (r.i === 0) line(at(0.15, s, 0.36, fl), at(0.15, s, 0.36, top), '#e2ddd0', 2.4);
      if (r.i === r.len - 1) line(at(0.85, s, 0.36, fl), at(0.85, s, 0.36, top), '#e2ddd0', 2.4);
      ctx.beginPath();
      [0, 0.25, 0.5, 0.75, 1].forEach((t, j) => { const q = at(t, s, 0.36, cable(r.i + t)); if (j) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); });
      ctx.strokeStyle = '#f0f0ec'; ctx.lineWidth = 1; ctx.stroke();
      if (high) line(at(0.5, s, 0.36, hd(0.5)), at(0.5, s, 0.36, cable(r.i + 0.5)), 'rgba(235,235,230,.85)', 0.6);
    };
  } else {                  // dřevěný: kůly do vody a nízké zábradlí
    [-1, 1].forEach(s => line(at(0.5, s, 0.3, hd(0.5)), at(0.5, s, 0.3, fl), '#4a3220', 1.6));
    side = s => {
      path(s, 0.34, 3, '#6d4a2a', 0.8);
      [0, 0.5].forEach(t => line(at(t, s, 0.34, hd(t)), at(t, s, 0.34, hd(t) + 3), '#6d4a2a', 0.8));
    };
  }
  side(-1);                                                                     // zadní strana je za mostovkou
  const deckCol = [null, ['#5c4125', '#a67c4a'], ['#4f565e', '#8a929a'], ['#6f6f6a', '#c9c6bc']][type] || ['#5c4125', '#a67c4a'];
  deck(0.36, 0, deckCol[0]); deck(0.3, 0.01, deckCol[1]);
  if (isRail) {   // železniční most: štěrk, pražce a dvě kolejnice místo silnice
    deck(0.26, 0.02, '#6b6558');
    for (let t = -0.02; t < 1.05; t += 0.17) line(at(t, -1, 0.2, hd(t) + 0.4), at(t, 1, 0.2, hd(t) + 0.4), '#4f3d2b', 1.5);
    [-1, 1].forEach(s => path(s, gauge, 0.8, '#c4c7cc', 0.9));
  } else if (type === 1) for (let t = 0.1; t < 1; t += 0.2) line(at(t, -1, 0.3, hd(t)), at(t, 1, 0.3, hd(t)), 'rgba(80,55,30,.55)', 0.8);   // prkna
  else { ctx.setLineDash([3, 3]); path(0, 0, 0, '#e6dfae', 0.9); ctx.setLineDash([]); }
  side(1);                                                                      // přední strana přes mostovku
}

// ---------- budovy ----------
// Vrata depa: směr (0 = +x, 1 = +y, 2 = −x, 3 = −y) podle depa na poli, nebo podle náhledu stavby.
const depotFace = (ox, oy) => { const d = state.depots.find(o => o.x === ox && o.y === oy) || state.ghost; return d && d.face >= 0 ? d.face : 1; };
// Stěna s vraty: vidět jsou jen stěny směřující k +y (wallL) a k +x (wallR); vrata na zadních stěnách nejsou vidět (vede k nim cesta).
function doorWall(face, x0, y0, w, d, u0, u1, z0, z1, col) {
  if (face === 1) wallL(x0, y0, w, d, u0, u1, z0, z1, col); else if (face === 0) wallR(x0, y0, w, d, u0, u1, z0, z1, col);
}
// Úsek cesty od středu pole k vratům (silnice nebo koleje) pod budovou.
function depotStub(ox, oy, face, rail) {
  const [dx, dy] = DOORS[face], px = -dy, py = dx, c = [ox + 0.5, oy + 0.5];
  const q = (s, w) => P(c[0] + dx * s + px * w, c[1] + dy * s + py * w);
  if (rail) {
    poly([q(0, 0.2), q(0.5, 0.2), q(0.5, -0.2), q(0, -0.2)], '#6b6558');
    [0.05, 0.22, 0.39].forEach(s => line(q(s, 0.17), q(s, -0.17), '#4f3d2b', 1.5));
    [-gauge, gauge].forEach(o => line(q(0, o), q(0.54, o), '#c4c7cc', 0.9));
  } else {
    poly([q(0, 0.3), q(0.5, 0.3), q(0.5, -0.3), q(0, -0.3)], '#8d897a');
    ctx.setLineDash([3, 3]); line(q(0, 0), q(0.5, 0), '#e6dfae', 0.9); ctx.setLineDash([]);
  }
}
// Železniční depo: cihlová hala s obloukovým vjezdem a komínem; vjezd (koleje) míří ke vratům.
function drawRailDepot(ox, oy) {
  const f = depotFace(ox, oy); depotStub(ox, oy, f, true);
  box(ox + 0.075, oy + 0.125, 0.85, 0.75, 0, 10, '#9a4b36');
  box(ox + 0.025, oy + 0.075, 0.95, 0.85, 10, 2.5, '#4a3b36', '#6a554e');
  for (let i = 0; i < 2; i++) { doorWall(f, ox + 0.075, oy + 0.125, 0.85, 0.75, 0.1 + i * 0.45, 0.4 + i * 0.45, 0, 8, '#2a2220'); doorWall(f, ox + 0.075, oy + 0.125, 0.85, 0.75, 0.15 + i * 0.45, 0.35 + i * 0.45, 7.2, 8.8, '#2a2220'); }
  wallL(ox + 0.075, oy + 0.125, 0.85, 0.75, 0.0, 1.0, 8.6, 9.8, '#c9b9a0');
  box(ox + 0.75, oy + 0.2, 0.125, 0.125, 12.5, 6, '#7d7266'); box(ox + 0.735, oy + 0.185, 0.155, 0.155, 18.5, 1.5, '#4a4540');
}
// Vagón nebo lokomotiva (it = { seg, k, i, x, y, face }); i = 0 lokomotiva, jinak číslo vagónu. Vzhled viz trainart.js (skutečné poměry).
const ART = { get ctx() { return ctx; }, P, box, wallL, wallR, shade, HW, HH };
function trainCar(it) {
  const k = it.k, loco = it.i === 0, cx = it.x + 0.5, cy = it.y + 0.5, gz = GZ(cx, cy) + truckLift(cx, cy), sp = P(cx, cy);   // gz včetně výšky mostovky (vlak na mostě jede po ní)
  if (view3d.car && view3d.car(ctx, it, sp[0], sp[1] - gz, cam.z * dpr, railPitch(it), now)) {   // grafická laboratoř (lab/): vozidlo nakreslí 3D model, zbytek mapy zůstává
    if (loco) trainMarks(k, sp, gz);
    return;
  }
  ellipse(sp[0], sp[1] + 1 - gz, 12, 4.5, 'rgba(0,0,0,.25)');
  ctx.save(); ctx.translate(0, -gz);
  let spec;
  if (loco) { const l = locoOf(k); spec = { kind: l.kind, id: l.id, lenM: LOCO_M[l.kind] || LOCO_M.steam, running: k.v > 0 || k.broken > 0, now }; }
  else {
    const wg = (k.wagons || [])[it.i - 1] || { cargo: 'wood', load: 0 }, cap = (WAGONS.find(w => w.cargo === wg.cargo) || WAGONS[0]).cap;
    const look = wg.cargo === 'wood' ? Object.assign({ log: 1 }, cargoLook(wg)) : cargoLook(wg);
    spec = { kind: wg.cargo === 'pax' ? 'coach' : wg.cargo === 'mail' ? 'mail' : 'freight', lenM: WAGON_M, look, full: cap ? Math.min(1, (wg.load || 0) / cap) : 0 };
  }
  if (it.rot) { const a = it.rot * Math.PI / 180; ROT = { cx, cy, c: Math.cos(a), s: Math.sin(a) }; }   // šikmá kolej: vozidlo se nakreslí otočené o ±45°
  try { drawCar(ART, it, spec); } finally { ROT = null; }
  ctx.restore();
  if (loco) trainMarks(k, sp, gz);
}
// Značky u lokomotivy: červený trojúhelník při poruše, žlutý kroužek u vybraného vlaku.
function trainMarks(k, sp, gz) {
  if (k.broken > 0) poly([[sp[0] + 10, sp[1] - 8 - gz], [sp[0] + 14, sp[1] - 1 - gz], [sp[0] + 6, sp[1] - 1 - gz]], '#e23b2e');
  if (state.truckSel === k) { ctx.beginPath(); ctx.ellipse(sp[0], sp[1] - 3 - gz, 16, 8, 0, 0, 6.2832); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1.5; ctx.stroke(); }
}
// Směr vozidla v poli (úhel v rovině mapy) a o kolik px výš je jeho předek než zadek na délku jednoho pole (svah, nájezd mostu).
function railPitch(it) {
  const h = headOf(it), dx = Math.cos(h) * 0.35, dy = Math.sin(h) * 0.35, z = s => { const x = it.x + 0.5 + dx * s, y = it.y + 0.5 + dy * s; return GZ(x, y) + truckLift(x, y); };
  return { heading: h, rise: (z(1) - z(-1)) / 0.7 };
}
export const view3d = { car: null, house: null, forest: null, gauge: v => { gauge = v; clearCache(); } };   // háček pro grafickou laboratoř: (ctx, vůz, x, y, měřítko, sklon, čas) → true = nakresleno
// Šikmý pohyb (45°): vrací -45 / 45 (jinak 0) – vozidlo se pak kreslí otočené, viz ROT
const rotOf = (dx, dy, def) => { const a = Math.abs(dx), b = Math.abs(dy); return a < 1e-6 && b < 1e-6 ? def : Math.min(a, b) > 0.5 * Math.max(a, b) ? (dx * dy > 0 ? 45 : -45) : 0; };
const faceOf = (dx, dy, def) => Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6 ? def : Math.abs(dx) >= Math.abs(dy) - 1e-3 ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
// Polohy lokomotivy a vagónů: střed vagónu je za středem lokomotivy o polovinu délek sousedních vozidel a mezeru, po stopě lokomotivy (k.hist).
// Přesné umístění vozů pro 3D modely: na koleji leží přední i zadní podvozek (každý se posune na oblouk zvlášť), vůz je jejich spojnice.
// Dráha = kousek cesty před lokomotivou + stopa za ní; vzdálenosti se měří po ní.
function onBogies(k, segs, trail) {
  const line = [{ x: k.x, y: k.y }], ahead = []; let a = line[0], left = 1.2;
  for (const p of k.path || []) { const d = Math.hypot(p.x - a.x, p.y - a.y); if (d > 1.6 || left <= 0) break; if (d > 1e-6) { ahead.push({ x: p.x, y: p.y }); left -= d; a = p; } }
  if (!ahead.length) { const h = headOf(segs[0]); ahead.push({ x: k.x + Math.cos(h) * 1.2, y: k.y + Math.sin(h) * 1.2 }); }
  const walk = (pts, dist) => { let c = line[0], n = dist; for (const p of pts) { const d = Math.hypot(p.x - c.x, p.y - c.y); if (d >= n) { const t = d ? n / d : 0; return { x: c.x + (p.x - c.x) * t, y: c.y + (p.y - c.y) * t, fx: p.x - c.x, fy: p.y - c.y }; } n -= d; c = p; } return { x: c.x, y: c.y, fx: 0, fy: 0 }; };
  const at = (s, h0) => { const q = s >= 0 ? walk(ahead, s) : walk(trail, -s), sg = s >= 0 ? 1 : -1, h = q.fx || q.fy ? Math.atan2(q.fy * sg, q.fx * sg) : h0, d = Math.round(h * 4 / Math.PI) * 45, p = { x: q.x, y: q.y, face: 0, rot: d }; warpOnCurve(p); warpOnBend(p); return p; };
  let s = 0; const ll = locoLen(locoOf(k));
  segs.forEach((g, i) => {
    if (i) s -= (i === 1 ? ll : wagonLen) / 2 + wagonLen / 2 + vehGap;
    const b = (i ? wagonLen : ll) * (i ? 0.32 : 0.2), h0 = headOf(g), f = at(s + b, h0), r = at(s - b, h0), dx = f.x - r.x, dy = f.y - r.y;
    if (Math.hypot(dx, dy) < b) { warpOnCurve(g); warpOnBend(g); return; }   // stopa je krátká (vlak právě vyjel z depa)
    g.x = (f.x + r.x) / 2; g.y = (f.y + r.y) / 2; g.ang = Math.atan2(dy, dx);
  });
}
function trainSegs(k) {
  const segs = [{ seg: true, k, i: 0, x: k.x, y: k.y, face: k.face || 0, rot: k.rot || 0 }], h = consistTrail(k), nW = effWagons(k).length;
  let cur = { x: k.x, y: k.y }, j = 0, last = k.face || 0, lastRot = k.rot || 0;
  // Lokomotiva se natáčí stejně jako vagóny, podle skutečné stopy (ne podle cíle kroku v simulaci): jinak se na zlomech a v zatáčkách natočí jinak než vagóny.
  for (let q = 0; q < h.length; q++) { const dd = Math.hypot(k.x - h[q].x, k.y - h[q].y); if (dd >= 0.3) { segs[0].face = faceOf(k.x - h[q].x, k.y - h[q].y, segs[0].face); segs[0].rot = rotOf(k.x - h[q].x, k.y - h[q].y, segs[0].rot); break; } }
  for (let i = 1; i <= nW; i++) {
    let need = (i === 1 ? locoLen(locoOf(k)) : wagonLen) / 2 + wagonLen / 2 + vehGap;
    while (j < h.length) {
      const p = h[j], dd = Math.hypot(p.x - cur.x, p.y - cur.y);
      if (dd >= need) { const t = need / dd; last = faceOf(cur.x - p.x, cur.y - p.y, last); lastRot = rotOf(cur.x - p.x, cur.y - p.y, lastRot); cur = { x: cur.x + (p.x - cur.x) * t, y: cur.y + (p.y - cur.y) * t }; need = 0; break; }
      need -= dd; last = faceOf(cur.x - p.x, cur.y - p.y, last); lastRot = rotOf(cur.x - p.x, cur.y - p.y, lastRot); cur = { x: p.x, y: p.y }; j++;
    }
    segs.push({ seg: true, k, i, x: cur.x, y: cur.y, face: last, rot: lastRot });
  }
  if (view3d.car) { onBogies(k, segs, h); return segs; }   // 3D modely: oba podvozky na koleji
  segs.forEach(warpOnCurve); segs.forEach(warpOnBend);
  return segs;
}
// Vjezd tunelu (podle TTD): nízký zaoblený kamenný oblouk s tmavým otvorem; kolej/silnice vjíždí přímo do něj.
// Silnice/kolej na poli pokračuje rovně až k otvoru a mizí v kopci. Vidět je přední vjezd (vnitřek na straně -x/-y);
// zadní vjezd je k divákovi zády, tam cesta mizí za svahem a nic dalšího se nekreslí.
function drawPortal(x, y) {
  if (inTunnel(x, y)) return;
  const v = state.tunnel[y][x], dx = v % 2 ? 1 : 0, dy = v % 2 ? 0 : 1;
  const inside = (a, b) => inM(a, b) && state.tunnel[b][a] === v && inTunnel(a, b);
  const front = inside(x - dx, y - dy);
  if (!front && !inside(x + dx, y + dy)) return;
  const c = tileCorners(x, y), base = Math.min(...c), ze = ((front ? c[0] : dx ? c[1] : c[3]) - base) * HSTEP;   // výška terénu na hraně u kopce
  const T = 0.12, stone = '#8b8578', top = '#a39d8e', H = 9;
  onGround(x, y, () => {
    if (!front) return;   // zadní vjezd je k divákovi zády: kolej prostě mizí pod svahem (rám by tam jen visel ve vzduchu)
    // nízký kamenný oblouk vedle svahu jako v TTD: zaoblený tvar s tmavým otvorem, kolej vjíždí přímo do něj
    const arch = (p, u0, u1, zs, rise, col) => {
      const pts = [], pt = (u, z) => { const q = dx ? P(x + p, y + u) : P(x + u, y + p); return [q[0], q[1] - ze - z]; };
      pts.push(pt(u0, 0), pt(u0, zs));
      for (let i = 1; i < 8; i++) { const t = Math.PI * i / 8; pts.push(pt((u0 + u1) / 2 - (u1 - u0) / 2 * Math.cos(t), zs + rise * Math.sin(t))); }
      pts.push(pt(u1, zs), pt(u1, 0));
      poly(pts, col);
    };
    arch(0, 0.13, 0.87, 6, 6, shade(stone, 0.55));      // zadní hrana (tloušťka)
    arch(T, 0.13, 0.87, 6, 6, stone);                    // čelo oblouku
    arch(T, 0.25, 0.75, 5, 4.5, '#120e0c');             // tmavý otvor
  });
}
// Semafor: sloupek vedle koleje se světlem (červené, když před ním vlak čeká; jinak zelené).
function drawSignal(s) {
  const ax = state.rail[s.y][s.x] && (inM(s.x - 1, s.y) && state.rail[s.y][s.x - 1] || inM(s.x + 1, s.y) && state.rail[s.y][s.x + 1]), red = signalRed(s);
  onGround(s.x, s.y, () => {
    const bx = ax ? s.x + 0.42 : s.x + 0.06, by = ax ? s.y + 0.06 : s.y + 0.42;
    const cxp = bx + 0.035, cyp = by + 0.035, at = z => { const q = P(cxp, cyp); return [q[0], q[1] - z]; };
    box(bx - 0.03, by - 0.03, 0.13, 0.13, 0, 2, '#9a9a94', '#b4b4ae');   // betonový základ
    box(bx + 0.01, by + 0.01, 0.05, 0.05, 2, 11, '#565b63', '#6a7079');      // sloupek
    box(bx - 0.005, by - 0.005, 0.08, 0.08, 4, 1.2, '#3a3f46');               // příruba
    box(bx - 0.01, by - 0.01, 0.09, 0.09, 12, 11, '#1c1f24', '#2c3036');      // hlavice (zadní deska)
    box(bx - 0.015, by - 0.015, 0.1, 0.1, 22.6, 0.8, '#d8d8d2');               // bílý lem nahoře
    const lens = (z, on, c, dim, glow) => {
      const [x, y] = at(z);
      if (on) { const g = ctx.createRadialGradient(x, y, 0, x, y, 4.2); g.addColorStop(0, glow + '0.55)'); g.addColorStop(1, glow + '0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 4.2, 0, 6.3); ctx.fill(); }
      ctx.fillStyle = '#0d0f12'; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 6.3); ctx.fill();            // objímka
      ctx.fillStyle = on ? c : dim; ctx.beginPath(); ctx.arc(x, y, 1.15, 0, 6.3); ctx.fill();
      if (on) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(x - 0.4, y - 0.4, 0.35, 0, 6.3); ctx.fill(); }   // odlesk
      ctx.fillStyle = '#0d0f12'; ctx.fillRect(x - 1.9, y - 2.2, 3.8, 0.7);                              // stříška nad čočkou
    };
    lens(20, red, '#ff3b30', '#4a1512', 'rgba(255,60,48,'); lens(15, !red, '#3ddc57', '#143d1b', 'rgba(61,220,87,');
    if (s.dir) {   // jednosměrný: žlutá tabulka na sloupku a šipka na zemi vedle koleje (ukazuje povolený směr)
      // široká žlutá cedulka na sloupku (rovnoběžně s tratí) se šipkou povoleného směru
      const u = s.dir, q = (a, z) => { const p = ax ? P(cxp + a, cyp) : P(cxp, cyp + a); return [p[0], p[1] - z]; };
      const poly4 = (pts, col) => { ctx.fillStyle = col; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.fill(); };
      poly4([q(-0.2, 5), q(0.2, 5), q(0.2, 10.5), q(-0.2, 10.5)], '#c89a10'); poly4([q(-0.19, 5.4), q(0.19, 5.4), q(0.19, 10.1), q(-0.19, 10.1)], '#f2c824');
      poly4([[-0.13, -0.03], [0.04, -0.03], [0.04, -0.075], [0.14, 0], [0.04, 0.075], [0.04, 0.03], [-0.13, 0.03]].map(([a, v]) => q(a * u, 7.75 + v * 28)), '#2a2410');
    }
  });
}
// Trolej nad polem (x, y). front = false: stožáry (za vlakem), true: dráty a konzoly (nad vlakem). Stožár stojí na odvrácené straně koleje na každém třetím poli.
const WIRE_Z = 10.6, CATEN_Z = 13.2, MAST_Z = 15;
const wireOver = (fx, fy, z) => { const p = PZ(fx, fy); return [p[0], p[1] - truckLift(fx, fy) - z]; };
function wireArms(x, y) {   // spoje do sousedních polí s trolejí: [dx, dy], i šikmé
  const own = stopAxis(x, y) || bridgeAxisAt(x, y) || slopeAxis(x, y);
  const ok = (dx, dy) => { const a = x + dx, b = y + dy; if (!inM(a, b) || !isWired(a, b) || state.rail[b][a] === 2) return false; const s = stopAxis(a, b) || bridgeAxisAt(a, b); const ax = dx ? 'x' : 'y';
    return (!s || s === ax) && (!own || own === ax || own === 'bad') && (state.bld[b][a] !== B.RDEPOT || doorFaces(a, b, -dx, -dy)); };
  return [...(state.rail[y][x] === 2 ? [] : DIRS.filter(([dx, dy]) => ok(dx, dy))), ...dgLinks(x, y).filter(([dx, dy]) => isWired(x + dx, y + dy))];
}
const mastU = (x, y) => state.bld[y][x] === B.RSTOP && !wideAt(x, y) ? 0.95 : 0.5;   // v jednoduchém nádraží stojí stožár na kraji pole, aby nestál v domku
const bridgeAxisAt = (x, y) => state.bridge[y][x] > 3 ? bridgeAxis(x, y) : null;
const mastAt = (x, y, arms) => {   // osa trati v poli se stožárem, jinak null
  if (state.road[y][x] || state.tunnel[y][x] || !arms.length || arms.length > 2 || arms.some(a => a[0] && a[1])) return null;
  const ax = arms[0][0] ? 'x' : 'y'; if (arms.some(a => (a[0] ? 'x' : 'y') !== ax)) return null;
  return (ax === 'x' ? x : y) % 3 === 0 || arms.length === 1 ? ax : null;
};
function drawWire(x, y, front, lod) {
  if (state.tunnel[y][x] && inTunnel(x, y) && !hasPortal(x, y)) return;
  const arms = wireArms(x, y), ax = lod ? null : mastAt(x, y, arms), mu = mastU(x, y), at = (u, v, z) => ax === 'x' ? wireOver(x + u, y + v, z) : wireOver(x + v, y + u, z);
  const back = ax && inM(ax === 'x' ? x : x - 1, ax === 'x' ? y - 1 : y) && isWired(ax === 'x' ? x : x - 1, ax === 'x' ? y - 1 : y) && state.bld[ax === 'x' ? y - 1 : y][ax === 'x' ? x : x - 1] !== B.RDEPOT;   // za kolejí vede další kolej s trolejí: společná brána místo stožáru
  if (!front) {
    if (ax && !back) { const f = at(mu, 0.07, 0), t = at(mu, 0.07, MAST_Z); line([f[0], f[1] + 0.4], [f[0], f[1] - 1.6], '#b4b4ae', 3); line(f, t, '#6f767e', 1.5); line([f[0] - 0.5, f[1]], [t[0] - 0.5, t[1]], '#a4abb3', 0.5); }
    return;
  }
  const cv = curveOf(x, y), seg = (a, b, w) => { line(wireOver(a[0], a[1], WIRE_Z), wireOver(b[0], b[1], WIRE_Z), '#23262b', w); if (!lod) line(wireOver(a[0], a[1], CATEN_Z), wireOver(b[0], b[1], CATEN_Z), 'rgba(50,54,60,.7)', 0.4); };
  if (cv && arms.length === 2) { let p = null; for (let i = 0; i <= 5; i++) { const q = arcPoint(x, y, cv[0], cv[1], Math.PI / 2 * i / 5, 1); if (p) seg(p, q, 0.7); p = q; } }
  else arms.forEach(([dx, dy]) => seg([x + 0.5, y + 0.5], [x + 0.5 + dx / 2, y + 0.5 + dy / 2], 0.7));
  if (ax) {
    line(at(mu, back ? -0.5 : 0.07, MAST_Z - 1), at(mu, 0.56, MAST_Z - 1), '#7d848c', 1); line(at(mu, 0.5, MAST_Z - 1), at(mu, 0.5, WIRE_Z), '#8a4a2a', 0.7);
    if (!back) line(at(mu, 0.07, WIRE_Z), at(mu, 0.5, MAST_Z - 1), '#8d949c', 0.6);
  }
}
// Pomůcky pro kreslení vedení a měníren (powerart.js).
const PW = { get ctx() { return ctx; }, P, PZ, box, wallL, wallR, line, ellipse, circle }, POWER_TOOLS = { wire: 1, subst: 1, pline: 1 };
const hasPortal = (x, y) => DIRS.some(([dx, dy]) => inM(x + dx, y + dy) && !state.tunnel[y + dy][x + dx] && isWired(x + dx, y + dy));
// Závory přejezdu: na každé straně kolejí sloupek s výstražným křížem a červenobílé břevno přes celou silnici. front = false: zadní závora (za auty a vlakem), true: přední.
// U přejezdu přes víc kolejí vedle sebe stojí závory jen na krajích.
function drawGates(x, y, front) {
  const ax = crossingRailAxis(x, y), k = front ? 1 : -1, [rx, ry] = ax === 'x' ? [0, 1] : [1, 0], [tx, ty] = ax === 'x' ? [1, 0] : [0, 1];   // r = po silnici, t = podél koleje
  if (isCrossing(x + rx * k, y + ry * k) && crossingRailAxis(x + rx * k, y + ry * k) === ax) return;
  onGround(x, y, () => {
    const cx = x + 0.5 + rx * 0.36 * k - tx * 0.4, cy = y + 0.5 + ry * 0.36 * k - ty * 0.4, p = gateDown(x, y), a = (1 - p) * 1.4, L = 0.8, H = 17;   // a = úhel břevna (0 = vodorovně), H = výška 1 pole v pixelech
    const at = s => { const q = P(cx + tx * s * Math.cos(a), cy + ty * s * Math.cos(a)); return [q[0], q[1] - 4.2 - s * Math.sin(a) * H]; };
    const s0 = P(cx, cy);
    if (p > 0.5) { ctx.globalAlpha *= 0.25; line(P(cx, cy), P(cx + tx * L, cy + ty * L), '#000', 1.6); ctx.globalAlpha /= 0.25; }   // stín spuštěného břevna
    const n = 6; for (let i = 0; i < n; i++) line(at(L * i / n), at(L * (i + 1) / n), i % 2 ? '#f4f2ea' : '#d3302a', 1.7);
    line(at(0), at(-0.13), '#3a3f46', 2.4);                                        // protizávaží
    box(cx - 0.035, cy - 0.035, 0.07, 0.07, 0, 5.5, '#d8d8d2', '#f0f0ea');         // sloupek
    line([s0[0], s0[1] - 5], [s0[0], s0[1] - 11], '#8a8f96', 0.9);                 // tyč s výstražným křížem
    line([s0[0] - 2.6, s0[1] - 11.6], [s0[0] + 2.6, s0[1] - 8.6], '#f4f2ea', 1.3); line([s0[0] + 2.6, s0[1] - 11.6], [s0[0] - 2.6, s0[1] - 8.6], '#d3302a', 1.3);
  });
}
// Vrak po srážce: ohořelé trosky a plamen (hoří WRECK_DAYS dní).
function drawWreck(w) {
  onGround(w.x, w.y, () => {
    box(w.x + 0.15, w.y + 0.3, 0.6, 0.35, 0, 4, '#2a2420'); box(w.x + 0.3, w.y + 0.15, 0.3, 0.3, 2, 5, '#3b2b22', '#1d1a18');
    const t = performance.now() / 120, c = P(w.x + 0.5, w.y + 0.5), f = 4 + 3 * Math.sin(t) + 2 * Math.sin(t * 2.3);
    ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.ellipse(c[0], c[1] - 9 - f / 2, 5, 4 + f, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.ellipse(c[0], c[1] - 8 - f / 3, 2.5, 2 + f / 2, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(60,60,60,.45)'; ctx.beginPath(); ctx.ellipse(c[0] + Math.sin(t / 3) * 3, c[1] - 22 - f, 5, 7, 0, 0, 6.3); ctx.fill();
  });
}
function drawDepot(ox, oy) {
  const f = depotFace(ox, oy); depotStub(ox, oy, f, false);
  box(ox + 0.1, oy + 0.15, 0.8, 0.7, 0, 11, '#8f949b');
  box(ox + 0.05, oy + 0.1, 0.9, 0.8, 11, 2, '#3d424a', '#565c66');
  doorWall(f, ox + 0.1, oy + 0.15, 0.8, 0.7, 0.08, 0.46, 0, 8, '#4a5058'); doorWall(f, ox + 0.1, oy + 0.15, 0.8, 0.7, 0.54, 0.92, 0, 8, '#4a5058');
  for (let i = 1; i < 4; i++) { doorWall(f, ox + 0.1, oy + 0.15, 0.8, 0.7, 0.08, 0.46, i * 2, i * 2 + 0.5, '#5c636b'); doorWall(f, ox + 0.1, oy + 0.15, 0.8, 0.7, 0.54, 0.92, i * 2, i * 2 + 0.5, '#5c636b'); }
  wallL(ox + 0.1, oy + 0.15, 0.8, 0.7, 0.0, 1.0, 9, 10.2, '#e0b030');          // žlutý pruh
}
// Zastávky: barva střechy podle druhu (nakládka modrá, vykládka oranžová, osobní zelená).
const ROOF = { load: '#3b6fb5', unload: '#d98a2b', pax: '#3f9a52', rail: '#7a5a9a' }, LABEL = { load: '#a8d4ff', unload: '#ffd9a0', pax: '#b6f0b0', rail: '#e0c8ff' };
const stationOf = (ox, oy) => stationAtTile(ox, oy) || { kind: 'load', axis: 'x' };
// Zastávka u cesty (1×1): uvnitř je silnice (kreslí se v podkladu). Na zadních okrajích, kudy do ní nevede silnice,
// stojí nástupiště s průhlednou střechou; vjezdy zůstanou volné.
function drawStation(ox, oy) {
  const st = stationOf(ox, oy), roof = ROOF[st.kind] || ROOF.load;
  const open = (x, y) => inM(x, y) && (state.road[y][x] || state.bridge[y][x] || isRoadBld(state.bld[y][x]));
  const segs = [];   // úseky nástupiště: [x, y, w, d]
  if (!open(ox, oy - 1)) segs.push([ox + 0.02, oy + 0.02, 0.96, 0.14]);   // vzadu vpravo
  if (!open(ox - 1, oy)) segs.push([ox + 0.02, oy + 0.02, 0.14, 0.96]);   // vzadu vlevo
  segs.forEach(([x, y, w, d]) => {
    box(x, y, w, d, 0, 1.5, '#cfc8b0');
    const along = w > d;
    if (st.kind === 'pax') box(x + (along ? 0.33 : 0.02), y + (along ? 0.02 : 0.33), along ? 0.3 : 0.06, along ? 0.06 : 0.3, 1.5, 1.5, '#7a5230');   // lavička
    box(x + (along ? 0.06 : 0.03), y + (along ? 0.03 : 0.06), 0.07, 0.07, 1.5, 8, '#6b6b6b');                                   // sloupy
    box(x + (along ? w - 0.13 : 0.03), y + (along ? 0.03 : d - 0.13), 0.07, 0.07, 1.5, 8, '#6b6b6b');
    const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.6;                     // průhledná střecha, aby bylo vidět auto pod ní
    box(x, y, along ? w : 0.3, along ? 0.3 : d, 9.5, 1.4, shade(roof, 0.8), roof);
    ctx.globalAlpha = ga;
  });
  box(ox + 0.88, oy + 0.88, 0.06, 0.06, 0, 12, '#555');                        // sloupek s cedulí
  box(ox + 0.7, oy + 0.86, 0.3, 0.07, 10, 5, roof, shade(roof, 1.2));
}
// Průjezdná zastávka (1 pole na silnici): nástupiště po obou stranách silnice.
// front = false: zadní nástupiště s přístřeškem (kreslí se před autem), true: přední nástupiště a cedule (po autě).
const wideAt = (x, y) => { const st = state.bld[y][x] === B.RSTOP && stationAtTile(x, y); return !!st && st.rail && (st.tracks || 1) > 1; };   // pole velkého nádraží (víc kolejí)
function drawStop(ox, oy, front) { onGround(ox, oy, () => drawStop0(ox, oy, front)); }
// Široké nádraží (víc kolejí vedle sebe): ostrovní nástupiště mezi kolejemi 0|1, 2|3 …, jedna střecha přes celý ostrov; lichá poslední kolej má nástupiště na vnější straně.
function wideStop(st, ox, oy, front, ax, roof, b2) {
  const row = ax ? oy - st.y : ox - st.x, n = st.tracks, last = row === n - 1;
  const rear = row % 2 === 1, own = !rear && (row + 1 < n || last), PL = '#bdbcb4';   // lichá řada: zadní polovina ostrova; sudá: přední polovina (nebo vnější nástupiště)
  if (!front && rear) {
    b2(0.02, 0, 0.96, 0.1, 0, 1.2, PL); b2(0.3, 0.01, 0.05, 0.05, 1.2, 7, '#6b6b6b'); b2(0.65, 0.01, 0.05, 0.05, 1.2, 7, '#6b6b6b');
    b2(0.36, 0.02, 0.28, 0.04, 1.2, 1.4, '#7a5230');
  } else if (front && own) {
    b2(0.02, 0.9, 0.96, 0.1, 0, 1.2, PL); b2(0.3, 0.94, 0.05, 0.05, 1.2, 7, '#6b6b6b'); b2(0.65, 0.94, 0.05, 0.05, 1.2, 7, '#6b6b6b');
  }
  if (front) {   // střecha přes celý ostrov a obě sousední koleje: jen průhledná horní plocha (bez stěn, aby se sousední pole nepřekrývala) a žebra
    const lo = rear ? -1 : 0, hi = rear ? 1 : (last && n % 2 === 1 ? 1 : 0);
    if (hi > lo) {
      const pt = (u, v) => { const p = ax ? P(ox + u, oy + v) : P(ox + v, oy + u); return [p[0], p[1] - 11]; };
      const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.2;
      poly([pt(0, lo), pt(1, lo), pt(1, hi), pt(0, hi)], '#c9d3de'); ctx.globalAlpha = ga * 0.55;
      line(pt(0.5, lo), pt(0.5, hi), '#7f8a96', 0.8); line(pt(0, lo), pt(1, lo), '#6f7a86', 1.4); line(pt(0, hi), pt(1, hi), '#6f7a86', 1.4);
      ctx.globalAlpha = ga;
    }
  }
}
function drawStop0(ox, oy, front) {
  const st = stationOf(ox, oy), roof = ROOF[st.kind] || ROOF.load, ax = st.axis !== 'y';
  // obdélník podél silnice: u = poloha podél (0 až 1), v = poloha napříč (0 až 1)
  const b2 = (u, v, lu, lv, z0, hh, col, top) => ax ? box(ox + u, oy + v, lu, lv, z0, hh, col, top) : box(ox + v, oy + u, lv, lu, z0, hh, col, top);
  if (st.rail && (st.tracks || 1) > 1) { wideStop(st, ox, oy, front, ax, roof, b2); return; }
  if (st.rail) {   // jednoduché nádraží: betonový peron po obou stranách koleje, jeden domek uprostřed a jedna cedule na konci
    const n = st.len || 1, i = ax ? ox - st.x : oy - st.y, mid = Math.floor((n - 1) / 2);
    b2(0, front ? 0.76 : 0, 1, 0.24, 0, 1.6, '#a9a9a4', '#c6c6c0');                                                  // peron
    b2(0, front ? 0.76 : 0.21, 1, 0.03, 1.6, 0.15, '#e9e4d2', '#f1ecda');                                            // světlý pruh u hrany
    if (front) { if (i === n - 1) { b2(0.86, 0.88, 0.04, 0.04, 1.6, 8, '#555'); b2(0.7, 0.88, 0.28, 0.04, 6.6, 3.2, roof, shade(roof, 1.2)); } return; }
    if (i === mid) {   // malá čekárna s dveřmi, okny a stříškou nad peronem
      b2(0.2, 0.01, 0.6, 0.13, 1.6, 7, '#c9b48a', '#d8c49c');
      const face = (u0, u1, z0, z1, c) => ax ? wallL(ox + 0.2, oy + 0.01, 0.6, 0.13, u0, u1, z0, z1, c) : wallR(ox + 0.01, oy + 0.2, 0.13, 0.6, u0, u1, z0, z1, c);
      face(0.42, 0.58, 1.6, 6.8, '#5a3d26'); face(0.12, 0.32, 3.8, 6.6, '#9cc4de'); face(0.68, 0.88, 3.8, 6.6, '#9cc4de');
      b2(0.15, -0.01, 0.7, 0.22, 8.6, 1.3, shade(roof, 0.8), roof);
    } else if (i % 2 !== mid % 2) { b2(0.4, 0.05, 0.22, 0.05, 1.6, 1.4, '#7a5230', '#96683f'); }                       // lavička
    return;
  }
  if (!front) {
    b2(0.02, 0, 0.96, 0.12, 0, 1.2, '#cfc8b0');                                 // zadní nástupiště
    b2(0.3, 0.01, 0.05, 0.05, 1.2, 7, '#6b6b6b'); b2(0.65, 0.01, 0.05, 0.05, 1.2, 7, '#6b6b6b');
    b2(0.36, 0.02, 0.28, 0.04, 1.2, 1.4, '#7a5230');                            // lavička
    const ga = ctx.globalAlpha; ctx.globalAlpha = ga * 0.75;
    b2(0.25, 0, 0.5, 0.16, 8.2, 1.2, shade(roof, 0.8), roof);                   // stříška
    ctx.globalAlpha = ga;
  } else {
    b2(0.02, 0.88, 0.96, 0.12, 0, 1.2, '#cfc8b0');                              // přední nástupiště
    b2(0.82, 0.92, 0.04, 0.04, 1.2, 9, '#555'); b2(0.7, 0.92, 0.28, 0.04, 7, 3.5, roof, shade(roof, 1.2));   // cedule
  }
}
// Nakreslí budovu ve výšce terénu (budovy stojí na rovině, takže stačí posunout o výšku pole).
function onGround(ox, oy, fn) { const z = tileBase(ox, oy) * HSTEP; if (!z) { fn(); return; } ctx.save(); ctx.translate(0, -z); fn(); ctx.restore(); }
// Letiště 4×4: travnatá plocha, betonová dráha po ose x (řádek 1), odbavovací plocha, hangár a věž.
function flat(x0, y0, x1, y1, col) { poly([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], col); }
function drawAirport(ox, oy) {
  flat(ox, oy, ox + 4, oy + 4, '#6f9a52');
  flat(ox, oy + 1.2, ox + 4, oy + 1.8, '#5d6168');                                   // dráha
  for (let i = 0; i < 4; i++) flat(ox + 0.25 + i, oy + 1.46, ox + 0.65 + i, oy + 1.54, '#e8e8e0');   // dělicí čára
  flat(ox + 0.05, oy + 1.25, ox + 0.12, oy + 1.75, '#e8e8e0'); flat(ox + 3.88, oy + 1.25, ox + 3.95, oy + 1.75, '#e8e8e0');   // prahy dráhy
  flat(ox + 1.3, oy + 2.1, ox + 3.8, oy + 3.9, '#8c8f94');                           // odbavovací plocha
  box(ox + 0.1, oy + 2.2, 1.0, 1.6, 0, 9, '#9aa0a8'); box(ox + 0.05, oy + 2.15, 1.1, 1.7, 9, 2, '#4a5058', '#6a717b');   // hangár
  wallL(ox + 0.1, oy + 2.2, 1.0, 1.6, 0.15, 0.85, 0, 6, '#3b4048');
  box(ox + 3.2, oy + 3.3, 0.45, 0.45, 0, 16, '#d8d4c8'); box(ox + 3.1, oy + 3.2, 0.65, 0.65, 16, 5, '#5aa0c8', '#8ac4e0');   // řídicí věž
  box(ox + 3.7, oy + 0.55, 0.06, 0.06, 0, 8, '#d9d9d9'); poly([[P(ox + 3.7, oy + 0.55)[0], P(ox + 3.7, oy + 0.55)[1] - 8], [P(ox + 3.7, oy + 0.55)[0] + 8, P(ox + 3.7, oy + 0.55)[1] - 6], [P(ox + 3.7, oy + 0.55)[0], P(ox + 3.7, oy + 0.55)[1] - 4]], '#e05a2a');   // větrný rukáv
}
// Letadlo: stín na zemi, trup, křídla a ocas; výška z (v polích) zvedá letadlo nad stín. Natočení hd je v souřadnicích mapy.
function drawPlane(k) {
  const cx = k.x + 0.5, cy = k.y + 0.5, z = k.z || 0, gz = GZ(cx, cy), sp = P(cx, cy), lift = gz + z * 14 + 3;
  const big = (capOf(k) || 10) > 25, L = big ? 15 : 11, W = big ? 17 : 13, hx = Math.cos(k.hd || 0), hy = Math.sin(k.hd || 0);
  const sc = (a, b) => [(a - b) * HW, (a + b) * HH];   // směr v mapě → směr na obrazovce (bez posunu)
  const f = sc(hx, hy), fl = Math.hypot(f[0], f[1]) || 1, fx = f[0] / fl, fy = f[1] / fl, wx = -fy, wy = fx * 0.6;
  ctx.globalAlpha = Math.max(0.12, 0.3 - z * 0.04); ellipse(sp[0] + z * 5, sp[1] + 1 - gz + z * 5, L * 0.8, 3.5, '#000'); ctx.globalAlpha = 1;
  const X = sp[0], Y = sp[1] - lift;
  ctx.lineCap = 'round';
  line([X - wx * W / 2, Y - wy * W / 2], [X + wx * W / 2, Y + wy * W / 2], '#aeb4bb', 3.2);                           // křídla
  line([X - fx * L * 0.55, Y - fy * L * 0.55 * 0.6], [X + fx * L * 0.55, Y + fy * L * 0.55 * 0.6], '#e4e6ea', 4.2);   // trup
  line([X - fx * L * 0.55 - wx * 3, Y - fy * L * 0.33 - wy * 3], [X - fx * L * 0.55 + wx * 3, Y - fy * L * 0.33 + wy * 3], '#aeb4bb', 2);   // ocasní plochy
  circle(X + fx * L * 0.5, Y + fy * L * 0.3, 1.8, '#3b6fb5');                                                         // kabina
  ctx.lineCap = 'butt';
  if (state.truckSel === k) { ctx.beginPath(); ctx.ellipse(sp[0], sp[1] - 3 - lift, 14, 7, 0, 0, 6.2832); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1.5; ctx.stroke(); }
}
function drawBuilding(code, ox, oy) { onGround(ox, oy, () => drawBuilding0(code, ox, oy)); }
// Podniky kreslí factoryart.js (hotové obrázky + kouř a točící se části); tady se jen najdou jejich údaje.
function plant(code, ox, oy) {
  const o = (state.inds[industryOfCode(code)] || []).find(m => m.x === ox && m.y === oy);
  drawPlant(ctx, code, ox, oy, code === B.LUMBER ? { lv: o && o.lv, wood: o && state.bw[oy][ox] } : o, now, cam.z * dpr);
}
function drawBuilding0(code, ox, oy) {
  if (hasPlantArt(code)) plant(code, ox, oy);
  else if (code === B.DEPOT) drawDepot(ox, oy);
  else if (code === B.RDEPOT) drawRailDepot(ox, oy);
  else if (code === B.AIRPORT) drawAirport(ox, oy);
  else if (code === B.SUBST) drawSubst(PW, ox, oy);
  else if (code === B.STOP || code === B.RSTOP) { if (!wideAt(ox, oy)) drawStop0(ox, oy, true); }
  else drawStation(ox, oy);
}

// Dosah osobní zastávky (domy do NEAR polí): modrá plocha a obrys.
function reach(x, y, s, h = s, R = NEAR, col = '90,170,255') {
  for (let b = y - R; b < y + h + R; b++) for (let a = x - R; a < x + s + R; a++) if (inM(a, b)) poly(tileQuad(a, b), 'rgba(' + col + ',.16)');
  footprint(x - R, y - R, s + 2 * R, 'rgba(' + col + ',.9)', 1.2, h + 2 * R);
}
// Dosah zastávky (cestující: domy do NEAR polí, zboží: podniky do jejich dosahu): plocha a zvýrazněné podniky, které zastávka obslouží.
function stationReach(x, y, w, h, pax) {
  reach(x, y, w, h, pax ? NEAR : 3, pax ? '90,170,255' : '255,170,60');
  if (pax) return;
  [[state.inds.lumber, B.LUMBER], [state.inds.sawmill, B.SAWMILL], [state.inds.coal, B.COAL], [state.inds.power, B.POWER], [state.inds.quarry, B.QUARRY], [state.inds.brick, B.BRICK], [state.inds.farm, B.FARM], [state.inds.mill, B.MILL], [state.inds.well, B.WELL], [state.inds.tower, B.TOWER], [state.inds.iron, B.IRON], [state.inds.smelter, B.SMELTER], [state.inds.factory, B.FACTORY]].forEach(([list, code]) => list.forEach(m => { if (rectDist(x, y, w, m.x, m.y, SIZE[code], h) <= nearOf(m)) footprint(m.x, m.y, SIZE[code], '#ffe27a', 2); }));
}

// ---------- domy měst ----------
// Sedlová střecha nad obdélníkem [x0, x0+w] × [y0, y0+d] ve výšce z, hřeben o r výš; alongX = hřeben ve směru x. wall = barva štítu.
let houseLod = false;   // nastavuje drawHouse: při oddálení se detaily střechy nekreslí
function gable(x0, y0, w, d, z, r, col, wall, alongX) {
  const pt = (a, b, h) => { const p = P(a, b); return [p[0], p[1] - h]; };
  gable2(x0, y0, w, d, z, r, col, wall, alongX, pt);
  if (houseLod) return;
  // řady tašek a hřebenáč: čáry rovnoběžné s hřebenem na viditelné ploše
  const dk = shade(col, 0.8), N = 4;
  for (let i = 1; i < N; i++) {
    const t = i / N;
    if (alongX) { const yy = y0 + d + (d / 2 - d) * t; line(pt(x0, yy, z + r * t), pt(x0 + w, yy, z + r * t), dk, 0.5); }
    else { const xx = x0 + w + (w / 2 - w) * t; line(pt(xx, y0, z + r * t), pt(xx, y0 + d, z + r * t), dk, 0.5); }
  }
  if (alongX) line(pt(x0, y0 + d / 2, z + r), pt(x0 + w, y0 + d / 2, z + r), shade(col, 0.55), 1.2);
  else line(pt(x0 + w / 2, y0, z + r), pt(x0 + w / 2, y0 + d, z + r), shade(col, 0.55), 1.2);
  // okapová hrana (silnější pruh na okraji střechy)
  if (alongX) line(pt(x0, y0 + d, z), pt(x0 + w, y0 + d, z), shade(col, 0.6), 1.4); else line(pt(x0 + w, y0, z), pt(x0 + w, y0 + d, z), shade(col, 0.6), 1.4);
}
function gable2(x0, y0, w, d, z, r, col, wall, alongX, pt) {
  if (alongX) {
    const m = y0 + d / 2;
    poly([pt(x0, y0, z), pt(x0 + w, y0, z), pt(x0 + w, m, z + r), pt(x0, m, z + r)], shade(col, 0.72));    // zadní plocha
    poly([pt(x0 + w, y0, z), pt(x0 + w, y0 + d, z), pt(x0 + w, m, z + r)], shade(wall, 0.62));             // štít vpravo
    poly([pt(x0, y0 + d, z), pt(x0 + w, y0 + d, z), pt(x0 + w, m, z + r), pt(x0, m, z + r)], col);          // přední plocha
  } else {
    const m = x0 + w / 2;
    poly([pt(x0, y0, z), pt(x0, y0 + d, z), pt(m, y0 + d, z + r), pt(m, y0, z + r)], shade(col, 0.72));
    poly([pt(x0, y0 + d, z), pt(x0 + w, y0 + d, z), pt(m, y0 + d, z + r)], shade(wall, 0.82));             // štít vlevo
    poly([pt(x0 + w, y0, z), pt(x0 + w, y0 + d, z), pt(m, y0 + d, z + r), pt(m, y0, z + r)], shade(col, 0.86));
  }
}
const WALLS = ['#e8dcc0', '#efe3b8', '#d9c7a5', '#f0d9c4', '#d6dcc8'], ROOFS = ['#b5452f', '#a33b2a', '#8a4a32', '#9c5a3a'];
const BLOCKS = ['#d8c28f', '#c9b8a0', '#e0c9b0', '#b9b2a6'], GLASS = '#6f8796', FRAME = '#f1ead6', DOOR = '#5a3b22', GRASS2 = '#86b46a', PAVE = '#b9b2a0';
const SHUT = ['#3f6b4a', '#3d5f86', '#8a3b30', '#4a3b2a'];   // barvy okenic
// Okno na levé / pravé stěně s rámem (u0..u1 = část šířky, z0..z1 = výška).
function winL(x0, y0, w, d, u0, u1, z0, z1) {
  wallL(x0, y0, w, d, u0 - 0.035, u1 + 0.035, z0 - 0.5, z1 + 0.5, FRAME); wallL(x0, y0, w, d, u0, u1, z0, z1, GLASS);
  if (houseLod) return;
  wallL(x0, y0, w, d, u0, u1, z1 - 0.7, z1, shade(GLASS, 0.6));                                   // stín nadpraží (okno je zapuštěné)
  wallL(x0, y0, w, d, (u0 + u1) / 2 - 0.012, (u0 + u1) / 2 + 0.012, z0, z1, FRAME);               // střední sloupek
  box(x0 + (u0 - 0.05) * w, y0 + d, (u1 - u0 + 0.1) * w, 0.04, z0 - 1.2, 0.7, '#cfc6b0', '#e6dfcb');   // parapet
}
function winR(x0, y0, w, d, u0, u1, z0, z1) {
  wallR(x0, y0, w, d, u0 - 0.035, u1 + 0.035, z0 - 0.5, z1 + 0.5, shade(FRAME, 0.78)); wallR(x0, y0, w, d, u0, u1, z0, z1, shade(GLASS, 0.8));
  if (houseLod) return;
  wallR(x0, y0, w, d, u0, u1, z1 - 0.7, z1, shade(GLASS, 0.5));
  wallR(x0, y0, w, d, (u0 + u1) / 2 - 0.012, (u0 + u1) / 2 + 0.012, z0, z1, shade(FRAME, 0.78));
  box(x0 + w, y0 + (u0 - 0.05) * d, 0.04, (u1 - u0 + 0.1) * d, z0 - 1.2, 0.7, '#b5ad98', '#cfc6b0');
}
// Řada oken na obou viditelných stěnách kvádru (n oken na stěnu) ve výšce z0..z1.
function windows(x0, y0, w, d, n, z0, z1) {
  for (let i = 0; i < n; i++) { const u0 = (i + 0.3) / n, u1 = (i + 0.7) / n; winL(x0, y0, w, d, u0, u1, z0, z1); winR(x0, y0, w, d, u0, u1, z0, z1); }
}
// Okenice po stranách okna na levé (L) nebo pravé stěně.
function shutters(L, x0, y0, w, d, u0, u1, z0, z1, col) {
  const f = L ? wallL : wallR;
  f(x0, y0, w, d, u0 - 0.1, u0 - 0.035, z0 - 0.4, z1 + 0.4, col); f(x0, y0, w, d, u1 + 0.035, u1 + 0.1, z0 - 0.4, z1 + 0.4, shade(col, L ? 1 : 0.8));
}
// Svislý válec (věžička, nádrž, odvětrání): tělo, stínovaná pravá půlka, horní elipsa; r v bodech obrazovky, z a h v bodech výšky.
function cyl(cx, cy, r, z, h, col, cap) {
  const p = P(cx, cy), yb = p[1] - z, yt = yb - h;
  ellipse(p[0], yb, r, r * 0.5, shade(col, 0.7));
  poly([[p[0] - r, yb], [p[0] + r, yb], [p[0] + r, yt], [p[0] - r, yt]], col);
  poly([[p[0] + r * 0.25, yb + r * 0.48], [p[0] + r, yb], [p[0] + r, yt], [p[0] + r * 0.25, yt + r * 0.48]], shade(col, 0.78));
  ellipse(p[0], yt, r, r * 0.5, cap || shade(col, 1.12));
}
// Půlkruhový oblouk nad oknem nebo dveřmi na levé (L) / pravé stěně: u0..u1 = šířka, z = výška patky oblouku.
function arch(L, x0, y0, w, d, u0, u1, z, col) {
  const uc = (u0 + u1) / 2, r = (u1 - u0) / 2, rz = r * (L ? w : d) * 17, pts = [];
  for (let i = 0; i <= 8; i++) { const t = Math.PI * i / 8, u = uc + r * Math.cos(t), p = L ? P(x0 + w * u, y0 + d) : P(x0 + w, y0 + d * u); pts.push([p[0], p[1] - z - rz * Math.sin(t)]); }
  poly(pts, col);
}
// Plošky na zemi (zahrádka, dlažba), keř, komín a plot před domem.
const patch = (x0, y0, w, d, col, z = 0) => poly([P(x0, y0), P(x0 + w, y0), P(x0 + w, y0 + d), P(x0, y0 + d)].map(p => [p[0], p[1] - z]), col);
function bush(x, y, r = 2.4) { const p = P(x, y); drawTree(ctx, bushFor(x, y, r), p[0], p[1]); }   // keř u domu, stejný jako v lese
const chimney = (x0, y0, w, d, u, v, z, h) => {
  const cx = x0 + w * u, cy = y0 + d * v;
  box(cx, cy, 0.075, 0.075, z, h, '#8b5f4c', '#4a3a32');
  if (houseLod) return;
  box(cx - 0.012, cy - 0.012, 0.099, 0.099, z + h, 0.9, '#6f6a62', '#8a857b');                   // betonová hlavice
  const p = P(cx + 0.0375, cy + 0.0375); ellipse(p[0], p[1] - z - h - 0.9, 1.6, 0.8, '#26211e'); // otvor komína
};
function fence(x0, y0, w, d, col) {   // plot podél dvou přivrácených okrajů pozemku
  const a = P(x0, y0 + d), b = P(x0 + w, y0 + d), c = P(x0 + w, y0);
  [[a, b], [b, c]].forEach(([p, q]) => { line([p[0], p[1] - 1], [q[0], q[1] - 1], col, 0.9); line([p[0], p[1] - 2.8], [q[0], q[1] - 2.8], col, 0.9);
    for (let i = 0; i <= 5; i++) { const px = p[0] + (q[0] - p[0]) * i / 5, py = p[1] + (q[1] - p[1]) * i / 5; line([px, py], [px, py - 3.2], col, 1); } });
}
// Balkon na pravé stěně: deska a zábradlí ve výšce z, od v0 do v1 (část hloubky).
function balcony(x0, y0, w, d, v0, v1, z) {
  box(x0 + w, y0 + d * v0, 0.07, d * (v1 - v0), z, 0.5, '#6a645b', '#8a8378');
  const a = P(x0 + w + 0.07, y0 + d * v0), b = P(x0 + w + 0.07, y0 + d * v1);
  line([a[0], a[1] - z - 2.6], [b[0], b[1] - z - 2.6], '#3f3b36', 1); line([a[0], a[1] - z - 0.5], [a[0], a[1] - z - 2.6], '#3f3b36', 0.9); line([b[0], b[1] - z - 0.5], [b[0], b[1] - z - 2.6], '#3f3b36', 0.9);
}
// Pruhovaná markýza nad výlohou na levé stěně.
function awning(x0, y0, w, d, u0, u1, z, c1, c2) {
  box(x0 + w * u0, y0 + d, w * (u1 - u0), 0.1, z, 0.9, c1, c1);
  const n = 5; for (let i = 0; i < n; i += 2) wallL(x0, y0 + 0.1, w, d, u0 + (u1 - u0) * i / n, u0 + (u1 - u0) * (i + 1) / n, z, z + 0.9, c2);
}
function drawHouse(x, y, lod) {
  houseLod = !!lod;
  const type = state.house[y][x] % 8, h = hash(x * 3 + 1, y * 7 + 2), h2 = hash(x * 5 + 3, y * 11 + 7); if (view3d.house) { const p = P(x + 0.5, y + 0.5); if (view3d.house(ctx, type, h, h2, p[0], p[1])) return; }
  const wall = WALLS[Math.floor(h * 5)], roof = ROOFS[Math.floor(h * 13) % 4], ax = h > 0.5, shut = SHUT[Math.floor(h2 * 4)];
  if (type === 1) {        // chalupa: dřevěná, tmavá nebo došková střecha, dřevník, plot
    const X = x + 0.28, Y = y + 0.3, W = 0.44, D = 0.4, thatch = h2 > 0.55;
    if (!lod) patch(x + 0.06, y + 0.06, 0.88, 0.88, GRASS2);
    box(X, Y, W, D, 0, 5, '#b89068');
    gable(x + 0.23, y + 0.25, 0.54, 0.5, 5, 5, thatch ? '#b99a4e' : '#6b4a2e', '#b89068', ax);
    chimney(X, Y, W, D, 0.78, 0.3, 6, 6.5);
    if (!lod) {
      wallL(X, Y, W, D, 0.12, 0.42, 0, 3.7, '#d9c9aa'); wallL(X, Y, W, D, 0.17, 0.37, 0, 3.4, DOOR);   // dveře s rámem
      winR(X, Y, W, D, 0.3, 0.7, 1.6, 3.6); shutters(false, X, Y, W, D, 0.3, 0.7, 1.6, 3.6, shut);
      box(x + 0.72, y + 0.62, 0.14, 0.12, 0, 2.4, '#8b5a2b', '#a47443'); wallL(x + 0.72, y + 0.62, 0.14, 0.12, 0.1, 0.9, 1.2, 1.4, '#6b4a2e');   // dřevník
      bush(x + 0.16, y + 0.84); fence(x + 0.06, y + 0.06, 0.88, 0.88, '#d8c79c');
    }
  } else if (type === 2) { // domek: verandička, okenice, květiny, někdy garáž
    const X = x + 0.22, Y = y + 0.25, W = 0.56, D = 0.5;
    if (!lod) { patch(x + 0.05, y + 0.05, 0.9, 0.9, GRASS2); patch(x + 0.28, y + 0.75, 0.16, 0.2, PAVE); }
    box(X, Y, W, D, 0, 7, wall);
    if (h2 < 0.35) { box(x + 0.78, y + 0.35, 0.15, 0.3, 0, 4.2, hexShade(wall, 0.93), roof); if (!lod) wallL(x + 0.78, y + 0.35, 0.15, 0.3, 0.12, 0.88, 0, 3.3, '#8a8f94'); }
    gable(x + 0.17, y + 0.2, 0.66, 0.6, 7, 6, roof, wall, ax);
    chimney(X, Y, W, D, 0.2, 0.45, 8, 7);
    if (!lod) {
      wallL(X, Y, W, D, 0.08, 0.32, 0, 4.8, '#d9cdb0'); wallL(X, Y, W, D, 0.13, 0.27, 0, 4.4, DOOR);
      box(X + W * 0.05, Y + D, W * 0.3, 0.09, 5, 0.7, '#7a4b30', '#9a6a48'); box(X + W * 0.1, Y + D, W * 0.22, 0.07, 0, 0.8, PAVE, '#d0c9b8');   // stříška a schůdek
      winL(X, Y, W, D, 0.5, 0.8, 2.2, 5); shutters(true, X, Y, W, D, 0.5, 0.8, 2.2, 5, shut);
      wallL(X, Y + 0.04, W, D, 0.5, 0.8, 1.2, 2, '#7a4b30'); wallL(X, Y + 0.04, W, D, 0.52, 0.78, 2, 2.7, '#d9506a');   // truhlík s květinami
      winR(X, Y, W, D, 0.3, 0.7, 2.2, 5); shutters(false, X, Y, W, D, 0.3, 0.7, 2.2, 5, shut);
      bush(x + 0.14, y + 0.88); bush(x + 0.86, y + 0.2, 2); fence(x + 0.05, y + 0.05, 0.9, 0.9, '#cdb78e');
    }
  } else if (type === 3) { // patrový dům: nárožní kameny, vchod, někdy obchod s markýzou, balkon
    const X = x + 0.18, Y = y + 0.2, W = 0.64, D = 0.6, shop = h2 > 0.55;
    if (!lod) { patch(x + 0.04, y + 0.84, 0.92, 0.12, PAVE); patch(x + 0.84, y + 0.04, 0.12, 0.8, PAVE); }
    box(X, Y, W, D, 0, 13, wall);
    gable(x + 0.13, y + 0.15, 0.74, 0.7, 13, 6, roof, wall, ax);
    chimney(X, Y, W, D, 0.25, 0.4, 14, 8); if (h2 > 0.3) chimney(X, Y, W, D, 0.7, 0.55, 14, 7);
    if (!lod) {
      [[0, 0.07], [0.93, 1]].forEach(([a, b]) => { wallL(X, Y, W, D, a, b, 0, 13, shade(wall, 1.1)); wallR(X, Y, W, D, a, b, 0, 13, shade(wall, 0.72)); });   // nárožní kameny
      windows(X, Y, W, D, 3, 8, 11);
      if (shop) { winL(X, Y, W, D, 0.12, 0.42, 1.8, 5); wallL(X, Y, W, D, 0.58, 0.88, 0, 5.2, '#d9cdb0'); wallL(X, Y, W, D, 0.63, 0.83, 0, 4.8, DOOR); awning(X, Y, W, D, 0.08, 0.92, 5.4, '#c0392b', '#f4efe0'); }
      else { winL(X, Y, W, D, 0.12, 0.3, 2.2, 5.2); winL(X, Y, W, D, 0.7, 0.88, 2.2, 5.2); wallL(X, Y, W, D, 0.38, 0.62, 0, 5.4, '#d9cdb0'); wallL(X, Y, W, D, 0.42, 0.58, 0, 5, DOOR); box(X + W * 0.36, Y + D, W * 0.28, 0.09, 5.6, 0.6, '#7a4b30', '#9a6a48'); }
      winR(X, Y, W, D, 0.2, 0.5, 2.5, 5.5); winR(X, Y, W, D, 0.62, 0.9, 2.5, 5.5);
      if (h2 < 0.6) balcony(X, Y, W, D, 0.2, 0.55, 6.6);
      bush(x + 0.1, y + 0.82, 2.2);
    }
  } else if (type === 4) { // činžovní dům: pásy pater, balkony, obchod, střešní nástavby
    const c = BLOCKS[Math.floor(h * 4)], X = x + 0.12, Y = y + 0.12, S = 0.76;
    if (!lod) patch(x + 0.03, y + 0.03, 0.94, 0.94, PAVE);
    box(X, Y, S, S, 0, 22, c, '#7d756a');
    box(x + 0.1, y + 0.1, 0.8, 0.8, 22, 1.8, '#8d8478', '#8d8478');                                   // římsa
    patch(x + 0.16, y + 0.16, 0.68, 0.68, '#5b554d', 23.8);                                            // plochá střecha
    box(x + 0.22, y + 0.24, 0.15, 0.15, 23.8, 3.2, '#8b7a6a'); box(x + 0.6, y + 0.5, 0.13, 0.1, 23.8, 1.6, '#aeb4b8');
    if (!lod) { cyl(x + 0.45, y + 0.68, 3, 23.8, 5, '#8a6a4a', '#6f5238'); cyl(x + 0.72, y + 0.7, 1.3, 23.8, 3, '#9aa3a8'); const q = P(x + 0.45, y + 0.68); poly([[q[0] - 3, q[1] - 28.8], [q[0] + 3, q[1] - 28.8], [q[0], q[1] - 32.5]], '#4f4338'); }   // vodní nádrž a odvětrání   // schodiště a vzduchotechnika
    if (h2 > 0.4) { const p = P(x + 0.7, y + 0.3); line([p[0], p[1] - 23.8], [p[0], p[1] - 32], '#3a3a3a', 0.9); line([p[0] - 2.4, p[1] - 29], [p[0] + 2.4, p[1] - 29], '#3a3a3a', 0.8); }   // anténa
    if (!lod) {
      [[0, 0.05], [0.95, 1]].forEach(([a, b]) => { wallL(X, Y, S, S, a, b, 0, 22, shade(c, 1.12)); wallR(X, Y, S, S, a, b, 0, 22, shade(c, 0.74)); });   // nárožní pilastry
      box(x + 0.1, y + 0.1, 0.8, 0.8, 0, 1.6, '#8d8478', '#a39a8c');                                   // sokl
      for (let f = 1; f < 4; f++) box(x + 0.11, y + 0.11, 0.78, 0.78, f * 5 + 0.4, 0.8, hexShade(c, 1.1), shade(c, 1.2));   // pásy mezi patry
      for (let f = 1; f < 4; f++) windows(X, Y, S, S, 4, 2.5 + f * 5, 5 + f * 5);
      for (let i = 0; i < 4; i++) { const u0 = (i + 0.3) / 4, u1 = (i + 0.7) / 4; arch(true, X, Y, S, S, u0 - 0.035, u1 + 0.035, 20.5, FRAME); arch(true, X, Y, S, S, u0, u1, 20.5, GLASS); }   // okna posledního patra s oblouky
      cyl(X + S + 0.012, Y + S + 0.012, 0.9, 0, 21.5, '#6d7b80', '#8a979c');                               // okapová roura (válec)
      winL(X, Y, S, S, 0.08, 0.5, 1.2, 4.2); awning(X, Y, S, S, 0.05, 0.55, 4.6, '#2e7d5b', '#f4efe0');   // výloha s markýzou
      wallL(X, Y, S, S, 0.66, 0.88, 0, 4.6, '#d9cdb0'); wallL(X, Y, S, S, 0.7, 0.84, 0, 4.2, DOOR); box(X + S * 0.64, Y + S, S * 0.26, 0.08, 4.7, 0.5, '#6a645b', '#8a8378');   // vchod s přístřeškem
      winR(X, Y, S, S, 0.15, 0.4, 1.8, 4.2); winR(X, Y, S, S, 0.6, 0.85, 1.8, 4.2);
      for (let f = 1; f < 4; f++) if ((f + Math.floor(h2 * 7)) % 2) { balcony(X, Y, S, S, 0.12, 0.42, f * 5 + 2.1); balcony(X, Y, S, S, 0.58, 0.88, f * 5 + 2.1); }
    }
  } else if (type === 5) { // kostel s věží: okna, portál, hodiny, hřbitůvek
    const wc = '#efe8d8';
    if (!lod) { patch(x + 0.03, y + 0.03, 0.94, 0.94, '#7fa968'); patch(x + 0.1, y + 0.72, 0.45, 0.14, '#cfc3a8'); }
    box(x + 0.12, y + 0.3, 0.55, 0.42, 0, 10, wc);
    gable(x + 0.08, y + 0.26, 0.63, 0.5, 10, 7, '#7a3b2c', wc, true);
    box(x + 0.66, y + 0.37, 0.24, 0.26, 0, 22, wc);
    const A = P(x + 0.66, y + 0.37), Bb = P(x + 0.9, y + 0.37), C = P(x + 0.9, y + 0.63), D = P(x + 0.66, y + 0.63), top = P(x + 0.78, y + 0.5);
    const ap = [top[0], top[1] - 34];
    poly([[D[0], D[1] - 22], [C[0], C[1] - 22], ap], '#4f7a64'); poly([[Bb[0], Bb[1] - 22], [C[0], C[1] - 22], ap], '#3d5f4e');   // špička věže
    line(ap, [ap[0], ap[1] - 5], '#d9c27a', 1); line([ap[0] - 1.6, ap[1] - 3.4], [ap[0] + 1.6, ap[1] - 3.4], '#d9c27a', 1);   // kříž
    if (!lod) {
      const NX = x + 0.12, NY = y + 0.3, NW = 0.55, ND = 0.42;
      wallL(NX, NY, NW, ND, 0.1, 0.4, 0, 6, '#d8cfb8'); arch(true, NX, NY, NW, ND, 0.1, 0.4, 6, '#d8cfb8');            // portál s obloukem
      wallL(NX, NY, NW, ND, 0.15, 0.35, 0, 5.2, '#5a3b22'); arch(true, NX, NY, NW, ND, 0.15, 0.35, 5.2, '#5a3b22');
      box(NX + NW * 0.08, NY + ND, NW * 0.34, 0.05, 0, 0.8, PAVE, '#d0c9b8');                                         // schůdek
      [[0.52, 0.64], [0.74, 0.86]].forEach(([u0, u1]) => { wallL(NX, NY, NW, ND, u0 - 0.025, u1 + 0.025, 2.6, 7.6, '#d8cfb8'); arch(true, NX, NY, NW, ND, u0 - 0.025, u1 + 0.025, 7.6, '#d8cfb8'); wallL(NX, NY, NW, ND, u0, u1, 3, 7.6, GLASS); arch(true, NX, NY, NW, ND, u0, u1, 7.6, GLASS); });   // okna s oblouky
      [0.28, 0.48].forEach(u => box(x + u, y + 0.72, 0.05, 0.05, 0, 9, wc));                          // opěrné pilíře
      wallL(x + 0.66, y + 0.37, 0.24, 0.26, 0.3, 0.7, 14, 18, '#2d2a28'); arch(true, x + 0.66, y + 0.37, 0.24, 0.26, 0.3, 0.7, 18, '#2d2a28');   // zvonová okna s obloukem
      for (let i = 0; i < 3; i++) wallL(x + 0.66, y + 0.37, 0.24, 0.26, 0.34, 0.66, 14.5 + i * 1.3, 14.8 + i * 1.3, '#4a4440');   // žaluzie zvonice
      box(x + 0.645, y + 0.355, 0.27, 0.29, 20.6, 1.4, '#cfc6b0', '#e2dac6');                          // římsa pod věží
      cyl(x + 0.91, y + 0.64, 2.4, 0, 16, '#d8cfb8', '#d8cfb8'); { const q = P(x + 0.91, y + 0.64); poly([[q[0] - 2.6, q[1] - 16], [q[0] + 2.6, q[1] - 16], [q[0], q[1] - 22]], '#4f7a64'); }                                       // schodišťová věžička (válec)
      const cp = P(x + 0.78, y + 0.63); circle(cp[0], cp[1] - 11, 2.5, '#f4efe0'); line([cp[0], cp[1] - 11], [cp[0], cp[1] - 12.8], '#2a2a2a', 0.7); line([cp[0], cp[1] - 11], [cp[0] + 1.2, cp[1] - 11], '#2a2a2a', 0.7);   // hodiny
      box(x + 0.15, y + 0.84, 0.05, 0.03, 0, 2.4, '#9a9a9a'); box(x + 0.3, y + 0.9, 0.05, 0.03, 0, 2, '#a8a8a8'); box(x + 0.75, y + 0.82, 0.05, 0.03, 0, 2.2, '#9a9a9a');   // náhrobky
      bush(x + 0.9, y + 0.86, 2.2);
    }
  }
}
// Kamenná podezdívka pod domem na svahu: opěrná zeď přes celé pole, jejíž spodek sleduje terén po hranách pole (navazuje na sousední svah),
// nahoře rovná štěrková plocha ve výšce nejvyššího rohu. Spáry kvádrů jen při přiblížení.
function stonePlinth(x, y, c, lo, lod) {
  const T = (Math.max(...c) - lo) * HSTEP, c0 = '#a39a86';
  const pt = (a, b, h) => { const p = P(a, b); return [p[0], p[1] - h]; };
  const hd = (c[3] - lo) * HSTEP, hc = (c[2] - lo) * HSTEP, hb = (c[1] - lo) * HSTEP;    // výšky rohů pole: (x,y+1), (x+1,y+1), (x+1,y)
  poly([pt(x, y + 1, hd), pt(x + 1, y + 1, hc), pt(x + 1, y + 1, T), pt(x, y + 1, T)], c0);                     // stěna k +y
  poly([pt(x + 1, y, hb), pt(x + 1, y + 1, hc), pt(x + 1, y + 1, T), pt(x + 1, y, T)], shade(c0, 0.78));      // stěna k +x
  if (!lod) {   // vodorovné řady kvádrů: spáry jsou ve stálé výšce, kde zeď sahá nad terén
    const step = 3.5, jt = shade(c0, 0.93);
    [[x, y + 1, x + 1, y + 1, hd, hc, jt], [x + 1, y, x + 1, y + 1, hb, hc, shade(c0, 0.78 * 0.93)]].forEach(([ax, ay, bx, by, h0, h1, col]) => {
      const at = (u, z) => pt(ax + (bx - ax) * u, ay + (by - ay) * u, z), bot = (u) => h0 + (h1 - h0) * u;
      let r = 0;
      for (let z = T - step; z > Math.min(h0, h1) + 0.5; z -= step, r++) {
        let u0 = 0, u1 = 1;   // část hrany, kde je zeď vyšší než z
        if (h0 >= z && h1 >= z) continue;
        if (h0 >= z) u0 = (h0 - z) / (h0 - h1); else if (h1 >= z) u1 = (z - h0) / (h1 - h0);
        if (u1 - u0 > 0.02) line(at(u0, z), at(u1, z), col, 0.3);
        for (let j = 0; j < 4; j++) { const u = j / 4 + (r % 2 ? 0.125 : 0.0) + 0.125; if (u > u0 && u < u1 && bot(u) < z) line(at(u, z), at(u, Math.min(T, z + step)), col, 0.3); }
      }
    });
  }
  poly([pt(x, y, T), pt(x + 1, y, T), pt(x + 1, y + 1, T), pt(x, y + 1, T)], '#b0a78f');                    // štěrková plocha
  if (!lod) { const r = (k) => hash(x * 7 + k, y * 5 + k * 3); for (let k = 0; k < 7; k++) { const p = P(x + 0.06 + 0.88 * r(k), y + 0.06 + 0.88 * r(k + 9)); ellipse(p[0], p[1] - T, 0.9, 0.45, k % 2 ? '#c4bba3' : '#948b77'); } }
  line(pt(x, y + 1, T), pt(x + 1, y + 1, T), '#d0c8b2', 1.1); line(pt(x + 1, y + 1, T), pt(x + 1, y, T), '#a89f8c', 1.1);   // koruna zdi
}
// Dům ve výšce terénu; na svahu stojí na kamenné podezdívce (jako v OpenTTD).
function houseOnGround(x, y, lod) {
  const c = tileCorners(x, y), lo = Math.min(...c), hi = Math.max(...c);
  ctx.save(); ctx.translate(0, -lo * HSTEP);
  if (hi > lo) { stonePlinth(x, y, c, lo, lod); ctx.translate(0, -(hi - lo) * HSTEP); }
  drawHouse(x, y, lod); ctx.restore();
}
// Jméno města a počet obyvatel: kreslí se v obrazovkových bodech, takže je čitelné při každém přiblížení.
function townLabels() {
  const z = cam.z;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.textAlign = 'center';
  state.towns.forEach(t => {
    const p = PZ(t.x + 0.5, t.y + 0.5), sx = p[0] * z + cam.x, sy = p[1] * z + cam.y - 44 * z - 10;
    if (sx < -120 || sx > vw + 120 || sy < -30 || sy > vh + 30) return;
    const name = t.name, pop = t.pop.toLocaleString('cs-CZ') + ' obyv.';
    ctx.font = 'bold 13px Georgia'; const w1 = ctx.measureText(name).width; ctx.font = '11px Georgia'; const w2 = ctx.measureText(pop).width;
    const w = Math.max(w1, w2) + 14;
    ctx.fillStyle = 'rgba(20,28,27,.78)'; ctx.fillRect(sx - w / 2, sy - 14, w, 30);
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px Georgia'; ctx.fillText(name, sx, sy);
    ctx.fillStyle = '#cfe3c8'; ctx.font = '11px Georgia'; ctx.fillText(pop, sx, sy + 12);
  });
}

// ---------- nákladní auto ----------
// Auto jede v pravém pruhu: posun od středu silnice doprava od směru jízdy (LANE polí).
// Směr k.face: 0 = +x, 1 = +y, 2 = −x, 3 = −y. Vpravo od směru (dx, dy) je na mapě (−dy, dx).
const BUS_M = 10, TRUCK_M = 7.2;
const LANE = 0.15, FACE = [[1, 0], [0, 1], [-1, 0], [0, -1]];
function truck(k) {
  const bus = k.type === 'bus', f = k.face || 0;
  const [fx, fy] = FACE[f];
  const cx = k.x + 0.5 - fy * LANE, cy = k.y + 0.5 + fx * LANE, gz = GZ(cx, cy), sp = P(cx, cy), lift = truckLift(k.x + 0.5, k.y + 0.5) + gz;
  ellipse(sp[0], sp[1] + 1 - gz, bus ? 11 : 9, 3.5, 'rgba(0,0,0,.25)');
  ctx.save(); ctx.translate(0, -lift);   // na mostě jede auto po mostovce (i po rampě)
  const cap = capOf(k) || 20, look = k.cargo === 'wood' ? Object.assign({ log: 1 }, cargoLook(k)) : cargoLook(k);
  drawCar(ART, { x: cx - 0.5, y: cy - 0.5, face: f }, { kind: bus ? 'bus' : 'truck', lenM: bus ? BUS_M : TRUCK_M, widthM: 2.4, look, full: Math.min(1, (k.load || 0) / cap), cab: k.cargo === 'mail' ? '#d9ae30' : undefined, mail: false, running: false, now });
  if (k.broken > 0) {   // porucha: kouř z kapoty a výstražný trojúhelník
    for (let i = 0; i < 3; i++) { const ph = (now * 0.8 + i / 3) % 1; ctx.globalAlpha = 0.7 * (1 - ph); circle(sp[0] + ph * 6 - 2, sp[1] - 9 - ph * 14, 2 + ph * 4, '#9a9a9a'); }
    ctx.globalAlpha = 1;
    poly([[sp[0] + 10, sp[1] - 2], [sp[0] + 14, sp[1] + 5], [sp[0] + 6, sp[1] + 5]], '#e23b2e'); poly([[sp[0] + 10, sp[1]], [sp[0] + 12.3, sp[1] + 4], [sp[0] + 7.7, sp[1] + 4]], '#f4f0e0');
  }
  ctx.restore();
  if (state.truckSel === k) { ctx.beginPath(); ctx.ellipse(sp[0], sp[1] - 3 - lift, 12, 6.5, 0, 0, 6.2832); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1.5; ctx.stroke(); }
}

// ---------- mezipaměť (cache): co se nehýbe, nakreslí se jednou ----------
// Podklad mapy (terén, silnice a stromy) je rozdělený na obdélníky RW × RH (v pixelech mapy, zarovnané s obrazovkou).
// Každý obdélník se nakreslí jednou do skrytého plátna a pak se každý snímek jen zkopíruje. Překreslí se, když se v něm
// (nebo hned vedle) něco změní, což se pozná podle "otisku" polí, nebo když se hodně změní přiblížení. Simulace o tom nic neví.
const RW = 256, RH = 128, M = 2;  // velikost obdélníku; M = malý přesah, aby mezi obdélníky nebyly vidět švy
const S_MAX = 4 * Math.SQRT2;    // při větším zvětšení se kreslí přímo postaru (je vidět málo polí)
const MAX_PIXELS = 8e6;          // kolik bodů smí mezipaměť zabrat (asi 32 MB); nejdéle nepoužité obdélníky se zahodí
const REBUILD_MS = 8;            // kolik ms za snímek smí trvat překreslování obdélníků po změně přiblížení
const chunks = new Map();
let usedPixels = 0, frameNo = 0, vignette = null, pending = false;   // pending = některé obdélníky jsou ještě ze starého přiblížení

function clearCache() {
  chunks.forEach(c => { if (c.cv) c.cv.width = 0; });
  chunks.clear(); clearTrees(); usedPixels = 0; vignette = null;
}
// Měřítko, ve kterém se kreslí do mezipaměti: zvětšení zaokrouhlené nahoru na stupně po √2 (0 = kreslit přímo).
function cacheScale(s) { return s > S_MAX ? 0 : Math.pow(2, Math.ceil(Math.log2(s) * 2 - 1e-9) / 2); }

// Projde pole, která mohou zasahovat do obdélníku (ix, iy), v pořadí zezadu dopředu. extra = kolik polí navíc kolem.
function rectTiles(ix, iy, extra, fn) {
  const rx = ix * RW, ry = iy * RH, pad = M + 40;   // 40 px: stromy, domy (věž kostela), čáry a stíny mostů přečnívají přes okraj pole
  const v0 = Math.floor((ry - pad - TH) / HH) - extra, v1 = Math.ceil((ry + RH + pad + maxLift) / HH) + extra;   // pole níž na mapě může kopec zvednout až sem
  const u0 = Math.floor((rx - pad) / HW) - 1 - extra, u1 = Math.ceil((rx + RW + pad) / HW) + 1 + extra;
  for (let v = Math.max(0, v0); v <= Math.min(2 * N - 2, v1); v++) for (let u = u0; u <= u1; u++) {
    if ((u + v) & 1) continue;   // u = x - y a v = x + y mají vždy stejnou paritu
    const x = (u + v) / 2, y = (v - u) / 2;
    if (inM(x, y)) fn(x, y);
  }
}
// Otisk obdélníku: číslo spočítané z terénu, silnic, mostů, budov a počtu stromů jeho polí i polí kolem.
// Když podklad začne záviset na dalším údaji ze state, musí se přidat i sem.
// Vrata depa na poli a jeho sousedech (cesty k depu se kreslí do podkladu).
function doorSig(x, y) {
  let s = 0;
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = inM(x + dx, y + dy) && depotDoor(x + dx, y + dy); if (d) s = s * 5 + 1 + DOORS.indexOf(d); }
  return s;
}
function chunkSig(ix, iy) {
  let h = 0;
  rectTiles(ix, iy, 2, (x, y) => {
    const c = tileCorners(x, y);
    const v = state.map[y][x] + 1299709 * state.rail[y][x] + 15485863 * state.dg[y][x] + 3 * (state.road[y][x] + 2 * (state.bridge[y][x] + 4 * (state.bld[y][x] + 8 * Math.min(4, Math.ceil(state.stock[y][x] / 5))))) + 997 * state.hole[y][x] + 104729 * (state.house[y][x] % 8)
      + 7919 * (c[0] + 9 * c[1] + 81 * c[2] + 729 * c[3]) + 15731 * doorSig(x, y) + 611953 * (plantedStage(x, y) + 1);   // výšky rohů, vrata depa v okolí, vysázené stromky
    h = (Math.imul(h, 31) + v) | 0;
  });
  return h;
}
function renderChunk(c, S, lod, q) {
  const W = Math.ceil((RW + 2 * M) * S), H = Math.ceil((RH + 2 * M) * S);
  if (!c.cv) { c.cv = document.createElement('canvas'); c.cv.width = 0; }
  usedPixels -= c.cv.width * c.cv.height; c.cv.width = W; c.cv.height = H; usedPixels += W * H;   // nastavení velikosti plátno i vymaže
  const g = c.cv.getContext('2d'), tr = { a: S, e: -(c.ix * RW - M) * S, f: -(c.iy * RH - M) * S }; g.setTransform(S, 0, 0, S, tr.e, tr.f);
  const main = ctx; ctx = g;   // kreslicí funkce kreslí do ctx, proto ho na chvíli vyměníme
  rectTiles(c.ix, c.iy, 0, (x, y) => groundTile(x, y, (x - y) * HW, (x + y) * HH, lod, true));
  rectTiles(c.ix, c.iy, 0, (x, y) => { if (hasRoadLayer(x, y)) roadLayer(x, y); });
  rectTiles(c.ix, c.iy, 0, (x, y) => { if (state.rail[y][x]) railLayer(x, y); });   // koleje nad silnicemi (přejezd); silnice až nad celým terénem (mosty se kreslí každý snímek)
  // stromy, které do obdélníku opravdu zasahují (rectTiles bere i širší okolí kvůli budovám): nejdřív všechny stíny naráz, pak stromy
  const box = [c.ix * RW - M, c.iy * RH - M, (c.ix + 1) * RW + M, (c.iy + 1) * RH + M], trees = new Map();
  rectTiles(c.ix, c.iy, 0, (x, y) => { if (hasTrees(x, y) && treesNear(x, y, box)) trees.set(y * N + x, lod ? null : treesOf(x, y, q)); });
  if (!lod) treeShadows(trees);
  rectTiles(c.ix, c.iy, 0, (x, y) => {   // stromy a domy měst až nad celým podkladem (domy se nehýbou, proto jsou v mezipaměti)
    const k = y * N + x; if (trees.has(k)) forestTile(x, y, lod, trees.get(k), null, tr);
    else if (state.bld[y][x] === B.HOUSE) houseOnGround(x, y, lod);
  });
  ctx = main; c.S = S; c.lod = lod;
}
// Nakreslí podklad viditelné části mapy z mezipaměti (chybějící a změněné obdélníky hned, po změně přiblížení postupně).
function drawGround(S, lod, q) {
  frameNo++; pending = false;
  const z = cam.z, t0 = performance.now();
  const wx0 = Math.max(-cam.x / z, -N * HW), wx1 = Math.min((vw - cam.x) / z, N * HW);   // viditelná část mapy (v pixelech mapy)
  const wy0 = Math.max(-cam.y / z, -24 - maxLift), wy1 = Math.min((vh - cam.y) / z, N * TH + 24);   // 24 px: stromy a stíny u okraje mapy
  for (let iy = Math.floor(wy0 / RH); iy <= Math.floor(wy1 / RH); iy++) for (let ix = Math.floor(wx0 / RW); ix <= Math.floor(wx1 / RW); ix++) {
    const k = iy * 100 + ix + 50;
    let c = chunks.get(k);
    if (!c) { c = { ix, iy }; chunks.set(k, c); }
    const sig = chunkSig(ix, iy);
    if (!c.cv || !c.cv.width || c.sig !== sig || ((c.S !== S || c.lod !== lod) && performance.now() - t0 < REBUILD_MS)) { renderChunk(c, S, lod, q); c.sig = sig; }
    else if (c.S !== S || c.lod !== lod) pending = true;
    c.used = frameNo;
    ctx.drawImage(c.cv, ix * RW - M, iy * RH - M, c.cv.width / c.S, c.cv.height / c.S);
  }
  if (usedPixels > MAX_PIXELS) {   // málo paměti: zahodit nejdéle nepoužité obdélníky
    const old = [...chunks.values()].filter(c => c.cv && c.cv.width && c.used !== frameNo).sort((a, b) => a.used - b.used);
    for (const c of old) { if (usedPixels <= MAX_PIXELS) break; usedPixels -= c.cv.width * c.cv.height; c.cv.width = 0; }
  }
}

// Voda nad mezipamětí: vlnění, třpyt a břehy. Pole se sdruží podle jasu do několika skupin a každá se nakreslí najednou.
const WL = 6;   // počet stupňů jasu vlnění
function waterLayer(vis, lod) {
  const tint = [], spark = [], white = [], sand = new Path2D();
  for (let i = 0; i < WL; i++) { tint.push(new Path2D()); spark.push(new Path2D()); white.push(new Path2D()); }
  const seg = (p, e) => { p.moveTo(e[0][0], e[0][1]); p.lineTo(e[1][0], e[1][1]); };
  for (let i = 0; i < vis.length; i += 2) {
    const x = vis[i], y = vis[i + 1];
    if (!animWater(x, y)) continue;   // ostatní voda je celá v mezipaměti
    const sx = (x - y) * HW, sy = (x + y) * HH;
    const wv = Math.sin(now * 1.4 + x * 0.9 + y * 0.6) * 0.5 + 0.5, lv = Math.round(wv * (WL - 1));
    const p = tint[lv]; p.moveTo(sx, sy); p.lineTo(sx + HW, sy + HH); p.lineTo(sx, sy + TH); p.lineTo(sx - HW, sy + HH); p.closePath();
    const h = hash(x, y);
    if (!lod && h > 0.5) {   // třpyt
      const ph = (now * 0.5 + h * 7) % 1, a = Math.sin(ph * 3.14), yy = sy + HH - 2 + h * 3;
      const sp = spark[Math.min(WL - 1, Math.round(a * (WL - 1)))]; sp.moveTo(sx - 5 + ph * 8, yy); sp.lineTo(sx - 1 + ph * 8, yy);
    }
    NB.forEach(([dx, dy], k) => {
      if (!inM(x + dx, y + dy) || isWater(x + dx, y + dy)) return;
      const e = edge(sx, sy, k);
      seg(sand, e);                     // písek
      if (k < 2) seg(white[lv], e);     // bílá čára na zadních březích (přední zakryje písek)
    });
  }
  const top = shade('#3a86c2', 1.08);
  for (let i = 1; i < WL; i++) { ctx.globalAlpha = i / (WL - 1); ctx.fillStyle = top; ctx.fill(tint[i]); }
  ctx.globalAlpha = 1; ctx.lineWidth = 1;
  for (let i = 1; i < WL; i++) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.5 * i / (WL - 1)).toFixed(2) + ')'; ctx.stroke(spark[i]); }
  ctx.strokeStyle = '#d6c68f'; ctx.lineWidth = 2.4; ctx.stroke(sand);
  ctx.lineWidth = 1.6;
  for (let i = 0; i < WL; i++) { ctx.strokeStyle = 'rgba(255,255,255,' + (0.35 + 0.2 * i / (WL - 1)).toFixed(2) + ')'; ctx.stroke(white[i]); }
}

// Stromy: vzhled je v treeart.js, tady se jen rozmisťují na pole. Vysázené stromky (state.regrow) jsou vidět hned a do dospělosti ve třech krocích povyrostou.
const TREE_SHADOW = 'rgba(12,30,14,.27)';
let planted = new Map(), plantedOf = null, plantedLen = -1;
function syncPlanted() {   // rychlé hledání vysázených polí; seznam se sestaví znovu, jen když se změní
  if (plantedOf === state.regrow && plantedLen === state.regrow.length) return;
  plantedOf = state.regrow; plantedLen = plantedOf.length; planted = new Map(plantedOf.map(r => [r.y * N + r.x, r]));
}
// Stupeň růstu vysázených stromků na poli (0 až 2), nebo -1, když tu žádné nejsou (nebo je mezitím zastavěla stavba).
function plantedStage(x, y) {
  const r = planted.size && planted.get(y * N + x);
  if (!r || state.map[y][x] !== T.GRASS || state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.bridge[y][x] || state.tunnel[y][x]) return -1;
  return Math.max(0, Math.min(2, 2 - Math.floor((r.t - 1) * 3 / REGROW_DAYS)));
}
const hasTrees = (x, y) => state.map[y][x] === T.FOREST ? !state.bld[y][x] : plantedStage(x, y) >= 0;
const way = (x, y) => inM(x, y) && (state.rail[y][x] || state.road[y][x]);
const treesOf = (x, y, q) => state.map[y][x] === T.FOREST ? forestTrees(x, y, state.stock[y][x], q.trees, way(x - 1, y) || way(x, y - 1) || way(x - 1, y - 1)) : plantedTrees(x, y, plantedStage(x, y), q.trees);
const treeBase = (x, y) => [(x - y) * HW, (x + y) * HH + HH - GZ(x + 0.5, y + 0.5)];   // střed pole na povrchu terénu
// Zasahují stromy pole (i se stínem) do obdélníku box v pixelech mapy?
function treesNear(x, y, box) { const [cx, cy] = treeBase(x, y); return cx > box[0] - 26 && cx < box[2] + 20 && cy > box[1] - 22 && cy < box[3] + TREE_H + 6; }
function treeShadows(trees) {   // trees = Map: číslo pole -> stromy na něm
  const p = new Path2D(); trees.forEach((l, k) => { if (view3d.forest && state.map[Math.floor(k / N)][k % N] === T.FOREST) return; const [cx, cy] = treeBase(k % N, Math.floor(k / N)); l.forEach(t => treeShadow(p, t, cx + t.x, cy + t.y)); });
  ctx.fillStyle = TREE_SHADOW; ctx.fill(p);
}
// Grafická laboratoř (lab/): les pole nakreslí 3D model. Vrací false, když to model nezvládl (pak se kreslí stromy z treeart.js).
function forest3d(x, y, cx, cy, clips) {
  const n = Math.max(1, Math.min(4, Math.ceil(state.stock[y][x] / 5)));
  if (clips) { ctx.save(); ctx.beginPath(); clips.forEach(c => ctx.rect(c[0], c[1], c[2] - c[0], c[3] - c[1])); ctx.clip(); }
  const done = view3d.forest(ctx, n, hash(x * 7, y * 3), cx, cy); if (clips) ctx.restore(); return done;
}
// Nakreslí stromy pole (l) bez stínu (ten je v podkladu). tr = posun a měřítko plátna (stromy se pak kopírují přesně na jeho body). clips = kreslit jen části uvnitř těchto obdélníků (stromy před vozidlem, viz treesInFront).
function forestTile(x, y, lod, l, clips, tr) {
  const [cx, cy] = treeBase(x, y);
  if (view3d.forest && state.map[y][x] === T.FOREST && forest3d(x, y, cx, cy, clips)) return;
  if (!lod) {
    if (clips) { for (const t of l) for (const c of clips) drawTree(ctx, t, cx + t.x, cy + t.y, c); return; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); for (const t of l) drawTree(ctx, t, cx + t.x, cy + t.y, null, tr); ctx.setTransform(tr.a, 0, 0, tr.a, tr.e, tr.f); return;
  }
  if (state.map[y][x] !== T.FOREST) { circle(cx, cy - 1, 1.6 + plantedStage(x, y) * 0.6, '#3f7038'); return; }
  farTrees(x, y, state.stock[y][x]).forEach(([dx, dy, r, dark, light]) => { circle(cx + dx, cy + dy, r, dark); circle(cx + dx - r * 0.24, cy + dy - r * 0.28, r * 0.64, light); });
}
// Pole lesa, jejichž stromy stojí před vozidlem nebo budovou a musí se nakreslit znovu přes ně (stromy jsou jinak v mezipaměti).
// Ke každému poli si pamatuje obdélníky kolem těch vozidel a budov: znovu se kreslí jen kus stromu uvnitř. Celý strom by překryl
// koruny stromů před sebou, které se znovu nekreslí, a ty by při průjezdu vozidla problikávaly.
function treesInFront(byTile) {
  const front = new Map();
  const mark = (ox, oy, w, h, x0, y0, x1, y1, vx) => {   // pole ox, oy a velikost w × h; obdélník v pixelech mapy (u budovy vx = kde má přední roh, od něj se spodní hrana do stran zvedá)
    for (let y = oy - 1; y <= oy + h + 1; y++) for (let x = ox - 1; x <= ox + w + 1; x++) {
      if (!inM(x, y) || (x <= ox && y <= oy) || (x < ox && y - oy < 2) || (y < oy && x - ox < 2) || !(hasTrees(x, y) || state.bld[y][x] === B.HOUSE)) continue;
      const bottom = vx === undefined ? y1 : y1 - Math.max(0, Math.abs((x - y) * HW - vx) - HW) / 2, k = y * N + x, l = front.get(k);
      if (!l) front.set(k, [[x0, y0, x1, bottom]]); else if (!l.some(r => r[0] <= x0 && r[1] <= y0 && r[2] >= x1 && r[3] >= bottom)) l.push([x0, y0, x1, bottom]);
    }
  };
  for (const key in byTile) byTile[key].forEach(v => { const p = PZ(v.x + 0.5, v.y + 0.5), z = truckLift(v.x + 0.5, v.y + 0.5); mark(Math.round(v.x), Math.round(v.y), 1, 1, p[0] - 22, p[1] - z - 34, p[0] + 22, p[1] + 12); });
  poleKeys().forEach(q => {   // stožáry vedení: stromy před nimi i na jejich poli
    const p = PZ(q.x + 0.5, q.y + 0.5), r = [p[0] - 12, p[1] - 48, p[0] + 12, p[1] + 6], k = q.y * N + q.x; mark(q.x, q.y, 1, 1, ...r);
    if (hasTrees(q.x, q.y)) { const l = front.get(k); if (l) l.push(r); else front.set(k, [r]); }
  });
  [[state.inds.lumber, B.LUMBER], [state.inds.sawmill, B.SAWMILL], [state.inds.coal, B.COAL], [state.inds.power, B.POWER], [state.inds.quarry, B.QUARRY], [state.inds.brick, B.BRICK], [state.inds.farm, B.FARM], [state.inds.mill, B.MILL], [state.inds.well, B.WELL], [state.inds.tower, B.TOWER], [state.inds.iron, B.IRON], [state.inds.smelter, B.SMELTER], [state.inds.factory, B.FACTORY], [state.depots, B.DEPOT], [state.subs, B.SUBST], [state.stations, B.LOAD]].forEach(([list, code]) =>
    list.forEach(o => {
      const s = o.size || SIZE[code], w = o.rail && code === B.LOAD ? stW(o) : s, h = o.rail && code === B.LOAD ? stH(o) : s;   // nádraží může být dlouhé a s víc kolejemi
      const top = P(o.x, o.y), y0 = top[1] - tileBase(o.x, o.y) * HSTEP; mark(o.x, o.y, w, h, top[0] - h * HW - 4, y0 - 90, top[0] + w * HW + 4, y0 + (w + h) * HH + 3, top[0] + (w - h) * HW);
    }));
  return front;
}

// Jemné ztmavení okrajů obrazovky, připravené jednou pro danou velikost plátna.
function drawVignette() {
  const cw = canvas.width, ch = canvas.height;
  if (!vignette || vignette.width !== cw || vignette.height !== ch) {
    vignette = document.createElement('canvas'); vignette.width = cw; vignette.height = ch;
    const g = vignette.getContext('2d'), gr = g.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.38)'); g.fillStyle = gr; g.fillRect(0, 0, cw, ch);
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(vignette, 0, 0);
}

// ---------- hlavní kreslení ----------
function footprint(ox, oy, s, col, w, h = s) {
  const a = PZ(ox, oy), b = PZ(ox + s, oy), c = PZ(ox + s, oy + h), d = PZ(ox, oy + h);
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
}

// Vrací true, když ještě není vše dokreslené (po změně přiblížení) a je potřeba další snímek.
export function draw() {
  pending = false; plantFrame();
  const q = Q();
  now = q.anim ? Date.now() / 1000 : 0; vw = canvas.clientWidth; vh = canvas.clientHeight;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1d2b2a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const z = cam.z, s = z * dpr; ctx.setTransform(s, 0, 0, s, cam.x * dpr, cam.y * dpr); ctx.imageSmoothingEnabled = true;

  const mh = maxHeight();
  if (mh * HSTEP !== maxLift) { maxLift = mh * HSTEP; clearCache(); }   // jiná mapa (jiná výška hor): obdélníky mají jiný rozsah
  const lod = z < q.lod;   // při oddálení se kreslí jednodušeji
  const S = cacheScale(s);  // měřítko mezipaměti (0 = velké přiblížení, kreslí se přímo)
  if (setTreeScale(S || Math.min(s, 12), !S)) pending = true;
  syncPlanted();
  const tr = { a: s, e: cam.x * dpr, f: cam.y * dpr };
  const byTile = {};     // auta podle pole, aby se kreslila ve správném pořadí s budovami
  const put = v => { if (inTunnel(Math.round(v.x), Math.round(v.y))) return; const key = Math.round(v.y) * N + Math.round(v.x); (byTile[key] = byTile[key] || []).push(v); };
  state.trucks.forEach(k => { if (!k.out || k.air) return; if (k.type === 'train') trainSegs(k).forEach(put); else put(k); });   // letadla se kreslí až nad vším
  for (const key in byTile) if (byTile[key].length > 1) byTile[key].sort((a, b) => (a.x + a.y) - (b.x + b.y));   // víc vozidel v jednom poli (vagóny vlaku): zadní první, jinak by vagón překryl lokomotivu
  // seznam viditelných polí v pořadí zezadu dopředu (x, y po dvojicích)
  const vis = [];
  // jen úhlopříčky d = x + y a sloupce u = x - y, které mohou být na obrazovce (na velké mapě se neprochází celá)
  const u0 = Math.floor((-90 * z - cam.x) / (HW * z)), u1 = Math.ceil((vw + 130 * z - cam.x) / (HW * z));   // vpravo víc: podnik 4×4 se kreslí od svého pravého rohu a sahá 112 px doleva
  const d0 = Math.max(0, Math.floor((-140 * z - cam.y) / (HH * z))), d1 = Math.min(2 * N - 2, Math.ceil((vh + (100 + maxLift) * z - cam.y) / (HH * z)));
  for (let d = d0; d <= d1; d++) for (let x = Math.max(0, d - N + 1, Math.ceil((d + u0) / 2)); x <= Math.min(d, N - 1, Math.floor((d + u1) / 2)); x++) {
    const y = d - x, px = (x - y) * HW * z + cam.x, py = (x + y) * HH * z + cam.y;
    if (px < -90 * z || px > vw + 130 * z || py < -140 * z || py > vh + (100 + maxLift) * z) continue;   // mimo obrazovku (kopce zvednou pole výš)
    vis.push(x, y);
  }
  const near = new Map();   // při velkém přiblížení: stromy viditelných polí
  // 1. průchod: celý podklad (terén, silnice, mosty), aby nic plochého nepřekrylo auto ani budovu
  if (S) {
    drawGround(S, lod, q); waterLayer(vis, lod);
    // mosty až nad vlnící se vodou (jejich nosníky a lana sahají nad vodu za nimi); je jich málo, kreslí se každý snímek
    for (let i = 0; i < vis.length; i += 2) { const x = vis[i], y = vis[i + 1]; if (state.bridge[y][x]) bridgeLayer(x, y); }
  }
  else {
    for (let i = 0; i < vis.length; i += 2) { const x = vis[i], y = vis[i + 1]; groundTile(x, y, (x - y) * HW, (x + y) * HH, lod); }
    for (let i = 0; i < vis.length; i += 2) {
      const x = vis[i], y = vis[i + 1];
      if (hasRoadLayer(x, y)) roadLayer(x, y);
      if (state.rail[y][x]) railLayer(x, y);
      if (state.bridge[y][x]) bridgeLayer(x, y);
    }
    const box = [-cam.x / z, -cam.y / z, (vw - cam.x) / z, (vh - cam.y) / z];
    for (let i = 0; i < vis.length; i += 2) { const x = vis[i], y = vis[i + 1]; if (hasTrees(x, y) && treesNear(x, y, box)) near.set(y * N + x, lod ? null : treesOf(x, y, q)); }
    if (!lod) treeShadows(near);
  }
  if (POWER_TOOLS[state.mode] || (state.ghost && state.ghost.mode === 'subst')) for (let i = 0; i < vis.length; i += 2) { const c = powerTint(vis[i], vis[i + 1]); if (c) poly(tileQuad(vis[i], vis[i + 1]), c); }   // kde je proud
  // náhled čáry (silnice, most, buldozer): zelená pole se postaví, červená ne
  if (state.line) { state.line.tiles.forEach(t => poly(tileQuad(t.x, t.y), t.ok ? 'rgba(80,230,80,.5)' : 'rgba(235,70,60,.5)')); const sp = state.line.station; if (sp && sp.ok && state.reachOn !== false) stationReach(sp.o.x, sp.o.y, sp.w, sp.h, false); }
  if (state.bridgePlan) { const bp = state.bridgePlan; [bp.a, ...bp.water, bp.b].forEach(t => poly(tileQuad(t.x, t.y), 'rgba(80,230,80,.5)')); }   // most čeká na výběr typu
  // 2. průchod: stromy, auta a budovy v pořadí zezadu dopředu (s mezipamětí jen stromy před auty a budovami)
  const sigSet = new Map(state.signals.map(s => [s.y * N + s.x, s])), wreckSet = new Map(state.wrecks.map(w => [w.y * N + w.x, w]));
  const front = S ? treesInFront(byTile) : null, poles = poleKeys();
  // Zadní část celého nádraží se kreslí naráz u jeho prvního viditelného pole: před vozidly na něm (dlouhý vlak přesahuje do sousedních polí), ale až po podniku, který za ním stojí.
  const doneB = new Set(), building = (x, y) => { const o = state.org[y][x], k = o.y * N + o.x; if (!doneB.has(k)) { doneB.add(k); drawBuilding(state.bld[y][x], o.x, o.y); } };
  const stationBack = (x, y) => {
    const s = stationAtTile(x, y), k = 's' + s.id; if (doneB.has(k)) return; doneB.add(k);
    const by = s.axis !== 'y', n = s.axis !== 'y' ? stW(s) : stH(s);
    for (let i = 0; i < n; i++) { const u = s.x + (by ? i : -1), v = s.y + (by ? -1 : i), c = inM(u, v) && state.bld[v][u]; if (c && c !== B.RSTOP && c !== B.HOUSE && c !== B.STOP && !isRoadBld(c) && c !== B.AIRPORT) building(u, v); }
    for (let j = 0; j < stH(s); j++) for (let i = 0; i < stW(s); i++) drawStop(s.x + i, s.y + j, false);
  };
  const vehiclesAt = key => { const l = byTile[key]; if (l) { delete byTile[key]; l.forEach(v => v.seg ? trainCar(v) : truck(v)); } };   // vozidla pole se kreslí jen jednou
  for (let i = 0; i < vis.length; i += 2) {
    const x = vis[i], y = vis[i + 1], b = state.bld[y][x];
    if (state.pline[y][x]) { const g = gantryAt(x, y), q = poles.get(y * N + x); if (g) g.forEach(a => drawGantry(PW, a)); if (q && !q.term) drawPole(PW, q, lod); }   // stožár vedení stojí za vším ostatním na poli
    const fk = y * N + x; if (S ? front.has(fk) && hasTrees(x, y) : near.has(fk)) forestTile(x, y, lod, S ? (lod ? null : treesOf(x, y, q)) : near.get(fk), S ? front.get(fk) : null, tr);
    if (state.tunnel[y][x]) drawPortal(x, y);
    if (b === B.RSTOP) stationBack(x, y);
    if (sigSet.has(y * N + x)) drawSignal(sigSet.get(y * N + x));
    if (wreckSet.has(y * N + x)) drawWreck(wreckSet.get(y * N + x));
    if (b === B.STOP) drawStop(x, y, false);                     // zadní nástupiště průjezdné zastávky je za autem (nádraží viz výše)
    // zadní závora přejezdu patří za vlak, který na přejezd zezadu najíždí (pole před ním po koleji), ale před auto, které za ní čeká
    if (!lod) for (const [dx, dy] of [[1, 0], [0, 1]]) if (isCrossing(x + dx, y + dy) && crossingRailAxis(x + dx, y + dy) === (dx ? 'x' : 'y')) { if (!state.bld[y + dy - dx][x + dx - dy]) vehiclesAt((y + dy - dx) * N + x + dx - dy); drawGates(x + dx, y + dy, false); }
    const wired = state.wire[y][x] && b !== B.RDEPOT; if (wired) drawWire(x, y, false, lod);
    vehiclesAt(y * N + x);   // auto stojí před budovami za sebou a pod střechami před sebou
    if (!lod && isCrossing(x, y)) drawGates(x, y, true);
    if (wired) drawWire(x, y, true, lod);
    if (b === B.RSTOP) drawStop(x, y, true);     // nádraží: přední část (u velkého i střecha) každého pole zvlášť
    if (b === B.HOUSE) { if (!S || front.has(y * N + x)) houseOnGround(x, y, lod); }   // dům je v mezipaměti; znovu jen před autem
    else if (b && b !== B.RSTOP) { const o = state.org[y][x], sz = SIZE[b], yard = isRoadBld(b) || b === B.AIRPORT;   // podnik se kreslí dřív než pole před ním (nádraží, trolej), zastávka s dvorem až po autech na dvoře
      if (o.x + sz - 1 === x && o.y + (yard ? sz - 1 : 0) === y) building(x, y); }
  }
  drawFeeders(PW, wireOver, WIRE_Z); drawSpans(PW, lod, p => { const sx = p[0] * z + cam.x, sy = p[1] * z + cam.y; return sx > -99 * z && sx < vw + 99 * z && sy > -60 * z && sy < vh + (60 + maxLift) * z; });   // dráty vedení nad vlaky a stromy
  state.trucks.forEach(k => { if (k.out && k.air) drawPlane(k); });
  // náhled stavby (zelený = lze postavit, červený = nelze)
  if (state.ghost) {
    const g = state.ghost, c = canPlace(g.mode, g.x, g.y);
    for (let i = 0; i < g.size; i++) for (let j = 0; j < g.size; j++) poly(tileQuad(g.x + i, g.y + j), c.ok ? 'rgba(80,230,80,.55)' : 'rgba(235,70,60,.55)');
    if (c.ok) { ctx.globalAlpha = 0.65; drawBuilding(c.code, g.x, g.y); ctx.globalAlpha = 1; }
    if (c.ok && state.reachOn !== false && STATION_TYPES_KEYS.includes(g.mode)) stationReach(g.x, g.y, g.size, g.size, c.kind === 'pax');
  }
  if (state.infoSel) { const o = state.infoSel, b = state.bld[o.y][o.x]; if (b) footprint(o.x, o.y, SIZE[b], '#ffe27a', 1.6); const st = b && state.stations.find(s => s.x === o.x && s.y === o.y); if (st && st.rail) for (let i = 0; i < stW(st); i++) for (let j = 0; j < stH(st); j++) footprint(st.x + i, st.y + j, 1, '#ffe27a', 1.6); if (st && st.kind === 'pax') reach(st.x, st.y, stW(st), stH(st)); }
  if (state.holeSel) footprint(state.holeSel.x, state.holeSel.y, 1, '#ffe27a', 1.6);
  ctx.font = 'bold 9px Georgia'; ctx.textAlign = 'center';
  state.inds.lumber.forEach(m => { const p = PZ(m.x + 1.5, m.y + 1.5); label((m.lv > 1 ? 'Ú' + m.lv + ' ' : '') + state.bw[m.y][m.x], p[0], p[1] - 34, '#ffe27a'); });
  state.inds.coal.forEach(m => { const p = PZ(m.x + 1.5, m.y + 1.5); label((m.lv > 1 ? 'Ú' + m.lv + ' ' : '') + m.coal + (m.reserve <= 0 ? ' ✖' : ''), p[0], p[1] - 40, '#cfd3da'); });
  state.inds.power.forEach(f => { const p = PZ(f.x + 2, f.y + 2); label((f.lv > 1 ? 'Ú' + f.lv + ' ' : '') + f.coal, p[0], p[1] - 56, '#ffe27a'); });
  state.inds.sawmill.forEach(f => { const p = PZ(f.x + 2, f.y + 2); label((f.lv > 1 ? 'Ú' + f.lv + ' ' : '') + f.planks, p[0], p[1] - 52, '#f4f0e0'); });
  state.stations.forEach(st => { const p = PZ(st.x + stW(st) / 2, st.y + stH(st) / 2); label('Z' + st.id + ((st.kind === 'pax' || st.kind === 'rail') && waitingTotal(st) ? ' · ' + waitingTotal(st) + ' 🧍' + (waitingTotal(st, 'mail') ? ' ' + waitingTotal(st, 'mail') + ' ✉️' : '') : ''), p[0], p[1] - 22, ROOF[st.kind] ? LABEL[st.kind] : '#ffd9a0'); });
  state.pops.forEach(p => { const q = PZ(p.x + 0.5, p.y + 0.5); label(p.text, q[0], q[1] - 8 - p.t * 0.4, p.color || '#8dff8d'); });
  if (state.sel) footprint(state.sel.x, state.sel.y, 1, '#ffe27a', 1.5);
  if (state.sel && state.sel.corner !== undefined && (state.mode === 'raise' || state.mode === 'lower')) {   // Krajina: roh, který se naposledy měnil
    const o = [[0, 0], [1, 0], [1, 1], [0, 1]][state.sel.corner], p = PZ(state.sel.x + o[0], state.sel.y + o[1]);
    ctx.beginPath(); ctx.arc(p[0], p[1], 3.5, 0, Math.PI * 2); ctx.fillStyle = '#ffe27a'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#3a2a00'; ctx.stroke();
  }

  townLabels();
  // jemné ztmavení okrajů obrazovky (v nízké kvalitě se vynechává)
  if (q.vignette) drawVignette();
  return pending || plantsWaiting();
}
