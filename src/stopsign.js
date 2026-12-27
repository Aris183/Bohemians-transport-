// Označník zastávky hráče pro 3D: sloupek s cedulí podle doby a v barvě firmy. Stavebnice je v cab3d.js, model zastávky skládá cabtown.js.
import { block, mark, post } from './cab3d.js';
import { HQ, firmColor } from './hq.js';
import { inkOn } from './hqart.js';

export const signEra = year => HQ.eras.filter(y => year >= y).length;   // 0 = litinový sloupek, 1 = ocelová trubka, 2 = moderní panel
export const signKey = (year, col) => signEra(year) + (col || firmColor());   // podle čeho se označník liší (i pro otisk bloku krajiny)
// Autobus z pár plošek na cedulích [strany, střed]; z = spodek kol, s = měřítko.
function pictogram(b, side, c, z, s, col) { mark(b, side, c - 0.34 * s, c + 0.34 * s, z + 0.08 * s, z + 0.42 * s, col, { fine: true }); [-0.2, 0.2].forEach(q => mark(b, side, c + (q - 0.07) * s, c + (q + 0.07) * s, z, z + 0.1 * s, col, { fine: true })); }
// Dvě cedule do pravého úhlu (podél silnice a napříč), aby byla zastávka poznat z každé strany; moderní panel je hranol.
export function ownSign(a, l, key) {
  const era = +key[0], col = key.slice(1), ink = inkOn(col), p = [];
  if (era === 2) {   // panel s barevnou hlavou a prosvětleným jízdním řádem
    const t = block(a - 0.5, a + 0.5, l - 0.13, l + 0.13, 0.18, 3.1, '#5c646b', { bottom: true }), h = block(a - 0.62, a + 0.62, l - 0.3, l + 0.3, 2.35, 3.35, col, { bottom: true }); mark(t, 'side', a - 0.4, a + 0.4, 0.85, 2.1, '#f1f3f0', { fine: true }); pictogram(h, 'side', a, 2.55, 1.35, ink); p.push(t, h); return p;
  }
  const H = era ? 3.2 : 3.5, z = H - 1.0, W = 1.1, on = (b, sides, c) => sides.forEach(s => { if (era) mark(b, s, c - W / 2, c + W / 2, H - 0.36, H - 0.05, col); else mark(b, s, c - W / 2 + 0.1, c + W / 2 - 0.1, z + 0.1, H - 0.15, '#f3efdf', { fine: true }); pictogram(b, s, c, z + (era ? 0.08 : 0.2), 1.15, '#2a3036'); }), board = era ? '#f3f1e8' : col;
  const b = block(a - W, a, l - 0.04, l + 0.04, z, H - 0.05, board, { bottom: true }), c = block(a - 0.04, a + 0.04, l, l + W, z, H - 0.05, board, { bottom: true }); on(b, ['side'], a - W / 2); on(c, ['front', 'back'], l + W / 2);
  p.push(post(a, l, 0.1, H, era ? 0.06 : 0.08, era ? '#c9ccca' : '#2f3a34'), b, c, block(a - 0.24, a + 0.24, l - 0.1, l + 0.1, 1.3, 1.9, era ? '#e8e6dc' : '#d9cfb2', { bottom: true, fine: true }));   // skříňka s jízdním řádem
  p.push(era ? block(a - 0.3, a + 0.3, l - 0.3, l + 0.3, 0.15, 0.35, '#a7a49a') : block(a - 0.12, a + 0.12, l - 0.12, l + 0.12, H, H + 0.22, col)); return p;
}
