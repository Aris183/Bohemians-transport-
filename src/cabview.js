// Pohled z kabiny strojvedoucího (pseudo-3D). Jen čte stav hry a kreslí; simulace o něm nic neví.
// Terén se kreslí metodou „voxel space“: pro každý sloupec obrazu se paprsek prochází od kabiny dopředu, z výšky terénu v každém bodě
// se spočítá řádek na obrazovce a vykreslí se dosud nezakrytý svislý pruh (vpředu je terén nízko, vzadu vysoko).
// Domy, stromy, podniky a zastávky se kreslí jako plochy natočené k divákovi, od nejvzdálenějších po nejbližší.
import { state } from './state.js';
import { T, B, SIZE, HSTEP, TRUCK_SPEED } from './config.js';
import { tileCorners, isRailPassable, isPassable, railLaneAxis, laneAxis, inTunnel, bridgeAxis, bridgeRun, bridgeBase, deckHeight, btype } from './world.js';
import { tunnelAhead, castTunnel } from './cabtunnel.js';
import { settings } from './settings.js';
import { vehName, stationById, locoOf, isTrain, isBus, isMail, curStop } from './trucks.js';

const LEV = 0.22;            // výška jedné hladiny terénu v polích
const EYE = 0.26;            // výška očí strojvedoucího nad terénem (v polích)
const LOOK_MAX = 1.7;        // jak daleko se lze rozhlédnout do strany (rad, asi 97°)
const MAXD = 34;             // dohled (pole)
const FOV_F = 0.9;           // ohnisková vzdálenost jako násobek šířky obrazu
const FOG = [205, 226, 238];
const DIRS8 = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [1, -1], [-1, -1], [-1, 1]];   // 4 osy a 4 úhlopříčky; bit i = směr DIRS8[i]
const DS = []; for (let d = 0.35; d < MAXD; d += 0.05 + 0.014 * d) DS.push(d);          // hloubky kroků paprsku (hustě u kabiny, řídce daleko)

let open = false, k = null, root, cvSky, cvWorld, cvFrame, gS, gW, gF, raf = 0, last = 0, t0 = 0;
let W = 0, H = 0, LW = 0, LH = 0, HZ = 0, HZl = 0, FL = 0, scale = 1, ox = 0, oy = 0;
let br = [], tun = null, tImg = null, tBuf = null, tCv = null;   // br = mosty podle pole, tun = tunel před kabinou nebo kolem ní
let img, buf32, ytop, occ, corners, arms, n = 0;
let look = 0, lookHold = 0, dragging = false, dragX = 0, steer = 0, yaw = 0, bob = 0, px0 = 0, py0 = 0, pInit = false;

export const cabOpen = () => open;
export let cabCost = 0;   // kolik ms trvalo poslední vykreslení (ladění výkonu)

const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177 | 0; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };
const pack = (r, g, b) => (255 << 24) | (b << 16) | (g << 8) | r;
const clamp8 = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;

// Příprava dat: výšky rohů polí a ramena kolejí a silnic (aby se nemusely počítat při každém snímku).
function prepare() {
  n = state.map.length;
  corners = new Float32Array(n * n * 4); arms = new Uint8Array(n * n * 2);
  br = new Array(n * n);
  const inn = (x, y) => x >= 0 && y >= 0 && x < n && y < n;
  const rp = (x, y, ax) => { if (!inn(x, y) || state.rail[y][x] === 2 || !isRailPassable(x, y)) return false; const l = railLaneAxis(x, y); return !l || l === ax; };
  const dp = (x, y, ax) => { if (!inn(x, y) || !(state.road[y][x] || (state.bridge[y][x] && state.bridge[y][x] < 4) || state.tunnel[y][x] === 1 || state.tunnel[y][x] === 2)) return false; const l = laneAxis(x, y); return !l || l === ax; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const c = tileCorners(x, y), i = (y * n + x) * 4; corners[i] = c[0]; corners[i + 1] = c[1]; corners[i + 2] = c[2]; corners[i + 3] = c[3];
    let rm = 0, dm = 0;
    if (state.bridge[y][x]) {   // most: mostovka leží nad vodou nebo údolím
      const ax = bridgeAxis(x, y), q = bridgeRun(x, y, ax === 'x' ? 1 : 0, ax === 'x' ? 0 : 1), type = btype(state.bridge[y][x]);
      br[y * n + x] = { x, y, ax, i: q.i, len: q.len, type, rail: state.bridge[y][x] > 3, base: bridgeBase(x, y), half: 0.36 };
    }
    if (inTunnel(x, y)) { arms[(y * n + x) * 2] = 0; continue; }   // nad tunelem je jen kopec
    if (isRailPassable(x, y)) {
      const own = railLaneAxis(x, y);
      if (state.rail[y][x] !== 2) DIRS8.slice(0, 4).forEach(([dx, dy], j) => { const ax = dx ? 'x' : 'y'; if ((!own || own === ax) && rp(x + dx, y + dy, ax)) rm |= 1 << j; });
      const g = state.dg[y] && state.dg[y][x] || 0; DIRS8.slice(4).forEach((_, j) => { if (g & (1 << j)) rm |= 1 << (4 + j); });
      if (!rm) rm = own === 'y' ? 10 : 5;   // osamělé pole: koleje vodorovně
    }
    if (dp(x, y, 'x') || dp(x, y, 'y')) {
      const own = laneAxis(x, y);
      DIRS8.slice(0, 4).forEach(([dx, dy], j) => { const ax = dx ? 'x' : 'y'; if ((!own || own === ax) && dp(x + dx, y + dy, ax)) dm |= 1 << j; });
      if (!dm) dm = own === 'y' ? 10 : 5;
    }
    arms[(y * n + x) * 2] = rm; arms[(y * n + x) * 2 + 1] = dm;
  }
}
// Výška mostovky (v hladinách) v místě u, v pole mostu m.
const deckLev = (m, u, v) => m.base + deckHeight(m.type, m.i + (m.ax === 'x' ? u : v), m.len, !!m.base) / HSTEP;
function hAt(px, py) {
  if (px < 0 || py < 0 || px >= n || py >= n) return 0;
  const x = px | 0, y = py | 0, u = px - x, v = py - y, i = (y * n + x) * 4, m = br[i >> 2];
  if (m && Math.abs((m.ax === 'x' ? v : u) - 0.5) < m.half) return deckLev(m, u, v);
  return corners[i] * (1 - u) * (1 - v) + corners[i + 1] * u * (1 - v) + corners[i + 2] * u * v + corners[i + 3] * (1 - u) * v;
}

// Barva bodu terénu (u, v = poloha uvnitř pole, d = vzdálenost pro mlhu a ubývání detailu).
function colorAt(ix, iy, u, v, d, fog) {
  let r, g, b;
  if (ix < 0 || iy < 0 || ix >= n || iy >= n) { r = 46; g = 118; b = 180; }
  else {
    const t = state.map[iy][ix], hh = hash(ix, iy), i = (iy * n + ix) * 4;
    const sx = (corners[i + 1] + corners[i + 2] - corners[i] - corners[i + 3]) / 2, sy = (corners[i + 2] + corners[i + 3] - corners[i] - corners[i + 1]) / 2, sh = 1 - 0.07 * (sx + 0.5 * sy);
    if (t === T.WATER) { r = 48; g = 120; b = 186; }
    else if (t === T.FOREST) { r = 46 + hh * 14; g = 98 + hh * 18; b = 50; }
    else {
      const k2 = hh * 12; r = (84 + k2) * sh; g = (152 + k2 * 1.2) * sh; b = (66 + k2 * 0.5) * sh;
      if (d < 12) {   // drobná kresba trávy (hrubší skvrnky a kytičky; jemnější by při jízdě blikaly), s dálkou plynule mizí
        const fh = hash(ix * 8 + (u * 8 | 0), iy * 8 + (v * 8 | 0)), f = 1 - d / 12, dv = (fh - 0.5) * 14 * f;
        r += dv * 0.6; g += dv; b += dv * 0.4;
        if (fh > 0.992 && d > 2 && d < 8) { const y2 = fh > 0.996; r = y2 ? 246 : 244; g = y2 ? 214 : 240; b = y2 ? 70 : 236; }
      }
    }
    const m = br[i >> 2], mq = m ? Math.abs((m.ax === 'x' ? v : u) - 0.5) : 1, onDeck = mq < 0.36;
    if (onDeck) {   // mostovka: dřevěná prkna, ocelový plech nebo beton, na kraji nosník
      const c = m.type === 1 ? [150, 110, 66] : m.type === 2 ? [128, 136, 144] : [184, 180, 168], al = m.ax === 'x' ? u : v; r = c[0]; g = c[1]; b = c[2];
      if (m.type === 1 && d < 10 && (al * 9) % 1 < 0.12) { r *= 0.7; g *= 0.7; b *= 0.7; }
      if (mq > 0.31) { r *= 0.62; g *= 0.62; b *= 0.62; }
    }
    const bl = state.bld[iy][ix];
    if (bl && t !== T.WATER) { r = 138; g = 126; b = 104; }
    const rm = arms[(iy * n + ix) * 2], dm = arms[(iy * n + ix) * 2 + 1], px = u - 0.5, py = v - 0.5, lod = d < 9 ? 0 : Math.min(1, (d - 9) / 10);
    if (dm) {   // silnice: šedý pás s přerušovanou čarou
      for (let j = 0; j < 8; j++) if (dm & (1 << j)) {
        const dx = DIRS8[j][0], dy = DIRS8[j][1], len = Math.hypot(dx, dy), ex = dx / len, ey = dy / len, tt = px * ex + py * ey, q = Math.abs(-px * ey + py * ex);
        if (tt >= -0.12 && tt <= len * 0.5 + 0.02 && q < 0.24) { r = 132 - 6 * lod; g = 130 - 6 * lod; b = 124 - 6 * lod; if (q > 0.205) { r -= 14; g -= 14; b -= 14; }
          if (q < Math.max(0.014, 0.8 * d / FL) && ((tt * 6 + 100) % 1) < 0.5) { const w = 1 - lod * 0.85; r += (230 - r) * w; g += (226 - g) * w; b += (200 - b) * w; } }
      }
    }
    if (rm) {   // koleje: štěrk, pražce a dvě kolejnice podél každého ramena
      const rw = Math.max(0.024, 1.2 * d / FL);   // kolejnice nikdy tenčí než ~1 pixel, jinak by na dálku blikaly
      let ballast = false, sleeper = false, rail = false, shoulder = false;
      for (let j = 0; j < 8; j++) if (rm & (1 << j)) {
        const dx = DIRS8[j][0], dy = DIRS8[j][1], len = Math.hypot(dx, dy), ex = dx / len, ey = dy / len, tt = px * ex + py * ey, q = Math.abs(-px * ey + py * ex);
        if (tt < -0.1 || tt > len * 0.5 + 0.02) continue;
        if (q < 0.23) ballast = true; else if (q < 0.31) shoulder = true;
        if (q < 0.19 && ((tt * 9 + 100) % 1) < 0.42) sleeper = true;
        if (Math.abs(q - 0.098) < rw) rail = true;
      }
      if (shoulder && !ballast) { r *= 0.86; g *= 0.88; b *= 0.8; }
      if (ballast && !onDeck) { const dk = 1 - 0.2 * lod; r = (122 + hh * 10) * dk; g = (116 + hh * 10) * dk; b = (106 + hh * 8) * dk; }
      if (sleeper) { const w = 1 - lod; r += (76 - r) * w; g += (56 - g) * w; b += (40 - b) * w; }
      if (rail) { const w = 1 - 0.35 * lod; r += (196 - r) * w; g += (200 - g) * w; b += (208 - b) * w; }
    }
  }
  r += (FOG[0] - r) * fog; g += (FOG[1] - g) * fog; b += (FOG[2] - b) * fog;
  return pack(clamp8(r), clamp8(g), clamp8(b));
}

// Směr jízdy: k dalšímu bodu cesty, jinak podle natočení vozidla.
function targetYaw() {
  const p = k.path && k.path.length ? (k.path.length > 1 ? k.path[1] : k.path[0]) : null;
  if (p) { const dx = p.x - k.x, dy = p.y - k.y; if (Math.hypot(dx, dy) > 0.01) return Math.atan2(dy, dx); }
  return [0, Math.PI / 2, Math.PI, -Math.PI / 2][k.face || 0];
}

function resize() {
  W = innerWidth; H = innerHeight; const dpr = Math.min(window.devicePixelRatio || 1, 2);
  [cvSky, cvFrame].forEach(c => { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
  LW = Math.min(Math.round(W), settings.quality === 'low' ? 320 : settings.quality === 'high' ? 760 : 560); LH = Math.round(LW * H / W);
  cvWorld.width = LW; cvWorld.height = LH;
  img = new ImageData(LW, LH); buf32 = new Uint32Array(img.data.buffer); ytop = new Int16Array(LW); occ = new Int16Array(DS.length * LW);
  scale = Math.min(W / 844, H / 390); ox = (W - 844 * scale) / 2; oy = H - 390 * scale;
  HZ = oy + 170 * scale; HZl = HZ / H * LH; FL = LW * FOV_F;
  gS = cvSky.getContext('2d'); gS.setTransform(dpr, 0, 0, dpr, 0, 0);
  gW = cvWorld.getContext('2d'); gF = cvFrame.getContext('2d'); gF.setTransform(dpr, 0, 0, dpr, 0, 0);
}

export function openCab(train) {
  if (!root) {
    root = document.createElement('div'); root.id = 'cab';
    root.style.cssText = 'position:fixed;inset:0;z-index:45;background:#111;display:none';
    const mk = () => { const c = document.createElement('canvas'); c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; root.appendChild(c); return c; };
    cvSky = mk(); cvWorld = mk(); cvFrame = mk();
    const x = document.createElement('button'); x.textContent = '✕ Zavřít'; x.id = 'cabx';
    x.style.cssText = 'position:absolute;top:max(10px,env(safe-area-inset-top));right:max(10px,env(safe-area-inset-right));padding:10px 14px;font-size:16px;border-radius:8px;border:0;background:rgba(0,0,0,.55);color:#fff;z-index:2';
    x.addEventListener('click', closeCab); root.appendChild(x); document.body.appendChild(root);
    // rozhlížení na obě strany: tažení prstem / myší, šipky na klávesnici nebo tlačítka ◀ ▶ (po puštění se pohled vrátí dopředu)
    root.style.touchAction = 'none';
    root.addEventListener('pointerdown', e => { if (e.target.tagName === 'BUTTON') return; dragging = true; dragX = e.clientX; try { root.setPointerCapture(e.pointerId); } catch (_) {} });
    root.addEventListener('pointermove', e => { if (!dragging) return; look = Math.max(-LOOK_MAX, Math.min(LOOK_MAX, look - (e.clientX - dragX) / W * 2.6)); dragX = e.clientX; });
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
  k = train; pInit = false; look = 0; lookHold = 0; dragging = false; open = true; root.style.display = 'block'; prepare(); resize(); yaw = targetYaw(); t0 = performance.now(); last = 0;
  cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
}
export function closeCab() { open = false; if (root) root.style.display = 'none'; cancelAnimationFrame(raf); state.redraw = true; }

const fogOf = d => { const t = Math.min(1, d / MAXD); return t * t * 0.7; };
const mix = (c, d) => { const f = fogOf(d); return 'rgb(' + clamp8(c[0] + (FOG[0] - c[0]) * f) + ',' + clamp8(c[1] + (FOG[1] - c[1]) * f) + ',' + clamp8(c[2] + (FOG[2] - c[2]) * f) + ')'; };

function frame(now) {
  if (!open) return;
  raf = requestAnimationFrame(frame);
  if (!state.trucks.includes(k)) { closeCab(); return; }
  if (now - last < 33) return;
  const dt = Math.min(0.1, (now - (last || now - 33)) / 1000); last = now; const t1 = performance.now();
  let da = targetYaw() - yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); yaw += da * (1 - Math.exp(-dt * 2.5)); steer += (Math.max(-1, Math.min(1, da * 3)) - steer) * (1 - Math.exp(-dt * 6));
  if (lookHold) look = Math.max(-LOOK_MAX, Math.min(LOOK_MAX, look + lookHold * 1.9 * dt)); else if (!dragging) look *= Math.exp(-dt * 3.2);   // po puštění se pohled vrátí dopředu
  const vyaw = yaw + look, fx = Math.cos(vyaw), fy = Math.sin(vyaw), rx = -fy, ry = fx;
  if (!pInit || Math.hypot(k.x - px0, k.y - py0) > 3) { px0 = k.x; py0 = k.y; pInit = true; }
  else { const a = 1 - Math.exp(-dt * 9); px0 += (k.x - px0) * a; py0 += (k.y - py0) * a; }   // simulace posouvá vlak po krocích; kamera jede plynule
  const gx = Math.cos(yaw), gy = Math.sin(yaw), road = !isTrain(k), cx = px0 + 0.5 + gx * (road ? 0.1 : 0.2) - (road ? gy * 0.15 : 0), cy = py0 + 0.5 + gy * (road ? 0.1 : 0.2) + (road ? gx * 0.15 : 0), spd = k.out ? (k.v || 0) : 0;
  tun = tunnelAhead(cx, cy, gx, gy, LEV);
  bob += spd * 420 * dt; const eye = (tun && tun.inside ? tun.base : hAt(cx, cy) * LEV) + (road ? (isBus(k) ? 0.24 : 0.2) : EYE) + Math.sin(bob) * 0.004 * Math.min(1, spd * 10);
  drawSky(now / 1000, vyaw);
  renderTerrain(cx, cy, fx, fy, rx, ry, eye);
  gW.putImageData(img, 0, 0);
  drawObjects(cx, cy, fx, fy, rx, ry, eye);
  drawBridges(cx, cy, fx, fy, rx, ry, eye);
  if (tun) drawTunnel(eye, vyaw);
  drawFrame(now / 1000, spd);
  cabCost = performance.now() - t1;
}

function drawSky(time, yaw) {
  const g = gS, hz = HZ, grad = g.createLinearGradient(0, 0, 0, hz); grad.addColorStop(0, '#6fa8d8'); grad.addColorStop(1, '#cfe6f2');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  const fpx = FL * W / LW;
  const hill = (col, base, amp, f, ph) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, hz + 2);
    for (let x = 0; x <= W; x += 6) { const a = yaw + Math.atan((x - W / 2) / fpx); g.lineTo(x, hz - (base + amp * Math.sin(a * f + ph) + amp * 0.5 * Math.sin(a * f * 2.3 + ph * 2)) * scale); }
    g.lineTo(W, hz + 2); g.fill(); };
  hill('#7f9fb0', 34, 16, 5, 1); hill('#5f8a62', 14, 9, 9, 3);
  g.fillStyle = 'rgba(255,255,255,.85)';
  [[0.3, 50, 60], [1.4, 34, 46], [2.6, 58, 70], [4.0, 38, 52], [5.3, 46, 60]].forEach(([a, y, r]) => {
    const x = W / 2 + (((a - yaw) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI) * fpx + time * 3;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(x + i * r * 0.5 * scale, (y + (i % 2) * 5) * scale, r * 0.6 * scale, r * 0.28 * scale, 0, 0, 7); g.fill(); }
  });
}

function renderTerrain(cx, cy, fx, fy, rx, ry, eye) {
  buf32.fill(0); ytop.fill(LH);
  const half = LW / 2, skip = tun && tun.inside ? tun.dOut : -1;   // z tunelu je vidět až krajina za výjezdem
  for (let i = 0; i < DS.length; i++) {
    const d = DS[i], bx = cx + fx * d, by = cy + fy * d, ex = rx * d / FL, ey = ry * d / FL, kz = FL / d, fog = fogOf(d);
    occ.set(ytop, i * LW);
    for (let c = 0; c < LW; c++) {
      const yt = ytop[c]; if (yt <= 0) continue;
      const o = c + 0.5 - half, px = bx + ex * o, py = by + ey * o;
      if (skip > 0 && (px - cx) * tun.dx + (py - cy) * tun.dy < skip) continue;
      const ys = HZl + (eye - hAt(px, py) * LEV) * kz, y0 = ys > 0 ? Math.ceil(ys) : 0;
      if (y0 >= yt) continue;
      const ix = Math.floor(px), iy = Math.floor(py), col = colorAt(ix, iy, px - ix, py - iy, d, fog);
      for (let y = y0; y < yt; y++) buf32[y * LW + c] = col;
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
// Zábradlí, příhradové nosníky a lana mostů: čáry v prostoru promítnuté do obrazu, od nejvzdálenějšího pole po nejbližší.
function drawBridges(cx, cy, fx, fy, rx, ry, eye) {
  if (tun && tun.inside) return;
  const g = gW, R = 18, near = 0.12, list = [];
  for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(n - 1, cy + R); y++) for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(n - 1, cx + R); x++) { const m = br[y * n + x]; if (m) { const d = (x + 0.5 - cx) * fx + (y + 0.5 - cy) * fy; if (d > -1 && d < R) list.push([d, m]); } }
  if (!list.length) return;
  const view = (x, y, h) => [(x - cx) * fx + (y - cy) * fy, (x - cx) * rx + (y - cy) * ry, h - eye];
  const seg = (a, b, w, col) => {   // a, b = body v prostoru; část za kabinou se odřízne
    let p = view(...a), q = view(...b); if (p[0] < near && q[0] < near) return;
    if (p[0] < near || q[0] < near) { if (p[0] > q[0]) [p, q] = [q, p]; const t = (near - p[0]) / (q[0] - p[0]); p = p.map((v, i) => v + (q[i] - v) * t); }
    const S = v => [LW / 2 + v[1] / v[0] * FL, HZl - v[2] / v[0] * FL], P = S(p), Q = S(q), wp = Math.max(0.7, w * FL / p[0]), wq = Math.max(0.7, w * FL / q[0]);
    const nx = -(Q[1] - P[1]), ny = Q[0] - P[0], l = Math.hypot(nx, ny) || 1, ux = nx / l / 2, uy = ny / l / 2;
    g.fillStyle = mix(col, Math.min(p[0], q[0])); g.beginPath(); g.moveTo(P[0] + ux * wp, P[1] + uy * wp); g.lineTo(Q[0] + ux * wq, Q[1] + uy * wq); g.lineTo(Q[0] - ux * wq, Q[1] - uy * wq); g.lineTo(P[0] - ux * wp, P[1] - uy * wp); g.fill();
  };
  list.sort((a, b) => b[0] - a[0]).forEach(([, m]) => {
    const at = (t, l, h) => m.ax === 'x' ? [m.x + t, m.y + 0.5 + l, h] : [m.x + 0.5 + l, m.y + t, h], dk = t => deckLev(m, t, t) * LEV, first = m.i === 0, lastT = m.i === m.len - 1;
    const both = fn => [-0.35, 0.35].forEach(fn);
    if (m.type === 1) both(l => {   // dřevěné zábradlí
      for (let t = 0; t < 1; t += 0.25) { seg(at(t, l, dk(t)), at(t, l, dk(t) + 0.17), 0.028, [104, 70, 40]); [0.09, 0.165].forEach(h => seg(at(t, l, dk(t) + h), at(t + 0.25, l, dk(t + 0.25) + h), 0.022, [126, 88, 52])); }
    });
    else if (m.type === 2) {   // ocelová příhradovina s příčníky nad kolejí
      const H = 0.62, up = t => first && t < 0.5 ? dk(t) + H * t * 2 : lastT && t > 0.5 ? dk(t) + H * (1 - t) * 2 : dk(t) + H, c = [70, 112, 154], c2 = [88, 132, 172];
      if (!(first && m.len > 0) || m.len > 1) [0, 0.5].forEach(t => { if (up(t) - dk(t) > H * 0.9) seg(at(t, -0.35, up(t)), at(t, 0.35, up(t)), 0.035, c); });
      both(l => { [0, 0.5].forEach(t => {
        seg(at(t, l, dk(t)), at(t, l, up(t)), 0.03, c); seg(at(t, l, up(t)), at(t + 0.5, l, up(t + 0.5)), 0.045, c2);
        seg(at(t, l, t ? up(t) : dk(t)), at(t + 0.5, l, t ? dk(t + 0.5) : up(t + 0.5)), 0.024, c); seg(at(t, l, dk(t) + 0.12), at(t + 0.5, l, dk(t + 0.5) + 0.12), 0.016, [150, 160, 168]);
      }); });
    } else {   // lanový most: pylony na koncích, prověšená lana a závěsy
      const top = 1.15, cab = t => { const q = 2 * (m.i + t) / m.len - 1; return dk(0.5) + 0.2 + (top - 0.2) * q * q; }, c = [226, 221, 208];
      both(l => {
        for (let t = 0; t < 1; t += 0.25) { seg(at(t, l, cab(t)), at(t + 0.25, l, cab(t + 0.25)), 0.02, [240, 240, 236]); seg(at(t, l, dk(t)), at(t, l, cab(t)), 0.007, [214, 214, 210]); seg(at(t, l, dk(t) + 0.13), at(t + 0.25, l, dk(t + 0.25) + 0.13), 0.018, [170, 170, 166]); }
        if (first) seg(at(0.15, l, dk(0.15)), at(0.15, l, dk(0.5) + top), 0.08, c); if (lastT) seg(at(0.85, l, dk(0.85)), at(0.85, l, dk(0.5) + top), 0.08, c);
      });
      [first && 0.15, lastT && 0.85].forEach(t => { if (t) { seg(at(t, -0.35, dk(0.5) + top - 0.1), at(t, 0.35, dk(0.5) + top - 0.1), 0.07, c); seg(at(t, -0.35, dk(0.5) + 0.62), at(t, 0.35, dk(0.5) + 0.62), 0.06, c); } });
    }
  });
}

// ---- předměty u trati ----
const IND_LOOK = {   // barva stěny, barva střechy, výška v polích (násobek velikosti), komín
  [B.LUMBER]: ['#8b5a2b', '#5a3a1c', 0.5, 0], [B.SAWMILL]: ['#b98a52', '#6a4a2c', 0.55, 1], [B.COAL]: ['#4a4a50', '#2b2b2e', 0.5, 0], [B.POWER]: ['#b4b4ac', '#4f535a', 0.6, 2],
  [B.QUARRY]: ['#a8a69c', '#7a7870', 0.4, 0], [B.BRICK]: ['#b5502f', '#4a4440', 0.55, 1], [B.FARM]: ['#a83a2a', '#5a2a22', 0.55, 0], [B.MILL]: ['#e8dcc0', '#7a4b30', 0.7, 0],
  [B.WELL]: ['#8a8a82', '#5a4430', 0.4, 0], [B.TOWER]: ['#9aa4ae', '#5a6670', 1.4, 0], [B.IRON]: ['#8a4a32', '#4a2a1c', 0.5, 0], [B.SMELTER]: ['#74706c', '#3a3836', 0.55, 2], [B.FACTORY]: ['#b0a898', '#7a4b30', 0.5, 1],
};
const IND_KEYS = [['lumber', B.LUMBER], ['sawmill', B.SAWMILL], ['coal', B.COAL], ['power', B.POWER], ['quarry', B.QUARRY], ['brick', B.BRICK], ['farm', B.FARM], ['mill', B.MILL], ['well', B.WELL], ['tower', B.TOWER], ['iron', B.IRON], ['smelter', B.SMELTER], ['factory', B.FACTORY]];
function drawObjects(cx, cy, fx, fy, rx, ry, eye) {
  const list = [], R = Math.ceil(MAXD) + 2, x0 = Math.max(0, Math.floor(cx - R)), x1 = Math.min(n - 1, Math.ceil(cx + R)), y0 = Math.max(0, Math.floor(cy - R)), y1 = Math.min(n - 1, Math.ceil(cy + R));
  const add = (wx, wy, o) => { const dx = wx - cx, dy = wy - cy, d = dx * fx + dy * fy; if (tun && tun.inside && dx * tun.dx + dy * tun.dy < tun.dOut) return; if (d < (o.kind === 'tree' ? 1.0 : o.kind === 'pole' || o.kind === 'bush' || o.kind === 'rock' ? 2.5 : 1.3) || d > MAXD) return; /* předměty těsně u kabiny se nekreslí (byly by obrovské) */ const s = dx * rx + dy * ry; if (Math.abs(s) > d * 0.95 + o.w) return; o.d = d; o.s = s; o.wx = wx; o.wy = wy; list.push(o); };
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const hs = state.house[y][x];
    if (hs && state.bld[y][x] === B.HOUSE) add(x + 0.5, y + 0.5, { kind: 'house', type: hs % 8, w: 0.5, h: hash(x, y) });
    else if (state.map[y][x] === T.FOREST && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x]) {
      const hh = hash(x, y), dd = (x + 0.5 - cx) * fx + (y + 0.5 - cy) * fy;
      if (dd < 18) add(x + 0.2 + 0.6 * hash(y, x), y + 0.2 + 0.6 * hh, { kind: 'tree', w: 0.3, h: hh });
    } else if (state.map[y][x] === T.GRASS && !state.bld[y][x] && !state.road[y][x] && !state.rail[y][x] && !state.bridge[y][x]) {
      const hh = hash(x * 3 + 1, y * 5 + 2), dd = (x + 0.5 - cx) * fx + (y + 0.5 - cy) * fy;
      if (hh < 0.06 && dd < 16) add(x + 0.15 + 0.7 * hash(y + 9, x), y + 0.15 + 0.7 * hash(x + 4, y), { kind: hh < 0.015 ? 'rock' : 'bush', w: 0.25, h: hh * 16 });
    }
    // sloupy telegrafu podél trati se nekreslí: v pohledu shora nejsou, takže by byly jen zbytečný šum
  }
  IND_KEYS.forEach(([key, code]) => (state.inds[key] || []).forEach(m => { const sz = SIZE[code]; add(m.x + sz / 2, m.y + sz / 2, { kind: 'ind', code, sz, w: sz / 2 }); }));
  state.stations.forEach(st => add(st.x + 0.5, st.y + 0.5, { kind: 'stop', st, w: 0.4 }));
  state.trucks.forEach(v => { if (v !== k && v.out) add(v.x + 0.5, v.y + 0.5, { kind: 'veh', v, w: 0.4 }); });   // ostatní vozidla na cestě
  list.sort((a, b) => b.d - a.d);
  const g = gW, ppt = d => FL / d;
  for (const o of list) {
    const p = ppt(o.d), sx = LW / 2 + o.s / o.d * FL, base = HZl + (eye - hAt(o.wx, o.wy) * LEV) * p;
    if (sx < -60 || sx > LW + 60) continue;
    let si = 0; { let lo = 0, hi = DS.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (DS[m] < o.d) lo = m + 1; else hi = m; } si = lo; }
    const col = Math.max(0, Math.min(LW - 1, Math.round(sx))), oc = occ[si * LW + col];
    if (base - 2 > oc + 40 && base > oc + 4) continue;   // celý předmět je za bližším kopcem
    g.save(); g.beginPath(); g.rect(0, 0, LW, Math.max(oc, 0)); g.clip();
    if (o.kind === 'tree') {
      const w = 0.5 * p, h = 1.0 * p * (0.8 + 0.4 * o.h), c1 = o.h > 0.5 ? [47, 106, 53] : [57, 122, 64];
      g.fillStyle = mix([74, 51, 32], o.d); g.fillRect(sx - w * 0.07, base - h * 0.3, w * 0.14, h * 0.3);
      if (o.h < 0.3) {   // listnatý strom: kulatá koruna
        g.fillStyle = mix([c1[0] + 18, c1[1] + 22, c1[2] + 6], o.d); g.beginPath(); g.ellipse(sx, base - h * 0.62, w * 0.5, h * 0.36, 0, 0, 7); g.fill();
        g.fillStyle = mix([c1[0] - 8, c1[1] - 6, c1[2] - 4], o.d); g.beginPath(); g.ellipse(sx + w * 0.12, base - h * 0.52, w * 0.36, h * 0.24, 0, 0, 7); g.fill();
      } else {   // smrk: tři patra jehličí, pravá strana tmavší
        for (let t = 0; t < 3; t++) {
          const by = base - h * (0.2 + t * 0.22), ty = base - h * (0.52 + t * 0.26), ww = w * (0.5 - t * 0.12);
          g.fillStyle = mix(c1, o.d); g.beginPath(); g.moveTo(sx - ww, by); g.lineTo(sx, ty); g.lineTo(sx + ww, by); g.fill();
          g.fillStyle = mix([c1[0] - 14, c1[1] - 18, c1[2] - 12], o.d); g.beginPath(); g.moveTo(sx, ty); g.lineTo(sx + ww, by); g.lineTo(sx + ww * 0.1, by); g.fill();
        }
      }
    } else if (o.kind === 'bush') {
      const w = 0.45 * p, c1 = o.h > 0.5 ? [62, 128, 58] : [74, 138, 62];
      g.fillStyle = mix(c1, o.d); g.beginPath(); g.ellipse(sx, base - w * 0.25, w * 0.5, w * 0.3, 0, 0, 7); g.fill();
      g.fillStyle = mix([c1[0] + 14, c1[1] + 16, c1[2] + 6], o.d); g.beginPath(); g.ellipse(sx - w * 0.12, base - w * 0.33, w * 0.28, w * 0.18, 0, 0, 7); g.fill();
    } else if (o.kind === 'rock') {
      const w = 0.4 * p; g.fillStyle = mix([128, 126, 120], o.d); g.beginPath(); g.moveTo(sx - w * 0.5, base); g.lineTo(sx - w * 0.3, base - w * 0.4); g.lineTo(sx + w * 0.1, base - w * 0.5); g.lineTo(sx + w * 0.5, base); g.fill();
      g.fillStyle = mix([98, 96, 92], o.d); g.beginPath(); g.moveTo(sx + w * 0.1, base - w * 0.5); g.lineTo(sx + w * 0.5, base); g.lineTo(sx + w * 0.05, base); g.fill();
    } else if (o.kind === 'pole') {
      const h = 1.1 * p, w = 0.03 * p;
      g.fillStyle = mix([84, 60, 40], o.d); g.fillRect(sx - w / 2, base - h, Math.max(1, w), h);
      g.fillRect(sx - 0.17 * p, base - h * 0.93, 0.34 * p, Math.max(1, 0.025 * p));
      g.fillStyle = mix([200, 210, 214], o.d); [-0.15, 0, 0.15].forEach(q => g.fillRect(sx + q * p - 0.5, base - h * 0.97, 1.5, Math.max(1.5, 0.04 * p)));
    } else if (o.kind === 'house') {
      const big = o.type >= 4 ? 1.5 : 1, w = 0.8 * p, h = 0.5 * big * p, rh = 0.32 * p, walls = [[232, 220, 192], [224, 206, 170], [214, 200, 176]][Math.floor(o.h * 3)];
      g.fillStyle = mix(walls, o.d); g.fillRect(sx - w / 2, base - h, w, h);
      g.fillStyle = mix([181, 80, 47], o.d); g.beginPath(); g.moveTo(sx - w * 0.58, base - h); g.lineTo(sx, base - h - rh); g.lineTo(sx + w * 0.58, base - h); g.fill();
      g.fillStyle = mix([150, 62, 38], o.d); g.beginPath(); g.moveTo(sx, base - h - rh); g.lineTo(sx + w * 0.58, base - h); g.lineTo(sx + w * 0.05, base - h); g.fill();
      g.fillStyle = mix([110, 84, 72], o.d); g.fillRect(sx + w * 0.22, base - h - rh * 0.95, w * 0.1, rh * 0.6);   // komín
      if (o.d < 22 && o.h > 0.35) { for (let c = 0; c < 3; c++) { const ph = ((performance.now() / 2600) + c / 3 + o.h) % 1; g.fillStyle = 'rgba(225,225,225,' + (0.45 * (1 - ph)).toFixed(2) + ')'; g.beginPath(); g.arc(sx + w * 0.27 + ph * w * 0.4, base - h - rh * 0.95 - ph * 0.6 * p, (0.03 + ph * 0.09) * p, 0, 7); g.fill(); } }
      g.fillStyle = mix([96, 62, 38], o.d); g.fillRect(sx - w * 0.07, base - h * 0.55, w * 0.14, h * 0.55);   // dveře
      g.fillStyle = mix([122, 176, 208], o.d); const wh = h * 0.28, wy = base - h * 0.72;
      for (let r = 0; r < (big > 1 ? 2 : 1); r++) { g.fillRect(sx - w * 0.3, wy - r * h * 0.45, w * 0.2, wh); g.fillRect(sx + w * 0.1, wy - r * h * 0.45, w * 0.2, wh); }
    } else if (o.kind === 'ind') {
      const L = IND_LOOK[o.code] || ['#999', '#555', 0.5, 0], w = o.sz * 0.95 * p, h = L[2] * o.sz * p * (o.code === B.TOWER ? 1 : 1);
      const ww = o.code === B.TOWER ? 0.5 * p : w, hh = o.code === B.TOWER ? 1.4 * p : h;
      g.fillStyle = mix(hexRgb(L[0]), o.d); g.fillRect(sx - ww / 2, base - hh, ww, hh);
      if (o.code !== B.TOWER) { g.fillStyle = mix(hexRgb(L[1]), o.d); g.beginPath(); g.moveTo(sx - ww * 0.55, base - hh); g.lineTo(sx - ww * 0.4, base - hh - 0.3 * o.sz * p); g.lineTo(sx + ww * 0.4, base - hh - 0.3 * o.sz * p); g.lineTo(sx + ww * 0.55, base - hh); g.fill(); }
      else { g.fillStyle = mix(hexRgb(L[1]), o.d); g.beginPath(); g.ellipse(sx, base - hh, ww * 0.7, ww * 0.35, 0, 0, 7); g.fill(); }
      if (o.code !== B.TOWER) { g.fillStyle = mix([70, 60, 54], o.d); g.fillRect(sx - ww * 0.12, base - hh * 0.55, ww * 0.24, hh * 0.55); g.fillStyle = mix([122, 176, 208], o.d); for (let q = 0; q < 3; q++) { g.fillRect(sx - ww * 0.42 + q * ww * 0.3 * (q > 0 ? 1.1 : 0), base - hh * 0.8, ww * 0.1, hh * 0.2); } }
      for (let c = 0; c < L[3]; c++) {
        const cxp = sx + ww * (0.15 + 0.2 * c) - 0.04 * p, ch = 0.9 * o.sz * p * 0.6, ty = base - hh - ch;
        g.fillStyle = mix([110, 92, 84], o.d); g.fillRect(cxp, ty, 0.09 * p, ch);
        g.fillStyle = mix([70, 60, 56], o.d); g.fillRect(cxp - 0.01 * p, ty, 0.11 * p, 0.04 * p);
        for (let q = 0; q < 3; q++) { const ph = ((performance.now() / 3200) + q / 3 + c * 0.3) % 1; g.fillStyle = 'rgba(210,210,210,' + (0.5 * (1 - ph)).toFixed(2) + ')'; g.beginPath(); g.arc(cxp + 0.045 * p + ph * 0.25 * p, ty - ph * 0.9 * p, (0.05 + ph * 0.14) * p, 0, 7); g.fill(); }
      }
    } else if (o.kind === 'veh') {
      const v = o.v, tr = isTrain(v), w = (tr ? 0.9 : 0.55) * p, h = (tr ? 0.5 : 0.4) * p, body = tr ? [52, 56, 64] : isBus(v) ? [58, 106, 159] : isMail(v) ? [217, 174, 44] : [168, 68, 50];
      g.fillStyle = mix(body, o.d); g.fillRect(sx - w / 2, base - h, w, h);
      g.fillStyle = mix([200, 215, 225], o.d); g.fillRect(sx - w * 0.38, base - h * 0.85, w * 0.76, h * 0.3);
      g.fillStyle = mix([30, 30, 32], o.d); g.fillRect(sx - w * 0.45, base - h * 0.12, w * 0.2, h * 0.12); g.fillRect(sx + w * 0.25, base - h * 0.12, w * 0.2, h * 0.12);
    } else if (o.kind === 'stop') {
      g.fillStyle = mix([140, 140, 134], o.d); g.fillRect(sx - 0.5 * p, base - 0.08 * p, 1.0 * p, 0.08 * p);
      g.fillStyle = mix([221, 221, 221], o.d); g.fillRect(sx - 0.015 * p, base - 0.9 * p, 0.03 * p, 0.9 * p);
      g.fillStyle = mix([242, 193, 78], o.d); g.fillRect(sx - 0.2 * p, base - 1.1 * p, 0.4 * p, 0.28 * p);
      g.fillStyle = mix([60, 60, 64], o.d); g.fillRect(sx - 0.17 * p, base - 1.06 * p, 0.34 * p, 0.04 * p); g.fillRect(sx - 0.17 * p, base - 0.96 * p, 0.22 * p, 0.03 * p);
      g.fillStyle = mix([112, 84, 60], o.d); g.fillRect(sx + 0.15 * p, base - 0.22 * p, 0.3 * p, 0.04 * p); g.fillRect(sx + 0.17 * p, base - 0.18 * p, 0.03 * p, 0.18 * p); g.fillRect(sx + 0.4 * p, base - 0.18 * p, 0.03 * p, 0.18 * p);   // lavička
    }
    g.restore();
  }
}
const hexRgb = s => { const v = parseInt(s.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; };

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
    gauge(CX + 70, 362, 24, spd / TRUCK_SPEED, 'km/h'); gauge(CX + 130, 362, 22, 0.65, 'palivo');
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
