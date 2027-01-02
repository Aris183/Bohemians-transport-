// Malé obrázky variant zastávek pro výběrový panel (kreslí se do canvasu, bez obrázkových souborů).
// kind: 'through' = průjezdná na silnici, 'bay' = u cesty (zálivka vedle silnice); pax = osobní (zelená střecha), jinak nákladní (modrá).
import { shipIcon } from './shipart.js';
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

// ---- Semafory ----
// Sloupek s návěstí (bod 0,0 = pata, y nahoru záporné, celkem asi 27 px): stejně na mapě i ve výběru typu.
// blokový = hranatá hlava se dvěma světly; vjezdový má navíc žlutý trojúhelník dolů, výjezdový bílý nahoru, kombinovaný oba; cestové = kulatá modrá hlava s jedním světlem.
export function signalPost(g, type, green) {
  const round = type === 'path' || type === 'path1';
  Rc(g, -0.8, -13, 1.6, 13, '#6a7079');
  const lens = (y, r, on, col, dim) => {
    if (on) Ci(g, 0, y, r * 2, col + '55');
    Ci(g, 0, y, r, on ? col : dim);
    if (on) Ci(g, -r * 0.3, y - r * 0.35, r * 0.3, '#ffffffcc');
  };
  if (round) {
    Ci(g, 0, -16.5, 5.2, '#e8eef6'); Ci(g, 0, -16.5, 4.6, '#1f4f9c'); Ci(g, 0, -16.5, 3.3, '#0f1420');
    lens(-16.5, 2.4, true, green ? '#3ddc57' : '#ff3b30');
    return;
  }
  Rc(g, -3, -22.5, 6, 10.5, '#d8d8d2'); Rc(g, -2.5, -22, 5, 9.5, '#1c1f24');
  lens(-19.6, 1.7, !green, '#ff3b30', '#4a1512'); lens(-14.9, 1.7, green, '#3ddc57', '#143d1b');
  if (type === 'exit' || type === 'combo') tri(g, -23.2, -28, '#ffffff');
  if (type === 'entry') tri(g, -28, -23.2, '#ffd21f');
  if (type === 'combo') tri(g, -33.3, -28.5, '#ffd21f');
}
// Trojúhelník vrcholové značky: základna ve výšce yb, hrot ve výšce yt.
const tri = (g, yb, yt, col) => { Pl(g, [[-4.3, yb], [4.3, yb], [0, yt]], '#15181c'); const m = (yt - yb) * 0.14; Pl(g, [[-3.2, yb + m], [3.2, yb + m], [0, yt - m * 1.3]], col); };
// Obrázek typu do výběrového panelu: sloupek u koleje, cestové se šipkou (path: malá šedá, path1: modrá cedule).
export function signalIcon(type) {
  const cv = document.createElement('canvas'); cv.width = 96; cv.height = 96; cv.className = 'sgic';
  const g = cv.getContext('2d'); Rc(g, 0, 0, 96, 96, '#5f9a48'); g.save(); g.scale(1.5, 1.5); railsAt(g, 44); g.restore();
  g.save(); g.translate(48, 78); g.scale(2.15, 2.15); signalPost(g, type, type !== 'path' && type !== 'path1');
  if (type === 'path') { Rc(g, -4.2, -9.4, 8.4, 5, '#4a5058'); Pl(g, [[-3, -7.4], [0.6, -7.4], [0.6, -8.6], [3.4, -6.9], [0.6, -5.2], [0.6, -6.4], [-3, -6.4]], '#fff'); }
  if (type === 'path1') { Rc(g, -7, -10, 14, 6.6, '#fff'); Rc(g, -6.4, -9.4, 12.8, 5.4, '#2f6fd0'); Pl(g, [[-5, -7.4], [1, -7.4], [1, -8.8], [5.2, -6.7], [1, -4.6], [1, -6], [-5, -6]], '#fff'); }
  g.restore(); return cv;
}

// ---- Ikony nástrojů stavební lišty (styl A1: plochý bokorys / půdorys, bez textu) ----
// Každá ikona je canvas 64×64 (zobrazuje se menší); toolIcon(klíč nástroje) vrací canvas, nebo null, když ikona chybí.
const dashed = (g, a, b, c, d, col) => { g.setLineDash([4, 3]); g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.setLineDash([]); };
const wave = (g, x, y, w, col) => { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= w; i += 6) g.lineTo(x + i, y + (i / 6 % 2 ? 2 : -2)); g.stroke(); };
const Rc = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
const Pl = (g, pts, col) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = col; g.fill(); };
const Ci = (g, x, y, r, col, a0 = 0, a1 = 6.2832) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.fillStyle = col; g.fill(); };
const railsAt = (g, y) => { for (let i = 0; i < 6; i++) Rc(g, 6 + i * 9, y + 4, 5, 12, '#6b4a2b'); Rc(g, 2, y + 7, 60, 2.5, '#ccd'); Rc(g, 2, y + 12, 60, 2.5, '#ccd'); };
function bridgeArches(g, rail) {   // kamenný obloukový most: vodní hladina, klenuté oblouky na pilířích, mostovka (u železnice s kolejemi)
  Rc(g, 0, 46, 64, 18, '#2e78b8'); wave(g, 0, 50, 64, '#8fd0ff');
  Rc(g, 2, 24, 60, 24, '#b8ad95');                                    // tělo mostu
  [14, 32, 50].forEach(cx => { g.beginPath(); g.arc(cx, 48, 9, Math.PI, 0); g.lineTo(cx + 9, 48); g.lineTo(cx - 9, 48); g.closePath(); g.fillStyle = '#2e78b8'; g.fill(); g.strokeStyle = '#8a7f68'; g.lineWidth = 2; g.beginPath(); g.arc(cx, 48, 9, Math.PI, 0); g.stroke(); });
  Rc(g, 0, 20, 64, 6, '#8a7f68');                                     // římsa a zábradlí
  if (rail) { Rc(g, 2, 14, 60, 2.5, '#ccd'); Rc(g, 2, 18, 60, 2.5, '#ccd'); for (let i = 0; i < 7; i++) Rc(g, 4 + i * 9, 15, 4, 5, '#6b4a2b'); }
  else dashed(g, 4, 17, 60, 17, '#eee');
}
function tunnelHill(g, rail) {   // plná hora s tmavým portálem a silnicí / kolejí
  Pl(g, [[0, 64], [10, 34], [24, 16], [40, 16], [54, 34], [64, 64]], '#8a6a44'); Pl(g, [[24, 16], [40, 16], [54, 34], [10, 34]], '#9a7a54');
  g.beginPath(); g.arc(32, 60, 15, Math.PI, 0); g.fillStyle = '#111'; g.fill();
  Rc(g, 0, 60, 64, 4, rail ? '#6b6558' : '#7d7a6d'); if (rail) { Rc(g, 0, 61, 64, 1.6, '#ccd'); }
  g.strokeStyle = '#cfc8b0'; g.lineWidth = 3; g.beginPath(); g.moveTo(17, 60); g.lineTo(17, 46); g.moveTo(47, 60); g.lineTo(47, 46); g.stroke();
}
function depotIcon(g, rail) {   // hala se sedlovou střechou, velká vrata a v nich vozidlo (kamion / lokomotiva), žlutý pruh
  Rc(g, 0, 56, 64, 8, rail ? '#6b6558' : '#7d7a6d');
  Rc(g, 8, 24, 48, 32, rail ? '#9a4b36' : '#8f949b');
  Pl(g, [[3, 26], [32, 6], [61, 26]], rail ? '#4a3b36' : '#4a4f58'); Rc(g, 3, 25, 58, 3, '#e0b030');
  Rc(g, 16, 32, 32, 24, '#1c1c1f');
  if (rail) { Rc(g, 20, 42, 20, 10, '#2b2b30'); Rc(g, 24, 36, 5, 7, '#2b2b30'); Rc(g, 31, 38, 8, 5, '#3a3a40'); Ci(g, 25, 53, 3, '#999'); Ci(g, 35, 53, 3, '#999'); Rc(g, 16, 56, 32, 2, '#ccd'); }
  else { Rc(g, 20, 41, 16, 11, '#c0392b'); Rc(g, 36, 44, 8, 8, '#d9534f'); Rc(g, 38, 45, 4, 3, '#9cc4de'); Ci(g, 25, 53, 3.4, '#222'); Ci(g, 40, 53, 3.4, '#222'); }
}
function arrowUp(g, x, y, up) { g.fillStyle = up ? '#8be08b' : '#ff9a8b'; Pl(g, up ? [[x, y - 11], [x + 11, y + 5], [x - 11, y + 5]] : [[x, y + 11], [x + 11, y - 5], [x - 11, y - 5]], g.fillStyle); }
const TOOL_ART = {
  road: g => { Rc(g, 4, 26, 56, 12, '#7d7a6d'); dashed(g, 6, 32, 58, 32, '#eee'); },
  bridge: g => bridgeArches(g, false), railBridge: g => bridgeArches(g, true),
  tunnel: g => tunnelHill(g, false), railTunnel: g => tunnelHill(g, true),
  stGoods: g => { Rc(g, 4, 42, 56, 14, '#7d7a6d'); dashed(g, 6, 49, 58, 49, '#eee'); Rc(g, 8, 10, 48, 8, '#3b6fb5'); Rc(g, 11, 18, 4, 24, '#666'); Rc(g, 49, 18, 4, 24, '#666'); Rc(g, 23, 26, 18, 16, '#b9894d'); },
  stPax: g => { Rc(g, 4, 42, 56, 14, '#7d7a6d'); dashed(g, 6, 49, 58, 49, '#eee'); Rc(g, 8, 10, 48, 8, '#3f9a52'); Rc(g, 11, 18, 4, 24, '#666'); Rc(g, 49, 18, 4, 24, '#666'); Ci(g, 32, 26, 5, '#eee'); Rc(g, 28, 31, 8, 11, '#eee'); },
  railStation: g => { Rc(g, 0, 50, 64, 14, '#6b6558'); Rc(g, 0, 52, 64, 2.5, '#ccd'); Rc(g, 0, 58, 64, 2.5, '#ccd'); Rc(g, 4, 40, 56, 8, '#cfc8b0'); Rc(g, 8, 10, 48, 8, '#7a5a9a'); Rc(g, 11, 18, 4, 22, '#666'); Rc(g, 49, 18, 4, 22, '#666'); Ci(g, 32, 26, 5, '#eee'); Rc(g, 28, 31, 8, 9, '#eee'); },
  depot: g => depotIcon(g, false), railDepot: g => depotIcon(g, true),
  airport: g => { Rc(g, 0, 46, 64, 12, '#8aa65c'); [2, 18, 34, 50].forEach(x => { Rc(g, x, 46, 8, 2, '#f4f4ec'); Rc(g, x, 56, 8, 2, '#f4f4ec'); }); Rc(g, 4, 30, 20, 12, '#d9c9a3'); Pl(g, [[2, 30], [14, 20], [26, 30]], '#a3543c'); Rc(g, 11, 34, 6, 8, '#6a4a30');
    Rc(g, 26, 34, 34, 5, '#c9ced4'); Pl(g, [[26, 34], [26, 26], [32, 34]], '#c23a2e'); Rc(g, 40, 29, 14, 3, '#a8794a'); Rc(g, 40, 41, 14, 2, '#6d7278'); Rc(g, 59, 28, 2.5, 17, '#3a3c40'); Ci(g, 48, 44, 2.5, '#24272b'); },
  airportBig: g => { Rc(g, 0, 46, 64, 14, '#565b62'); dashed(g, 3, 53, 62, 53, '#f2f2ea'); Rc(g, 2, 26, 26, 16, '#dcd8cc'); Rc(g, 2, 29, 26, 3, '#5b8aa6'); Rc(g, 2, 35, 26, 3, '#5b8aa6'); Rc(g, 30, 14, 7, 28, '#e4e0d4'); Rc(g, 27, 8, 13, 7, '#4f86a6'); Rc(g, 26, 5, 15, 3, '#c23a2e');
    Pl(g, [[22, 46], [56, 36], [62, 38], [60, 41], [28, 51]], '#f4f6f8'); Pl(g, [[22, 46], [18, 35], [24, 36], [31, 44]], '#2a62a8'); Pl(g, [[40, 44], [30, 58], [36, 58], [50, 42]], '#c6ccd3'); Pl(g, [[46, 40], [38, 32], [42, 32], [54, 38]], '#aeb5bd'); },
  heliport: g => { Pl(g, [[2, 50], [32, 40], [62, 50], [32, 62]], '#7f858a'); g.strokeStyle = '#f4f4ec'; g.lineWidth = 2; g.beginPath(); g.ellipse(32, 51, 17, 7, 0, 0, 6.29); g.stroke(); Rc(g, 3, 13, 56, 2.5, '#d5dade'); Rc(g, 29, 14, 4, 8, '#5b6168'); g.fillStyle = '#c23a2e'; g.beginPath(); g.ellipse(27, 28, 15, 9, 0, 0, 6.29); g.fill(); Pl(g, [[36, 23], [60, 21], [60, 25], [38, 32]], '#c23a2e'); Pl(g, [[56, 22], [62, 11], [63, 24]], '#f4f4ec');
    g.fillStyle = '#a9cbdc'; g.beginPath(); g.ellipse(20, 26, 8, 6, 0, 0, 6.29); g.fill(); Rc(g, 14, 40, 28, 2, '#2b2f35'); Rc(g, 20, 35, 2, 6, '#2b2f35'); Rc(g, 34, 35, 2, 6, '#2b2f35'); },
  port: g => { Rc(g, 0, 46, 64, 18, '#2e78b8'); wave(g, 0, 56, 64, '#8fd0ff'); g.save(); g.translate(-3, 2); shipIcon(g, false); g.restore(); Rc(g, 48, 30, 16, 26, '#b7b0a0'); Rc(g, 48, 30, 16, 3, '#ddd8cb'); Rc(g, 55, 8, 3, 22, '#d8a42a'); Pl(g, [[56, 6], [34, 10], [34, 12], [58, 12]], '#d8a42a'); Rc(g, 35, 12, 1.5, 10, '#ddd'); },
  yard: g => { Rc(g, 0, 48, 64, 16, '#2e78b8'); wave(g, 0, 56, 64, '#8fd0ff'); Rc(g, 2, 24, 30, 24, '#8f9dab'); Pl(g, [[0, 25], [17, 12], [34, 25]], '#4a525c'); Rc(g, 8, 32, 18, 16, '#22272c'); Rc(g, 34, 44, 30, 5, '#b7b0a0'); Rc(g, 37, 14, 3, 32, '#d8a42a'); Rc(g, 58, 14, 3, 40, '#d8a42a'); Rc(g, 34, 11, 30, 4, '#d8a42a'); Rc(g, 48, 15, 1.5, 12, '#444'); Pl(g, [[41, 30], [57, 30], [54, 40], [43, 40]], '#c23a2e'); },
  buoy: g => { Rc(g, 0, 44, 64, 20, '#2e78b8'); Pl(g, [[32, 4], [40, 18], [24, 18]], '#c8321f'); Rc(g, 27, 18, 2.5, 18, '#8f2113'); Rc(g, 34.5, 18, 2.5, 18, '#8f2113'); Rc(g, 25, 24, 14, 5, '#f4f1e6'); Pl(g, [[16, 36], [48, 36], [44, 52], [20, 52]], '#c8321f'); wave(g, 0, 51, 64, '#8fd0ff'); wave(g, 0, 58, 64, '#8fd0ff'); },
  rail: g => railsAt(g, 22),
  signal: g => { railsAt(g, 44); [['block', 16, true], ['path', 34, false], ['combo', 51, false]].forEach(([t, x, on]) => { g.save(); g.translate(x, 52); g.scale(1.45, 1.45); signalPost(g, t, on); g.restore(); }); },
  mag: g => { Rc(g, 0, 40, 64, 10, '#b0b2b4'); Rc(g, 0, 34, 64, 6, '#cdcfd1'); Rc(g, 0, 50, 64, 5, '#cdcfd1'); Pl(g, [[8, 38], [12, 20], [24, 14], [56, 14], [58, 38]], '#e9eef2'); Rc(g, 9, 30, 49, 5, '#1c4e9c'); [22, 32, 42].forEach(x => Rc(g, x, 19, 7, 7, '#6f93a6')); },
  wire: g => { railsAt(g, 42); Rc(g, 10, 8, 4, 40, '#9aa0a8'); Rc(g, 10, 12, 26, 3, '#9aa0a8'); Rc(g, 0, 24, 64, 2, '#e8e8e8'); Rc(g, 32, 14, 2, 10, '#c8862a'); Pl(g, [[48, 4], [38, 20], [46, 20], [42, 34], [56, 16], [48, 16]], '#ffd34d'); },
  subst: g => { railsAt(g, 46); Rc(g, 0, 8, 64, 2, '#e8e8e8'); Rc(g, 8, 24, 30, 24, '#a8553c'); Rc(g, 5, 20, 36, 5, '#c9b9a0'); Rc(g, 13, 31, 7, 9, '#f1dc9a'); Rc(g, 26, 31, 7, 17, '#4a3b30'); Rc(g, 43, 32, 16, 16, '#7f9086'); [45, 50, 55].forEach(x => Rc(g, x, 25, 2.5, 7, '#8a4a2a')); Rc(g, 22, 10, 2, 10, '#c8862a'); Pl(g, [[53, 33], [46, 42], [51, 42], [49, 48], [57, 39], [52, 39]], '#ffd34d'); },
  pline: g => { g.strokeStyle = '#c4cad2'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(20, 60); g.lineTo(30, 12); g.lineTo(34, 12); g.lineTo(44, 60); g.moveTo(22, 50); g.lineTo(39, 36); g.moveTo(42, 50); g.lineTo(25, 36); g.moveTo(26, 34); g.lineTo(36, 24); g.moveTo(38, 34); g.lineTo(28, 24); g.stroke(); Rc(g, 12, 22, 40, 3, '#c4cad2'); Rc(g, 20, 11, 24, 3, '#c4cad2'); [13, 49].forEach(x => Rc(g, x, 25, 3, 5, '#c8862a'));
    g.strokeStyle = '#ffd34d'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, 38); g.quadraticCurveTo(8, 36, 14, 30); g.moveTo(50, 30); g.quadraticCurveTo(56, 36, 64, 38); g.stroke(); },
  exportSub: g => { g.strokeStyle = '#c4cad2'; g.lineWidth = 3; g.beginPath(); g.moveTo(12, 54); g.lineTo(12, 18); g.moveTo(34, 54); g.lineTo(34, 18); g.moveTo(8, 20); g.lineTo(38, 20); g.stroke(); Rc(g, 4, 53, 40, 4, '#a39f92'); [15, 22, 29].forEach(x => Rc(g, x, 21, 3, 6, '#c8862a')); Rc(g, 17, 38, 13, 15, '#7f9086');
    g.strokeStyle = '#ffd34d'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(0, 32); g.quadraticCurveTo(8, 32, 16, 27); g.moveTo(31, 27); g.quadraticCurveTo(42, 34, 60, 30); g.stroke(); Pl(g, [[64, 30], [55, 25], [55, 35]], '#ffd34d'); [0, 1, 2, 3, 4].forEach(i => Rc(g, 48, 38 + i * 4, 5, 4, i % 2 ? '#ffffff' : '#d8412f')); },
  wind: g => { Rc(g, 0, 54, 64, 10, '#4f7a4a'); Pl(g, [[30, 56], [34, 56], [33, 26], [31, 26]], '#eef1f0'); [[32, 2], [54, 38], [10, 38]].forEach(([x, y]) => { const a = Math.atan2(y - 26, x - 32), s = Math.sin(a) * 3, c = Math.cos(a) * 3; Pl(g, [[32, 26], [32 + (x - 32) * 0.3 - s, 26 + (y - 26) * 0.3 + c], [x, y]], '#ffffff'); }); Ci(g, 32, 26, 3.5, '#c5ccd0'); },
  hq: g => { Rc(g, 0, 56, 64, 8, '#4f7a4a'); Rc(g, 14, 12, 26, 44, '#d5cdb8'); Rc(g, 40, 26, 14, 30, '#b9b09a'); for (let i = 0; i < 5; i++) { Rc(g, 17, 16 + i * 7.4, 20, 4, '#4a6b80'); if (i > 1) Rc(g, 43, 16 + i * 7.4, 8, 4, '#3f5d70'); } Rc(g, 23, 48, 8, 8, '#5b4630'); Rc(g, 45, 6, 2, 20, '#e4e4de'); Pl(g, [[47, 6], [62, 9], [47, 16]], '#c1121f'); },
  solar: g => { Rc(g, 0, 54, 64, 10, '#4f7a4a'); Ci(g, 50, 13, 8, '#ffd34d'); Pl(g, [[14, 24], [48, 24], [58, 50], [4, 50]], '#2c4a86'); g.strokeStyle = '#cfe0f4'; g.lineWidth = 1.6; g.beginPath(); [[22.5, 17.5], [31, 31], [39.5, 44.5]].forEach(([a, b]) => { g.moveTo(a, 24); g.lineTo(b, 50); }); g.moveTo(10.6, 33); g.lineTo(51.4, 33); g.moveTo(7.4, 41); g.lineTo(54.6, 41); g.stroke(); },
  tower: g => { Rc(g, 0, 56, 64, 8, '#4f7a4a'); [[17, 23], [31, 33], [45, 41]].forEach(([x, t]) => Pl(g, [[x, 56], [x + 4, 56], [t + 2, 30], [t - 1, 30]], '#8d6a48')); Rc(g, 17, 43, 31, 2.5, '#7a5a3c'); Rc(g, 13, 14, 38, 18, '#c9d3d6'); Rc(g, 13, 14, 38, 4, '#e6ecee'); Rc(g, 13, 23, 38, 4, '#4f9fd8'); Pl(g, [[10, 15], [32, 3], [54, 15]], '#a8492e'); },   // vodojem na nohách
  store: g => { Rc(g, 0, 54, 64, 10, '#4f7a4a'); Rc(g, 6, 18, 52, 38, '#eef1ee'); Rc(g, 6, 48, 52, 5, '#3f9a52'); Rc(g, 12, 26, 34, 16, '#2a3338'); [0, 1, 2].forEach(i => Rc(g, 14 + i * 8, 28, 6, 12, '#5fe07a')); Rc(g, 38, 28, 6, 12, '#46525a'); Rc(g, 46, 30, 3, 8, '#2a3338'); [14, 32, 50].forEach(x => Rc(g, x - 5, 14, 10, 4, '#9aa3a6')); },
  oneway: g => { Rc(g, 6, 18, 52, 28, '#4a4d50'); Rc(g, 6, 20, 52, 2, '#e8e4d0'); Rc(g, 6, 42, 52, 2, '#e8e4d0'); Rc(g, 14, 30, 22, 5, '#ffffff'); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(35, 23); g.lineTo(51, 32.5); g.lineTo(35, 42); g.fill(); },
  bulldoze: g => { Rc(g, 14, 26, 30, 16, '#e0b030'); Rc(g, 20, 14, 14, 14, '#e0b030'); Rc(g, 22, 16, 8, 8, '#9cc4de'); Rc(g, 44, 18, 6, 32, '#888'); Rc(g, 10, 44, 38, 8, '#333'); Ci(g, 16, 48, 3, '#888'); Ci(g, 40, 48, 3, '#888'); },
  raise: g => { Pl(g, [[0, 64], [14, 36], [30, 24], [46, 40], [64, 64]], '#8a6a44'); arrowUp(g, 32, 14, true); },
  lower: g => { Pl(g, [[0, 64], [0, 30], [22, 30], [32, 46], [42, 30], [64, 30], [64, 64]], '#8a6a44'); arrowUp(g, 32, 14, false); },
  level: g => { Pl(g, [[0, 64], [0, 40], [20, 28], [30, 36], [44, 22], [64, 44], [64, 64]], '#8a6a44'); Rc(g, 0, 34, 64, 3, '#ffe27a'); dashed(g, 2, 34, 62, 34, '#fff'); },
  dig: g => { Pl(g, [[0, 30], [64, 22], [64, 64], [0, 64]], '#8a6a44'); Pl(g, [[0, 30], [64, 22], [64, 29], [0, 37]], '#5a9a4a'); Pl(g, [[0, 30], [38, 25], [32, 44], [18, 56], [0, 60]], '#3f86c4'); Rc(g, 4, 38, 18, 3, '#a9d2f0'); Rc(g, 6, 48, 12, 3, '#a9d2f0'); Rc(g, 44, 4, 4, 30, '#c79a5b'); Pl(g, [[39, 32], [53, 32], [51, 46], [46, 51], [41, 46]], '#b9c0c6'); },
  canal: g => { Rc(g, 0, 0, 64, 64, '#5a9a4a'); Pl(g, [[14, 64], [26, 0], [38, 0], [50, 64]], '#cdc5b2'); Pl(g, [[19, 64], [29, 0], [35, 0], [45, 64]], '#3f86c4'); Rc(g, 26, 46, 12, 3, '#a9d2f0'); Rc(g, 29, 26, 7, 2, '#a9d2f0'); Pl(g, [[24, 34], [41, 34], [38, 42], [27, 42]], '#7a4a2c'); Rc(g, 29, 28, 7, 7, '#f0eee6'); },
  fill: g => { Rc(g, 0, 34, 64, 30, '#3f86c4'); Pl(g, [[0, 64], [0, 26], [16, 28], [34, 48], [40, 64]], '#8a6a44'); Pl(g, [[0, 30], [0, 22], [16, 24], [22, 32], [14, 31]], '#5a9a4a'); Ci(g, 38, 14, 6, '#8d8a82'); Ci(g, 48, 24, 5, '#a29f96'); Ci(g, 30, 25, 4, '#76736c'); Rc(g, 44, 46, 16, 3, '#a9d2f0'); Rc(g, 48, 55, 13, 3, '#a9d2f0'); },
  land: g => { Rc(g, 4, 56, 56, 6, '#5a9a4a'); Rc(g, 29, 32, 6, 26, '#6b4a2b'); Rc(g, 10, 10, 44, 26, '#f4f1e6'); Rc(g, 14, 14, 36, 18, '#c1121f'); },
  plant: g => { Rc(g, 28, 40, 8, 18, '#6b4a2b'); Ci(g, 32, 28, 17, '#3f8a3a'); Ci(g, 24, 34, 11, '#4f9f45'); Ci(g, 41, 33, 10, '#356f31'); Rc(g, 4, 58, 56, 4, '#5a9a4a'); },
};
export function toolIcon(key) {
  const art = TOOL_ART[key]; if (!art) return null;
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; cv.className = 'tic';
  const g = cv.getContext('2d'); g.save(); g.beginPath(); g.roundRect(0, 0, 64, 64, 8); g.clip(); Rc(g, 0, 0, 64, 64, '#34443f'); art(g); g.restore();
  return cv;
}
