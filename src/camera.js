// Kamera: posun a přiblížení.
import { N, TW, TH, HSTEP } from './config.js';
import { state } from './state.js';
import { tileCorners } from './world.js';

export const cam = { x: 0, y: 0, z: 1.5 };

export function zoomAt(px, py, nz) {
  nz = Math.max(0.6, Math.min(5, nz));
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
  let mh = 0; for (const r of state.hgt) for (const v of r) if (v > mh) mh = v;
  if (!mh) return flatTile(wx, wy);
  let best = null;
  for (let h = 0; h <= mh; h++) {   // kandidáti: pole, které by bod zakrývalo na hladině h, a jeho sousedé
    const f = flatTile(wx, wy + h * HSTEP);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = f.x + dx, y = f.y + dy;
      if (x < 0 || y < 0 || x >= N || y >= N || (best && x + y <= best.x + best.y)) continue;
      if (insideTile(x, y, wx, wy)) best = { x, y };
    }
  }
  return best || flatTile(wx, wy);
}

export function centerCamera(w, h) { cam.x = w / 2; cam.y = h / 2 - N * (TH / 2) * cam.z; }
