// Jízda s vozidlem ve 3D světě: pohled z kabiny, zezadu a volná kamera, přístroje a ruční řízení.
// Tlačítka, pedály a pravidla řízení jsou tytéž jako ve 2D (src/driveui.js, src/drive.js); tady je jen kamera v krajině, přepínač pohledů a přístroje. Hru nic z toho nemění.
import { N, TRUCK_SPEED, TRUCK_KMH } from '../../src/config.js';
import { state } from '../../src/state.js';
import { isTrain, isPlane, isBus, isHeli, vehName, curStop, truckKmh, locoOf, modelOf } from '../../src/trucks.js';
import { mountDrive, openDrive, closeDrive, driveFrame } from '../../src/driveui.js';
import { signalLights, nextSignal } from '../../src/traffic.js';
import { watch } from '../../src/motion.js';
import { inTube, inTunnel, isMouth } from '../../src/world.js';
import { S3, now } from './main.js';
import { cover } from './weather3d.js';
import { warmCut } from './see3d.js';
import { mountFly, openFly, closeFly, flyFrame } from './flyui.js';
import { mountWalk, openWalk, closeWalk, walkUi } from './walkui.js';
import { M, surfaceY, groundY, rideY, rideLow, lowAt, inM } from './land.js';

const LENS = 48, NEAR = 0.25, METRES = 300;   // METRES: výškoměr stejně jako v kabině letadla ve 2D (1 pole výšky = 300 m)
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), el = id => document.getElementById(id);
const P = { x: 0, y: 0, z: 0, yaw: 0, pit: 0, rol: 0, lean: 0, dive: 0 }, C = { x: 0, y: 0, z: 0, yaw: 0, pit: 0, rol: 0, h: 0, in: 0, fresh: true };   // P = vozidlo teď, C = vyhlazená kamera
let R = null, root = null, look = 0, lookV = 0, hold = 0, drag = null, text = '', skip = 0, want = false;   // R = { k, mode, eye, back, was }; skip = kolik návratů v historii vyvolalo zavření křížkem
export const riding = () => R && R.k;
export const behind = () => R && R.mode === 'back' ? P : null;   // vozidlo, před kterým se v pohledu zezadu zprůhlední domy (see3d.js)
export const rideMode = () => R && R.mode;

// ---------- otevření a zavření ----------
const record = () => S3.fleet.rec.get(R.k);
// Rozměry podle skutečného modelu: kde sedí řidič (dopředu od středu a výška nad kolejí nebo vozovkou) a jak daleko za vozidlem je kamera zezadu.
function measure(k, r) {
  const q = r && r.kinds[0], len = q ? q.t.len * M : 12; let top = 4; if (q && q.t.pos) { top = 0; for (let i = 1; i < q.t.pos.length; i += 3) top = Math.max(top, q.t.pos[i]); }
  if (isPlane(k) || isHeli(k)) return { eye: [len * (k.heli ? 0.3 : 0.44), clamp(top * 0.5, 1.6, 5)], back: [clamp(len * 1.7, 24, 80), clamp(len * 0.45, 6, 22)] };
  if (k.ship) return { eye: [len * 0.3, clamp(top * 0.75, 3, 12)], back: [clamp(len * 1.4, 26, 90), clamp(len * 0.5, 9, 30)] };
  if (isTrain(k)) return { eye: [len / 2 - 0.6, 3.1], back: [len / 2 + 19, 10] };
  if (k.boat) return { eye: [-len * 0.12, 1.35], back: [10, 4.2] };
  if (k.fun) return { eye: [len * 0.02, 1.25], back: [10, 3.6] };   // osobní auto z garáže
  return { eye: [len / 2 - 0.5, isBus(k) ? 2.3 : 2.2], back: [18, 6.8] };
}
export function openRide(k) {
  if (R) closeRide(); if (!k.out || !state.trucks.includes(k)) return; const g = S3.rig;
  R = { k, mode: '', was: { x: g.gx, z: g.gz, d: g.gd, az: g.gaz, tilt: g.gtilt, follow: g.follow && g.follow.k }, ...measure(k, S3.fleet.rec.get(k)) };
  g.follow = null; g.off = null; g.keys.clear(); watch.k = k; watch.sp = 0; text = ''; look = lookV = hold = 0; document.body.classList.add('ride'); root.style.display = 'block'; setMode('cab'); openDrive(k); openFly(k); openWalk(k);
  if (skip) want = true; else history.pushState({ kabina: 1 }, '');   // tlačítko Zpět v telefonu zavře kabinu, ne stránku
}
export function closeRide(back) {
  if (!R) return; closeFly(); closeWalk(); const g = S3.rig, w = R.was, f = w.follow && S3.fleet.list.find(q => q.k === w.follow); closeDrive(); R = null; watch.k = null; cover.on = false; S3.fleet.hide = null; g.auto = null; g.lens = 0; g.cam.up.set(0, 1, 0); g.size(g.w, g.h); g.look(w.x / M, w.z / M, w.d, w.az, w.tilt, true); g.follow = f || null; g.step(0);
  document.body.classList.remove('ride'); root.style.display = 'none'; state.hudDirty = true; if (!back) { if (want) want = false; else { skip++; history.back(); } }
}
// Kamera se místo vozidla dívá na skokana nebo na místo pádu (flyui.js); null = zpět do kabiny.
function see(fn, back) { if (!R) return; R.over = fn; R.back = fn ? back : measure(R.k, record()).back; setMode(fn ? 'back' : 'cab'); }
// Hráč přesedl do jiného vlastního auta (walkui.js): kabina zůstane otevřená, jen patří jemu.
function swap(k) { if (!R) return; R.k = k; R.over = null; Object.assign(R, measure(k, record())); watch.k = k; watch.sp = 0; text = ''; openDrive(k); openFly(k); setMode('back'); }
function setMode(m) {
  const g = S3.rig, r = record(); R.mode = m; C.fresh = true; look = lookV = 0; root.className = m; for (const b of el('rdmode').children) b.classList.toggle('on', b.dataset.m === m); S3.fleet.hide = m === 'cab' ? R.k : null; if (m === 'back') warmCut();
  if (m === 'free') { g.auto = null; g.lens = 0; g.cam.up.set(0, 1, 0); g.size(g.w, g.h); (R.over ? R.over(P, now) : S3.fleet.pose(r, now, P)); g.look(P.x / M, P.z / M, clamp(R.back[0] * 4, 70, 160), P.yaw + Math.PI + 0.6, 0.5, true); g.follow = r || null; }
  else { g.follow = null; g.auto = step; g.lens = LENS; g.size(g.w, g.h); step(0); }
}

// ---------- kamera ----------
const covered = (fx, fy) => { const x = Math.floor(fx), y = Math.floor(fy); return inM(x, y) && (state.tunnel[y][x] > 0 && (inTunnel(x, y) || isMouth(x, y)) || lowAt(x, y)); };
const under = (fx, fy) => { const x = Math.floor(fx), y = Math.floor(fy); return inM(x, y) && lowAt(x, y); };   // lowAt: i tunel pod silnicí nebo domem (land.js)
function step(dt) {
  const g = S3.rig, k = R.k, cab = R.mode === 'cab'; C.ug = k.ug || (C.ug && C.ug.some(c => Math.hypot(c % N - k.x, Math.floor(c / N) - k.y) < 5) ? C.ug : null); rideLow(C);   // tunel pod silnicí nebo domem: kamera za vozidlem je v něm ještě chvíli po výjezdu
  const r = record(), a = q => C.fresh ? 1 : 1 - Math.exp(-dt * q); if (R.over) R.over(P, now); else if (!S3.fleet.pose(r, now, P) && C.fresh && r) { P.x = r.x; P.y = r.y; P.z = r.z; P.yaw = r.dir || 0; P.pit = P.rol = 0; }   // v depu nebo hangáru kamera stojí, kde byla
  if (hold) look = clamp(look + hold * 1.9 * dt, -2.3, 2.3); else if (!drag && cab) { look *= Math.exp(-dt * 3.2); lookV *= Math.exp(-dt * 2.4); }   // po puštění se pohled z kabiny vrátí dopředu
  if (r && !R.over && r.turned !== C.turned) { C.turned = r.turned; C.fresh = true; }   // vlak se otočil: kamera je rovnou na druhém konci
  const air = isPlane(k) || isHeli(k), rail = isTrain(k); C.yaw += wrap(P.yaw - C.yaw) * a(cab ? (rail || air ? 9 : 7) : 3.2); C.pit += (P.pit - C.pit) * a(5); C.rol += (P.rol - C.rol) * a(6);
  if (Math.hypot(P.x - C.x, P.z - C.z) > 60) C.fresh = true; C.x = P.x; C.z = P.z; C.y += (P.y - C.y) * a(air ? 20 : 11);
  const c = Math.cos(C.yaw), s = Math.sin(C.yaw), p = g.cam.position, fx = P.x / M, fy = P.z / M, ahead = 1.6; let tx, ty, tz;
  if (cab) {
    const [f, h] = R.eye, up = h * Math.cos(C.pit) + f * Math.sin(C.pit); p.set(P.x + c * f, C.y + up, P.z + s * f);
    const floor = under(p.x / M, p.z / M) ? rideY(p.x / M, p.z / M) : air || k.ship || k.boat || k.sink ? -9 : rideY(p.x / M, p.z / M); p.y = Math.max(p.y, floor + (k.fun ? 1 : 1.3));
    const v = C.yaw + look, pit = clamp((C.pit * (air ? 0.8 : 0.7)) * Math.cos(look) - lookV + (air || rail ? 0 : (P.dive || 0) * Math.cos(look)) - (air ? 0.06 : k.ship ? 0.08 : 0.045), -1.2, 1.2), ce = Math.cos(pit); tx = p.x + Math.cos(v) * ce * 20; ty = p.y + Math.sin(pit) * 20; tz = p.z + Math.sin(v) * ce * 20;
    const roll = air ? C.rol * 0.75 * Math.cos(look) : rail || k.ship ? 0 : (P.lean || 0) * Math.cos(look); g.cam.up.set(-Math.sin(v) * Math.sin(roll), Math.cos(roll), Math.cos(v) * Math.sin(roll));
  } else {   // zezadu; v tunelu a těsně před ním klesne pod strop a drží se v ose
    const near = !air && !k.ship && !k.boat && (covered(fx, fy) || covered(fx + c * ahead, fy + s * ahead) || covered(p.x / M, p.z / M)); C.in += ((near ? 1 : 0) - C.in) * a(5); const [D, H] = R.back, q = C.in, w = C.yaw + look * (1 - q), d = D * (1 + (k.drive && k.drive.free ? Math.min(1, k.v / modelOf(k).speed) * 0.14 - (P.dive || 0) * 1.2 : 0)) + ((rail ? D - 13 : 10) - D) * q, e = clamp(Math.atan2(H, D) + lookV, 0.06, 1.3) * (1 - q), dist = Math.hypot(d, H * (1 - q));
    const cx = P.x - Math.cos(w) * Math.cos(e) * dist, cz = P.z - Math.sin(w) * Math.cos(e) * dist, X = cx / M, Z = cz / M, tun = covered(X, Z), low = under(X, Z) ? rideY(X, Z) : groundY(X, Z), h = rail ? 5.1 : 3.7; let y = C.y + 1.6 + Math.sin(e) * dist, floor = low + 1.6;
    if (!tun) for (const [i, j] of [[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]]) floor = Math.max(floor, groundY(X + i, Z + j) + 1 - q * 9);
    y = Math.max(y, floor); y += (low + h - y) * q; if (under(X, Z)) y = Math.min(y, Math.max(low + 2.6, Math.min(low + 5.6, groundY(X, Z) - 0.25))); C.h += (y - C.h) * (y > C.h ? a(12) : a(6)); if (C.fresh || tun) C.h = y; p.set(cx, C.h, cz);
    const l = rail ? 4 : 1; tx = P.x + c * l; ty = C.y + (rail ? -0.5 : 0.4) + q * 1.6; tz = P.z + s * l;   // míří níž, ať vozidlo stojí nad přístroji
    g.cam.up.set(0, 1, 0);
  }
  C.fresh = false; g.cam.lookAt(tx, ty, tz); const far = 3200; if (g.cam.near !== NEAR || g.cam.far !== far) { g.cam.near = NEAR; g.cam.far = far; g.cam.updateProjectionMatrix(); } g.cam.updateMatrixWorld();
  // Ostatní části světa se ptají, kam se kamera dívá a z jaké dálky: dohled, stíny, zvuk, kouř.
  const high = Math.max(0, p.y - groundY(clamp(p.x / M, 0, 1e4), clamp(p.z / M, 0, 1e4))), dir = Math.atan2(tz - p.z, tx - p.x); g.d = g.gd = 40 + Math.min(260, high * (air ? 2.5 : 0.5)); g.az = g.gaz = dir + Math.PI; g.tilt = g.gtilt = 0.2; g.x = g.gx = p.x + Math.cos(dir) * 38; g.z = g.gz = p.z + Math.sin(dir) * 38; g.y = p.y; g.moved++;
  cover.on = under(p.x / M, p.z / M); rideLow(null); return true;
}

// ---------- přístroje ----------
const kmh = v => Math.round(v / TRUCK_SPEED * TRUCK_KMH), dist = d => { const m = d * M; return m < 95 ? Math.round(m / 5) * 5 + ' m' : Math.round(m / 10) * 10 + ' m'; };
function dash() {
  const k = R.k, v = k.out ? truckKmh(k) : 0, top = kmh((isTrain(k) ? locoOf(k) : modelOf(k)).speed), lim = !isPlane(k) && !isHeli(k) && !k.ship && watch.sp > 0 && !(k.drive && k.drive.free) ? Math.min(top, kmh(watch.sp)) : null, st = curStop(k), sig = isTrain(k) ? nextSignal(k, 40) : null, light = sig && signalLights(sig.s).find(q => q.mv === sig.mv);
  const alt = isPlane(k) || isHeli(k) ? Math.round((k.z || 0) * METRES / 10) * 10 : null, note = state.paused || state.speedIndex === 3 ? '⏸ hra stojí' : !k.out ? 'stojí v depu' : k.broken > 0 ? 'porucha' : st ? '→ ' + st.name : '', key = [v, top, lim, alt, note, light && light.green, sig && dist(sig.d)].join('|'); if (key === text) return; text = key;
  el('rdname').innerHTML = '<b>' + vehName(k) + '</b><br>' + note; const A = q => { const t = (-220 + 260 * clamp(q, 0, 1)) * Math.PI / 180; return [50 + Math.cos(t) * 40, 50 + Math.sin(t) * 40]; }, line = q => { const [x, y] = A(q); return x.toFixed(1) + ' ' + y.toFixed(1); }, arc = (q, col) => '<path d="M' + line(0) + ' A40 40 0 ' + (q * 260 > 180 ? 1 : 0) + ' 1 ' + line(q) + '" fill="none" stroke="' + col + '" stroke-width="7" stroke-linecap="round"/>';
  el('rdspeed').innerHTML = '<svg viewBox="0 0 100 92">' + arc(1, 'rgba(255,255,255,.22)') + (v > 0 ? arc(clamp(v / top, 0.01, 1), '#8df09a') : '') + (lim !== null && lim < top ? '<circle cx="' + A(lim / top)[0] + '" cy="' + A(lim / top)[1] + '" r="5.5" fill="#ff5a48"/>' : '') + '<text x="50" y="58" class="n">' + v + '</text><text x="50" y="74">km/h</text></svg>';
  el('rdlim').innerHTML = lim !== null ? '<i class="lim">' + lim + '</i><small>povoleno</small>' : alt !== null ? '<b>' + alt + ' m</b><small>výška</small>' : '<b>' + top + '</b><small>nejvýš km/h</small>'; el('rdsig').style.display = isTrain(k) ? '' : 'none'; el('rdsig').innerHTML = sig ? '<i class="sig ' + (light && light.green ? 'g' : 'r') + '"></i><small>' + dist(sig.d) + '</small>' : '<i class="sig"></i><small>bez návěsti</small>';
}
// Každý snímek po kroku kamery.
export function rideFrame() {
  if (!R) return; const stay = flyFrame(performance.now()) || walkUi(performance.now()); if (!R) return; if (!stay && !state.trucks.includes(R.k) || state.bankrupt) return closeRide(); if (stay) return; driveFrame(10 - 84, 106 - 96, 1); dash(); root.classList.toggle('sunk', R.mode === 'cab' && S3.rig.cam.position.y < surfaceY(Math.floor(S3.rig.cam.position.x / M), Math.floor(S3.rig.cam.position.z / M)));
}

export function initRide() {
  root = document.createElement('div'); root.id = 'cab'; root.style.display = 'none'; root.innerHTML = '<div id="rdhood"></div><div id="rdmode"><button data-m="cab">👁 Kabina</button><button data-m="back">🚚 Zezadu</button><button data-m="free">🎥 Volná</button></div><button id="cabx">✕ Zavřít</button><div id="rdname"></div><div id="rddash"><div id="rdspeed"></div><div id="rdlim"></div><div id="rdsig"></div></div><button class="cablook" id="rdl" aria-label="Rozhlédnout se doleva">◀</button><button class="cablook" id="rdr" aria-label="Rozhlédnout se doprava">▶</button>';
  document.body.append(root); mountDrive(root); mountFly(root, { see, close: () => closeRide() }); mountWalk(root, { see, swap }); el('cabx').onclick = () => closeRide(); el('rdmode').onclick = e => { const b = e.target.closest('button'); if (b && R) setMode(b.dataset.m); };
  for (const [id, d] of [['rdl', -1], ['rdr', 1]]) { const b = el(id); b.addEventListener('pointerdown', e => { hold = d; try { b.setPointerCapture(e.pointerId); } catch (q) { /* syntetická událost */ } }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { hold = 0; }); b.addEventListener('contextmenu', e => e.preventDefault()); }
  root.addEventListener('pointerdown', e => { if (e.target !== root) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { root.setPointerCapture(e.pointerId); } catch (q) { /* syntetická událost */ } });   // tah po krajině = rozhlížení, zezadu objíždění vozidla
  root.addEventListener('pointermove', e => { if (!drag || drag.id !== e.pointerId || !R) return; const m = R.mode === 'cab' ? 2.3 : 1e3, s = R.mode === 'cab' ? 1 : -1; look = clamp(look - (e.clientX - drag.x) / innerWidth * 2.6 * s, -m, m); lookV = clamp(lookV + (e.clientY - drag.y) / innerHeight * 1.2, R.mode === 'cab' ? -0.6 : -0.3, 1); drag.x = e.clientX; drag.y = e.clientY; });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(t, () => { drag = null; });
  addEventListener('popstate', () => { if (skip) { skip--; if (want && !skip) { want = false; if (R) history.pushState({ kabina: 1 }, ''); } return; } if (R) closeRide(true); });
  addEventListener('keydown', e => { if (!R) return; if (e.key === 'Escape') closeRide(); else if (R.mode !== 'free' && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) hold = e.key === 'ArrowLeft' ? -1 : 1; }); addEventListener('keyup', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') hold = 0; });
}
