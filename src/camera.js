// Kamera: posun a přiblížení.
import { N, NY, TW, TH, HSTEP } from './config.js';
import { state } from './state.js';
import { tileCorners, maxHeight } from './world.js';

export const cam = { x: 0, y: 0, z: 1.5, max: 5 };   // max = největší přiblížení

export function zoomAt(px, py, nz) {
  nz = Math.max(0.6, Math.min(cam.max, nz));
  cam.x = px - (px - cam.x) * nz / cam.z;
  cam.y = py - (py - cam.y) * nz / cam.z;
  cam.z = nz;
}

// Pole na rovině (hladina 0) pod bodem wx, wy (v pixelech mapy).
const flatTile = (wx, wy) => ({ x: Math.floor((wy / (TH / 2) + wx / (TW / 2)) / 2), y: Math.floor((wy / (TH / 2) - wx / (TW / 2)) / 2) });
// Leží bod uvnitř pole (x, y) zvednutého na výšky jeho rohů?
function insideTile(x, y, wx, wy) {
  const c = tileCorners(x, y), sx = (x - y) * TW / 2, sy = (x + y) * TH / 2, hw = TW / 2, hh = TH / 2;
  const q = [[sx, sy - c[0] * HSTEP], [sx + hw, sy + hh - c[1] * HSTEP], [sx, sy + TH - c[2] * HSTEP], [sx - hw, sy + hh - c[3] * HSTEP]];
  let inside = false;
  for (let i = 0, j = 3; i < 4; j = i++) {
    const [xi, yi] = q[i], [xj, yj] = q[j];
    if ((yi > wy) !== (yj > wy) && wx < (xj - xi) * (wy - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
// Z bodu na obrazovce zjistí, na které pole mapy se kliklo. Na kopcích vybere nejpřednější pole, které bod opravdu zakrývá.
export function screenToTile(px, py) {
  const wx = (px - cam.x) / cam.z, wy = (py - cam.y) / cam.z;
  const mh = maxHeight();
  if (!mh) return flatTile(wx, wy);
  let best = null;
  for (let h = 0; h <= mh; h++) {   // kandidáti: pole, které by bod zakrývalo na hladině h, a jeho sousedé
    const f = flatTile(wx, wy + h * HSTEP);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = f.x + dx, y = f.y + dy;
      if (x < 0 || y < 0 || x >= N || y >= NY || (best && x + y <= best.x + best.y)) continue;
      if (insideTile(x, y, wx, wy)) best = { x, y };
    }
  }
  return best || flatTile(wx, wy);
}

// Ke kterému rohu pole t je bod na obrazovce nejblíž? Vrací číslo rohu 0–3 (0 horní, 1 pravý, 2 dolní, 3 levý).
export function nearestCorner(t, px, py) {
  const wx = (px - cam.x) / cam.z, wy = (py - cam.y) / cam.z, c = tileCorners(t.x, t.y);
  const sx = (t.x - t.y) * TW / 2, sy = (t.x + t.y) * TH / 2;
  const pts = [[sx, sy], [sx + TW / 2, sy + TH / 2], [sx, sy + TH], [sx - TW / 2, sy + TH / 2]];
  let best = 0, bd = Infinity;
  pts.forEach(([x, y], i) => { const d = Math.hypot(wx - x, wy - (y - c[i] * HSTEP)); if (d < bd) { bd = d; best = i; } });
  return best;
}

export function lookAt(x, y) { cam.z = Math.max(cam.z, 1.2); cam.x = innerWidth / 2 - (x - y) * TW / 2 * cam.z; cam.y = innerHeight / 2 - ((x + y) * TH / 2 + TH / 2) * cam.z; }   // pole doprostřed obrazovky
export function centerCamera(w, h) { cam.x = w / 2; cam.x -= (N - NY) / 2 * (TW / 2) * cam.z; cam.y = h / 2 - (N + NY) / 2 * (TH / 2) * cam.z; }
