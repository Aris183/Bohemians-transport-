// Dotykové ovládání.
// - Dva prsty: vždy posun i přiblížení mapy (i když je zvolený nástroj).
// - Jeden prst bez nástroje: posun mapy. Klepnutí na pole nebo auto.
// - Jeden prst s nástrojem silnice / most / buldozer: tahem se vytyčí rovná čára (náhled), kolej umí i tah za roh, po puštění prstu se postaví celá.
// - Krajina: Srovnat = tahem obdélník; Zvednout / Snížit = klepnutí změní roh pole nejblíž prstu.
import { TW, TH, HSTEP } from './config.js';
import { state } from './state.js';
import { cam, zoomAt, screenToTile, nearestCorner } from './camera.js';
import { inMap, groundAt } from './world.js';
import { lineTiles, rectTiles, planLine, dragCorner, addTrace, CURVE_MIN } from './buildings.js';
import { planLevel } from './terraform.js';

const CURVE_PX = 50;   // za rohem musí prst ujet aspoň tolik bodů obrazovky, jinak je to jen nepřesný rovný tah
const LINE_TOOLS = { road: 1, rail: 1, bridge: 1, railBridge: 1, tunnel: 1, railTunnel: 1, railStation: 1, tower: 1, signal: 1, wire: 1, pline: 1, bulldoze: 1, plant: 1, fill: 1, level: 1 };   // level = srovnání obdélníku (Krajina)
const CORNER_TOOLS = { raise: 1, lower: 1 };   // klepnutí zvedne / sníží nejbližší roh pole

export function initControls(canvas, { onTap, onTruck, onLine, onPreview, redraw }) {
  const ptrs = {}; let moved = 0, lastD = 0, lastMid = null, drag = null;
  const rect = () => canvas.getBoundingClientRect();
  const tileAt = (cx, cy) => { const r = rect(); return screenToTile(cx - r.left, cy - r.top); };
  // Které auto je pod prstem? (hledá se v okruhu 20 pixelů na obrazovce; auta v depu se na mapě nekreslí)
  function truckAt(cx, cy) {
    const r = rect(); let best = null, bd = Math.max(22, 12 * cam.z);   // okruh roste s přiblížením
    const test = (k, x, y) => {
      const lift = groundAt(x + 0.5, y + 0.5) * HSTEP + (k.heli ? (k.z || 0) * 14 : 0);   // vozidlo na svahu, mostě nebo kopci je nakreslené výš
      const px = (x - y) * TW / 2 * cam.z + cam.x + r.left, py = ((x + y) * TH / 2 + TH / 2 - 6 - lift) * cam.z + cam.y + r.top;
      const d = Math.hypot(cx - px, cy - py);
      if (d < bd) { bd = d; best = k; }
    };
    state.trucks.forEach(k => {
      if (!k.out) return;
      test(k, k.x, k.y);
    });
    return best;
  }
  function cancelLine() { drag = null; if (state.line) { state.line = null; state.redraw = true; } }
  function updateLine() {
    drag.corner = state.mode === 'rail' ? dragCorner(drag.start, drag.end, addTrace(drag.trace, drag.end), Math.max(CURVE_MIN, Math.ceil(CURVE_PX / (Math.hypot(TW / 2, TH / 2) * cam.z)))) : null;   // tah za roh = oblouk
    state.line = drag.corner ? planLine('rail', { a: drag.start, b: drag.end, corner: drag.corner }) : state.mode === 'level' ? planLevel(drag.start, drag.end) : planLine(state.mode, state.mode === 'wire' || state.mode === 'pline' ? { a: drag.start, b: drag.end } : state.mode === 'bulldoze' || state.mode === 'plant' || state.mode === 'fill' || state.mode === 'railStation' ? rectTiles(drag.start, drag.end) : lineTiles(drag.start, drag.end, state.mode === 'rail')); state.redraw = true;
    onPreview(state.line, state.mode);
  }

  canvas.addEventListener('pointerdown', e => {
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* nevadí, prst se sleduje i bez toho */ }
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (Object.keys(ptrs).length === 1) {
      moved = 0; lastD = 0; lastMid = null; drag = null;
      const t = tileAt(e.clientX, e.clientY);
      if (LINE_TOOLS[state.mode] && inMap(t.x, t.y)) { drag = { start: t, end: t, trace: [t] }; updateLine(); }
    } else { cancelLine(); lastD = 0; lastMid = null; }   // druhý prst: čára se ruší, mapa se posouvá a přibližuje
  });
  canvas.addEventListener('pointermove', e => {
    const p = ptrs[e.pointerId]; if (!p) return;
    const ids = Object.keys(ptrs);
    if (ids.length === 1 && drag) {
      const t = tileAt(e.clientX, e.clientY);
      if (inMap(t.x, t.y) && (t.x !== drag.end.x || t.y !== drag.end.y)) { drag.end = t; updateLine(); }
      moved += Math.abs(e.clientX - p.x) + Math.abs(e.clientY - p.y);
    } else if (ids.length === 1) {
      const dx = e.clientX - p.x, dy = e.clientY - p.y; cam.x += dx; cam.y += dy; moved += Math.abs(dx) + Math.abs(dy);
    } else if (ids.length === 2) {
      const q = ptrs[ids[0] == e.pointerId ? ids[1] : ids[0]];
      const d = Math.hypot(e.clientX - q.x, e.clientY - q.y), mx = (e.clientX + q.x) / 2, my = (e.clientY + q.y) / 2;
      if (lastMid) { cam.x += mx - lastMid.x; cam.y += my - lastMid.y; }
      if (lastD) zoomAt(mx, my, cam.z * d / lastD);
      lastD = d; lastMid = { x: mx, y: my }; moved += 10;
    }
    p.x = e.clientX; p.y = e.clientY; redraw();
  });
  function up(e) {
    if (ptrs[e.pointerId] && Object.keys(ptrs).length === 1) {
      if (drag) {
        const d = drag; cancelLine();
        const k = d.start.x === d.end.x && d.start.y === d.end.y ? truckAt(e.clientX, e.clientY) : null;   // klepnutí na auto otevře jeho panel i s nástrojem
        if (k) { state.sel = null; onTruck(k); } else onLine(state.mode, d.start, d.end, d.corner);
      } else if (moved < 6) {
        const k = truckAt(e.clientX, e.clientY);
        if (k) { state.sel = null; onTruck(k); }
        else {
          const t = tileAt(e.clientX, e.clientY);
          if (inMap(t.x, t.y)) {
            if (CORNER_TOOLS[state.mode]) { const r = rect(); t.corner = nearestCorner(t, e.clientX - r.left, e.clientY - r.top); }
            state.sel = t; onTap(t);
          } else state.sel = null;
        }
      }
      redraw();
    }
    delete ptrs[e.pointerId]; lastD = 0; lastMid = null;
    if (!Object.keys(ptrs).length) cancelLine();
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', e => { delete ptrs[e.pointerId]; lastD = 0; lastMid = null; cancelLine(); redraw(); });
  // PC: posun mapy šipkami / WASD a najetím myší na okraj okna (Shift = rychleji). Na dotykovém displeji se nic nemění.
  const keys = {}, EDGE = 24, SPEED = 700;   // EDGE = šířka okraje v pixelech, SPEED = pixelů za sekundu
  let mouse = null, last = 0, running = false;
  const DIRS = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1], a: [1, 0], d: [-1, 0], w: [0, 1], s: [0, -1] };   // směr posunu mapy (opačný než směr pohledu)
  function panStep(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    let dx = 0, dy = 0;
    if (!state.paused) {
      for (const k in keys) if (keys[k] && DIRS[k]) { dx += DIRS[k][0]; dy += DIRS[k][1]; }
      if (mouse && !Object.keys(ptrs).length) {
        if (mouse.x < EDGE) dx += 1; else if (mouse.x > innerWidth - EDGE) dx -= 1;
        if (mouse.y < EDGE) dy += 1; else if (mouse.y > innerHeight - EDGE) dy -= 1;
      }
    }
    if (dx || dy) { const f = SPEED * dt * (keys.Shift ? 2.5 : 1) / Math.hypot(dx, dy); cam.x += dx * f; cam.y += dy * f; redraw(); requestAnimationFrame(panStep); }
    else running = false;
  }
  const kick = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(panStep); } };
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  addEventListener('keydown', e => { if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (DIRS[k] || k === 'Shift') { keys[k] = true; if (DIRS[k]) { e.preventDefault(); kick(); } } });
  addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse = null; });
  // nad tlačítky a panely (target není mapa) se okrajem neposouvá
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') { mouse = null; return; } mouse = e.buttons || e.target !== canvas ? null : { x: e.clientX, y: e.clientY }; const near = e.clientX < EDGE || e.clientY < EDGE || e.clientX > innerWidth - EDGE || e.clientY > innerHeight - EDGE; if (near && mouse) kick(); });
  document.documentElement.addEventListener('mouseleave', () => { mouse = null; });
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, cam.z * (e.deltaY < 0 ? 1.1 : 0.9)); redraw(); }, { passive: false });
}
