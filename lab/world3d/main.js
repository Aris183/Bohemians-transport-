// 3D svět, hlavní svět hry: spustí stejnou simulaci jako hra (src/gameLoop.js nad src/state.js) a kreslí ji celou ve 3D. Tady je jen složení scény, hlavní smyčka a kvalita; rozhraní je v ui.js.
import { garageFrame } from './garage3d.js';
import { initFlood, floodFrame } from './floodzone.js';
import { initValley, valleyFrame } from './valley3d.js';
import { WebGLRenderer, Scene, Fog, Vector3 } from '../vendor/three.min.js';
import { NY, N, setMapSize, MAP_SIZES, DEFAULT_SIZE, TERRAINS, TOWN_COUNTS, INDUSTRY_COUNTS, WATER_COUNTS } from '../../src/config.js';
import { state, resetGame } from '../../src/state.js';
import { generateWorld } from '../../src/generation.js';
import { loadReal, isRealKind, REAL_MAPS } from '../../src/cesko.js';
import { buildTestWorld, TEST_SIZE } from '../../src/testworld.js';
import { update } from '../../src/gameLoop.js';
import { syncPrices } from '../../src/economy.js';
import { loadGame, loadText, saveGame } from '../../src/saves.js';
import { startLevel, LEVELS, DIFF_DEFAULT } from '../../src/difficulty.js';
import { initRivals, RIVAL_LEVELS, RIVAL_DEFAULT } from '../../src/rivals.js';
import { takeCarry } from '../../src/gamelist.js';
import { settings, loadSettings } from '../../src/settings.js';
import { layers, worldMaterial } from './tex.js';
import { SETS, syncSeason, flow } from './season.js';
import { gridFrame } from './gridview.js';
import { World3, stats } from './chunks.js';
import { Herds } from './farmlife.js';
import { People } from './people3d.js';
import { Fleet } from './vehicles.js';
import { Moving } from './moving.js';
import { initSky, resetSky, skyFrame, skyTick } from './skydive.js';
import { initTowers } from './rozhled3d.js';
import { initLift, liftFrame } from './lanovka3d.js';
import { initBuoys, buoysFrame } from './buoys3d.js';
import { initJobs3, jobs3Frame } from './jobs3d.js';
import { initGrit, gritFrame } from './sypace3d.js';
import './walls.js';   // pevné zdi a kmeny pro řízení
import { initWalk, walkFrame } from './walk3d.js';
import { heroFrame } from './heroview.js';
import { Lifts } from './lifts3d.js';
import { SandBoats } from './sandpit3d.js';
import { Wakes } from './boats3d.js';
import { Skids } from './skids3d.js';
import { demoTraffic, DEMO_YEAR } from './demo.js';
import { Rig, HOME } from './camera.js';
import { sky, lights, water, FOG, SUN } from './sky.js';
import { Canals } from './canals3d.js';
import { Locks3 } from './locks3d.js';
import { Falls } from './dam3d.js';
import { M } from './land.js';
import { AutoQuality, Pace } from './autoq.js';
import { initUI, refresh, names, noWebGL, hint } from './ui.js';
import { prepareStress, startProbe, probeFrame, probeTick, stressText } from './zatez3.js';
import { initMenu3, run, cannot, offer2d, markKept } from './menu3.js';
import { initBuild, buildFrame, pickTool, openGroup, groupOpen } from './build.js';
import { initPlace, placeFrame } from './place.js';
import { pressTick } from './press.js';
import { storyTick } from './story3.js';
import { lessonTick } from './vyuka3d.js';
import { startStory, STARTS } from '../../src/story.js';
import { initMap, mapFrame } from './mapa.js';
import { initSound3, soundTick } from './sound3d.js';
import { initNight, nightFrame } from './night.js';
import { initWeather, weatherFrame, resetWeather } from './weather3d.js';
import { initPower, powerFrame } from './powerview.js';
import { initRide, rideFrame, closeRide, behind, riding } from './ride.js';
import { initSee, cutFrame } from './see3d.js';
import { initTopbar, openMore } from './topbar.js';
import { useBends } from '../../src/roadbend.js';
import { initPops, popsFrame } from './pops.js';
import { initBlinkers, blinkFrame } from './blinkers.js';
import { initOps, opsTick, opsFrame, resetOps, tapped, pressed } from './ops.js';

// Kvalita: pixely, dohled podrobností (m; car = podrobná auta, hero a mid = podrobné a střední stromy, life = dobytek a kupky sena, work = práce na polích, jen na vysoké), stíny. Bez ruční volby (view.fixed) začne na střední a stupeň hlídá autoq.js.
export const QUALITY = {
  low:    { px: 1,   fine: 85,  mid: 60,  hero: 20, life: 0,   tree: 420,  shadow: 0,    map: 0,    every: 1, car: 60 },
  medium: { px: 1.5, fine: 190, mid: 130, hero: 42, life: 150, tree: 800,  shadow: 420,  map: 1024, every: 2, car: 130 },
  high:   { px: 2,   fine: 370, mid: 170, hero: 65, life: 200, tree: 1300, shadow: 800,  map: 2048, every: 1, car: 200, work: true },
  ultra:  { px: 2,   fine: 520, mid: 260, hero: 100, life: 260, tree: 1900, shadow: 950,  map: 2048, every: 1, car: 320, work: true, rich: true },
};
const weak = navigator.deviceMemory && navigator.deviceMemory <= 3;   // telefon s málo pamětí začne na nízké, automatika kvalitu případně zvedne
export const view = { quality: weak ? 'low' : 'medium', fixed: false, fps: false, eco: false, grid: 'build', ready: false };
try { Object.assign(view, JSON.parse(localStorage.getItem('bohemian-transport-svet-view') || '{}')); } catch (e) { /* výchozí */ } view.ready = false; if (!QUALITY[view.quality]) view.quality = 'medium'; if (view.quality === 'high' || view.quality === 'ultra') view.fixed = true;   // vysokou a ultra vybírá jen hráč
export const keepView = () => { try { localStorage.setItem('bohemian-transport-svet-view', JSON.stringify({ quality: view.quality, fixed: view.fixed, fps: view.fps, eco: view.eco, grid: view.grid, map: view.map, asked: view.asked })); } catch (e) { /* zakázané úložiště */ } };

const canvas = document.getElementById('v'); let gl = null, scene, rig, world, herds, people, fleet, moving, lifts, canals, locks3, falls, sandBoats, wakes, skids, sun, skyM, waterM, mat, mats = [], lostTimer = 0;
export const S3 = { get rig() { return rig; }, get world() { return world; }, get fleet() { return fleet; }, get skids() { return skids; }, get herds() { return herds; }, get people() { return people; }, get moving() { return moving; }, get lifts() { return lifts; }, get canals() { return canals; }, get locks3() { return locks3; }, get sandBoats() { return sandBoats; }, get wakes() { return wakes; }, get gl() { return gl; }, get scene() { return scene; }, stats, state, view, frame: { calls: 0, tris: 0, ms: 0, fps: 0 } }; window.SVET = S3;   // pro testy a ladění

function setup() {
  const opt = { alpha: false, antialias: true, powerPreference: 'high-performance' };   // plátno bez průhlednosti: průhledné stavby (see3d.js) zapisují krytí i do obrazu
  try { gl = new WebGLRenderer({ canvas, context: canvas.getContext('webgl2', opt), ...opt }); } catch (e) { gl = null; } if (!gl) return false;
  scene = new Scene(); scene.fog = new Fog(FOG, 400, 2500); const tex = layers(Math.min(4, gl.capabilities.getMaxAnisotropy())), car = worldMaterial(tex, SETS.car); mat = worldMaterial(tex); mats = [mat, car, worldMaterial(tex, SETS.con), worldMaterial(tex, SETS.leaf), worldMaterial(tex, SETS.land, true), worldMaterial(tex, SETS.con, true), worldMaterial(tex, SETS.leaf, true)]; const l = lights(scene); sun = l.sun; scene.add(skyM = sky()); scene.add(waterM = water()); initWeather(scene, l, skyM, waterM);
  useBends(true); world = new World3(scene, mat, mats[2], mats[3]); herds = new Herds(scene, mats[2]); people = new People(scene, car); canals = new Canals(scene, waterM); initValley(scene, waterM.material); locks3 = new Locks3(scene, mats[2]); falls = new Falls(scene); fleet = new Fleet(scene, car); initNight(scene, l, skyM, waterM, fleet); moving = new Moving(scene, car); initSky(scene, moving); initWalk(scene, moving); initBlinkers(scene); initJobs3(scene); initGrit(scene, car); initBuoys(scene); initLift(scene); lifts = new Lifts(scene, car, moving.arm.geometry); sandBoats = new SandBoats(scene, car); wakes = new Wakes(scene); skids = new Skids(scene); rig = new Rig(canvas, { tap: (x, y) => tapped(x, y), press: (x, y) => pressed(x, y), unfollow: () => { rig.follow = null; state.hudDirty = true; } });
  gl.info.autoReset = false; gl.shadowMap.autoUpdate = false; gl.shadowMap.type = 1; applyQuality(); addEventListener('resize', resize); resize();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lostTimer = setTimeout(() => noWebGL('Prohlížeč 3D kreslení ukončil (nejspíš došla paměť grafiky).'), 4000); }); canvas.addEventListener('webglcontextrestored', () => { clearTimeout(lostTimer); }); return true;
}
export function applyQuality() {
  const q = QUALITY[view.quality]; gl.setPixelRatio(Math.min(q.px, devicePixelRatio || 1)); const on = q.shadow > 0; if (gl.shadowMap.enabled !== on) { gl.shadowMap.enabled = on; mats.forEach(m => { m.needsUpdate = true; }); } sun.castShadow = on; if (on && sun.shadow.mapSize.x !== q.map) { sun.shadow.mapSize.set(q.map, q.map); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } if (rig) resize();
}
function resize() { const w = innerWidth, h = innerHeight; gl.setSize(w, h, false); rig.size(w, h); }

// ---------- spuštění hry ----------
export function start(o) {
  let msg = null;
  if (o.slot !== undefined) msg = loadGame(o.slot); else if (o.text !== undefined) msg = loadText(o.text); else if (o.test) { setMapSize(TEST_SIZE); resetGame(); state.startYear = o.year || DEMO_YEAR; generateWorld(7, 'flat', 'none'); buildTestWorld(); syncPrices(); demoTraffic(); } else if (!o.stress) { setMapSize(o.size); resetGame(); state.startYear = o.story > 1 ? STARTS[o.story] : o.year || state.startYear; generateWorld(o.seed, o.terrain, o.towns, o.industry, o.water); startLevel(o.diff); initRivals(o.rivals, o.sabotage); if (o.story && state.real) startStory(o.story); }
  if (msg) return msg; closeRide(); syncSeason(true); resetWeather(); syncPrices(); state.pops = []; state.paused = false; const cam = state.cam; state.newsYear = o.nova && !o.story ? state.startYear : null; if (state.speedIndex === 3) state.speedIndex = 0; fleet.reset(); world.reset(); moving.reset(); skids.clear(); resetSky(); openGroup(null); pickTool(null); resetOps(); waterM.userData.fit(); fleet.tick(performance.now());
  const t = state.towns.slice().sort((a, b) => b.pop - a.pop)[0], c = o.test ? [30, 38, 430] : t ? [t.x, t.y, 420] : [N / 2, NY / 2, 520]; rig.follow = null; if (cam) rig.look(...cam, true); else rig.look(c[0], c[1], c[2], HOME.az, HOME.tilt, true); rig.step(0); world.lod(rig.cam.position, lodNow(), 0); view.ready = false; todo = 0; markKept(); document.getElementById('busy').className = ''; names(true); refresh(true); return null;
}

// ---------- smyčka ----------
export let now = 0;   // čas snímku: kamera v kabině i vozidla počítají polohu ke stejnému okamžiku
const Qn = { fine: 0, mid: 0, tree: 0, far: 0 }, v3 = new Vector3(); let todo = 0, last = performance.now(), nFrame = 0, sumMs = 0, tF = last, shN = 0; const auto = new AutoQuality('medium');
function lodNow() { const q = QUALITY[view.quality]; world.treeDetail(!!q.rich); Qn.fine = q.fine; Qn.mid = q.mid; Qn.tree = q.tree; Qn.far = Math.min(7000, rig.d * 3.2 + 900); scene.fog.near = Qn.far * 0.42; scene.fog.far = Qn.far; return Qn; }
export function project(x, y, z, o) { v3.set(x, y, z).project(rig.cam); o.x = (v3.x + 1) / 2 * rig.w; o.y = (1 - v3.y) / 2 * rig.h; o.z = v3.z; return o; }
// Odsazení stínu od povrchu roste s velikostí bodu mapy stínů: zblízka pár centimetrů, aby stín navazoval i pod autem a letadlem na zemi, z dálky víc, aby se plochy nestínily samy. Hloubka je jen kolem scény, ať je přesná.
function shadowDepth(R, map) { const c = sun.shadow.camera, dot = 2 * R / map, D = R * 1.05 + 160; c.near = Math.max(10, 1000 - D); c.far = 1000 + D; c.updateProjectionMatrix(); sun.shadow.bias = -(0.04 + dot * 0.45) / (c.far - c.near); sun.shadow.normalBias = 0.02 + dot * 0.8; }
function shadows(q) {   // slunce svítí na okolí cíle kamery; mapa stínů se posouvá po celých bodech, aby se okraje nechvěly
  if (!q.shadow) return; const c = sun.shadow.camera, R = Math.min(q.shadow, Math.max(70, rig.d * 0.75)); if (Math.abs(c.right - R) > R * 0.12) { c.left = c.bottom = -R; c.right = c.top = R; shadowDepth(R, q.map); }
  const s = 2 * c.right / q.map * 4, f = rig.d * 0.12, x = Math.round((rig.x - Math.cos(rig.az) * f) / s) * s, z = Math.round((rig.z - Math.sin(rig.az) * f) / s) * s; sun.target.position.set(x, 0, z); sun.position.set(x + SUN.x * 1000, SUN.y * 1000, z + SUN.z * 1000); sun.target.updateMatrixWorld(); if (shN++ % q.every === 0) gl.shadowMap.needsUpdate = true;
}
const device = () => { const g = gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return { quality: { low: 'nízká', medium: 'střední', high: 'vysoká', ultra: 'ultra' }[view.quality], w: gl.domElement.width, h: gl.domElement.height, gpu: x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)).replace(/</g, '').slice(0, 60) : '' }; };   // do výsledku zátěžové zkoušky
const pace = new Pace(); let eye = 0, still = 0;
// Zastavená hra a kamera v klidu (déle než půl sekundy): obraz se skoro nemění, stačí 30 snímků.
function resting(t) { const e = rig.gx + rig.gz * 3 + rig.gd * 7 + rig.gaz * 1000 + rig.gtilt * 5000; if (e !== eye || !state.paused || !view.ready || riding()) { eye = e; still = t; } return t - still > 500; }
function frame(t) {
  requestAnimationFrame(frame); if (!pace.take(t, view.eco || resting(t))) return; const gap = t - last, dt = Math.min(0.1, gap / 1000), t0 = performance.now(); last = t; if (document.hidden || !world.list.length) return; if (garageFrame(gl)) return; const q = QUALITY[view.quality], p = rig.cam.position;
  now = t0; buildFrame(dt); rig.step(dt); placeFrame(); flow(dt); const L = lodNow(); weatherFrame(dt, rig, view.quality, L); nightFrame(dt, rig, t0, L.far, world.list); rideFrame(); cutFrame(dt, behind()); world.lod(p, L, q.shadow ? Math.min(q.shadow, rig.d + 200) : 0); world.trees(rig.cam, q); herds.frame(dt, rig.cam, q, state.paused || state.speedIndex === 3, stats.builds); people.frame(dt, rig.cam, q, stats.builds); const left = world.work(view.ready ? 7 : 40, L.far);
  if (!view.ready && left) { todo = Math.max(todo, left); const pc = Math.round(100 * (1 - left / todo)); document.getElementById('busyT').textContent = 'Stavím krajinu… ' + pc + ' %'; document.getElementById('busyP').style.width = pc + '%'; }
  if (!view.ready && !left) { view.ready = true; document.getElementById('busy').className = 'off'; if (state.stress) startProbe(); }
  fleet.frame(now, rig.cam, Math.min(L.far * 0.75, 2600), q.fine * 1.2, q.shadow, q.car); valleyFrame(); moving.frame(dt, rig, state.paused || state.speedIndex === 3 ? 0 : 1, q); blinkFrame(fleet, now, p); skyFrame(dt, now, riding()); walkFrame(dt, now); jobs3Frame(dt, now, riding()); gritFrame(dt, now, rig, fleet, view.quality); lifts.frame(fleet.part(now), world, rig.cam, L.far, q.shadow); sandBoats.frame(dt, !(state.paused || state.speedIndex === 3), rig.cam, L.far, q.shadow); wakes.frame(fleet, now, rig.cam); locks3.frame(); falls.frame(dt, rig.cam.position); canals.frame(); buoysFrame(now, rig.cam); liftFrame(now, rig.cam); waterM.material.uniforms.time.value = t / 1000 % 1000; shadows(q); names(false); gridFrame(dt, rig, view, project); mapFrame(t); opsFrame(); popsFrame(t); powerFrame(t, rig); floodFrame(t);
  heroFrame(gl, t); gl.info.reset(); gl.render(scene, rig.cam); const F = S3.frame, ms = performance.now() - t0; F.calls = gl.info.render.calls; F.tris = gl.info.render.triangles; F.ms = ms; nFrame++; sumMs += ms; if (state.stress && view.ready) probeFrame(gap, ms, device, view.quality);
  if (!view.ready || view.fixed && view.quality !== 'low') auto.reset(); else { const to = auto.feed(gap, view.quality); if (auto.stuck) offer2d(); if (to && !view.fixed) { view.quality = to; applyQuality(); keepView(); } }
  if (t - tF > 1000) { F.fps = nFrame * 1000 / (t - tF); F.avg = sumMs / nFrame; document.getElementById('fps').textContent = view.fps || state.stress ? Math.round(F.fps) + ' FPS · ' + F.calls + ' volání · ' + Math.round(F.tris / 1000) + ' tis.' + (state.stress ? stressText() : '') : ''; nFrame = 0; sumMs = 0; tF = t; }
}
function tick() {
  if (!world.list.length) return; if (!state.paused) { const t0 = state.stress ? performance.now() : 0; update(); if (t0) probeTick(performance.now() - t0); } soundTick(0.05); pressTick(); storyTick(); lessonTick(); syncSeason(); if (state.autosave) { state.autosave = false; if (settings.autosave !== false && N !== TEST_SIZE && !state.stress && !saveGame('auto')) hint('Automatické uložení se nepodařilo, úložiště prohlížeče je plné nebo zakázané.'); }   // jako v main.js, ale do pozic 3D světa
  if (!riding()) state.cam = [rig.gx / M, rig.gz / M, rig.gd, rig.gaz, rig.gtilt];   // ukládá se se hrou (saves.js)
  fleet.tick(performance.now()); moving.tick(fleet); skyTick(); const done = world.check(2.5); if (done) { moving.scan(); sandBoats.scan(); } canals.tick(); lifts.tick(world, done); wakes.tick(fleet); skids.tick(fleet); opsTick();
}

// Co chce hráč spustit (adresu skládá src/menu.js): ?nova&size=…, ?test=rok, ?hra=pozice, ?prenos = hra předaná z hlavního menu, ?hned = Testovací svět pro testy. Nic z toho = zpět do hlavního menu.
function wanted(u) {
  const one = (k, list, d) => (Object.keys(list).includes(u.get(k)) ? u.get(k) : d);
  if (u.has('nova')) return { nova: true, year: +u.get('year') >= 1918 && +u.get('year') <= 2100 ? +u.get('year') : undefined, size: isRealKind(u.get('terrain')) ? REAL_MAPS[u.get('terrain')].size : MAP_SIZES.find(s => String(s) === u.get('size')) || DEFAULT_SIZE, terrain: isRealKind(u.get('terrain')) ? u.get('terrain') : one('terrain', TERRAINS, 'hills'), towns: one('towns', { ...TOWN_COUNTS, apart: 1 }, 'mid'), industry: one('industry', INDUSTRY_COUNTS, 'mid'), water: one('water', WATER_COUNTS, 'mid'), rivals: one('rivals', RIVAL_LEVELS, RIVAL_DEFAULT), sabotage: u.get('sabotage') !== '0', diff: one('diff', LEVELS, DIFF_DEFAULT), story: u.has('pribeh') && ([2, 3, 4, 5, 6].includes(+u.get('kapitola')) ? +u.get('kapitola') : 1) };
  if (u.has('zatez')) return { stress: Math.max(10, Math.min(1000, +u.get('zatez') || 250)), terrain: isRealKind(u.get('terrain')) ? u.get('terrain') : 'csr2', secs: +u.get('doba') || 60 };   // terrain a doba zkracují test
  if (u.has('test')) return { test: true, year: +u.get('test') || undefined }; if (u.has('hra')) return { slot: u.get('hra') }; if (u.has('prenos')) { const text = takeCarry(); return text ? { text } : null; } return null;
}
loadSettings();
if (new URLSearchParams(location.search).has('bezgl') || !setup()) noWebGL(); else {
  const u = new URLSearchParams(location.search), o = wanted(u); initUI(); initMenu3(!u.has('hned')); initPlace(scene); initOps(scene); initBuild(scene, openMore); initTopbar(); initMap(); initPower(scene, groupOpen); initFlood(scene); initSound3(); initRide(); initTowers(); initPops(); initSee([[0, 2, 3], [4, 5, 6]].map(([a, b, c]) => ({ land: mats[a], con: mats[b], leaf: mats[c] })), gl.getContext().getParameter(gl.getContext().SAMPLES)); setInterval(tick, 50); requestAnimationFrame(frame);
  if (u.has('hned')) { view.asked = true; start({ test: true }); } else if (!o) location.replace('../'); else { try { history.replaceState(null, '', location.pathname); } catch (e) { /* jen adresa */ } if (isRealKind(o.terrain)) loadReal(o.terrain).then(() => o.stress && new Promise(r => { document.getElementById('busyT').textContent = 'Vytvářím krajinu…'; setTimeout(r, 60); }).then(() => prepareStress(o)).then(() => true)).then(() => run(o, cannot), () => cannot('Skutečnou mapu se nepodařilo stáhnout. Zkontroluj připojení a zkus to znovu.')); else run(o, cannot); }   // po obnovení stránky se hra neotevře znovu od začátku, hlavní menu nabídne Pokračovat
}
