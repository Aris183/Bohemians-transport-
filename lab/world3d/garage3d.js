// Garáž v sídle jako 3D hala: každé auto z cars.js má své stání. Koupené v něm stojí v barvě od hráče, ostatní stání jsou volná.
// Kreslí se hlavním plátnem místo světa (main.js volá garageFrame), takže druhé WebGL není potřeba a svět mezitím nestojí výkon. Hra je v garáži pozastavená.
import { Scene, PerspectiveCamera, Group, Mesh, BoxGeometry, PlaneGeometry, MeshLambertMaterial, MeshBasicMaterial, HemisphereLight, DirectionalLight, Color, Box3, Vector3, Vector2, Raycaster, CanvasTexture, SRGBColorSpace, DoubleSide } from '../vendor/three.min.js';
import { buildBus } from '../models/buses3d.js';
import { bodyTest, liveryColor } from '../models/livery.js';
import { CARS } from '../../src/cars.js';
import { state } from '../../src/state.js';
import { ownCars, carsOnSale, carPaint, paintCar, carPrice, buyCar, funCar } from '../../src/garage.js';
import { FIRM_COLORS, firmName, firmColor } from '../../src/hq.js';
import { paintEmblem, inkOn } from '../../src/hqart.js';
import { currentYear } from '../../src/trucks.js';
import { czk } from '../../src/currency.js';

const SW = 3.2, SD = 6.2, AISLE = 6.4;   // šířka a hloubka stání, ulička (metry)
const list = () => [...CARS].sort((a, b) => a.from - b.from);
let open = null, el = null, scene = null, cam = null, cars = null, marks = null, wall = null, sel = null, mode = '';   // open = { drive, show, paused }
const view = { yaw: 0, tilt: 0.62, d: 23, x: 0, z: 0 }, size = new Vector2();
export const garageOpen = () => !!open;

const mat = c => new MeshLambertMaterial({ color: c });
const box = (w, h, d, m, x, y, z, to = scene) => { const o = new Mesh(new BoxGeometry(w, h, d), m); o.position.set(x, y, z); to.add(o); return o; };
function canvasMat(w, h, draw, o = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), cv);
  const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 4; return new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, ...o });
}
const plane = (w, h, m, x, y, z, rx = 0, ry = 0, to = scene) => { const o = new Mesh(new PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); to.add(o); return o; };
const layout = () => { const all = list(), per = Math.ceil(all.length / 2), W = per * SW; return { all, per, W, D: 2 * SD + AISLE }; };
// Stání i: první řada u zadní stěny (z < 0), druhá u diváka. Auta míří do uličky.
const stall = i => { const { per, W } = layout(), row = i < per ? 0 : 1; return { x: -W / 2 + SW * (i - row * per + 0.5), z: (row ? 1 : -1) * (AISLE + SD) / 2, dir: row ? -1 : 1 }; };

function hall() {
  scene = new Scene(); scene.background = new Color('#1d2421'); cam = new PerspectiveCamera(40, 2, 0.5, 200);
  scene.add(new HemisphereLight('#fdfaf2', '#6d675c', 2.1)); const s = new DirectionalLight('#fff2dc', 1.6); s.position.set(5, 12, 8); scene.add(s);
  const { all, per, W, D } = layout(), X = W / 2 + 1, Z = D / 2 + 0.6, H = 5;
  box(2 * X, 0.4, 2 * Z, mat('#8d8a84'), 0, -0.2, 0);
  const line = mat('#e9e4d4'); for (const row of [0, 1]) for (let i = 0; i <= per; i++) { const q = stall(row * per); box(0.1, 0.02, SD, line, -W / 2 + i * SW, 0.01, q.z); }
  for (const z of [-AISLE / 2, AISLE / 2]) box(W, 0.02, 0.1, line, 0, 0.01, z);
  // stěny jsou jednostranné: ta, za kterou stojí divák, sama zmizí
  const plaster = mat('#d8cfbb'), base = mat('#6b5b48'), walls = [[2 * X, 0, -Z, 0], [2 * X, 0, Z, Math.PI], [2 * Z, -X, 0, Math.PI / 2], [2 * Z, X, 0, -Math.PI / 2]];
  walls.forEach(([w, x, z, ry], n) => { const g = new Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); plane(w, H, plaster, 0, H / 2, 0, 0, 0, g); plane(w, 0.9, base, 0, 0.45, 0.01, 0, 0, g);
    const k = Math.floor(w / 5); for (let i = 0; i < k; i++) { const a = -w / 2 + (i + 0.5) * w / k; if (n === 0 && Math.abs(a) < 4) continue; plane(2.6, 1.3, mat('#3c4a52'), a, 3.3, 0.02, 0, 0, g); plane(2.4, 1.1, mat('#b9d4e0'), a, 3.3, 0.03, 0, 0, g); plane(0.08, 1.1, mat('#3c4a52'), a, 3.3, 0.04, 0, 0, g); }
    if (n === 0) wall = g; });
  // regál s pneumatikami a ponk v rozích
  for (const [x, z] of [[-X + 0.5, -1.4], [-X + 0.5, 1.4]]) { for (const y of [0.4, 1.4, 2.4]) { box(0.8, 0.08, 2.4, mat('#6a4a30'), x, y - 0.35, z); for (const dz of [-0.7, 0, 0.7]) box(0.5, 0.62, 0.55, mat('#232427'), x, y, z + dz); } for (const dz of [-1.2, 1.2]) box(0.1, 3, 0.1, mat('#3a3d42'), x + 0.35, 1.5, z + dz); }
  box(0.9, 0.12, 3, mat('#7a5534'), X - 0.6, 0.95, 0); for (const dz of [-1.3, 1.3]) box(0.8, 0.9, 0.12, mat('#3a3d42'), X - 0.6, 0.45, dz); [['#b8322a', -0.8, 0.45], ['#2a5d9c', 0.1, 0.3], ['#c9a227', 0.9, 0.6]].forEach(([c, dz, h]) => box(0.4, h, 0.5, mat(c), X - 0.6, 1.01 + h / 2, dz));
}
// Znak a název firmy na zadní stěně.
function sign() {
  if (wall.userData.sign) wall.remove(wall.userData.sign);
  const m = canvasMat(512, 160, (g) => { g.fillStyle = '#f3ecd9'; g.fillRect(0, 0, 512, 160); g.fillStyle = firmColor(); g.fillRect(0, 140, 512, 20); const e = paintEmblem(document.createElement('canvas'), state.firm.logo, firmColor(), 110); g.drawImage(e, 14, 14, 110, 110);
    g.fillStyle = '#2a2620'; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = 52; const name = firmName(); do { g.font = 'bold ' + px + 'px Georgia, serif'; px -= 3; } while (g.measureText(name).width > 360 && px > 20); g.fillText(name, 318, 72); }, { transparent: false, depthWrite: true });
  wall.userData.sign = plane(8, 2.5, m, 0, 2.6, 0.05, 0, 0, wall);
}
// Napis na podlaze stání: jméno auta a co s ním.
const why = c => c.gift ? 'odměna za příběh' : currentYear() < c.from ? 'od roku ' + c.from : carPrice(c).toLocaleString('cs-CZ') + ' ' + czk();
function floorText(c, have) {
  return canvasMat(256, 96, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; let px = 30; do { g.font = 'bold ' + px + 'px system-ui, sans-serif'; px -= 2; } while (g.measureText(c.name).width > 244 && px > 14);
    if (!have) { g.fillStyle = 'rgba(30,36,33,.82)'; g.beginPath(); g.roundRect(4, 4, 248, 88, 14); g.fill(); }
    g.fillStyle = have ? '#2a2620' : '#fff6dc'; g.fillText(c.name, 128, 32); g.font = '26px system-ui, sans-serif'; g.fillStyle = '#ffd34d'; if (!have) g.fillText(funCar()?.model === c.id ? 'právě jezdí' : why(c), 128, 68); });
}
function model(c) {
  const g = buildBus(c.id).group, color = carPaint(c.id); if (color) { const is = bodyTest(c.id), own = new Map(); g.traverse(o => { if (o.isMesh && !Array.isArray(o.material) && is(o.material)) { let m = own.get(o.material); if (!m) { m = o.material.clone(); m.color.copy(liveryColor(color)); own.set(o.material, m); } o.material = m; } }); }
  const b = new Box3().setFromObject(g), s = b.getSize(new Vector3()), mid = b.getCenter(new Vector3()), turn = new Group(), root = new Group();
  g.position.set(-mid.x, -b.min.y, -mid.z); turn.add(g); root.add(turn); turn.rotation.y = s.x > s.z ? -Math.PI / 2 : 0; root.userData.len = Math.max(s.x, s.z); return root;
}
const drop = g => { g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); g.parent && g.parent.remove(g); };
const shade = canvasMat(64, 64, g => { const r = g.createRadialGradient(32, 32, 8, 32, 32, 32); r.addColorStop(0, 'rgba(0,0,0,.45)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
function park() {
  if (cars) { drop(cars); marks.traverse(o => { if (o.material?.map && o.material !== shade) { o.material.map.dispose(); o.material.dispose(); } }); drop(marks); }
  cars = new Group(); marks = new Group(); scene.add(marks, cars);
  const own = new Set(ownCars().map(c => c.id)), out = funCar()?.model;
  layout().all.forEach((c, i) => {
    const q = stall(i), have = own.has(c.id) && out !== c.id;
    plane(SW - 0.2, 1.1, floorText(c, have), q.x, 0.03, q.z + (have ? SD / 2 - 0.6 : 0), -Math.PI / 2, 0, marks);
    const pad = plane(SW - 0.15, SD - 0.1, new MeshBasicMaterial({ color: '#ffd34d', transparent: true, opacity: sel === c.id ? 0.35 : 0, depthWrite: false, side: DoubleSide }), q.x, 0.02, q.z, -Math.PI / 2, 0, marks); pad.userData.id = c.id;
    if (!have) return;
    const m = model(c); m.position.set(q.x, 0.02, q.z - 0.35); m.rotation.y = q.dir > 0 ? 0 : Math.PI; m.userData.id = c.id; cars.add(m); plane(3, Math.min(SD, m.userData.len + 1), shade, q.x, 0.025, m.position.z, -Math.PI / 2, 0, marks);
  });
}

// ---- karta dole ----
const h = (tag, html, cls) => { const e = document.createElement(tag); if (html !== undefined) e.innerHTML = html; if (cls) e.className = cls; return e; };
const btn = (text, fn, cls, label) => { const b = h('button', text, cls); b.addEventListener('click', fn); if (label) b.setAttribute('aria-label', label); return b; };
function card(msg) {
  const top = el.querySelector('.gtop span'); top.textContent = 'Garáž · ' + ownCars().length + ' z ' + CARS.length + ' aut';
  const c = el.querySelector('.gcard3'); c.textContent = ''; const car = CARS.find(q => q.id === sel); c.hidden = !car && !msg;
  if (!car) { if (msg) c.append(h('div', msg)); return; }
  const have = ownCars().includes(car), out = funCar()?.model === car.id, made = car.info?.made || '';
  c.append(h('div', '<b>' + car.name + '</b> <small>' + made + '</small>', 'gname')); if (msg) c.append(h('div', msg, 'gmsg'));
  const row = h('div', undefined, 'grow');
  if (have) {
    row.append(btn('🔑 Vyjet', () => { const id = car.id, drive = open.drive; closeGarage(); drive(id); }, 'ok'), btn('🎨 Barva', () => { mode = mode === 'paint' ? '' : 'paint'; card(); }, mode === 'paint' ? 'on' : ''));
  } else if (!car.gift && carsOnSale().includes(car)) row.append(btn('🛒 Koupit za ' + carPrice(car).toLocaleString('cs-CZ') + ' ' + czk(), () => { const e = buyCar(car.id); if (!e) park(); card(e || '🚗 Auto je v garáži.'); }, 'ok'));
  else c.append(h('div', '<small>' + (car.gift ? 'Tohle auto se nedá koupit, je za dokončení kapitoly příběhu.' : 'Začne se prodávat v roce ' + car.from + '.') + '</small>'));
  row.append(btn('ⓘ Popis', () => { mode = mode === 'info' ? '' : 'info'; card(); }, mode === 'info' ? 'on' : ''), btn('✕', () => pick(null), '', 'Zavřít kartu'));
  c.append(row);
  if (out) c.append(h('div', '<small>Auto teď jezdí venku.</small>'));
  if (mode === 'info') c.append(h('div', '<small>' + (car.info?.text || '') + '</small>', 'ginfo'));
  if (mode === 'paint' && have) { const p = h('div', undefined, 'gpaint'), now = carPaint(car.id); for (const [name, v] of [['původní', null], ...FIRM_COLORS]) { const q = btn((v || null) === now ? '✓' : v ? '' : '↺', () => { paintCar(car.id, v); park(); card(); }, '', 'Barva: ' + name); if (v) { q.style.background = v; q.style.color = inkOn(v); } p.append(q); } c.append(p); }
}
function pick(id) {
  sel = id; mode = '';
  marks.children.forEach(o => { if (o.userData.id) o.material.opacity = o.userData.id === id ? 0.35 : 0; }); card();
}

// ---- prsty a myš: jedním prstem otáčet, dvěma posouvat a přibližovat; klepnutí vybere auto nebo stání ----
const ptr = new Map(), ray = new Raycaster(); let moved = 0, gap = 0, mid = null;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function zoom(k) { view.d = clamp(view.d * k, 7, 34); }
function pan(dx, dy) { const k = view.d / 550, c = Math.cos(view.yaw), s = Math.sin(view.yaw), { W, D } = layout(); view.x = clamp(view.x - (dx * c + dy * s) * k, -W / 2, W / 2); view.z = clamp(view.z - (dy * c - dx * s) * k, -D / 2, D / 2); }
function tap(e) {
  const r = el.getBoundingClientRect(); ray.setFromCamera(new Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam);
  const hit = ray.intersectObjects([...cars.children, ...marks.children.filter(o => o.userData.id)], true)[0]; let o = hit && hit.object; while (o && !o.userData.id) o = o.parent; pick(o ? o.userData.id : null);
}
function gestures(area) {
  const two = () => { const [a, b] = [...ptr.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  area.addEventListener('pointerdown', e => { ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptr.size === 1) moved = 0; if (ptr.size === 2) { const t = two(); gap = t.d; mid = t; moved = 99; } try { area.setPointerCapture(e.pointerId); } catch (q) { /* syntetická událost */ } });
  area.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptr.size === 2) { const t = two(); if (gap) zoom(gap / Math.max(1, t.d)); pan(t.x - mid.x, t.y - mid.y); gap = t.d; mid = t; return; }
    moved += Math.abs(dx) + Math.abs(dy); if (moved < 8) return; if (e.buttons & 2) return pan(dx, dy); view.yaw -= dx * 0.006; view.tilt = clamp(view.tilt + dy * 0.004, 0.25, 1.4); });
  const up = e => { if (!ptr.delete(e.pointerId)) return; if (!ptr.size && moved < 8 && e.type === 'pointerup') tap(e); };
  area.addEventListener('pointerup', up); area.addEventListener('pointercancel', up); area.addEventListener('contextmenu', e => e.preventDefault());
  area.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.1 : 1 / 1.1); }, { passive: false });
}
function build() {
  el = h('div'); el.id = 'garaz3d'; el.hidden = true; const area = h('div', undefined, 'garea'), top = h('div', undefined, 'gtop');
  top.append(btn('← Zpět', () => closeGarage(), '', 'Zavřít garáž'), h('span'), btn('☰ Seznam a loďky', () => { const show = open.show; closeGarage(); show(); }));
  const c = h('div', undefined, 'gcard3'); c.hidden = true; el.append(area, top, c); document.body.append(el); gestures(area);
  addEventListener('keydown', e => { if (open && e.key === 'Escape') { e.stopImmediatePropagation(); sel ? pick(null) : closeGarage(); } }, true);
}
// drive(id) = vyjede s autem, show() = původní seznam aut a loděk v panelu sídla
export function openGarage({ drive, show }) {
  if (!el) build(); if (!scene) hall(); open = { drive, show, paused: state.paused }; state.paused = true;
  sel = null; mode = ''; Object.assign(view, { yaw: 0, tilt: 0.62, d: Math.max(22, layout().W * 1.08), x: 0, z: 1.2 }); sign(); park(); card(); el.hidden = false; document.body.classList.add('ingarage');
}
export function closeGarage() {
  if (!open) return; state.paused = open.paused; open = null; ptr.clear(); el.hidden = true; document.body.classList.remove('ingarage'); state.redraw = true; state.hudDirty = true;
}
// Volá main.js místo kreslení světa. Vrací true, když je garáž otevřená.
export function garageFrame(gl) {
  if (!open) return false; gl.getSize(size); const asp = size.x / Math.max(1, size.y); if (cam.aspect !== asp) { cam.aspect = asp; cam.updateProjectionMatrix(); }
  const d = view.d * Math.max(1, 1.9 / asp), c = Math.cos(view.tilt) * d; cam.position.set(view.x + Math.sin(view.yaw) * c, Math.sin(view.tilt) * d, view.z + Math.cos(view.yaw) * c); cam.lookAt(view.x, 0.4, view.z);
  const sh = gl.shadowMap.needsUpdate; gl.shadowMap.needsUpdate = false; gl.render(scene, cam); gl.shadowMap.needsUpdate = sh; return true;
}
// pro testy
export const garageState = () => ({ open: !!open, sel, cars: cars ? cars.children.map(o => o.userData.id) : [], view: { ...view }, spot: id => { const o = marks.children.find(q => q.userData.id === id), p = o.position.clone().project(cam), r = el.getBoundingClientRect(); return { x: r.left + (p.x + 1) / 2 * r.width, y: r.top + (1 - p.y) / 2 * r.height }; } });
