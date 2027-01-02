// Pohled z kabiny strojvedoucího (pseudo-3D). Jen čte stav hry a kreslí; simulace o něm nic neví.
// Terén se kreslí metodou „voxel space“: pro každý sloupec obrazu se paprsek prochází od kabiny dopředu, z výšky terénu v každém bodě
// se spočítá řádek na obrazovce a vykreslí se dosud nezakrytý svislý pruh (vpředu je terén nízko, vzadu vysoko).
// Vozidla, domy, podniky a zastávky jsou skutečné 3D modely (cab3d.js, cabcars.js, cabtown.js) promítané stejnou kamerou, stromy jsou plochy natočené k divákovi;
// kreslí se od nejvzdálenějších po nejbližší a zakryje je bližší kopec (occ).
import { state } from './state.js';
import { LAYOUT, surfaceAt } from './air.js';
import { PADS } from './heli.js';
import { isRailBridge, TILE_M, T, B, SIZE, RENEW, isAirport, HSTEP, TRUCK_SPEED } from './config.js';
import { tileCorners, rampLevel, isRailPassable, isPassable, railLaneAxis, railJoined, roadJoined, stubY, laneAxis, inTunnel, bridgeAxis, bridgeRun, bridgeBase, deckHeight, btype, DOORS } from './world.js';
import { bridgeParts, DECK } from './bridgeart.js';
import { liftUp } from './lift.js';
import { offRoad, headingOf, SINK_STEPS } from './drive.js';
import { isCrossing, crossingRailAxis, gateSide, gateDown, gateBroken } from './crossing.js';
import { tunnelAhead, castTunnel, CREST, faceParts } from './cabtunnel.js';
import { mouthAt } from './portalart.js';
import { drawModel, drawDisc, pointOf, puffs } from './cab3d.js';
import { modelOfCar, posesOf, resetPoses, forgetGone } from './cabcars.js';
import { cabLook } from './nuclear.js';
import { windNow } from './renew.js';
import { hqKey } from './hqart.js';
import { rivalHqs } from './rivalbuild.js';
import { houseModel, plinth, industryModel, plantLv, renewModel, platformModel, stopModel, depotModel, airportParts, heliportParts, hqModel } from './cabtown.js';
import { boatModel, portParts } from './ship3d.js';
import { VIEW, startFlight, stepFlight, drawCockpit, planeLabel } from './cabplane.js';
import { drawTree, drawShade, speciesOf, litSide, warmTrees, seasonTrees } from './cabtrees.js';
import { look as season, syncLook, inSeason, snowOn, SNOW_RGB, CAB_GRASS, CAB_FOREST } from './seasons.js';
import { drawWeather, weatherShown } from './weatherart.js';
import { settings } from './settings.js';
import { mountDrive, openDrive, closeDrive, driveFrame } from './driveui.js';
import { vehName, stationById, locoOf, isTrain, isBus, isMail, isPlane, curStop } from './trucks.js';

const LEV = 0.22;            // výška jedné hladiny terénu v polích
const EYE = 0.21;            // výška očí strojvedoucího nad terénem (v polích)
let LOOK_MAX = 1.7;         // jak daleko se lze rozhlédnout do strany (rad, asi 97°)
let maxD = 34;               // dohled (pole)
const FOV_F = 0.9;           // ohnisková vzdálenost jako násobek šířky obrazu
const FOG = [205, 226, 238];
const DIRS8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, -1], [-1, 1]];   // 4 osy a 4 úhlopříčky; bit i = směr DIRS8[i]
let DS = [];
function setRange(far, a = 0.05, b = 0.014) { maxD = far; DS = []; for (let d = 0.35; d < far; d += a + b * d) DS.push(d); }          // hloubky kroků paprsku (hustě u kabiny, řídce daleko)

let open = false, k = null, root, cvSky, cvWorld, cvFrame, gS, gW, gF, raf = 0, last = 0, t0 = 0;
let W = 0, H = 0, LW = 0, LH = 0, HZl = 0, FL = 0, scale = 1, ox = 0, oy = 0;
let mnd = [], mouths = [], far2 = null;   // mnd = násep nad portálem podle pole, mouths = všechny vjezdy, far2 = obraz krajiny za výjezdem tunelu
let br = [], tun = null, tImg = null, tBuf = null, tCv = null;   // br = mosty podle pole, tun = tunel před kabinou nebo kolem ní
let img, buf32, ytop, occ, corners, arms, curve, tint, sort, hasBr, n = 0, nr = 0;   // tint = základní barva pole (3 čísla), sort = druh pole pro rychlé kreslení: 0 voda a les, 1 tráva, 2 tráva s kresbou navíc (cesta, kolej, stavba, most)
let tinted = '';   // pro jaké roční období jsou barvy polí
let fly = null, vw = 0, vh = 0, vhz = 0, hz0 = 0, hTop = 0, lookV = 0, dragY = 0;   // fly = let (jen kabina letadla), vw × vh = velikost plátna krajiny v bodech stránky, vhz = obzor, hz0 = obzor bez stoupání, hTop = nejvyšší terén, lookV = pohled dolů
let cam = null;              // kamera snímku: poloha, směr dopředu (fx, fy) a doprava (rx, ry); používají ji i 3D modely
let look = 0, lookHold = 0, dragging = false, dragX = 0, steer = 0, wasOff = false, yaw = 0, bob = 0, px0 = 0, py0 = 0, pInit = false;

export const cabOpen = () => open, cabTruck = () => open ? k : null;   // je kabina otevřená, a kterého vozidla
export let cabCost = 0;   // kolik ms trvalo poslední vykreslení (ladění výkonu)

const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177 | 0; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };
const pack = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
const clamp8 = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;

// Příprava dat: výšky rohů polí a ramena kolejí a silnic (aby se nemusely počítat při každém snímku).
function prepare() {
  syncLook(); tinted = season.key;
  n = state.map[0].length; nr = state.map.length;   // šířka a výška mapy
  corners = new Float32Array(n * nr * 4); arms = new Uint8Array(n * nr * 2); curve = new Uint8Array(n * nr); tint = new Float32Array(n * nr * 3); sort = new Uint8Array(n * nr);
  mnd = new Array(n * nr); mouths = [];
  br = new Array(n * nr); hasBr = new Uint8Array(n * nr); hTop = 0;
  const inn = (x, y) => x >= 0 && y >= 0 && x < n && y < nr;
  const dp = (x, y) => inn(x, y) && !!(state.road[y][x] || (state.bridge[y][x] && !isRailBridge(state.bridge[y][x])) || state.tunnel[y][x] === 1 || state.tunnel[y][x] === 2);
  for (let y = 0; y < nr; y++) for (let x = 0; x < n; x++) {
    const c = tileCorners(x, y), i = (y * n + x) * 4; corners[i] = c[0]; corners[i + 1] = c[1]; corners[i + 2] = c[2]; corners[i + 3] = c[3]; hTop = Math.max(hTop, c[0] * LEV, c[1] * LEV, c[2] * LEV, c[3] * LEV);
    let rm = 0, dm = 0; baseTint(x, y);
    if (state.bridge[y][x]) {   // most: mostovka leží nad vodou nebo údolím
      const ax = bridgeAxis(x, y), q = bridgeRun(x, y, ax === 'x' ? 1 : 0, ax === 'x' ? 0 : 1), type = btype(state.bridge[y][x]);
      hasBr[y * n + x] = 1; br[y * n + x] = { x, y, ax, i: q.i, len: q.len, type, rail: isRailBridge(state.bridge[y][x]), base: bridgeBase(x, y), half: 0.36 };
    }
    if (state.bridge[y][x] || state.bld[y][x]) sort[y * n + x] = 2;
    const mo = state.tunnel[y][x] ? mouthAt(x, y) : null; if (mo) { const t = mo.iy * n + mo.ix; (mnd[t] = mnd[t] || []).push(mo); hasBr[t] = 1; if (mo.h[0] + mo.h[1] > 0) { const q = y * n + x; (mnd[q] = mnd[q] || []).push({ ...mo, cut: true }); hasBr[q] = 1; } mouths.push(mo); hTop = Math.max(hTop, mo.base * LEV + CREST); }
    if (inTunnel(x, y)) { arms[(y * n + x) * 2] = 0; continue; }   // nad tunelem je jen kopec
    if (isRailPassable(x, y)) {
      const own = railLaneAxis(x, y);
      if (state.rail[y][x] !== 2) DIRS8.slice(0, 4).forEach(([dx, dy], j) => { if (railJoined(x, y, dx, dy, own)) rm |= 1 << j; });
      const g = state.dg[y] && state.dg[y][x] || 0; DIRS8.slice(4).forEach((_, j) => { if (g & (1 << j)) rm |= 1 << (4 + j); });
      if (!rm) rm = own === 'y' || stubY(x, y) ? 10 : 5;   // osamělé pole: koleje vodorovně
      if ((rm === 3 || rm === 6 || rm === 12 || rm === 9) && !own && !state.road[y][x] && !state.bld[y][x] && !state.bridge[y][x] && c[0] === c[1] && c[1] === c[2] && c[2] === c[3]) curve[y * n + x] = 1;   // zatáčka: koleje i vlaky vedou obloukem (jako v renderer.js)
    }
    if (dp(x, y)) {
      const own = laneAxis(x, y);
      DIRS8.slice(0, 4).forEach(([dx, dy], j) => { if (dp(x + dx, y + dy) && roadJoined(x, y, dx, dy, own)) dm |= 1 << j; });
      if (!dm) dm = own === 'y' ? 10 : 5;
    }
    arms[(y * n + x) * 2] = rm; arms[(y * n + x) * 2 + 1] = dm; if (rm || dm) sort[y * n + x] = 2;
  }
}
// Základní barva pole: druh terénu a stínování podle svahu.
function baseTint(x, y) {
  const t = state.map[y][x], hh = hash(x, y), i = (y * n + x) * 4, j = (y * n + x) * 3; let r, g, b;
  if (t === T.WATER) { r = 48; g = 120; b = 186; }
  else {
    const sx = (corners[i + 1] + corners[i + 2] - corners[i] - corners[i + 3]) / 2, sy = (corners[i + 2] + corners[i + 3] - corners[i] - corners[i + 1]) / 2, sh = 1 - 0.13 * (sx + 0.5 * sy), k2 = hh * 12;
    const wood = t === T.FOREST, q = (wood ? CAB_FOREST : CAB_GRASS)[season.leaf], w = season.snow * (season.level === 3 ? 0.94 : 0.5 + 0.5 * hh) * (wood ? 0.88 : 1);   // roční období: barva trávy, přes ni sníh
    if (wood) { r = q[0] + hh * 14; g = q[1] + hh * 18; b = q[2]; } else { r = q[0] + k2; g = q[1] + k2 * 1.2; b = q[2] + k2 * 0.5; }
    r = (r + (SNOW_RGB[0] - r) * w) * sh; g = (g + (SNOW_RGB[1] - g) * w) * sh; b = (b + (SNOW_RGB[2] - b) * w) * sh;
    sort[y * n + x] = 1;
  }
  tint[j] = r; tint[j + 1] = g; tint[j + 2] = b;
}
// Změnilo se roční období: přepočítat barvy polí a postupně překreslit stromy.
function syncSeason() { syncLook(); if (tinted !== season.key) { tinted = season.key; for (let y = 0; y < nr; y++) for (let x = 0; x < n; x++) { const s = sort[y * n + x]; baseTint(x, y); if (s === 2) sort[y * n + x] = 2; } } if (cam) seasonTrees(cam); }
// Bod na přímé dráze (rameno – střed – rameno, souřadnice vozidla) převedený na oblouk zatáčky.
function warpCurve(x, y) {
  const tx = Math.round(x), ty = Math.round(y); if (tx < 0 || ty < 0 || tx >= n || ty >= nr || !curve[ty * n + tx]) return { x, y };
  const rm = arms[(ty * n + tx) * 2], sx = rm & 1 ? 1 : -1, sy = rm & 2 ? 1 : -1, a = Math.min(0.5, Math.max(0, (x - tx) * sx)), b = Math.min(0.5, Math.max(0, (y - ty) * sy)), t = (a > 0 ? 0.5 - a : 0.5 + b) * Math.PI / 2;
  return { x: tx + sx * (0.5 - 0.5 * Math.sin(t)), y: ty + sy * (0.5 - 0.5 * Math.cos(t)) };
}
// Výška mostovky (v hladinách) v místě u, v pole mostu m.
const deckLev = (m, u, v) => m.base + deckHeight(m.type, m.i + (m.ax === 'x' ? u : v), m.len, !!m.base) / HSTEP + liftUp(m.x, m.y) * 1.5;   // zvedací most před lodí vyjede nahoru (lift.js)
function hAt(px, py) {
  if (px < 0 || py < 0 || px >= n || py >= nr) return 0; const lv = rampLevel(px, py); if (lv !== null) return lv;   // šikmý násep
  const x = px | 0, y = py | 0, u = px - x, v = py - y, i = (y * n + x) * 4, m = br[i >> 2];
  if (m && Math.abs((m.ax === 'x' ? v : u) - 0.5) < m.half) return deckLev(m, u, v);
  let h = corners[i] * (1 - u) * (1 - v) + corners[i + 1] * u * (1 - v) + corners[i + 2] * u * v + corners[i + 3] * (1 - u) * v;
  const l = mnd[i >> 2]; if (l) for (const o of l) {   // hrbol nad obloukem a svahy podél cesty u vjezdu (jako v pohledu shora)
    const along = o.ax ? u : v, a = 2 * Math.abs((o.ax ? v : u) - 0.5);
    if (o.cut) { const s = o.k > 0 ? along : 1 - along, r = Math.min(1, Math.max(0, (a - 0.86) / 0.1)), t = o.ax ? v : u; h = Math.max(h, o.base + r * s * (o.h[0] + (o.h[1] - o.h[0]) * t) / HSTEP); continue; }
    const s = Math.min(1, (o.k > 0 ? along : 1 - along) / 0.75), top = o.base + CREST / LEV * (1 - a ** 7); h = Math.max(h, h + (top - h) * (1 - s * s * (3 - 2 * s)));
  }
  return h;
}

// Barva bodu terénu s kresbou navíc; obyčejnou trávu, les a vodu počítá rovnou renderTerrain (u, v = poloha uvnitř pole, d = vzdálenost pro mlhu a ubývání detailu).
function colorAt(ix, iy, u, v, d, fog) {
  let r, g, b;
  if (ix < 0 || iy < 0 || ix >= n || iy >= nr) { r = 46; g = 118; b = 180; }
  else {
    const t = state.map[iy][ix], hh = hash(ix, iy), i = (iy * n + ix) * 4, q3 = (iy * n + ix) * 3; r = tint[q3]; g = tint[q3 + 1]; b = tint[q3 + 2];
    if (d < 12 && t !== T.WATER) { const dv = (hash(ix * 8 + (u * 8 | 0), iy * 8 + (v * 8 | 0)) - 0.5) * 14 * (1 - d / 12); r += dv * 0.6; g += dv; b += dv * 0.4; }
    const m = br[i >> 2], mq = m ? Math.abs((m.ax === 'x' ? v : u) - 0.5) : 1, onDeck = mq < 0.36;
    if (onDeck) {   // mostovka: dřevěná prkna, ocelový plech nebo beton, na kraji nosník
      const c = DECK[m.type], al = m.ax === 'x' ? u : v; r = c[0]; g = c[1]; b = c[2];
      if (m.type === 1 && d < 10 && (al * 9) % 1 < 0.12) { r *= 0.7; g *= 0.7; b *= 0.7; }
      if (mq > 0.31) { r *= 0.62; g *= 0.62; b *= 0.62; }
    }
    const bl = state.bld[iy][ix];
    if (isAirport(bl) && state.org[iy][ix]) {   // letiště: stejné rozmístění dráhy, pojezdové dráhy a stání jako v pohledu shora (air.js)
      const L = bl === B.AIRPORT ? LAYOUT.small : LAYOUT.big, X = ix - state.org[iy][ix].x + u, Y = iy - state.org[iy][ix].y + v, w = Math.max(0.03, 0.9 * d / FL), kind = surfaceAt(L, X, Y, w);
      if (kind === 'runway' || kind === 'mark') { if (L.grass) { r = 138; g = 166; b = 92; } else { r = 86; g = 91; b = 98; } if (kind === 'mark') { const q = 1 - 0.8 * Math.min(1, Math.max(0, (d - 9) / 12)); r += (238 - r) * q; g += (238 - g) * q; b += (230 - b) * q; } }
      else if (kind === 'line') { r = 226; g = 184; b = 62; } else if (kind) { if (L.grass) { r = 169; g = 155; b = 120; } else { r = 160; g = 163; b = 165; if (d < 9 && ((X * 2) % 1 < 0.03 || (Y * 2) % 1 < 0.03)) { r = 142; g = 145; b = 148; } } }
    } else if (bl === B.HELIPORT && state.org[iy][ix]) {   // heliport: beton a dva kruhy s písmenem H
      const X = ix - state.org[iy][ix].x + u, Y = iy - state.org[iy][ix].y + v; r = 162; g = 166; b = 166;
      PADS.forEach(([hx, hy]) => { const a = Math.abs(X - hx), q = Math.abs(Y - hy), l = Math.hypot(a, q); if (l < 0.42) { const w = l > 0.375 || a > 0.07 && a < 0.13 && q < 0.17 || a < 0.08 && q < 0.03; r = w ? 240 : 91; g = w ? 240 : 97; b = w ? 232 : 102; } });
    } else if (bl && t !== T.WATER) { const w = season.snow * 0.6; r = 138 + 98 * w; g = 126 + 114 * w; b = 104 + 140 * w; }
    const rm = arms[(iy * n + ix) * 2], dm = arms[(iy * n + ix) * 2 + 1], px = u - 0.5, py = v - 0.5, lod = d < 9 ? 0 : Math.min(1, (d - 9) / 10);
    let road = false;
    if (dm) {   // silnice: šedý pás s přerušovanou čarou
      for (let j = 0; j < 8; j++) if (dm & (1 << j)) {
        const dx = DIRS8[j][0], dy = DIRS8[j][1], len = Math.hypot(dx, dy), ex = dx / len, ey = dy / len, tt = px * ex + py * ey, q = Math.abs(-px * ey + py * ex);
        if (tt >= -0.12 && tt <= len * 0.5 + 0.02 && q < 0.24) { road = true; r = 132 - 6 * lod; g = 130 - 6 * lod; b = 124 - 6 * lod; if (season.snow) { const w = season.snow * (q > 0.19 ? 0.75 : 0.42); r += (226 - r) * w; g += (230 - g) * w; b += (236 - b) * w; } else if (q > 0.205) { r -= 14; g -= 14; b -= 14; }
          if (q < Math.max(0.014, 0.8 * d / FL) && ((tt * 6 + 100) % 1) < 0.5) { const w = 1 - lod * 0.85; r += (230 - r) * w; g += (226 - g) * w; b += (200 - b) * w; } }
      }
    }
    if (road && state.hole[iy][ix]) { const e = Math.hypot(px - 0.02, py + 0.03) * (1 + 0.16 * Math.sin(Math.atan2(py, px) * 5 + hh * 9)), e2 = Math.hypot(px + 0.13, py - 0.12); if (e < 0.125 || e2 < 0.045) { const k = e < 0.085 || e2 < 0.028 ? 0.36 : 0.66; r = r * k; g = g * k * 0.97; b = b * k * 0.92; } }   // výmol: stejné místo jako na mapě
    if (rm) {   // koleje: štěrk, pražce a dvě kolejnice podél každého ramena
      const rw = Math.max(0.024, 1.2 * d / FL);   // kolejnice nikdy tenčí než ~1 pixel, jinak by na dálku blikaly
      let ballast = false, sleeper = false, rail = false, shoulder = false;
      if (curve[iy * n + ix]) {   // zatáčka: čtvrtkružnice kolem rohu mezi rameny
        const kx = 0.5 - px * (rm & 1 ? 1 : -1), ky = 0.5 - py * (rm & 2 ? 1 : -1), q = Math.abs(Math.hypot(kx, ky) - 0.5), tt = Math.atan2(ky, kx) * 0.5;
        ballast = q < 0.23; shoulder = q < 0.31; sleeper = q < 0.19 && (tt * 9 + 100) % 1 < 0.42; rail = Math.abs(q - 0.098) < rw;
      } else for (let j = 0; j < 8; j++) if (rm & (1 << j)) {
        const dx = DIRS8[j][0], dy = DIRS8[j][1], len = Math.hypot(dx, dy), ex = dx / len, ey = dy / len, tt = px * ex + py * ey, q = Math.abs(-px * ey + py * ex);
        if (tt < -0.1 || tt > len * 0.5 + 0.02) continue;
        if (q < 0.23) ballast = true; else if (q < 0.31) shoulder = true;
        if (q < 0.19 && ((tt * 9 + 100) % 1) < 0.42) sleeper = true;
        if (Math.abs(q - 0.098) < rw) rail = true;
      }
      if (road && !m) { ballast = sleeper = shoulder = false; if (Math.abs(rm & 5 ? py : px) < 0.15) { const f = 0.9 + 0.1 * ((((rm & 5 ? px : py) * 11 + 100) % 1) < 0.8); r = 124 * f; g = 104 * f; b = 82 * f; } }   // přejezd: místo štěrku a pražců dřevěné panely ve výšce silnice
      if (shoulder && !ballast) { r *= 0.86; g *= 0.88; b *= 0.8; }
      if (onDeck && mq > 0.2) ballast = false;   // na mostě je štěrk jen úzký pás mezi kraji mostovky
      if (ballast) { const dk = 1 - 0.2 * lod; r = (122 + hh * 10) * dk; g = (116 + hh * 10) * dk; b = (106 + hh * 8) * dk; }
      if (ballast && season.snow) { const w = season.snow * 0.38; r += (232 - r) * w; g += (236 - g) * w; b += (242 - b) * w; }
      if (sleeper) { const w = 1 - lod; r += (76 - r) * w; g += (56 - g) * w; b += (40 - b) * w; }
      if (rail) { const w = 1 - (fly ? 0.85 : 0.35) * lod; r += (196 - r) * w; g += (200 - g) * w; b += (208 - b) * w; }
    }
  }
  r += (FOG[0] - r) * fog; g += (FOG[1] - g) * fog; b += (FOG[2] - b) * fog;
  return pack(clamp8(r), clamp8(g), clamp8(b));
}

// Směr jízdy: k dalšímu bodu cesty, jinak podle natočení vozidla.
function targetYaw() {
  if (offRoad(k)) return headingOf(k);   // hráč zatáčí sám (drive.js)
  const p = k.path && k.path.length ? (k.path.length > 1 ? k.path[1] : k.path[0]) : null;
  if (p) { const dx = p.x - k.x, dy = p.y - k.y; if (Math.hypot(dx, dy) > 0.01) return Math.atan2(dy, dx); }
  return [0, Math.PI / 2, Math.PI, -Math.PI / 2][k.face || 0];
}

function resize() {
  W = innerWidth; H = innerHeight; const dpr = Math.min(window.devicePixelRatio || 1, 2);
  scale = Math.min(W / 844, H / 390); ox = (W - 844 * scale) / 2; oy = H - 390 * scale;
  let x = 0, y = 0; vw = W; vh = H; hz0 = oy + 170 * scale;
  if (fly) { vw = VIEW.w * scale; vh = VIEW.h * scale; x = ox + VIEW.cx * scale - vw / 2; y = oy + VIEW.cy * scale - vh / 2; hz0 = oy + VIEW.hz * scale - y; }   // letadlo: větší plátno kolem okna, které se při náklonu otáčí
  [cvSky, cvWorld].forEach(c => { c.style.cssText = 'position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + vw + 'px;height:' + vh + 'px'; });
  cvSky.width = Math.round(vw * dpr); cvSky.height = Math.round(vh * dpr); cvFrame.width = Math.round(W * dpr); cvFrame.height = Math.round(H * dpr);
  LW = Math.min(Math.round(vw), settings.quality === 'low' ? 320 : settings.quality === 'high' ? 760 : fly ? 520 : 560); LH = Math.round(LW * vh / vw);
  cvWorld.width = LW; cvWorld.height = LH;
  img = new ImageData(LW, LH); buf32 = new Uint32Array(img.data.buffer); ytop = new Int16Array(LW); occ = new Int16Array(DS.length * LW);
  vhz = hz0; HZl = vhz / vh * LH; FL = LW * (fly ? VIEW.fov : FOV_F);
  gS = cvSky.getContext('2d'); gS.setTransform(dpr, 0, 0, dpr, 0, 0);
  gW = cvWorld.getContext('2d'); gF = cvFrame.getContext('2d'); gF.setTransform(dpr, 0, 0, dpr, 0, 0);
}

export function openCab(train) {
  if (!root) {
    root = document.createElement('div'); root.id = 'cab';
    root.style.cssText = 'position:fixed;inset:0;z-index:45;background:#111;display:none;overflow:hidden';
    const mk = () => { const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; root.appendChild(c); return c; };
    cvSky = mk(); cvWorld = mk(); cvFrame = mk();
    const x = document.createElement('button'); x.textContent = '✕ Zavřít'; x.id = 'cabx';
    x.style.cssText = 'position:absolute;top:max(10px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));padding:10px 14px;font-size:16px;border-radius:8px;border:0;background:rgba(0,0,0,.55);color:#fff;z-index:2';
    x.addEventListener('click', closeCab); root.appendChild(x); document.body.appendChild(root); mountDrive(root);
    // rozhlížení na obě strany: tažení prstem / myší, šipky na klávesnici nebo tlačítka ◀ ▶ (po puštění se pohled vrátí dopředu)
    root.style.touchAction = 'none';
    root.addEventListener('pointerdown', e => { if (e.target.tagName === 'BUTTON') return; dragging = true; dragX = e.clientX; dragY = e.clientY; try { root.setPointerCapture(e.pointerId); } catch (_) {} });
    root.addEventListener('pointermove', e => { if (!dragging) return; look = Math.max(-LOOK_MAX, Math.min(LOOK_MAX, look - (e.clientX - dragX) / W * 2.6)); dragX = e.clientX; if (fly) lookV = Math.max(0, Math.min(0.55, lookV + (e.clientY - dragY) / H * -1.2)); dragY = e.clientY; });   // v letadle se tažením nahoru dá podívat i dolů na krajinu
    const endDrag = () => { dragging = false; }; root.addEventListener('pointerup', endDrag); root.addEventListener('pointercancel', endDrag);
    [['◀', -1, 'left:max(10px,env(safe-area-inset-left))'], ['▶', 1, 'right:max(10px,env(safe-area-inset-right))']].forEach(([t, d, pos]) => {
      const bt = document.createElement('button'); bt.textContent = t; bt.className = 'cablook';
      bt.style.cssText = 'position:absolute;' + pos + ';top:45%;width:52px;height:64px;font-size:26px;border-radius:12px;border:0;background:rgba(0,0,0,.45);color:#fff;touch-action:none';
      bt.addEventListener('pointerdown', e => { lookHold = d; try { bt.setPointerCapture(e.pointerId); } catch (_) {} e.stopPropagation(); });
      ['pointerup', 'pointercancel'].forEach(ev => bt.addEventListener(ev, () => { lookHold = 0; })); root.appendChild(bt);
    });
    window.addEventListener('resize', () => { if (open) resize(); });
    window.addEventListener('keydown', e => { if (!open) return; if (e.key === 'Escape') closeCab(); if (e.key === 'ArrowLeft') lookHold = -1; if (e.key === 'ArrowRight') lookHold = 1; });
    window.addEventListener('keyup', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') lookHold = 0; });
  }
  [cvSky, cvWorld].forEach(c => { c.style.transform = ''; }); k = train; pInit = false; look = 0; lookHold = 0; dragging = false; open = true; root.style.display = 'block'; fly = isPlane(k) ? startFlight(k) : null; lookV = 0; LOOK_MAX = fly ? 2.3 : 1.7; if (fly) setRange(settings.quality === 'low' ? 44 : 64, 0.05, 0.0095); else setRange(34); resetPoses(); wasOff = offRoad(k); prepare(); resize(); yaw = fly ? fly.yaw : targetYaw(); warmTrees({ rx: -Math.sin(yaw), ry: Math.cos(yaw) }); t0 = performance.now(); last = 0;
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); openDrive(k);
}
export function closeCab() { open = false; closeDrive(); if (root) root.style.display = 'none'; cancelAnimationFrame(raf); state.redraw = true; }

const fogOf = d => { const t = Math.min(1, d / maxD); return t * t * (fly ? 0.97 : 0.7); };
const mix = (c, d) => { const f = fogOf(d); return 'rgb(' + clamp8(c[0] + (FOG[0] - c[0]) * f) + ',' + clamp8(c[1] + (FOG[1] - c[1]) * f) + ',' + clamp8(c[2] + (FOG[2] - c[2]) * f) + ')'; };

function frame(ts) {
  if (!open) return;
  raf = requestAnimationFrame(frame);
  if (!state.trucks.includes(k)) { closeCab(); return; }
  if (ts - last < 33) return; driveFrame(ox, oy, scale);
  const dt = Math.min(0.1, (ts - (last || ts - 33)) / 1000); last = ts; const t1 = performance.now();
  if (fly) { flightFrame(ts, dt, t1); return; }
  let da = targetYaw() - yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); yaw += da * (1 - Math.exp(-dt * (offRoad(k) ? 9 : 2.5))); steer += ((k.drive && k.drive.free ? k.drive.wh * 2.2 : Math.max(-1, Math.min(1, da * 3))) - steer) * (1 - Math.exp(-dt * 6));
  if (lookHold) look = Math.max(-LOOK_MAX, Math.min(LOOK_MAX, look + lookHold * 1.9 * dt)); else if (!dragging) look *= Math.exp(-dt * 3.2);   // po puštění se pohled vrátí dopředu
  const vyaw = yaw + look, fx = Math.cos(vyaw), fy = Math.sin(vyaw), rx = -fy, ry = fx;
  if (!pInit || Math.hypot(k.x - px0, k.y - py0) > 3) { px0 = k.x; py0 = k.y; pInit = true; }
  else { const a = 1 - Math.exp(-dt * 9), w = isTrain(k) ? warpCurve(k.x, k.y) : k; px0 += (w.x - px0) * a; py0 += (w.y - py0) * a; }   // simulace posouvá vlak po krocích; kamera jede plynule
  const gx = Math.cos(yaw), gy = Math.sin(yaw), road = !isTrain(k), off = offRoad(k), lane = road && !off ? 0.15 : 0;
  if (off !== wasOff) { const s = off ? 0.15 : -0.15; px0 -= gy * s; py0 += gx * s; wasOff = off; }   // mimo trasu je poloha auta přesná, na trase je to střed silnice: obraz při přepnutí neposkočí
  const cx = px0 + 0.5 + gx * (road ? 0.1 : 0.2) - gy * lane, cy = py0 + 0.5 + gy * (road ? 0.1 : 0.2) + gx * lane, spd = k.out ? (k.v || 0) : 0;
  tun = tunnelAhead(cx, cy, gx, gy, LEV);
  bob += spd * 420 * dt; const eye = (tun && tun.inside ? tun.base : hAt(cx, cy) * LEV) + (road ? (isBus(k) ? 0.165 : 0.16) : EYE) + Math.sin(bob) * 0.004 * Math.min(1, spd * 10) - (k.sink ? 0.13 * k.sink.n / SINK_STEPS : 0);
  syncSeason(); now = ts / 1000; drawSky(now, vyaw);
  cam = { cx, cy, eye, fx, fy, rx, ry, FL, HZ: HZl, W: LW, half: LW / 2 / FL, mix };
  collect(cx, cy, dt); const list = order(), out = tun && !tun.inside, along = q => ((q.wx ?? q.x) - cx) * tun.dx + ((q.wy ?? q.y) - cy) * tun.dy;
  const hole = out && tun.dIn < 11 ? exitHole(eye) : null;   // kde je na obrazovce výjezd tunelu, do kterého se díváme zvenku
  if (hole) { const b0 = buf32, i0 = img, y0 = ytop, o0 = occ; far2 = far2 && far2.img.width === LW && far2.img.height === LH ? far2 : { img: new ImageData(LW, LH), ytop: new Int16Array(LW), occ: new Int16Array(DS.length * LW), cv: Object.assign(document.createElement('canvas'), { width: LW, height: LH }) };
    img = far2.img; buf32 = far2.buf || (far2.buf = new Uint32Array(img.data.buffer)); ytop = far2.ytop; occ = far2.occ; renderTerrain(cx, cy, fx, fy, rx, ry, eye, tun.dOut, hole.c0, hole.c1); far2.cv.getContext('2d').putImageData(img, 0, 0, hole.c0, 0, hole.c1 - hole.c0 + 1, LH); img = i0; buf32 = b0; ytop = y0; occ = o0; }
  renderTerrain(cx, cy, fx, fy, rx, ry, eye, tun && tun.inside ? tun.dOut : -1, 0, LW - 1);
  gW.putImageData(img, 0, 0);
  if (!out) drawList(list); else drawList(list.filter(q => along(q) >= tun.dIn));   // co je za rovinou portálu, patří za tunel
  if (tun) {
    if (hole) { gW.save(); gW.beginPath(); hole.pts.forEach(([x, y], i) => i ? gW.lineTo(x, y) : gW.moveTo(x, y)); gW.clip(); gW.clearRect(0, 0, LW, LH); gW.drawImage(far2.cv, 0, 0); const o0 = occ; occ = far2.occ; drawList(list.filter(q => along(q) >= tun.dOut)); occ = o0; gW.restore(); }   // výjezdem je vidět krajina, trať, most i stavby za kopcem
    drawTunnel(eye, vyaw); boxes.filter(b => b.inTun).sort((a, b) => b.d - a.d).forEach(o => o.draw(o));
    if (out) drawList(list.filter(q => along(q) < tun.dIn));   // most, stromy a vozidla před portálem jsou až před ním
  }
  if (!tun || !tun.inside) rain(spd);
  drawFrame(now, spd); if (k.sink) drawSink(k.sink.n);
  cabCost = performance.now() - t1;
}

// Snímek kabiny letadla: kamera podle letu (cabplane.js), náklon otáčí plátno s nebem a krajinou, stoupání posouvá obzor.
function flightFrame(ts, dt, t1) {
  stepFlight(fly, k, dt, groundUnder); now = ts / 1000; tun = null; yaw = fly.yaw;
  if (lookHold) look = Math.max(-LOOK_MAX, Math.min(LOOK_MAX, look + lookHold * 1.9 * dt)); else if (!dragging) look *= Math.exp(-dt * 3.2);
  if (!dragging) lookV *= Math.exp(-dt * 1.6);
  const v = yaw + look, fx = Math.cos(v), fy = Math.sin(v), roll = fly.roll * Math.cos(look), pitch = fly.pitch * Math.cos(look) - fly.roll * Math.sin(look) - lookV, cx = fly.x + 0.5 + Math.cos(yaw) * 0.3, cy = fly.y + 0.5 + Math.sin(yaw) * 0.3;
  vhz = hz0 + Math.tan(pitch) * FL * vw / LW; HZl = vhz / vh * LH;
  cam = { cx, cy, eye: fly.eye, fx, fy, rx: -fy, ry: fx, FL, HZ: HZl, W: LW, half: LW / 2 / FL, mix };
  const tf = 'rotate(' + (-roll * 57.2958).toFixed(2) + 'deg)'; cvSky.style.transform = tf; cvWorld.style.transform = tf;
  syncSeason(); drawSky(now, v); renderTerrain(cx, cy, fx, fy, -fy, fx, fly.eye); gW.putImageData(img, 0, 0); drawObjects(cx, cy, dt); rain(0.07);
  const g = gF; g.clearRect(0, 0, W, H); g.save(); g.translate(ox, oy); g.scale(scale, scale); drawCockpit(g, k, fly, look, ox / scale + 1, -oy / scale); planeLabel(g, k, fly); g.restore();
  cabCost = performance.now() - t1;
}

// Déšť a sněžení před kabinou (ne v tunelu a ne ve velké výšce).
const rain = spd => { if (!fly || fly.z < 4) drawWeather(gW, gW.canvas.width, gW.canvas.height, Math.max(0.7, gW.canvas.width / vw), settings.quality === 'low', Math.min(1, spd / 0.07)); };
function drawSky(time, yaw) {
  const wx = weatherShown(), grey = Math.min(1, Math.max(wx.rain, wx.snow) * 1.2), over = (a, b) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * grey)).join(',') + ')';   // pod mrakem je obloha šedá
  const g = gS, hz = vhz, W = vw, H = vh, high = fly ? Math.min(1, fly.z / 3) : 0, grad = g.createLinearGradient(0, 0, 0, hz); grad.addColorStop(0, over([111, 168, 216], [126, 138, 150])); grad.addColorStop(1, over([207, 230, 242], [196, 206, 214]));
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  if (fly) { g.fillStyle = 'rgb(' + FOG + ')'; g.fillRect(0, hz - 1, W, H); }   // pod obzorem opar, do kterého krajina přechází
  const fpx = FL * W / LW;
  const hill = (col, base, amp, f, ph) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, hz + 2);
    for (let x = 0; x <= W; x += 6) { const a = yaw + Math.atan((x - W / 2) / fpx); g.lineTo(x, hz - (base + amp * Math.sin(a * f + ph) + amp * 0.5 * Math.sin(a * f * 2.3 + ph * 2)) * scale); }
    g.lineTo(W, hz + 2); g.fill(); };
  if (high < 1) { g.globalAlpha = 1 - high * 0.35; const q = 1 - high * 0.75; hill(snowOn('#7f9fb0', 0.45), 34 * q, 16 * q, 5, 1); hill(snowOn(inSeason() ? (fly ? '#87a8a0' : '#5f8a62') : season.leaf === 'bare' ? '#7d7a66' : '#8a8452', 0.6), 14 * q, 9 * q, 9, 3); g.globalAlpha = 1; } else hill('#a9c2cf', 8, 5, 5, 1);
  if (fly) { const q = g.createLinearGradient(0, hz - 26 * scale, 0, hz); q.addColorStop(0, 'rgba(' + FOG + ',0)'); q.addColorStop(1, 'rgb(' + FOG + ')'); g.fillStyle = q; g.fillRect(0, hz - 26 * scale, W, 26 * scale); g.fillStyle = 'rgb(' + FOG + ')'; g.fillRect(0, hz - 1, W, 5); }
  g.fillStyle = over([255, 255, 255], [168, 176, 186]); g.globalAlpha = 0.85;
  [[0.3, 50, 60], [1.4, 34, 46], [2.6, 58, 70], [4.0, 38, 52], [5.3, 46, 60]].forEach(([a, y, r]) => {
    const x = W / 2 + (((a - yaw) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) * fpx + time * 3;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + i * r * 0.5 * scale, (y + (i % 2) * 5) * scale, r * 0.6 * scale, r * 0.28 * scale, 0, 0, 7); g.fill(); }
  });
  g.globalAlpha = 1;
}

// Kam na obrazovce padne výjezd tunelu (obrys klenby na jeho konci), nebo null, když vidět není.
function exitHole(eye) {
  const f = tun.dOut, pts = [], ex = tun.dx * f, ey = tun.dy * f, nx = -tun.dy, ny = tun.dx; let c0 = LW, c1 = -1;
  for (let i = -1; i <= 13; i++) { const a = Math.PI * Math.max(0, Math.min(12, i)) / 12, l = -0.45 * Math.cos(a), z = i < 0 || i > 12 ? -0.02 : 0.3 + 0.29 * Math.sin(a), wx = ex + nx * (l - tun.side), wy = ey + ny * (l - tun.side), d = wx * cam.fx + wy * cam.fy; if (d < 0.2) return null;
    const sx = LW / 2 + (wx * cam.rx + wy * cam.ry) / d * FL, sy = HZl + (eye - tun.end - z) / d * FL; pts.push([sx, sy]); c0 = Math.min(c0, sx); c1 = Math.max(c1, sx); }
  c0 = Math.max(0, Math.floor(c0) - 1); c1 = Math.min(LW - 1, Math.ceil(c1) + 1); return c1 > c0 ? { pts, c0, c1 } : null;
}
// skip > 0: kreslí se až krajina za výjezdem tunelu (v této vzdálenosti po jeho ose); c0 až c1 = sloupce obrazu.
function renderTerrain(cx, cy, fx, fy, rx, ry, eye, skip = -1, c0 = 0, c1 = LW - 1) {
  buf32.fill(0); ytop.fill(LH);
  const half = LW / 2, W1 = LW, wat = [46, 118, 180], flowers = inSeason() && !season.level, gs = 1 - season.snow * 0.65;
  let i0 = 0; const below = LH - HZl; if (fly) while (i0 < DS.length - 1 && (eye - hTop - 0.35) * FL / DS[i0] > below) i0++;   // z výšky: co je pod spodním okrajem obrazu, se nepočítá
  if (i0) occ.fill(LH, 0, i0 * LW);
  for (let i = i0; i < DS.length; i++) {
    const d = DS[i], ex = rx * d / FL, ey = ry * d / FL, kz = FL / d, fog = fogOf(d), nf = 1 - fog, f0 = FOG[0] * fog, f1 = FOG[1] * fog, f2 = FOG[2] * fog, grain = d < 12 ? 14 * (1 - d / 12) : 0, tufts = d > 2 && d < 8;
    occ.set(ytop, i * LW);
    let px = cx + fx * d + ex * (0.5 - half + c0) - ex, py = cy + fy * d + ey * (0.5 - half + c0) - ey;
    for (let c = c0; c <= c1; c++) {
      px += ex; py += ey;
      const yt = ytop[c]; if (yt <= 0) continue;
      if (skip > 0 && (px - cx) * tun.dx + (py - cy) * tun.dy < skip) continue;
      const ix = Math.floor(px), iy = Math.floor(py), inn = ix >= 0 && iy >= 0 && ix < n && iy < nr, t = inn ? iy * n + ix : 0, u = px - ix, v = py - iy; let h = 0;
      if (inn) { if (hasBr[t]) h = hAt(px, py); else { const q = t * 4, a = corners[q] + (corners[q + 1] - corners[q]) * u, b = corners[q + 3] + (corners[q + 2] - corners[q + 3]) * u; h = a + (b - a) * v; } }
      const ys = HZl + (eye - h * LEV) * kz, y0 = ys > 0 ? Math.ceil(ys) : 0;
      if (y0 >= yt) continue;
      let col; const so = inn ? sort[t] : 0;
      if (so === 2) col = colorAt(ix, iy, u, v, d, fog);
      else {
        let r, g, b; if (inn) { const q = t * 3; r = tint[q]; g = tint[q + 1]; b = tint[q + 2]; } else { r = wat[0]; g = wat[1]; b = wat[2]; }
        if (so && grain) {   // drobná kresba trávy (hrubší skvrnky a kytičky; jemnější by při jízdě blikaly), s dálkou plynule mizí
          const fh = hash(ix * 8 + (u * 8 | 0), iy * 8 + (v * 8 | 0)), dv = (fh - 0.5) * grain * gs; r += dv * 0.6; g += dv; b += dv * 0.4;
          if (flowers && fh > 0.992 && tufts) { const y2 = fh > 0.996; r = y2 ? 246 : 244; g = y2 ? 214 : 240; b = y2 ? 70 : 236; }
        }
        col = -16777216 | (b * nf + f2) << 16 | (g * nf + f1) << 8 | (r * nf + f0);
      }
      for (let y = y0, p = y0 * W1 + c; y < yt; y++, p += W1) buf32[p] = col;
      ytop[c] = y0;
    }
  }
}

// Tunel se kreslí do vlastního obrazu přes krajinu; ven je vidět jen otvorem.
function drawTunnel(eye, vyaw) {
  const q = settings.quality === 'high' ? 1 : 2, w = Math.ceil(LW / q), h = Math.ceil(LH / q);   // v běžné kvalitě poloviční rozlišení (tunel je tmavý, rozdíl skoro není vidět a telefon to stíhá)
  if (!tImg || tImg.width !== w || tImg.height !== h) { tImg = new ImageData(w, h); tBuf = new Uint32Array(tImg.data.buffer); tCv = document.createElement('canvas'); tCv.width = w; tCv.height = h; }
  tBuf.fill(0);
  let si = 0; while (si < DS.length - 1 && DS[si + 1] < tun.dIn) si++;
  castTunnel(tBuf, w, h, HZl / q, FL / q, tun, Math.atan2(Math.sin(vyaw - Math.atan2(tun.dy, tun.dx)), Math.cos(vyaw - Math.atan2(tun.dy, tun.dx))), eye - tun.base, c => tun.dIn < 0.4 ? h : occ[si * LW + Math.min(LW - 1, c * q)] / q);
  tCv.getContext('2d').putImageData(tImg, 0, 0); gW.drawImage(tCv, 0, 0, w * q, h * q);
}
// Čáry v prostoru (konstrukce mostu, závory): a, b = [x, y, výška]; část za kabinou se odřízne.
const view = (x, y, h) => { const { cx, cy, eye, fx, fy, rx, ry } = cam; return [(x - cx) * fx + (y - cy) * fy, (x - cx) * rx + (y - cy) * ry, h - eye]; }, NEAR = 0.12;
function seg(a, b, w, col) {
  const g = gW; let p = view(...a), q = view(...b); if (p[0] < NEAR && q[0] < NEAR) return;
  if (p[0] < NEAR || q[0] < NEAR) { if (p[0] > q[0]) [p, q] = [q, p]; const t = (NEAR - p[0]) / (q[0] - p[0]); p = p.map((v, i) => v + (q[i] - v) * t); }
  const S = v => [LW / 2 + v[1] / v[0] * FL, HZl - v[2] / v[0] * FL], P = S(p), Q = S(q), wp = Math.max(0.7, w * FL / p[0]), wq = Math.max(0.7, w * FL / q[0]);
  const nx = -(Q[1] - P[1]), ny = Q[0] - P[0], l = Math.hypot(nx, ny) || 1, ux = nx / l / 2, uy = ny / l / 2;
  g.fillStyle = mix(col, Math.min(p[0], q[0])); g.beginPath(); g.moveTo(P[0] + ux * wp, P[1] + uy * wp); g.lineTo(Q[0] + ux * wq, Q[1] + uy * wq); g.lineTo(Q[0] - ux * wq, Q[1] - uy * wq); g.lineTo(P[0] - ux * wp, P[1] - uy * wp); g.fill();
}
// Nakreslí předmět z čar kolem bodu (x, y) s poloměrem r a výškami h0 až h1; co je za bližším kopcem, se ořízne podle obrysu terénu před ním.
function behindHills(x, y, r, h0, h1, draw) {
  const d = view(x, y, 0), d0 = d[0] - r; if (d0 < 0.3) { draw(); return; }
  const a = Math.max(0, Math.floor(LW / 2 + (d[1] - r) / (d[1] < r ? d0 : d[0] + r) * FL)), b = Math.min(LW - 1, Math.ceil(LW / 2 + (d[1] + r) / (d[1] > -r ? d0 : d[0] + r) * FL)); if (a > b) return;
  const y0 = HZl - (h1 - cam.eye) / (h1 > cam.eye ? d0 : d[0] + r) * FL, y1 = HZl - (h0 - cam.eye) / (h0 > cam.eye ? d[0] + r : d0) * FL, row = stepAt(d0) * LW; let hid = false, all = true;
  for (let c = a; c <= b; c++) { if (occ[row + c] < y1) hid = true; if (occ[row + c] > y0) all = false; }
  if (hid && all) return; if (!hid) { draw(); return; }
  const g = gW, st = Math.max(1, Math.ceil((b - a) / 40)); g.save(); g.beginPath(); g.moveTo(a, -LH);
  for (let c = a; ; c += st) { const q = Math.min(b, c), oc = occ[row + q]; g.lineTo(q, oc >= LH ? 2 * LH : oc); if (q === b) break; }
  g.lineTo(b, -LH); g.clip(); draw(); g.restore();
}
// Konstrukce mostu na jednom poli (popis v bridgeart.js, stejný jako v pohledu shora). side = −1 / 1 kreslí jednu stranu, 0 příčníky nad mostem.
function drawBridge(m, side) {
  const dk = t => deckLev(m, t, t) * LEV, at = (t, l, h) => m.ax === 'x' ? [m.x + t, m.y + 0.5 + l, h] : [m.x + 0.5 + l, m.y + t, h], p = bridgeParts(m.type, m.i, m.len), s = side || 1, h = dk(0.5);
  behindHills(m.x + 0.5, m.y + 0.5, 0.62, Math.min(dk(0), dk(1)), h + (m.type === 1 ? 0.2 : m.type === 2 ? 0.7 : 1.6), () => (side ? p.side : p.over).forEach(q => seg(at(q[0], q[1] * s, dk(q[3]) + q[2]), at(q[4], q[5] * s, dk(q[7]) + q[6]), q[8], q[9])));
}
// Závory přejezdu: stejné rozmístění jako v pohledu shora (drawGates v renderer.js). k = −1 / 1 strana kolejí.
const crossSide = (x, y, k) => { const ax = crossingRailAxis(x, y), rx = ax === 'x' ? 0 : k, ry = ax === 'x' ? k : 0, g = gateSide(x, y); return isCrossing(x + rx, y + ry) && crossingRailAxis(x + rx, y + ry) === ax ? null : { ax, px: x + 0.5 + rx * 0.36 - (ax === 'x' ? 0.4 * g : 0), py: y + 0.5 + ry * 0.36 - (ax === 'x' ? 0 : 0.4 * g) }; };
function drawGate(o) {
  const { px, py, ax } = o.g, z = hAt(px, py) * LEV, bad = gateBroken(o.gx, o.gy), p = bad ? 0 : gateDown(o.gx, o.gy), a = (1 - p) * 1.4, L = 0.8, bz = z + 0.095, g = gateSide(o.gx, o.gy), tx = ax === 'x' ? g : 0, ty = ax === 'x' ? 0 : g;
  const at = s => [px + tx * s * Math.cos(a), py + ty * s * Math.cos(a), bz + s * Math.sin(a)], up = h => [px, py, z + h], red = [211, 48, 42], white = [244, 242, 234];
  behindHills(px + tx * 0.35, py + ty * 0.35, 0.5, z, z + 0.95, () => {
    seg(up(0), up(0.29), 0.018, [138, 143, 150]); seg(up(0), up(0.13), 0.05, [216, 216, 210]); seg(at(0), at(-0.13), 0.04, [58, 63, 70]);
    if (bad) for (let i = 0; i < 5; i++) { const lay = s => [px + tx * (0.2 + s * 0.45), py + ty * (0.2 + s * 0.45), z + 0.02 + 0.05 * (1 - s)]; seg(lay(i / 5), lay((i + 1) / 5), 0.022, i % 2 ? white : red); }   // zlomené břevno leží na zemi
    for (let i = 0; i < (bad ? 2 : 8); i++) seg(at(L * i / 8), at(L * (i + 1) / 8), 0.022, i % 2 ? white : red);
    [[-1, white], [1, red]].forEach(([s, c]) => seg([px - tx * 0.07, py - ty * 0.07, z + 0.27 - 0.035 * s], [px + tx * 0.07, py + ty * 0.07, z + 0.27 + 0.035 * s], 0.018, c));   // výstražný kříž
    const on = p > 0.02 && Math.floor(now * 2) % 2; [-1, 1].forEach(s => seg([px + tx * 0.035 * s, py + ty * 0.035 * s, z + 0.185], [px + tx * 0.035 * s, py + ty * 0.035 * s, z + 0.21], 0.026, p > 0.02 && (on ? s > 0 : s < 0) ? [255, 60, 40] : [70, 24, 22]));   // dvě střídavě blikající světla
  });
}

// ---- předměty u trati ----
const INDS = [['lumber', B.LUMBER], ['sawmill', B.SAWMILL], ['coal', B.COAL], ['power', B.POWER], ['quarry', B.QUARRY], ['brick', B.BRICK], ['farm', B.FARM], ['mill', B.MILL], ['well', B.WELL], ['tower', B.TOWER], ['iron', B.IRON], ['smelter', B.SMELTER], ['factory', B.FACTORY], ['hopyard', B.HOPYARD], ['brewery', B.BREWERY], ['vineyard', B.VINEYARD], ['sandpit', B.SANDPIT], ['border', B.BORDER], ['nuclear', B.NUCLEAR]];
const TREE_R = 18;   // kam až se kreslí jednotlivé stromy (dál je les jen barva krajiny)
let points = [], boxes = [], now = 0;

// Bodové předměty (stromy, keře, kameny, zábradlí mostů).
function addPoint(wx, wy, near, o) {
  const dx = wx - cam.cx, dy = wy - cam.cy, d = dx * cam.fx + dy * cam.fy;
  if (tun && tun.inside && dx * tun.dx + dy * tun.dy < tun.dOut) return;   // z tunelu je vidět jen krajina za výjezdem
  if (d < near || d > maxD) return; const s = dx * cam.rx + dy * cam.ry; if (Math.abs(s) > d * cam.half + 1) return;
  o.d = d; o.s = s; o.wx = wx; o.wy = wy; points.push(o);
}
// Prostorové předměty (domy, podniky, vozidla): půdorys v osách c, s; o = { ha, hl, H, ll } a kreslicí funkce.
function addBox(x, y, h, ang, o) {
  const c = Math.cos(ang), s = Math.sin(ang), dx = x - cam.cx, dy = y - cam.cy, d = dx * cam.fx + dy * cam.fy, sd = dx * cam.rx + dy * cam.ry;
  const da = Math.abs(c * cam.fx + s * cam.fy) * o.ha, dl = Math.abs(-s * cam.fx + c * cam.fy) * o.hl, r = da + dl, w = Math.abs(c * cam.rx + s * cam.ry) * o.ha + Math.abs(-s * cam.rx + c * cam.ry) * o.hl;
  if (d + r < 0.08 || d - r > maxD || Math.abs(sd) - w > (d + r) * cam.half) return;
  if (tun && tun.inside && !o.inTun && dx * tun.dx + dy * tun.dy < tun.dOut) return;
  Object.assign(o, { x, y, h, c, s, d, d0: Math.max(0.08, d - r), d1: d + r, ca: -dx * c - dy * s, cl: dx * s - dy * c }); boxes.push(o);
  o.sx0 = LW / 2 + Math.min((sd - w) / o.d0, (sd - w) / Math.max(o.d0, o.d1)) * FL; o.sx1 = LW / 2 + Math.max((sd + w) / o.d0, (sd + w) / Math.max(o.d0, o.d1)) * FL;
}
// Je bod (x, y) z pohledu kabiny před kvádrem b? (podle roviny stěny, která je odděluje)
function inFront(x, y, b) {
  const dx = x - b.x, dy = y - b.y, a = dx * b.c + dy * b.s, l = -dx * b.s + dy * b.c, l0 = b.l0 ?? -b.hl, l1 = b.l1 ?? b.hl;
  const vl = l > l1 ? b.cl > l1 : l < l0 ? b.cl < l0 : null, va = a > b.ha ? b.ca > b.ha : a < -b.ha ? b.ca < -b.ha : null;
  if (vl === null && va === null) return true; if (vl === null || va === null || vl === va) return vl ?? va;
  return cells(x, y) < cells(b.x, b.y);   // předměty se nepřekrývají; pořadí musí být jednoznačné, jinak by se do sebe zapletly i ostatní domy
}
// Vzdálenost od kabiny po polích (|dx| + |dy|): co stojí na poli s menším číslem, nemůže být zakryté polem s větším. Podle ní se řadí domy.
const cells = (x, y) => Math.abs(Math.floor(x) - Math.floor(cam.cx)) + Math.abs(Math.floor(y) - Math.floor(cam.cy));
// Kreslí se q až po kvádru b? null = nerozhodne pole, ale stěny kvádru.
const cellOrder = (q, b) => { if (!b.cell || q.car || q.kind === 'bridge' || (q.ha !== undefined && !q.cell)) return null; const n = cells(q.wx ?? q.x, q.wy ?? q.y) - cells(b.x, b.y); return n ? n < 0 : null; };
const model = (o, m) => drawModel(gW, cam, m, o, o);
const groundUnder = (x, y) => hAt(x, y) * LEV;
function collect(cx, cy, dt) {
  points = []; boxes = [];
  const inside = tun && tun.inside, R = Math.ceil(maxD) + 2, x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(n - 1, Math.ceil(cx + R)), y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(nr - 1, Math.ceil(cy + R)), { fx, fy, rx, ry, half } = cam;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const ddx = x + 0.5 - cx, ddy = y + 0.5 - cy, dd = ddx * fx + ddy * fy; if (dd < -1 || dd > maxD || Math.abs(ddx * rx + ddy * ry) > (dd + 1) * half + 1) continue;
    const t = state.map[y][x], bl = state.bld[y][x], hs = state.house[y][x], m = br[y * n + x];
    if (m) { if (dd < 18) { const lc = m.ax === 'x' ? cy - y - 0.5 : cx - x - 0.5; [-1, 0, 1].forEach(sd => addPoint(x + 0.5, y + 0.5, -1, { kind: 'bridge', m, sd, off: sd === 0 || lc * sd > 0.35 ? -0.7 : 0.7 })); } }   // strana mostu dál od kabiny se kreslí před vozidly na mostě, bližší po nich
    else if (dd < 18 && isCrossing(x, y)) [-1, 1].forEach(q => { const w = crossSide(x, y, q); if (w) addPoint(w.px + (w.ax === 'x' ? 0.35 : 0), w.py + (w.ax === 'x' ? 0 : 0.35), -1, { kind: 'gate', g: w, gx: x, gy: y }); });
    else if (hs && bl === B.HOUSE) {
      const c = (y * n + x) * 4, hi = Math.max(corners[c], corners[c + 1], corners[c + 2], corners[c + 3]), lo = Math.min(corners[c], corners[c + 1], corners[c + 2], corners[c + 3]), v = Math.floor(hash(x, y) * 97), md = houseModel(hs % 8, v % 3);
      addBox(x + 0.5, y + 0.5, hi * LEV, (v % 4) * Math.PI / 2, { cell: true, ha: md.ha, hl: md.hl, H: md.H, draw: o => { if (hi > lo) model({ ...o, c: 1, s: 0 }, plinth((hi - lo) * LEV)); model(o, md); if (o.d < 16 && v % 3 && md.chimney) puffs(gW, cam, pointOf(o, ...md.chimney), now + v, { n: 3, rate: 0.35, wx: 0.5, wy: 0.2, a: 0.4 }); } });
    }
    else if (t === T.FOREST && !bl && !state.road[y][x] && !state.rail[y][x]) { const hh = hash(x, y), h2 = hash(y, x), far = fly ? 28 : TREE_R; if (dd < far) addPoint(x + 0.2 + 0.6 * h2, y + 0.2 + 0.6 * hh, 0.8, { kind: speciesOf(hh, hash(x + 71, y + 13), hash((x >> 2) + 5, (y >> 2) + 9), corners[(y * n + x) * 4]), h: h2, sc: 0.76 + 0.5 * hash(x + 31, y * 3), far }); }
    else if (t === T.GRASS && !bl && !state.road[y][x] && !state.rail[y][x]) { const hh = hash(x * 3 + 1, y * 5 + 2); const far = fly ? 24 : 16; if (hh < 0.06 && dd < far) addPoint(x + 0.15 + 0.7 * hash(y + 9, x), y + 0.15 + 0.7 * hash(x + 4, y), 1.2, { kind: hh < 0.015 ? 'kámen' : 'keř', h: hh * 16, sc: 0.35 + 0.45 * hash(x + 3, y + 8), far }); }
  }
  mouths.forEach(m => { if (tun && m.ix === tun.mx && m.iy === tun.my && (m.ax ? m.k * tun.dx : m.k * tun.dy) > 0) return;   // vjezd před kabinou kreslí castTunnel
    const e = (m.ax ? m.x : m.y) + (m.k > 0 ? 1 : 0), wx = m.ax ? e : m.x + 0.5, wy = m.ax ? m.y + 0.5 : e; if (((m.ax ? cx : cy) - e) * m.k < -0.1 && Math.hypot(wx - cx, wy - cy) < 22) addPoint(wx, wy, 0.6, { kind: 'portal', m, e, off: 0.05 }); });   // čela ostatních tunelů
  INDS.forEach(([key, code]) => (state.inds[key] || []).forEach(m => { const z = SIZE[code] / 2, md = industryModel(code, code === B.NUCLEAR ? cabLook(m) : plantLv(code, m)); addBox(m.x + z, m.y + z, hAt(m.x + z, m.y + z) * LEV, 0, { ha: md.ha, hl: md.hl, H: md.H, draw: o => { model(o, md); (md.stacks || []).forEach((q, i) => puffs(gW, cam, pointOf(o, q[0], q[1], q[2]), now + i, { n: 5, rate: 0.3, wx: 1.2, wy: 0.5, up: 1.1, size: q[3] || 1.6, a: 0.45 })); } }); }));
  for (const q of [state.firm.hq, ...rivalHqs()]) if (q) { const md = hqModel(hqKey(q)); addBox(q.x + 1, q.y + 1, hAt(q.x + 1, q.y + 1) * LEV, 0, { ha: md.ha, hl: md.hl, H: md.H, draw: o => model(o, md) }); }   // sídlo firmy
  state.stations.forEach(st => {
    if (st.heli) { const h = hAt(st.x + 1, st.y + 1) * LEV; heliportParts().forEach(([ax, ay, md, ang]) => addBox(st.x + ax, st.y + ay, h, ang, { ha: md.ha, hl: md.hl, H: md.H, draw: o => model(o, md) })); return; }
    if (st.port) { const h = hAt(st.x + 1, st.y + 1) * LEV; portParts(st).forEach(([ax, ay, ang, md, flat]) => { if (!flat) addBox(ax, ay, h, ang, { ha: md.ha, hl: md.hl, H: md.H, draw: o => model(o, md) }); }); return; }
    if (st.air) { const h = hAt(st.x + 2, st.y + 2) * LEV; airportParts(!!st.big).forEach(([ax, ay, md, ang]) => addBox(st.x + ax, st.y + ay, h, ang || 0, { ha: md.ha, hl: md.hl, H: md.H, draw: o => model(o, md) })); return; }
    if (st.rail) { const len = st.len || 1, yx = st.axis === 'y', md = platformModel(len); for (let i = 0; i < (st.tracks || 1); i++) addBox(yx ? st.x + i + 0.5 : st.x + len / 2, yx ? st.y + len / 2 : st.y + i + 0.5, hAt(st.x + 0.5, st.y + 0.5) * LEV, yx ? Math.PI / 2 : 0, { ha: md.ha, hl: md.hl, l0: md.l0, l1: md.l1, H: md.H, draw: o => model(o, md) }); }
    else { const md = stopModel(!!st.pax || st.kind === 'pax'), ax = st.axis === 'y' ? Math.PI / 2 : 0; addBox(st.x + 0.5, st.y + 0.5, hAt(st.x + 0.5, st.y + 0.5) * LEV, ax, { cell: true, ha: md.ha, hl: md.hl, l0: md.l0, l1: md.l1, H: md.H, draw: o => model(o, md) }); }
  });
  state.renew.forEach(r => { const z = SIZE[RENEW[r.kind].code] / 2, md = renewModel(r.kind, now * (0.5 + 3 * windNow()) + r.x); addBox(r.x + z, r.y + z, hAt(r.x + z, r.y + z) * LEV, r.kind === 'wind' ? 0.6 : 0, { ha: md.ha, hl: md.hl, H: md.H, draw: o => model(o, md) }); });
  state.depots.forEach(d => { if (d.air || d.heli || d.port) return; const md = depotModel(!!d.rail, undefined, d.long), f = DOORS[d.face >= 0 ? d.face : 1]; addBox(d.x + 0.5, d.y + 0.5, hAt(d.x + 0.5, d.y + 0.5) * LEV, Math.atan2(f[1], f[0]), { cell: true, ha: md.ha, hl: md.hl, H: md.H, draw: o => model(o, md) }); });
  // vozidla: jen ta, která mohou být vidět
  const far = maxD + 24;
  const cars = [];
  state.trucks.forEach(v => {
    if (v.ship && v.out && Math.abs(v.x - cx) < far && Math.abs(v.y - cy) < far) { const md = boatModel(v); addBox(v.x + 0.5 + (v.ox || 0), v.y + 0.5 + (v.oy || 0), md.deep / TILE_M, v.hd || 0, { ha: md.ha, hl: md.hl, H: md.H, draw: o => model(o, md) }); return; }   // loď (ship3d.js)
    if (!v.out || v.ship || Math.abs(v.x - cx) > far || Math.abs(v.y - cy) > far || (v === k && (!isTrain(v) || v.rev))) return;
    posesOf(v, dt, warpCurve).forEach(q => { if (v !== k || q.i) cars.push(q); });   // vlastní vlak: za okny v zatáčce jsou vidět jeho vagóny
  });
  forgetGone();
  cars.forEach(q => {
    const c = Math.cos(q.ang), s = Math.sin(q.ang), b = q.len * 0.36, md = modelOfCar(q.k, q.i), tx = Math.floor(q.x), ty = Math.floor(q.y); if (tx < 0 || ty < 0 || tx >= n || ty >= nr) return;
    const o = { car: true, ha: md.len / 2, hl: md.shadow[3] + 0.01, H: 0.4, cid: q.k, draw: w => { model(w, md); extras(w, q, md); } };
    if (md.props) { o.hl = 0.6; o.H = 0.45; return addBox(q.x, q.y, (groundUnder(q.x, q.y) + q.z) * 1, q.ang, o); }
    if (inTunnel(tx, ty)) {   // vozidlo v tunelu je vidět jen z téhož tunelu
      const al = inside ? (q.x - cx) * tun.dx + (q.y - cy) * tun.dy : -1, side = inside ? Math.abs(-(q.x - cx) * tun.dy + (q.y - cy) * tun.dx) : 1;
      if (al > 0 && al < tun.dOut && side < 0.6) { o.inTun = true; o.dark = Math.min(1, 0.5 + 0.5 * Math.exp(-(tun.dOut - al))); addBox(q.x, q.y, tun.base, q.ang, o); }
      return;
    }
    const px = q.x + c * b, py = q.y + s * b, bx = q.x - c * b, by = q.y - s * b, tin = (x, y) => { const i = Math.floor(x), j = Math.floor(y); return i >= 0 && j >= 0 && i < n && j < nr && inTunnel(i, j); };
    let hf = hAt(px, py), hb = hAt(bx, by); if (tin(px, py)) hf = hb; else if (tin(bx, by)) hb = hf;
    o.slope = (hf - hb) * LEV / (2 * b); addBox(q.x, q.y, (hf + hb) / 2 * LEV, q.ang, o);
  });
}
// Kouř, pára, vrtule.
function extras(o, q, md) {
  const v = q.k, run = (v.v || 0) > 0.001, back = v.rev ? 1 : -1;
  if (md.chimney && !v.broken) puffs(gW, cam, pointOf(o, ...md.chimney), now, { n: 7, rate: run ? 0.8 : 0.35, wx: o.c * back * (run ? 1.6 : 0) + 0.25, wy: o.s * back * (run ? 1.6 : 0) + 0.1, up: 0.6, size: 1.25, a: run ? 0.6 : 0.35, col: '228,228,230' });
  if (md.exhaust && run) puffs(gW, cam, pointOf(o, ...md.exhaust), now, { n: 4, rate: 1.1, wx: -o.c * 0.8, wy: -o.s * 0.8, up: 0.25, size: 0.7, a: 0.3, col: '90,90,94' });
  if (md.props && run) md.props.forEach(w => drawDisc(gW, cam, o, w, 1.1, 'rgba(40,44,50,.16)'));
  if (v.broken > 0 && !q.i) puffs(gW, cam, pointOf(o, md.len * 4.5, 0, 1.8), now, { n: 4, rate: 0.7, up: 0.5, col: '120,120,120' });
}
// Čelo jiného tunelu ve svahu: zeď, světlá koruna a tmavý otvor.
function drawFace(o) {
  const { m, e } = o, base = m.base * LEV, S = ([l, z]) => { const v = view(m.ax ? e : m.x + 0.5 + l, m.ax ? m.y + 0.5 + l : e, base + z); return v[0] < NEAR ? null : [LW / 2 + v[1] / v[0] * FL, HZl - v[2] / v[0] * FL]; };
  behindHills(o.wx, o.wy, 0.5, base, base + CREST, () => faceParts(m.rail).forEach(([pts, col]) => { const q = pts.map(S); if (q.some(p => !p)) return; gW.fillStyle = mix(col, o.d); gW.beginPath(); q.forEach((p, i) => i ? gW.lineTo(p[0], p[1]) : gW.moveTo(p[0], p[1])); gW.fill(); }));
}
const drawPoint = o => { if (o.kind === 'bridge') drawBridge(o.m, o.sd); else if (o.kind === 'portal') drawFace(o); else if (o.kind === 'gate') drawGate(o); else sprite(o); };
// Pořadí: bodové předměty podle vzdálenosti, mezi ně se zařadí kvádry (co je za jejich stěnou, kreslí se dřív, co před ní, později).
function drawObjects(cx, cy, dt) { collect(cx, cy, dt); drawList(order()); }
const drawList = l => { for (const o of l) { if (o.ha !== undefined) drawBox(o); else drawPoint(o); } };
function order() {
  points.sort((a, b) => (b.d + (b.off || 0)) - (a.d + (a.off || 0)));
  let list = points; const big = boxes.filter(b => !b.car).sort((a, b) => b.d - a.d), cars = boxes.filter(b => b.car && !b.inTun).sort((a, b) => b.d - a.d);
  const place = b => {
    const behind = [], front = [];
    for (const q of list) { const d = q.d + (q.off || 0), f = cellOrder(q, b) ?? (q.ha !== undefined && !q.car ? (d > b.d1 + 4 ? false : d < b.d0 - 4 ? true : !inFront(b.x, b.y, q)) : d > b.d1 + 0.3 ? false : d < b.d0 - 0.3 ? true : q.kind === 'bridge' ? d < b.d : q.cid && q.cid === b.cid ? d < b.d : inFront(q.wx ?? q.x, q.wy ?? q.y, b)); (f ? front : behind).push(q); }
    list = behind.concat(b, front);
  };
  big.forEach(place); cars.forEach(place);
  return list;
}
const stepAt = d => { let lo = 0, hi = DS.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (DS[m] < d) lo = m + 1; else hi = m; } return lo; };
// Kvádr zakrytý bližším kopcem se ořízne podle obrysu terénu před ním.
function drawBox(o) {
  const g = gW, a = Math.max(0, Math.floor(o.sx0)), b = Math.min(LW - 1, Math.ceil(o.sx1)); if (a > b) return;
  const base = HZl + (cam.eye - o.h) / o.d0 * FL + 2, top = HZl + (cam.eye - o.h - o.H - Math.abs(o.slope || 0) * o.ha) / (cam.eye > o.h + o.H ? o.d1 : o.d0) * FL - 2, row = stepAt(o.d0) * LW, st = Math.max(1, Math.ceil((b - a) / 24));
  let hid = false, all = true; for (let c = a; ; c += st) { const q = Math.min(b, c), oc = occ[row + q]; if (oc < base && oc < LH) hid = true; if (oc > top) all = false; if (q === b) break; }
  if (hid && all) return;
  if (hid) { g.save(); g.beginPath(); g.moveTo(a - 1, -LH); for (let c = a; ; c += st) { const q = Math.min(b, c), oc = occ[row + q]; g.lineTo(c === a ? a - 1 : q, oc >= LH ? 2 * LH : oc); if (q === b) { g.lineTo(b + 1, oc >= LH ? 2 * LH : oc); break; } } g.lineTo(b + 1, -LH); g.clip(); }
  o.draw(o); if (hid) g.restore();
}
function sprite(o) {
  const g = gW, p = FL / o.d, sx = LW / 2 + o.s * p, base = HZl + (cam.eye - hAt(o.wx, o.wy) * LEV) * p; if (sx < -p || sx > LW + p) return;
  const oc = occ[stepAt(o.d) * LW + Math.max(0, Math.min(LW - 1, Math.round(sx)))]; if (base - 1.3 * p > oc) return;   // celý předmět je za bližším kopcem
  const hid = base > oc + 2; if (hid) { g.save(); g.beginPath(); g.rect(0, -LH, LW, LH + Math.max(oc, 0)); g.clip(); }
  // na okraji dohledu stromy plynule dorůstají, místo aby naskočily; blízké mají stín na zemi
  const far = o.far, sc = o.sc * Math.min(1, (far - o.d) / 3), gz = hAt(o.wx, o.wy) * LEV, sh = o.d < 13 ? 0.34 * (1 - o.d / 13) + 0.05 : 0, tree = o.kind !== 'keř' && o.kind !== 'kámen';
  if (sh) drawShade(g, cam, o.d, o.s, gz, (tree ? 0.24 : 0.27) * sc, (tree ? 0.62 : 0.2) * sc, sh);
  drawTree(g, o.kind, o.h, litSide(cam), sx, base, p, sc, fogOf(o.d));
  if (hid) g.restore();
}

// ---- kabina: rám okna, kotel, přístroje a hlášení ----
// Kapota a přední sklo nákladního auta, autobusu a poštovního auta.
function roadCab(g, time, spd) {
  const CX = 422, col = isBus(k) ? ['#3a6a9f', '#244766'] : isMail(k) ? ['#d9ae2c', '#8f7014'] : ['#a84432', '#6b2a1f'];
  const hd = g.createLinearGradient(0, 292, 0, 390); hd.addColorStop(0, col[0]); hd.addColorStop(1, col[1]);
  g.fillStyle = hd; g.beginPath(); g.moveTo(CX - 330, 390); g.quadraticCurveTo(CX - 290, 304, CX - 150, 296); g.lineTo(CX + 150, 296); g.quadraticCurveTo(CX + 290, 304, CX + 330, 390); g.fill();
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(CX - 250, 322); g.quadraticCurveTo(CX - 100, 300, CX + 60, 298); g.lineTo(CX + 60, 306); g.quadraticCurveTo(CX - 100, 310, CX - 230, 334); g.fill();
  g.strokeStyle = '#1b1b1d'; g.lineWidth = 3; [[CX - 160, CX - 40], [CX + 20, CX + 140]].forEach(([a, b]) => { g.beginPath(); g.moveTo(a, 330); g.lineTo(b, 308); g.stroke(); });   // stěrače
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(CX - 140 + i * 70, 296); g.lineTo(CX - 150 + i * 75, 330); g.stroke(); }   // žebra kapoty
  // zpětná zrcátka v bočních oknech
  g.fillStyle = '#26282c'; g.fillRect(96, 200, 26, 38); g.fillRect(722, 200, 26, 38); g.fillStyle = '#9fb6c4'; g.fillRect(99, 203, 20, 32); g.fillRect(725, 203, 20, 32);
  // sluneční clona, vnitřní zrcátko a visací ozdoba (houpe se při zatáčení)
  const vg = g.createLinearGradient(0, 34, 0, 64); vg.addColorStop(0, '#2c2a26'); vg.addColorStop(1, 'rgba(44,42,38,0)'); g.fillStyle = vg; g.fillRect(70, 34, 704, 30);
  g.fillStyle = '#1b1b1d'; g.fillRect(CX - 3, 34, 6, 18); g.fillRect(CX - 46, 50, 92, 26); g.fillStyle = '#a9bfcb'; g.fillRect(CX - 43, 53, 86, 20); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(CX - 43, 53, 30, 20);
  g.fillStyle = '#c0a8d8'; const sw = Math.sin(time * 2.2) * 2 + steer * 10; g.strokeStyle = '#d8d8d8'; g.lineWidth = 1; g.beginPath(); g.moveTo(CX + 150, 36); g.lineTo(CX + 150 + sw, 78); g.stroke(); g.beginPath(); g.moveTo(CX + 150 + sw, 74); g.lineTo(CX + 143 + sw, 88); g.lineTo(CX + 157 + sw, 88); g.fill();
  // odrazy na kapotě podle rozhlížení
  g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(CX - 120 + look * 60, 340); g.lineTo(CX - 80 + look * 60, 300); g.lineTo(CX - 40 + look * 60, 300); g.lineTo(CX - 80 + look * 60, 340); g.fill();
}
// Potápění: voda stoupá přes okno a jdou bubliny.
function drawSink(n) {
  const g = gF, t = n / SINK_STEPS, y = H * (0.8 - t * 0.95) + Math.sin(now * 4) * 4; g.fillStyle = 'rgba(30,96,150,' + (0.55 + t * 0.35).toFixed(2) + ')'; g.fillRect(0, y, W, H - y); g.fillStyle = 'rgba(225,244,252,.7)'; g.fillRect(0, y - 2, W, 4);
  g.strokeStyle = 'rgba(230,246,255,.75)'; g.lineWidth = 2; for (let i = 0; i < 22; i++) { const q = (now * 0.5 + i * 0.618) % 1, by = H - q * (H - y); g.beginPath(); g.arc((hash(i, 7) * 0.9 + 0.05) * W + Math.sin(now * 3 + i) * 6, by, 3 + hash(i, 3) * 9, 0, 7); g.stroke(); }
}
function drawFrame(time, spd) {
  const g = gF; g.clearRect(0, 0, W, H); g.save(); g.translate(ox, oy); g.scale(scale, scale);
  const train = isTrain(k), loco = train ? locoOf(k) : null, steam = train && loco.kind === 'steam', CX = 422, kmh = Math.round(spd / 0.07 * 40);
  g.save(); g.globalAlpha = Math.max(0, 1 - Math.abs(look) / 0.9); g.translate(-look * 260, 0);   // kapota / kotel odjede při rozhlédnutí do strany
  if (!train) roadCab(g, time, spd);
  else {
  // kotel / kapota
  const b = g.createLinearGradient(0, 270, 0, 390); b.addColorStop(0, steam ? '#3b3f46' : '#3b4a5a'); b.addColorStop(1, '#1d2025');
  g.fillStyle = b; g.beginPath(); g.moveTo(CX - 330, 390); g.quadraticCurveTo(CX - 280, 262, CX - 120, 252); g.lineTo(CX + 120, 252); g.quadraticCurveTo(CX + 280, 262, CX + 330, 390); g.fill();
  g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(CX - 270, 300); g.quadraticCurveTo(CX - 120, 262, CX + 40, 258); g.lineTo(CX + 40, 266); g.quadraticCurveTo(CX - 120, 272, CX - 250, 312); g.fill();
  if (steam) {
    g.fillStyle = '#26282c'; g.fillRect(CX - 14, 218, 28, 40); g.fillStyle = '#4a4e56'; g.fillRect(CX - 18, 212, 36, 8);
    for (let i = 0; i < 6; i++) { const ph = (time * 0.5 + i / 6) % 1; g.fillStyle = 'rgba(235,235,235,' + (0.5 * (1 - ph)).toFixed(2) + ')'; g.beginPath(); g.ellipse(CX - 10 - ph * 220, 200 - ph * 90, 14 + ph * 40, 9 + ph * 22, 0, 0, 7); g.fill(); }
  }
  g.fillStyle = '#b8924a'; g.fillRect(CX + 90, 232, 6, 22); g.beginPath(); g.arc(CX + 93, 232, 6, 0, 7); g.fill();
  }
  g.restore();
  g.restore();
  // rám okna (vyplní i okraje širší než 844 × 390)
  g.fillStyle = '#23201c'; const L = ox + 70 * scale, Rr = W - ox - 70 * scale, T0 = oy + 34 * scale;
  g.fillRect(0, 0, L, H); g.fillRect(Rr, 0, W - Rr, H); g.fillRect(0, 0, W, T0);
  g.save(); g.translate(ox, oy); g.scale(scale, scale);
  g.fillStyle = '#34302a'; g.beginPath(); g.moveTo(70, 34); g.lineTo(120, 34); g.lineTo(70, 120); g.fill(); g.beginPath(); g.moveTo(774, 34); g.lineTo(724, 34); g.lineTo(774, 120); g.fill();
  g.strokeStyle = '#5a5248'; g.lineWidth = 3; g.strokeRect(70, 34, 704, 356);
  g.fillStyle = 'rgba(160,200,230,.35)'; g.fillRect(8, 90, 54, 120); g.fillRect(782, 90, 54, 120);
  // přístrojová deska
  g.fillStyle = '#1a1b1e'; g.fillRect(-ox / scale, 334, W / scale, 60); g.fillStyle = '#2a2c31'; g.fillRect(-ox / scale, 334, W / scale, 4);
  const gauge = (x, y, r, val, label) => { g.fillStyle = '#d8d2c0'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 3; g.stroke();
    for (let i = 0; i <= 10; i++) { const a = Math.PI * 0.8 + i * Math.PI * 1.4 / 10; g.beginPath(); g.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7)); g.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2)); g.lineWidth = 1.5; g.stroke(); }
    const a = Math.PI * 0.8 + Math.max(0, Math.min(1, val)) * Math.PI * 1.4; g.strokeStyle = '#b3261e'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * (r - 6), y + Math.sin(a) * (r - 6)); g.stroke();
    g.fillStyle = '#111'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); g.font = '10px sans-serif'; g.fillStyle = '#222'; g.textAlign = 'center'; g.fillText(label, x, y + r - 9); };
  if (train) {
  gauge(CX - 150, 362, 24, (k.out ? 0.5 : 0.1) + 0.04 * Math.sin(time * 3), steam ? 'tlak' : 'olej'); gauge(CX - 90, 362, 24, spd / (loco.speed * 1.0), 'km/h'); gauge(CX + 90, 362, 24, 0.7, steam ? 'voda' : 'palivo');
  g.strokeStyle = '#8a8d94'; g.lineWidth = 6; g.beginPath(); g.moveTo(CX + 190, 370); g.lineTo(CX + 215, 298); g.stroke(); g.fillStyle = '#b3261e'; g.beginPath(); g.arc(CX + 215, 296, 9, 0, 7); g.fill();
  } else {   // auto: rychloměr a palivo vpravo od volantu, volant vlevo (natáčí se podle zatáčení)
    gauge(CX + 70, 362, 24, spd / TRUCK_SPEED, 'km/h'); gauge(CX + 130, 362, 22, k.bat === undefined ? 0.65 : k.bat, k.bat === undefined ? 'palivo' : 'baterie');
    g.save(); g.translate(CX - 120, 380); g.rotate(steer * 0.7);
    g.strokeStyle = '#17171a'; g.lineWidth = 10; g.beginPath(); g.ellipse(0, 0, 74, 52, 0, 0, 7); g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(-70, 0); g.lineTo(70, 0); g.moveTo(0, 0); g.lineTo(0, -50); g.stroke();
    g.fillStyle = '#2a2b30'; g.beginPath(); g.ellipse(0, 0, 18, 13, 0, 0, 7); g.fill(); g.restore();
  }
  // palubní deska: hrana s odleskem, ukazatel ujetých polí, kontrolky
  { const dg = g.createLinearGradient(0, 334, 0, 346); dg.addColorStop(0, 'rgba(255,255,255,.16)'); dg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = dg; g.fillRect(-ox / scale, 334, W / scale, 12);
    g.font = '9px monospace'; g.textAlign = 'center'; g.fillStyle = '#9ad0a0'; g.fillText(String(k.odo || 0).padStart(6, '0') + ' km', CX + (train ? 0 : 100), 394);
    const lamp = (x, y, on, c) => { g.fillStyle = on ? c : '#2a2c31'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); if (on) { g.fillStyle = c.replace(')', ',.25)').replace('rgb', 'rgba'); g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } };
    const blink = Math.floor(time * 2.5) % 2 === 0;
    if (!train) { lamp(CX - 20, 345, steer < -0.25 && blink, 'rgb(90,255,110)'); lamp(CX + 8, 345, steer > 0.25 && blink, 'rgb(90,255,110)'); lamp(CX + 190, 350, !!k.broken, 'rgb(255,70,50)');
      g.strokeStyle = '#17171a'; g.lineWidth = 6; g.beginPath(); g.moveTo(CX + 200, 394); g.lineTo(CX + 206 + spd * 20, 362); g.stroke(); g.fillStyle = '#2a2b30'; g.beginPath(); g.arc(CX + 206 + spd * 20, 360, 7, 0, 7); g.fill();   // řadicí páka
    } else {
      lamp(CX - 20, 345, k.out && spd < 0.001, 'rgb(255,190,60)'); lamp(CX + 8, 345, !!k.sigWait, 'rgb(255,70,50)');
      if (steam) { const fl = 0.55 + 0.25 * Math.sin(time * 9) + 0.15 * Math.sin(time * 23); const fg = g.createRadialGradient(CX - 230, 394, 4, CX - 230, 394, 120); fg.addColorStop(0, 'rgba(255,140,40,' + (0.5 * fl).toFixed(2) + ')'); fg.addColorStop(1, 'rgba(255,100,20,0)'); g.fillStyle = fg; g.fillRect(CX - 360, 270, 260, 124); }   // záře z topeniště
      g.strokeStyle = '#8a6a30'; g.lineWidth = 3; g.beginPath(); g.moveTo(CX - 215, 334); g.lineTo(CX - 215, 262); g.lineTo(CX - 150, 262); g.stroke();   // mosazné potrubí
      g.fillStyle = '#c9a34a'; [0, 1, 2].forEach(i => { g.beginPath(); g.arc(CX - 215, 300 + i * 12, 3, 0, 7); g.fill(); });
      const lv = -0.9 + Math.min(1, spd / (loco.speed || 0.1)) * 1.1; g.strokeStyle = '#7a7d84'; g.lineWidth = 5; g.beginPath(); g.moveTo(CX + 290, 384); g.lineTo(CX + 290 + Math.sin(lv) * 56, 384 - Math.cos(lv) * 56); g.stroke(); g.fillStyle = '#222'; g.beginPath(); g.arc(CX + 290 + Math.sin(lv) * 56, 384 - Math.cos(lv) * 56, 6, 0, 7); g.fill();   // regulátor (podle rychlosti)
      g.strokeStyle = '#6a6355'; g.lineWidth = 1.5; const wsw = Math.sin(time * 1.7) * 2 + spd * 6; g.beginPath(); g.moveTo(CX + 250, 34); g.lineTo(CX + 250 + wsw, 90); g.stroke(); g.fillStyle = '#b8924a'; g.beginPath(); g.arc(CX + 250 + wsw, 92, 4, 0, 7); g.fill();   // píšťalová šňůra
      g.fillStyle = '#d8d2c0'; g.beginPath(); g.arc(CX + 220, 362, 15, 0, 7); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 2; g.stroke(); const hh = (performance.now() / 4000) % 12;   // hodiny běží samy g.beginPath(); g.moveTo(CX + 220, 362); g.lineTo(CX + 220 + Math.sin(hh / 12 * Math.PI) * 9, 362 - Math.cos(hh / 12 * Math.PI) * 9); g.stroke();   // hodiny
    }
  }
  // hlášení
  const tgt = curStop(k);
  g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(84, 42, 270, 52); g.fillStyle = '#fff'; g.font = '15px sans-serif'; g.textAlign = 'left'; g.fillText(vehName(k), 94, 62);
  g.font = '13px sans-serif'; g.fillStyle = '#cfd8dc'; g.fillText((k.out ? kmh + ' km/h' : 'stojí v depu') + (tgt ? ' · další: ' + tgt.name : ''), 94, 82);
  g.restore();
}
