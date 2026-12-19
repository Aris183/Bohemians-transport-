// Kamera: posun a přiblížení.
import { N, TW, TH } from './config.js';

export const cam = { x: 0, y: 0, z: 1.5 };

export function zoomAt(px, py, nz) {
  nz = Math.max(0.6, Math.min(5, nz));
  cam.x = px - (px - cam.x) * nz / cam.z;
  cam.y = py - (py - cam.y) * nz / cam.z;
  cam.z = nz;
}

// Z bodu na obrazovce zjistí, na které pole mapy se kliklo.
export function screenToTile(px, py) {
  const wx = (px - cam.x) / cam.z, wy = (py - cam.y) / cam.z;
  return { x: Math.floor((wy / (TH / 2) + wx / (TW / 2)) / 2), y: Math.floor((wy / (TH / 2) - wx / (TW / 2)) / 2) };
}

export function centerCamera(w, h) { cam.x = w / 2; cam.y = h / 2 - N * (TH / 2) * cam.z; }
