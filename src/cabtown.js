// Stavby v pohledu z kabiny: domy, podniky, zastávky, depa a letiště jako jednoduché 3D modely (metry, a = podél, l = napříč, z = výška). Jen kreslení.
import { hqLook, inkOn, logoBits } from './hqart.js';
import { sandEra } from './sandpit.js';
import { hopStage, vineStage, VINE_COL } from './breweryart.js';
import { B, SIZE, TILE_M } from './config.js';
import { block, mark, deco, loft, tube, post } from './cab3d.js';
import { ownSign } from './stopsign.js';

const GLASS = '#7fa9c0', DOOR = '#5e3d26', LIT = '#e8cf8c';
const WOODY = '#6b5138', cache = new Map(), once = (key, fn) => { let m = cache.get(key); if (!m) cache.set(key, m = fn()); return m; };
// Hotový model: ha, hl = půlka půdorysu a H = výška (v polích), kvůli řazení a zakrytí.
const done = (parts, a, l, h, extra = {}) => ({ parts, ha: a / 2 / TILE_M, hl: l / 2 / TILE_M, H: h / TILE_M, shadow: [-a / 2 / TILE_M, a / 2 / TILE_M, -l / 2 / TILE_M, l / 2 / TILE_M], ...extra });
// Sedlová střecha nad obdélníkem (hřeben podél a), štíty v barvě zdi.
const gable = (a0, a1, l0, l1, z, r, col, wall, over = 0.35) => { const m = (l0 + l1) / 2; return block(a0 - over, a1 + over, l0 - over, l1 + over, z, z + r, col, { end: wall, tl: [m, m] }); };
// Řady oken na všech čtyřech stěnách.
function windows(b, rows, cols, o = {}) {
  const v = o.v || 0.5, frame = o.frame || '#f2ecdc';
  ['left', 'right', 'front', 'back'].forEach((s, q) => { const n = q < 2 ? cols : Math.max(1, cols - 1);
    for (let r = o.from || 0; r < rows; r++) for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, w = 0.24 / n * (o.w || 1), y = (r + 0.28) / rows, h = v / rows; if (o.skip && o.skip(s, r, i)) continue;
      deco(b, s, u - w * 1.3, u + w * 1.3, y - 0.05 / rows, y + h + 0.05 / rows, frame, { fine: true }); deco(b, s, u - w, u + w, y, y + h, (r * 7 + i * 5 + q * 3) % 11 === 0 ? LIT : o.glass || GLASS); deco(b, s, u - 0.006, u + 0.006, y, y + h, frame, { fine: true }); } });
}
export function houseModel(type, variant) {
  return once('h' + type + variant, () => {
    const wall = [['#ece0c4', '#dccba6', '#e6d3c0'], ['#e9d7a8', '#d9c3b0', '#cfd6c4'], ['#e2cfa4', '#d3b9a0', '#d8d8cc'], ['#cdb58e', '#c49a7c', '#b9b7a6'], ['#efe8d8', '#efe8d8', '#efe8d8']][Math.min(4, Math.max(0, type - 1))][variant % 3], roof = ['#a8492e', '#8e4030', '#6d5a50'][(variant * 2 + type) % 3], p = [];
    const door = (b, l) => { mark(b, 'front', l - 0.6, l + 0.6, 0, 2.2, DOOR); mark(b, 'front', l - 0.3, l + 0.3, 1.3, 1.9, '#cfd9dc', { fine: true }); };
    if (type === 5) {   // kostel
      const n = block(-4.8, 2.4, -2.7, 2.7, 0, 5.6, wall); ['left', 'right'].forEach(s => [0.2, 0.5, 0.8].forEach(u => deco(n, s, u - 0.055, u + 0.055, 0.3, 0.82, '#4f6f84')));
      const t = block(2.4, 5.4, -1.5, 1.5, 0, 12.5, wall); ['left', 'right', 'front', 'back'].forEach(s => { deco(t, s, 0.34, 0.66, 0.72, 0.88, '#2e2a28'); deco(t, s, 0.3, 0.7, 0.55, 0.65, '#f7f3e4', { round: true }); }); mark(t, 'front', -0.7, 0.7, 0, 2.6, DOOR);
      p.push(n, gable(-4.8, 2.4, -2.7, 2.7, 5.6, 4, '#7a3b2c', wall), t, block(2.2, 5.6, -1.7, 1.7, 12.5, 12.9, '#cfc6b0'), block(2.3, 5.5, -1.6, 1.6, 12.9, 19.5, '#4f7a64', { ta: [3.88, 3.92], tl: [-0.02, 0.02] }));
      return done(p, 11, 6, 19.5);
    }
    if (type === 4) {   // činžovní dům
      const g = block(-4.7, 4.7, -4.7, 4.7, 0, 3.2, '#a79a86'), b = block(-4.7, 4.7, -4.7, 4.7, 3.2, 12.6, wall); windows(b, 3, 4, { v: 0.56 }); [0.333, 0.667].forEach(v => ['left', 'right', 'front', 'back'].forEach(s => deco(b, s, 0, 1, v - 0.012, v + 0.012, '#efe6d0', { fine: true })));
      mark(g, 'front', -3.9, -0.9, 0.5, 2.6, '#33505e'); mark(g, 'front', -4.1, -0.7, 2.6, 3.0, '#2e7d5b'); mark(g, 'front', 1.2, 2.6, 0, 2.6, DOOR); mark(g, 'side', -3.6, -1.6, 0.7, 2.4, GLASS); mark(g, 'side', 1.2, 3.4, 0.7, 2.4, GLASS); mark(g, 'back', -3, 3, 0.7, 2.4, GLASS);
      p.push(g, b, block(-5, 5, -5, 5, 12.6, 13.1, '#8d8478', { top: '#5b554d' }), block(-3, -1.6, -3, -1.6, 13.1, 15, '#8b7a6a', { fine: true }), block(1.8, 2.6, 0.5, 2, 13.1, 14.4, '#a0563e', { fine: true }));
      return done(p, 10, 10, 13.5, { chimney: [2.2, 1.2, 14.5] });
    }
    const [A, L, h, r] = type === 1 ? [8, 6, 2.8, 2.8] : type === 3 ? [9.4, 8, 6.2, 3.2] : [9, 7.2, 3.6, 3.2], b = block(-A / 2, A / 2, -L / 2, L / 2, 0, h, wall), rows = type === 3 ? 2 : 1;
    windows(b, rows, 3, { v: 0.46, skip: (s, q, i) => s === 'front' && !q && i === (rows > 1 ? 1 : 0) }); mark(b, 'side', -A / 2, A / 2, 0, 0.4, '#9a917f', { fine: true }); door(b, rows > 1 ? 0 : -L / 4);
    const g = gable(-A / 2, A / 2, -L / 2, L / 2, h, r, roof, wall); ['front', 'back'].forEach(s => deco(g, s, 0.44, 0.56, 0.15, 0.5, GLASS)); ['left', 'right'].forEach(s => [0.33, 0.66].forEach(v => deco(g, s, 0, 1, v - 0.012, v + 0.012, '#5f2c20', { fine: true })));
    p.push(b, g, block(-A * 0.28, -A * 0.28 + 0.7, 0.5, 1.2, h + r * 0.55, h + r + 0.7, '#8a5a48', { top: '#2c2624' }));
    if (type === 2) p.push(block(A / 2, A / 2 + 1.6, L / 4 - 1.6, L / 4 + 1.4, 0, 2.2, '#c9b793', { top: roof }));
    return done(p, A + 0.7, L + 0.7, h + r, { chimney: [-A * 0.28 + 0.35, 0.85, h + r + 0.8] });
  });
}
export const plinth = lev => once('pl' + lev, () => done([block(-5.9, 5.9, -5.9, 5.9, -lev * TILE_M, 0, '#a39a86', { top: '#b0a78f' })], 11.8, 11.8, 0.1, { shadow: null }));   // kamenná podezdívka domu na svahu

const chimney = (a, l, h, col = '#9a5a44', band) => { const o = [post(a, l, 0, h, 0.75, col, { r1: 0.5, top: '#1c1a19', n: 10 })]; if (band) o.push(post(a, l, h * 0.86, h * 0.95, 0.62, band, { n: 10, r1: 0.58 })); return o; };
const hall = (a0, a1, l0, l1, h, r, col, roof, o = {}) => { const b = block(a0, a1, l0, l1, 0, h, col); windows(b, 1, o.cols || 5, { v: 0.4, frame: o.frame || '#d8d2c2' }); mark(b, 'front', (l0 + l1) / 2 - 1.6, (l0 + l1) / 2 + 1.6, 0, h * 0.72, '#4a3a2e'); return [b, r ? gable(a0, a1, l0, l1, h, r, roof, col, 0.4) : block(a0 - 0.3, a1 + 0.3, l0 - 0.3, l1 + 0.3, h, h + 0.5, roof)]; };
const heap = (a, l, r, h, col) => post(a, l, 0, h, r, col, { r1: r * 0.12, n: 9 });
const logs = (a, l, len) => [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [1, 2]].map(([q, v]) => tube(a, a + len, l + q * 1.15, 0.6 + v * 1.0, 0.58, '#7a5a36', { end: '#dcb986', n: 8 }));
const headframe = (a, l, h, col) => [block(a - 2.2, a + 2.2, l - 2.2, l + 2.2, 0, h, col, { ta: [a - 0.7, a + 0.7], tl: [l - 0.7, l + 0.7] }), block(a - 1.3, a + 1.3, l - 1.0, l + 1.0, h, h + 1.6, '#3c3e42')];
// Úroveň modelu pro industryModel: chmelnice a vinohrad k ní přidají roční podobu plodin (desítky), aby se model obnovil se změnou období.
// Vodojem podle roku stavby: 0 = cihlová věž (do 1924 a u vodojemů z mapy), 1 = betonová s okny (1925–1964), 2 = hydroglobus (od 1965).
export const towerKind = y => !y || y < 1925 ? 0 : y < 1965 ? 1 : 2;
export const plantLv = (code, m) => Math.min(3, m.lv || 1) + (code === B.HOPYARD ? hopStage() * 10 : code === B.VINEYARD ? '0abcde'.indexOf(vineStage()) * 10 : code === B.TOWER ? towerKind(m.year) * 10 : code === B.SANDPIT ? sandEra() * 10 : 0);
export function industryModel(code, lvs) {
  const crop = code === B.HOPYARD || code === B.VINEYARD || code === B.SANDPIT || code === B.TOWER ? Math.floor(lvs / 10) : 0, lv = lvs - crop * 10;
  return once('i' + code + '_' + lvs, () => {
    const s = SIZE[code] * TILE_M, p = [], add = (...q) => q.forEach(x => Array.isArray(x) ? p.push(...x) : p.push(x)); let H = 10, stacks = [];
    if (code === B.TOWER) {
      const ring = (h0, h1, r, col, r1 = r, top) => add(post(0, 0, h0, h1, r, col, { n: 14, r1, ...(top ? { top } : {}) }));
      const slits = (h0, h1, r) => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, l]) => add(block(a * r - (a ? 0.12 : 0.35), a * r + (a ? 0.12 : 0.35), l * r - (l ? 0.12 : 0.35), l * r + (l ? 0.12 : 0.35), h0, h1, '#2e3a44')));
      if (crop === 2) {   // hydroglobus: štíhlý ocelový dřík a koule
        ring(0, 0.5, 2.4, '#b4b4ae'); ring(0.5, 19, 0.9, '#cfd6da', 0.7); ring(19, 20.6, 0.9, '#dde4e8', 3.6); ring(20.6, 23, 3.6, '#e8eef1', 4.4); ring(23, 25.4, 4.4, '#dde4e8', 3.6); ring(25.4, 27, 3.6, '#c7d0d6', 1, '#aab4bc'); ring(27, 28, 0.35, '#8a949c'); return done(p, 8, 8, 28);
      }
      if (crop === 1) {   // betonová věž s okny a širší nádrží
        ring(0, 0.8, 4, '#9a958a'); ring(0.8, 15, 3.1, '#d9d1bd', 3); for (const h of [3, 7, 11]) slits(h, h + 2.4, 3.05); ring(15, 16, 3, '#b9b19e', 4.8); ring(16, 21, 4.8, '#e2dac6'); slits(17.2, 19.8, 4.74); ring(21, 21.6, 5.1, '#b9b19e', 5.1, '#8d877a'); ring(21.6, 23, 1.4, '#cfc7b4', 1.4, '#6a665c'); return done(p, 8, 8, 23);
      }
      ring(0, 1.2, 4, '#8f8778'); ring(1.2, 12, 3.4, '#a5503a', 2.8); slits(3, 5, 3.22); slits(8, 10, 2.98); ring(12, 12.8, 2.8, '#d3c3a0', 4.4); ring(12.8, 17.4, 4.4, '#b35a41'); slits(14, 16, 4.34); ring(17.4, 18.1, 4.7, '#d3c3a0'); ring(18.1, 22.4, 4.9, '#49505a', 0.9); ring(22.4, 23.6, 0.9, '#d3c3a0'); ring(23.6, 25, 1.2, '#49505a', 0.1); return done(p, 8, 8, 25);   // cihlová věž se stanovou střechou
    }
    if (code === B.WELL) { add(hall(-8, -1, -7, -1, 3.6, 2.2, '#a59a84', '#5a4430', { cols: 2 }), post(5, 4, 0, 1.4, 1.8, '#8a8a82', { n: 10, top: '#26425a' }), block(3.2, 3.5, 3.8, 4.2, 0, 4, '#6a4a30'), block(6.5, 6.8, 3.8, 4.2, 0, 4, '#6a4a30'), gable(2.8, 7.2, 2.2, 5.8, 4, 1.6, '#7a4a30', '#7a4a30', 0)); H = 6; }
    else if (code === B.COAL || code === B.IRON) { const iron = code === B.IRON, c = iron ? '#8a4a32' : '#8a5f4c'; add(hall(-14, 2, -13, -3, 7, 3, c, iron ? '#4a2a1c' : '#3a3634'), headframe(9, -7, 16, iron ? '#7a4634' : '#5b6068'), heap(-6, 9, 6.5, 5, iron ? '#8a4a32' : '#2b2b2e'), heap(5, 10, 4.5, 3.4, iron ? '#7a3f2a' : '#333337'), chimney(-12, 1.5, 17)); stacks = [[-12, 1.5, 17]]; H = 18; }
    else if (code === B.QUARRY) { add(hall(-14, -5, -13, -6, 4.5, 2, '#a8a69c', '#6a6860', { cols: 3 }), heap(6, -5, 8, 6, '#a5a398'), heap(-6, 8, 6, 4.5, '#96948a'), heap(8, 9, 5, 3.6, '#b2b0a6'), block(-1, 0, 1, 2, 0, 11, '#c08a2a'), block(-1, 10, 1.1, 1.9, 11, 11.8, '#c08a2a', { bottom: true })); H = 12; }
    else if (code === B.POWER) { add(hall(-20, 6, -18, -4, 11, 4, '#b8b6ac', '#4f535a', { cols: 8 }), chimney(14, -12, 34, '#b4b0a6', '#c0392b')); stacks = [[14, -12, 34]]; for (let i = 0; i < Math.min(3, lv + 1); i++) { const a = -14 + i * 13, l = 12; add(post(a, l, 0, 13, 6, '#c6c5bd', { r1: 3.9, n: 14 }), post(a, l, 13, 18, 3.9, '#cfcec6', { r1: 4.3, n: 14, top: '#5a5c5c' })); stacks.push([a, l, 18.5, 2.6]); } H = 34; }
    else if (code === B.NUCLEAR) {   // jaderná elektrárna: lv viz cabLook (nuclear.js)
      const tem = lv > 2, r = tem ? 9.4 : 6.4, h = tem ? 31 : 25, T = lv ? (tem ? [[-25, -25], [-4.4, -25], [-25, -4.4], [-4.4, -4.4]] : [-27.6, -13.6].flatMap(l => [-27.6, -13.4, 0.8, 15].map(a => [a, l]))) : [[-25, -25], [-4.4, -25]];
      T.forEach(([a, l]) => { const k = lv ? 1 : 0.45; add(post(a, l, 0, h * 0.7 * k, r, '#c6c5bd', { r1: r * (1 - 0.4 * k), n: 14, top: '#5a5c5c' })); if (lv) add(post(a, l, h * 0.7, h, r * 0.6, '#cfcec6', { r1: r * 0.64, n: 14, top: '#5a5c5c' })); if (lv && lv % 2 === 0) stacks.push([a, l, h + 0.5, r * 0.45]); });
      if (!lv) add(block(8, 26, -28, -10, 0, 5, '#b3b0a6'), block(-28, 4, 8, 24, 0, 3, '#b3b0a6'), post(6, 2, 0, 24, 0.4, '#e0a92a'), block(-8, 12, 1.7, 2.3, 24, 24.6, '#e0a92a', { bottom: true }));
      else if (tem) [[11, -32], [-31, 11]].forEach(([a, l], i) => add(block(a, a + 18, l, l + 18, 0, 7.6, '#b3b0a6'), post(a + 9, l + 9, 7.6, 16.5, 7.4, '#dcd9cf', { n: 14 }), post(a + 9, l + 9, 16.5, 21, 7.4, '#d2cfc4', { n: 14, r1: 2.6 }), i ? hall(8 - 20, -1, 11, 29, 9, 0, '#dcdcd4', '#a9b0b1', { cols: 5 }) : hall(11, 29, -12, -2, 9, 0, '#dcdcd4', '#a9b0b1', { cols: 5 }), chimney(a - 1.6, l + (i ? -1.6 : 3), 27, '#d6d2c7', '#c4412f')));
      else [-33, 1].forEach(a => add(block(a, a + 31, -2.6, 6, 0, 12, '#b3b0a6'), block(a, a + 5, -2.6, 6, 12, 15, '#b3b0a6'), block(a + 26, a + 31, -2.6, 6, 12, 15, '#b3b0a6'), hall(a, a + 31, 6, 17.4, 9.4, 0, '#dcdcd4', '#a9b0b1', { cols: 9 }), chimney(a + 15.5, -4.4, 34, '#d6d2c7', '#c4412f')));
      H = tem ? 31 : 34; }
    else if (code === B.SMELTER) { add(hall(-20, 6, -17, -5, 9, 3, '#7c7670', '#3a3836', { cols: 7 }), post(13, -8, 0, 15, 4.6, '#6a5a52', { r1: 3, n: 12 }), post(13, -8, 15, 17, 3.3, '#3a3634', { n: 12 }), chimney(-14, 4, 27), chimney(-6, 4, 27), heap(9, 10, 5.5, 4, '#8a4a32'), heap(-3, 14, 4.5, 3.4, '#2b2b2e')); stacks = [[-14, 4, 27], [-6, 4, 27]]; H = 27; }
    else if (code === B.BRICK) { add(hall(-19, 4, -17, -4, 7, 4, '#b5502f', '#4a4440', { cols: 6 }), chimney(12, -10, 24, '#a84a30')); stacks = [[12, -10, 24]]; for (let i = 0; i < 6; i++) add(block(-17 + (i % 3) * 8, -12 + (i % 3) * 8, 5 + Math.floor(i / 3) * 7, 8.5 + Math.floor(i / 3) * 7, 0, 2.4, '#b9583a')); H = 24; }
    else if (code === B.FARM) { add(hall(-14, 4, -13, -2, 6, 5, '#a83a2a', '#5a2a22', { cols: 4 }), post(9, -8, 0, 12, 2.6, '#c3c7ca', { n: 12 }), post(9, -8, 12, 13.8, 2.7, '#8e969c', { r1: 0.5, n: 12 }), hall(-13, -4, 5, 12, 3.4, 2.6, '#e6dabc', '#a8492e', { cols: 3 }), block(3, 13, 4, 13, 0, 0.8, '#c9ab46')); H = 14; }
    else if (code === B.MILL) { add(hall(-18, 0, -16, -3, 13, 4, '#e3d6b8', '#7a4b30', { cols: 6 }), hall(2, 17, -14, -5, 6, 3, '#d6c6a2', '#7a4b30'), [6, 12].map(a => post(a, 8, 0, 14, 3, '#d4d1c6', { n: 12 })), [6, 12].map(a => post(a, 8, 14, 15.6, 3.1, '#9aa0a4', { n: 12, r1: 0.6 }))); H = 17; }
    else if (code === B.FACTORY) { for (let i = 0; i < 3; i++) add(block(-20 + i * 10, -10 + i * 10, -17, 3, 0, 7, '#b8ad98'), block(-20 + i * 10, -10 + i * 10, -17, 3, 7, 10.5, '#7a4b30', { ta: [-10.4 + i * 10, -10 + i * 10], end: '#8fb4c6' })); p.filter((_, i) => i % 2 === 0).forEach(b => windows(b, 1, 5, { v: 0.4 })); add(chimney(15, -10, 25), hall(-16, 2, 8, 16, 5, 2, '#a89c86', '#5a5048', { cols: 5 })); stacks = [[15, -10, 25]]; H = 25; }
    else if (code === B.HOPYARD) {   // sušárna, řady tyčí s dráty a mezi nimi chmel podle období
      add(hall(-15, 0, -15.6, -7.4, 6.2, 5.2, '#9b4a36', '#8a4030', { cols: 5 })); for (const a of [-11, -4.6]) add(block(a - 0.9, a + 0.9, -12.4, -10.6, 10.4, 12.8, '#8a6a4a', { top: '#5a5f63' }));
      if (lv >= 2) add(hall(2.4, 13, -15, -8.4, 3.8, 2.6, '#8a6a4a', '#5a5f63', { cols: 3 })); add(post(2.4, -6, 0, 1.3, 1.1, '#7f939c', { n: 10, top: '#4a88ac' }));
      for (let r = 0; r < 6; r++) { const l = -3 + r * 3.8; for (let i = 0; i < 5; i++) add(post(-15.8 + i * 7.9, l, 0, 6.8, 0.16, '#6b5138', { n: 5 })); add(block(-15.8, 15.8, l - 0.04, l + 0.04, 6.3, 6.4, '#3a3633', { bottom: true }));
        if (crop) for (let i = 0; i < 4; i++) { const a = -15.2 + i * 7.9, h = crop === 1 ? 2 : 6.1; add(block(a, a + 6.8, l - 0.7, l + 0.7, 0, h, (r + i) % 2 ? '#527c33' : '#47702c', { top: '#88ad4e', ta: [a + 0.4, a + 6.4], tl: [l - 0.3, l + 0.3] })); } } H = 12; }
    else if (code === B.BREWERY) {   // varna s parníky, sladovna s hvozdem, komín, sklep s rampou a sudy
      add(hall(-21, 0, -21, -9, 11, 5.4, '#d9ccab', '#a8492e', { cols: 6 }), [-16, -7].map(a => [post(a, -15, 15.4, 17.4, 0.75, '#b8703a', { n: 10 }), post(a, -15, 17.4, 18.4, 1.1, '#8d5a34', { r1: 0.1, n: 10 })]).flat());
      const malt = block(3, 12, -21, -12, 0, 13, '#9b4a36'); windows(malt, 3, 3, { v: 0.3 }); add(malt, block(2.6, 12.4, -21.4, -11.6, 13, 19.4, '#5a5f63', { ta: [7.2, 7.8], tl: [-16.8, -16.2] }), post(7.5, -16.5, 18.4, 21, 0.8, '#c9c4b4', { n: 8 }), chimney(17, -16, 27)); stacks = [[17, -16, 27]];
      add(hall(-21, -5, -5, 4, 5, 3.6, '#e0d4b8', '#a8492e', { cols: 4 }), block(-21, -5, 4, 6.4, 0, 0.9, '#b9b2a2')); for (let i = 0; i < 7; i++) add(post(-19 + (i % 4) * 1.3, 9.6 + Math.floor(i / 4) * 1.2, 0, 1, 0.5, '#9a6a3c', { n: 8 }));
      if (lv >= 2) for (let i = 0; i < 4; i++) add(post(0.6 + i * 4.6, -4, 0, 10.6, 1.9, '#c3cbce', { n: 12 })); if (lv >= 3) add(hall(3, 20, 3, 11, 6, 3, '#9b4a36', '#5a5f63', { cols: 5 })); H = 27; }
    else if (code === B.VINEYARD) {   // lisovna s modrou podezdívkou, sklep pod hlínou a řádky révy podle období
      add(hall(-15, -6, -16, -9.6, 3.6, 3.2, '#f0ece0', '#a8492e', { cols: 3 }), block(-15.1, -5.9, -16.1, -9.5, 0, 0.9, '#3f6fa3')); for (let i = 0; i < lv; i++) { const a = -4.6 + i * 7.2, c = block(a, a + 6, -15.4, -10.4, 0, 2.7, '#ece6d8'); mark(c, 'side', a + 1.9, a + 4.1, 0, 2.2, '#5b4630'); add(c, block(a, a + 6, -15.4, -10.4, 2.7, 4.2, '#6d9a4c', { ta: [a + 2.6, a + 3.4] })); }
      const col = VINE_COL['0abcde'[crop]]; for (let r = 0; r < 10; r++) { const l = -5.4 + r * 2.35; for (let i = 0; i < 4; i++) add(post(-15.6 + i * 10.4, l, 0, 1.9, 0.09, '#8a7458', { n: 4 })); if (col) for (let i = 0; i < 3; i++) { const a = -15.4 + i * 10.4; add(block(a, a + 10, l - 0.5, l + 0.5, 0.3, 1.8, col[0], { top: col[1], tl: [l - 0.25, l + 0.25] })); } else add(block(-15.6, 15.6, l - 0.06, l + 0.06, 0.7, 0.95, '#5a4636')); } H = 6; }
    else if (code === B.SANDPIT) {   // dvůr jen v zadním pruhu, zbytek pozemku je jáma (sandpit3d.js); crop = čím se těží
      add(hall(-15.6, -9.2, -16.4, -11.8, 3.2, 2.2, '#e6dcc2', '#a8492e', { cols: 2 }), heap(8.6, -11.6, 3.9, 2.9, '#e0cc96'), heap(14, -12.6, 2.9, 2, '#d6c088'));
      if (!crop) add([-1.2, 2.6].map(a => [post(a, -14, 0, 3, 0.14, WOODY, { n: 5 }), post(a + 2.4, -14, 0, 1.2, 0.14, WOODY, { n: 5 }), loft(a - 0.2, [[-15.2, 3], [-12.8, 3], [-12.8, 3.15], [-15.2, 3.15]], a + 2.6, [[-15.2, 1.1], [-12.8, 1.1], [-12.8, 1.25], [-15.2, 1.25]], '#b89a68')]).flat(), heap(-4.6, -12.4, 1.9, 1.2, '#e0cc96'));   // ruční síta
      else for (let i = 0; i < Math.min(2, lv); i++) {   // třídička na nohách, dopravní pás k hromadě
        const a = -5 + i * 6.2, c = crop === 1 ? '#8a6a44' : '#7f9aa6'; add([0.3, 3.7].flatMap(q => [-15.6, -12.4].map(l => block(a + q - 0.2, a + q + 0.2, l - 0.2, l + 0.2, 0, 4.4, crop === 1 ? WOODY : '#4c5a62')))); const b = block(a, a + 4, -16, -12, 4.4, 7.6, c, { bottom: true, top: '#5a5f63' }); windows(b, 1, 2, { v: 0.35 }); add(b, block(a + 0.8, a + 3.2, -15.2, -12.8, 2.9, 4.4, '#5a5f63', { bottom: true }));
      }
      if (crop) add(loft(-3.6 + Math.min(2, lv) * 6.2 - 6.2, [[-12.4, 5.2], [-11.2, 5.2], [-11.2, 5.5], [-12.4, 5.5]], 8.4, [[-12.4, 3.2], [-11.2, 3.2], [-11.2, 3.5], [-12.4, 3.5]], '#3f474d')); if (crop === 1) add(chimney(-7, -13.6, 11)), stacks = [[-7, -13.6, 11]];
      if (lv > 2) add([-8.2, 13.6].map(a => post(a + 0.6, -15.4, 0, 7.2, 1.5, '#c3cbce', { n: 12, top: '#8e969c' }))); H = crop === 1 ? 11 : 8; }
    else if (code === B.LUMBER) { add(hall(-13, -3, -12, -4, 4, 3, '#8b5a2b', '#5a3a1c', { cols: 3 }), logs(2, -11, 11), logs(-12, 4, 11), logs(3, 6, 9)); H = 7; }
    else if (code === B.SAWMILL) { add(hall(-20, 2, -17, -4, 7, 5, '#b98a52', '#6a4a2c', { cols: 6 }), logs(6, -15, 13), logs(6, -8, 13), chimney(-16, 1, 16)); for (let i = 0; i < 6; i++) add(block(-17 + (i % 3) * 9, -11 + (i % 3) * 9, 6 + Math.floor(i / 3) * 6, 9.5 + Math.floor(i / 3) * 6, 0, 2.6, '#dcb67e', { top: '#ecd09a' })); stacks = [[-16, 1, 16]]; H = 16; }
    else add(hall(-s * 0.4, s * 0.4, -s * 0.3, s * 0.3, 7, 3, '#b0a898', '#7a4b30'));
    return done(p, s * 0.94, s * 0.94, H, { stacks, shadow: null });
  });
}
// Větrník (turn = natočení vrtule, 24 obrázků na třetinu otáčky), solární pole a úložiště (viz renewart.js).
export function renewModel(kind, turn) {
  const q = kind === 'wind' ? Math.floor((turn % 2.0944) / 2.0944 * 24) : 0;
  return once('rn' + kind + q, () => {
    if (kind === 'wind') {
      const blade = a => { const c = Math.cos(a), s = Math.sin(a), at = (r, w) => [c * r - s * w, 40 + s * r + c * w], b = [at(0.6, -0.6), at(4, -1.1), at(18, -0.2), at(18, 0.2), at(4, 0.6), at(0.6, 0.6)]; return loft(2.2, b, 2.5, b, '#f5f6f4', { end: '#f5f6f4' }); };
      return done([post(0, 0, 0, 0.6, 3.6, '#b9b5a8', { n: 10 }), post(0, 0, 0.6, 39, 1.5, '#e6e9e8', { r1: 0.8, n: 12 }), block(-3.4, 1.8, -1, 1, 38.8, 41.2, '#dde1e1', { bottom: true }), block(1.8, 2.8, -0.7, 0.7, 39.3, 40.7, '#cfd5d6', { bottom: true }), ...[0, 1, 2].map(i => blade(q / 24 * 2.0944 + i * 2.0944))], 8, 8, 58, { shadow: null });
    }
    if (kind === 'solar') { const p = []; for (let r = 0; r < 6; r++) { const l = -14 + r * 5; p.push(loft(-15.5, [[l, 2.6], [l + 3.2, 0.9], [l + 3.2, 0.75], [l, 2.45]], r === 5 ? 9 : 15.5, [[l, 2.6], [l + 3.2, 0.9], [l + 3.2, 0.75], [l, 2.45]], '#2c4a86', { end: '#9aa3a9' })); } p.push(block(11, 15.5, 11.5, 15.5, 0, 3.2, '#dfe2dc', { top: '#8d9499' })); return done(p, 33, 33, 3.4, { shadow: null }); }
    return done([block(-5.6, 5.6, -5.6, 5.6, 0, 0.3, '#bdb9ab'), ...[-4.2, 1].flatMap(l => [block(-4.4, 4.4, l, l + 3.2, 0.3, 3.4, '#eef1ee'), block(-4.42, 4.42, l - 0.02, l + 3.22, 0.5, 1, '#3f9a52')])], 11.2, 11.2, 3.5, { shadow: null });
  });
}
// Nástupiště nádraží (n polí podél kolejí, vedle jedné koleje) s přístřeškem a cedulí.
export function platformModel(n) {
  return once('ns' + n, () => {
    const L = n * TILE_M, l0 = 3.75, l1 = 5.9, b = block(-L / 2, L / 2, l0, l1, 0, 0.55, '#bdb8a8', { top: '#cbc5b2' }), p = [b]; mark(b, 'top', -L / 2, L / 2, l0 + 0.25, l0 + 0.45, '#f0ecd8');
    for (let i = 0; i < n; i++) { const a = -L / 2 + (i + 0.5) * TILE_M; if (i % 2 === 0) { [-3, 3].forEach(q => p.push(post(a + q, 5.1, 0.55, 3.4, 0.09, '#4b5a52', { fine: true }))); p.push(block(a - 3.8, a + 3.8, 4.1, 5.9, 3.4, 3.62, '#7a4b30', { bottom: '#5a3826', ta: [a - 3.7, a + 3.7], tl: [4.3, 5.8] }), block(a - 1.2, a + 1.2, 5.35, 5.75, 0.95, 1.05, '#8a5f3a', { fine: true, bottom: true })); } else p.push(...sign(a, 5.5, 3.1, 2.4)); }
    return done(p, L, 12, 3.7, { shadow: null, l0: l0 / TILE_M, l1: l1 / TILE_M });
  });
}
function sign(a, l, h, w) { const b = block(a - w / 2, a + w / 2, l - 0.05, l + 0.05, h - 0.75, h, '#f2c14e', { bottom: true }); mark(b, 'side', a - w * 0.36, a + w * 0.36, h - 0.5, h - 0.25, '#3a3a3e'); return [post(a, l, 0.3, h - 0.75, 0.06, '#d8d8d8', { fine: true }), b]; }
// Zastávka u silnice: označník, lavička a přístřešek.
export const stopModel = (pax, own = '') => once('st' + pax + own, () => { const p = [...(own ? ownSign(3.8, 4.4, own) : sign(3.8, 4.4, 3.0, 1.1)), block(-4, 4.6, 3.2, 5.6, 0, 0.18, '#b9b4a4')]; if (pax) { const w = block(-3, 1.2, 5.2, 5.3, 0.2, 2.3, '#9dbac6', { bottom: true }); p.push(w, block(-3.2, 1.4, 3.9, 5.5, 2.3, 2.45, own ? own.slice(1) : '#2e7d5b', { bottom: '#245f45' }), block(-2.4, 0.6, 4.7, 5.1, 0.55, 0.65, '#8a5f3a', { bottom: true })); } else p.push(block(-3, -1.4, 4, 5.4, 0.18, 1.2, '#a9834e'), block(-1, 0.4, 4.2, 5.4, 0.18, 0.95, '#94704a')); return done(p, 9, 12, 3, { shadow: null, l0: 3.2 / TILE_M, l1: 5.6 / TILE_M }); });
// Depo: hala s vraty na přední straně (vozidlo jí projíždí, zevnitř stěny nejsou vidět).
// Silniční depo: dílna se střechou a vraty dokořán, do které jde vjet. Vzadu ponk a nářadí, uprostřed montážní jáma.
// Stěny (míry v metrech) musí sedět s pevnými tvary v lab/world3d/walls.js.
// Dlouhá výtopna: cihlová hala přes tři pole (vlastní a dvě za ním), vrata otevřená, uvnitř kolej a montážní jámy, u boku komín, nádrž a vodní jeřáb.
const engineShed = col => {
  const c = '#9a4b36', trim = '#d8c7a8', steel = '#56636b', wood = '#7a5a38', A0 = -29.4, A1 = 4.6, p = [], add = (...q) => p.push(...q);
  add(block(A0, A0 + 0.5, -4.4, 4.4, 0, 6.4, c));
  for (const s of [-1, 1]) {
    const w = block(A0, A1, s > 0 ? 3.9 : -4.4, s > 0 ? 4.4 : -3.9, 0, 6.4, c), face = s > 0 ? 'right' : 'left';
    for (let i = 0; i < 8; i++) { const u = (i + 0.5) / 8; deco(w, face, u - 0.032, u + 0.032, 0.28, 0.74, trim); deco(w, face, u - 0.026, u + 0.026, 0.31, 0.72, '#5d8aa2'); deco(w, face, u - 0.032, u + 0.032, 0.68, 0.84, trim, { round: true }); deco(w, face, u - 0.002, u + 0.002, 0.31, 0.72, trim, { fine: true }); }
    add(w, block(4.2, A1, s > 0 ? 2.5 : -3.9, s > 0 ? 3.9 : -2.5, 0, 5.3, c));
    for (let i = 0; i <= 6; i++) { const a = A0 + i * (A1 - A0 - 0.5) / 6; add(block(a, a + 0.5, s > 0 ? 4.4 : -4.65, s > 0 ? 4.65 : -4.4, 0, 6.1, '#864030')); }   // opěrné pilíře
    add(block(A0 + 1, A1, s * 0.72 - 0.06, s * 0.72 + 0.06, 0, 0.14, '#6d6f73'));   // kolejnice až dozadu
  }
  add(block(4.2, A1, -3.9, 3.9, 5.3, 6.4, col || trim, { bottom: true }), block(A0, A1, -4.4, 4.4, 6.38, 6.42, '#8a8478', { bottom: true }));
  add(gable(A0 - 0.1, A1 + 0.1, -4.5, 4.5, 6.4, 2.4, '#4a3b36', c), block(A0 + 4, A1 - 4, -1.1, 1.1, 8.3, 9.2, trim), gable(A0 + 3.8, A1 - 3.8, -1.2, 1.2, 9.2, 0.7, '#3d312d', trim, 0.1));   // střecha s větrací nástavbou
  for (let a = A0 + 5; a < A1 - 5; a += 3) add(block(a, a + 1.6, -1.14, 1.14, 8.5, 9.0, '#5d8aa2'));
  for (const [a0, a1] of [[-25, -17], [-13, -5]]) add(block(a0, a1, -0.52, 0.52, 0.02, 0.06, '#14110f'), block(a0 - 0.15, a1 + 0.15, -1.1, -0.9, 0, 0.09, '#d0a020'), block(a0 - 0.15, a1 + 0.15, 0.9, 1.1, 0, 0.09, '#d0a020'));   // dvě montážní jámy
  for (const a of [-22, -10]) add(block(a, a + 2.6, -3.85, -3.1, 0.8, 0.95, wood), block(a, a + 0.2, -3.8, -3.2, 0, 0.8, steel), block(a + 2.4, a + 2.6, -3.8, -3.2, 0, 0.8, steel), block(a + 0.4, a + 0.9, -3.7, -3.3, 0.95, 1.25, '#2f6f9a'), block(a + 3.2, a + 4.6, 3.2, 3.85, 0, 1.8, '#b3271f'), post(a + 6, 3.4, 0, 1.0, 0.42, '#2f5f8a', { n: 10, top: '#1f4260' }));
  add(post(-27, 5.2, 0, 11.5, 0.6, '#8a4030', { n: 10 }), post(-27, 5.2, 11.5, 11.9, 0.72, '#3d312d', { n: 10, top: '#15110f' }));   // komín
  add(post(-15, 5.25, 0.5, 2.3, 0.75, '#7d858b', { n: 12, top: '#5a6066' }), block(-15.5, -14.5, 4.75, 5.75, 0, 0.5, '#3a3e42'));   // nádrž
  add(post(3.4, 5.2, 0, 4.2, 0.18, '#2f3438', { n: 8 }), block(3.2, 3.6, 3.2, 5.4, 4.0, 4.25, '#2f3438', { bottom: true }), block(3.3, 3.5, 3.2, 3.45, 3.3, 4.0, '#1c1c1e', { bottom: true }));   // vodní jeřáb
  return done(p, 59, 10.4, 11.9);
};
const workshop = col => {
  const c = '#a59c88', wood = '#7a5a38', steel = '#56636b', p = [], add = (...q) => p.push(...q);
  const back = block(-5.4, -4.9, -4.4, 4.4, 0, 4.4, c); [[-3.2, -2.6, '#b3271f'], [-2.3, -2.1, '#30363b'], [-1.8, -1.6, '#30363b'], [-1.3, -0.5, '#d0a020'], [0.6, 0.8, '#30363b'], [1.1, 1.3, '#c8ccd0'], [1.6, 2.6, '#2f6f9a']].forEach(([l0, l1, q]) => mark(back, 'front', l0, l1, 1.5, 2.5, q)); add(back);
  for (const s of [-1, 1]) { const w = block(-5.4, 4.6, s > 0 ? 3.9 : -4.4, s > 0 ? 4.4 : -3.9, 0, 4.4, c); [0.15, 0.45, 0.75].forEach(u => deco(w, s > 0 ? 'right' : 'left', u, u + 0.14, 0.45, 0.75, '#5d8aa2')); add(w, block(4.2, 4.6, s > 0 ? 3.0 : -3.9, s > 0 ? 3.9 : -3.0, 0, 3.8, c)); }
  add(block(4.2, 4.6, -3.9, 3.9, 3.8, 4.5, col || '#c9a227', { bottom: true }), gable(-5.5, 4.7, -4.5, 4.5, 4.4, 2.2, '#6a5a50', c), block(-5.4, 4.6, -4.4, 4.4, 4.38, 4.42, '#8a8478', { bottom: true }));   // střecha přes celou dílnu, zdola strop
  add(block(-2.6, 2.8, -0.55, 0.55, 0, 0.05, '#14110f'), block(-2.75, 2.95, -0.75, -0.55, 0, 0.09, '#d0a020'), block(-2.75, 2.95, 0.55, 0.75, 0, 0.09, '#d0a020'));   // montážní jáma se žlutým lemem
  add(block(-4.9, -4.0, -3.5, -0.9, 0.8, 0.95, wood), block(-4.9, -4.75, -3.45, -3.3, 0, 0.8, steel), block(-4.15, -4.0, -3.45, -3.3, 0, 0.8, steel), block(-4.9, -4.75, -1.1, -0.95, 0, 0.8, steel), block(-4.15, -4.0, -1.1, -0.95, 0, 0.8, steel), block(-4.4, -4.05, -1.6, -1.2, 0.95, 1.25, '#2f6f9a'), block(-4.6, -4.3, -3.0, -2.4, 0.95, 1.1, '#b3271f'));   // ponk se svěrákem a bednou
  add(block(-4.9, -4.2, 1.4, 3.2, 0, 1.9, '#b3271f'), block(-4.22, -4.18, 1.5, 3.1, 0.5, 0.58, '#d9d9d9'), block(-4.22, -4.18, 1.5, 3.1, 1.1, 1.18, '#d9d9d9'), block(-3.4, -0.9, 3.4, 3.9, 0, 0.7, steel), block(-3.4, -0.9, 3.4, 3.9, 1.3, 1.45, steel, { bottom: true }));   // skříň na nářadí a regál
  for (const z of [0, 0.28, 0.56]) add(post(0.6, 3.35, z, z + 0.24, 0.5, '#1c1c1e', { n: 10, top: '#3a3a3d' }));
  add(post(2.2, -3.35, 0, 1.0, 0.42, '#b3271f', { n: 10, top: '#7a1a14' }), post(3.2, -3.4, 0, 1.0, 0.42, '#2f5f8a', { n: 10, top: '#1f4260' }), block(-1.6, -0.4, -3.7, -3.0, 0, 0.45, '#d06a1e'), post(-1, -3.35, 0.45, 0.9, 0.1, '#30363b'));
  return done(p, 10.2, 9, 6.6);
};
export const depotModel = (rail, col, long) => once('dp' + rail + (col || '') + (long ? 'L' : ''), () => { if (!rail) return workshop(col); if (long) return engineShed(col); const c = rail ? '#9a4b36' : '#a59c88', b = block(-5.2, 4.6, -4.4, 4.4, 0, rail ? 5.4 : 4.4, c); mark(b, 'front', -2.4, 2.4, 0, rail ? 4.7 : 3.6, '#231e1b'); if (col) mark(b, 'front', -4.4, 4.4, rail ? 4.78 : 3.68, rail ? 5.3 : 4.3, col); windows(b, 1, 4, { v: 0.4, skip: s => s === 'front' }); return done([b, gable(-5.2, 4.6, -4.4, 4.4, rail ? 5.4 : 4.4, 2.6, rail ? '#4a3b36' : '#6a5a50', c)], 10.4, 9.4, 8); });
// Letiště: hangár, odbavovací budova, věž a větrný rukáv, rozmístění jako v pohledu shora (airart.js); [dx, dy, model, natočení]. Přední strana modelu (+a) míří po natočení o 90° na odbavovací plochu.
export const airportParts = big => once('air' + big, () => {
  const Q = Math.PI / 2, T = TILE_M, hang = (w, d, h, r, col, rf) => { const W = w * T / 2, D = d * T / 2, b = block(-D, D, -W, W, 0, h, col); mark(b, 'front', -W * 0.8, W * 0.8, 0, h * 0.86, '#2b3036'); [-0.4, 0, 0.4].forEach(l => mark(b, 'front', W * l - 0.06, W * l + 0.06, 0, h * 0.86, '#5a616b')); windows(b, 1, 4, { v: 0.35, skip: s => s === 'front' });
    const roof = [[-W - 0.3, h], [-W * 0.68, h + r * 0.7], [0, h + r], [W * 0.68, h + r * 0.7], [W + 0.3, h]]; return done([b, loft(-D - 0.2, roof, D + 0.2, roof, rf, { end: col })], 2 * D + 1, 2 * W + 1, h + r); };
  const sock = done([post(0, 0, 0, 7.3, 0.12, '#d9d9d9'), loft(0.1, [[-0.4, 6.4], [0.4, 6.4], [0.4, 7.2], [-0.4, 7.2]], 3.2, [[-0.18, 6.1], [0.18, 6.1], [0.18, 6.5], [-0.18, 6.5]], '#e05a2a')], 7, 1, 7.4);
  if (!big) {   // travnaté letiště: dřevěná budova s vyhlídkou
    const b = block(-3.6, 3.6, -8.1, 8.1, 0, 3.6, '#d9c9a3'), t = block(-1.8, 1.8, -2, 2, 6.2, 8.4, '#e6dcc0'); windows(b, 1, 6, { v: 0.46 }); mark(b, 'front', -0.8, 0.8, 0, 2.4, '#6a4a30'); ['left', 'right', 'front', 'back'].forEach(s => deco(t, s, 0.1, 0.9, 0.25, 0.85, '#5d8aa2'));
    const rf = [[-3.9, 3.6], [0, 6.4], [3.9, 3.6]], roof = loft(-8.4, rf, 8.4, rf, '#a3543c', { end: '#cbb990' });
    return [[1.02, 0.5, done([b], 7.4, 16.4, 3.6), Q], [1.02, 0.5, done([roof], 16.8, 7.8, 6.4)], [1.03, 0.51, done([t, block(-2.1, 2.1, -2.3, 2.3, 8.4, 8.7, '#8c4a36')], 4.2, 4.6, 8.7), Q], [3.42, 0.53, hang(1.0, 0.9, 4.6, 3, '#b7ab8e', '#8f5a42'), Q], [2.45, 0.5, sock]];
  }
  const b = block(-4.3, 4.3, -29.7, 29.7, 0, 7.4, '#dcd8cc', { top: '#8f959b' }), m = block(-4.8, 4.8, -8.1, 8.1, 7.4, 10.6, '#e9e5da', { top: '#7d838a' }); ['front', 'back'].forEach(s => { [[0.1, 0.38], [0.58, 0.9]].forEach(([z0, z1]) => { for (let i = 0; i < 18; i++) deco(b, s, 0.01 + i * 0.055, 0.052 + i * 0.055, z0, z1, i % 5 === 2 ? '#7fa9bf' : '#5b8aa6'); }); deco(b, s, 0, 1, 0.45, 0.5, '#c23a2e'); for (let i = 0; i < 4; i++) deco(m, s, 0.03 + i * 0.245, 0.24 + i * 0.245, 0.15, 0.85, '#6fa0ba'); });
  const t = block(-2.6, 2.6, -2.6, 2.6, 0, 15, '#e4e0d4'), c = block(-3.4, 3.4, -3.4, 3.4, 15.5, 18.3, '#e6e2d6', { ta: [-3.9, 3.9], tl: [-3.9, 3.9] }); windows(t, 4, 2, { v: 0.4 }); ['left', 'right', 'front', 'back'].forEach(s => { for (let i = 0; i < 4; i++) deco(c, s, 0.03 + i * 0.245, 0.25 + i * 0.245, 0.15, 0.9, '#5aa0c8'); });
  return [[2.78, 0.54, done([b, m], 10, 60, 10.6), Q], [5.84, 0.5, done([t, block(-3.7, 3.7, -3.7, 3.7, 15, 15.5, '#8d8f8c', { bottom: true }), c, block(-4.1, 4.1, -4.1, 4.1, 18.3, 18.9, '#c23a2e', { bottom: true }), post(0, 0, 18.9, 22.5, 0.08, '#c0392b', { fine: true })], 8, 8, 22)], [7.27, 0.52, hang(1.3, 0.92, 6, 4, '#b9bec3', '#7c868f'), Q], [6.35, 0.62, sock]];
});
// Heliport: hangár se dvěma vraty a kabina řízení (rozmístění jako v heliart.js).
export const heliportParts = () => once('heliport', () => { const T = TILE_M, D = 0.31 * T, W = 0.92 * T, b = block(-D, D, -W, W, 0, 5, '#d9d4c6', { top: '#8b9298' }), c = block(-0.2 * T, 0.2 * T, -0.21 * T, 0.21 * T, 5, 7.8, '#e9e5da', { top: '#c23a2e' });
  [-0.48, 0.48].forEach(q => mark(b, 'front', (q - 0.36) * T, (q + 0.36) * T, 0, 3.9, '#2b3036')); ['front', 'left', 'right', 'back'].forEach(s => deco(c, s, 0.06, 0.94, 0.3, 0.85, '#5b9ab8')); return [[1, 0.41, done([b, c], 2 * D, 2 * W, 7.8), Math.PI / 2]]; });
// Sídlo firmy (podoba podle hqKey v hqart.js): stejné hmoty jako kresba na mapě, znak firmy jako cedule na třech stranách a vlajka na žerdi. Souřadnice pozemku 0–24 m, střed 12.
export const hqModel = key => once('hq' + key, () => {
  const { lv, era: e, logo, color } = hqLook(key), p = [], ink = inkOn(color), SIDES = ['front', 'back', 'left', 'right'], glass = e > 1 ? '#6d9db6' : '#4f7080', at = (x, y, w, d, z, h, col, o) => { const b = block(x - 12, x + w - 12, y - 12, y + d - 12, z, z + h, col, o); p.push(b); return b; };
  // řady oken: pásy (mladší slohy) nebo jednotlivá okna
  const rows = (b, H, fl, n, z0 = 1.6, o = {}) => { for (let i = 0; i < n; i++) for (const s of SIDES) { const v0 = (z0 + i * fl) / H, v1 = Math.min(0.97, v0 + (o.h || 1.9) / H); if (e || o.band) { deco(b, s, 0.05, 0.95, v0, v1, glass); if (o.par) deco(b, s, 0.05, 0.95, v0 - 0.75 / H, v0 - 0.1 / H, o.par, { fine: true }); } else for (let k = 0; k < 4; k++) deco(b, s, 0.08 + k * 0.23, 0.22 + k * 0.23, v0, v1, GLASS); } };
  const wallGlass = (b, H, fl) => SIDES.forEach(s => { deco(b, s, 0.02, 0.98, 0.02, 0.97, glass); for (let z = fl; z < H; z += fl) deco(b, s, 0.02, 0.98, z / H, (z + 0.4) / H, '#4a6476', { lift: 0.05 }); });
  // cedule: podklad v barvě firmy a znak; u stěn front a left běží osa u proti směru čtení, proto se znak zrcadlí
  const sign = (b, s, W, H, w, h, zc) => { const u0 = 0.5 - w / W / 2, v0 = (zc - h / 2) / H, r = h * 0.84, ru = r / W, rv = r / H; deco(b, s, u0, u0 + w / W, v0, v0 + h / H, color, { lift: 0.1 }); const flip = s === 'front' || s === 'left'; logoBits(logo).forEach(([a, c, d, f]) => deco(b, s, 0.5 - ru / 2 + (flip ? 1 - c : a) * ru, 0.5 - ru / 2 + (flip ? 1 - a : c) * ru, zc / H - rv / 2 + d * rv, zc / H - rv / 2 + f * rv, ink, { fine: true, lift: 0.15 })); };
  const signs = (b, W, D, H, w, h, zc) => { sign(b, 'right', W, H, w, h, zc); sign(b, 'front', D, H, w, h, zc); sign(b, 'left', W, H, w, h, zc); }, door = (b, w, h, col = '#34505e') => mark(b, 'right', b.dim.a0 + (b.dim.a1 - b.dim.a0) / 2 - w / 2, b.dim.a0 + (b.dim.a1 - b.dim.a0) / 2 + w / 2, 0, h, col);
  let H;
  if (lv === 1) { H = 3.6; const w = ['#ddd2b8', '#e6e2d6', '#e6e2d6'][e], b = at(4, 5, 12, 8, 0, H, w, { top: '#8f8b82' }); windows(b, 1, 3, { v: 0.42 }); door(b, 1.7, 2.4, e ? '#4f6a5a' : '#6a4a30'); sign(b, 'right', 12, H, 2, 0.8, 3); if (e) p.push(block(-8.4, 4.4, -7.4, 1.4, H, H + 0.35, '#d5d1c4')); else p.push(gable(-8, 4, -7, 1, H, 3.6, '#a34a33', w, 0.6), block(0.6, 1.5, -5, -4.1, H + 1.5, H + 4.4, '#8f4a35')); }
  else if (lv === 2) { H = 7.6; const w = ['#c9a468', '#ddd2b8', '#e6e2d6'][e], b = at(3, 3.6, 16, 11, 0, H, w, { top: '#8f8b82' }); rows(b, H, 3.4, 2); door(b, 2.4, 3, e ? '#34505e' : '#5b4630'); if (e) p.push(block(-9.2, 7.2, -8.6, 2.8, H, H + 0.7, '#d5d1c4')); else p.push(block(-9.7, 7.7, -9.1, 3.3, H, H + 4.6, '#5f646b', { ta: [-4, 2], tl: [-3, -2.8] })); signs(b, 16, 11, H, 3.4, 1.1, 4.2); }
  else if (lv === 3) { H = 14.6; const w = ['#a4553c', '#ddd2b8', '#e6e2d6'][e], b = at(3, 3, 17, 13, 0, H, w, { top: '#6d6a64' }); rows(b, H, 3.4, 4); door(b, 3, 3.2); if (e) p.push(block(-9.2, 8.2, -9.2, 4.2, H, H + 0.6, '#d5d1c4'), block(-6, 0, -6, -1, H + 0.6, H + 2.6, '#b9b6ac')); else p.push(block(-9.7, 8.7, -9.7, 4.7, H, H + 3.4, '#7f4132', { ta: [-5, 4], tl: [-2.6, -2.4] })); signs(b, 17, 13, H, 5.6, 1.5, H - 1.3); }
  else if (lv === 4) { H = 23.6; const w = ['#c9a468', '#b3b0a6', '#e6e2d6'][e], b = at(3, 2.6, 15, 11, 0, H, w, { top: '#6d6a64' }), c = at(3, 13.6, 18, 5, 0, 4.4, e ? '#dcd9ce' : w, { top: '#6d6a64' }); if (e === 2) wallGlass(b, H, 3.2); else rows(b, H, 3.2, 7, 1.6, { par: e ? '#b0c5c1' : null }); mark(c, 'side', -8, 8, 1.2, 3.2, glass); mark(c, 'side', -9, 9, 3.7, 4.3, color); door(c, 4, 3); p.push(block(-9.2, 6.2, -9.6, 1.8, H, H + 0.6, '#cfcbbe'), block(-6, 1, -7, -2.4, H + 0.6, H + 2.6, '#b9b6ac')); signs(b, 15, 11, H, 5, 2.8, H - 2.2); }
  else { H = 41; const w = ['#a4553c', '#e6e2d6', '#e6e2d6'][e], q = at(2, 2, 20, 17.4, 0, 5.2, ['#a4553c', '#b3b0a6', '#e6e2d6'][e], { top: '#6d6a64' }), b = at(5, 4, 13, 12, 5.2, H - 5.2, w, { top: '#6d6a64' }), T = H - 5.2; SIDES.forEach(s => { deco(q, s, 0.05, 0.95, 0.25, 0.75, glass); deco(q, s, 0, 1, 0.83, 1, color); }); door(q, 4.4, 3.4); if (e === 2) wallGlass(b, T, 3.3); else rows(b, T, 3.3, 11, 1, { band: true, par: e ? '#7fa3ad' : '#c4bfb2' }); if (!e) SIDES.forEach(s => [0, 0.32, 0.63, 0.95].forEach(u => deco(b, s, u, u + 0.05, 0, 1, '#c4bfb2', { lift: 0.05 }))); signs(b, 13, 12, T, 5.8, 4.4, T - 3); p.push(block(-7.2, 6.2, -8.2, 4.2, H, H + 0.6, '#cfcbbe'), block(-4, 2, -5, 0, H + 0.6, H + 2.6, '#b9b6ac'), post(-1, -3, H + 2.6, H + 7.6, 0.12, '#8b9094')); }
  const [x, y, h] = [[19.4, 19.4, 9.5], [20.4, 20, 12], [21.4, 21.2, 14], [21.4, 21.6, 16], [21.6, 21.6, 18]][lv - 1], fw = 4.6 + lv * 0.4, fh = fw * 0.62, f = block(x - 12 - fw, x - 12.1, y - 12.05, y - 11.95, h - 0.3 - fh, h - 0.3, color, { bottom: true });
  sign(f, 'right', fw, fh, 0, fh * 0.8, fh / 2); sign(f, 'left', fw, fh, 0, fh * 0.8, fh / 2); p.push(post(x - 12, y - 12, 0, h, 0.12, '#e4e4de', { n: 6 }), f);
  return done(p, 22, 22, H + 3);
});
