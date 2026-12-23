// Stavění ve 3D světě: sloupec nástrojů, tah prstem nebo myší, náhled na terénu s cenou a položení. Pravidla, ceny i hlášky jsou z hry (src/buildings.js), tvar tahu z src/linetool.js jako na 2D mapě.
// Nový nástroj = řádek v TOOLS (tažený po polích: klíč je režim z planLine / commitLine; s potvrzením: place a režim v place.js; ikona podle klíče z src/icons.js).
import { LineSegments, BufferGeometry, BufferAttribute, LineBasicMaterial } from '../vendor/three.min.js';
import { N, SIZE, COST, DEMOLISH_COST, bldH } from '../../src/config.js';
import { state } from '../../src/state.js';
import { stationAtTile, stW, stH } from '../../src/world.js';
import { commitLine, inspectDemolish, fields } from '../../src/buildings.js';
import { dragPlan } from '../../src/linetool.js';
import { toolIcon } from '../../src/icons.js';
import { S3, project } from './main.js';
import { height, hint, refresh } from './ui.js';
import { Tiles } from './tiles.js';
import { tapped, closePanels } from './ops.js';
import { placer, startPlace, endPlace, showReach, note } from './place.js';
import { M, LEV, groundY, rideY, isWater } from './land.js';
import { signalPlan, signalTiles, signalTip, signalGhost, signalCommit, signalBar, signalHelp, closeSignalMenu } from './signals3d.js';

// Nástroje ve skupinách jako na 2D mapě; položka se jménem group se otevře vedle sloupce. place = staví se náhledem s potvrzením (place.js), ostatní tahem.
export const TOOLS = [
  { group: 'roads', name: 'Silnice', icon: 'road', tools: [
    { key: 'road', name: 'Silnice', help: () => 'Táhni jedním prstem: rovná silnice, ' + COST.road + ' Kč za pole. Dva prsty hýbou mapou a tah zruší.' },
    { key: 'stGoods', name: 'Nákladní zastávka', place: true, help: () => 'Klepni na <b>rovnou silnici</b> (průjezdná zastávka) nebo <b>vedle ní</b> (zastávka u cesty), nejdál 3 pole od podniku.' },
    { key: 'stPax', name: 'Osobní zastávka', place: true, help: () => 'Klepni ve městě na <b>rovnou silnici</b> (průjezdná zastávka) nebo <b>vedle ní</b> (zastávka u cesty). Cestující chodí z domů do 3 polí.' },
    { key: 'depot', name: 'Depo', place: true, help: () => 'Klepni na <b>volnou trávu vedle silnice</b>. Auta a autobusy pak koupíš klepnutím na hotové depo.' },
  ] },
  { group: 'rails', name: 'Železnice', icon: 'rail', tools: [
    { key: 'rail', name: 'Koleje', help: () => 'Táhni jedním prstem rovně, šikmo nebo za roh (vznikne oblouk), ' + COST.rail + ' Kč za pole. Dva prsty hýbou mapou a tah zruší.' },
    { key: 'railStation', name: 'Nádraží', help: () => 'Táhni <b>po rovné koleji nebo po trávě</b> tolik polí, jak dlouhé má být nádraží. Obdélníkem vznikne víc kolejí vedle sebe. ' + COST.railStation + ' Kč za pole.' },
    { key: 'railDepot', name: 'Žel. depo', place: true, help: () => 'Klepni na <b>volnou trávu vedle koleje</b>. Vlaky pak koupíš klepnutím na hotové depo.' },
    { key: 'signal', name: 'Semafor', help: signalHelp },
  ] },
  { key: 'bulldoze', name: 'Bourat', help: () => 'Klepni na stavbu, nebo táhni obdélník přes silnice, koleje a les (' + DEMOLISH_COST.forest + ' Kč). Budovy tahem nezmizí. Dva prsty tah zruší.' },
];
const toolOf = key => TOOLS.flatMap(t => t.tools || t).find(t => t.key === key);
const el = id => document.getElementById(id), kc = v => Math.round(v).toLocaleString('cs-CZ') + ' Kč';
const EDGE = 46, GRID = 7;   // okraj obrazovky, u kterého se kamera při tahu posouvá (px); dosah mřížky (pole)
let drag = null, over = null, touch = true, camAt = 0, sound = null;   // over = pole pod myší bez stisku

// ---------- náhled: pole ležící přesně na terénu a mřížka okolo prstu ----------
export const GOOD = '#46e05a', BAD = '#f0412f';
let area = null, grid = null, gridAt = '';
function meshes(scene) {
  area = new Tiles(scene, 0.5, 0.22, 5);
  const l = new BufferGeometry(), n = (2 * GRID + 1) * (2 * GRID + 2) * 4; l.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3)); l.setAttribute('color', new BufferAttribute(new Float32Array(n * 4), 4));
  grid = new LineSegments(l, new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false })); grid.frustumCulled = false; grid.matrixAutoUpdate = false; grid.visible = false; grid.renderOrder = 7; scene.add(grid);
}
const drawTiles = tiles => area.show(tiles.map(t => ({ x: t.x, y: t.y, c: t.ok ? GOOD : BAD })));
export function drawGrid(t) {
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
  if (state.mode === 'signal') { const p = state.line = signalPlan(d), t = el('tip'); area.show(signalTiles(p)); signalGhost(p); drawGrid(d.end); t.innerHTML = signalTip(p); t.className = p.ok ? '' : 'bad'; t.hidden = false; return place(d.px, d.py); }
  let plan = dragPlan(state.mode, d, tilePx(d.end)); if (state.mode === 'bulldoze' && plan.tiles.length === 1) plan = target(d.end, plan);
  state.line = plan; drawTiles(plan.tiles); drawGrid(d.end);
  const bad = plan.count ? 1 - plan.ok : plan.tiles.length - plan.ok, tip = el('tip'), cost = plan.cost < 0 ? '+' + kc(-plan.cost) : kc(plan.cost);
  const st = plan.station; showReach(st && st.ok ? { ...st.o, w: st.w, h: st.h } : null); note(st && st.ok ? st.info : '');
  const text = plan.ok ? '<b>' + cost + '</b> · ' + fields(plan.count ? plan.tiles.length : plan.ok) + (plan.curve ? ' · oblouk' : '') : '', no = wet(plan) ? 'přes vodu to nejde' : plan.why || (st && st.msg) || (plan.poor ? 'nemáš dost peněz' : plan.ok ? fields(bad) + ' nejde' : 'tady to nejde');
  tip.innerHTML = text + (bad ? (text ? '<br>' : '') + '<em>' + no + '</em>' : ''); tip.className = plan.ok ? '' : 'bad'; tip.hidden = false; place(d.px, d.py);
}
// Cena je nad prstem, u horního okraje vedle něj: nikdy ne pod ním.
function place(px, py) {
  const tip = el('tip'), w = tip.offsetWidth, h = tip.offsetHeight, up = touch ? 62 : 22, r = S3.rig; let x = px - w / 2, y = py - up - h; if (y < 54) { y = Math.max(54, py - h / 2); x = px + up + w > r.w - 4 ? px - up - w : px + up; }
  tip.style.transform = 'translate(' + Math.round(Math.max(4, Math.min(r.w - w - 4, x))) + 'px,' + Math.round(y) + 'px)';
}
function clear() { drag = over = null; showReach(null); note(''); state.line = null; drawTiles([]); drawGrid(null); signalGhost(null); el('tip').hidden = true; }

// ---------- tah ----------
const solid = (x, y) => height(x, y) || (state.bridge[y][x] ? Math.max(0, rideY(x + 0.5, y + 0.5) - groundY(x + 0.5, y + 0.5)) : 0);
const tileAt = (px, py, tall) => { const h = S3.rig.pick(px, py, tall ? solid : null); return h && { x: h.x, y: h.y }; };   // při bourání se míří i na zeď a střechu, jinak vždy na zem
function follow() {   // tah dojel na nové pole (posunul se prst, nebo pod ním kamera)
  if (state.mode === 'bulldoze' && !drag.far) return; const t = tileAt(drag.px, drag.py); if (t && (t.x !== drag.end.x || t.y !== drag.end.y)) { drag.end = t; preview(drag); }
}
const tool = {
  down(px, py, finger) { clear(); touch = finger; el('hint').className = 'off';   // stará hláška nezakrývá náhled
     if (state.mode === 'signal') closeSignalMenu(); const t = tileAt(px, py, state.mode === 'bulldoze'); if (!t) return; drag = { start: t, end: t, trace: [t], px, py, x0: px, y0: py, far: false }; S3.rig.follow = null; preview(drag); },
  move(px, py) { if (!drag) return; drag.px = px; drag.py = py; if (Math.hypot(px - drag.x0, py - drag.y0) > 10) drag.far = true; follow(); if (drag) place(px, py); },
  up(px, py) {
    if (!drag) return; this.move(px, py); const d = drag, plan = state.line; clear();
    if (state.mode !== 'signal' && d.start.x === d.end.x && d.start.y === d.end.y && S3.fleet.hit(px, py, 22, project)) return tapped(px, py);   // klepnutí na vozidlo otevře jeho panel i s nástrojem
    commit(state.mode, d, plan);
  },
  cancel: clear,
  hover(px, py) { over = { px, py, t: over && over.t, seen: false }; touch = false; },
};
function commit(mode, d, plan) {
  if (state.sfxQ) state.sfxQ.length = 0; const water = wet(plan), msg = mode === 'signal' ? signalCommit(plan) : commitLine(mode, d.start, d.end, d.corner); state.line = null;
  built(plan.tiles.concat(plan.station ? plan.station.ladder || [] : []));
  hint(msg + (water ? ' Přes vodu vede jen most a ten se ve 3D zatím stavět nedá, zkus ji objet.' : ''), 7); soundOf(msg);
}
// Po každé stavbě: změněné bloky se postaví hned a rozhraní se srovná. tiles = pole, kterých se stavba týkala.
export function built(tiles) {
  const X = tiles.map(t => t.x), Y = tiles.map(t => t.y), low = a => a.reduce((p, q) => Math.min(p, q)), top = a => a.reduce((p, q) => Math.max(p, q));
  S3.world.rebuildNow(low(X), low(Y), top(X), top(Y), 30); S3.moving.scan(); refresh(true);
}
export function soundOf(msg) {
  if (sound) { const q = (state.sfxQ || []).splice(0); if (q.length) sound.sfx(q.includes('raze') ? 'raze' : q[0]); sound.soundForMessage(msg); }
}

// Každý snímek před krokem kamery: posun u okraje obrazovky a pole pod prstem, když se pohnula kamera; pole pod myší nejvýš jednou za snímek.
export function buildFrame(dt) {
  const r = S3.rig; if (r.tool !== tool) return;
  if (drag) {
    const push = (v, max) => v < EDGE ? v / EDGE - 1 : v > max - EDGE ? 1 - (max - v) / EDGE : 0, ex = drag.far ? push(drag.px, r.w) : 0, ey = drag.far ? push(drag.py, r.h) : 0;
    if (ex || ey) { const v = r.gd * 0.8 * dt, c = Math.cos(r.az), s = Math.sin(r.az); r.gx += (c * ey + s * ex) * v; r.gz += (s * ey - c * ex) * v; r.limit(); r.moved++; }
    if (!r.still || camAt !== r.moved) { camAt = r.moved; follow(); }
  } else if (over && !over.seen) { over.seen = true; const t = tileAt(over.px, over.py, state.mode === 'bulldoze'); if (!t) { const o = over; clear(); over = { ...o, t: null }; } else { if (!over.t || over.t.x !== t.x || over.t.y !== t.y) preview({ start: t, end: t, trace: [t], px: over.px, py: over.py }); over.t = t; place(over.px, over.py); el('tip').hidden = state.mode !== 'bulldoze'; } }
}

// ---------- výběr nástroje ----------
let open = null;   // otevřená skupina nástrojů
export function openGroup(g) {
  open = g; const sub = el('subtools'), G = TOOLS.find(t => t.group === g); sub.textContent = ''; sub.hidden = !G; if (G) G.tools.forEach(t => sub.append(button(t.key, t.name, toolIcon(t.key)))); marks();
}
function marks() { for (const b of document.querySelectorAll('#tools button, #subtools button')) { const on = b.dataset.g ? b.dataset.g === open : b.dataset.k !== undefined && (b.dataset.k || null) === state.mode && !(open && !b.dataset.k); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } }
export function pickTool(key) {
  if (!area) return; clear(); endPlace(); if (key) closePanels(); const t = toolOf(key); state.mode = key; S3.rig.tool = !key ? null : t && !t.place ? tool : placer; gridAt = ''; marks(); signalBar(key);
  if (!key) return; if (S3.rig.tool === placer) startPlace(key); if (t) hint(t.help(), 7); refresh(false);
  if (!sound) import('../../src/sound.js').then(m => { if (!sound) { sound = m; m.initSound(); } }).catch(() => { /* bez zvuku */ });   // zvuky hry se zapnou až se stavěním
}
function button(key, name, icon) { const b = document.createElement('button'); b.dataset.k = key; b.append(icon || '', name); b.setAttribute('aria-label', name); b.onclick = () => { b.blur(); if (!key) openGroup(null); pickTool(key && state.mode !== key ? key : null); }; return b; }   // druhé klepnutí nástroj vypne
export function initBuild(scene, fleetPanel) {
  meshes(scene); const box = el('tools'), pic = t => { const e = document.createElement('i'); e.textContent = t; return e; };
  box.append(button('', 'Prohlížet', pic('👁')));
  for (const t of TOOLS) { if (!t.group) { const b = button(t.key, t.name, toolIcon(t.key)); b.addEventListener('click', () => openGroup(null)); box.append(b); continue; }
    const b = document.createElement('button'); b.dataset.g = t.group; b.append(toolIcon(t.icon), t.name); b.onclick = () => { b.blur(); const g = open === t.group ? null : t.group; pickTool(null); closePanels(); openGroup(g); }; box.append(b); }
  const all = document.createElement('button'); all.append(pic('📊'), 'Přehled'); all.onclick = () => { all.blur(); openGroup(null); pickTool(null); fleetPanel(); }; box.append(all); pickTool(null);
  addEventListener('keydown', e => { if (e.key !== 'Escape' || !el('ov').hidden) return; if (drag) clear(); else if (state.mode) pickTool(null); else { openGroup(null); closePanels(); } });   // Esc: nejdřív zruší tah, potom nástroj, potom zavře panel
  el('v').addEventListener('pointerleave', () => { if (!drag && over) clear(); });
}
