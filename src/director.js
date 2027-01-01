// Portrét ředitele firmy (jako obličej v okně společnosti v OpenTTD): kreslený v kódu podle vzhledu, který si hráč vybral pro panáčka (hero.js). Žádná skutečná osoba.
import { hero } from './hero.js';
import { firmColor } from './hq.js';

const mix = (c, t, k) => { const n = parseInt(c.slice(1), 16), m = parseInt(t.slice(1), 16); return 'rgb(' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * (1 - k) + ((m >> s) & 255) * k)).join() + ')'; };
const dark = (c, k = 0.25) => mix(c, '#000000', k), lite = (c, k = 0.25) => mix(c, '#ffffff', k), SCARF = { red: '#b3202a', blue: '#2c5aa8', green: '#3c7a42' };
export const faceKey = () => JSON.stringify(hero()) + firmColor();   // změnil se vzhled nebo barva? (portrét se jinak nepřekresluje)

// Nakreslí portrét do plátna; size = strana v bodech stránky.
export function paintDirector(cv, size, o = hero(), firm = firmColor()) {
  const r = Math.min(3, globalThis.devicePixelRatio || 1); cv.width = cv.height = Math.round(size * r); cv.style.width = cv.style.height = size + 'px'; const g = cv.getContext('2d'); g.scale(size * r / 100, size * r / 100); g.lineJoin = g.lineCap = 'round';
  const path = (c, f) => { g.beginPath(); f(); g.fillStyle = c; g.fill(); }, oval = (x, y, a, b, c, from = 0, to = 7) => path(c, () => g.ellipse(x, y, a, b, 0, from, to)), line = (c, w, f) => { g.beginPath(); f(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const bg = g.createLinearGradient(0, 0, 0, 100); bg.addColorStop(0, lite(firm, 0.35)); bg.addColorStop(1, dark(firm, 0.35)); g.fillStyle = bg; g.fillRect(0, 0, 100, 100);
  const S = o.skin, H = o.hairC, shade = dark(S, 0.16), coat = o.coat === 'vest' ? '#e8842a' : o.coat === 'uni' ? '#1f2d52' : o.coatC;
  if (o.hair === 'long') path(dark(H, 0.12), () => { g.moveTo(26, 42); g.bezierCurveTo(14, 90, 34, 86, 50, 84); g.bezierCurveTo(66, 86, 86, 90, 74, 42); g.closePath(); });
  // ramena, límec a kravata v barvě firmy
  path(coat, () => { g.moveTo(4, 100); g.bezierCurveTo(6, 82, 22, 78, 36, 74); g.lineTo(64, 74); g.bezierCurveTo(78, 78, 94, 82, 96, 100); g.closePath(); });
  path(shade, () => { g.moveTo(39, 62); g.lineTo(61, 62); g.lineTo(62, 77); g.lineTo(50, 84); g.lineTo(38, 77); g.closePath(); });
  if (o.coat === 'knit') line(lite(coat, 0.18), 5, () => { g.moveTo(37, 76); g.quadraticCurveTo(50, 88, 63, 76); });
  else {
    path('#f2f0e8', () => { g.moveTo(38, 75); g.lineTo(50, 86); g.lineTo(62, 75); g.lineTo(66, 100); g.lineTo(34, 100); g.closePath(); }); path(dark(firm, 0.12), () => { g.moveTo(46, 84); g.lineTo(54, 84); g.lineTo(52.5, 89); g.lineTo(56, 100); g.lineTo(44, 100); g.lineTo(47.5, 89); g.closePath(); });
    for (const s of [-1, 1]) path(dark(coat, 0.22), () => { g.moveTo(50 + s * 13, 73); g.lineTo(50 + s * 22, 79); g.lineTo(50 + s * 7, 100); g.lineTo(50 + s * 5, 100); g.closePath(); });
  }
  if (o.coat === 'vest') for (const x of [20, 80]) line('#f4f3d8', 5, () => { g.moveTo(x, 82); g.lineTo(x + (x < 50 ? 4 : -4), 100); }); if (o.coat === 'uni') for (const x of [22, 78]) oval(x, 90, 2, 2, '#e8c04a');
  if (SCARF[o.scarf]) line(SCARF[o.scarf], 9, () => { g.moveTo(35, 73); g.quadraticCurveTo(50, 86, 65, 73); });
  // hlava
  for (const x of [27, 73]) { oval(x, 47, 5, 8, S); oval(x, 47, 2.4, 4.5, shade); } path(S, () => { g.moveTo(28, 40); g.bezierCurveTo(28, 10, 72, 10, 72, 40); g.bezierCurveTo(73, 62, 62, 74, 50, 74); g.bezierCurveTo(38, 74, 27, 62, 28, 40); g.closePath(); }); oval(38, 56, 5, 3.4, mix(S, '#d0604a', 0.22)); oval(62, 56, 5, 3.4, mix(S, '#d0604a', 0.22));
  if (o.beard === 'stub') { g.globalAlpha = 0.28; path(H, () => { g.moveTo(29, 50); g.quadraticCurveTo(34, 58, 50, 58); g.quadraticCurveTo(66, 58, 71, 50); g.bezierCurveTo(70, 66, 60, 74, 50, 74); g.bezierCurveTo(40, 74, 30, 66, 29, 50); g.closePath(); }); g.globalAlpha = 1; }
  if (o.beard === 'full' || o.beard === 'long') path(H, () => { const b = o.beard === 'long' ? 93 : 79; g.moveTo(27.5, 44); g.bezierCurveTo(32, 60, 40, 55, 50, 56); g.bezierCurveTo(60, 55, 68, 60, 72.5, 44); g.bezierCurveTo(74, 66, 62, b, 50, b); g.bezierCurveTo(38, b, 26, 66, 27.5, 44); g.closePath(); });
  if (o.beard === 'goatee') path(H, () => { g.moveTo(42, 64); g.lineTo(58, 64); g.quadraticCurveTo(57, 79, 50, 80); g.quadraticCurveTo(43, 79, 42, 64); g.closePath(); });
  // oči, obočí, nos a ústa
  for (const s of [-1, 1]) { const x = 50 + s * 9.5; oval(x, 43, 4.6, 3.2, '#fbfaf5'); oval(x + 0.6, 43.2, 2.1, 2.3, '#3a2c22'); oval(x + 1.3, 42.3, 0.7, 0.7, '#fff'); line(o.hair === 'none' && o.beard === 'none' ? dark(S, 0.4) : dark(H, 0.15), 2.4, () => { g.moveTo(x - 5 * s, 36.6); g.quadraticCurveTo(x, 34, x + 5.5 * s, 37); }); }
  line(dark(S, 0.3), 2, () => { g.moveTo(50, 44); g.quadraticCurveTo(54, 53, 49, 53.5); }); line(dark(S, 0.5), 2, () => { g.moveTo(43.5, 62); g.quadraticCurveTo(50, 66.5, 56.5, 62); });
  if (['mous', 'full', 'long', 'goatee'].includes(o.beard)) path(dark(H, 0.12), () => { g.moveTo(50, 56); g.bezierCurveTo(44, 54.5, 40, 58, 37.5, 62); g.bezierCurveTo(43, 62, 47, 61, 50, 59.6); g.bezierCurveTo(53, 61, 57, 62, 62.5, 62); g.bezierCurveTo(60, 58, 56, 54.5, 50, 56); g.closePath(); });
  // vlasy a pokrývka hlavy
  if (o.hair === 'ring') for (const s of [-1, 1]) path(H, () => { g.moveTo(50 + s * 22.5, 28); g.quadraticCurveTo(50 + s * 29, 38, 50 + s * 24, 46); g.lineTo(50 + s * 20.5, 40); g.closePath(); });
  if (o.hair === 'short' || o.hair === 'long') path(H, () => { g.moveTo(26.5, 44); g.bezierCurveTo(20, 4, 80, 2, 73.5, 44); g.quadraticCurveTo(71, 34, 66, 29); g.quadraticCurveTo(48, 32, 38, 25); g.quadraticCurveTo(31, 32, 26.5, 44); g.closePath(); });
  if (o.hair === 'curly') for (const [x, y, q] of [[28, 36, 7], [29, 26, 8], [37, 18, 8.5], [48, 14, 9], [59, 16, 8.5], [68, 23, 8.5], [72, 34, 7]]) oval(x, y, q, q, x % 2 ? H : dark(H, 0.1));
  const hat = o.hatC; if (o.hat === 'cap') { path(hat, () => { g.moveTo(26, 30); g.bezierCurveTo(26, 6, 74, 6, 74, 30); g.closePath(); }); path(dark(hat, 0.25), () => { g.moveTo(24, 30); g.quadraticCurveTo(50, 22, 78, 30); g.quadraticCurveTo(66, 37, 50, 36); g.quadraticCurveTo(32, 36, 24, 30); g.closePath(); }); }
  if (o.hat === 'rail') { path('#b3202a', () => { g.moveTo(24, 24); g.quadraticCurveTo(18, 8, 50, 7); g.quadraticCurveTo(82, 8, 76, 24); g.closePath(); }); path('#1b1d22', () => { g.rect(26, 22, 48, 7); g.moveTo(27, 29); g.quadraticCurveTo(50, 40, 73, 29); g.closePath(); }); oval(50, 17, 4, 4, '#e8c04a'); }
  if (o.hat === 'brim') { path(hat, () => { g.moveTo(31, 26); g.bezierCurveTo(32, 2, 46, 8, 50, 9); g.bezierCurveTo(54, 8, 68, 2, 69, 26); g.closePath(); }); g.fillStyle = dark(hat, 0.45); g.fillRect(31, 20, 38, 6); oval(50, 27.5, 32, 5, dark(hat, 0.15)); }
  if (o.hat === 'knit') { path(hat, () => { g.moveTo(26, 30); g.bezierCurveTo(24, 2, 76, 2, 74, 30); g.closePath(); }); g.fillStyle = lite(hat, 0.2); g.fillRect(25, 24, 50, 8); oval(50, 7, 5.5, 5.5, lite(hat, 0.35)); }
  if (o.hat === 'hard') { path('#f0c22a', () => { g.moveTo(27, 28); g.bezierCurveTo(27, 4, 73, 4, 73, 28); g.closePath(); }); oval(50, 28.5, 29, 4, '#d8a91c'); line('#d8a91c', 3, () => { g.moveTo(50, 9); g.lineTo(50, 24); }); }
  if (o.glass !== 'none') { const dim = o.glass !== 'round'; for (const s of [-1, 1]) { const x = 50 + s * 10; g.beginPath(); g.ellipse(x, 43.5, o.glass === 'pilot' ? 9 : 7.6, o.glass === 'pilot' ? 7.6 : 6.6, 0, 0, 7); g.fillStyle = dim ? 'rgba(22,26,30,.82)' : 'rgba(220,235,245,.22)'; g.fill(); g.strokeStyle = o.glass === 'pilot' ? '#7a5a34' : '#22252a'; g.lineWidth = 1.8; g.stroke(); } line(o.glass === 'pilot' ? '#7a5a34' : '#22252a', 1.8, () => { g.moveTo(42, 42); g.quadraticCurveTo(50, 40, 58, 42); }); }
  return cv;
}
