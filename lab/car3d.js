// Test 3D: vozidla na normální mapě hry se kreslí ze skutečných 3D modelů.
// Každý vůz se vykreslí Three.js do skrytého plátna přesně stejným úhlem, jakým se kreslí mapa, a hra ho vloží na jeho místo v pořadí zezadu dopředu.
// Proto vlak správně zajíždí za domy, stromy a kopce a zbytek hry se nemění. (Háček `view3d.car` v src/renderer.js.)
import * as THREE from './vendor/three.min.js';
import { onRail } from './models/common.js';
import { buildCsd310 } from './models/csd310.js';
import { buildCsd423 } from './models/csd423.js';
import { buildCsd534, PARTS_534 } from './models/csd534.js';
import { buildCsd475, PARTS_475, LEN_475 } from './models/csd475.js';
import { buildCsd751 } from './models/csd751.js';
import { buildCsd556, PARTS_556, LEN_556 } from './models/csd556.js';
import { buildCsd363 } from './models/csd363.js';
import { buildCsd150 } from './models/csd150.js';
import { buildCsd140 } from './models/csd140.js';
import { buildCsd380 } from './models/csd380.js';
import { buildCsd383 } from './models/csd383.js';
import { buildCsd720 } from './models/csd720.js';
import { buildWagon } from './models/wagons.js';
import { buildTruck, TRUCK_LEN } from './models/trucks3d.js';
import { buildBus, BUS_LEN } from './models/buses3d.js';
import { buildHouse, buildForest } from './models/scenery.js';
import { locoOf, modelOf } from '../src/trucks.js';
import { WAGONS, CARGO } from '../src/config.js';
import { offRoad, headingOf } from '../src/drive.js';
import { look } from '../src/seasons.js';

export const LOCO_MODELS = { 8: buildCsd310, 1: buildCsd423, 2: buildCsd534, 4: buildCsd720, 7: buildCsd475, 5: buildCsd751, 3: buildCsd556, 9: buildCsd363, 6: buildCsd150, 11: buildCsd140, 10: buildCsd380, 12: buildCsd383 };   // číslo lokomotivy ve hře (legacyId v eras.js) → funkce, která postaví model; nový model stačí přidat sem

export const LOCO_LEN = { 8: 7.93, 1: 11.92, 2: 18.9, 4: 12.56, 7: LEN_475, 5: 16.5, 3: LEN_556, 9: 16.74, 6: 16.74, 11: 15.74, 10: 18, 12: 18.98 };   // skutečná délka přes nárazníky v metrech (i s tendrem), aby vagóny navazovaly
const LOCO_PARTS = { 2: PARTS_534, 7: PARTS_475, 3: PARTS_556 };   // lokomotivy s tendrem: stroj a tendr stojí na koleji zvlášť
// Háček view3d.train: vlak s 3D modelem → jeho rozměry v polích (1 pole = 12 m), jinak null a hra ho celý nakreslí ve 2D.
const specs = {};
export function train3d(k) { const id = locoOf(k).id; if (stats.failed || stats.lost || !LOCO_MODELS[id]) return null; return specs[id] ??= { len: LOCO_LEN[id] / 12, parts: LOCO_PARTS[id] ? onRail(LOCO_PARTS[id]) : null }; }

const PX = 16 * Math.SQRT2 / 12;   // pixelů mapy na metr (pole = 12 m); svislý metr je × cos 30°
let R3 = null, scene, camera, sun, floor, models = new Map(), sprites = new Map(), used = 0;
export const stats = { renders: 0, hits: 0, failed: '', lost: false, losses: 0 };   // lost = prohlížeč 3D dočasně odebral (na telefonu po návratu do hry), než ho vrátí, kreslí se po staru
const BUDGET = 8; let frame = -1, spent = 0, shadowOf = '';   // nejvýš asi tolik ms na nové obrázky vozů v jednom snímku; kolik už zabraly

function init() {
  const cv = document.createElement('canvas');
  R3 = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); stats.lost = true; stats.losses++; }); cv.addEventListener('webglcontextrestored', () => { stats.lost = false; shadowOf = ''; sun.shadow.map = null; });
  R3.setClearColor(0, 0); R3.shadowMap.enabled = true; R3.shadowMap.autoUpdate = false; R3.setPixelRatio(1);
  scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight(0xeaf2ff, 0x8d9a78, 2.3));
  sun = new THREE.DirectionalLight(0xfff2d8, 3.4); sun.position.set(-6, 27, 13); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 70 }); scene.add(sun);
  floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.35 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 200);
  const d = 80, e = Math.PI / 6; camera.position.set(d * Math.cos(e) * Math.SQRT1_2, d * Math.sin(e), d * Math.cos(e) * Math.SQRT1_2); camera.lookAt(0, 0, 0);   // izometrie 2 : 1 = pohled shora pod úhlem 30°
}
// Sníh na vozech: model se nakreslí podruhé jen bílou barvou, a to na plochy otočené nahoru (střecha, kotel, uhlí v tendru), ne na podvozek. Žádný model se kvůli zimě nemění.
let snowMat = null;
function snowPass(k) {
  snowMat ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { k: { value: 0 } },
    vertexShader: 'varying float up, hy; void main() { vec4 p = vec4(position, 1.0); vec3 n = normal;\n#ifdef USE_INSTANCING\np = instanceMatrix * p; n = mat3(instanceMatrix) * n;\n#endif\nup = normalize(mat3(modelMatrix) * n).y; hy = (modelMatrix * p).y; gl_Position = projectionMatrix * (modelViewMatrix * p); }',
    fragmentShader: 'uniform float k; varying float up, hy; void main() { gl_FragColor = vec4(vec3(0.94, 0.96, 0.98) * (0.84 + 0.16 * up), k * smoothstep(0.45, 0.8, up) * smoothstep(1.1, 1.7, hy)); }' });
  snowMat.uniforms.k.value = k; const vis = floor.visible; floor.visible = false; scene.overrideMaterial = snowMat; R3.autoClear = false;
  try { R3.render(scene, camera); } finally { R3.autoClear = true; scene.overrideMaterial = null; floor.visible = vis; }
}
let reach = 13;   // kam až sahá stín (m od středu); velké podniky ho potřebují dál a jemněji
function aim(r) { reach = r; const s = sun.shadow, k = r / 13; Object.assign(s.camera, { left: -r, right: r, top: r, bottom: -r, far: 70 * k }); s.camera.updateProjectionMatrix(); sun.position.set(-6 * k, 27 * k, 13 * k); s.normalBias = 0.02 * k; const n = r > 20 ? 2048 : 1024; if (s.mapSize.x !== n) { s.mapSize.set(n, n); if (s.map) { s.map.dispose(); s.map = null; } } shadowOf = ''; }
export function forget(key) { models.delete(key); }   // model už není potřeba (jeho obrázky zůstávají)
function model(key, make) {
  let m = models.get(key);
  if (!m) { m = make(); m.root = new THREE.Group(); m.root.add(m.group); m.half ??= m.length / 2 + 1.2; m.up ??= m.half * 0.62 + 4.6; m.down ??= m.half * 0.62 + 0.6; models.set(key, m); }
  return m;
}
// Směr vozu a natočení kol: kola se otáčejí podle dráhy ujeté od minulého snímku.
const seen = new WeakMap();
function motion(it, heading, radius) {
  let a = seen.get(it.k); if (!a) seen.set(it.k, a = []);
  const p = a[it.i];
  if (!p || Math.hypot(it.x - p.x, it.y - p.y) > 1) return a[it.i] = { x: it.x, y: it.y, h: heading, w: 0.6 };
  const ds = Math.hypot(it.x - p.x, it.y - p.y); p.h = heading;
  p.w -= Math.min(0.7, ds * 12 / radius); p.x = it.x; p.y = it.y; return p;
}
function sprite(key, m, heading, pitch, wheel, scale, snow = 0) {
  let s = sprites.get(key);
  if (s) { stats.hits++; sprites.delete(key); sprites.set(key, s); return s; }
  stats.renders++;
  if ((m.reach || 13) !== reach) aim(m.reach || 13);
  const w = m.half, up = m.up, down = m.down, W = Math.max(4, Math.ceil(2 * w * PX * scale)), H = Math.max(4, Math.ceil((up + down) * PX * scale));
  Object.assign(camera, { left: -w, right: w, top: up, bottom: -down }); camera.updateProjectionMatrix();
  R3.setSize(W, H, false); m.update(wheel); m.group.rotation.set(0, 0, pitch); m.root.rotation.y = -heading; m.group.add(floor); floor.visible = m.ground !== false; scene.add(m.root);
  const sh = m.root.uuid + heading + '|' + pitch; if (sh !== shadowOf) { shadowOf = sh; R3.shadowMap.needsUpdate = true; }   // stín se počítá znovu jen pro jiný vůz nebo směr, ne pro každé pootočení kol
  const t0 = performance.now(); R3.render(scene, camera); if (snow) snowPass(snow); scene.remove(m.root);
  if (R3.getContext().isContextLost()) { stats.lost = true; return null; }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(R3.domElement, 0, 0);
  s = { cv, scale, w: 2 * w * PX, h: (up + down) * PX, ox: w * PX, oy: up * PX, n: W * H }; sprites.set(key, s); used += s.n; spent += performance.now() - t0;
  for (const [k, o] of sprites) { if (used < 14e6 || o === s) break; sprites.delete(k); used -= o.n; }   // nejdéle nepoužité obrázky se zahodí (nejvýš asi 56 MB)
  return s;
}
const scaleOf = s => Math.min(12, Math.max(1, 2 ** (Math.ceil(Math.log2(Math.max(1, s)) * 2 - 1e-6) / 2)));   // stupně po √2, aby se při každé změně přiblížení nekreslilo všechno znovu
// Nehybná věc (dům, stromy na poli): obrázek pro dané měřítko plátna, do kterého se právě kreslí.
// late (nepovinné) = { over, last }: snímek už trvá dlouho (over), takže se nic nového nestaví a použije se minulý obrázek z last; když žádný není, vrátí false.
export function still(ctx, id, make, x, y, late) {
  if (stats.failed) return false;
  try {
    if (!R3) init();
    const scale = scaleOf(ctx.getTransform().a), key = id + '|' + scale.toFixed(1), wait = late && late.over && !sprites.has(key), sp = wait ? late.last.get(id) : sprites.has(key) ? sprite(key) : sprite(key, model(id, make), 0, 0, 0, scale); if (late) { if (wait) late.wait = true; late.last.delete(id); if (sp) late.last.set(id, sp); } if (!sp) return false;
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(sp.cv, x - sp.ox, y - sp.oy, sp.w, sp.h); return true;
  } catch (e) { stats.failed = String(e && e.message || e); console.warn('Test 3D: ' + stats.failed); return false; }
}
export const drawHouse3d = (ctx, type, h, h2, x, y) => { const v = Math.floor(h * 97 + h2 * 31) % 12; return still(ctx, 'H' + type + '.' + v, () => buildHouse(type, v), x, y); };
export const drawForest3d = (ctx, n, h, x, y) => { const v = Math.floor(h * 9); return still(ctx, 'F' + n + '.' + v, () => buildForest(n, v), x, y); };
// Příprava 3D předem (při spuštění hry), aby se hra nezasekla až u prvního vlaku.
export function warm3d() { if (stats.failed || R3) return; try { init(); sprite('warm', model('L1', LOCO_MODELS[1]), 0, 0, 0, 2); } catch (e) { stats.failed = String(e && e.message || e); console.warn('3D: ' + stats.failed); } }
const q = (v, step) => Math.round(v / step) * step;

const keyOf = (id, h, pitch, wheel, scale) => [id, h.toFixed(2), pitch.toFixed(2), wheel.toFixed(2), scale.toFixed(1), look.level].join('|');   // look.level: sníh (seasons.js), při změně období se obrázky udělají znovu
const paste = (ctx, sp, x, y) => { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(sp.cv, x - sp.ox, y - sp.oy, sp.w, sp.h); };
// Vloží obrázek vozidla na mapu; nový kreslí jen, když na něj v tomhle snímku zbývá čas. mo = pohyb vozidla (pamatuje si minulý obrázek).
function put(ctx, id, m, mo, h, pitch, wheel, scale, snow, x, y, now) {
  const key = keyOf(id, h, pitch, wheel, scale);
  if (frame !== now) { frame = now; spent = 0; }
  const late = spent > BUDGET && !sprites.has(key) && mo.sp && mo.sp.id === id && mo.sp.scale === scale;   // snímek už trvá dlouho: vůz zůstane při minulém obrázku, nový přijde příště
  const sp = late ? mo.sp : sprite(key, m, h, pitch, wheel, scale, snow); if (!sp) return false;
  sp.id = id; mo.sp = sp; paste(ctx, sp, x, y); return true;
}
// ---- Auta a autobusy (háček view3d.road) ----
// Která vozidla mají model (podle id v src/eras.js); ostatní se kreslí po staru ve 2D.
export const hasRoad3d = id => !!(TRUCK_LEN[id] || BUS_LEN[id]);
const turns = new WeakMap();
// Plynulé zatáčení: simulace otočí auto naráz uprostřed křižovatky, model se dotočí během další půlky pole. Vrací úhel jízdy; hra podle něj posune auto i do pruhu. Jen kresba, stav hry se nemění.
export function roadHeading(k) {
  if (stats.failed || stats.lost || !hasRoad3d(modelOf(k).id)) return null;   // bez modelu: poloha i kresba po staru
  const off = offRoad(k), to = off ? headingOf(k) : (k.face || 0) * Math.PI / 2; let a = turns.get(k); if (!a) turns.set(k, a = { x: k.x, y: k.y, h: to, w: 0.6 });
  const ds = Math.hypot(k.x - a.x, k.y - a.y), left = Math.atan2(Math.sin(to - a.h), Math.cos(to - a.h)); a.x = k.x; a.y = k.y; if (Math.abs(left) > 1.8) a.fast = 3; else if (!left) a.fast = 1;   // otočení zpátky na zastávce proběhne rychleji
  if (ds > 1) a.h = to; else if (off) { a.h = to; a.w -= Math.min(0.7, ds * 12 / 0.5); } else { const st = ds * Math.PI * (a.fast || 1); a.h = Math.abs(left) <= st + 1e-6 ? to : a.h + Math.sign(left) * st; a.w -= Math.min(0.7, ds * 12 / 0.5); } return a.h;
}
// v = { id modelu, cargo, load, cap, heading, rise = o kolik px výš je předek než zadek na délku pole }
export function drawRoad3d(ctx, k, v, x, y, s, now) {
  if (stats.failed || stats.lost || !hasRoad3d(v.id)) return false;
  try {
    if (!R3) init(); if (frame !== now) { frame = now; spent = 0; }
    const truck = !!TRUCK_LEN[v.id], full = !truck || v.cargo === 'mail' ? 0 : Math.ceil(Math.min(1, v.load / v.cap) * 3) / 3, id = 'R' + v.id + (truck ? v.cargo + full.toFixed(1) : ''), mo = turns.get(k) || {};
    const wait = () => { v.wait = true; const o = mo.sp; if (!o || o.id !== id) return false; paste(ctx, o, x, y); return true; };   // snímek už trvá dlouho: zatím minulý obrázek (i z jiného přiblížení), nebo 2D kresba; nový přijde v dalším snímku
    if (spent > BUDGET && !models.has(id)) return wait();
    const t0 = performance.now(), fresh = !models.has(id), m = model(id, () => truck ? buildTruck(v.id, v.cargo, full, CARGO[v.cargo] || CARGO.wood) : buildBus(v.id)); if (fresh) spent += performance.now() - t0;
    const TAU = Math.PI * 2, deg = Math.PI / 180, h = ((q(v.heading, 10 * deg) % TAU) + TAU) % TAU, pitch = q(Math.atan2(v.rise / (PX * Math.cos(Math.PI / 6)), 12), 2 * deg), scale = scaleOf(s);
    const period = TAU / m.spokes, n = scale > 5 ? 4 : scale > 2.5 ? 2 : 1, wheel = n === 1 ? 0 : (((Math.round(mo.w / period * n) % n) + n) % n) * period / n;   // kola: stačí pootočení v rámci jedné loukotě, z dálky se neotáčejí
    const key = keyOf(id, h, pitch, wheel, scale); if (spent > BUDGET && !sprites.has(key)) return wait();
    return put(ctx, id, m, mo, h, pitch, wheel, scale, look.snow * (!truck || v.cargo === 'mail' || v.cargo === 'water' ? 0.95 : 0.5), x, y, now);
  } catch (e) { stats.failed = String(e && e.message || e); console.warn('3D: ' + stats.failed); return false; }
}

export function drawCar3d(ctx, it, x, y, s, pose, now) {
  if (stats.failed) return false;
  try {
    if (!R3) init();
    const k = it.k, loco = it.i <= 0, tender = it.i < 0; let id, m;
    if (loco) { const l = locoOf(k); if (!LOCO_MODELS[l.id]) return false; id = 'L' + l.id; m = model(id, LOCO_MODELS[l.id]); if (tender) { if (!m.tender) return true; const all = m; id += 't'; m = model(id, () => all.tender); } }
    else {
      const w = (k.wagons || [])[it.i - 1] || { cargo: 'coal', load: 0 }, cap = (WAGONS.find(v => v.cargo === w.cargo) || WAGONS[0]).cap, full = w.cargo === 'pax' || w.cargo === 'mail' ? 0 : Math.ceil(Math.min(1, (w.load || 0) / cap) * 3) / 3;
      id = 'W' + w.cargo + full.toFixed(1); m = model(id, () => buildWagon(w.cargo, full, CARGO[w.cargo] || CARGO.wood));
    }
    const mo = motion(it, pose.heading, m.radius), TAU = Math.PI * 2, deg = Math.PI / 180;
    const h = ((q(mo.h, 3 * deg) % TAU) + TAU) % TAU, pitch = q(Math.atan2(pose.rise / (PX * Math.cos(Math.PI / 6)), 12), 2 * deg), scale = scaleOf(s), wheel = loco ? ((q(mo.w, TAU / (scale > 4 ? 16 : 8)) % TAU) + TAU) % TAU : 0;   // z dálky stačí 8 poloh kol
    if (!put(ctx, id, m, mo, h, pitch, wheel, scale, look.snow * (loco ? 0.62 : /^W(pax|mail)/.test(id) ? 0.95 : 0.5), x, y, now)) return false;   // náklad musí zůstat i pod sněhem poznat
    if (loco && m.chimney && k.v > 0) {   // kouř z komína
      const c = m.chimney, cx = c.x * Math.cos(h), cz = c.x * Math.sin(h), px = x + (cx - cz) * PX * Math.SQRT1_2, py = y + (cx + cz) * PX * Math.SQRT1_2 / 2 - c.y * PX * 0.866 - Math.sin(pitch) * c.x * PX * 0.866;
      ctx.save(); for (let j = 0; j < 7; j++) { const t = (now * 0.55 + j / 7) % 1, r = 0.8 + t * 4.2; ctx.globalAlpha = 0.5 * (1 - t) ** 1.4; ctx.fillStyle = j % 2 ? '#d9d9d6' : '#bfc0be'; ctx.beginPath(); ctx.arc(px - Math.cos(h - Math.PI / 4) * t * 9 + Math.sin(j * 5 + t * 5) * t * 1.6, py - t * 15, r, 0, 6.2832); ctx.fill(); } ctx.restore();
    }
    return true;
  } catch (e) { stats.failed = String(e && e.message || e); console.warn('Test 3D: ' + stats.failed); return false; }   // telefon bez WebGL: zůstane 2D kresba
}
