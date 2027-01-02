// Minimapa: celá mapa jako kosočtverec (stejné natočení jako hra), barevně podle terénu, cest, měst, podniků a zastávek.
// Klepnutí nebo tažení po minimapě přesune pohled. Legenda pod mapkou říká, co která barva znamená. Zapíná se tlačítkem 🗺 nahoře.
import { state } from './state.js';
import { cam } from './camera.js';
import { B, SIZE, renewOf, isAirport, T, TW, TH } from './config.js';

export const COL = { grass: '#5f9a4a', forest: '#2f6a35', water: '#2e78b8', road: '#e6dfae', rail: '#222428', bridge: '#9ad0f0', house: '#f4e6cf', lumber: '#ffd24a', sawmill: '#ff8c3a', coal: '#9a9aa6', quarry: '#c8c2b4', brick: '#c0592f', farm: '#d6c24a', mill: '#e8dcc0', well: '#3fa0e8', tower: '#8fd0ff', iron: '#a8603f', smelter: '#ff7a2a', factory: '#b8c4d0', hopyard: '#a8d84a', brewery: '#e09a30', vineyard: '#b05a90', sandpit: '#ffe39a', power: '#e04545', border: '#c9d2f0', nuclear: '#f2ee5a', station: '#33d6ff', depot: '#c77dff', truck: '#ffffff' };
const LEGEND = [['house', 'Město'], ['lumber', 'Lesní těžba'], ['sawmill', 'Pila'], ['coal', 'Uhelný důl'], ['quarry', 'Lom'], ['brick', 'Cihelna'], ['farm', 'Farma'], ['mill', 'Mlýn'], ['well', 'Studna'], ['tower', 'Vodojem'], ['iron', 'Železný důl'], ['smelter', 'Huť'], ['factory', 'Továrna'], ['hopyard', 'Chmelnice'], ['brewery', 'Pivovar'], ['vineyard', 'Vinohrad'], ['sandpit', 'Pískovna'], ['power', 'Elektrárna'], ['station', 'Zastávka'], ['depot', 'Depo'], ['road', 'Silnice'], ['rail', 'Koleje'], ['forest', 'Les'], ['water', 'Voda']];
// Barva jednoho pole podle terénu, cest a staveb (podniky se kreslí zvlášť). Používá ji i přehledová mapa 3D světa (lab/world3d/mapa.js).
export function tileColor(x, y) {
  const t = state.map[y][x];
  let col = t === T.WATER ? COL.water : t === T.FOREST ? COL.forest : COL.grass;
  if (state.road[y][x]) col = COL.road; if (state.rail[y][x]) col = COL.rail;
  if (state.bridge[y][x] || (state.tunnel[y][x] && (state.road[y][x] || state.rail[y][x]))) col = state.bridge[y][x] ? COL.bridge : col;
  const b = state.bld[y][x];
  if (b === B.HOUSE || b === B.SIGHT) col = COL.house; else if (b === B.PLAZA) col = COL.road; else if (b === B.STOP || b === B.RSTOP || b === B.LOAD || b === B.UNLOAD || b === B.PAX || b === B.PORT) col = COL.station; else if (b === B.DEPOT || b === B.RDEPOT || b === B.SHED || isAirport(b) || b === B.HELIPORT || b === B.YARD || b === B.HQ) col = COL.depot; else if (renewOf(b)) col = COL.power;
  return col;
}
let panel, cv, g, base, bg, visible = false, dragging = false;

function build() {
  const N = state.map[0].length, NY = state.map.length;
  if (!base || base.width !== N + NY) { base = document.createElement('canvas'); base.width = N + NY; base.height = (N + NY) / 2; bg = base.getContext('2d'); }
  const px = (x, y, col) => { bg.fillStyle = col; bg.fillRect(x - y + NY - 1, Math.floor((x + y) / 2), 2, 1); };   // jedno pole = vodorovná dvojice pixelů (kosočtverec 2 : 1)
  bg.clearRect(0, 0, base.width, base.height);
  for (let y = 0; y < NY; y++) for (let x = 0; x < N; x++) px(x, y, tileColor(x, y));
  [['lumber', B.LUMBER], ['sawmill', B.SAWMILL], ['coal', B.COAL], ['power', B.POWER], ['quarry', B.QUARRY], ['brick', B.BRICK], ['farm', B.FARM], ['mill', B.MILL], ['well', B.WELL], ['tower', B.TOWER], ['iron', B.IRON], ['smelter', B.SMELTER], ['factory', B.FACTORY], ['hopyard', B.HOPYARD], ['brewery', B.BREWERY], ['vineyard', B.VINEYARD], ['sandpit', B.SANDPIT], ['border', B.BORDER], ['nuclear', B.NUCLEAR]].forEach(([k, code]) => (state.inds[k] || []).forEach(m => { for (let j = 0; j < SIZE[code]; j++) for (let i = 0; i < SIZE[code]; i++) px(m.x + i, m.y + j, COL[k]); }));
}
// Přepočet obrazovky na souřadnice pole (desetinné) a pole na bod minimapy.
const toTile = (sx, sy) => { const wx = (sx - cam.x) / cam.z, wy = (sy - cam.y) / cam.z; return [(wy / (TH / 2) + wx / (TW / 2)) / 2, (wy / (TH / 2) - wx / (TW / 2)) / 2]; };
function frame() {
  if (!visible) return;
  const NY = state.map.length, sc = cv.width / (state.map[0].length + NY);
  if (performance.now() - (frame.t || 0) > 1000) { build(); frame.t = performance.now(); }   // podklad se přestaví jednou za vteřinu
  g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = '#0d1514'; g.fillRect(0, 0, cv.width, cv.height);
  g.imageSmoothingEnabled = false; g.drawImage(base, 0, 0, base.width * sc, base.height * sc);
  g.fillStyle = COL.truck; state.trucks.forEach(k => { if (k.out) g.fillRect((k.x - k.y + NY) * sc - 1, (k.x + k.y) / 2 * sc - 1, k.ship ? 3 : 2, k.ship ? 3 : 2); });
  const w = innerWidth, h = innerHeight, pts = [[0, 0], [w, 0], [w, h], [0, h]].map(([sx, sy]) => { const [x, y] = toTile(sx, sy); return [(x - y + NY) * sc, (x + y) / 2 * sc]; });   // okno hry
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke();
  requestAnimationFrame(frame);
}
// Přesune pohled tak, aby bod minimapy byl uprostřed obrazovky.
function jump(e) {
  const r = cv.getBoundingClientRect(), NY = state.map.length, P = state.map[0].length + NY, mx = (e.clientX - r.left) / r.width * P, my = (e.clientY - r.top) / r.height * P / 2;   // v pixelech kosočtverce (P × P/2)
  const x = (mx - NY + 2 * my) / 2, y = (2 * my - (mx - NY)) / 2;   // zpět na pole
  const wx = (x - y) * TW / 2, wy = (x + y) * TH / 2;
  cam.x = innerWidth / 2 - wx * cam.z; cam.y = innerHeight / 2 - wy * cam.z; state.redraw = true;
}
export function toggleMinimap() { visible = !visible; panel.style.display = visible ? 'block' : 'none'; document.getElementById('mmb').classList.toggle('on', visible); if (visible) { frame.t = 0; requestAnimationFrame(frame); } }
export function initMinimap() {
  panel = document.getElementById('mm'); cv = document.createElement('canvas'); cv.width = 220; cv.height = 110; cv.id = 'mmc'; g = cv.getContext('2d');
  panel.appendChild(cv);
  const lg = document.createElement('div'); lg.className = 'mmlg'; lg.innerHTML = LEGEND.map(([k, n]) => '<span><i style="background:' + COL[k] + '"></i>' + n + '</span>').join('');
  panel.appendChild(lg);
  cv.addEventListener('pointerdown', e => { dragging = true; cv.setPointerCapture(e.pointerId); jump(e); e.stopPropagation(); });
  cv.addEventListener('pointermove', e => { if (dragging) jump(e); });
  cv.addEventListener('pointerup', () => { dragging = false; });
  document.getElementById('mmb').addEventListener('click', toggleMinimap);
}
