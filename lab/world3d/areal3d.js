// Stavby Lednicko-valtického areálu (umisťuje je src/areal.js, zámek Valtice je v hrady3d.js). Tvary zjednodušené podle popisu.
import { LAY } from './tex.js';
import { minaret } from './cities3d.js';

const { arc, fac } = LAY, STONE = LAY.stone, C = '#e9dfc4', O = '#cfc2a0', SLATE = '#59606a', DARK = '#3b3a38', RUIN = '#a89c84';
const columns = (s, a, ls, y0, y1, r) => s.fine(() => { for (const l of ls) { s.lathe(a, l, [[r * 1.3, y0], [r * 1.3, y0 + 0.3], [r, y0 + 0.4], [r * 0.85, y1 - 0.4], [r * 1.3, y1 - 0.2], [r * 1.3, y1]], 8, C, { lay: 0 }); } });
export const AREAL3D = {
  minaret(s) { minaret(s, 0, 0); },
  // Janohrad: čtyři kulaté věže, zdi s cimbuřím, schválně pobořené
  janohrad(s) {
    for (const [a, l, h, t] of [[3.6, -3.6, 9, 0.8], [3.6, 3.6, 7.4, 1.4], [-3.6, 3.6, 8.4, 0.6], [-3.6, -3.6, 6.6, 1.6]]) s.lathe(a, l, [[1.7, -0.5], [1.5, h], [1.1, h - t], [0.02, h - t - 0.3]], 9, RUIN, { lay: STONE });
    s.walls(3.1, 3.9, -2.6, 2.6, 0, 5, RUIN, { lay: STONE, t: 0 }); s.walls(-3.9, -3.1, -2.6, 2.6, 0, 4.4, RUIN, { lay: STONE, t: 0 }); s.walls(-2.6, 2.6, 3.1, 3.9, 0, 4.8, RUIN, { lay: STONE, t: 0 }); s.walls(-2.6, 2.6, -3.9, -3.1, 0, 3.6, RUIN, { lay: STONE, t: 0 });
    s.fine(() => { s.disc('f', 0, 2.2, 1.1, 3.95, DARK); s.rect('f', -1.1, 1.1, 0, 2.2, 3.95, DARK); for (const l of [-2, -0.7, 0.7, 2]) s.box(3.1, 3.9, l - 0.35, l + 0.35, 5, 5.7, RUIN); for (const a of [-1.9, -0.5, 1.4]) s.box(a - 0.35, a + 0.35, 3.1, 3.9, 4.8, 5.5, RUIN); });
  },
  // Rendez-vous (Dianin chrám): vítězný oblouk se čtyřmi sloupy a nápisovým patrem
  rendezvous(s) {
    for (const k of [-1, 1]) { s.walls(-2.6, 2.6, k > 0 ? 2 : -5.4, k > 0 ? 5.4 : -2, 0, 9.4, C, { f: [fac, 1, 2], b: [fac, 1, 2], s: [fac, 2, 2], t: 0 }); } s.walls(-2.6, 2.6, -2, 2, 7.2, 9.4, C, { lay: 0, t: 0 }); s.fine(() => { for (const k of [-1, 1]) for (const [w, y] of [[0.5, 5.6], [1, 6.4]]) s.box(-2.58, 2.58, k > 0 ? 2 - w : -2, k > 0 ? 2 : -2 + w, y, 7.2, C); });
    s.box(-3, 3, -5.8, 5.8, 9.4, 10.2, O, { bottom: true }); s.walls(-2.3, 2.3, -4.6, 4.6, 10.2, 13, C, { f: [fac, 5, 1], b: [fac, 5, 1], s: [fac, 2, 1], t: 0 }); s.box(-2.6, 2.6, -4.9, 4.9, 13, 13.5, O, { top: SLATE }); columns(s, 3.1, [-4.9, -2.5, 2.5, 4.9], 0, 9.4, 0.42);
  },
  // Kolonáda na Reistně: dvě řady sloupů, prostřední průchod a rovná střecha s vyhlídkou
  reistna(s) {
    s.box(-3.6, 3.6, -11, 11, -1, 0.9, O, { lay: STONE }); for (const l of [-9.4, 0, 9.4]) { const w = l ? 1.4 : 2.4; s.walls(-2.6, 2.6, l - w, l + w, 0.9, l ? 8.4 : 9.4, C, { f: [arc, 1, 1], b: [arc, 1, 1], s: [arc, 1, 1], t: 0 }); }
    for (const a of [-2.2, 2.2]) columns(s, a, [-7.1, -5.8, -4.5, -3.2, 3.2, 4.5, 5.8, 7.1], 0.9, 8.4, 0.38); s.box(-3, 3, -11, 11, 8.4, 9.4, O, { bottom: true, top: '#b9ae97' }); s.walls(-2.8, 2.8, -2.6, 2.6, 9.4, 11.2, C, { lay: 0, t: 0, top: '#b9ae97' }); s.fine(() => { for (const a of [-2.9, 2.9]) s.box(a - 0.12, a + 0.12, -10.8, 10.8, 9.4, 10.2, C); });
  },
};
