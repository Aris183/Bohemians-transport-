// Malé obrázky variant zastávek pro výběrový panel (kreslí se do canvasu, bez obrázkových souborů).
// kind: 'through' = průjezdná na silnici, 'bay' = u cesty (zálivka vedle silnice); pax = osobní (zelená střecha), jinak nákladní (modrá).
const HW = 26, HH = 13;
export function stationIcon(kind, pax) {
  const cv = document.createElement('canvas'); cv.width = 104; cv.height = 76; cv.style.width = '104px'; cv.style.height = '76px';
  const g = cv.getContext('2d'), ox = 52, oy = 44;
  const P = (x, y, z = 0) => [ox + (x - y) * HW, oy + (x + y - 1) * HH - z];
  const poly = (pts, col) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = col; g.fill(); };
  const box = (x, y, w, d, z, h, col, top) => {
    poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], col);
    poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], col + 'cc');
    poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], top || col);
  };
  poly([P(0, 0), P(1, 0), P(1, 1), P(0, 1)], '#6aa650');                       // tráva
  const roof = pax ? '#3f9a52' : '#3b6fb5', roofTop = pax ? '#6fcf84' : '#6a9be0';
  if (kind === 'through') {
    poly([P(0, 0.3), P(1, 0.3), P(1, 0.7), P(0, 0.7)], '#8d897a');                // silnice přes pole
    g.setLineDash([4, 4]); g.strokeStyle = '#e6dfae'; g.beginPath(); g.moveTo(...P(0, 0.5)); g.lineTo(...P(1, 0.5)); g.stroke(); g.setLineDash([]);
    box(0.05, 0.05, 0.9, 0.2, 0, 3, '#cfc8b0');                                    // nástupiště
    [0.1, 0.8].forEach(x => box(x, 0.08, 0.06, 0.06, 3, 11, '#6b6b6b'));
    box(0.04, 0.02, 0.92, 0.26, 14, 2, roof, roofTop);                              // střecha
  } else {
    poly([P(0, 0.78), P(1, 0.78), P(1, 1), P(0, 1)], '#8d897a');                   // silnice po okraji
    g.setLineDash([4, 4]); g.strokeStyle = '#e6dfae'; g.beginPath(); g.moveTo(...P(0, 0.89)); g.lineTo(...P(1, 0.89)); g.stroke(); g.setLineDash([]);
    poly([P(0.15, 0.25), P(0.85, 0.25), P(0.85, 0.78), P(0.15, 0.78)], '#9b9686'); // zálivka
    box(0.12, 0.05, 0.76, 0.2, 0, 3, '#cfc8b0');
    [0.15, 0.78].forEach(x => box(x, 0.08, 0.06, 0.06, 3, 11, '#6b6b6b'));
    box(0.1, 0.02, 0.8, 0.26, 14, 2, roof, roofTop);
  }
  g.font = '15px sans-serif'; g.fillText(pax ? '🚌' : '🚚', 4, 18);
  return cv;
}
