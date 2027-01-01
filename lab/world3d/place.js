// Stavby s náhledem a potvrzením ve 3D světě (zastávky, depa, sídlo firmy): klepnutí ukáže náhled, prst nebo šipky ho posunou, ✓ postaví.
// Náhled drží hra (state.ghost, src/buildings.js) i s pravidly, cenou a texty; tady je jen kreslení a tlačítka.
import { czk } from '../../src/currency.js';
import { Mesh, MeshLambertMaterial } from '../vendor/three.min.js';
import { N, NY, COST, NEAR, SIZE, STATION_TYPES, INDUSTRY_TYPES, nearOf } from '../../src/config.js';
import { state } from '../../src/state.js';
import { DOORS, rectDist, boxOf, stopTiles } from '../../src/world.js';
import { canPlace, startGhost, moveGhost, rotateGhost, confirmGhost, cancelGhost, reachType, planStops, buildStops } from '../../src/buildings.js';
import { S3, project } from './main.js';
import { height, hint, inWorld } from './ui.js';
import { Tiles } from './tiles.js';
import { GOOD, BAD } from './spans.js';
import { built, soundOf, drawGrid, pickTool } from './build.js';
import { ghostModels, ghostSite } from './objects.js';
import { toGeometry } from './model.js';
import { M, groundY, inM } from './land.js';

const el = id => document.getElementById(id), kc = v => Math.round(v).toLocaleString('cs-CZ') + ' ' + czk();
// Nástroj → druh stavby na poli: zastávka na silnici je průjezdná, vedle ní zastávka u cesty (na 2D mapě se vybírají zvlášť).
const VARIANT = { stGoods: ['stop', 'station'], stPax: ['paxStop', 'paxStation'] };
const SNAP = { hq: 1, subst: 1, exportSub: 1, port: 1, yard: 1 };   // klepnutí poblíž si hra sama přichytí na vhodné místo
const modeAt = (key, x, y) => VARIANT[key] ? VARIANT[key][state.road[y][x] ? 0 : 1] : key;
let rect = null;   // zastávka tahem: { a, b } rohy obdélníku (míst na víc vozidel), null = jedno pole
let key = null, area = null, reach = null, body = [], press = null, mat = null, turn = 0;

// ---------- dosah zastávky ----------
// r = { x, y, w, h, pax, R } nebo null: modře dosah k domům, oranžově k podnikům, žlutě podniky, které zastávka obslouží.
export function reachTiles(r) {
  const out = new Map(), put = (x, y, c) => { if (inM(x, y)) out.set(y * N + x, { x, y, c }); }, R = r.pax ? r.R || NEAR : 3;
  for (let y = r.y - R; y < r.y + r.h + R; y++) for (let x = r.x - R; x < r.x + r.w + R; x++) put(x, y, r.pax ? '#5aaaff' : '#ffaa3c');
  if (!r.pax) for (const [k, list] of Object.entries(state.inds)) { const t = INDUSTRY_TYPES[k]; if (t) for (const m of list) if (rectDist(r.x, r.y, r.w, m.x, m.y, SIZE[t.code], r.h) <= nearOf(m)) for (let j = 0; j < SIZE[t.code]; j++) for (let i = 0; i < SIZE[t.code]; i++) put(m.x + i, m.y + j, '#fff04a'); }
  return [...out.values()];
}
export const showReach = (r, marked = []) => { if (reach) reach.show((r && state.reachOn !== false ? reachTiles(r) : []).concat(marked), 0.03); };
export function note(html, bad) { html = html && inWorld(html); const e = el('note'); if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; e.scrollTop = 0; } e.className = bad ? 'bad' : ''; e.hidden = !html; }

// ---------- náhled ----------
const OWN = '#4696ff', isPax = () => key === 'stPax';
// Obdélník zastávky: zeleně nová pole, modře hotové zastávky, které se připojí, červeně co nejde.
function showRect() {
  for (const m of body) { S3.scene.remove(m); m.geometry.dispose(); } body = []; el('place').hidden = false; document.body.classList.add('placing', 'rect');
  const p = planStops(rect.a, rect.b, isPax()), tiles = p.tiles.map(t => ({ x: t.x, y: t.y, c: !t.ok ? BAD : t.own ? OWN : GOOD })); for (const s of p.join) for (const q of stopTiles(s)) if (!tiles.some(t => t.x === q.x && t.y === q.y)) tiles.push({ x: q.x, y: q.y, c: OWN });
  area.show(tiles); drawGrid(rect.b); showReach(p.ok ? { ...p.box, pax: isPax() } : null);
  if (p.ok) for (const t of p.tiles) if (t.ok && !t.own) for (const [md, a] of ghostModels({ mode: t.mode, x: t.x, y: t.y, size: 1 }, { ...t.c, kind: isPax() ? 'pax' : 'load' })) { const m = new Mesh(toGeometry(md), mat); m.position.set((t.x + 0.5) * M, groundY(t.x + 0.5, t.y + 0.5) + 0.05, (t.y + 0.5) * M); m.rotation.y = -a; m.renderOrder = 4; S3.scene.add(m); body.push(m); }
  note(p.msg, !p.ok); el('pOk').disabled = !p.ok; el('pOk').innerHTML = '✓<small>' + (p.ok ? kc(p.cost) : 'nejde') + '</small>'; el('pRot').style.visibility = 'hidden';
}
function show(msg) {
  document.body.classList.remove('rect'); const g = state.ghost; for (const m of body) { S3.scene.remove(m); m.geometry.dispose(); } body = []; el('place').hidden = !g; document.body.classList.toggle('placing', !!g);
  if (!g) { area.show([]); showReach(null); note(''); drawGrid(null); return; }
  const c = canPlace(g.mode, g.x, g.y), tiles = []; for (let y = 0; y < (g.h || g.size); y++) for (let x = 0; x < g.size; x++) tiles.push({ x: g.x + x, y: g.y + y, c: c.ok ? GOOD : BAD });
  if (g.face >= 0) { const d = DOORS[g.face], x = g.x + d[0], y = g.y + d[1]; if (inM(x, y)) tiles.push({ x, y, c: '#4696ff' }); }   // modré pole = kam vedou vrata
  if (c.dock) tiles.push({ x: c.dock.x, y: c.dock.y, c: '#4696ff' });   // u přístavu místo, kde bude stát loď
  if (c.ok && c.join) for (const q of c.join.flatMap(stopTiles)) tiles.push({ x: q.x, y: q.y, c: OWN });
  area.show(tiles); drawGrid({ x: g.x + (g.size >> 1), y: g.y + ((g.h || g.size) >> 1) }); showReach(c.ok && c.join ? { ...boxOf({ x: g.x, y: g.y, size: 1, more: c.join.flatMap(stopTiles) }), pax: c.kind === 'pax' } : c.ok && c.kind ? { x: g.x, y: g.y, w: g.size, h: g.h || g.size, pax: c.kind === 'pax', R: reachType(g.mode) } : null);
  if (c.ok) for (const [t, a] of ghostModels(g, c)) { const m = new Mesh(toGeometry(t), mat); const z = g.size / 2; m.position.set((g.x + z) * M, groundY(g.x + z, g.y + z) + 0.05, (g.y + z) * M); m.rotation.y = -a; m.renderOrder = 4; S3.scene.add(m); body.push(m); }
  const site = c.ok && ghostSite(g, c); if (site) { const m = new Mesh(site, mat); m.position.y = 0.05; m.renderOrder = 4; S3.scene.add(m); body.push(m); }
  note(msg, !c.ok); el('pOk').disabled = !c.ok; el('pOk').innerHTML = '✓<small>' + (c.ok ? kc((COST[g.mode] || 0) + c.fcost) : 'nejde') + '</small>'; el('pRot').style.visibility = g.face >= 0 || c.sides && c.sides.length > 1 ? '' : 'hidden';
}
// Posune (nebo teprve ukáže) náhled na pole; přechod ze silnice na trávu změní druh zastávky.
function put(x, y, tap) {
  const g = state.ghost, t = tap && STATION_TYPES[key]; if (t && t.air) { x -= t.size - 1 >> 1; y -= (t.sizeH || t.size) - 1 >> 1; }   // velká plocha má střed pod prstem
  x = Math.max(0, Math.min(N - 1, x)); y = Math.max(0, Math.min(NY - 1, y)); if (g && g.x === x && g.y === y) return; const m = modeAt(key, x, y);
  show(g && g.mode === m && !(tap && SNAP[m]) ? moveGhost(x - g.x, y - g.y) : startGhost(m, { x, y }));
}
// Náhled, který by zakryl popis nebo tlačítka, se s mapou posune do volného místa.
function uncover() {
  const g = state.ghost, r = S3.rig; if (!g) return;
  if (g.size > 2) {   // letiště: do záběru se musí vejít celé, popis smí zakrýt jen kraj
    const W = g.size, H = g.h || W, pts = [[0, 0], [W, 0], [W, H], [0, H]].map(([a, b]) => project((g.x + a) * M, groundY(g.x + W / 2, g.y + H / 2), (g.y + b) * M, {})), n = el('note').getBoundingClientRect(); return r.w > r.h ? r.bring(pts, n.right - 30, 66, r.w - 212, r.h - 12) : r.bring(pts, 72, r.h * 0.38, r.w - 12, r.h - 220);
  }
  const o = project((g.x + g.size / 2) * M, groundY(g.x + 0.5, g.y + 0.5), (g.y + g.size / 2) * M, {}), wide = r.w > r.h, x0 = wide ? el('note').getBoundingClientRect().right + 40 : 40, x1 = wide ? r.w - 230 : r.w - 40, y0 = wide ? 80 : r.h * 0.42, y1 = wide ? r.h - 40 : r.h - 250;
  r.bring([o], x0, y0, x1, y1);
}
export const placer = {
  down(px, py) { press = { px, py, far: false }; },
  move(px, py) { if (!press) return; if (Math.hypot(px - press.px, py - press.py) > 8) press.far = true; if (press.far) this.to(px, py); },
  up(px, py) { if (!press) return; this.to(px, py); press = null; uncover(); },
  to(px, py) {
    const t = S3.rig.pick(px, py, null); if (!t) return; el('hint').className = 'off';
    if (VARIANT[key] && press && press.far) { const a = press.from || (press.from = S3.rig.pick(press.px, press.py, null) || t); if (rect && rect.b.x === t.x && rect.b.y === t.y) return; if (a.x !== t.x || a.y !== t.y) { if (state.ghost) cancelGhost(); state.mode = key; rect = { a: { x: a.x, y: a.y }, b: { x: t.x, y: t.y } }; return showRect(); } }
    rect = null;
    put(t.x, t.y, true);
  },
  cancel() { press = null; }, hover() { /* myš bez stisku náhled neposouvá */ },
};
export function startPlace(k) { key = k; }
export function placeAt(x, y) { if (key) put(x, y, true); }   // rovnou ukáže náhled na daném místě (sídlo na náměstí)
export function endPlace() { key = null; press = null; rect = null; if (state.ghost) cancelGhost(); if (area) show(); }
function confirm() {
  if (rect) {
    if (state.sfxQ) state.sfxQ.length = 0; const p = buildStops(rect.a, rect.b, isPax()); if (!p.ok) return showRect(); const b = p.box; pickTool(null); built([{ x: b.x - 1, y: b.y - 1 }, { x: b.x + b.w, y: b.y + b.h }]); hint(p.msg, 8); return soundOf(p.msg);
  }
  const g = state.ghost; if (!g) return; if (state.sfxQ) state.sfxQ.length = 0; const msg = confirmGhost(); if (state.ghost) return show(msg);
  const tiles = [{ x: g.x, y: g.y }, { x: g.x + g.size, y: g.y + (g.h || g.size) }]; pickTool(null); built(tiles); hint(msg, 8); soundOf(msg);
}

// ---------- tlačítka ----------
const STEP = [['↖', -1, 0], ['↗', 0, -1], ['↙', 0, 1], ['↘', 1, 0]];   // při výchozím pohledu stejně jako na 2D mapě
const turned = ([, x, y]) => { for (let i = 0; i < turn; i++) [x, y] = [-y, x]; return [x, y]; };
export function initPlace(scene) {
  area = new Tiles(scene, 0.6, 0.28, 8); reach = new Tiles(scene, 0.3, 0.1, 3); mat = new MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.72 });
  const box = el('place'), add = (id, html, name, fn) => { const b = document.createElement('button'); b.id = id; b.innerHTML = html; b.setAttribute('aria-label', name); b.onclick = () => { b.blur(); fn(); }; box.append(b); return b; };
  add('pNo', '✕', 'Zrušit', () => pickTool(null)); add('pOk', '✓', 'Potvrdit', confirm); add('pRot', '⟳', 'Otočit', () => show(rotateGhost()));
  STEP.forEach((s, i) => add('p' + i, '<span>➜</span>', 'Posunout', () => { const g = state.ghost, [x, y] = turned(s); if (g) { put(g.x + x, g.y + y); uncover(); } }));
}
// Šipky ukazují tam, kam se náhled na obrazovce opravdu pohne, i když je kamera otočená.
export function placeFrame() {
  const r = S3.rig; if (!state.ghost && !rect) return; turn = ((Math.round((r.az - Math.PI / 4) / (Math.PI / 2)) % 4) + 4) % 4; const c = Math.cos(r.az), s = Math.sin(r.az), t = Math.max(0.35, Math.sin(r.tilt));
  STEP.forEach((q, i) => { const [x, y] = turned(q), a = Math.round(Math.atan2((x * c + y * s) * t, x * s - y * c) * 57.3), e = el('p' + i).firstChild; if (e.dataset.a !== '' + a) { e.dataset.a = a; e.style.transform = 'rotate(' + a + 'deg)'; } });
}
