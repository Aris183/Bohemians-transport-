// Grafická laboratoř: 3D okno s modelem parní lokomotivy (Three.js, jen v této složce). Hra v kořeni o tomhle souboru neví.
import * as THREE from './vendor/three.min.js';

const box = document.getElementById('v3d'), cv = document.getElementById('v3dc');
let started = false, renderer, scene, camera, train, wheels = [], puffs = [], t0 = 0, rotY = -0.6, rotX = 0.22, dist = 20, running = true;

const mat = (c, r = 0.7, m = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
const M = { black: mat(0x1c1d20, 0.55, 0.3), dark: mat(0x2c2f34, 0.6, 0.3), red: mat(0x9c2a22, 0.6), brass: mat(0xb08a3a, 0.35, 0.8), steel: mat(0x8a8f96, 0.4, 0.8), coal: mat(0x0e0e10, 0.9), green: mat(0x2f5a3a, 0.6), glass: mat(0x9fc8e8, 0.2, 0.1), wood: mat(0x6b4a2a, 0.9) };
const add = (parent, geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
const cyl = (r1, r2, h, seg = 28) => new THREE.CylinderGeometry(r1, r2, h, seg);

// Osa lokomotivy je X (dopředu = +X), výška Y, šířka Z. Rozměry v metrech (rozchod 1,435 m).
function buildLoco() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const frameY = 1.0;
  add(body, new THREE.BoxGeometry(8.2, 0.28, 2.2), M.dark, 0, frameY, 0);                           // rám
  const boiler = add(body, cyl(0.95, 0.95, 4.6), M.black, 0.4, 2.35, 0); boiler.rotation.z = Math.PI / 2;   // kotel
  for (const x of [-0.8, 0.6, 1.9]) { const b = add(body, cyl(0.97, 0.97, 0.07), M.brass, x, 2.35, 0); b.rotation.z = Math.PI / 2; }   // mosazné pásy
  const smoke = add(body, cyl(1.0, 1.0, 0.7), M.dark, 3.0, 2.35, 0); smoke.rotation.z = Math.PI / 2;        // kouřová skříň
  add(body, cyl(0.2, 0.32, 1.05, 20), M.black, 3.05, 3.45, 0);                                      // komín
  add(body, cyl(0.38, 0.22, 0.14, 20), M.black, 3.05, 4.0, 0);                                      // lem komína
  add(body, new THREE.SphereGeometry(0.55, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.brass, 1.2, 3.22, 0);   // parní dóm
  add(body, new THREE.SphereGeometry(0.42, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.black, -0.2, 3.22, 0);    // pískovník
  add(body, cyl(0.12, 0.12, 0.5, 12), M.brass, 0.5, 3.45, 0);                                       // píšťala
  const lamp = add(body, new THREE.BoxGeometry(0.3, 0.4, 0.4), M.dark, 3.72, 2.55, 0); lamp.name = 'lamp';   // světlomet
  add(body, new THREE.BoxGeometry(0.06, 0.24, 0.24), mat(0xffe9a0, 0.2), 3.9, 2.55, 0);
  add(body, cyl(0.5, 0.5, 0.1, 24), M.dark, 3.55, 2.35, 0).rotation.z = Math.PI / 2;                 // dvířka kouřové skříně
  // kabina
  add(body, new THREE.BoxGeometry(2.0, 2.3, 2.3), M.green, -2.9, 2.35, 0);
  add(body, new THREE.BoxGeometry(2.3, 0.14, 2.6), M.dark, -2.9, 3.55, 0);                          // střecha
  for (const s of [-1, 1]) add(body, new THREE.BoxGeometry(0.9, 0.7, 0.05), M.glass, -2.9, 2.75, s * 1.17);   // okna
  // válce a ojnice
  for (const s of [-1, 1]) {
    const c = add(body, cyl(0.28, 0.28, 1.1, 18), M.dark, 2.15, 1.05, s * 1.08); c.rotation.z = Math.PI / 2;
    add(body, new THREE.BoxGeometry(2.6, 0.1, 0.1), M.steel, 1.0, 1.05, s * 1.22);                   // píst a ojnice (zjednodušeně)
    add(body, new THREE.BoxGeometry(2.0, 0.06, 0.22), M.steel, 0, 0.95, s * 1.2);                    // spojovací tyč
  }
  // kola: 3 hnací (0-6-0)
  for (const x of [-1.3, 0.2, 1.7]) for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(x, 0.62, s * 1.05); w.rotation.x = 0;
    const tire = add(w, cyl(0.62, 0.62, 0.14, 36), M.red); tire.rotation.x = Math.PI / 2;
    add(w, cyl(0.15, 0.15, 0.2, 16), M.brass).rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) { const sp = add(w, new THREE.BoxGeometry(0.07, 1.0, 0.06), M.red); sp.rotation.z = i * Math.PI / 8; }
    add(w, cyl(0.07, 0.07, 0.12, 8), M.steel, 0.38, 0, s * 0.1).rotation.x = Math.PI / 2;           // čep
    wheels.push(w); body.add(w);
  }
  // nárazníky
  for (const s of [-0.75, 0.75]) { add(body, cyl(0.1, 0.1, 0.4, 10), M.steel, 4.2, 1.1, s).rotation.z = Math.PI / 2; add(body, cyl(0.22, 0.22, 0.05, 14), M.steel, 4.42, 1.1, s).rotation.z = Math.PI / 2; add(body, cyl(0.1, 0.1, 0.4, 10), M.steel, -4.2, 1.1, s).rotation.z = Math.PI / 2; }
  // tendr
  const tender = new THREE.Group(); tender.position.set(-7.0, 0, 0); g.add(tender);
  add(tender, new THREE.BoxGeometry(4.2, 0.26, 2.2), M.dark, 0, frameY, 0);
  add(tender, new THREE.BoxGeometry(3.9, 1.3, 2.3), M.black, 0, 1.8, 0);
  add(tender, new THREE.BoxGeometry(3.5, 0.5, 1.9), M.coal, 0, 2.6, 0);
  for (const x of [-1.2, 1.2]) for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(x, 0.5, s * 1.05);
    const tire = add(w, cyl(0.5, 0.5, 0.12, 30), M.dark); tire.rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) add(w, new THREE.BoxGeometry(0.06, 0.8, 0.05), M.dark).rotation.z = i * Math.PI / 6;
    wheels.push(w); tender.add(w);
  }
  add(tender, new THREE.BoxGeometry(2.6, 0.08, 0.2), M.steel, 2.6, 1.05, 0);                          // spojovací tyč
  g.userData.chimney = new THREE.Vector3(3.05, 4.1, 0);
  return g;
}

function init() {
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  renderer.shadowMap.enabled = true; renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  scene = new THREE.Scene(); scene.background = new THREE.Color(0xb8d4ea); scene.fog = new THREE.Fog(0xb8d4ea, 40, 90);
  camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  scene.add(new THREE.HemisphereLight(0xdfeaff, 0x6a7a55, 0.9));
  const sun = new THREE.DirectionalLight(0xfff0d0, 2.2); sun.position.set(-6, 12, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 8, bottom: -8, near: 1, far: 40 }); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), mat(0x7a9a62, 1, 0)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(80, 0.18, 3.4), mat(0x8a8478, 1, 0)); bed.position.y = 0.09; bed.receiveShadow = true; scene.add(bed);   // štěrkový násyp
  for (let x = -38; x < 38; x += 0.75) { const sl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 2.7), M.wood); sl.position.set(x, 0.22, 0); sl.receiveShadow = true; scene.add(sl); }   // pražce
  for (const s of [-0.7175, 0.7175]) { const r = new THREE.Mesh(new THREE.BoxGeometry(80, 0.16, 0.1), M.steel); r.position.set(0, 0.37, s); r.receiveShadow = true; scene.add(r); }   // kolejnice
  train = buildLoco(); train.position.y = 0.4; train.traverse(o => { if (o.isMesh) o.castShadow = true; }); scene.add(train);
  window.addEventListener('resize', resize);
  // otáčení prstem / myší, přiblížení kolečkem nebo dvěma prsty
  const ptr = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, e); pinch = 0; });
  cv.addEventListener('pointerup', e => ptr.delete(e.pointerId)); cv.addEventListener('pointercancel', e => ptr.delete(e.pointerId));
  cv.addEventListener('pointermove', e => {
    const prev = ptr.get(e.pointerId); if (!prev) return;
    if (ptr.size === 2) { const o = [...ptr.values()].find(q => q.pointerId !== e.pointerId), d = Math.hypot(e.clientX - o.clientX, e.clientY - o.clientY); if (pinch) dist = Math.max(5, Math.min(30, dist * pinch / d)); pinch = d; }
    else { rotY += (e.clientX - prev.clientX) * 0.008; rotX = Math.max(0.02, Math.min(1.4, rotX + (e.clientY - prev.clientY) * 0.006)); }
    ptr.set(e.pointerId, e);
  });
  cv.addEventListener('wheel', e => { dist = Math.max(5, Math.min(30, dist * (1 + e.deltaY * 0.001))); e.preventDefault(); }, { passive: false });
  resize();
}
function resize() { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }

function frame(t) {
  if (box.style.display !== 'block') { running = false; return; }
  const dt = Math.min(0.05, (t - t0) / 1000 || 0.016); t0 = t;
  wheels.forEach(w => { w.rotation.z -= dt * 2.6; });
  train.position.x = Math.sin(t / 3500) * 2.0;
  // pára z komína: malé koule, které stoupají a rostou
  if (Math.random() < dt * 14) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf2f2f2, transparent: true, opacity: 0.7 })); p.position.copy(train.userData.chimney).add(train.position); p.userData.age = 0; scene.add(p); puffs.push(p); }
  for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.userData.age += dt; p.position.y += dt * 1.6; p.position.x -= dt * 0.9; const k = 1 + p.userData.age * 1.8; p.scale.setScalar(k); p.material.opacity = Math.max(0, 0.7 - p.userData.age * 0.3); if (p.userData.age > 2.3) { scene.remove(p); p.geometry.dispose(); p.material.dispose(); puffs.splice(i, 1); } }
  camera.position.set(Math.cos(rotY) * Math.cos(rotX) * dist, 1.6 + Math.sin(rotX) * dist, Math.sin(rotY) * Math.cos(rotX) * dist); camera.lookAt(-1.5, 1.8, 0);
  renderer.render(scene, camera); requestAnimationFrame(frame);
}
function open() { box.style.display = 'block'; if (!started) { started = true; init(); } else resize(); if (!running) { running = true; t0 = performance.now(); requestAnimationFrame(frame); } else requestAnimationFrame(frame); running = true; }
document.getElementById('lab3d').addEventListener('click', () => { box.style.display === 'block' ? (box.style.display = 'none') : open(); });
document.getElementById('v3dx').addEventListener('click', () => { box.style.display = 'none'; });
