// Dotykové ovládání: posun jedním prstem, zoom dvěma, klepnutí na pole nebo auto, tažení silnice.
import { TW, TH } from './config.js';
import { state } from './state.js';
import { cam, zoomAt, screenToTile } from './camera.js';
import { inMap } from './world.js';
import { placeRoad } from './buildings.js';

export function initControls(canvas, { onTap, onTruck, redraw }) {
  const ptrs = {}; let moved = 0, lastD = 0;
  const rect = () => canvas.getBoundingClientRect();
  const tileAt = (cx, cy) => { const r = rect(); return screenToTile(cx - r.left, cy - r.top); };
  // Které auto je pod prstem? (hledá se v okruhu 20 pixelů na obrazovce)
  function truckAt(cx, cy) {
    const r = rect(); let best = null, bd = 20;
    state.trucks.forEach(k => {
      const px = (k.x - k.y) * TW / 2 * cam.z + cam.x + r.left, py = ((k.x + k.y) * TH / 2 + TH / 2 - 6) * cam.z + cam.y + r.top;
      const d = Math.hypot(cx - px, cy - py);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }

  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId); ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; moved = 0; lastD = 0;
  });
  canvas.addEventListener('pointermove', e => {
    const p = ptrs[e.pointerId]; if (!p) return;
    const ids = Object.keys(ptrs);
    if (ids.length === 1 && state.mode === 'road') {
      const t = tileAt(e.clientX, e.clientY);
      if (inMap(t.x, t.y) && placeRoad(t.x, t.y)) moved = 99;
    } else if (ids.length === 1) {
      const dx = e.clientX - p.x, dy = e.clientY - p.y; cam.x += dx; cam.y += dy; moved += Math.abs(dx) + Math.abs(dy);
    } else if (ids.length === 2) {
      const q = ptrs[ids[0] == e.pointerId ? ids[1] : ids[0]];
      const d = Math.hypot(e.clientX - q.x, e.clientY - q.y);
      if (lastD) zoomAt((e.clientX + q.x) / 2, (e.clientY + q.y) / 2, cam.z * d / lastD);
      lastD = d; moved += 10;
    }
    p.x = e.clientX; p.y = e.clientY; redraw();
  });
  function up(e) {
    if (ptrs[e.pointerId] && Object.keys(ptrs).length === 1 && moved < 6) {
      const k = truckAt(e.clientX, e.clientY);
      if (k) { state.sel = null; onTruck(k); }
      else {
        const t = tileAt(e.clientX, e.clientY);
        if (inMap(t.x, t.y)) { state.sel = t; onTap(t); } else state.sel = null;
      }
      redraw();
    }
    delete ptrs[e.pointerId]; lastD = 0;
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, cam.z * (e.deltaY < 0 ? 1.1 : 0.9)); redraw(); }, { passive: false });
}
