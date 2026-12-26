// Zvednout a Snížit ve 3D světě: roh pole nejblíž prstu má vysoký ukazatel, změněný terén se ukáže dřív, než se prst pustí. Výpočet, cena i hlášky jsou ze src/terraform.js.
import { czk } from '../../src/currency.js';
import { Mesh, Group, CylinderGeometry, ConeGeometry, RingGeometry, MeshBasicMaterial, DoubleSide } from '../vendor/three.min.js';
import { N, NY } from '../../src/config.js';
import { state } from '../../src/state.js';
import { planCorner, raiseCorner, corners } from '../../src/terraform.js';
import { S3 } from './main.js';
import { Tiles } from './tiles.js';
import { hint } from './ui.js';
import { GOOD, BAD } from './spans.js';
import { built, soundOf, drawGrid, showTip, hideTip } from './build.js';
import { note } from './place.js';
import { M, LEV } from './land.js';

let mark = null, tip = null, area = null, at = null, down = false, seen = 0; const mats = [];
export function initCorner(scene) {
  const mat = () => { const m = new MeshBasicMaterial({ color: GOOD, transparent: true, opacity: 0.95, depthTest: false, side: DoubleSide, fog: false }); mats.push(m); return m; }, add = g => { const m = new Mesh(g, mat()); m.renderOrder = 13; mark.add(m); return m; };
  mark = new Group(); mark.visible = false; add(new CylinderGeometry(0.45, 0.45, 15, 8).translate(0, 7.5, 0)); tip = add(new ConeGeometry(2.6, 5, 14)); add(new RingGeometry(1.6, 2.7, 24).rotateX(-Math.PI / 2).translate(0, 0.4, 0)); scene.add(mark); area = new Tiles(scene, 0.55, 0.25, 5);
}
const dir = () => state.mode === 'lower' ? -1 : 1;
// Nejbližší roh mřížky k místu (fx, fy).
const near = p => ({ x: Math.max(0, Math.min(N, Math.round(p.fx))), y: Math.max(0, Math.min(NY, Math.round(p.fy))) });
function show(c, px, py) {
  const p = planCorner(c, dir()), wet = new Set((p.wet || []).map(t => t.y * N + t.x)), set = new Map(p.changes.map(q => [q.y * (N + 1) + q.x, q.h])), h = (x, y) => set.has(y * (N + 1) + x) ? set.get(y * (N + 1) + x) : state.hgt[y][x], seenT = new Set(), tiles = [];
  for (const q of p.changes.length ? p.changes : [c]) for (let j = -1; j <= 0; j++) for (let i = -1; i <= 0; i++) { const x = q.x + i, y = q.y + j, k = y * N + x; if (x < 0 || y < 0 || x >= N || y >= NY || seenT.has(k)) continue; seenT.add(k); tiles.push({ x, y, c: wet.has(k) ? '#3f9cf0' : p.ok ? GOOD : BAD, at: (X, Z) => { const u = X - x, v = Z - y; return LEV * ((h(x, y) * (1 - u) + h(x + 1, y) * u) * (1 - v) + (h(x, y + 1) * (1 - u) + h(x + 1, y + 1) * u) * v); } }); }
  area.show(tiles); drawGrid({ x: Math.min(N - 1, c.x), y: Math.min(NY - 1, c.y) }); mark.visible = true; mark.position.set(c.x * M, state.hgt[c.y][c.x] * LEV, c.y * M); for (const m of mats) m.color.set(p.ok ? GOOD : BAD); tip.position.y = 17; tip.rotation.x = dir() < 0 ? Math.PI : 0; cornerFrame();
  showTip(p.ok ? '<b>' + p.cost + ' ' + czk() + '</b> · ' + corners(p.changes.length) + (wet.size ? '<br>🌊 zalije se voda' + (p.lost ? '<br><em>zničí cestu nebo koleje</em>' : '') : '') : '<em>tady to nejde</em>', !p.ok, px, py); note(p.ok ? '' : p.msg, true);
}
function move(px, py) { const p = S3.rig.pick(px, py, null); if (!p) return; const c = near(p); if (!at || c.x !== at.x || c.y !== at.y) at = c; show(at, px, py); }
export function clearCorner() { at = null; down = false; if (!mark) return; mark.visible = false; area.show([]); }
export const cornerTool = {
  down(px, py) { S3.rig.follow = null; el('hint').className = 'off'; down = true; at = null; move(px, py); }, move(px, py) { if (down) move(px, py); },
  up(px, py) {
    if (!down) return; move(px, py); const c = at; down = false; hideTip(); note(''); area.show([]); drawGrid(null); if (!c) return;
    const i = (c.x === N ? 1 : 0) + (c.y === NY ? 2 : 0), corner = [0, 1, 3, 2][i], p = planCorner(c, dir()); if (state.sfxQ) state.sfxQ.length = 0;
    const msg = raiseCorner({ x: c.x - (c.x === N ? 1 : 0), y: c.y - (c.y === NY ? 1 : 0) }, corner, dir()); if (p.ok) built(p.changes.concat(p.wet || []), true); hint(msg, 6); soundOf(msg); mark.position.y = state.hgt[c.y][c.x] * LEV; at = null;   // ukazatel zůstane: dalším klepnutím na stejné místo se mění dál
  },
  cancel() { clearCorner(); hideTip(); note(''); drawGrid(null); },
  hover(px, py) { if (performance.now() - seen < 40) return; seen = performance.now(); move(px, py); },
};
const el = id => document.getElementById(id);
export function cornerFrame() { if (mark && mark.visible) mark.scale.setScalar(Math.max(0.6, S3.rig.d / 170)); }
