// Kreslení na canvas. Jen čte stav hry, nic nepočítá.
import { N, TW, TH, T, B } from './config.js';
import { state } from './state.js';
import { cam } from './camera.js';
import { tileTop, blockCenter } from './iso.js';
import { hash } from './generation.js';
import { canPlace } from './buildings.js';

const GRASS = ['#6aa84f', '#62a048', '#74b058'], FOREST = ['#4f8a3c', '#488236'], WATER = ['#3f7fb5', '#4a8ac0'];
const COLORS = { [B.LUMBER]: ['#7a5a35', '#2f6b2c'], [B.DEPOT]: ['#8a8a8a', '#4a4a4a'], [B.LOAD]: ['#d8d0b8', '#3b6fb5'], [B.UNLOAD]: ['#d8d0b8', '#d98a2b'], [B.SAWMILL]: ['#8b5a2b', '#b5412f'] };
let canvas, ctx, dpr = window.devicePixelRatio || 1;

export function initRenderer(c) { canvas = c; ctx = c.getContext('2d'); resize(); window.addEventListener('resize', resize); }
export function resize() { canvas.width = canvas.clientWidth * dpr; canvas.height = canvas.clientHeight * dpr; draw(); }

function diamond(sx, sy, col) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + TW / 2, sy + TH / 2);
  ctx.lineTo(sx, sy + TH); ctx.lineTo(sx - TW / 2, sy + TH / 2); ctx.closePath(); ctx.fill();
}
function tree(cx, by) {
  ctx.fillStyle = '#5a3b22'; ctx.fillRect(cx - 1, by - 4, 2, 5);
  ctx.fillStyle = '#2f6b2c'; ctx.fillRect(cx - 5, by - 9, 10, 6); ctx.fillRect(cx - 3, by - 13, 6, 5); ctx.fillRect(cx - 1, by - 16, 2, 3);
  ctx.fillStyle = '#3d8a38'; ctx.fillRect(cx - 5, by - 9, 3, 3); ctx.fillRect(cx - 3, by - 13, 2, 2);
}
function building(cx, cy, wall, roof) {
  ctx.fillStyle = wall; ctx.fillRect(cx - 14, cy - 6, 28, 14);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(cx - 14, cy + 3, 28, 5);
  ctx.fillStyle = roof; ctx.fillRect(cx - 18, cy - 12, 36, 7); ctx.fillRect(cx - 12, cy - 17, 24, 6);
  ctx.fillStyle = '#3a2a1a'; ctx.fillRect(cx - 3, cy + 1, 6, 7);
}
function truck(k) {
  const sx = (k.x - k.y) * TW / 2, sy = (k.x + k.y) * TH / 2 + TH / 2;
  ctx.fillStyle = '#c0392b'; ctx.fillRect(sx - 9, sy - 11, 13, 9);
  ctx.fillStyle = '#7a1f16'; ctx.fillRect(sx + 4, sy - 11, 5, 9);
  ctx.fillStyle = '#222'; ctx.fillRect(sx - 8, sy - 3, 4, 3); ctx.fillRect(sx + 3, sy - 3, 4, 3);
  if (k.load > 0) { ctx.fillStyle = '#8b5a2b'; ctx.fillRect(sx - 8, sy - 15, 11, 4); }
  if (state.truckSel === k) { ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1.5; ctx.strokeRect(sx - 11, sy - 17, 22, 21); }
}
function label(text, sx, sy, color) {
  ctx.strokeStyle = '#1d2b2a'; ctx.strokeText(text, sx, sy); ctx.fillStyle = color; ctx.fillText(text, sx, sy);
}

export function draw() {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#1d2b2a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const s = cam.z * dpr; ctx.setTransform(s, 0, 0, s, cam.x * dpr, cam.y * dpr); ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const { sx, sy } = tileTop(x, y), t = state.map[y][x], h = hash(x, y), b = state.bld[y][x];
    let col;
    if (state.road[y][x] || b) col = '#9b8f78';
    else if (t === T.GRASS) col = GRASS[(h * 3) | 0];
    else if (t === T.FOREST) col = FOREST[(h * 2) | 0];
    else col = WATER[(h * 2) | 0];
    diamond(sx, sy, col);
    if (t === T.FOREST) { tree(sx - 6, sy + 9); tree(sx + 5, sy + 11); if (h > 0.5) tree(sx, sy + 6); }
    const o = state.org[y][x];
    if (b && o.x + 1 === x && o.y + 1 === y) { const c = blockCenter(o.x, o.y); building(c.sx, c.sy, COLORS[b][0], COLORS[b][1]); }
  }
  // náhled stavby (zelený = lze postavit, červený = nelze)
  if (state.ghost) {
    const g = state.ghost, c = canPlace(g.mode, g.x, g.y);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const p = tileTop(g.x + i, g.y + j); diamond(p.sx, p.sy, c.ok ? 'rgba(80,230,80,.55)' : 'rgba(235,70,60,.55)'); }
    if (c.ok) { const cc = blockCenter(g.x, g.y); ctx.globalAlpha = 0.65; building(cc.sx, cc.sy, COLORS[c.code][0], COLORS[c.code][1]); ctx.globalAlpha = 1; }
  }
  state.trucks.forEach(truck);
  ctx.font = 'bold 9px Georgia'; ctx.textAlign = 'center'; ctx.lineWidth = 2.5;
  state.lumbers.forEach(m => { const t = tileTop(m.x, m.y); label('' + state.bw[m.y][m.x], t.sx, t.sy - 6, '#ffe27a'); });
  state.sawmills.forEach(f => { const t = tileTop(f.x, f.y); label('' + f.n, t.sx, t.sy - 6, '#f4f0e0'); });
  state.stations.forEach(st => { const t = tileTop(st.x, st.y); label('Z' + st.id, t.sx, t.sy - 6, st.kind === 'load' ? '#a8d4ff' : '#ffd9a0'); });
  state.pops.forEach(p => { const t = tileTop(p.x, p.y); label(p.text, t.sx, t.sy - 8 - p.t * 0.4, p.color || '#8dff8d'); });
  if (state.sel) {
    const { sx, sy } = tileTop(state.sel.x, state.sel.y);
    ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + TW / 2, sy + TH / 2);
    ctx.lineTo(sx, sy + TH); ctx.lineTo(sx - TW / 2, sy + TH / 2); ctx.closePath(); ctx.stroke();
  }
}
