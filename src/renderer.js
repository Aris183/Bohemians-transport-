// Kreslení na canvas. Jen čte stav hry, nic nepočítá.
import { N, TW, TH, T, B, SIZE } from './config.js';
import { state } from './state.js';
import { cam } from './camera.js';
import { tileTop } from './iso.js';
import { hash } from './generation.js';
import { canPlace } from './buildings.js';

const HW = TW / 2, HH = TH / 2;
const GRASS = ['#6aa84f', '#62a048', '#74b058'], FOREST = ['#4f8a3c', '#488236'], WATER = ['#3f7fb5', '#4a8ac0'];
const COLORS = { [B.LUMBER]: ['#7a5a35', '#2f6b2c'], [B.DEPOT]: ['#8a8a8a', '#4a4a4a'], [B.LOAD]: ['#d8d0b8', '#3b6fb5'], [B.UNLOAD]: ['#d8d0b8', '#d98a2b'], [B.SAWMILL]: ['#8b5a2b', '#b5412f'] };
let canvas, ctx, dpr = window.devicePixelRatio || 1;

export function initRenderer(c) { canvas = c; ctx = c.getContext('2d'); resize(); window.addEventListener('resize', resize); }
export function resize() { canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr; draw(); }

function poly(pts, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill(); }
function diamond(sx, sy, col) { poly([[sx, sy], [sx + HW, sy + HH], [sx, sy + TH], [sx - HW, sy + HH]], col); }
function tree(cx, by) {
  ctx.fillStyle = '#5a3b22'; ctx.fillRect(cx - 1, by - 4, 2, 5);
  ctx.fillStyle = '#2f6b2c'; ctx.fillRect(cx - 5, by - 9, 10, 6); ctx.fillRect(cx - 3, by - 13, 6, 5); ctx.fillRect(cx - 1, by - 16, 2, 3);
  ctx.fillStyle = '#3d8a38'; ctx.fillRect(cx - 5, by - 9, 3, 3); ctx.fillRect(cx - 3, by - 13, 2, 2);
}
// Budova: k = velikost vůči 2×2 (lesní těžba 1.5, pila 2, zastávky a depo 1)
function building(cx, cy, wall, roof, k) {
  ctx.fillStyle = wall; ctx.fillRect(cx - 14 * k, cy - 6 * k, 28 * k, 14 * k);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(cx - 14 * k, cy + 3 * k, 28 * k, 5 * k);
  ctx.fillStyle = roof; ctx.fillRect(cx - 18 * k, cy - 12 * k, 36 * k, 7 * k); ctx.fillRect(cx - 12 * k, cy - 17 * k, 24 * k, 6 * k);
  ctx.fillStyle = '#3a2a1a'; ctx.fillRect(cx - 3 * k, cy + 1 * k, 6 * k, 7 * k);
}
function drawBuilding(code, ox, oy) {
  const s = SIZE[code], cx = (ox - oy) * HW, cy = (ox + oy) * HH + s * HH;
  building(cx, cy, COLORS[code][0], COLORS[code][1], s / 2);
}
function truck(k) {
  const sx = (k.x - k.y) * HW, sy = (k.x + k.y) * HH + HH;
  ctx.fillStyle = '#c0392b'; ctx.fillRect(sx - 9, sy - 11, 13, 9);
  ctx.fillStyle = '#7a1f16'; ctx.fillRect(sx + 4, sy - 11, 5, 9);
  ctx.fillStyle = '#222'; ctx.fillRect(sx - 8, sy - 3, 4, 3); ctx.fillRect(sx + 3, sy - 3, 4, 3);
  if (k.load > 0) { ctx.fillStyle = '#8b5a2b'; ctx.fillRect(sx - 8, sy - 15, 11, 4); }
  if (state.truckSel === k) { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1.5; ctx.strokeRect(sx - 11, sy - 17, 22, 21); }
}
function label(text, sx, sy, color) {
  ctx.strokeStyle = '#1d2b2a'; ctx.strokeText(text, sx, sy); ctx.fillStyle = color; ctx.fillText(text, sx, sy);
}
function outline(ox, oy, s, col, w) {
  const a = tileTop(ox, oy), b = tileTop(ox + s, oy), c = tileTop(ox + s, oy + s), d = tileTop(ox, oy + s);
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.lineTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy); ctx.closePath(); ctx.stroke();
}

export function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1d2b2a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const s = cam.z * dpr; ctx.setTransform(s, 0, 0, s, cam.x * dpr, cam.y * dpr); ctx.imageSmoothingEnabled = false;
  for (let d = 0; d <= 2 * N - 2; d++) for (let x = Math.max(0, d - N + 1); x <= Math.min(d, N - 1); x++) {
    const y = d - x, { sx, sy } = tileTop(x, y), t = state.map[y][x], h = hash(x, y), b = state.bld[y][x];
    let col;
    if (state.road[y][x] || b) col = '#9b8f78';
    else if (t === T.GRASS) col = GRASS[(h * 3) | 0];
    else if (t === T.FOREST) col = FOREST[(h * 2) | 0];
    else col = WATER[(h * 2) | 0];
    diamond(sx, sy, col);
    if (state.bridge[y][x]) {   // most: dřevěná paluba s prkny
      poly([[sx, sy + 2], [sx + HW * 0.85, sy + HH], [sx, sy + TH - 2], [sx - HW * 0.85, sy + HH]], '#9b7a4b');
      ctx.strokeStyle = '#6d5230'; ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(sx + i * 4, sy + HH - 4 + Math.abs(i)); ctx.lineTo(sx + i * 4, sy + HH + 4 - Math.abs(i)); ctx.stroke(); }
    }
    if (t === T.FOREST && !b) {   // čím méně dřeva, tím řidší les
      const n = Math.max(1, Math.min(3, Math.ceil(state.stock[y][x] / 7)));
      tree(sx - 6, sy + 9); if (n > 1) tree(sx + 5, sy + 11); if (n > 2) tree(sx, sy + 6);
    }
    if (b) { const o = state.org[y][x], sz = SIZE[b]; if (o.x + sz - 1 === x && o.y + sz - 1 === y) drawBuilding(b, o.x, o.y); }
  }
  // náhled stavby (zelený = lze postavit, červený = nelze)
  if (state.ghost) {
    const g = state.ghost, c = canPlace(g.mode, g.x, g.y);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const p = tileTop(g.x + i, g.y + j); diamond(p.sx, p.sy, c.ok ? 'rgba(80,230,80,.55)' : 'rgba(235,70,60,.55)'); }
    if (c.ok) { ctx.globalAlpha = 0.65; drawBuilding(c.code, g.x, g.y); ctx.globalAlpha = 1; }
  }
  if (state.infoSel) { const o = state.infoSel, b = state.bld[o.y][o.x]; if (b) outline(o.x, o.y, SIZE[b], '#ffe27a', 1.6); }
  state.trucks.forEach(truck);
  ctx.font = 'bold 9px Georgia'; ctx.textAlign = 'center'; ctx.lineWidth = 2.5;
  state.lumbers.forEach(m => { const t = tileTop(m.x + 1, m.y + 1); label('' + state.bw[m.y][m.x], t.sx, t.sy - 18, '#ffe27a'); });
  state.sawmills.forEach(f => { const t = tileTop(f.x + 2, f.y + 2); label('' + f.planks, t.sx, t.sy - 26, '#f4f0e0'); });
  state.stations.forEach(st => { const t = tileTop(st.x, st.y); label('Z' + st.id, t.sx, t.sy - 6, st.kind === 'load' ? '#a8d4ff' : '#ffd9a0'); });
  state.pops.forEach(p => { const t = tileTop(p.x, p.y); label(p.text, t.sx, t.sy - 8 - p.t * 0.4, p.color || '#8dff8d'); });
  if (state.sel) outline(state.sel.x, state.sel.y, 1, '#ffe27a', 1.5);
}
