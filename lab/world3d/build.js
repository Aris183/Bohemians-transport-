// Stavění ve 3D světě: sloupec nástrojů, tah prstem nebo myší, náhled na terénu s cenou a položení. Pravidla, ceny i hlášky jsou z hry (src/buildings.js), tvar tahu z src/linetool.js jako na 2D mapě.
// Nový nástroj tažený po polích = řádek v TOOLS (klíč je režim z planLine / commitLine, ikona podle klíče z src/icons.js).
import { Mesh, LineSegments, BufferGeometry, BufferAttribute, MeshBasicMaterial, LineBasicMaterial, Color, DoubleSide } from '../vendor/three.min.js';
import { N, SIZE, COST, DEMOLISH_COST, bldH } from '../../src/config.js';
import { state } from '../../src/state.js';
import { stationAtTile, stW, stH } from '../../src/world.js';
import { commitLine, inspectDemolish, fields } from '../../src/buildings.js';
import { dragPlan } from '../../src/linetool.js';
import { toolIcon } from '../../src/icons.js';
import { S3, project } from './main.js';
import { height, hint, refresh, tapped } from './ui.js';
import { M, LEV, groundY, rideY, isWater } from './land.js';

export const TOOLS = [
  { key: 'road', name: 'Silnice', help: () => 'Táhni jedním prstem: rovná silnice, ' + COST.road + ' Kč za pole. Dva prsty hýbou mapou a tah zruší.' },
  { key: 'rail', name: 'Koleje', help: () => 'Táhni jedním prstem rovně, šikmo nebo za roh (vznikne oblouk), ' + COST.rail + ' Kč za pole. Dva prsty hýbou mapou a tah zruší.' },
  { key: 'bulldoze', name: 'Bourat', help: () => 'Klepni na stavbu, nebo táhni obdélník přes silnice, koleje a les (' + DEMOLISH_COST.forest + ' Kč). Budovy tahem nezmizí. Dva prsty tah zruší.' },
];
const el = id => document.getElementById(id), kc = v => Math.round(v).toLocaleString('cs-CZ') + ' Kč';
const EDGE = 46, GRID = 7;   // okraj obrazovky, u kterého se kamera při tahu posouvá (px); dosah mřížky (pole)
let drag = null, over = null, touch = true, camAt = 0, sound = null;   // over = pole pod myší bez stisku

// ---------- náhled: pole ležící přesně na terénu a mřížka okolo prstu ----------
const GOOD = new Color('#46e05a'), BAD = new Color('#f0412f'), LIFT = 0.3, INSET = 0.05;
let area = null, veil = null, grid = null, gridAt = '';
function meshes(scene) {
  const mk = (opacity, depthTest) => new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity, depthTest, depthWrite: false, side: DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const g = new BufferGeometry(); area = new Mesh(g, mk(0.5, true)); veil = new Mesh(g, mk(0.22, false));   // veil: slabě prosvítá i pod domem a lesem
  const l = new BufferGeometry(), n = (2 * GRID + 1) * (2 * GRID + 2) * 4; l.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3)); l.setAttribute('color', new BufferAttribute(new Float32Array(n * 4), 4));
  grid = new LineSegments(l, new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false }));
  [area, veil, grid].forEach((m, i) => { m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; m.renderOrder = 5 + i; scene.add(m); });
}
function drawTiles(tiles) {
  const g = area.geometry, n = tiles.length; area.visible = veil.visible = n > 0; if (!n) return; let p = g.attributes.position;
  if (!p || p.count < n * 4) {   // zásobník roste po dvojnásobcích; dva trojúhelníky pole mají stejnou úhlopříčku jako terén
    const cap = Math.max(64, 2 ** Math.ceil(Math.log2(n))); g.dispose(); g.setAttribute('position', p = new BufferAttribute(new Float32Array(cap * 12), 3)); g.setAttribute('color', new BufferAttribute(new Float32Array(cap * 12), 3)); g.setIndex(new BufferAttribute(new Uint32Array(cap * 6), 1));
  }
  const c = g.attributes.color, I = g.index, y = [0, 0, 0, 0], U = [INSET, 1 - INSET, 1 - INSET, INSET], V = [INSET, INSET, 1 - INSET, 1 - INSET];
  tiles.forEach((t, i) => {
    const at = state.bridge[t.y][t.x] ? rideY : groundY, col = t.ok ? GOOD : BAD, v = i * 4;
    for (let k = 0; k < 4; k++) { y[k] = at(t.x + U[k], t.y + V[k]); p.setXYZ(v + k, (t.x + U[k]) * M, y[k] + LIFT, (t.y + V[k]) * M); c.setXYZ(v + k, col.r, col.g, col.b); }
    const o = Math.abs(y[0] - y[2]) > Math.abs(y[1] - y[3]) + 1e-6 ? 1 : 0, q = [0, 1, 2, 0, 2, 3]; for (let k = 0; k < 6; k++) I.setX(i * 6 + k, v + (q[k] + o) % 4);
  });
  p.needsUpdate = c.needsUpdate = I.needsUpdate = true; g.setDrawRange(0, n * 6);
}
function drawGrid(t) {
  const k = t ? t.x + ',' + t.y : ''; grid.visible = !!t; if (!t || k === gridAt) return; gridAt = k;
  const p = grid.geometry.attributes.position, c = grid.geometry.attributes.color, R = GRID; let n = 0;
  const pt = (x, y) => { p.setXYZ(n, x * M, state.hgt[y][x] * LEV + 0.35, y * M); c.setXYZW(n++, 0.01, 0.03, 0.03, Math.max(0, 0.6 * (1 - Math.hypot(x - t.x - 0.5, y - t.y - 0.5) / (R + 0.6)))); };
  for (let y = Math.max(0, t.y - R); y <= Math.min(N, t.y + R + 1); y++) for (let x = Math.max(0, t.x - R); x <= Math.min(N, t.x + R + 1); x++) { if (x < Math.min(N, t.x + R + 1)) { pt(x, y); pt(x + 1, y); } if (y < Math.min(N, t.y + R + 1)) { pt(x, y); pt(x, y + 1); } }
  p.needsUpdate = c.needsUpdate = true; grid.geometry.setDrawRange(0, n);
}

// ---------- náhled a cena ----------
// Bourání jednoho pole: zvýrazní se celá stavba, most nebo tunel, který by zmizel.
function target(t, plan) {
  const i = inspectDemolish(t, false), b = state.bld[t.y][t.x], o = state.org[t.y][t.x], s = b && stationAtTile(t.x, t.y); let list = i.run || [t];
  if (b && o) { const x0 = s ? s.x : o.x, y0 = s ? s.y : o.y, w = s ? stW(s) : SIZE[b], h = s ? stH(s) : bldH(b); list = []; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) list.push({ x, y }); }
  return { ...plan, count: 1, why: i.msg, tiles: list.map(q => ({ x: q.x, y: q.y, ok: plan.ok > 0 })) };
}
const wet = plan => state.mode !== 'bulldoze' && plan.tiles.some(t => !t.ok && isWater(t.x, t.y) && !state.bridge[t.y][t.x]);
// Délka strany pole na obrazovce pod prstem (jak daleko za roh musí prst ujet, aby vznikl oblouk).
const A = { x: 0, y: 0, z: 0 }, C = { x: 0, y: 0, z: 0 };
function tilePx(t) { const h = groundY(t.x + 0.5, t.y + 0.5); project(t.x * M, h, t.y * M, A); project((t.x + 1) * M, h, t.y * M, C); const a = Math.hypot(C.x - A.x, C.y - A.y); project(t.x * M, h, (t.y + 1) * M, C); return Math.max(1, (a + Math.hypot(C.x - A.x, C.y - A.y)) / 2); }
function preview(d) {
  let plan = dragPlan(state.mode, d, tilePx(d.end)); if (state.mode === 'bulldoze' && plan.tiles.length === 1) plan = target(d.end, plan);
  state.line = plan; drawTiles(plan.tiles); drawGrid(d.end);
  const bad = plan.count ? 1 - plan.ok : plan.tiles.length - plan.ok, tip = el('tip'), cost = plan.cost < 0 ? '+' + kc(-plan.cost) : kc(plan.cost);
  const text = plan.ok ? '<b>' + cost + '</b> · ' + fields(plan.count ? plan.tiles.length : plan.ok) + (plan.curve ? ' · oblouk' : '') : '', no = wet(plan) ? 'přes vodu to nejde' : plan.why || (plan.poor ? 'nemáš dost peněz' : plan.ok ? fields(bad) + ' nejde' : 'tady to nejde');
  tip.innerHTML = text + (bad ? (text ? '<br>' : '') + '<em>' + no + '</em>' : ''); tip.className = plan.ok ? '' : 'bad'; tip.hidden = false; place(d.px, d.py);
}
// Cena je nad prstem, u horního okraje vedle něj: nikdy ne pod ním.
function place(px, py) {
  const tip = el('tip'), w = tip.offsetWidth, h = tip.offsetHeight, up = touch ? 62 : 22, r = S3.rig; let x = px - w / 2, y = py - up - h; if (y < 54) { y = Math.max(54, py - h / 2); x = px + up + w > r.w - 4 ? px - up - w : px + up; }
  tip.style.transform = 'translate(' + Math.round(Math.max(4, Math.min(r.w - w - 4, x))) + 'px,' + Math.round(y) + 'px)';
}
function clear() { drag = over = null; state.line = null; drawTiles([]); drawGrid(null); el('tip').hidden = true; }

// ---------- tah ----------
const solid = (x, y) => height(x, y) || (state.bridge[y][x] ? Math.max(0, rideY(x + 0.5, y + 0.5) - groundY(x + 0.5, y + 0.5)) : 0);
const tileAt = (px, py, tall) => { const h = S3.rig.pick(px, py, tall ? solid : null); return h && { x: h.x, y: h.y }; };   // při bourání se míří i na zeď a střechu, jinak vždy na zem
function follow() {   // tah dojel na nové pole (posunul se prst, nebo pod ním kamera)
  if (state.mode === 'bulldoze' && !drag.far) return; const t = tileAt(drag.px, drag.py); if (t && (t.x !== drag.end.x || t.y !== drag.end.y)) { drag.end = t; preview(drag); }
}
const tool = {
  down(px, py, finger) { clear(); touch = finger; el('hint').className = 'off';   // stará hláška nezakrývá náhled
     const t = tileAt(px, py, state.mode === 'bulldoze'); if (!t) return; drag = { start: t, end: t, trace: [t], px, py, x0: px, y0: py, far: false }; S3.rig.follow = null; preview(drag); },
  move(px, py) { if (!drag) return; drag.px = px; drag.py = py; if (Math.hypot(px - drag.x0, py - drag.y0) > 10) drag.far = true; follow(); if (drag) place(px, py); },
  up(px, py) {
    if (!drag) return; this.move(px, py); const d = drag, plan = state.line; clear();
    if (d.start.x === d.end.x && d.start.y === d.end.y && S3.fleet.hit(px, py, 22, project)) return tapped(px, py);   // klepnutí na vozidlo otevře jeho panel i s nástrojem
    commit(state.mode, d, plan);
  },
  cancel: clear,
  hover(px, py) { over = { px, py, t: over && over.t, seen: false }; touch = false; },
};
function commit(mode, d, plan) {
  if (state.sfxQ) state.sfxQ.length = 0; const water = wet(plan), msg = commitLine(mode, d.start, d.end, d.corner); state.line = null;
  const X = plan.tiles.map(t => t.x), Y = plan.tiles.map(t => t.y), low = a => a.reduce((p, q) => Math.min(p, q)), top = a => a.reduce((p, q) => Math.max(p, q));
  S3.world.rebuildNow(low(X), low(Y), top(X), top(Y), 30); S3.moving.scan(); refresh(true);
  hint(msg + (water ? ' Přes vodu vede jen most a ten se ve 3D zatím stavět nedá, zkus ji objet.' : ''), 7);
  if (sound) { const q = (state.sfxQ || []).splice(0); if (q.length) sound.sfx(q.includes('raze') ? 'raze' : q[0]); sound.soundForMessage(msg); }
}

// Každý snímek před krokem kamery: posun u okraje obrazovky a pole pod prstem, když se pohnula kamera; pole pod myší nejvýš jednou za snímek.
export function buildFrame(dt) {
  const r = S3.rig; if (!r.tool) return;
  if (drag) {
    const push = (v, max) => v < EDGE ? v / EDGE - 1 : v > max - EDGE ? 1 - (max - v) / EDGE : 0, ex = drag.far ? push(drag.px, r.w) : 0, ey = drag.far ? push(drag.py, r.h) : 0;
    if (ex || ey) { const v = r.gd * 0.8 * dt, c = Math.cos(r.az), s = Math.sin(r.az); r.gx += (c * ey + s * ex) * v; r.gz += (s * ey - c * ex) * v; r.limit(); r.moved++; }
    if (!r.still || camAt !== r.moved) { camAt = r.moved; follow(); }
  } else if (over && !over.seen) { over.seen = true; const t = tileAt(over.px, over.py, state.mode === 'bulldoze'); if (!t) { const o = over; clear(); over = { ...o, t: null }; } else { if (!over.t || over.t.x !== t.x || over.t.y !== t.y) preview({ start: t, end: t, trace: [t], px: over.px, py: over.py }); over.t = t; place(over.px, over.py); el('tip').hidden = state.mode !== 'bulldoze'; } }
}

// ---------- výběr nástroje ----------
export function pickTool(key) {
  if (!area) return; clear(); state.mode = key; S3.rig.tool = key ? tool : null; gridAt = '';
  for (const b of el('tools').children) { const on = (b.dataset.k || null) === key; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  if (!key) return; hint(TOOLS.find(t => t.key === key).help(), 7); refresh(false);
  if (!sound) import('../../src/sound.js').then(m => { if (!sound) { sound = m; m.initSound(); } }).catch(() => { /* bez zvuku */ });   // zvuky hry se stahují až se stavěním
}
export function initBuild(scene) {
  meshes(scene); const box = el('tools');
  const add = (key, name, icon) => { const b = document.createElement('button'); b.dataset.k = key; b.append(icon, name); b.setAttribute('aria-label', name); b.onclick = () => { b.blur(); pickTool(key && state.mode !== key ? key : null); }; box.append(b); };   // druhé klepnutí nástroj vypne
  const eye = document.createElement('i'); eye.textContent = '👁'; add('', 'Prohlížet', eye); for (const t of TOOLS) add(t.key, t.name, toolIcon(t.key) || ''); pickTool(null);
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !el('ov').hidden) return; if (drag) clear(); else pickTool(null); });   // Esc: nejdřív zruší tah, podruhé vypne nástroj
  el('v').addEventListener('pointerleave', () => { if (!drag && over) clear(); });
}
