// Kreslení na canvas. Jen čte stav hry, nic nepočítá. Vše je kreslené kódem (žádné obrázky).
// Kvůli rychlosti na telefonu se nepohyblivé věci kreslí jednou do mezipaměti (viz část "mezipaměť").
import { rivalHqs } from './rivalbuild.js';
import { sightDef } from './sights.js';
import { isRailBridge, N, NY, TW, TH, T, B, SIZE, RENEW, bldH, isAirport, HSTEP, NEAR, isRoadBld, WAGONS, WAGON_M, LOCO_M, wagonLen, vehGap, locoLen, CARGO, REGROW_DAYS, industryOfCode } from './config.js';
import { drawCar } from './trainart.js';
import { hasPlantArt, drawPlant, plantFrame, plantsWaiting } from './factoryart.js';
import { TREE_H, clearTrees, setTreeScale, drawTree, treeShadow, forestTrees, plantedTrees, farTrees, bushFor } from './treeart.js';
import { drawHouseArt, styleAt, houseShadow, houseBushes, houseScale, houseFrame, houseVisible, clearHouses } from './houseart.js';
import { houseYear } from './towns.js';
import { paintGround, paintWater, texture, roadTex } from './groundart.js';
import { drawTracks, drawStrip } from './railart.js';
import { bridgeParts, DECK, PIER } from './bridgeart.js';
import { liftUp } from './lift.js';
import { syncCurves, curvePoint, curveTile, curveSig } from './curves.js';
import { syncFields, fieldAt, cropStage, herd } from './fields.js';
import { waitingTotal } from './passengers.js';
import { shipArt, portArt } from './shipart.js';
import { portSpot, portLinks } from './ships.js';
import { state } from './state.js';
import { cam } from './camera.js';
import { hash } from './generation.js';
import { LANE, laneOf, lenOf, effWagons, locoOf, capOf, haul, modelOf } from './trucks.js';
import { signalLights, consistTrail } from './traffic.js';
import { signalPose } from './sigpose.js';
import { signalPost } from './icons.js';
import { isPathSignal } from './signals.js';
import { isCrossing, crossingRailAxis, gateSide, gateDown, gateBroken } from './crossing.js';
import { offRoad, headingOf, SINK_STEPS } from './drive.js';
import { reachType, canPlace } from './buildings.js';
import { nearOf } from './config.js';
import { isMouth, isRamp, rampLevel, onRamp, bridgeRun, deckHeight, DECK_H, btype, bridgeBase, isWired, rectDist, DOORS, depotDoor, bridgeAxis, stopAxis, slopeAxis, tileCorners, tileBase, groundAt, foundLevel, maxHeight, inTunnel, stationAtTile, stW, stH, dgLinks, railJoined, roadJoined, stubY } from './world.js';
import { settings } from './settings.js';
import { seeOf } from './seethrough.js';
import { airportGround, airportBuildings, planeArt } from './airart.js';
import { heliArt, heliportGround, heliportBuildings } from './heliart.js';
import { drawPole, drawCharger, drawSpans, drawGantry, drawSubst, drawExport, drawBorderLines, drawFeeders, powerTint, poleKeys, gantryAt } from './powerart.js';
import { drawWind, drawSolar, drawStore } from './renewart.js';
import { mouthAt, mouthOf, behindMouth, floorZ, clipMouth, drawMouth, drawCut, ghostMouth, portalBox, clearPortals } from './portalart.js';
import { drawBorder } from './importart.js';
import { look, syncLook, snowOn } from './seasons.js';
import { drawWeather } from './weatherart.js';
import { landSign, ownLand } from './land.js';
import { at as fieldPoint } from './fields.js';
import { firmColor } from './hq.js';

const HW = TW / 2, HH = TH / 2;
let ROT = null;   // otočení kreslení vozidla o ±45° (šikmé koleje): { cx, cy, c, s } – body se otočí kolem středu vozidla
const P = (x, y) => {
  if (ROT) { const a = x - ROT.cx, b = y - ROT.cy; const nx = ROT.cx + a * ROT.c - b * ROT.s; y = ROT.cy + a * ROT.s + b * ROT.c; x = nx; }
  return [(x - y) * HW, (x + y) * HH];
};   // bod mapy (v polích) -> bod v "světě" (na hladině 0)
// Kopce: GZ = výška terénu v pixelech v bodě mapy, PZ = bod na povrchu terénu, tileQuad = čtyři rohy pole na jejich výškách.
const GZ = (fx, fy) => groundAt(fx, fy) * HSTEP;
const GV = (fx, fy) => floorZ(fx, fy) ?? GZ(fx, fy);   // výška pod vozidlem: hned za vjezdem tunelu je kolej ve výšce vjezdu, ne na kopci
const PZ = (fx, fy) => { const p = P(fx, fy); return [p[0], p[1] - GZ(fx, fy)]; };
function tileQuad(x, y, s) {   // s = vlastní výšky rohů (náhled náspu)
  const c = s || tileCorners(x, y), sx = (x - y) * HW, sy = (x + y) * HH;
  return [[sx, sy - c[0] * HSTEP], [sx + HW, sy + HH - c[1] * HSTEP], [sx, sy + TH - c[2] * HSTEP], [sx - HW, sy + HH - c[3] * HSTEP]];
}
let maxLift = 0;   // nejvyšší výška terénu na mapě v pixelech (kvůli tomu, co je vidět)
// Kvalita grafiky: kolik bodů se kreslí (dpr), od kdy se zjednoduší (lod), kolik stromů na poli a jestli se animuje voda a kouř.
const QUALITY = {
  low:    { dpr: 1,   lod: 1.3, trees: 1, anim: false, vignette: false },
  medium: { dpr: 1.5, lod: 1.0, trees: 2, anim: true,  vignette: true },
  high:   { dpr: 2,   lod: 0.8, trees: 3, anim: true,  vignette: true },
};
const Q = () => QUALITY[settings.quality] || QUALITY.medium;
let canvas, ctx, dpr = 1, now = 0, vw = 0, vh = 0;

export function initRenderer(c) { canvas = c; ctx = c.getContext('2d'); size(); window.addEventListener('resize', resize); }
// Přepočítá rozlišení plátna (volá se i po změně kvality v Nastavení).
function size() {
  dpr = Math.min(window.devicePixelRatio || 1, Q().dpr);
  canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr);
}
export function resize() { size(); clearCache(); draw(); }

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
function ellipse(x, y, rx, ry, col) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.2832); ctx.fillStyle = col; ctx.fill(); }
function circle(x, y, r, col) { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fillStyle = col; ctx.fill(); }

// Kvádr na mapě: pole [x0, x0+w] × [y0, y0+d] (v polích), výška od z0 do z0+h (pixely). Vidět je levá a pravá stěna a horní plocha.
const cargoLook = k => k.cargo === 'mail' ? { color: '#e0b83a', top: '#f0d35a' } : CARGO[k.cargo] || CARGO.wood;   // barva nákladu na autě a vagónu
function box(x0, y0, w, d, z0, h, col, topCol) {
  const zt = z0 + h, A = P(x0, y0), Bb = P(x0 + w, y0), C = P(x0 + w, y0 + d), D = P(x0, y0 + d);
  poly([[D[0], D[1] - z0], [C[0], C[1] - z0], [C[0], C[1] - zt], [D[0], D[1] - zt]], shade(col, 0.82));    // levá stěna
  poly([[Bb[0], Bb[1] - z0], [C[0], C[1] - z0], [C[0], C[1] - zt], [Bb[0], Bb[1] - zt]], shade(col, 0.62)); // pravá stěna
  poly([[A[0], A[1] - zt], [Bb[0], Bb[1] - zt], [C[0], C[1] - zt], [D[0], D[1] - zt]], snowOn(topCol || shade(col, 1.12), 0.9)); // horní plocha (v zimě se sněhem)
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
// Je obdélník v pixelech mapy celý mimo obrazovku? (co není vidět, se nekreslí)
const outside = (x0, y0, x1, y1) => x1 * cam.z + cam.x < 0 || y1 * cam.z + cam.y < 0 || x0 * cam.z + cam.x > vw || y0 * cam.z + cam.y > vh;
function label(text, sx, sy, color) {
  if (outside(sx - 150, sy - 40, sx + 150, sy + 40)) return;
  const w = text.length * 5.6 + 8;   // tmavý podklad, aby byl text čitelný na čemkoli
  ctx.fillStyle = 'rgba(20,28,27,.72)'; ctx.fillRect(sx - w / 2, sy - 9, w, 12);
  ctx.fillStyle = color; ctx.fillText(text, sx, sy);
}

// ---------- terén ----------
const STATION_TYPES_KEYS = ['stop', 'station', 'paxStop', 'paxStation', 'airport', 'airportBig', 'heliport', 'port'], hasFloor = c => isAirport(c) || c === B.HELIPORT;
const inM = (x, y) => x >= 0 && y >= 0 && x < N && y < NY;

// ---------- silnice a mosty ----------
// Kreslí se v souřadnicích mapy (pole 1 × 1): okraje vedou podél os mapy a konce přesně po hraně pole,
// takže na sebe kusy silnice navazují bez mezer (dřív na spojích vykukovaly trojúhelníčky trávy).
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const EXT = 0.04;   // kus silnice o kousek přesahuje hranu pole, aby mezi poli nebyl vidět šev
const lifted = (pts, lift, z) => pts.map(([a, b]) => { const p = P(a, b); return [p[0], p[1] - lift - (z ?? GZ(a, b))]; });   // body na povrchu terénu
// Obdélník od středu pole (x, y) k jeho hraně ve směru (dx, dy); w = poloviční šířka (v polích).
function armPts(x, y, dx, dy, w) {
  const cx = x + 0.5, cy = y + 0.5, ex = cx + dx * (0.5 + EXT), ey = cy + dy * (0.5 + EXT), px = -dy * w, py = dx * w;
  return [[cx + px - dx * w, cy + py - dy * w], [ex + px, ey + py], [ex - px, ey - py], [cx - px - dx * w, cy - py - dy * w]];
}
const cutZ = (x, y) => isMouth(x, y) ? tileBase(x, y) * HSTEP : undefined;   // vjezd tunelu je rovný zářez, i jeho hrana u kopce
function band(x, y, arms, w, col) {
  const cx = x + 0.5, cy = y + 0.5, z = cutZ(x, y);
  poly(lifted([[cx - w, cy - w], [cx + w, cy - w], [cx + w, cy + w], [cx - w, cy + w]], 0, z), col);
  arms.forEach(([dx, dy]) => poly(lifted(armPts(x, y, dx, dy, w), 0, z), col));
}
// Má pole silnici nakreslenou v podkladu? (silnice a vnitřek velkých zastávek)
const hasRoadLayer = (x, y) => { const b = state.bld[y][x]; return state.road[y][x] || b === B.LOAD || b === B.UNLOAD || b === B.PAX; };
// ---- koleje: ke každému sousednímu poli s kolejí vede rameno, na svahu jen po jeho směru; samotné kreslení je v railart.js ----
let gauge = 0.09;   // kolejnice od osy koleje (v polích); 3D modely mají skutečný rozchod 1 435 mm = 0,06
let texS = 4, dotK = 2;   // měřítko textur silnic a kolejí a kolik bodů má pixel mapy na plátně, na které se právě kreslí
// Ramena kolejí z pole (x, y): ke každému sousedovi, se kterým se kolej spojuje (stejné pravidlo, podle jakého jezdí vlaky).
const railArmsAt = (x, y) => DIRS.filter(([dx, dy]) => railJoined(x, y, dx, dy));
// Zatáčka kolejí: rovná kolej se dvěma kolmými rameny bez přejezdu, budovy, mostu a svahu – vrací [rameno1, rameno2], jinak null. Kreslí se jako oblouk a vlaky po něm jedou.
function curveOf(x, y) {
  if (!inM(x, y) || !state.rail[y][x] || state.road[y][x] || state.bld[y][x] || state.bridge[y][x] || state.tunnel[y][x] || state.dg[y][x] || slopeAxis(x, y)) return null;
  const arms = railArmsAt(x, y);
  return arms.length === 2 && arms[0][0] * arms[1][0] + arms[0][1] * arms[1][1] === 0 ? arms : null;
}
// Oblouk uvnitř pole: čtvrtkružnice o poloměru půl pole kolem rohu mezi rameny (stejný tvar kreslí railart.js).
function arcPoint(x, y, d1, d2, th, f) {
  const cx = x + 0.5 + 0.5 * (d1[0] + d2[0]), cy = y + 0.5 + 0.5 * (d1[1] + d2[1]), c = Math.cos(th), s = Math.sin(th);
  return [cx + (-0.5 * d2[0] * c - 0.5 * d1[0] * s) * f, cy + (-0.5 * d2[1] * c - 0.5 * d1[1] * s) * f];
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
// Velký oblouk (zlom o 45° přes víc polí, curves.js): vozidlo se posune na kružnici a natočí po ní.
function warpOnBend(seg) {
  const p = curvePoint(seg.x, seg.y); if (!p) return; const lv = rampLevel(seg.x + 0.5, seg.y + 0.5); if (lv !== null) seg.lv = lv;   // na náspu platí výška z osy trati, ne z místa, kam oblouk vůz posune
  const h = ((seg.face || 0) * 90 + (seg.rot || 0)) * Math.PI / 180, a0 = Math.cos(p.a - h) < 0 ? p.a + Math.PI : p.a,   // oblouk je popsán pro jízdu od rovné části k šikmé; při jízdě opačně se směr otočí (jinak byla lokomotiva obráceně)
    ang = Math.round(a0 / (Math.PI / 4)) * (Math.PI / 4), c = Math.cos(ang), sn = Math.sin(ang), face = Math.abs(sn) > Math.abs(c) + 1e-6 ? (sn > 0 ? 1 : 3) : (c > 0 ? 0 : 2);
  seg.ang = a0; seg.x = p.x; seg.y = p.y; seg.face = face; seg.rot = ((ang * 180 / Math.PI - face * 90 + 180) % 360 + 360) % 360 - 180;   // sprite jen po 45° (volné otočení o libovolný úhel vypadalo „bokem“ a blikalo); poloha jde po oblouku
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
// Ramena koleje na poli pro railart.js. Koleje nádraží vedou jen po jeho délce (sousední koleje se nepropojují křížem), osamělé pole má krátký kus koleje.
function trackAt(x, y) {
  const station = state.bld[y][x] === B.RSTOP, dg = state.dg[y][x], sa = dg ? null : slopeAxis(x, y) || (station ? stopAxis(x, y) : null);
  const dirs = [...railArmsAt(x, y), ...(dg ? dgLinks(x, y) : [])];
  return { x, y, dirs: dirs.length ? dirs : sa === 'y' || (!sa && stubY(x, y)) ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]], cross: !!state.road[y][x], bare: station, curve: curveTile(x, y) };
}
// Koleje všech polí najednou (each projde pole): beton nádraží, pak lože, pražce a kolejnice. Závory přejezdu se hýbou, kreslí se každý snímek (drawGates).
function railLayer(each, lod, part) {
  const list = []; each((x, y) => { if (state.rail[y][x]) { if (part !== 'bed' && state.bld[y][x] === B.RSTOP) wideConcrete(x, y); list.push(trackAt(x, y)); } });
  drawTracks(ctx, list, gauge, texS, dotK, lod, part);
}
// Vnitřek velké zastávky: asfaltová plocha přes celé pole, po okrajích zastávky obrubník (kromě vjezdů).
function stationYard(x, y) {
  const o = state.org[y][x];
  poly(lifted([[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], 0), roadTex('road', texS));
  DIRS.forEach(([dx, dy]) => {
    const nx = x + dx, ny = y + dy, no = inM(nx, ny) && state.org[ny][nx];
    if ((no && no.x === o.x && no.y === o.y) || roadJoined(x, y, dx, dy)) return;   // uvnitř zastávky nebo vjezd
    const ex = x + 0.5 + dx * 0.5, ey = y + 0.5 + dy * 0.5;
    line(PZ(ex - dy * 0.5, ey - dx * 0.5), PZ(ex + dy * 0.5, ey + dx * 0.5), '#5f5c52', 1.6);
  });
}
// Silnice na poli: edge = jen krajnice (kreslí se nejdřív na všech polích, aby nepřekryla vozovku sousedního pole), jinak vozovka.
function roadLayer(x, y, edge) {
  if (!state.road[y][x]) { if (!edge) stationYard(x, y); return; }
  const arms = DIRS.filter(([dx, dy]) => roadJoined(x, y, dx, dy));   // stejné pravidlo, podle jakého jezdí auta
  if (edge) { if (look.level < 2) band(x, y, arms, 0.41, texture('scatter', texS)); band(x, y, arms, 0.35, roadTex('verge', texS)); return; }
  band(x, y, arms, 0.3, roadTex('road', texS));    // vozovka
  arms.forEach(([dx, dy]) => {   // vjezd do velké zastávky přes celou šířku pole, aby mezi vjezdy nezůstala tráva
    const b = inM(x + dx, y + dy) && state.bld[y + dy][x + dx];
    if (b === B.LOAD || b === B.UNLOAD || b === B.PAX) poly(lifted(armPts(x, y, dx, dy, 0.5).map(([a, c], i) => i === 0 || i === 3 ? [a + dx * 0.5, c + dy * 0.5] : [a, c]), 0), roadTex('road', texS));
  });
  ctx.setLineDash([3, 3]); const cz = cutZ(x, y);
  arms.forEach(([dx, dy]) => line(...lifted([[x + 0.5, y + 0.5], [x + 0.5 + dx * 0.5, y + 0.5 + dy * 0.5]], 0, cz), '#e6dfae', 0.9));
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
const css = c => 'rgb(' + c.map(Math.round) + ')';
// part = 'front': jen přední strana a příčníky (kreslí se až po vozidlech na mostě); jinak vše ostatní.
// Zvedací most (lift.js): před lodí vyjede celá mostovka nahoru, jinak se kreslí stejně.
function bridgeLayer(x, y, part) { const up = liftUp(x, y); if (!up) return bridgeSpan(x, y, part); ctx.save(); ctx.translate(0, -18 * up); const r = bridgeSpan(x, y, part); ctx.restore(); return r; }
function bridgeSpan(x, y, part) {
  const type = btype(state.bridge[y][x]), isRail = isRailBridge(state.bridge[y][x]), dx = bridgeAxis(x, y) === 'x' ? 1 : 0, dy = 1 - dx;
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
  if (part !== 'front') poly([at(-EXT, -1, 0.38, fl), at(1 + EXT, -1, 0.38, fl), at(1 + EXT, 1, 0.38, fl), at(-EXT, 1, 0.38, fl)], 'rgba(0,0,0,.2)');   // stín na vodě
  const high = flat || hd(0.5) > H * 0.6;   // pilíře jen tam, kde je most nahoře (ne na rampě)
  // konstrukce podle bridgeart.js (stejná jako z kabiny): s = strana, výšky v polích → pixely
  const K = 17, low = (tt, s, w) => line(at(tt, s, w, hd(tt)), at(tt, s, w, fl), css(PIER[type]), type === 2 ? 4 : type === 3 ? 2.4 : 1.6);
  const bars = (list, s) => list.forEach(q => line(at(q[0], s, q[1], hd(q[3]) + q[2] * K), at(q[4], s, q[5], hd(q[7]) + q[6] * K), css(q[9]), Math.max(0.45, q[8] * 24)));
  const parts = bridgeParts(type, r.i, r.len);
  if (part === 'front') { bars(parts.over, 1); bars(parts.side, 1); return r; }   // před vozidly na mostě
  if (type === 2 && high) low(0.5, 0, 0); else if (type === 1) { low(0.5, -1, 0.3); low(0.5, 1, 0.3); } else if (type === 3) [r.i === 0 && 0.15, r.i === r.len - 1 && 0.85].forEach(q => { if (q) { low(q, -1, 0.35); low(q, 1, 0.35); } });
  bars(parts.side, -1);                                                         // zadní strana je za mostovkou
  deck(0.36, 0, css(DECK[type].map(v => v * 0.62))); deck(0.3, 0.01, css(DECK[type]));
  if (isRail) {   // železniční most: štěrk, pražce a dvě kolejnice místo silnice
    drawStrip(ctx, (t, o, z) => at(t, 1, o, hd(t) + z + 0.2), 1, gauge, texS, dotK, true);
  } else if (type === 1) for (let t = 0.1; t < 1; t += 0.2) line(at(t, -1, 0.3, hd(t)), at(t, 1, 0.3, hd(t)), 'rgba(80,55,30,.55)', 0.8);   // prkna
  else { ctx.setLineDash([3, 3]); path(0, 0, 0, '#e6dfae', 0.9); ctx.setLineDash([]); }
  return r;
}

// ---------- budovy ----------
const built = (code, x, y, part) => !!view3d.building && view3d.building(ctx, code, x, y, part, now);   // Test 3D (lab/): depo, zastávku, nádraží nebo rozvodnu nakreslí 3D model; jinak vždy false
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
    drawStrip(ctx, (t, o, z) => { const p = q(t * 0.5, o); return [p[0], p[1] - z]; }, 0.5, gauge, texS, dotK, true);
  } else {
    poly([q(0, 0.3), q(0.5, 0.3), q(0.5, -0.3), q(0, -0.3)], roadTex('road', texS));
    ctx.setLineDash([3, 3]); line(q(0, 0), q(0.5, 0), '#e6dfae', 0.9); ctx.setLineDash([]);
  }
}
// Železniční depo: cihlová hala s obloukovým vjezdem a komínem; vjezd (koleje) míří ke vratům.
function drawRailDepot(ox, oy) {
  const f = depotFace(ox, oy); depotStub(ox, oy, f, true); if (built(B.RDEPOT, ox, oy, f)) return;
  box(ox + 0.075, oy + 0.125, 0.85, 0.75, 0, 10, '#9a4b36');
  box(ox + 0.025, oy + 0.075, 0.95, 0.85, 10, 2.5, '#4a3b36', '#6a554e');
  for (let i = 0; i < 2; i++) { doorWall(f, ox + 0.075, oy + 0.125, 0.85, 0.75, 0.1 + i * 0.45, 0.4 + i * 0.45, 0, 8, '#2a2220'); doorWall(f, ox + 0.075, oy + 0.125, 0.85, 0.75, 0.15 + i * 0.45, 0.35 + i * 0.45, 7.2, 8.8, '#2a2220'); }
  wallL(ox + 0.075, oy + 0.125, 0.85, 0.75, 0.0, 1.0, 8.6, 9.8, '#c9b9a0');
  box(ox + 0.75, oy + 0.2, 0.125, 0.125, 12.5, 6, '#7d7266'); box(ox + 0.735, oy + 0.185, 0.155, 0.155, 18.5, 1.5, '#4a4540');
}
// Vagón nebo lokomotiva (it = { seg, k, i, x, y, face }); i = 0 lokomotiva, jinak číslo vagónu. Vzhled viz trainart.js (skutečné poměry).
const ART = { get ctx() { return ctx; }, P, box, wallL, wallR, shade, HW, HH };
function trainCar(it) {
  const k = it.k, loco = it.i === 0, cx = it.x + 0.5, cy = it.y + 0.5, gz = it.lv != null ? it.lv * HSTEP : GV(cx, cy) + truckLift(cx, cy), sp = P(cx, cy);   // gz včetně výšky mostovky (vlak na mostě jede po ní)
  if (it.v3 && view3d.car && view3d.car(ctx, it, sp[0], sp[1] - gz, cam.z * dpr, railPitch(it), now)) {   // grafická laboratoř (lab/): vozidlo nakreslí 3D model, zbytek mapy zůstává
    if (loco) trainMarks(k, sp, gz);
    return;
  }
  if (it.i < 0) return;   // samostatný tendr umí nakreslit jen 3D model
  ellipse(sp[0], sp[1] + 1 - gz, 12, 4.5, 'rgba(0,0,0,.25)');
  ctx.save(); ctx.translate(0, -gz);
  let spec;
  if (loco) { const l = locoOf(k); spec = { kind: l.kind === 'maglev' ? 'electric' : l.kind, id: l.id, lenM: LOCO_M[l.kind] || LOCO_M.steam, running: k.v > 0 || k.broken > 0, now }; }
  else {
    const wg = (k.wagons || [])[it.i - 1] || { cargo: 'wood', load: 0 }, cap = (WAGONS.find(w => w.cargo === wg.cargo) || WAGONS[0]).cap;
    const look = wg.cargo === 'wood' ? Object.assign({ log: 1 }, cargoLook(wg)) : cargoLook(wg);
    spec = { kind: wg.cargo === 'pax' ? 'coach' : wg.cargo === 'mail' ? 'mail' : wg.cargo === 'fuel' ? 'cask' : 'freight', lenM: WAGON_M, look, full: cap ? Math.min(1, (wg.load || 0) / cap) : 0 };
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
  if (it.rise != null) return { heading: headOf(it), rise: it.rise }; const h = headOf(it), dx = Math.cos(h) * 0.35, dy = Math.sin(h) * 0.35, z = s => { const x = it.x + 0.5 + dx * s, y = it.y + 0.5 + dy * s; return GV(x, y) + truckLift(x, y); };
  return { heading: h, rise: (z(1) - z(-1)) / 0.7 };
}
export const view3d = { train: null, car: null, road: null, heading: null, house: null, plant: null, building: null, forest: null, portal: null, gauge: v => { if (v === gauge) return; gauge = v; clearPortals(); chunks.forEach(c => { let rail = false; rectTiles(c.ix, c.iy, 2, (x, y) => { if (state.rail[y][x] || state.bridge[y][x] || state.tunnel[y][x]) rail = true; }); if (rail) c.sig = null; }); } };   // gauge: jiný rozchod, znovu jen kusy mapy s kolejemi; háček pro grafickou laboratoř: (ctx, vůz, x, y, měřítko, sklon, čas) → true = nakresleno
// Šikmý pohyb (45°): vrací -45 / 45 (jinak 0) – vozidlo se pak kreslí otočené, viz ROT
const rotOf = (dx, dy, def) => { const a = Math.abs(dx), b = Math.abs(dy); return a < 1e-6 && b < 1e-6 ? def : Math.min(a, b) > 0.5 * Math.max(a, b) ? (dx * dy > 0 ? 45 : -45) : 0; };
const faceOf = (dx, dy, def) => Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6 ? def : Math.abs(dx) >= Math.abs(dy) - 1e-3 ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
// Polohy lokomotivy a vagónů: střed vagónu je za středem lokomotivy o polovinu délek sousedních vozidel a mezeru, po stopě lokomotivy (k.hist).
// Přesné umístění vozů pro 3D modely: na koleji leží přední i zadní podvozek (každý se posune na oblouk zvlášť), vůz je jejich spojnice.
// Dráha = kousek cesty před lokomotivou + stopa za ní; vzdálenosti se měří po ní.
function onBogies(k, segs, trail, { len: ll, parts }) {
  const line = [{ x: k.x, y: k.y }], ahead = []; let a = line[0], left = 1.2;
  for (const p of k.path || []) { const d = Math.hypot(p.x - a.x, p.y - a.y); if (d > 1.6 || left <= 0) break; if (d > 1e-6) { ahead.push({ x: p.x, y: p.y }); left -= d; a = p; } }
  if (!ahead.length) { const h = headOf(segs[0]); ahead.push({ x: k.x + Math.cos(h) * 1.2, y: k.y + Math.sin(h) * 1.2 }); }
  const walk = (pts, dist) => { let c = line[0], n = dist; for (const p of pts) { const d = Math.hypot(p.x - c.x, p.y - c.y); if (d >= n) { const t = d ? n / d : 0; return { x: c.x + (p.x - c.x) * t, y: c.y + (p.y - c.y) * t, fx: p.x - c.x, fy: p.y - c.y }; } n -= d; c = p; } return { x: c.x, y: c.y, fx: 0, fy: 0 }; };
  const at = (s, h0) => { const q = s >= 0 ? walk(ahead, s) : walk(trail, -s), sg = s >= 0 ? 1 : -1, h = q.fx || q.fy ? Math.atan2(q.fy * sg, q.fx * sg) : h0, d = Math.round(h * 4 / Math.PI) * 45, p = { x: q.x, y: q.y, face: 0, rot: d, z: GV(q.x + 0.5, q.y + 0.5) + truckLift(q.x + 0.5, q.y + 0.5), on: rampLevel(q.x + 0.5, q.y + 0.5) !== null }; warpOnCurve(p); warpOnBend(p); return p; };
  const lift = (g, a, b, t) => { if (!a.on && !b.on) return; g.lv = (b.z + (a.z - b.z) * t) / HSTEP; g.rise = (a.z - b.z) / (Math.hypot(a.x - b.x, a.y - b.y) || 1); };   // vůz na náspu: výška a sklon podle obou podvozků
  // Lokomotiva s tendrem (parts): stroj i tendr sedí na koleji zvlášť. c = střed části, f a r = její přední a zadní opěrný bod, vše v polích od středu celé lokomotivy.
  const seat = (g, { c, f, r }) => { const h0 = headOf(g), a = at(f, h0), b = at(r, h0), t = (c - r) / (f - r), dx = a.x - b.x, dy = a.y - b.y; g.x = b.x + dx * t; g.y = b.y + dy * t; lift(g, a, b, t); if (Math.hypot(dx, dy) > (f - r) / 2) g.ang = Math.atan2(dy, dx); };
  let s = 0;
  segs.forEach((g, i) => {
    if (!i && parts) { seat(g, parts[0]); return; }
    if (i) s -= (i === 1 ? ll : wagonLen) / 2 + wagonLen / 2 + vehGap;
    const b = (i ? wagonLen : ll) * (i ? 0.32 : 0.2), h0 = headOf(g), f = at(s + b, h0), r = at(s - b, h0), dx = f.x - r.x, dy = f.y - r.y;
    if (Math.hypot(dx, dy) < b) { warpOnCurve(g); warpOnBend(g); return; }   // stopa je krátká (vlak právě vyjel z depa)
    g.x = (f.x + r.x) / 2; g.y = (f.y + r.y) / 2; g.ang = Math.atan2(dy, dx); lift(g, f, r, 0.5);
  });
  if (parts && parts[1]) { const g = Object.assign({}, segs[0], { i: -1 }); seat(g, parts[1]); segs.splice(1, 0, g); }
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
  const v3 = view3d.car && view3d.train && view3d.train(k);   // 3D model lokomotivy: { len, parts } v polích; null = celý vlak zůstává ve 2D (poloha i kresba)
  if (v3) { segs.forEach(g => { g.v3 = true; }); onBogies(k, segs, h, v3); return segs; }   // oba podvozky na koleji
  segs.forEach(warpOnCurve); segs.forEach(warpOnBend);
  return segs;
}
// Vjezd tunelu: násep, zeď a otvor (portalart.js), v laboratoři 3D model. Kreslí se u prvního pole pod kopcem: vjezd k divákovi před vozidly, odvrácený až po nich.
function drawPortals(x, y, S, lod) {
  const dx = state.tunnel[y][x] % 2, dy = 1 - dx, l = [mouthAt(x - dx, y - dy), mouthAt(x + dx, y + dy)].filter(m => m && m.ix === x && m.iy === y);   // nejdřív odvrácený (zadní) portál
  l.forEach(m => drawMouth(ctx, m, S, lod, gauge, view3d.portal && ((c, q) => view3d.portal(c, q, now))));
}
// Je odvrácený portál schovaný za stromy nebo stavbou před ním?
const covered = m => [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [2, 2]].some(([a, b]) => { const x = m.ix + a, y = m.iy + b; return inM(x, y) && ((!seeOf('trees') && hasTrees(x, y)) || (state.bld[y][x] && !isRoadBld(state.bld[y][x]) && state.bld[y][x] !== B.RSTOP)); });
// Semafor: pro každý směr, pro který platí, jeden sloupek vedle koleje – stojí na tom konci pole, odkud vlak přijíždí, a svítí jemu (vzhled typů viz signalPost v icons.js).
// Cedulka se šipkou na sloupku ukazuje směr: žlutá = jednosměrný, modrá = jednosměrný cestový, malá šedá = z druhé strany se smí taky.
function drawSignal(s) {
  const one = !!s.dir && s.type !== 'path';
  onGround(s.x, s.y, () => signalLights(s).forEach(({ mv, green }) => {
    const q = signalPose(s, mv); if (q.lv !== null) { ctx.save(); ctx.translate(0, (tileBase(s.x, s.y) - q.lv) * HSTEP); }   // na náspu ve výšce koleje
    const back = q.tx > q.ty || (q.tx === q.ty && q.tx > 0) ? 0.42 : -0.42, cx = q.x + q.ty * back, cy = q.y - q.tx * back, at = (a, z) => { const p = P(cx + a * q.tx, cy + a * q.ty); return [p[0], p[1] - z]; };   // na mapě vždy na odvrácené straně koleje, aby ho vlak nezakryl
    box(cx - 0.065, cy - 0.065, 0.13, 0.13, 0, 1.6, '#9a9a94', '#b4b4ae');   // betonový základ
    const [x, y] = at(0, 0); ctx.save(); ctx.translate(x, y); signalPost(ctx, s.type, green); ctx.restore();
    const w = one ? 0.2 : 0.13, h = one ? 5.4 : 3.6, z = 4.2, m = z + h / 2, plate = !one ? '#4a5058' : isPathSignal(s) ? '#2f6fd0' : '#f2c824';
    poly([at(-w, z), at(w, z), at(w, z + h), at(-w, z + h)], plate);
    poly([[-0.65, -0.1], [0.15, -0.1], [0.15, -0.34], [0.75, 0], [0.15, 0.34], [0.15, 0.1], [-0.65, 0.1]].map(([a, v]) => at(a * w, m + v * h)), one && !isPathSignal(s) ? '#2a2410' : '#ffffff'); if (q.lv !== null) ctx.restore();
  }));
}
// Trolej nad polem (x, y). front = false: stožáry (za vlakem), true: dráty a konzoly (nad vlakem). Stožár stojí na odvrácené straně koleje na každém třetím poli.
const WIRE_Z = 10.6, CATEN_Z = 13.2, MAST_Z = 15;
const wireOver = (fx, fy, z, h) => { const p = P(fx, fy); p[1] -= h ?? GZ(fx, fy); return [p[0], p[1] - truckLift(fx, fy) - z]; };
function wireArms(x, y) {   // spoje do sousedních polí s trolejí: [dx, dy], i šikmé
  return [...railArmsAt(x, y).filter(([dx, dy]) => isWired(x + dx, y + dy)), ...dgLinks(x, y).filter(([dx, dy]) => isWired(x + dx, y + dy))];
}
const mastU = (x, y) => state.bld[y][x] === B.RSTOP && !wideAt(x, y) ? 0.95 : 0.5;   // v jednoduchém nádraží stojí stožár na kraji pole, aby nestál v domku
const mastAt = (x, y, arms) => {   // osa trati v poli se stožárem, jinak null
  if (state.road[y][x] || state.tunnel[y][x] || !arms.length || arms.length > 2 || arms.some(a => a[0] && a[1])) return null;
  const ax = arms[0][0] ? 'x' : 'y'; if (arms.some(a => (a[0] ? 'x' : 'y') !== ax)) return null;
  return (ax === 'x' ? x : y) % 3 === 0 || arms.length === 1 ? ax : null;
};
function drawWire(x, y, front, lod) {
  if (state.tunnel[y][x] && inTunnel(x, y)) return;
  const big = curveTile(x, y), arms = wireArms(x, y), ax = lod || (big && Math.hypot(...big.at(big.len / 2).slice(0, 2)) > 0.06) ? null : mastAt(x, y, arms), mu = mastU(x, y), at = (u, v, z) => ax === 'x' ? wireOver(x + u, y + v, z) : wireOver(x + v, y + u, z);
  const back = ax && inM(ax === 'x' ? x : x - 1, ax === 'x' ? y - 1 : y) && isWired(ax === 'x' ? x : x - 1, ax === 'x' ? y - 1 : y) && state.bld[ax === 'x' ? y - 1 : y][ax === 'x' ? x : x - 1] !== B.RDEPOT;   // za kolejí vede další kolej s trolejí: společná brána místo stožáru
  if (!front) {
    if (ax && !back) { const f = at(mu, 0.07, 0), t = at(mu, 0.07, MAST_Z); line([f[0], f[1] + 0.4], [f[0], f[1] - 1.6], '#b4b4ae', 3); line(f, t, '#6f767e', 1.5); line([f[0] - 0.5, f[1]], [t[0] - 0.5, t[1]], '#a4abb3', 0.5); }
    return;
  }
  const cv = curveOf(x, y), seg = (a, b, w) => { line(wireOver(a[0], a[1], WIRE_Z, a[2]), wireOver(b[0], b[1], WIRE_Z, b[2]), '#23262b', w); if (!lod) line(wireOver(a[0], a[1], CATEN_Z, a[2]), wireOver(b[0], b[1], CATEN_Z, b[2]), 'rgba(50,54,60,.7)', 0.4); };
  if (cv && arms.length === 2) { let p = null; for (let i = 0; i <= 5; i++) { const q = arcPoint(x, y, cv[0], cv[1], Math.PI / 2 * i / 5, 1); if (p) seg(p, q, 0.7); p = q; } }
  else if (big && arms.length === 2) { let p = null; for (let i = 0; i <= 6; i++) { const [a, b] = big.at(big.len * i / 6), m = isRamp(x, y) && big.mid(big.len * i / 6), q = [x + 0.5 + a, y + 0.5 + b, m ? onRamp(tileCorners(x, y), 0.5 + m[0], 0.5 + m[1]) * HSTEP : undefined]; if (p) seg(p, q, 0.7); p = q; } }   // velký oblouk
  else arms.forEach(([dx, dy]) => seg([x + 0.5, y + 0.5], [x + 0.5 + dx / 2, y + 0.5 + dy / 2], 0.7));
  if (ax) {
    line(at(mu, back ? -0.5 : 0.07, MAST_Z - 1), at(mu, 0.56, MAST_Z - 1), '#7d848c', 1); line(at(mu, 0.5, MAST_Z - 1), at(mu, 0.5, WIRE_Z), '#8a4a2a', 0.7);
    if (!back) line(at(mu, 0.07, WIRE_Z), at(mu, 0.5, MAST_Z - 1), '#8d949c', 0.6);
  }
}
// Pomůcky pro kreslení vedení a měníren (powerart.js).
const PW = { get ctx() { return ctx; }, P, PZ, box, wallL, wallR, poly, line, ellipse, circle }, POWER_TOOLS = { wire: 1, subst: 1, pline: 1, exportSub: 1, wind: 1, solar: 1, store: 1 };
// Závory přejezdu: na každé straně kolejí sloupek s výstražným křížem a červenobílé břevno přes celou silnici. front = false: zadní závora (za auty a vlakem), true: přední.
// U přejezdu přes víc kolejí vedle sebe stojí závory jen na krajích.
function drawGates(x, y, front) {
  const ax = crossingRailAxis(x, y), k = front ? 1 : -1, [rx, ry] = ax === 'x' ? [0, 1] : [1, 0], g = gateSide(x, y), [tx, ty] = ax === 'x' ? [g, 0] : [0, g];   // r = po silnici, t = podél koleje
  if (isCrossing(x + rx * k, y + ry * k) && crossingRailAxis(x + rx * k, y + ry * k) === ax) return;
  onGround(x, y, () => {
    const cx = x + 0.5 + rx * 0.36 * k - tx * 0.4, cy = y + 0.5 + ry * 0.36 * k - ty * 0.4, bad = gateBroken(x, y), p = bad ? 0 : gateDown(x, y), a = (1 - p) * 1.4, L = 0.8, H = 17;   // a = úhel břevna (0 = vodorovně), H = výška 1 pole v pixelech
    const at = s => { const q = P(cx + tx * s * Math.cos(a), cy + ty * s * Math.cos(a)); return [q[0], q[1] - 4.2 - s * Math.sin(a) * H]; };
    const s0 = P(cx, cy);
    if (p > 0.5) { ctx.globalAlpha *= 0.25; line(P(cx, cy), P(cx + tx * L, cy + ty * L), '#000', 1.6); ctx.globalAlpha /= 0.25; }   // stín spuštěného břevna
    const n = 6; for (let i = 0; i < (bad ? 2 : n); i++) line(at(L * i / n), at(L * (i + 1) / n), i % 2 ? '#f4f2ea' : '#d3302a', 1.7);
    if (bad) {   // zlomené břevno leží na zemi, nad přejezdem svítí výstraha
      const lay = s => P(cx + tx * (0.2 + s * 0.45) + rx * k * (0.05 + s * 0.3), cy + ty * (0.2 + s * 0.45) + ry * k * (0.05 + s * 0.3)); for (let i = 0; i < 4; i++) line(lay(i / 4), lay((i + 1) / 4), i % 2 ? '#d3302a' : '#f4f2ea', 1.7);
      if (front) { const q = P(x + 0.5, y + 0.5), t = q[1] - 24; poly([[q[0], t - 8], [q[0] + 8, t + 6], [q[0] - 8, t + 6]], '#e23b2e'); poly([[q[0], t - 5], [q[0] + 5.4, t + 4.4], [q[0] - 5.4, t + 4.4]], '#fff6d8'); line([q[0], t - 2], [q[0], t + 1.4], '#222', 1.5); circle(q[0], t + 3.2, 0.8, '#222'); }
    }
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
  const f = depotFace(ox, oy); depotStub(ox, oy, f, false); if (built(B.DEPOT, ox, oy, f)) return;
  box(ox + 0.1, oy + 0.15, 0.8, 0.7, 0, 11, '#8f949b');
  box(ox + 0.05, oy + 0.1, 0.9, 0.8, 11, 2, '#3d424a', '#565c66');
  doorWall(f, ox + 0.1, oy + 0.15, 0.8, 0.7, 0.08, 0.46, 0, 8, '#4a5058'); doorWall(f, ox + 0.1, oy + 0.15, 0.8, 0.7, 0.54, 0.92, 0, 8, '#4a5058');
  for (let i = 1; i < 4; i++) { doorWall(f, ox + 0.1, oy + 0.15, 0.8, 0.7, 0.08, 0.46, i * 2, i * 2 + 0.5, '#5c636b'); doorWall(f, ox + 0.1, oy + 0.15, 0.8, 0.7, 0.54, 0.92, i * 2, i * 2 + 0.5, '#5c636b'); }
  wallL(ox + 0.1, oy + 0.15, 0.8, 0.7, 0.0, 1.0, 9, 10.2, '#e0b030');          // žlutý pruh
  if (state.pline[oy][ox]) drawCharger(PW, ox, oy);   // depo připojené k elektřině má nabíjecí sloupek (powerart.js)
}
// Zastávky: barva střechy podle druhu (nakládka modrá, vykládka oranžová, osobní zelená).
const ROOF = { load: '#3b6fb5', unload: '#d98a2b', pax: '#3f9a52', rail: '#7a5a9a' }, LABEL = { load: '#a8d4ff', unload: '#ffd9a0', pax: '#b6f0b0', rail: '#e0c8ff' };
const stationOf = (ox, oy) => stationAtTile(ox, oy) || { kind: 'load', axis: 'x' };
// Zastávka u cesty (1×1): uvnitř je silnice (kreslí se v podkladu). Na zadních okrajích, kudy do ní nevede silnice,
// stojí nástupiště s průhlednou střechou; vjezdy zůstanou volné.
function drawStation(ox, oy) {
  const st = stationOf(ox, oy), roof = ROOF[st.kind] || ROOF.load;
  const open = (x, y) => roadJoined(ox, oy, x - ox, y - oy);
  const segs = [];   // úseky nástupiště: [x, y, w, d]
  if (!open(ox, oy - 1)) segs.push([ox + 0.02, oy + 0.02, 0.96, 0.14]);   // vzadu vpravo
  if (!open(ox - 1, oy)) segs.push([ox + 0.02, oy + 0.02, 0.14, 0.96]);   // vzadu vlevo
  if (built(B.PAX, ox, oy, segs.map(q => q[2] > q[3] ? 'N' : 'W'))) return;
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
  if (built(B.STOP, ox, oy, front)) return;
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
// Letiště (kresba v airart.js): plochy jsou součást podkladu, budovy a letadla na zemi se kreslí každý snímek.
function airportFloor(ox, oy, lod) { onGround(ox, oy, () => state.bld[oy][ox] === B.HELIPORT ? heliportGround(PW, ox, oy, lod) : airportGround(PW, ox, oy, state.bld[oy][ox] === B.AIRPORT_L, lod)); }
// Letadlo: k.g = hladina, od které se měří výška letu (nad kopci se mění plynule, viz airtraffic.js).
function drawPlane(k) {
  if (k.heli) return drawHeli(k);
  const cx = k.x + 0.5, cy = k.y + 0.5, g = (k.g ?? groundAt(cx, cy)) * HSTEP, z = k.z || 0, p0 = P(cx, cy); if (outside(p0[0] - 90, p0[1] - g - z * 14 - 90, p0[0] + 90 + z * 5, p0[1] + 90 + z * 5)) return;
  const run = (k.v || 0) > 0.001 || ['out', 'short', 'take'].includes(k.ph);
  planeArt(PW, k.model, { x: cx, y: cy, gz: g, z, hd: k.hd || 0, bk: k.bk || 0, pt: Math.max(-0.12, Math.min(0.2, z > 0.05 ? (k.pt || 0) : 0)), run, t: now, shadow: GZ(cx, cy) });
  if (state.truckSel === k) { const sp = P(cx, cy); ctx.beginPath(); ctx.ellipse(sp[0], sp[1] - 3 - g - z * 14, 17, 8.5, 0, 0, 6.2832); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1.5; ctx.stroke(); }
}
// Vrtulník: úhel rotoru si pamatuje jen kresba (rotors), simulace zná jen otáčky k.rpm. U vrat hangáru se vynořuje ze tmy (a = průhlednost).
const rotors = new WeakMap();
function drawHeli(k) {
  const cx = k.x + 0.5, cy = k.y + 0.5, g = (k.g ?? groundAt(cx, cy)) * HSTEP, z = k.z || 0, o = rotors.get(k) || { a: 0.5, t: now }; o.a += Math.min(0.1, Math.max(0, now - o.t)) * (k.rpm || 0) * 26; o.t = now; rotors.set(k, o);
  const in0 = k.ph === 'roll' || k.ph === 'back' ? (k.y + 0.5 - k.home.y - 0.9) / 0.25 : 1; ctx.save(); ctx.globalAlpha = Math.max(0.05, Math.min(1, in0));
  heliArt(PW, k.model, { x: cx, y: cy, gz: g, z, hd: k.hd || 0, bk: k.bk || 0, pt: k.pt || 0, rpm: k.rpm || 0, rot: o.a, shadow: z > 0.05 ? GZ(cx, cy) : g }); ctx.restore();
  if (state.truckSel === k) { const sp = P(cx, cy); ctx.beginPath(); ctx.ellipse(sp[0], sp[1] - 3 - g - z * 14, 15, 7.5, 0, 0, 6.2832); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1.5; ctx.stroke(); }
}
// Loď (kresba v shipart.js): k.ox, k.oy = odchylka od středu pole (drží se vpravo, u mola u břehu).
let shipLod = false;
function drawShip(k) {
  const x = k.x + 0.5 + (k.ox || 0), y = k.y + 0.5 + (k.oy || 0), m = modelOf(k);
  if (state.truckSel === k) { const p = P(x, y); ctx.beginPath(); ctx.ellipse(p[0], p[1], 25, 12.5, 0, 0, 6.2832); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1.5; ctx.stroke(); }
  shipArt(PW, m.look, { x, y, hd: k.hd || 0, load: Math.min(1, (k.load || 0) / (capOf(k) || 1)), v: Math.min(1, (k.v || 0) / m.speed), t: now, smoke: m.steam, cargo: k.type === 'bus' ? null : k.cargo === 'wood' ? { log: 1 } : cargoLook(k), lod: shipLod }, k);
}
const underBridge = k => { for (let y = Math.round(k.y) - 1; y <= Math.round(k.y) + 1; y++) for (let x = Math.round(k.x) - 1; x <= Math.round(k.x) + 1; x++) if (inM(x, y) && state.bridge[y][x]) return true; return false; };
// Přístav: strana k vodě ze zastávky, u náhledu stavby z místa, kam by se postavil.
function drawPort(ox, oy) {
  const st = stationAtTile(ox, oy), face = st ? st.face : (portSpot(ox, oy, state.ghost && state.ghost.side).dock || { face: 1 }).face;
  const cs = st ? [st, ...portLinks(st)].flatMap(s => Object.entries(s.cs || {}).filter(([, l]) => l.length).map(([c]) => CARGO[c])).filter(Boolean) : [];
  portArt(PW, ox, oy, face, { goods: cs, busy: st && state.trucks.some(k => k.ship && k.out && k.moor === st.id) }, now);
}
const airGround = k => k.apt != null && (k.z || 0) < 0.13 && k.ph !== 'cruise';   // letadlo na zemi se kreslí spolu se svým letištěm (domy a stromy před ním ho pak zakryjí)
function drawBuilding(code, ox, oy) { onGround(ox, oy, () => drawBuilding0(code, ox, oy)); }
// Podniky kreslí factoryart.js (hotové obrázky + kouř a točící se části); tady se jen najdou jejich údaje.
function plant(code, ox, oy) {
  const o = code === B.HQ ? [state.firm.hq, ...rivalHqs()].find(q => q && q.x === ox && q.y === oy) : (state.inds[industryOfCode(code)] || []).find(m => m.x === ox && m.y === oy);
  const m = code === B.LUMBER ? { lv: o && o.lv, wood: o && state.bw[oy][ox] } : o;
  if (view3d.plant && view3d.plant(ctx, code, ox, oy, m || {}, now)) return;   // Test 3D (lab/): podnik nakreslí 3D model
  drawPlant(ctx, code, ox, oy, m, now, cam.z * dpr);
}
// Náměstí a památky mají na záložní 2D mapě jen jednoduchou náhradu: dlažbu a kamenný kvádr se střechou. Skutečné modely jsou ve 3D světě.
function plainSight(code, ox, oy) {
  if (code === B.PLAZA) { box(ox, oy, 1, 1, 0, 0.5, '#8f8778', '#a79f8e'); return; }
  const s = state.sights.find(q => q.x === ox && q.y === oy && !(sightDef(q) || {}).bridge); if (!s) return; const h = s.w * s.h > 1 ? 16 : 12;
  box(ox + 0.12, oy + 0.12, s.w - 0.24, s.h - 0.24, 0, h, '#c9b994', '#a84f35'); box(ox + s.w / 2 - 0.18, oy + s.h / 2 - 0.18, 0.36, 0.36, h, 14, '#d9c9a3', '#5b5e62');
}
function drawBuilding0(code, ox, oy) {
  if (code === B.PLAZA || code === B.SIGHT) { plainSight(code, ox, oy); return; }
  if (hasPlantArt(code)) plant(code, ox, oy);
  else if (code === B.BORDER) drawBorder(PW, ox, oy, state.inds.border.find(q => q.x === ox && q.y === oy));
  else if (code === B.DEPOT) drawDepot(ox, oy);
  else if (code === B.RDEPOT) drawRailDepot(ox, oy);
  else if (code === B.SHED) box(ox + 0.1, oy + 0.1, 0.8, 0.8, 0, 12, '#9a4b36', '#4a3b36');
  else if (code === B.HELIPORT) heliportBuildings(PW, ox, oy, now);
  else if (isAirport(code)) { if (!built(code, ox, oy)) airportBuildings(PW, ox, oy, code === B.AIRPORT_L, now); }
  else if (code === B.PORT || code === B.YARD) drawPort(ox, oy);
  else if (code === B.SUBST) { if (!built(code, ox, oy)) drawSubst(PW, ox, oy); }
  else if (code === B.EXPORT) { if (!built(code, ox, oy)) drawExport(PW, ox, oy); }
  else if (code === B.WIND) drawWind(PW, ox, oy, now);
  else if (code === B.SOLAR) drawSolar(PW, ox, oy);
  else if (code === B.STORE) drawStore(PW, ox, oy);
  else if (code === B.STOP || code === B.RSTOP) { if (!wideAt(ox, oy)) drawStop0(ox, oy, true); }
  else drawStation(ox, oy);
}

// Dosah osobní zastávky (domy do NEAR polí): modrá plocha a obrys.
function reach(x, y, s, h = s, R = NEAR, col = '90,170,255') {
  for (let b = y - R; b < y + h + R; b++) for (let a = x - R; a < x + s + R; a++) if (inM(a, b)) poly(tileQuad(a, b), 'rgba(' + col + ',.16)');
  footprint(x - R, y - R, s + 2 * R, 'rgba(' + col + ',.9)', 1.2, h + 2 * R);
}
// Dosah zastávky (cestující: domy do NEAR polí, zboží: podniky do jejich dosahu): plocha a zvýrazněné podniky, které zastávka obslouží.
function stationReach(x, y, w, h, pax, R = NEAR) {
  reach(x, y, w, h, pax ? R : 3, pax ? '90,170,255' : '255,170,60');
  if (pax) return;
  [[state.inds.lumber, B.LUMBER], [state.inds.sawmill, B.SAWMILL], [state.inds.coal, B.COAL], [state.inds.power, B.POWER], [state.inds.quarry, B.QUARRY], [state.inds.brick, B.BRICK], [state.inds.farm, B.FARM], [state.inds.mill, B.MILL], [state.inds.well, B.WELL], [state.inds.tower, B.TOWER], [state.inds.iron, B.IRON], [state.inds.smelter, B.SMELTER], [state.inds.factory, B.FACTORY], [state.inds.hopyard, B.HOPYARD], [state.inds.brewery, B.BREWERY], [state.inds.vineyard, B.VINEYARD], [state.inds.sandpit, B.SANDPIT], [state.inds.border, B.BORDER], [state.inds.nuclear, B.NUCLEAR]].forEach(([list, code]) => list.forEach(m => { if (rectDist(x, y, w, m.x, m.y, SIZE[code], h) <= nearOf(m)) footprint(m.x, m.y, SIZE[code], '#ffe27a', 2); }));
}

// ---------- domy měst ----------
const patch = (x0, y0, w, d, col, z = 0) => poly([P(x0, y0), P(x0 + w, y0), P(x0 + w, y0 + d), P(x0, y0 + d)].map(p => [p[0], p[1] - z]), col);   // ploška na zemi (dlažba, zahrádka)
// Půlkruhový oblouk nad oknem nebo dveřmi na levé (L) / pravé stěně: u0..u1 = šířka, z = výška patky oblouku.
function arch(L, x0, y0, w, d, u0, u1, z, col) {
  const uc = (u0 + u1) / 2, r = (u1 - u0) / 2, rz = r * (L ? w : d) * 17, pts = [];
  for (let i = 0; i <= 8; i++) { const t = Math.PI * i / 8, u = uc + r * Math.cos(t), p = L ? P(x0 + w * u, y0 + d) : P(x0 + w, y0 + d * u); pts.push([p[0], p[1] - z - rz * Math.sin(t)]); }
  poly(pts, col);
}
// Podoba domu na poli: { st styl podle doby stavby (houseart.js), v barva 0–2, flip průčelí vpravo, year rok stavby }. Dům se otočí průčelím k ulici, když je vidět (vpředu); jinak podle polohy.
function houseLook(x, y) {
  const type = state.house[y][x] % 8, year = houseYear(x, y), rd = (a, b) => inM(a, b) && state.road[b][a] ? 1 : 0, l = rd(x, y + 1), r = rd(x + 1, y);
  return { type, year, st: styleAt(type, year, x, y), v: Math.floor(hash(x * 5 + 3, y * 11 + 7) * 3), flip: l !== r ? !!r : hash(x * 13 + 5, y * 17 + 1) > 0.5 };
}
const SEE = 0.28;   // síla průhlednosti (panel Průhlednost, seethrough.js)
// Nakreslí věc daného druhu normálně, průhledně, nebo vůbec.
function veil(kind, fn) { const m = seeOf(kind); if (!m) { fn(); return; } if (m === 2) return; const a = ctx.globalAlpha; ctx.globalAlpha = a * SEE; fn(); ctx.globalAlpha = a; }
const kindOf = code => code === B.HQ ? 'stations' : code === B.PLAZA || code === B.SIGHT ? 'houses' : hasPlantArt(code) || code === B.BORDER ? 'industry' : code === B.SUBST || code === B.EXPORT || code === B.WIND || code === B.SOLAR || code === B.STORE ? 'power' : 'stations';
const treesFull = (x, y) => !seeOf('trees') && hasTrees(x, y);
let houseS = 1, houseCut = false;   // měřítko hotových obrázků domů (nastavuje draw a renderChunk); houseCut = kreslí se rovnou na obrazovku, domy mimo ni se vynechají
// Nakreslí dům; stín je zvlášť (houseShadows). tr = posun a měřítko plátna, když se kreslí do mezipaměti (obrázek pak sedí přesně na body plátna).
function drawHouse(x, y, lod, tr) {
  const { type, year, st, v, flip } = houseLook(x, y), h = hash(x * 3 + 1, y * 7 + 2), h2 = hash(x * 5 + 3, y * 11 + 7), top = P(x, y);
  if (view3d.house) { const p = P(x + 0.5, y + 0.5); if (view3d.house(ctx, type, h, h2, p[0], p[1], { style: st.id, year, v, flip })) return; }   // poslední údaj: podoba a rok stavby pro budoucí 3D modely
  if (houseCut && !houseVisible(st, top[0] * cam.z + cam.x, (top[1] - Math.max(...tileCorners(x, y)) * HSTEP) * cam.z + cam.y, cam.z, vw, vh)) return;
  drawHouseArt(ctx, st, v, flip, top[0], top[1], houseS, tr);
  if (!lod) houseBushes(st, flip).forEach(([dx, dy, r]) => drawTree(ctx, bushFor(x + dx, y + dy, r), top[0] + dx, top[1] + dy));
}
// Stíny domů z daného seznamu polí se přidají do cesty p (vyplní se naráz se stíny stromů, aby se překryté neztmavovaly).
const houseShadows = (p, list) => list.forEach(([x, y]) => { const { st, flip } = houseLook(x, y), q = P(x, y); houseShadow(p, st, flip, q[0], q[1] - Math.min(...tileCorners(x, y)) * HSTEP); });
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
  poly([pt(x, y, T), pt(x + 1, y, T), pt(x + 1, y + 1, T), pt(x, y + 1, T)], snowOn('#b0a78f'));                    // štěrková plocha
  if (!lod && look.level < 2) { const r = (k) => hash(x * 7 + k, y * 5 + k * 3); for (let k = 0; k < 7; k++) { const p = P(x + 0.06 + 0.88 * r(k), y + 0.06 + 0.88 * r(k + 9)); ellipse(p[0], p[1] - T, 0.9, 0.45, k % 2 ? '#c4bba3' : '#948b77'); } }
  line(pt(x, y + 1, T), pt(x + 1, y + 1, T), '#d0c8b2', 1.1); line(pt(x + 1, y + 1, T), pt(x + 1, y, T), '#a89f8c', 1.1);   // koruna zdi
}
// Dům ve výšce terénu; na svahu stojí na kamenné podezdívce (jako v OpenTTD).
// clips = jen části uvnitř těchto obdélníků (dům před vozidlem, viz treesInFront), tr viz drawHouse
function houseOnGround(x, y, lod, clips, tr) {
  const c = tileCorners(x, y), lo = Math.min(...c), hi = Math.max(...c);
  ctx.save(); if (clips) { ctx.beginPath(); clips.forEach(q => ctx.rect(q[0], q[1], q[2] - q[0], q[3] - q[1])); ctx.clip(); }
  ctx.translate(0, -lo * HSTEP);
  if (hi > lo) { stonePlinth(x, y, c, lo, lod); ctx.translate(0, -(hi - lo) * HSTEP); }
  drawHouse(x, y, lod, tr && { a: tr.a, e: tr.e, f: tr.f - hi * HSTEP * tr.a }); ctx.restore();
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
const TRUCK_M = 7.2;
const FACE = [[1, 0], [0, 1], [-1, 0], [0, -1]];
// Kruhy na vodě a bubliny nad potápějícím se autem.
function sinkRings(x, y, n) {
  ctx.lineWidth = 0.9; for (let i = 0; i < 3; i++) { const t = (n / 26 + i / 3) % 1; ctx.strokeStyle = 'rgba(235,248,255,' + (0.7 * (1 - t)).toFixed(2) + ')'; ctx.beginPath(); ctx.ellipse(x, y, 6 + t * 20, 3 + t * 10, 0, 0, 6.2832); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { const t = (n / 15 + i * 0.37) % 1; circle(x - 7 + (i * 5) % 15, y - t * 5, 0.7 + t * 1.1, 'rgba(240,250,255,' + (0.8 * (1 - t)).toFixed(2) + ')'); }
}
// O kolik px výš je předek auta než zadek na délku jednoho pole (svah, nájezd mostu); fx, fy = směr jízdy.
const roadRise = (x, y, fx, fy) => { const z = s => GV(x + fx * s, y + fy * s) + truckLift(x + fx * s, y + fy * s); return (z(0.25) - z(-0.25)) * 2; };
function truck(k) {
  const bus = k.type === 'bus', f = k.face || 0;
  const off = offRoad(k), hd = off ? headingOf(k) : 0, sunk = k.sink ? k.sink.n / SINK_STEPS : 0;   // mimo trasu (drive.js) je poloha přesná a auto může být natočené jakkoli
  const v3 = view3d.road && view3d.heading ? view3d.heading(k) : null, dx = v3 === null ? FACE[f][0] : Math.cos(v3), dy = v3 === null ? FACE[f][1] : Math.sin(v3), fx = off ? 0 : dx, fy = off ? 0 : dy;   // 3D model zatáčí plynule (jen kresba)
  const cx = k.x + 0.5 - fy * laneOf(k), cy = k.y + 0.5 + fx * laneOf(k), gz = GV(cx, cy), sp = P(cx, cy), lift = truckLift(k.x + 0.5, k.y + 0.5) + gz;
  if (k.sink) sinkRings(sp[0], sp[1] - gz, k.sink.n);
  ctx.save(); if (sunk) { ctx.beginPath(); ctx.rect(sp[0] - 40, sp[1] - gz - 60, 80, 62); ctx.clip(); ctx.globalAlpha *= 1 - sunk * 0.4; }
  const hl = haul(k), cap = hl.cap || 20, v = v3 !== null && { id: modelOf(k).id, cargo: hl.cargo || 'wood', load: hl.load, cap, heading: v3, rise: k.sink ? 0 : roadRise(k.x + 0.5, k.y + 0.5, dx, dy) };
  const done3 = v && view3d.road(ctx, k, v, sp[0], sp[1] - lift + sunk * 10, cam.z * dpr, now); if (v && v.wait) pending = true;   // obrázek modelu se ještě připravuje: překreslit i při pauze
  if (!done3 && !k.sink) ellipse(sp[0], sp[1] + 1 - gz, bus ? 11 : 9, 3.5, 'rgba(0,0,0,.25)');
  ctx.translate(0, -lift + sunk * 19);   // na mostě jede auto po mostovce (i po rampě)
  if (!done3) {
    const look = hl.cargo === 'wood' ? Object.assign({ log: 1 }, cargoLook(hl)) : cargoLook(hl);
    if (off) { const a = hd - f * Math.PI / 2; if (Math.abs(Math.sin(a)) > 0.03) ROT = { cx, cy, c: Math.cos(a), s: Math.sin(a) }; }
    try { drawCar(ART, { x: cx - 0.5, y: cy - 0.5, face: f }, { kind: bus ? 'bus' : 'truck', lenM: bus ? lenOf(k) * 12 : TRUCK_M, widthM: 2.4, look, full: Math.min(1, hl.load / cap), cab: k.cargo === 'mail' ? '#d9ae30' : undefined, mail: false, ev: k.bat !== undefined, running: false, now }); } finally { ROT = null; }
  }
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
const GROUND_S = 4;              // měřítko samotné trávy při velkém přiblížení (kreslit ji každý snímek by bylo pomalé)
const MAX_PIXELS = 8e6;          // kolik bodů smí mezipaměť zabrat (asi 32 MB); nejdéle nepoužité obdélníky se zahodí
const REBUILD_MS = 8;            // kolik ms za snímek smí trvat překreslování obdélníků po změně přiblížení
const chunks = new Map();
let usedPixels = 0, frameNo = 0, vignette = null, pending = false;   // pending = některé obdélníky jsou ještě ze starého přiblížení

function clearCache() {
  chunks.forEach(c => { dropOld(c); if (c.cv) c.cv.width = 0; });
  chunks.clear(); clearPortals(); clearTrees(); clearHouses(); usedPixels = 0; vignette = null;
}
// Měřítko, ve kterém se kreslí do mezipaměti: zvětšení zaokrouhlené nahoru na stupně po √2 (0 = kreslit přímo).
function cacheScale(s) { return s > S_MAX ? 0 : Math.pow(2, Math.ceil(Math.log2(s) * 2 - 1e-9) / 2); }

// Projde pole, která mohou zasahovat do obdélníku (ix, iy), v pořadí zezadu dopředu. extra = kolik polí navíc kolem.
function rectTiles(ix, iy, extra, fn) {
  const rx = ix * RW, ry = iy * RH, pad = M + 40;   // 40 px: stromy, domy (věž kostela), čáry a stíny mostů přečnívají přes okraj pole
  const v0 = Math.floor((ry - pad - TH) / HH) - extra, v1 = Math.ceil((ry + RH + pad + maxLift) / HH) + extra;   // pole níž na mapě může kopec zvednout až sem
  const u0 = Math.floor((rx - pad) / HW) - 1 - extra, u1 = Math.ceil((rx + RW + pad) / HW) + 1 + extra;
  for (let v = Math.max(0, v0); v <= Math.min(N + NY - 2, v1); v++) for (let u = u0; u <= u1; u++) {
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
let crops = 0;   // otisk plodin v posledním obdélníku (podle měsíce); drží se zvlášť, aby se o změně měsíce obdélníky překreslily postupně, ne všechny naráz
function chunkSig(ix, iy) {
  let h = 0; crops = 0;
  rectTiles(ix, iy, 2, (x, y) => {
    const c = tileCorners(x, y);
    const v = state.map[y][x] + 1299709 * state.rail[y][x] + 15485863 * state.dg[y][x] + 3 * (state.road[y][x] + 2 * (state.bridge[y][x] + 4 * (state.bld[y][x] + 8 * Math.min(4, Math.ceil(state.stock[y][x] / 5))))) + 997 * state.hole[y][x] + 104729 * (state.house[y][x] % 8 + 8 * state.hyr[y][x])
      + 7919 * (c[0] + 9 * c[1] + 81 * c[2] + 729 * c[3]) + 15731 * doorSig(x, y) + 611953 * (plantedStage(x, y) + 1) + 52711 * state.tunnel[y][x] + 32452843 * curveSig(x, y) + 49979687 * state.cut[y][x] + (isRamp(x, y) ? 6700417 * state.fnd[y][x] : 0) + (ownLand(x, y) ? 27644437 + parseInt(firmColor().slice(1), 16) : 0);   // výšky rohů, vrata depa v okolí, vysázené stromky
    const f = fieldAt(x, y); if (f) crops = (Math.imul(crops, 31) + cropStage(f)) | 0;   // políčka kolem farem
    h = (Math.imul(h, 31) + v + 86028121 * f) | 0;
  });
  return h;
}
// only = jen podklad bez silnic, kolejí, stromů a domů (velké přiblížení: ty se pak kreslí každý snímek ostře).
function renderChunk(c, S, lod, q, only) {
  const W = Math.ceil((RW + 2 * M) * S), H = Math.ceil((RH + 2 * M) * S);
  if (!c.cv) { c.cv = document.createElement('canvas'); c.cv.width = 0; }
  usedPixels -= c.cv.width * c.cv.height; c.cv.width = W; c.cv.height = H; usedPixels += W * H;   // nastavení velikosti plátno i vymaže
  const g = c.cv.getContext('2d'), tr = { a: S, e: -(c.ix * RW - M) * S, f: -(c.iy * RH - M) * S }; g.setTransform(S, 0, 0, S, tr.e, tr.f);
  const main = ctx, k0 = dotK; ctx = g; texS = dotK = S;   // kreslicí funkce kreslí do ctx, proto ho na chvíli vyměníme
  c.waves = paintGround(g, S, { x: c.ix * RW, y: c.iy * RH, w: RW, h: RH }, fn => rectTiles(c.ix, c.iy, 0, fn), lod);
  rectTiles(c.ix, c.iy, 0, (x, y) => { if (hasRoadLayer(x, y)) roadLayer(x, y, true); });
  if (only) { railLayer(fn => rectTiles(c.ix, c.iy, 0, fn), lod, 'bed'); ctx = main; dotK = k0; c.S = S; c.lod = lod; return; }
  const ports = new Set(); rectTiles(c.ix, c.iy, 0, (x, y) => { if (hasFloor(state.bld[y][x])) ports.add(state.org[y][x]); }); [...new Map([...ports].map(o => [o.y * N + o.x, o])).values()].forEach(o => airportFloor(o.x, o.y, lod));   // plochy letišť
  rectTiles(c.ix, c.iy, 0, (x, y) => { if (hasRoadLayer(x, y)) roadLayer(x, y, false); });
  railLayer(fn => rectTiles(c.ix, c.iy, 0, fn), lod);   // koleje nad silnicemi (přejezd); silnice až nad celým terénem (mosty se kreslí každý snímek)
  // stromy, které do obdélníku opravdu zasahují (rectTiles bere i širší okolí kvůli budovám): nejdřív všechny stíny naráz, pak stromy
  const box = [c.ix * RW - M, c.iy * RH - M, (c.ix + 1) * RW + M, (c.iy + 1) * RH + M], trees = new Map();
  rectTiles(c.ix, c.iy, 0, (x, y) => { if (hasTrees(x, y) && treesNear(x, y, box)) trees.set(y * N + x, lod ? null : treesOf(x, y, q)); });
  const homes = []; if (!lod && !view3d.house) rectTiles(c.ix, c.iy, 0, (x, y) => { if (state.bld[y][x] === B.HOUSE) homes.push([x, y]); });
  if (!lod) treeShadows(seeOf('trees') ? new Map() : trees, seeOf('houses') ? [] : homes);
  houseS = S; houseCut = false; rectTiles(c.ix, c.iy, 0, (x, y) => {   // stromy a domy měst až nad celým podkladem (domy se nehýbou, proto jsou v mezipaměti)
    const k = y * N + x; if (trees.has(k)) veil('trees', () => forestTile(x, y, lod, trees.get(k), null, tr));
    else if (state.bld[y][x] === B.HOUSE) veil('houses', () => houseOnGround(x, y, lod, null, tr));
    else if (state.land && landSign(x, y)) { const p = fieldPoint(x, y, tileCorners(x, y), 0.5, 0.5); g.fillStyle = '#6f5438'; g.fillRect(p[0] - 0.5, p[1] - 6, 1, 6); g.fillStyle = firmColor(); g.fillRect(p[0] - 3.5, p[1] - 10, 7, 4.5); }   // koupený pozemek
    else herd(g, x, y, S, lod);   // dobytek na pastvinách
  });
  ctx = main; dotK = k0; c.S = S; c.lod = lod;
}
// Nakreslí podklad viditelné části mapy z mezipaměti (chybějící a změněné obdélníky hned, po změně přiblížení postupně).
// Při posouvání se připraví bloky těsně za okrajem obrazovky ve směru pohybu, jeden za snímek. Jinak by se při přejetí hranice kreslila celá řada bloků naráz a obraz by cukl.
let lastX = 0, lastY = 0, lastZ = 0, dirX = 0, dirY = 0, calm = 0;
function ahead(ix0, iy0, ix1, iy1, wx, wy, visible, built, extra, S, lod, q, only) {
  const dx = wx - lastX, dy = wy - lastY; lastX = wx; lastY = wy; if (cam.z !== lastZ) { lastZ = cam.z; dirX = dirY = 0; return; }   // při přibližování se okraj hýbe také, ale bloky navíc by jen brzdily
  if (dx || dy) { calm = 0; if (dx) dirX = Math.sign(dx); if (dy) dirY = Math.sign(dy); } else if (++calm > 30) { dirX = dirY = 0; return; }
  const list = [], x = dirX > 0 ? ix1 + 1 : ix0 - 1, y = dirY > 0 ? iy1 + 1 : iy0 - 1;
  if (dirX && x * RW < N * HW && (x + 1) * RW > -NY * HW) for (let j = iy0; j <= iy1; j++) list.push([x, j]);
  if (dirY && y * RH < (N + NY) * HH + 24 && (y + 1) * RH > -24 - maxLift) for (let i = ix0; i <= ix1; i++) list.push([i, y]);
  if ((visible + list.length) * (RW + 2 * M) * (RH + 2 * M) * S * S > MAX_PIXELS) return;   // nevešly by se do paměti vedle viditelných
  for (const [ix, iy] of list) {
    const k = iy * 100 + ix + 50; let c = chunks.get(k); if (c && c.cv && c.cv.width && c.S === S && c.lod === lod && c.sig === c.base + extra) { c.used = frameNo; continue; }
    if (built) continue;
    built = 1; if (!c) { c = { ix, iy }; chunks.set(k, c); } dropOld(c); c.base = chunkSig(ix, iy); renderChunk(c, S, lod, q, only); c.sig = c.base + extra; c.crops = crops; c.look = look.key; c.used = frameNo;
  }
}
const FADE = 700;               // za kolik ms se blok prolne do nového ročního období (při nízké kvalitě se přepne hned)
function dropOld(c) { if (c.old) { usedPixels -= c.old.width * c.old.height; c.old.width = 0; c.old = null; } }
// Pro měření: kolik bloků a bodů zabírá mezipaměť podkladu a kolik bloků ještě čeká na nové období.
export const groundStats = () => ({ chunks: [...chunks.values()].filter(c => c.cv && c.cv.width).length, pixels: usedPixels, waiting: [...chunks.values()].filter(c => c.used === frameNo && (c.look !== look.key || c.old)).length });
function drawGround(S, lod, q, only) {
  frameNo++; const seen = []; pending = false; let turned = 0;   // turned = kolik bloků se tento snímek překreslilo kvůli období (nejvýš jeden)
  const z = cam.z, t0 = performance.now(), fades = q.vignette;   // nízká kvalita: bez prolínání
  const wx0 = Math.max(-cam.x / z, -NY * HW), wx1 = Math.min((vw - cam.x) / z, N * HW);   // viditelná část mapy (v pixelech mapy)
  const wy0 = Math.max(-cam.y / z, -24 - maxLift), wy1 = Math.min((vh - cam.y) / z, (N + NY) * HH + 24);   // 24 px: stromy a stíny u okraje mapy
  const extra = (only ? 0.5 : 0) + (seeOf('houses') * 3 + seeOf('trees')) / 32; let built = 0;   // built = kolik bloků se tento snímek kreslilo
  const ix0 = Math.floor(wx0 / RW), ix1 = Math.floor(wx1 / RW), iy0 = Math.floor(wy0 / RH), iy1 = Math.floor(wy1 / RH);
  for (let iy = iy0; iy <= iy1; iy++) for (let ix = ix0; ix <= ix1; ix++) {
    const k = iy * 100 + ix + 50;
    let c = chunks.get(k);
    if (!c) { c = { ix, iy }; chunks.set(k, c); }
    if (state.paused || c.sig == null || !c.cv || !c.cv.width || (ix + iy + frameNo) & 1) c.base = chunkSig(ix, iy); else crops = c.crops;   // otisk je drahý: za běhu se každý blok kontroluje v každém druhém snímku
    const sig = c.base + extra;
    if (c.old && t0 - c.t > FADE) dropOld(c);
    if (!c.cv || !c.cv.width || c.sig !== sig || ((c.S !== S || c.lod !== lod || c.crops !== crops) && performance.now() - t0 < REBUILD_MS)) { dropOld(c); built++; renderChunk(c, S, lod, q, only); c.sig = sig; c.crops = crops; c.look = look.key; }
    else if (c.S !== S || c.lod !== lod || c.crops !== crops) pending = true;
    else if (c.look !== look.key) {   // jiné roční období: jeden blok za snímek, starý obrázek se chvíli prolíná přes nový
      pending = true;
      if (!turned && !c.old) { turned = 1; if (fades) { c.old = c.cv; c.cv = null; c.t = t0; } renderChunk(c, S, lod, q, only); c.look = look.key; }
    }
    c.used = frameNo; seen.push(c);
    ctx.drawImage(c.cv, ix * RW - M, iy * RH - M, c.cv.width / c.S, c.cv.height / c.S);
    if (c.old) { pending = true; ctx.globalAlpha = Math.max(0, 1 - (t0 - c.t) / FADE); ctx.drawImage(c.old, ix * RW - M, iy * RH - M, RW + 2 * M, RH + 2 * M); ctx.globalAlpha = 1; }
  }
  if (!pending) ahead(ix0, iy0, ix1, iy1, wx0, wy0, seen.length, built, extra, S, lod, q, only);
  if (!lod) paintWater(ctx, seen.map(c => c.waves), now, S);   // zdálky vlnky nejsou vidět
  if (usedPixels > MAX_PIXELS) {   // málo paměti: zahodit nejdéle nepoužité obdélníky
    const old = [...chunks.values()].filter(c => c.cv && c.cv.width && c.used !== frameNo).sort((a, b) => a.used - b.used);
    for (const c of old) { if (usedPixels <= MAX_PIXELS) break; dropOld(c); usedPixels -= c.cv.width * c.cv.height; c.cv.width = 0; }
  }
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
const hasTrees = (x, y) => state.map[y][x] === T.FOREST ? !state.bld[y][x] && !behindMouth(x, y) : plantedStage(x, y) >= 0;
const way = (x, y) => inM(x, y) && (state.rail[y][x] || state.road[y][x]);
const treesOf = (x, y, q) => state.map[y][x] === T.FOREST ? forestTrees(x, y, state.stock[y][x], q.trees, way(x - 1, y) || way(x, y - 1) || way(x - 1, y - 1)) : plantedTrees(x, y, plantedStage(x, y), q.trees);
const treeBase = (x, y) => [(x - y) * HW, (x + y) * HH + HH - GZ(x + 0.5, y + 0.5)];   // střed pole na povrchu terénu
// Zasahují stromy pole (i se stínem) do obdélníku box v pixelech mapy?
function treesNear(x, y, box) { const [cx, cy] = treeBase(x, y); return cx > box[0] - 26 && cx < box[2] + 20 && cy > box[1] - 22 && cy < box[3] + TREE_H + 6; }
function treeShadows(trees, homes) {   // trees = Map: číslo pole -> stromy na něm, homes = pole s domy
  const p = new Path2D(); houseShadows(p, homes); trees.forEach((l, k) => { if (view3d.forest && state.map[Math.floor(k / N)][k % N] === T.FOREST) return; const [cx, cy] = treeBase(k % N, Math.floor(k / N)); l.forEach(t => treeShadow(p, t, cx + t.x, cy + t.y)); });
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
  if (state.map[y][x] !== T.FOREST) { circle(cx, cy - 1, 1.6 + plantedStage(x, y) * 0.6, snowOn('#3f7038', 0.6)); return; }
  farTrees(x, y, state.stock[y][x]).forEach(([dx, dy, r, dark, light]) => { circle(cx + dx, cy + dy, r, dark); circle(cx + dx - r * 0.24, cy + dy - r * 0.28, r * 0.64, light); });
}
// Pole lesa, jejichž stromy stojí před vozidlem nebo budovou a musí se nakreslit znovu přes ně (stromy jsou jinak v mezipaměti).
// Ke každému poli si pamatuje obdélníky kolem těch vozidel a budov: znovu se kreslí jen kus stromu uvnitř. Celý strom by překryl
// koruny stromů před sebou, které se znovu nekreslí, a ty by při průjezdu vozidla problikávaly.
// Vysoký dům zakrývá i pole daleko za sebou (až 5 polí), proto se hledá podle obrázku domu, ne jen mezi sousedy. Jinak by dokreslený kus zadního domu překryl dům před ním.
// vis = viditelná pole: semafory, závory, trolej, vraky, tunely a mosty se kreslí každý snímek nad mezipaměť, takže domy před nimi se musí dokreslit také.
const FAR = 5;
export const debugDraw = { full: false };   // jen pro test (tools/smoke-overlap.js): dokreslí se všechny domy a stromy celé
function treesInFront(byTile, vis, mouths, ships) {
  const front = new Map(), homes = !seeOf('houses') && !view3d.house;
  const add = (k, r) => { const l = front.get(k); if (!l) front.set(k, [r]); else if (!l.some(q => q[0] <= r[0] && q[1] <= r[1] && q[2] >= r[2] && q[3] >= r[3])) l.push(r); };
  const homeOver = (x, y, r) => { const p = P(x, y), c = tileCorners(x, y); return houseVisible(houseLook(x, y).st, p[0] - r[0], p[1] - Math.max(...c) * HSTEP - r[1], 1, r[2] - r[0], r[3] - r[1]); };
  const mark = (ox, oy, w, h, x0, y0, x1, y1, vx) => { if (outside(x0, y0, x1, y1)) return;   // pole ox, oy a velikost w × h; obdélník v pixelech mapy (u budovy vx = kde má přední roh, od něj se spodní hrana do stran zvedá)
    for (let y = oy - 1; y <= oy + h + FAR; y++) for (let x = ox - 1; x <= ox + w + FAR; x++) {
      if (!inM(x, y) || (x <= ox && y <= oy) || (x < ox && y - oy < 2) || (y < oy && x - ox < 2)) continue;
      const home = homes && state.bld[y][x] === B.HOUSE; if (x > ox + w + 1 || y > oy + h + 1) { if (!home || !homeOver(x, y, [x0, y0, x1, y1])) continue; } else if (!home && !treesFull(x, y)) continue;
      const bottom = vx === undefined ? y1 : y1 - Math.max(0, Math.abs((x - y) * HW - vx) - HW) / 2;
      add(y * N + x, [x0, y0, x1, bottom]);
    }
  };
  for (const key in byTile) byTile[key].forEach(v => { const p = PZ(v.x + 0.5, v.y + 0.5), z = truckLift(v.x + 0.5, v.y + 0.5); mark(Math.round(v.x), Math.round(v.y), 1, 1, p[0] - 22, p[1] - z - 34, p[0] + 22, p[1] + 12); });
  mouths.forEach(m => mark(m.ix, m.iy, 1, 1, ...portalBox(m)));   // portály tunelů
  ships.forEach(k => { const p = PZ(k.x + 0.5, k.y + 0.5), a = Math.abs(Math.cos(k.hd)) * 0.7, b = Math.abs(Math.sin(k.hd)) * 0.7, x0 = Math.round(k.x - a), y0 = Math.round(k.y - b); mark(x0, y0, Math.round(k.x + a) - x0 + 1, Math.round(k.y + b) - y0 + 1, p[0] - 40, p[1] - 44, p[0] + 40, p[1] + 26); });   // lodě jsou delší než auto
  if (homes) {   // drobné stavby u domů: dokreslují se domy před nimi (a stromy mezi nimi), jen když tam nějaký dům opravdu je
    const small = (ox, oy, up) => {
      const p = PZ(ox + 0.5, oy + 0.5), r = [p[0] - 20, p[1] - up, p[0] + 20, p[1] + 9], list = []; let any = false;
      for (let y = oy; y <= oy + FAR; y++) for (let x = ox; x <= ox + FAR; x++) { if ((x === ox && y === oy) || !inM(x, y)) continue; if (state.bld[y][x] === B.HOUSE) { if (homeOver(x, y, r)) { any = true; list.push(y * N + x); } } else if (x - ox < 3 && y - oy < 3 && treesFull(x, y)) list.push(y * N + x); }
      if (any) list.forEach(k => add(k, r));
    };
    for (let i = 0; i < vis.length; i += 2) { const x = vis[i], y = vis[i + 1]; if (state.wire[y][x]) small(x, y, 34); else if (state.tunnel[y][x] || state.bridge[y][x] || isCrossing(x, y)) small(x, y, 30); }
    state.signals.forEach(q => small(q.x, q.y, 30)); state.wrecks.forEach(q => small(q.x, q.y, 24));
  }
  poleKeys().forEach(q => {   // stožáry vedení: stromy před nimi i na jejich poli
    const p = PZ(q.x + 0.5, q.y + 0.5), r = [p[0] - 12, p[1] - 48, p[0] + 12, p[1] + 6], k = q.y * N + q.x; mark(q.x, q.y, 1, 1, ...r);
    if (treesFull(q.x, q.y)) { const l = front.get(k); if (l) l.push(r); else front.set(k, [r]); }
  });
  [[state.inds.lumber, B.LUMBER], [state.inds.sawmill, B.SAWMILL], [state.inds.coal, B.COAL], [state.inds.power, B.POWER], [state.inds.quarry, B.QUARRY], [state.inds.brick, B.BRICK], [state.inds.farm, B.FARM], [state.inds.mill, B.MILL], [state.inds.well, B.WELL], [state.inds.tower, B.TOWER], [state.inds.iron, B.IRON], [state.inds.smelter, B.SMELTER], [state.inds.factory, B.FACTORY], [state.inds.hopyard, B.HOPYARD], [state.inds.brewery, B.BREWERY], [state.inds.vineyard, B.VINEYARD], [state.inds.sandpit, B.SANDPIT], [state.inds.border, B.BORDER], [state.inds.nuclear, B.NUCLEAR], [[state.firm.hq, ...rivalHqs()].filter(Boolean), B.HQ], [state.depots, B.DEPOT], [state.subs, B.SUBST], [state.exports, B.EXPORT], ...['wind', 'solar', 'store'].map(k => [state.renew.filter(r => r.kind === k), RENEW[k].code]), [state.stations, B.LOAD]].forEach(([list, code]) =>
    list.forEach(o => {
      const s = o.size || SIZE[code], w = o.rail && code === B.LOAD ? stW(o) : s, h = o.rail && code === B.LOAD ? stH(o) : o.sizeH || s;   // nádraží může být dlouhé a s víc kolejemi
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
  pending = false; plantFrame(); syncLook();
  const q = Q();
  now = q.anim ? Date.now() / 1000 : 0; vw = canvas.clientWidth; vh = canvas.clientHeight;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1d2b2a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const z = cam.z, s = z * dpr; ctx.setTransform(s, 0, 0, s, cam.x * dpr, cam.y * dpr); ctx.imageSmoothingEnabled = true;

  const mh = maxHeight();
  if (mh * HSTEP !== maxLift) { maxLift = mh * HSTEP; clearCache(); }   // jiná mapa (jiná výška hor): obdélníky mají jiný rozsah
  const lod = z < q.lod;   // při oddálení se kreslí jednodušeji
  const S = cacheScale(s);  // měřítko mezipaměti (0 = velké přiblížení, kreslí se přímo)
  houseFrame(!S);
  if (setTreeScale(S || Math.min(s, 12), !S)) pending = true;
  syncPlanted(); syncFields(); syncCurves(railArmsAt);
  const tr = { a: s, e: cam.x * dpr, f: cam.y * dpr };
  const shipAt = {};     // lodě podle pole, kam sahá jejich přední konec
  const byTile = {};     // auta podle pole, aby se kreslila ve správném pořadí s budovami
  const inMouth = new Map();   // vozidla, která právě projíždějí rovinou portálu
  const put = v => { const m = mouthOf(v.x, v.y, v.seg ? v.i > 0 ? 0.6 : 0.95 : 0.55); if (m) inMouth.set(v, m); else if (inTunnel(Math.round(v.x), Math.round(v.y))) return; const key = m ? m.y * N + m.x : Math.round(v.y) * N + Math.round(v.x); (byTile[key] = byTile[key] || []).push(v); };
  const ships = state.trucks.filter(k => k.ship && k.out).sort((a, b) => a.x + a.y - b.x - b.y), low = ships.filter(underBridge); shipLod = lod;   // lodě u mostu se kreslí ještě před ním (mostovka je zakryje)
  ships.forEach(k => { if (low.includes(k)) return; const f = k.moor ? 0 : 0.5, x = Math.min(N - 1, Math.round(k.x + Math.abs(Math.cos(k.hd)) * f)), y = Math.min(NY - 1, Math.round(k.y + Math.abs(Math.sin(k.hd)) * f)); (shipAt[y * N + x] = shipAt[y * N + x] || []).push(k); });
  state.trucks.forEach(k => { if (!k.out || k.air || k.heli || k.ship) return; if (k.type === 'train') trainSegs(k).forEach(put); else put(k); });   // letadla se kreslí až nad vším
  for (const key in byTile) if (byTile[key].length > 1) byTile[key].sort((a, b) => (a.x + a.y) - (b.x + b.y));   // víc vozidel v jednom poli (vagóny vlaku): zadní první, jinak by vagón překryl lokomotivu
  // seznam viditelných polí v pořadí zezadu dopředu (x, y po dvojicích)
  const vis = [];
  // jen úhlopříčky d = x + y a sloupce u = x - y, které mohou být na obrazovce (na velké mapě se neprochází celá)
  const u0 = Math.floor((-90 * z - cam.x) / (HW * z)), u1 = Math.ceil((vw + 130 * z - cam.x) / (HW * z));   // vpravo víc: podnik 4×4 se kreslí od svého pravého rohu a sahá 112 px doleva
  const d0 = Math.max(0, Math.floor((-140 * z - cam.y) / (HH * z))), d1 = Math.min(N + NY - 2, Math.ceil((vh + (100 + maxLift) * z - cam.y) / (HH * z)));
  for (let d = d0; d <= d1; d++) for (let x = Math.max(0, d - NY + 1, Math.ceil((d + u0) / 2)); x <= Math.min(d, N - 1, Math.floor((d + u1) / 2)); x++) {
    const y = d - x, px = (x - y) * HW * z + cam.x, py = (x + y) * HH * z + cam.y;
    if (px < -90 * z || px > vw + 130 * z || py < -140 * z || py > vh + (100 + maxLift) * z) continue;   // mimo obrazovku (kopce zvednou pole výš)
    vis.push(x, y);
  }
  const mouths = []; for (let i = 0; i < vis.length; i += 2) { const m = state.tunnel[vis[i + 1]][vis[i]] && mouthAt(vis[i], vis[i + 1]); if (m) mouths.push(m); }   // viditelné vjezdy tunelů
  const airports = state.stations.filter(st => st.air || st.heli), onApron = new Map(airports.map(st => [st.id, []])); state.trucks.forEach(k => { if (k.out && (k.air || k.heli) && k.ph !== 'hangar' && airGround(k) && onApron.has(k.apt)) onApron.get(k.apt).push(k); }); onApron.forEach(l => l.sort((a, b) => a.x + a.y - b.x - b.y));
  const near = new Map();   // při velkém přiblížení: stromy viditelných polí
  const farPort = st => { const p = P(st.x, st.y), w = stW(st), h = stH(st); return outside(p[0] - h * HW - 90, p[1] - maxLift - 110, p[0] + w * HW + 90, p[1] + (w + h) * HH + 90); };   // letiště i s budovami mimo obrazovku
  // 1. průchod: celý podklad (terén, silnice, mosty), aby nic plochého nepřekrylo auto ani budovu
  dotK = s;
  if (S) {
    drawGround(S, lod, q); texS = S; low.forEach(drawShip);
    // mosty až nad podkladem (jejich nosníky a lana sahají nad vodu za nimi); je jich málo, kreslí se každý snímek
    for (let i = 0; i < vis.length; i += 2) { const x = vis[i], y = vis[i + 1]; if (state.bridge[y][x]) bridgeLayer(x, y); }
  }
  else {
    drawGround(GROUND_S, lod, q, true); texS = GROUND_S;
    // Silnice a koleje jsou ploché: stačí pole, která na obrazovku opravdu zasahují (vis má kolem velký okraj kvůli vysokým stavbám).
    const flat = fn => { for (let i = 0; i < vis.length; i += 2) {
      const x = vis[i], y = vis[i + 1]; if (!state.rail[y][x] && !hasRoadLayer(x, y)) continue;
      const c = tileCorners(x, y), sx = (x - y) * HW * z + cam.x, sy = (x + y) * HH * z + cam.y, m = 8 * z;
      if (sx > -HW * z - m && sx < vw + HW * z + m && sy - Math.min(...c) * HSTEP * z > -TH * z - m && sy - Math.max(...c) * HSTEP * z < vh + m) fn(x, y);
    } };
    airports.forEach(st => { if (!farPort(st)) airportFloor(st.x, st.y, lod); });
    flat((x, y) => { if (hasRoadLayer(x, y)) roadLayer(x, y, false); });   // krajnice a štěrkové lože jsou už v podkladu
    railLayer(flat, lod, 'top'); low.forEach(drawShip);
    for (let i = 0; i < vis.length; i += 2) { const x = vis[i], y = vis[i + 1]; if (state.bridge[y][x]) bridgeLayer(x, y); }
    const box = [-cam.x / z, -cam.y / z, (vw - cam.x) / z, (vh - cam.y) / z];
    for (let i = 0; i < vis.length; i += 2) { const x = vis[i], y = vis[i + 1]; if (hasTrees(x, y) && treesNear(x, y, box)) near.set(y * N + x, lod ? null : treesOf(x, y, q)); }
    const homes = []; if (!lod && !view3d.house) for (let i = 0; i < vis.length; i += 2) if (state.bld[vis[i + 1]][vis[i]] === B.HOUSE) homes.push([vis[i], vis[i + 1]]);
    if (!lod) treeShadows(seeOf('trees') ? new Map() : near, seeOf('houses') ? [] : homes);
    if (seeOf('houses') || seeOf('trees')) { houseS = houseScale(s); houseCut = true; for (let i = 0; i < vis.length; i += 2) { const x = vis[i], y = vis[i + 1], k = y * N + x; if (seeOf('trees') && near.has(k)) veil('trees', () => forestTile(x, y, lod, near.get(k), null, tr)); if (seeOf('houses') && state.bld[y][x] === B.HOUSE) veil('houses', () => houseOnGround(x, y, lod, null, tr)); } }   // průhledné domy a stromy jsou pod vším, co se staví
  }
  if (state.mode || state.ghost) {   // mřížka polí je výrazná jen při stavění
    ctx.beginPath(); for (let i = 0; i < vis.length; i += 2) { const q4 = tileQuad(vis[i], vis[i + 1]); ctx.moveTo(q4[3][0], q4[3][1]); ctx.lineTo(q4[0][0], q4[0][1]); ctx.lineTo(q4[1][0], q4[1][1]); }
    ctx.strokeStyle = 'rgba(20,44,14,.34)'; ctx.lineWidth = Math.max(0.5, 0.8 / z); ctx.stroke();
  }
  if (POWER_TOOLS[state.mode] || (state.ghost && POWER_TOOLS[state.ghost.mode])) for (let i = 0; i < vis.length; i += 2) { const c = powerTint(vis[i], vis[i + 1]); if (c) poly(tileQuad(vis[i], vis[i + 1]), c); }   // kde je proud
  // náhled čáry (silnice, most, buldozer): zelená pole se postaví, červená ne
  if (state.line) { state.line.tiles.forEach(t => poly(tileQuad(t.x, t.y, t.s), t.ok ? 'rgba(80,230,80,.5)' : 'rgba(235,70,60,.5)')); const sp = state.line.station; if (sp && sp.ok && state.reachOn !== false) stationReach(sp.o.x, sp.o.y, sp.w, sp.h, false); }
  if (state.bridgePlan) { const bp = state.bridgePlan; [bp.a, ...bp.water, bp.b].forEach(t => poly(tileQuad(t.x, t.y), 'rgba(80,230,80,.5)')); }   // most čeká na výběr typu
  // 2. průchod: stromy, auta a budovy v pořadí zezadu dopředu (s mezipamětí jen stromy před auty a budovami)
  const sigSet = new Map(state.signals.map(s => [s.y * N + s.x, s])), wreckSet = new Map(state.wrecks.map(w => [w.y * N + w.x, w]));
  const front = S ? debugDraw.full ? new Map(Array.from({ length: vis.length / 2 }, (q, i) => [vis[2 * i + 1] * N + vis[2 * i], [[-1e5, -1e5, 1e5, 1e5]]])) : treesInFront(byTile, vis, mouths, ships) : null, poles = poleKeys();
  // Zadní část celého nádraží se kreslí naráz u jeho prvního viditelného pole: před vozidly na něm (dlouhý vlak přesahuje do sousedních polí), ale až po podniku, který za ním stojí.
  const doneB = new Set(), building = (x, y) => { const o = state.org[y][x], k = o.y * N + o.x; if (!doneB.has(k)) { doneB.add(k); const c = state.bld[y][x], kind = kindOf(c); veil(kind, () => drawBuilding(c, o.x, o.y)); if (seeOf(kind) === 2 && !hasFloor(c)) footprint(o.x, o.y, SIZE[c], 'rgba(255,255,255,.5)', 1, bldH(c)); if (hasFloor(state.bld[y][x])) { const st = airports.find(s => s.x === o.x && s.y === o.y); if (st) onApron.get(st.id).forEach(drawPlane); } } };   // letadla na zemi hned po budovách svého letiště
  const stationBack = (x, y) => {
    const s = stationAtTile(x, y), k = 's' + s.id; if (doneB.has(k)) return; doneB.add(k);
    const by = s.axis !== 'y', n = s.axis !== 'y' ? stW(s) : stH(s);
    for (let i = 0; i < n; i++) { const u = s.x + (by ? i : -1), v = s.y + (by ? -1 : i), c = inM(u, v) && state.bld[v][u]; if (c && c !== B.RSTOP && c !== B.HOUSE && c !== B.STOP && !isRoadBld(c) && !hasFloor(c)) building(u, v); }
    for (let j = 0; j < stH(s); j++) for (let i = 0; i < stW(s); i++) veil('stations', () => drawStop(s.x + i, s.y + j, false));
  };
  const vehiclesAt = key => { const l = byTile[key]; if (l) { delete byTile[key]; l.forEach(v => { const m = inMouth.get(v); if (m) { ctx.save(); clipMouth(ctx, m); } if (v.seg) trainCar(v); else truck(v); if (m) ctx.restore(); }); } };   // vozidla pole se kreslí jen jednou
  const spans = new Map();   // rozkreslené mosty: pole, kterým ještě chybí přední strana
  for (let i = 0; i < vis.length; i += 2) {
    const x = vis[i], y = vis[i + 1], b = state.bld[y][x];
    if (state.pline[y][x]) { const g = gantryAt(x, y), q = poles.get(y * N + x); veil('power', () => { if (g) g.forEach(a => drawGantry(PW, a)); if (q && !q.term) drawPole(PW, q, lod); }); }   // stožár vedení stojí za vším ostatním na poli
    const fk = y * N + x; if (S ? front.has(fk) && treesFull(x, y) : near.has(fk) && !seeOf('trees')) forestTile(x, y, lod, S ? (lod ? null : treesOf(x, y, q)) : near.get(fk), S ? front.get(fk) : null, tr);
    if (!S) herd(ctx, x, y, Math.min(s, 12), lod);
    if (state.tunnel[y][x] && inTunnel(x, y)) drawPortals(x, y, S || s, lod);
    const mouth = state.tunnel[y][x] ? mouthAt(x, y) : null; if (mouth) drawCut(ctx, mouth, S || s, lod, 0);
    if (b === B.RSTOP) stationBack(x, y);
    if (sigSet.has(y * N + x)) drawSignal(sigSet.get(y * N + x));
    if (wreckSet.has(y * N + x)) drawWreck(wreckSet.get(y * N + x));
    if (b === B.STOP) veil('stations', () => drawStop(x, y, false));                     // zadní nástupiště průjezdné zastávky je za autem (nádraží viz výše)
    // zadní závora přejezdu patří za vlak, který na přejezd zezadu najíždí (pole před ním po koleji), ale před auto, které za ní čeká
    if (!lod) for (const [dx, dy] of [[1, 0], [0, 1]]) if (isCrossing(x + dx, y + dy) && crossingRailAxis(x + dx, y + dy) === (dx ? 'x' : 'y')) { if (!state.bld[y + dy - dx][x + dx - dy]) vehiclesAt((y + dy - dx) * N + x + dx - dy); drawGates(x + dx, y + dy, false); }
    const wired = state.wire[y][x] && b !== B.RDEPOT; if (wired) veil('power', () => drawWire(x, y, false, lod));
    if (state.bridge[y][x]) { const ax = bridgeAxis(x, y) === 'x', q = bridgeRun(x, y, ax ? 1 : 0, ax ? 0 : 1), id = ax ? 'x' + y + ',' + (x - q.i) : 'y' + x + ',' + (y - q.i); if (!spans.has(id)) spans.set(id, []); spans.get(id).push([x, y]); }
    if (shipAt[fk]) shipAt[fk].forEach(drawShip);
    vehiclesAt(y * N + x);   // auto stojí před budovami za sebou a pod střechami před sebou
    if (state.bridge[y][x]) for (const [id, l] of spans) { const [u, v] = l[l.length - 1]; if (u === x && v === y && !(inM(x + 1, y) && id[0] === 'x' && state.bridge[y][x + 1]) && !(inM(x, y + 1) && id[0] === 'y' && state.bridge[y + 1][x])) { veil('bridges', () => l.forEach(p => bridgeLayer(p[0], p[1], 'front'))); spans.delete(id); } }   // celý most hotový: přední strana přes vlak
    if (!lod && isCrossing(x, y)) drawGates(x, y, true);
    if (mouth) drawCut(ctx, mouth, S || s, lod, 1);
    if (wired) veil('power', () => drawWire(x, y, true, lod));
    if (b === B.RSTOP) veil('stations', () => drawStop(x, y, true));     // nádraží: přední část (u velkého i střecha) každého pole zvlášť
    if (b === B.HOUSE) { if (!seeOf('houses') && (!S || front.has(fk))) { houseS = S || houseScale(s); houseCut = !S; houseOnGround(x, y, lod, S ? front.get(fk) : null); } }   // dům je v mezipaměti; znovu jen před autem
    else if (b && b !== B.RSTOP) { const o = state.org[y][x], sz = SIZE[b], yard = isRoadBld(b);   // podnik se kreslí dřív než pole před ním (nádraží, trolej), zastávka s dvorem až po autech na dvoře
      if (o.x + sz - 1 === x && o.y + (yard ? sz - 1 : 0) === y) building(x, y); }
  }
  veil('bridges', () => spans.forEach(l => l.forEach(p => bridgeLayer(p[0], p[1], 'front'))));   // mosty, jejichž konec je mimo obrazovku
  if (!lod) mouths.forEach(m => { if (!m.front && covered(m)) ghostMouth(ctx, m); });
  veil('power', () => { drawFeeders(PW, wireOver, WIRE_Z); drawBorderLines(PW, lod); drawSpans(PW, lod, p => { const sx = p[0] * z + cam.x, sy = p[1] * z + cam.y; return sx > -99 * z && sx < vw + 99 * z && sy > -60 * z && sy < vh + (60 + maxLift) * z; }); });   // dráty vedení nad vlaky a stromy
  airports.forEach(st => { if (!farPort(st) && !doneB.has(st.y * N + st.x)) building(st.x, st.y); });   // letiště, jehož budovy jsou mimo obrazovku, ale plocha je vidět
  state.trucks.filter(k => k.out && (k.air || k.heli) && k.ph !== 'hangar' && !(airGround(k) && onApron.has(k.apt))).sort((a, b) => a.x + a.y - b.x - b.y).forEach(drawPlane);   // letící letadla jsou nad vším
  // náhled stavby (zelený = lze postavit, červený = nelze)
  if (state.ghost) {
    const g = state.ghost, c = canPlace(g.mode, g.x, g.y);
    for (let i = 0; i < g.size; i++) for (let j = 0; j < (g.h || g.size); j++) poly(tileQuad(g.x + i, g.y + j), c.ok ? 'rgba(80,230,80,.55)' : 'rgba(235,70,60,.55)');
    if (c.ok && c.dock) poly(tileQuad(c.dock.x, c.dock.y), 'rgba(70,150,255,.6)');
    if (c.ok) { ctx.globalAlpha = 0.65; if (c.code === B.HELIPORT) onGround(g.x, g.y, () => heliportGround(PW, g.x, g.y, lod)); if (isAirport(c.code)) onGround(g.x, g.y, () => airportGround(PW, g.x, g.y, c.code === B.AIRPORT_L, lod)); drawBuilding(c.code, g.x, g.y); ctx.globalAlpha = 1; }
    if (c.ok && state.reachOn !== false && STATION_TYPES_KEYS.includes(g.mode)) stationReach(g.x, g.y, g.size, g.h || g.size, c.kind === 'pax', reachType(g.mode));
  }
  if (state.infoSel) { const o = state.infoSel, b = state.bld[o.y][o.x]; if (b) footprint(o.x, o.y, SIZE[b], '#ffe27a', 1.6, bldH(b)); const st = b && state.stations.find(s => s.x === o.x && s.y === o.y); if (st && st.rail) for (let i = 0; i < stW(st); i++) for (let j = 0; j < stH(st); j++) footprint(st.x + i, st.y + j, 1, '#ffe27a', 1.6); if (st && st.kind === 'pax') reach(st.x, st.y, stW(st), stH(st)); }
  if (state.holeSel) footprint(state.holeSel.x, state.holeSel.y, 1, '#ffe27a', 1.6);
  ctx.font = 'bold 9px Georgia'; ctx.textAlign = 'center';
  state.inds.lumber.forEach(m => { const p = PZ(m.x + 1.5, m.y + 1.5); label((m.lv > 1 ? 'Ú' + m.lv + ' ' : '') + state.bw[m.y][m.x], p[0], p[1] - 34, '#ffe27a'); });
  state.inds.coal.forEach(m => { const p = PZ(m.x + 1.5, m.y + 1.5); label((m.lv > 1 ? 'Ú' + m.lv + ' ' : '') + m.coal + (m.reserve <= 0 ? ' ✖' : ''), p[0], p[1] - 40, '#cfd3da'); });
  state.inds.power.forEach(f => { const p = PZ(f.x + 2, f.y + 2); label((f.lv > 1 ? 'Ú' + f.lv + ' ' : '') + f.coal, p[0], p[1] - 56, '#ffe27a'); });
  state.inds.sawmill.forEach(f => { const p = PZ(f.x + 2, f.y + 2); label((f.lv > 1 ? 'Ú' + f.lv + ' ' : '') + f.planks, p[0], p[1] - 52, '#f4f0e0'); });
  state.stations.forEach(st => { const p = st.air || st.heli ? PZ(st.x + stW(st) / 2, st.y) : PZ(st.x + stW(st) / 2, st.y + stH(st) / 2); label((st.port ? 'P' : 'Z') + st.id + ((st.kind === 'pax' || st.kind === 'rail') && waitingTotal(st) ? ' · ' + waitingTotal(st) + ' 🧍' + (waitingTotal(st, 'mail') ? ' ' + waitingTotal(st, 'mail') + ' ✉️' : '') : ''), p[0], p[1] - 22, ROOF[st.kind] ? LABEL[st.kind] : '#ffd9a0'); });
  state.pops.forEach(p => { const q = PZ(p.x + 0.5, p.y + 0.5); label(p.text, q[0], q[1] - 8 - p.t * 0.4, p.color || '#8dff8d'); });
  if (state.sel) footprint(state.sel.x, state.sel.y, 1, '#ffe27a', 1.5);
  if (state.sel && state.sel.corner !== undefined && (state.mode === 'raise' || state.mode === 'lower')) {   // Krajina: roh, který se naposledy měnil
    const o = [[0, 0], [1, 0], [1, 1], [0, 1]][state.sel.corner], p = PZ(state.sel.x + o[0], state.sel.y + o[1]);
    ctx.beginPath(); ctx.arc(p[0], p[1], 3.5, 0, Math.PI * 2); ctx.fillStyle = '#ffe27a'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#3a2a00'; ctx.stroke();
  }

  if (drawWeather(ctx, canvas.width, canvas.height, dpr, !q.vignette)) pending = true;   // déšť nebo sněžení; popisky zůstanou nad ním
  ctx.setTransform(s, 0, 0, s, cam.x * dpr, cam.y * dpr);
  veil('labels', townLabels);
  // jemné ztmavení okrajů obrazovky (v nízké kvalitě se vynechává)
  if (q.vignette) drawVignette();
  return pending || plantsWaiting();
}
