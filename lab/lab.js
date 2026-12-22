// Grafická laboratoř: 3D okno s modely vozidel, výběr tlačítky ◀ ▶ (Three.js, jen v této složce). Hra v kořeni o tomhle souboru neví.
import * as THREE from './vendor/three.min.js';
import { MODELS } from './models/index.js';

const box = document.getElementById('v3d'), cv = document.getElementById('v3dc');
const title = document.getElementById('v3dn'), note = document.getElementById('v3di');
let started = false, renderer, scene, camera, rail, road, loco = null, pick = 0, angle = 0, puffs = [], t0 = 0, rotY = -0.6, rotX = 0.22, dist = 13, running = false;

const mat = (c, r = 0.7, m = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const M = { steel: mat(0x8a8f96, 0.4, 0.8), wood: mat(0x4a3626, 0.95, 0) };

function init() {
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  renderer.shadowMap.enabled = true; renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  scene = new THREE.Scene(); scene.background = new THREE.Color(0xb8d4ea); scene.fog = new THREE.Fog(0xb8d4ea, 40, 90);
  camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xdfeaff, 0x6a7a55, 0.9));
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.2); sun.position.set(-6, 12, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 10, bottom: -10, near: 1, far: 40 }); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), mat(0x7a9a62, 1, 0)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  rail = new THREE.Group(); road = new THREE.Group(); scene.add(rail, road);   // koleje pro vlaky, silnice pro auta a autobusy; vidět je jen jedno z toho
  const bed = new THREE.Mesh(new THREE.BoxGeometry(80, 0.18, 3.4), mat(0x8a8478, 1, 0)); bed.position.y = 0.09; bed.receiveShadow = true; rail.add(bed);   // štěrkový násyp
  for (let x = -38; x < 38; x += 0.75) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 2.7), M.wood); sl.position.set(x, 0.22, 0); sl.receiveShadow = true; rail.add(sl); }   // pražce
  for (const s of [-0.7175, 0.7175]) { const r = new THREE.Mesh(new THREE.BoxGeometry(80, 0.16, 0.1), M.steel); r.position.set(0, 0.37, s); r.receiveShadow = true; rail.add(r); }   // kolejnice
  const way = new THREE.Mesh(new THREE.BoxGeometry(80, 0.06, 7), mat(0x77756f, 0.95, 0)); way.position.set(0, 0.03, -1.75); way.receiveShadow = true; road.add(way);
  for (let x = -38; x < 38; x += 4) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.01, 0.12), mat(0xd9d6cc, 0.9, 0)); l.position.set(x, 0.065, -1.75); l.receiveShadow = true; road.add(l); }   // středová čára; vozidlo jede vpravo od ní
  road.visible = false; show(pick);
  window.addEventListener('resize', resize);
  // otáčení prstem / myší, přiblížení kolečkem nebo dvěma prsty
  const ptr = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, e); pinch = 0; });
  cv.addEventListener('pointerup', e => ptr.delete(e.pointerId)); cv.addEventListener('pointercancel', e => ptr.delete(e.pointerId));
  cv.addEventListener('pointermove', e => {
    const prev = ptr.get(e.pointerId); if (!prev) return;
    if (ptr.size === 2) { const o = [...ptr.values()].find(q => q.pointerId !== e.pointerId), d = Math.hypot(e.clientX - o.clientX, e.clientY - o.clientY); if (pinch) dist = Math.max(5, Math.min(40, dist * pinch / d)); pinch = d; }
    else { rotY += (e.clientX - prev.clientX) * 0.008; rotX = Math.max(0.02, Math.min(1.4, rotX + (e.clientY - prev.clientY) * 0.006)); }
    ptr.set(e.pointerId, e);
  });
  cv.addEventListener('wheel', e => { dist = Math.max(5, Math.min(40, dist * (1 + e.deltaY * 0.001))); e.preventDefault(); }, { passive: false });
  resize();
}
function resize() { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }

// Výběr modelu: soubor se stáhne až napoprvé, hotový model zůstane v paměti. Když hráč ťuká rychle za sebou, ukáže se jen poslední vybraný.
const ready = new Map();
async function show(i) {
  pick = (i + MODELS.length) % MODELS.length; const m = MODELS[pick]; title.textContent = m.name; note.textContent = (pick + 1) + '/' + MODELS.length + ' · ' + m.note;
  let next = ready.get(m.id);
  if (!next) try { next = await m.load(); ready.set(m.id, next); } catch (e) { console.error(e); if (MODELS[pick] === m) note.textContent = 'Model se nepodařilo načíst – zkus to znovu.'; return; }
  if (MODELS[pick] !== m || next === loco) return;
  if (loco) scene.remove(loco.group); for (const p of puffs) { scene.remove(p); p.geometry.dispose(); p.material.dispose(); } puffs = [];
  loco = next; rail.visible = !loco.road; road.visible = !!loco.road; loco.group.position.set(Math.sin(t0 / 3500) * 2, loco.road ? 0.06 : 0.45, 0); scene.add(loco.group); dist = 5 + loco.length;
}

function frame(t) {
  if (box.style.display !== 'block') { running = false; return; }
  const dt = Math.min(0.05, (t - t0) / 1000 || 0.016); t0 = t;
  if (!loco) { renderer.render(scene, camera); requestAnimationFrame(frame); return; }
  const train = loco.group, nx = Math.sin(t / 3500) * 2.0; angle -= (nx - train.position.x) / loco.radius; train.position.x = nx; loco.update(angle);   // kola se otáčejí přesně podle ujeté dráhy
  // pára z komína: malé koule, které stoupají a rostou
  if (loco.chimney && Math.random() < dt * 14) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf2f2f2, transparent: true, opacity: 0.7 })); p.position.copy(loco.chimney).add(train.position); p.userData.age = 0; scene.add(p); puffs.push(p); }
  for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.userData.age += dt; p.position.y += dt * 1.6; p.position.x -= dt * 0.9; const k = 1 + p.userData.age * 1.8; p.scale.setScalar(k); p.material.opacity = Math.max(0, 0.7 - p.userData.age * 0.3); if (p.userData.age > 2.3) { scene.remove(p); p.geometry.dispose(); p.material.dispose(); puffs.splice(i, 1); } }
  camera.position.set(Math.cos(rotY) * Math.cos(rotX) * dist, 1.6 + Math.sin(rotX) * dist, Math.sin(rotY) * Math.cos(rotX) * dist); camera.lookAt(0, 1.9, 0);
  renderer.render(scene, camera); requestAnimationFrame(frame);
}
function open() { box.style.display = 'block'; if (!started) { started = true; init(); } else resize(); if (!running) { running = true; t0 = performance.now(); requestAnimationFrame(frame); } }
document.getElementById('lab3d').addEventListener('click', () => { box.style.display === 'block' ? (box.style.display = 'none') : open(); });
document.getElementById('v3dx').addEventListener('click', () => { box.style.display = 'none'; });
document.getElementById('v3dl').addEventListener('click', () => show(pick - 1));
document.getElementById('v3dr').addEventListener('click', () => show(pick + 1));
