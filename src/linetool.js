// Tah nástrojem po mapě (silnice, koleje, bourání…): co z něj vznikne. Společné pro 2D mapu (controls.js) i 3D svět (lab/world3d/build.js), aby se obě stavěly stejně.
import { lineTiles, rectTiles, planLine, dragCorner, addTrace, dragPath, CURVE_MIN } from './buildings.js';
import { planLevel } from './terraform.js';

const CURVE_PX = 50;   // za rohem musí prst ujet aspoň tolik bodů obrazovky, jinak je to jen nepřesný rovný tah
const RECT = { bulldoze: 1, plant: 1, land: 1, fill: 1, dig: 1, railStation: 1 };   // táhnou se jako obdélník, ostatní jako čára
// drag = { start, end, trace } v polích (trace = kudy prst vedl), tilePx = délka strany pole na obrazovce. Do drag.corner zapíše roh tahu (oblouk kolejí), vrátí náhled.
export function dragPlan(mode, drag, tilePx) {
  const { start: a, end: b } = drag;
  drag.corner = mode === 'rail' ? dragCorner(a, b, addTrace(drag.trace, b), Math.max(CURVE_MIN, Math.ceil(CURVE_PX / tilePx))) : null;   // tah za roh = oblouk
  if (drag.corner) return planLine('rail', { a, b, corner: drag.corner });
  if (mode === 'rail') { const path = dragPath(a, b, drag.trace); if (path) { drag.corner = { path }; return planLine('rail', path); } }   // rovně a šikmo přesně pod prst
  if (mode === 'level') return planLevel(a, b);
  return planLine(mode, mode === 'wire' || mode === 'pline' ? { a, b } : RECT[mode] ? rectTiles(a, b) : lineTiles(a, b, mode === 'rail'));
}
