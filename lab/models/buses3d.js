// 3D autobusy podle src/eras.js (klíč = id modelu). Každý autobus = jen rozměry, okna, dveře a barvy; skříň, kola a okna staví road.js.
// Délky, šířky, výšky a rozvory jsou z cs.wikipedia.org (viz NAVRH-fotky-modelu.md); převisy, počet a křídla dveří také (NAVRH-overeni-udaju.md). Rozmístění oken, tvary a barvy jsou odhad, s fotkou je porovnaná jen Karosa ŠM 11.
import { both } from './common.js';
import { road, paint, spin, busBody, M } from './road.js';
import { E_BUSES } from './electric3d.js';
import { MINI_BUSES } from './minibus3d.js';
import { CAR_MODELS } from './cars3d.js';

// Kulaté světlomety na oblém čele.
const eyes = (t, H, y, z, r = 0.13) => both(s => { t.decal(H, 'F', s * z - r - 0.03, s * z + r + 0.03, y - r - 0.03, y + r + 0.03, M.chrome, { nu: 3, r: r * 0.62 }); t.decal(H, 'F', s * z - r, s * z + r, y - r, y + r, M.lamp, { nu: 3, r: r * 0.6, k: 2 }); });
// n stejných oken od a0 do a1 s mezerou g.
const panes = (a0, a1, n, g = 0.12) => Array.from({ length: n }, (_, i) => { const w = (a1 - a0 + g) / n; return [a0 + i * w, a0 + (i + 1) * w - g]; });
// Čelo a záď: skla a kulatá světla.
const frontGlass = (t, H, list, y0, y1, o = {}) => list.forEach(([a, b]) => t.window(H, 'F', a, b, y0, y1, { nu: 12, edge: 0.04, ...o }));
const rearGlass = (t, H, list, y0, y1, o = {}) => list.forEach(([a, b]) => t.window(H, 'B', a, b, y0, y1, { nu: 2, edge: 0.04, ...o }));

const BUSES = {
  ...E_BUSES, ...MINI_BUSES, ...CAR_MODELS,   // elektrobusy (electric3d.js), malé autobusy (minibus3d.js) a osobní auta z garáže (cars3d.js)
  // Autobus K1 (zástupný, předloha neexistuje): omnibus počátku 20. let na nákladním podvozku.
  bus_k1: { L: 7.2, make() {
    const t = road(7.2), R = paint(0x7a2a24), C = paint(0xe2d6b0), D = M.frame; t.frame(0.2, 7.0, 0.6, 0.76, 0.4);
    t.axle({ a: 1.0, r: 0.44, w: 0.14, z: 0.86, rim: 'spoke', c: 0xc9b26a, n: 10 }); t.axle({ a: 5.3, r: 0.48, w: 0.15, z: 0.98, dual: true, rim: 'spoke', c: 0xc9b26a, n: 10 });
    t.loft([{ a: 0.44, w: 0.38, y0: 0.72, y1: 1.44, r: 0.16 }, { a: 1.55, w: 0.48, y0: 0.72, y1: 1.52, r: 0.18 }], R); t.box(0.34, 0.46, 0.68, 1.52, -0.41, 0.41, M.chrome); t.box(0.325, 0.35, 0.76, 1.42, -0.34, 0.34, M.dark); for (let i = 0; i < 7; i++) t.sides(0.72 + i * 0.1, 0.75 + i * 0.1, 0.92, 1.24, 0.42, 0.46, M.dark);
    t.fender({ a: 1.0, y: 0.44, r: 0.53, g0: 20, g1: 155, z0: 0.62, z1: 0.94, m: D }); t.sides(1.5, 2.5, 0.44, 0.48, 0.64, 0.98, D); t.lamps(0.42, 1.12, 0.62, 0.14, { pod: M.chrome }); t.box(0.08, 0.15, 0.54, 0.68, -0.75, 0.75, D);
    const H = busBody(t, { w: 1.02, front: 1.55, y: [0.7, 1.55, 2.35, 2.62], low: R, belt: 0.1, mid: C, up: C, roof: paint(0xb9b196, 0.8), rake: 0.02, back: 0.02, rf: 0.05, rb: 0.08, bow: 0, tuck: 0.02, win: [[1.72, 2.3], ...panes(2.45, 7.05, 5)], doors: [[2.42, 3.12, 1]], ax: [5.3], r: 0.48, frame: R, wr: 0.04, head: 0.12 });
    frontGlass(t, H, [[-0.86, -0.04], [0.04, 0.86]], 1.62, 2.22, { frame: R, r: 0.03 }); rearGlass(t, H, [[-0.7, 0.7]], 1.65, 2.2, { frame: R }); t.box(1.2, 1.58, 2.36, 2.4, -0.98, 0.98, paint(0xb9b196, 0.8)); t.tail(7.18, 0.8, 0.7); return t.done(); } },
  // Tatra 24 (1929–1939): třínápravový, krátká široká kapota „bulldog“.
  tatra_24b: { L: 8.8, make() {
    const t = road(8.8), G = paint(0x2f5a3c), C = paint(0xe3d8b4), D = M.frame, W = { r: 0.5, w: 0.24, rim: 'disc', c: 0xb3a06a }; t.frame(0.3, 8.6, 0.62, 0.8, 0.42);
    t.axle({ a: 1.05, z: 1.04, ...W }); [5.39, 6.64].forEach(a => t.axle({ a, z: 1.1, dual: true, ...W }));
    t.loft([{ a: 0.28, w: 0.5, y0: 0.7, y1: 1.36, r: 0.2 }, { a: 0.5, w: 0.6, y0: 0.68, y1: 1.52, r: 0.22 }, { a: 1.2, w: 0.72, y0: 0.68, y1: 1.62, r: 0.22 }], G); for (let i = 0; i < 6; i++) t.box(0.262, 0.4, 0.82 + i * 0.09, 0.86 + i * 0.09, -0.36, 0.36, M.dark);
    t.fender({ a: 1.05, y: 0.5, r: 0.6, g0: 8, g1: 160, z0: 0.7, z1: 1.08, m: D, crown: 0.08 }); t.lamps(0.42, 1.12, 0.78, 0.15); t.bumper(0.02, 0.1, 0.52, 0.66, 1.0, M.chrome, 0.5, 0.36);
    const H = busBody(t, { w: 1.1, front: 1.15, y: [0.62, 1.5, 2.42, 2.8], low: G, belt: 0.1, mid: C, up: C, roof: C, rake: 0.1, back: 0.1, rf: 0.16, rb: 0.3, bow: 0.06, win: [[1.5, 2.2], ...panes(2.36, 8.35, 6)], doors: [[1.42, 2.14, 1], [7.4, 8.1, 1]], ax: [5.39, 6.64], r: 0.5, arch: 0.08, wr: 0.08 });
    frontGlass(t, H, [[-0.94, -0.03], [0.03, 0.94]], 1.66, 2.32); rearGlass(t, H, [[-0.7, 0.7]], 1.65, 2.25); t.decal(H, 'F', -0.4, 0.4, 2.48, 2.66, M.sign, { nu: 4, r: 0.02 }); t.tail(8.76, 0.85, 0.8); return t.done(); } },
  // Praga NDO (1938–1948): karoserie Sodomka / Karosa, zaoblená, s krátkou kapotou.
  praga_ndo: { L: 9.86, make() {
    const t = road(9.86), R = paint(0x8f2a22), C = paint(0xe8dfc2), W = { r: 0.5, w: 0.25, rim: 'disc', c: 0xc9bf9c }; t.frame(0.3, 9.6, 0.6, 0.78, 0.42);
    t.axle({ a: 1.15, z: 1.1, ...W }); t.axle({ a: 6.55, z: 1.17, dual: true, ...W });
    t.loft([{ a: 0.22, w: 0.4, y0: 0.62, y1: 1.4, r: 0.22 }, { a: 0.4, w: 0.5, y0: 0.6, y1: 1.58, r: 0.24 }, { a: 1.75, w: 0.72, y0: 0.6, y1: 1.72, r: 0.24 }], R); for (let i = 0; i < 5; i++) t.box(0.205, 0.4, 0.74, 1.36, -0.26 + i * 0.13 - 0.03, -0.26 + i * 0.13 + 0.03, M.chrome);
    t.fender({ a: 1.15, y: 0.5, r: 0.62, g0: -5, g1: 170, z0: 0.6, z1: 1.16, m: R, crown: 0.16, n: 11 }); t.lamps(0.52, 1.08, 0.82, 0.15, { pod: R }); t.bumper(0.02, 0.12, 0.48, 0.64, 1.05, M.chrome, 0.5, 0.36);
    const H = busBody(t, { w: 1.15, front: 1.65, y: [0.5, 1.5, 2.42, 2.82], low: R, belt: 0.1, mid: C, up: C, roof: C, rake: 0.18, back: 0.3, rf: 0.22, rb: 0.45, bow: 0.08, win: [[2.1, 2.8], ...panes(2.95, 9.0, 6)], doors: [[2.05, 2.8, 1], [7.55, 8.35, 1]], ax: [6.55], r: 0.5, wr: 0.12 });
    frontGlass(t, H, [[-0.96, -0.03], [0.03, 0.96]], 1.72, 2.32); rearGlass(t, H, [[-0.75, -0.04], [0.04, 0.75]], 1.62, 2.2); t.decal(H, 'F', -0.45, 0.45, 2.46, 2.64, M.sign, { nu: 4, r: 0.02 }); t.tail(9.8, 0.8, 0.8); return t.done(); } },
  // Škoda 706 RO (1947–1958): trambus s oblou přídí a svislou maskou.
  skoda_706ro: { L: 10.66, make() {
    const t = road(10.66), R = paint(0xa8281f), C = paint(0xeee6cc), W = { r: 0.51, w: 0.26, rim: 'disc', c: 0xc9c2ad }, ax = [1.41, 6.81]; t.axle({ a: ax[0], z: 1.27, ...W }); t.axle({ a: ax[1], z: 1.27, dual: true, ...W });
    const H = busBody(t, { w: 1.25, y: [0.42, 1.42, 2.4, 2.9], low: R, belt: 0.09, mid: C, up: C, roof: C, rake: 0.28, back: 0.34, rf: [0.6, 0.62], rb: 0.5, bow: 0.12, chin: 0.12, win: [[0.5, 0.94], [1.14, 1.8], ...panes(1.95, 9.75, 7, 0.14)], doors: [[2.2, 3.4, 4], [8.6, 9.8, 4]], driver: [0.44, 1.0], ax, r: 0.51, arch: 0.12, wr: 0.13 });
    frontGlass(t, H, [[-0.98, -0.03], [0.03, 0.98]], 1.5, 2.28); rearGlass(t, H, [[-0.8, -0.05], [0.05, 0.8]], 1.55, 2.2);
    t.decal(H, 'F', -0.34, 0.34, 0.66, 1.3, M.chrome, { nu: 3 }); t.decal(H, 'F', -0.28, 0.28, 0.72, 1.24, M.dark, { nu: 3, k: 2 }); for (let i = 0; i < 4; i++) t.decal(H, 'F', -0.225 + i * 0.14, -0.195 + i * 0.14, 0.72, 1.24, M.chrome, { k: 3, r: 0 });
    eyes(t, H, 0.9, 0.78); t.box(-0.02, 0.18, 0.4, 0.54, -0.85, 0.85, M.chrome); t.decal(H, 'F', -0.5, 0.5, 2.44, 2.64, M.sign, { nu: 5, r: 0.02 }); t.tail(10.6, 0.75, 0.75); return t.done(); } },
  // Škoda 706 RTO (1958–1972): oblé „vejčité“ čelo s velkými okny.
  skoda_706rto: { L: 10.81, make() {
    const t = road(10.81), R = paint(0xb32a20), C = paint(0xefe8d2), W = { r: 0.51, w: 0.26, rim: 'disc', c: 0xb9bcbf }, ax = [1.57, 7.02]; t.axle({ a: ax[0], z: 1.27, ...W }); t.axle({ a: ax[1], z: 1.27, dual: true, ...W });
    const H = busBody(t, { w: 1.25, y: [0.42, 1.36, 2.44, 2.9], low: R, belt: 0.1, mid: C, up: C, roof: C, rake: 0.42, back: 0.3, rf: [0.75, 0.75], rb: 0.45, bow: 0.16, chin: 0.18, win: [[0.62, 1.08], [1.24, 1.88], ...panes(2.0, 9.95, 6, 0.12)], doors: [[2.35, 3.5, 2], [8.7, 9.85, 2]], driver: [0.56, 1.14], ax, r: 0.51, arch: 0.12, wr: 0.14, frame: M.chrome, edge: 0.025 });
    frontGlass(t, H, [[-1.02, -0.025], [0.025, 1.02]], 1.44, 2.36, { r: 0.16 }); rearGlass(t, H, [[-0.85, 0.85]], 1.5, 2.25);
    t.decal(H, 'F', -0.42, 0.42, 0.66, 0.98, M.chrome, { nu: 4 }); t.decal(H, 'F', -0.37, 0.37, 0.7, 0.94, M.dark, { nu: 4, k: 2 }); eyes(t, H, 0.84, 0.74); t.box(-0.02, 0.2, 0.4, 0.52, -0.9, 0.9, M.chrome); t.decal(H, 'F', -0.5, 0.5, 2.48, 2.66, M.sign, { nu: 5, r: 0.02 }); t.tail(10.75, 0.75, 0.8); return t.done(); } },
  // Karosa ŠM 11 (1964–1981) podle fotky pražského vozu 7135: krémové čelo s děleným oknem, dvojice kulatých světel a mřížka, červený nárazník, pás pod okny a spodek boků.
  karosa_sm11: { L: 10.985, make() {
    const R = 0xb52a1f; return box3(10.985, { R, C: 0xeae4d4, y: [0.4, 1.3, 2.52, 2.98], rake: 0.14, bow: 0.1, rf: 0.24, ax: [2.22, 7.72], win: panes(1.45, 10.75, 7, 0.1), doors: [[0.5, 1.5, 3], [4.7, 5.95, 4], [9.2, 10.45, 4]], round: true, cream: true }); } },
  // Karosa B 731 (1981–1996).
  karosa_b731: { L: 11.055, make() { return box3(11.055, { R: 0xb0261c, C: 0xece7da, y: [0.38, 1.26, 2.62, 3.1], rake: 0.1, bow: 0.06, rf: 0.1, ax: [2.29, 7.89], win: panes(1.7, 10.85, 6, 0.09), doors: [[0.45, 1.5, 2], [4.75, 6.0, 2], [9.3, 10.55, 2]], mask: true }); } },
  // Karosa B 931 (1995–2002): jako B 731, novější oblejší čelo.
  karosa_b931: { L: 11.345, make() { return box3(11.345, { R: 0xc0281e, C: 0xf0eee6, y: [0.36, 1.2, 2.62, 3.12], rake: 0.2, bow: 0.12, rf: 0.2, ax: [2.355, 7.955], win: panes(1.75, 11.1, 6, 0.07), doors: [[0.5, 1.6, 2], [4.8, 6.05, 2], [9.5, 10.75, 2]], glassDoor: true, low: 0.3 }); } },
  // Iveco Crossway (od 2006): meziměstský vůz, šikmé čelo, dlouhá řada oken, dvoje dveře.
  crossway: { L: 12.0, make() { return box3(12.0, { R: 0x1e5aa8, C: 0xeef1f3, y: [0.36, 1.35, 2.75, 3.2], rake: 0.3, bow: 0.16, rf: 0.3, ax: [2.55, 8.6], win: panes(1.9, 11.7, 7, 0.05), doors: [[0.55, 1.6, 1], [6.4, 7.55, 2]], glassDoor: true, low: 0.35 }); } },
  // Mercedes-Benz Citaro (od 1997): nízkopodlažní, velké zaoblené čelní sklo.
  citaro: { L: 12.135, make() {
    const t = road(12.135), W1 = paint(0xe9ecee, 0.4), B = paint(0xb7261d, 0.4), D = paint(0x3a3f45, 0.5), W = { r: 0.49, w: 0.27, rim: 'disc', c: 0xc6c9cc, n: 10 }, ax = [2.805, 8.705]; t.axle({ a: ax[0], z: 1.29, ...W }); t.axle({ a: ax[1], z: 1.29, dual: true, ...W });
    const doors = [[0.55, 1.8, 2], [5.3, 6.55, 2], [10.15, 11.35, 2]], H = busBody(t, { w: 1.275, y: [0.32, 1.06, 2.62, 3.05], low: B, up: D, roof: W1, rake: 0.22, back: 0.06, rf: [0.3, 0.42], rb: 0.16, bow: 0.2, chin: 0.06, tuck: 0.05, win: panes(1.9, 11.7, 7, 0.05), doors, doorGlass: true, doorM: B, ax, r: 0.49, arch: 0.09, edge: 0, sill: 0.03, head: 0.06 });
    frontGlass(t, H, [[-1.1, 1.1]], 0.98, 2.34, { r: 0.12, edge: 0.05 }); t.decal(H, 'F', -0.95, 0.95, 2.4, 2.62, M.dark, { nu: 6, r: 0.03, k: 2 }); t.decal(H, 'F', -0.7, 0.7, 2.45, 2.58, M.orange, { nu: 5, r: 0.01, k: 3 }); both(s => t.decal(H, 'F', s * 0.86 - 0.17, s * 0.86 + 0.17, 0.56, 0.78, M.lamp, { nu: 2, r: 0.09 }));
    rearGlass(t, H, [[-0.95, 0.95]], 1.7, 2.45); both(s => t.decal(H, 'B', s * 1.0 - 0.09, s * 1.0 + 0.09, 0.8, 1.3, M.red, { r: 0.03 })); t.box(2.4, 5.2, 3.02, 3.26, -0.7, 0.7, W1); t.mirror(0.18, 2.1, 1.12); return t.done(); } },
};
// Hranaté Karosy (ŠM 11, B 731, B 931): společná skříň, liší se čelem, okny a dveřmi.
function box3(L, o) {
  const t = road(L), R = paint(o.R, 0.45), C = paint(o.C, 0.5), W = { r: 0.51, w: 0.27, rim: 'disc', c: 0xb9bcbf }; t.axle({ a: o.ax[0], z: 1.27, ...W }); t.axle({ a: o.ax[1], z: 1.27, dual: true, ...W });
  const [y0, y1, y2] = o.y, H = busBody(t, { w: 1.25, y: o.y, low: o.cream ? C : R, up: C, roof: C, belt: o.belt ?? 0.14, mid: C, rake: o.rake, back: 0.08, rf: o.rf, rb: 0.14, bow: o.bow, tuck: 0.06, win: [[0.55, o.win[0][0] - 0.1], ...o.win], doors: o.doors, doorGlass: o.glassDoor, doorM: R, ax: o.ax, r: 0.51, arch: 0.11, wr: o.round ? 0.1 : 0.06, head: 0.14, vent: true });
  frontGlass(t, H, o.round ? [[-1.08, -0.02], [0.02, 1.08]] : [[-1.1, 1.1]], y1 - (o.low || 0.02), y2 - 0.2, { r: 0.1 }); rearGlass(t, H, [[-0.9, 0.9]], y1 + 0.2, y2 - 0.2);
  t.decal(H, 'F', -0.62, 0.62, y2 - 0.12, y2 + 0.1, M.dark, { nu: 5, r: 0.02 }); t.decal(H, 'F', -0.55, 0.55, y2 - 0.09, y2 + 0.07, M.sign, { nu: 5, r: 0.01, k: 2 });
  if (o.cream) {   // ŠM 11: červené pruhy na bocích, mřížka a čtyři kulatá světla
    t.decal(H, 'S', 0.32, L - 0.2, y1 - 0.36, y1 - 0.04, R, { r: 0, k: 0.4, nu: 8 }); t.decal(H, 'S', 0.32, L - 0.2, y0 + 0.02, y0 + 0.36, R, { r: 0, k: 0.4, nu: 8 });
    t.decal(H, 'F', -0.52, 0.52, 0.66, 0.96, M.chrome, { nu: 5, r: 0.03 }); t.decal(H, 'F', -0.48, 0.48, 0.69, 0.93, M.dark, { nu: 5, r: 0.02, k: 2 }); for (let i = 0; i < 4; i++) t.decal(H, 'F', -0.48, 0.48, 0.725 + i * 0.055, 0.74 + i * 0.055, M.chrome, { nu: 5, r: 0, k: 3 });
    eyes(t, H, 0.82, 0.71, 0.09); eyes(t, H, 0.82, 0.94, 0.09); t.decal(H, 'S', 0.3, 0.52, y1 - 0.1, y1 - 0.02, M.orange, { r: 0.01, k: 2 }); both(s => t.decal(H, 'B', s * 1.0 - 0.09, s * 1.0 + 0.09, 0.75, 1.05, M.red, { r: 0.02 }));
    t.box(-0.04, 0.2, y0 + 0.02, y0 + 0.24, -1.2, 1.2, R); t.mirror(0.2, 2.05, 1.12); return t.done();
  }
  if (o.mask) t.decal(H, 'F', -0.98, 0.98, 0.66, 0.94, M.dark, { nu: 6, r: 0.04 }); both(s => { t.decal(H, 'F', s * 0.78 - 0.14, s * 0.78 + 0.14, 0.67, 0.93, M.lamp, { nu: 2, r: 0.05, k: 2 }); t.decal(H, 'B', s * 1.0 - 0.09, s * 1.0 + 0.09, 0.75, 1.05, M.red, { r: 0.02 }); });
  t.box(-0.03, 0.14, y0 + 0.02, y0 + 0.16, -1.1, 1.1, o.glassDoor ? R : M.chrome); t.mirror(0.2, 2.05, 1.12); return t.done();
}

export const BUS_LEN = Object.fromEntries(Object.entries(BUSES).map(([id, d]) => [id, d.L]));
const done = new Map();
export function buildBus(id) { if (!done.has(id)) { const b = BUSES[id].make(); done.set(id, spin(b.group, b)); } return done.get(id); }
