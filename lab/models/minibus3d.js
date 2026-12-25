// 3D malé autobusy podle src/eras.js (kind 'minibus', klíč = id modelu). Skříň, kola a okna staví road.js, zapojuje je buses3d.js.
// SOR BN 8,5 má délku, šířku, výšku, rozvor a převisy z cs.wikipedia.org; u ostatních jsou rozměry, tvary, okna, dveře a barvy odhad bez porovnání s fotkou.
import { both, mat } from './common.js';
import { road, paint, busBody, M } from './road.js';

const panes = (a0, a1, n, g = 0.1) => Array.from({ length: n }, (_, i) => { const w = (a1 - a0 + g) / n; return [a0 + i * w, a0 + (i + 1) * w - g]; });
const front = (t, H, list, y0, y1, o = {}) => list.forEach(([a, b]) => t.window(H, 'F', a, b, y0, y1, { nu: 10, edge: 0.04, ...o }));
const rear = (t, H, list, y0, y1, o = {}) => list.forEach(([a, b]) => t.window(H, 'B', a, b, y0, y1, { nu: 2, edge: 0.04, ...o }));
const eyes = (t, H, y, z, r = 0.12) => both(s => { t.decal(H, 'F', s * z - r - 0.03, s * z + r + 0.03, y - r - 0.03, y + r + 0.03, M.chrome, { nu: 3, r: r * 0.62 }); t.decal(H, 'F', s * z - r, s * z + r, y - r, y + r, M.lamp, { nu: 3, r: r * 0.6, k: 2 }); });
const RUBBER = mat(0x6b6660, 0.9, 0);

export const MINI_BUSES = {
  // Laurin & Klement: krátká kapota, otevřené stanoviště řidiče pod prodlouženou střechou, loukoťová kola s plnou gumou.
  lk_omnibus: { L: 6.2, make() {
    const t = road(6.2), G = paint(0x27513b), C = paint(0xe6dbb8), Y = paint(0xb89a55), D = M.frame; t.frame(0.25, 6.0, 0.62, 0.78, 0.38);
    t.axle({ a: 0.85, r: 0.43, w: 0.12, z: 0.82, rim: 'spoke', c: 0xb03a2a, n: 10 }); t.axle({ a: 4.55, r: 0.48, w: 0.14, z: 0.92, dual: true, rim: 'spoke', c: 0xb03a2a, n: 12 });
    t.loft([{ a: 0.4, w: 0.33, y0: 0.74, y1: 1.32, r: 0.12 }, { a: 1.3, w: 0.42, y0: 0.74, y1: 1.4, r: 0.14 }], G); t.box(0.3, 0.42, 0.7, 1.4, -0.36, 0.36, Y); t.box(0.285, 0.31, 0.78, 1.3, -0.29, 0.29, M.dark); t.lamps(0.36, 1.12, 0.55, 0.12, { pod: Y });
    t.fender({ a: 0.85, y: 0.43, r: 0.5, g0: 30, g1: 150, z0: 0.62, z1: 0.88, m: D }); t.fender({ a: 4.55, y: 0.48, r: 0.56, g0: 20, g1: 160, z0: 0.66, z1: 0.98, m: D }); t.sides(1.25, 2.1, 0.44, 0.48, 0.6, 0.92, D);
    t.box(1.3, 1.36, 0.78, 1.5, -0.86, 0.86, G); t.box(1.3, 2.1, 0.76, 0.82, -0.86, 0.86, M.floor); t.box(1.62, 2.02, 0.82, 1.14, -0.7, 0.7, RUBBER); t.box(1.95, 2.05, 1.14, 1.6, -0.7, 0.7, RUBBER); t.box(1.5, 1.54, 1.3, 1.66, 0.28, 0.32, M.frame); t.box(1.52, 1.56, 1.62, 1.66, 0.1, 0.5, M.frame);   // opěradlo a volant vpravo
    both(s => t.box(1.32, 1.37, 1.5, 2.44, s * 0.86 - 0.025, s * 0.86 + 0.025, Y)); const R = paint(0xcdbf98, 0.85); t.box(1.18, 2.2, 2.42, 2.48, -0.96, 0.96, R);
    const H = busBody(t, { w: 0.98, front: 2.08, y: [0.72, 1.45, 2.3, 2.56], low: G, belt: 0.09, mid: C, up: C, roof: R, rake: 0.01, back: 0.01, rf: 0.04, rb: 0.06, bow: 0, tuck: 0.02, win: panes(2.22, 5.55, 4), doors: [], ax: [4.55], r: 0.48, arch: 0.06, frame: G, wr: 0.04, head: 0.12 });
    front(t, H, [[-0.8, -0.05], [0.05, 0.8]], 1.52, 2.16, { frame: G, r: 0.03 }); t.window(H, 'B', -0.36, 0.36, 1.5, 2.16, { frame: G, edge: 0.04 }); t.decal(H, 'B', -0.4, 0.4, 0.78, 1.44, C, { r: 0.02 }); t.box(6.15, 6.42, 0.42, 0.48, -0.42, 0.42, M.floor); both(s => t.box(6.15, 6.4, 0.45, 0.75, s * 0.4 - 0.02, s * 0.4 + 0.02, D));   // nástup zezadu po stupátku
    t.tail(6.18, 0.84, 0.7); return t.done(); } },
  // Praga AO: lehký podvozek s kapotou osobního vozu a hranatou skříní.
  praga_ao: { L: 5.8, make() {
    const t = road(5.8), B = paint(0x2b4f7c), C = paint(0xe7dcb9), D = M.frame, W = { r: 0.4, w: 0.16, rim: 'disc', c: 0xb9ab7c }; t.frame(0.25, 5.65, 0.55, 0.7, 0.38);
    t.axle({ a: 0.9, z: 0.84, ...W }); t.axle({ a: 4.35, z: 0.92, dual: true, ...W });
    t.loft([{ a: 0.32, w: 0.31, y0: 0.62, y1: 1.24, r: 0.14 }, { a: 1.4, w: 0.44, y0: 0.62, y1: 1.36, r: 0.16 }], B); t.box(0.24, 0.35, 0.6, 1.3, -0.33, 0.33, M.chrome); t.box(0.225, 0.25, 0.68, 1.22, -0.27, 0.27, M.dark); for (let i = 0; i < 6; i++) t.sides(0.66 + i * 0.1, 0.69 + i * 0.1, 0.82, 1.1, 0.38, 0.43, M.dark);
    t.fender({ a: 0.9, y: 0.4, r: 0.48, g0: 12, g1: 160, z0: 0.56, z1: 0.92, m: D, crown: 0.07 }); t.sides(1.35, 2.2, 0.4, 0.44, 0.6, 0.94, D); t.lamps(0.38, 1.02, 0.58, 0.13, { pod: M.chrome }); t.box(0.05, 0.12, 0.46, 0.58, -0.78, 0.78, M.chrome);
    const H = busBody(t, { w: 0.98, front: 1.42, y: [0.56, 1.34, 2.14, 2.42], low: B, belt: 0.08, mid: C, up: C, roof: paint(0xc9bd97, 0.8), rake: 0.05, back: 0.05, rf: 0.1, rb: 0.16, bow: 0.03, win: [[1.6, 2.15], ...panes(2.28, 5.6, 4)], doors: [[1.58, 2.18, 1]], ax: [4.35], r: 0.4, arch: 0.07, wr: 0.05, driver: [1.56, 2.18] });
    front(t, H, [[-0.82, -0.03], [0.03, 0.82]], 1.44, 2.06); rear(t, H, [[-0.6, 0.6]], 1.44, 2.0); t.decal(H, 'F', -0.36, 0.36, 2.18, 2.33, M.sign, { nu: 4, r: 0.02 }); t.mirror(1.45, 1.75, 1.0); t.tail(5.77, 0.7, 0.72); return t.done(); } },
  // Praga RN: delší kapota se svislými lištami masky, oblá skříň.
  praga_rn_bus: { L: 6.9, make() {
    const t = road(6.9), R = paint(0x9a2b22), C = paint(0xeae0c3), W = { r: 0.44, w: 0.21, rim: 'disc', c: 0xc3b994 }; t.frame(0.3, 6.7, 0.58, 0.74, 0.4);
    t.axle({ a: 1.0, z: 0.98, ...W }); t.axle({ a: 5.05, z: 1.06, dual: true, ...W });
    t.loft([{ a: 0.2, w: 0.36, y0: 0.6, y1: 1.34, r: 0.2 }, { a: 0.38, w: 0.45, y0: 0.58, y1: 1.5, r: 0.22 }, { a: 1.65, w: 0.64, y0: 0.58, y1: 1.6, r: 0.22 }], R); for (let i = 0; i < 5; i++) t.box(0.185, 0.36, 0.7, 1.3, -0.22 + i * 0.11 - 0.022, -0.22 + i * 0.11 + 0.022, M.chrome);
    t.fender({ a: 1.0, y: 0.44, r: 0.54, g0: -2, g1: 168, z0: 0.55, z1: 1.05, m: R, crown: 0.13, n: 10 }); t.lamps(0.46, 1.02, 0.74, 0.14, { pod: R }); t.box(0.02, 0.11, 0.44, 0.58, -0.96, 0.96, M.chrome);
    const H = busBody(t, { w: 1.07, front: 1.55, y: [0.5, 1.42, 2.3, 2.66], low: R, belt: 0.1, mid: C, up: C, roof: C, rake: 0.16, back: 0.24, rf: 0.2, rb: 0.38, bow: 0.07, win: [[1.95, 2.55], ...panes(2.68, 6.35, 4)], doors: [[1.9, 2.6, 1]], ax: [5.05], r: 0.44, wr: 0.11, driver: [1.88, 2.6] });
    front(t, H, [[-0.88, -0.03], [0.03, 0.88]], 1.62, 2.2); rear(t, H, [[-0.66, -0.04], [0.04, 0.66]], 1.52, 2.1); t.decal(H, 'F', -0.4, 0.4, 2.34, 2.5, M.sign, { nu: 4, r: 0.02 }); t.mirror(1.7, 1.95, 1.05, R); t.tail(6.86, 0.74, 0.76); return t.done(); } },
  // Robur LO: trambus s nízkou mřížkou mezi světly a velkými okny.
  robur_lo: { L: 6.4, make() {
    const t = road(6.4), B = paint(0x3f7fa6), C = paint(0xeeeade), W = { r: 0.42, w: 0.21, rim: 'disc', c: 0xc7cac8 }, ax = [1.15, 4.2]; t.axle({ a: ax[0], z: 1.1, ...W }); t.axle({ a: ax[1], z: 1.1, dual: true, ...W });
    const H = busBody(t, { w: 1.13, y: [0.42, 1.22, 2.22, 2.62], low: B, belt: 0.08, mid: C, up: C, roof: C, rake: 0.22, back: 0.14, rf: [0.3, 0.4], rb: 0.24, bow: 0.1, chin: 0.1, win: [[0.42, 0.98], ...panes(1.1, 6.05, 4)], doors: [[2.0, 2.85, 2]], driver: [0.38, 1.04], ax, r: 0.42, arch: 0.1, wr: 0.1, vent: true });
    front(t, H, [[-0.92, -0.02], [0.02, 0.92]], 1.28, 2.12, { r: 0.12 }); rear(t, H, [[-0.75, 0.75]], 1.34, 2.08);
    t.decal(H, 'F', -0.5, 0.5, 0.68, 0.94, M.chrome, { nu: 4 }); t.decal(H, 'F', -0.46, 0.46, 0.71, 0.91, M.dark, { nu: 4, k: 2 }); eyes(t, H, 0.81, 0.74); t.box(-0.02, 0.16, 0.38, 0.5, -0.92, 0.92, M.chrome); t.decal(H, 'F', -0.42, 0.42, 2.25, 2.41, M.sign, { nu: 5, r: 0.02 }); t.mirror(0.3, 1.75, 1.08); t.tail(6.36, 0.7, 0.8); return t.done(); } },
  // SOR C 7,5: hranatý, s jedním velkým čelním sklem, dvoje dveře.
  sor_c75: { L: 7.5, make: () => sor(7.5, { low: 0xc6342a, up: 0xf1f1ec, roof: 0xf1f1ec, w: 1.22, y: [0.38, 1.2, 2.55, 2.95], ax: [1.95, 5.45], win: [1.6, 7.2, 4], doors: [[0.45, 1.35, 1], [3.35, 4.45, 2]], glass: 1.12, r: 0.45, rake: 0.16, stripe: 0xc6342a }) },
  // SOR BN 8,5: nízká přední část, jednokřídlé dveře vpředu a dvoukřídlé uprostřed.
  sor_bn85: { L: 8.4, make: () => sor(8.4, { low: 0xf0f2f1, up: 0x2f353b, roof: 0xf0f2f1, w: 1.26, y: [0.33, 1.1, 2.55, 2.95], ax: [2.35, 5.95], win: [1.75, 8.1, 5], doors: [[0.5, 1.35, 1], [3.55, 4.8, 2]], glass: 0.98, r: 0.47, rake: 0.12, stripe: 0xb52a24, dark: true }) },
};
function sor(L, o) {
  const t = road(L), P = c => paint(c, 0.42), W = { r: o.r, w: 0.25, rim: 'disc', c: 0xc6c9cc, n: 10 }, [y0, y1, y2, y3] = o.y, S = P(o.stripe); t.axle({ a: o.ax[0], z: o.w + 0.015, ...W }); t.axle({ a: o.ax[1], z: o.w + 0.015, dual: true, ...W });
  const H = busBody(t, { w: o.w, y: o.y, low: P(o.low), up: P(o.up), roof: P(o.roof), rake: o.rake, back: 0.06, rf: 0.18, rb: 0.14, bow: 0.08, chin: 0.06, tuck: 0.05, win: panes(o.win[0], o.win[1], o.win[2], 0.06), doors: o.doors, doorGlass: true, doorM: S, ax: o.ax, r: o.r, arch: 0.09, edge: o.dark ? 0 : 0.03, sill: 0.03, head: 0.09 });
  front(t, H, [[-1.06, 1.06]], o.glass, y2 - 0.32, { r: 0.12, edge: 0.05 }); t.decal(H, 'F', -0.9, 0.9, y2 - 0.25, y2 - 0.02, M.dark, { nu: 6, r: 0.03, k: 2 }); t.decal(H, 'F', -0.68, 0.68, y2 - 0.21, y2 - 0.07, M.orange, { nu: 5, r: 0.01, k: 3 }); t.window(H, 'L', 0.5, o.win[0] - 0.1, y1 - 0.1, y2 - 0.1, { edge: 0.03 });
  both(s => { t.decal(H, 'F', s * 0.86 - 0.16, s * 0.86 + 0.16, 0.6, 0.78, M.lamp, { nu: 3, r: 0.07, k: 2 }); t.decal(H, 'B', s * (o.w - 0.24) - 0.08, s * (o.w - 0.24) + 0.08, 0.78, 1.25, M.red, { r: 0.03 }); }); t.decal(H, 'F', -0.45, 0.45, y0 + 0.07, y0 + 0.2, M.dark, { nu: 4, r: 0.03 }); t.window(H, 'B', -0.9, 0.9, 1.6, y2 - 0.2, { nu: 2, edge: 0.04 });
  t.decal(H, 'S', o.ax[1] + 0.75, L - 0.12, y0 + 0.3, y0 + 0.46, S, { r: 0 }); t.box(2.6, 4.0, y3 - 0.04, y3 + 0.12, -0.6, 0.6, P(o.roof)); t.mirror(0.18, 2.05, o.w - 0.14); return t.done();
}
