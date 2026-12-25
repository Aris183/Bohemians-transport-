// Stavby, podle kterých se pozná konkrétní české město (seznam v src/sights.js, umístění src/cities.js). Souřadnice v metrech od středu stavby, a = dopředu, l = doprava, y = výška (viz shapes.js).
// Rozměry vycházejí z NAVRH-mista.md: do 20 m skutečnost, výšky nad 20 m stlačené. Jsou to odhady podle popisu, ne podle plánů. Drobnosti patří do s.fine, úzké sloupky a římsy si shapes.js do dálky vynechá sám.
import { LAY } from './tex.js';
import { clock, spike } from './shapes.js';

const { fac, got, arc, band, sheet } = LAY, STONE = LAY.stone, RED = '#a84f35', SLATE = '#59606a', COPPER = '#5f8f7a', GOLD = '#d8b04a', GLASS = '#39424c', CREAM = '#efe3c2';
// Hranolová věž na čtverci (střed a, l; w = půlka šířky) od y0 do y1. o: win = [vrstva, oken, podlaží], plain = hladká omítka místo kamene
const tower = (s, a, l, w, y0, y1, c, o = {}) => s.walls(a - w, a + w, l - w, l + w, y0, y1, c, { lay: o.plain ? LAY.plaster : STONE, f: o.win, s: o.win, b: o.win, t: 0, ta: o.ta || 0, top: o.top });
const slab = (s, a, l, w, y0, y1, c) => s.box(a - w, a + w, l - w, l + w, y0, y1, c);
const pyramid = (s, a, l, w, y, h, c, lay = sheet) => s.hip(a - w, a + w, l - w, l + w, y, h, 0, 'l', c, { ov: 0, lay });
const clocks = (s, a, l, w, y, r) => clock(s, a - w, a + w, l - w, l + w, y, r);
// Osmihranný nástavec, báň, lucerna a hrot. r = poloměr, k = výškové měřítko
const dome = (s, a, l, r, y, k, wall, c) => s.lathe(a, l, [[r, y, wall, LAY.plaster], [r, y + 3.4 * k, c], [r * 1.12, y + 3.6 * k], [r * 1.05, y + 5 * k], [r * 0.6, y + 6.8 * k], [r * 0.34, y + 7.3 * k, wall], [r * 0.34, y + 8.5 * k], [r * 0.44, y + 8.8 * k], [0.05, y + 12 * k]], 8, c, { lay: sheet });
// Vrchní díl zdi s obloukem: průchod mezi l0 a l1, oblouk začíná v ys, zeď končí v yt.
function archway(s, a0, a1, l0, l1, ys, yt, c, lay = STONE) {
  const m = (l0 + l1) / 2, r = (l1 - l0) / 2, n = 3, k = Math.min(r, yt - ys - 0.3), P = (g, t) => { const u = t / n * Math.PI / 2; return [m + g * r * Math.cos(u), ys + k * Math.sin(u)]; };
  for (const [a, q] of [[a1, 1], [a0, -1]]) for (const g of [-1, 1]) { for (let i = 0; i < n; i++) { const [x, y] = P(g, i), [z, w] = P(g, i + 1); s.face([[a, yt, m + g * r], [a, y, x], [a, w, z]], [q, 0, 0], c, lay); } s.face([[a, yt, m + g * r], [a, ys + k, m], [a, yt, m]], [q, 0, 0], c, lay); }
  s.fine(() => { for (const g of [-1, 1]) for (let i = 0; i < n; i++) { const [x, y] = P(g, i), [z, w] = P(g, i + 1); s.face([[a0, y, x], [a1, y, x], [a1, w, z], [a0, w, z]], [0, -1, -g * 0.3], '#6f6656'); } });
}
// Věž s průchodem v ose a: dvě nohy, oblouk a plná zeď nad ním (Zelená a Valdická brána).
const gateTower = (s, w, hole, ys, yt, y1, c, o) => { for (const g of [-1, 1]) s.walls(-w, w, g < 0 ? -w : hole, g < 0 ? -hole : w, 0, yt, c, { lay: STONE, t: 0 }); archway(s, -w, w, -hole, hole, ys, yt, c); tower(s, 0, 0, w, yt, y1, c, o); };
const statue = (s, a, l, y, h, c) => { s.box(a - 0.35, a + 0.35, l - 0.35, l + 0.35, y, y + h * 0.75, c); s.box(a - 0.2, a + 0.2, l - 0.2, l + 0.2, y + h * 0.75, y + h, c); };
const pipe = (s, p, q, w, c) => s.b.beam(p[0], p[1], p[2], q[0], q[1], q[2], w, c);

export const CITY3D = {
  // Ještěd: jediná hladká křivka od země až do špičky, v jejím širokém spodku dva prstence oken
  jested(s) {
    const c = '#cfd4d8', d = '#aeb4b9'; s.lathe(0, 0, [[11.2, -1.5, '#7c7f78', STONE], [10.6, 0.6, d], [9.2, 2, GLASS], [8.1, 3.5, c], [7, 5, GLASS], [6.3, 6.3, c], [5, 9, c], [3.9, 12.5, c], [3, 17, c], [2.25, 23, c], [1.7, 28, c], [1.25, 33, d], [1.4, 33.3, d], [0.5, 33.8, '#c8463a'], [0.42, 36.4, '#eceff0'], [0.34, 39, '#c8463a'], [0.05, 42.5]], 14, c, { lay: 0 });
    s.fine(() => { for (let i = 0; i < 14; i++) { const t = (i + 0.5) / 14 * 6.283, p = (r, y) => [Math.cos(t) * r, y, Math.sin(t) * r]; pipe(s, p(9.3, 2), p(8.2, 3.5), 0.14, c); pipe(s, p(7.1, 5), p(6.4, 6.3), 0.12, c); } for (const y of [10.5, 14.5, 20]) for (let i = 0; i < 4; i++) { const t = i * 1.571 + y, r = y < 12 ? 4.5 : y < 16 ? 3.45 : 2.65; s.box(Math.cos(t) * r - 0.25, Math.cos(t) * r + 0.25, Math.sin(t) * r - 0.25, Math.sin(t) * r + 0.25, y, y + 0.5, GLASS); } s.box(-0.3, 0.3, -0.3, 0.3, 42.2, 42.8, '#ff4a38'); s.box(9.4, 11.6, -2, 2, 0, 2.3, d); s.rect('f', -1.2, 1.2, 0, 2, 11.6, GLASS); });
  },
  // Kopec, než se na něm začalo stavět: dřevěná vyhlídka s lavičkou
  vyhlidka(s) {
    const w = '#7a5a3c'; for (const a of [-1.6, 1.6]) for (const l of [-1.6, 1.6]) pipe(s, [a * 1.25, 0, l * 1.25], [a * 0.9, 7.6, l * 0.9], 0.3, w); s.box(-2.3, 2.3, -2.3, 2.3, 5, 5.3, '#8f6d48'); s.hip(-1.8, 1.8, -1.8, 1.8, 7.6, 1.7, 0, 'l', '#6a5844', { ov: 0.7 });
    s.fine(() => { for (const g of [-2.2, 2.2]) { pipe(s, [g, 6.2, -2.2], [g, 6.2, 2.2], 0.12, w); pipe(s, [-2.2, 6.2, g], [2.2, 6.2, g], 0.12, w); } for (const l of [-0.5, 0.5]) pipe(s, [5, 0, l], [2.1, 5.2, l], 0.12, w); for (let i = 1; i < 9; i++) pipe(s, [5 - 2.9 * i / 9, 5.2 * i / 9, -0.5], [5 - 2.9 * i / 9, 5.2 * i / 9, 0.5], 0.1, w); s.box(6.6, 7.2, -6, -3.6, 0.4, 0.55, w); }); for (const [a, l, r] of [[-7, 6, 1.8], [-8.5, 3.4, 1.1], [7.4, 7.6, 1.4]]) s.lathe(a, l, [[r, -0.5], [r * 0.8, r * 0.6], [0.02, r * 0.9]], 5, '#85857c', { lay: STONE, turn: r });
  },
  // Dolní Vítkovice: dvě vysoké pece se šikmými mosty a ohříváky, vedle plynojem. v = 1: huť pracuje
  vitkovice(s, v) {
    const rust = '#7a4a38', steel = '#565b60', dark = '#4a3a34';
    for (const l of [-9, 2]) {
      s.lathe(0, l, [[4.4, 0, dark], [4.4, 3.6, rust], [3.3, 5, rust], [4.1, 11, rust], [2.9, 19.5, steel], [3.4, 19.6, steel], [3.4, 21, rust], [2, 24.6, steel], [2, 26.6, steel], [0.05, 27.4]], 10, rust, { lay: sheet });
      for (const a of [-4.4, 4.4]) for (const k of [-4.4, 4.4]) pipe(s, [a, 0, l + k], [a * 0.72, 25.4, l + k * 0.72], 0.6, steel); for (const y of [8, 14.5, 20.5]) { const w = 4.9 - y * 0.055; for (const g of [-1, 1]) { s.box(g > 0 ? 3 : -w, g > 0 ? w : -3, l - w, l + w, y, y + 0.35, steel); s.box(-3, 3, g > 0 ? l + 3 : l - w, g > 0 ? l + w : l - 3, y, y + 0.35, steel); } }
      for (const g of [-1.5, 1.5]) pipe(s, [0, 26, l + g], [0, 32.5, l + g * 0.5], 0.95, rust); pipe(s, [0, 32, l], [7.2, 15.5, l + 3.2], 1.25, rust); s.lathe(7.4, l + 3.4, [[0.6, 4.4], [2, 7], [2, 13], [0.7, 15.8], [0.05, 16]], 8, steel, { lay: sheet }); for (const k of [-1.3, 1.3]) pipe(s, [7.4 + k, 0, l + 3.4 + k], [7.4 + k, 8, l + 3.4 + k], 0.3, dark);
      pipe(s, [6.2, 0.5, l - 13], [1.2, 28.6, l - 0.6], 2, steel); for (const t of [0.35, 0.7]) pipe(s, [6.2 - 5 * t, 0, l - 13 + 12.4 * t], [6.2 - 5 * t, 28 * t, l - 13 + 12.4 * t], 0.5, dark);
      for (const k of [-3.9, 0, 3.9]) s.lathe(-8.9, l + k, [[1.8, 0], [1.8, 18.6], [1.4, 20], [0.05, 20.8]], 8, k ? '#6d5349' : rust, { lay: sheet }); pipe(s, [-6.4, 17, l - 4.6], [-6.4, 17, l + 4.6], 0.8, steel); pipe(s, [-6.4, 6.4, l], [-3.4, 5.4, l], 0.8, rust);
      if (v) { s.rect('f', l - 1.1, l + 1.1, 0.4, 2.6, 4.3, '#ff7a2a'); s.box(4.4, 9.6, l - 0.5, l + 0.5, 0.05, 0.3, '#ff9a3a'); }
      s.fine(() => { for (const y of [8.35, 14.85, 20.85]) { const w = 4.9 - y * 0.055; for (const g of [-w, w]) { pipe(s, [g, y + 1, l - w], [g, y + 1, l + w], 0.08, '#c9a24a'); pipe(s, [-w, y + 1, l + g], [w, y + 1, l + g], 0.08, '#c9a24a'); } } for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; pipe(s, [6.2 - 5 * t + 1.1, 0.5 + 28 * t, l - 13 + 12.4 * t - 1], [6.2 - 5 * t + 1.1, 0.5 + 28 * t, l - 13 + 12.4 * t + 1], 0.12, dark); } });
    }
    s.lathe(-9.5, -21.5, [[1.7, 0], [1.1, 34, '#c9c0b4'], [1.15, 36], [0.7, 36.05], [0.02, 36]], 8, '#96523f', { lay: LAY.brick }); s.walls(3.5, 11, -23, -16.5, 0, 6, '#8f5442', { lay: LAY.brick, f: [arc, 3, 1, '#a87a64'], t: 0 }); s.gable(3.5, 11, -23, -16.5, 6, 2.2, 'l', '#4f4a48', '#8f5442', { wl: LAY.brick, wt: 0, ov: 0.2 });
    const g = 15.2, p = '#8f9498'; s.lathe(0, g, [[8.4, 0], [8.4, 11.2, '#7d8286'], [5.6, 13, '#7d8286'], [0.05, 13.8]], 16, p, { lay: sheet }); for (let i = 0; i < 8; i++) { const t = i / 8 * 6.283; pipe(s, [Math.cos(t) * 8.6, 0, g + Math.sin(t) * 8.6], [Math.cos(t) * 8.6, 12, g + Math.sin(t) * 8.6], 0.35, steel); } s.fine(() => { for (const y of [4, 8]) s.lathe(0, g, [[8.55, y], [8.55, y + 0.25]], 16, steel, { lay: 0 }); });
  },
  // Chrám sv. Barbory: tři stanové střechy za sebou a věnec opěrných oblouků
  barbora(s) {
    const c = '#b9a987', r = '#4f5660'; s.walls(-8.6, 8.6, -14, 11, 0, 7.6, c, { f: [got, 6, 1], b: [got, 6, 1], lay: STONE, t: 0 }); for (const k of [1, -1]) s.face([[k * 8.8, 7.4, -14.2], [k * 8.8, 7.4, 11.2], [k * 5.8, 9.4, 11.2], [k * 5.8, 9.4, -14.2]], [k * 0.5, 1, 0], r, sheet);
    s.walls(-5.8, 5.8, -14, 11, 7.6, 14.6, c, { f: [got, 6, 1], b: [got, 6, 1], lay: STONE, t: 0 }); s.lathe(0, 11, [[5.8, 0], [5.8, 14.6, r, sheet], [0.05, 20.5, r]], 8, c, { win: [got, 8, 2] }); s.lathe(0, 11, [[8.4, 0], [8.4, 5, r, sheet], [5.8, 7, r, sheet]], 8, c, { win: [got, 8, 1] });
    [[-14.2, -5.8, 13.4], [-5.8, 2.8, 16.6], [2.8, 11.2, 13.4]].forEach(([l0, l1, h]) => { const y = 14.6, q = h * 0.42; s.walls(-6.3, 6.3, l0, l1, y, y + q, r, { lay: sheet, t: 0, ta: 3.7, tl: 2.4 }); s.hip(-2.6, 2.6, l0 + 2.4, l1 - 2.4, y + q, h - q, 0.9, 'l', r, { ov: 0, lay: sheet }); s.fine(() => { for (const g of [-0.45, 0.45]) pipe(s, [0, y + h - 0.4, (l0 + l1) / 2 + g], [0, y + h + 1.6, (l0 + l1) / 2 + g], 0.12, GOLD); }); });
    for (let i = 0; i < 6; i++) { const l = -12.6 + i * 4.5; for (const k of [1, -1]) { s.box(k > 0 ? 8.6 : -10.6, k > 0 ? 10.6 : -8.6, l - 0.5, l + 0.5, 0, 10, c, { lay: STONE }); spike(s, k * 9.7, l, 0.75, 10, 3.8, c); pipe(s, [k * 9.4, 9.8, l], [k * 5.8, 13.6, l], 0.7, c); spike(s, k * 5.9, l, 0.5, 14, 2.8, c); } }
    s.fine(() => { s.rect('q', -1.3, 1.3, 0, 3.6, -14, '#4a3626'); s.disc('q', 0, 10.6, 1.7, -14, '#5c6a72', 12); }); for (const a of [-5.6, 5.6]) spike(s, a, -14, 0.9, 13.6, 5.4, c);
  },
  // Petrov: dvě stejné úzké věže s vysokými jehlany
  petrov(s) {
    const c = '#8d8578', r = '#3a3f45'; s.walls(-16.6, 16.8, -11, 11, -3, 0.9, '#9b917f', { lay: STONE, t: 0, ta: 0.6, top: '#9a9a78', topLay: LAY.gravel });
    s.walls(-11, 8, -5.6, 5.6, 0.9, 14.4, c, { s: [got, 5, 1], lay: STONE, t: 0 }); s.gable(-11, 8, -5.6, 5.6, 14.4, 8.4, 'a', r, c, { wl: STONE, wt: 0, lay: sheet }); s.walls(-9, 7, -8.6, 8.6, 0.9, 7.4, c, { s: [got, 5, 1], lay: STONE, t: 0 }); for (const k of [1, -1]) s.face([[-9.2, 7.2, k * 8.8], [7.2, 7.2, k * 8.8], [7.2, 9.6, k * 5.6], [-9.2, 9.6, k * 5.6]], [0, 1, k * 0.6], r, sheet);
    s.walls(-9.5, -4.5, -9.4, 9.4, 0.9, 13.4, c, { s: [got, 1, 1], f: [STONE, 1, 1], lay: STONE, t: 0 }); s.gable(-9.5, -4.5, -9.4, 9.4, 13.4, 5, 'l', r, c, { wl: STONE, wt: 0, lay: sheet }); s.lathe(-11, 0, [[5.4, 0.9], [5.4, 13.6, r, sheet], [0.05, 20.6, r]], 8, c, { win: [got, 8, 1] }); for (const k of [1, -1]) for (let i = 0; i < 4; i++) { const a = -2.8 + i * 3.1; s.box(a - 0.4, a + 0.4, k > 0 ? 8.6 : -9.7, k > 0 ? 9.7 : -8.6, 0.9, 6.6, c); }
    for (const l of [-4.1, 4.1]) { tower(s, 10.2, l, 2.5, 0.9, 25, c, { win: [got, 1, 4] }); slab(s, 10.2, l, 2.75, 24.4, 25, '#a0978a'); pyramid(s, 10.2, l, 2.35, 25, 15.5, r); for (const i of [-2.1, 2.1]) for (const j of [-2.1, 2.1]) spike(s, 10.2 + i, l + j, 0.7, 24.8, 5.6, r); }
    s.walls(9, 12, -1.6, 1.6, 0.9, 13, c, { f: [got, 1, 2], lay: STONE, t: 0 }); s.plate(12, 0, [[1.6, 13], [0, 16.4]], c); spike(s, -5.6, 0, 0.8, 21.6, 8, r); s.fine(() => { s.rect('f', -1, 1, 0.9, 4, 12, '#4a3626'); for (const l of [-4.1, 4.1]) s.cross(10.2, l, 40.2, 1.5); s.box(12.4, 15.4, -1.6, 1.6, 0.9, 1.2, '#a89f8c'); });
  },
  // Sloup Nejsvětější Trojice: kaple dole, tři stupně soch, zlaté sousoší
  trojice(s) {
    const c = '#b3a78e', d = '#c6bba2'; s.lathe(0, 0, [[5.7, 0, '#9d927b'], [5.7, 0.5, '#9d927b'], [5, 0.5, '#a89d86'], [5, 1, '#a89d86'], [4.3, 1, c], [4.1, 5.6, d], [4.6, 5.9, d], [4.6, 6.6, c], [3, 6.8, c], [2.7, 10.4, d], [3.1, 10.7, d], [3.1, 11.2, c], [1.7, 11.4, c], [1.3, 14.6, d], [1.6, 14.9, d], [1, 15.3, c], [0.75, 20.4, d], [1.25, 20.9, d], [1.25, 21.4, d], [0.02, 21.4]], 9, c, { lay: 0 });
    s.lathe(0, 0, [[0.9, 21.4], [0.75, 22.6], [1.25, 23], [0.7, 24.4], [0.05, 25.6]], 6, GOLD, { lay: 0 }); [[4.4, 6.6, 2.2], [3, 11.2, 2.1], [4.95, 1, 2.2]].forEach(([r, y, h], j) => { for (let i = 0; i < 6; i++) { const t = (i + (j ? 0.5 : 0.25)) / 6 * 6.283, put = () => statue(s, Math.cos(t) * r * 0.93, Math.sin(t) * r * 0.93, y, h, '#d6ccb4'); j === 2 ? s.fine(put) : put(); } });
    s.fine(() => { s.lathe(0, 0, [[1.5, 23.6], [1.7, 23.8]], 9, GOLD, { lay: 0 }); s.rect('f', -0.7, 0.7, 1, 3.6, 4.25, '#4a4038'); });
  },
  // Brána Prazdroje: dva stejné průjezdy a štít, za nimi dvůr s vodárenskou věží
  prazdroj(s) {
    const c = '#d2bd8c', d = '#e0cfa4', b = '#a8644a'; for (const l of [-4.9, 0, 4.9]) { s.walls(7.4, 10.6, l - 0.95, l + 0.95, 0, 7.2, c, { lay: STONE, t: 0 }); s.box(7.1, 10.9, l - 1.15, l + 1.15, 0, 0.9, '#b8a475'); } for (const g of [-1, 1]) archway(s, 7.5, 10.5, g < 0 ? -3.95 : 0.95, g < 0 ? -0.95 : 3.95, 4.1, 7.2, c);
    s.box(7.1, 10.9, -5.9, 5.9, 7.2, 8, d); s.box(7.6, 10.4, -5.6, 5.6, 8, 8.7, c); s.plate(10.3, 0, [[2.8, 8.7], [2.8, 9.8], [1.7, 10.2], [1.4, 11.2], [0, 12]], d, 1); for (const l of [-4.9, 4.9]) s.lathe(9, l, [[0.7, 8.7], [0.6, 10], [0.05, 11]], 6, d, { lay: 0 });
    s.fine(() => { s.rect('f', -5, 5, 7.36, 7.86, 10.9, '#4a3a2a'); s.disc('f', 0, 9.8, 0.6, 10.3, GOLD); for (const l of [-4.9, 0, 4.9]) { s.rect('f', l - 0.5, l + 0.5, 3.2, 5.6, 10.6, '#b8a475'); pipe(s, [10.6, 4.4, l], [11.4, 4.6, l], 0.12, '#33302c'); s.box(11.1, 11.6, l - 0.25, l + 0.25, 3.8, 4.6, '#f3e6b8'); } });
    tower(s, -7.6, 2.6, 2.8, 0, 19, '#c9b48a', { win: [arc, 1, 5], plain: true }); s.box(-10.8, -4.4, -0.6, 5.8, 19, 19.7, d); s.walls(-10.4, -4.8, -0.2, 5.4, 19.7, 23, '#a08a68', { lay: LAY.wood, f: [fac, 2, 1], s: [fac, 2, 1], b: [fac, 2, 1], t: 0 }); pyramid(s, -7.6, 2.6, 3.2, 23, 7.4, SLATE);
    s.walls(-11.2, 2.5, -5.8, -1.6, 0, 7, b, { lay: LAY.brick, s: [arc, 5, 1, '#bd8468'], f: [fac, 1, 2, '#bd8468'], b: [fac, 1, 2, '#bd8468'], t: 0 }); s.gable(-11.2, 2.5, -5.8, -1.6, 7, 2.4, 'a', '#6b4038', b, { wl: LAY.brick, wt: 0, ov: 0.2 }); s.lathe(-9, -3.7, [[0.8, 7], [0.6, 17]], 6, '#96523f', { lay: LAY.brick }); s.fine(() => { for (const [a, l] of [[3.6, 3.6], [3.6, 4.7], [2.5, 4.2]]) s.lathe(a, l, [[0.42, 0], [0.55, 0.55], [0.42, 1.1], [0.02, 1.1, '#9a7248']], 7, '#7a5232', { lay: 0 }); });
  },
  // Černá věž: štíhlý tmavý hranol s ochozem a nízkou bání
  cernavez(s) {
    const c = '#6e6a63'; slab(s, 0, 0, 4.1, 0, 1.4, '#5f5b55'); tower(s, 0, 0, 3.5, 1.4, 23.6, c, { win: [got, 1, 3] }); for (const y of [9, 16.4]) slab(s, 0, 0, 3.7, y, y + 0.4, '#837e75'); slab(s, 0, 0, 4.4, 23.6, 24.4, '#857f75'); clocks(s, 0, 0, 3.5, 21.6, 1.35); dome(s, 0, 0, 2.9, 24.4, 1.1, '#8a857b', COPPER);
    s.fine(() => { for (const g of [-4.3, 4.3]) { pipe(s, [g, 25.4, -4.3], [g, 25.4, 4.3], 0.12, '#3f3d3a'); pipe(s, [-4.3, 25.4, g], [4.3, 25.4, g], 0.12, '#3f3d3a'); } }); s.door(0, 4.1, 1.5, 2.8); s.walls(-5.4, -3.5, -4.6, 4.6, 0, 4.2, CREAM, { b: [fac, 3, 1] }); s.face([[-5.7, 4, -4.8], [-5.7, 4, 4.8], [-3.5, 6, 4.8], [-3.5, 6, -4.8]], [-0.5, 1, 0], RED, LAY.roof);
  },
  // Bílá věž a za ní cihlový chrám sv. Ducha se dvěma úzkými věžemi
  bilavez(s) {
    const c = '#d9d2c0', o = '#c4bba5', b = '#a55c44', r = '#4f5660'; tower(s, 5.4, -6.4, 4.3, 0, 26, c, { win: [got, 1, 5] }); for (const y of [0, 5.2, 10.4, 15.6, 20.8]) slab(s, 5.4, -6.4, y ? 4.55 : 4.7, y, y + (y ? 0.45 : 1.2), o); slab(s, 5.4, -6.4, 5, 26, 26.9, o); clocks(s, 5.4, -6.4, 4.3, 23.8, 1.4); s.lathe(5.4, -6.4, [[3, 26.9, c, got], [3, 31, r], [3.6, 31.3], [3.7, 33], [2.4, 34.6], [1.1, 35.4, c], [1.1, 36.8], [1.4, 37.1], [0.05, 40.5]], 8, r, { lay: sheet }); s.door(-6.4, 10.1, 1.8, 3.4);
    s.walls(-9, 7, 1, 11, 0, 11.6, b, { s: [got, 5, 1, '#b87058'], lay: LAY.brick, t: 0 }); s.gable(-9, 7, 1, 11, 11.6, 7.6, 'a', r, b, { wl: LAY.brick, wt: 0, lay: sheet }); s.lathe(-7.4, 6, [[4.2, 0], [4.2, 11, r, sheet], [0.05, 16.5, r]], 8, b, { win: [got, 8, 1], lay: LAY.brick }); for (const l of [2.2, 9.8]) { tower(s, 7.9, l, 1.7, 0, 23, b, { win: [got, 1, 4] }); pyramid(s, 7.9, l, 1.75, 23, 7.5, r); } for (const a of [-6.4, -2.6, 1.2, 5]) for (const [l, k] of [[1, -1], [11, 1]]) s.box(a - 0.35, a + 0.35, k > 0 ? l : l - 0.8, k > 0 ? l + 0.8 : l, 0, 8.6, b); s.door(6, 7.1, 2, 3.8); s.fine(() => { s.disc('f', 6, 9, 1.5, 7, '#5c6a72', 12); for (const l of [2.2, 9.8]) s.cross(7.9, l, 30.3, 1.3); });
  },
  // Zelená brána: strmá zelená střecha se zářezem a čtyřmi věžičkami, vpředu nízká brána
  zelena(s) {
    const c = '#d8c9a0', g = '#5f9a80'; gateTower(s, 4, 1.7, 3.2, 5.6, 18, c, { win: [got, 1, 2], plain: true }); slab(s, 0, 0, 4.3, 11.4, 11.8, '#bfae84'); slab(s, 0, 0, 4.4, 17.6, 18.2, '#bfae84'); clocks(s, 0, 0, 4, 15.4, 1.3); tower(s, 0, 0, 3.9, 18.2, 24.6, g, { plain: true, ta: 1.9 }); slab(s, 0, 0, 2.25, 24.6, 25.1, '#4d8069'); tower(s, 0, 0, 1.6, 25.1, 26.3, '#e6dcc0'); pyramid(s, 0, 0, 1.95, 26.3, 7, g); for (const a of [-3.8, 3.8]) for (const l of [-3.8, 3.8]) s.lathe(a, l, [[0.95, 15.6, c], [0.95, 20.4], [1.15, 20.4], [0.05, 26]], 6, g, { lay: 0 });
    for (const k of [-1, 1]) s.walls(4, 5.7, k < 0 ? -5 : 1.7, k < 0 ? -1.7 : 5, 0, 5.6, c, { lay: STONE, t: 0 }); archway(s, 4.05, 5.7, -1.7, 1.7, 3.2, 5.6, c); s.box(4, 5.9, -5.2, 5.2, 5.6, 6, '#bfae84'); s.plate(5.6, 0, [[4.8, 6], [4.4, 7], [2, 7.4], [1.4, 8.6], [0, 9.4]], c, 0.6); s.fine(() => { s.rect('f', -0.9, 0.9, 6.1, 7.7, 5.6, GOLD); for (const l of [-3.4, 3.4]) s.rect('f', l - 0.7, l + 0.7, 1.4, 3.8, 5.7, '#b7a67c'); });
  },
  // Valdická brána: dole pískovec, dřevěný ochoz, nad ním užší omítnuté patro
  valdicka(s) {
    const c = '#bfa877', p = '#dccb9f', r = '#4f5660'; gateTower(s, 4, 1.8, 3.4, 6, 19.6, c, { win: [got, 1, 3] }); slab(s, 0, 0, 4.2, 6.4, 6.8, '#a8925f'); for (const k of [-4.7, 4.7]) { pipe(s, [k, 21.2, -4.7], [k, 21.2, 4.7], 0.22, '#5e4630'); pipe(s, [-4.7, 21.2, k], [4.7, 21.2, k], 0.22, '#5e4630'); } slab(s, 0, 0, 4.9, 19.6, 20.1, '#6f5438'); tower(s, 0, 0, 3, 20.1, 24.4, p, { win: [fac, 2, 1], plain: true }); clocks(s, 0, 0, 3, 23, 0.9); slab(s, 0, 0, 3.3, 24.4, 24.8, '#efe6cc'); s.lathe(0, 0, [[4.2, 24.8], [2.2, 27.2], [1, 28, p], [1, 29.6], [1.3, 29.8], [0.05, 33.4]], 8, r, { lay: sheet });
    s.fine(() => { for (const k of [-4.6, 4.6]) for (const j of [-4.6, 0, 4.6]) { pipe(s, [k, 20.1, j], [k, 21.2, j], 0.12, '#5e4630'); pipe(s, [j, 20.1, k], [j, 21.2, k], 0.12, '#5e4630'); } for (const k of [-4, 4]) for (const j of [-3, 0, 3]) { pipe(s, [k, 18.4, j], [k * 1.2, 19.6, j], 0.2, '#5e4630'); pipe(s, [j, 18.4, k], [j, 19.6, k * 1.2], 0.2, '#5e4630'); } });
  },
  // Správní budova firmy Baťa: betonová mřížka, cihelné parapety a pásy oken
  bata21(s) {
    const o = '#d3cdbf', c = '#b9634a', H = 34; s.walls(-4.6, 4.2, -17.4, 11.6, 2.4, H, c, { f: [band, 15, 15], b: [band, 15, 15], s: [band, 4, 15], t: 0, top: '#9b968c' }); s.walls(-4.2, 3.8, -17, 11.4, 0, 2.4, '#5b6b76', { lay: 0, t: 0 }); for (const y of [2.2, H]) s.box(-4.9, 4.5, -17.7, 11.8, y, y + 0.7, o); for (let i = 0; i < 6; i++) { const l = -17.2 + i * 5.72; for (const a of [-4.75, 4.35]) s.box(a - 0.25, a + 0.25, l - 0.35, l + 0.35, 0, H, o); }
    s.walls(-3.6, 4.8, 11.6, 17.4, 0, 37.4, o, { f: [fac, 1, 16], lay: LAY.plaster, t: 0, top: '#9b968c' }); s.rect('f', 12.6, 13.6, 3, 36, 4.8, GLASS); s.walls(-3, 2, -8, 3, H + 0.7, H + 3.6, o, { f: [band, 5, 1], b: [band, 5, 1], t: 0, top: '#8b877e' });
    s.fine(() => { s.box(4.4, 6, -6, 0.4, 2.9, 3.2, o); for (const l of [-15, -11, 5, 9]) s.box(4.9, 5.7, l - 1.2, l + 1.2, 0, 0.7, '#5f8a48'); for (const l of [-17.4, -10, 4, 11.4]) pipe(s, [4.3, H + 1.6, l], [-4.7, H + 1.6, l], 0.08, '#e8e4d8'); });
  },
  // Mlýnská kolonáda: dvě řady sloupů, vyvýšený střed a sochy na atice; vpravo pramen
  mlynska(s) {
    const c = '#cfc3a4', d = '#bdb08f', L0 = -22.4, L1 = 15.6; s.box(-5, 5, L0, L1, 0, 0.9, d); s.box(5, 5.7, L0 + 1, L1 - 1, 0, 0.45, d); s.walls(-4.6, -3.4, L0 + 0.6, L1 - 0.6, 0.9, 7, '#a39878', { f: [arc, 12, 1], b: [fac, 12, 1], t: 0 });
    const n = 16; for (let i = 0; i < n; i++) { const l = L0 + 1 + i * (L1 - L0 - 2) / (n - 1); for (const a of [4.1, 0.9]) s.lathe(a, l, [[0.42, 0.9], [0.34, 7]], 6, a > 2 ? '#ddd3b8' : c, { lay: 0 }); } s.box(-5, 5, L0, L1, 7, 8, c); s.box(-5.2, 5.3, L0 - 0.2, L1 + 0.2, 8, 8.3, '#e0d7bf'); s.face([[-4.8, 7, L0 + 0.2], [4.8, 7, L0 + 0.2], [4.8, 7, L1 - 0.2], [-4.8, 7, L1 - 0.2]], [0, -1, 0], '#6f6650'); s.box(-4, 4.7, -8.4, 1.6, 8.3, 10, c); s.box(-4.2, 4.9, -8.6, 1.8, 10, 10.3, '#e0d7bf');
    for (let i = 0; i < 8; i++) statue(s, 4.6, i < 4 ? -21 + i * 3.6 : 3.2 + (i - 4) * 3.6, 8.3, 2, '#b8ab8b'); s.fine(() => { for (const [l0, l1] of [[L0, -8.6], [1.8, L1]]) { s.box(4.9, 5.1, l0, l1, 9.1, 9.25, d); for (let l = l0 + 0.6; l < l1; l += 1.2) s.box(4.9, 5.1, l - 0.12, l + 0.12, 8.3, 9.1, d); } });
    s.lathe(1.5, 20.5, [[2.9, 0], [2.9, 0.7], [2.4, 0.7], [2.4, 0.4], [0.02, 0.45, '#7fa7b0']], 8, d, { lay: 0 }); s.lathe(1.5, 20.5, [[0.28, 0.4], [0.2, 5], [0.55, 6.4], [0.05, 7]], 5, '#e6eef0', { lay: 0 });
  },
  // Špalíček: dva bloky úzkých hrázděných domů, mezi nimi ulička
  spalicek(s) {
    const col = [CREAM, '#9fb08a', '#d9b26a', '#e6cf9c', '#c98f6a', CREAM, '#d9b26a', '#b7c0a0'], hgt = [8.4, 10, 7.6, 9.2, 9.4, 7.8, 10.2, 8.6], w = 2.85, T = '#5b4030';
    for (let i = 0; i < 8; i++) { const k = i < 4 ? 1 : -1, l = -5.7 + (i % 4) * w, a = (x, y) => k > 0 ? [x, y] : [-y, -x], h = hgt[i], [a0, a1] = a(0.6, 5), [b0, b1] = a(0.6, 5.5), f = k > 0 ? 'f' : 'b', at = k * 5.5;
      s.walls(a0, a1, l, l + w, 0, 3, '#cfc3a4', { [f]: [arc, 1, 1], s: [fac, 2, 1], t: 0, skip: k > 0 ? 'b' : 'f' }); s.walls(b0, b1, l, l + w, 3, h, col[i], { [f]: [fac, 2, 2], s: [fac, 2, 2], t: 0 }); s.gable(b0, b1, l, l + w, h, 3.8, 'a', i % 3 ? RED : '#8a4a38', col[i], { wt: 0, ov: 0.05, og: 0.15 }); s.face([[at, 3, l], [at, 3, l + w], [k * 5, 3, l + w], [k * 5, 3, l]], [0, -1, 0], T);
      s.fine(() => { for (const y of [3, (h + 3) / 2, h - 0.12]) s.rect(f, l, l + w, y, y + 0.2, at, T); for (const x of [l, l + w / 2 - 0.09, l + w - 0.18]) s.rect(f, x, x + 0.18, 3, h, at, T); s.rect(f, l + w / 2 - 0.35, l + w / 2 + 0.35, h + 0.9, h + 1.8, at, '#4a4f55'); for (const g of [-1, 1]) s.b.beam(at + k * 0.06, h, l + w / 2 + g * w * 0.42, at + k * 0.06, h + 3.3, l + w / 2 + g * 0.1, 0.16, T); }); }
  },
  // Trúba: kulatá věž z lomového kamene na skále, kuželová šindelová střecha
  truba(s) {
    const c = '#b5a98f', r = '#6a5844'; s.lathe(0, 0, [[6.6, -3], [5.9, 0.6], [5.2, 1.8, '#8f9a62', LAY.grass], [0.02, 2.2]], 9, '#8b8678', { lay: STONE, turn: 0.2 }); s.lathe(0, 0, [[4.5, 1.6], [4.3, 17], [4.7, 17.2], [4.7, 19.2, r, LAY.wood], [5.3, 19, r, LAY.wood], [1.1, 26.4, c], [1.1, 27.6, r], [1.4, 27.6, r], [0.05, 30.4]], 12, c, { lay: STONE });
    s.fine(() => { for (let i = 0; i < 12; i++) { const t = (i + 1) / 12 * 6.283; s.box(Math.cos(t) * 4.5 - 0.28, Math.cos(t) * 4.5 + 0.28, Math.sin(t) * 4.5 - 0.28, Math.sin(t) * 4.5 + 0.28, 17.8, 18.7, '#3b3a38'); } for (const [t, y] of [[0.2, 8], [0.1, 13], [1.8, 10], [3.3, 7], [4.6, 12]]) s.box(Math.cos(t) * 4.25 - 0.25, Math.cos(t) * 4.25 + 0.25, Math.sin(t) * 4.25 - 0.25, Math.sin(t) * 4.25 + 0.25, y, y + 1.3, '#3b3a38'); });
    s.walls(4.2, 5.8, -0.9, 0.9, 1.4, 5.6, '#8a6242', { lay: LAY.wood, t: 0 }); s.gable(4.2, 5.8, -0.9, 0.9, 5.6, 1, 'a', r, '#8a6242', { wl: LAY.wood, wt: 0, ov: 0.2, lay: LAY.wood });
  },
  // Hláska: radnice s vysokou věží uprostřed průčelí
  hlaska(s) {
    const c = '#e6d6ab', o = '#f3ead0'; s.walls(-5, 4, -11, 11, 0, 4.2, c, { f: [arc, 7, 1], b: [fac, 7, 1], s: [fac, 3, 1] }); s.box(-5.1, 4.2, -11.1, 11.1, 4.2, 4.5, o); s.walls(-5, 4, -11, 11, 4.5, 13, c, { f: [fac, 9, 2], b: [fac, 9, 2], s: [fac, 3, 2] }); s.box(-5.3, 4.3, -11.3, 11.3, 13, 13.6, o); s.hip(-5, 4, -11, 11, 13.6, 4, 14, 'l', RED, { ov: 0.2 }); for (const l of [-8, 8]) s.plate(4.3, l, [[2.4, 13.6], [2.2, 15.4], [1.2, 15.8], [0.9, 17], [0, 17.8]], o);
    tower(s, 2, 0, 3.4, 0, 29, c, { win: [fac, 2, 7], plain: true }); slab(s, 2, 0, 3.55, 17.4, 17.8, o); clocks(s, 2, 0, 3.4, 26.6, 1.4); slab(s, 2, 0, 4.1, 29, 29.8, o); dome(s, 2, 0, 2.9, 29.8, 0.95, c, COPPER); s.door(0, 5.4, 2, 3.4); s.fine(() => { for (const g of [-4, 4]) { pipe(s, [2 + g, 30.8, -4], [2 + g, 30.8, 4], 0.12, '#4a4a48'); pipe(s, [-2, 30.8, g], [6, 30.8, g], 0.12, '#4a4a48'); } });
  },
};
