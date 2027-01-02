// 3D nákladní auta podle src/eras.js (klíč = id modelu). Každé auto = jen rozměry, tvary a barvy; stavebnice je v road.js.
// Délky a šířky jsou z cs.wikipedia.org, kde je stránka uvádí (viz NAVRH-fotky-modelu.md); ostatní míry, tvary a barvy jsou odhad. S fotkou jsou porovnané Tatra 27 a Tatra 138.
import { both } from './common.js';
import { road, paint, spin, cargoBody, M } from './road.js';
import { E_TRUCKS } from './electric3d.js';

// Starší auta s úzkou kapotou a volnými blatníky: kapota, chladič, blatníky s nášlapem.
function oldFront(t, o) {
  const { sides } = t, P = o.m, D = o.fm || M.frame;
  t.loft(o.hood, P); const n = o.louvres || 0; for (let i = 0; i < n; i++) { const a = o.lv[0] + (o.lv[1] - o.lv[0]) * i / (n - 1); t.sides(a - 0.02, a + 0.02, o.lv[2], o.lv[3], o.lw - 0.02, o.lw + 0.012, M.dark); }
  t.fender({ a: o.ax, y: o.r, r: o.r + 0.09, g0: o.g0 ?? 5, g1: o.g1 ?? 150, z0: o.fz[0], z1: o.fz[1], m: D, crown: o.crown ?? 0.05 });
  if (o.step) { const [a0, a1, y] = o.step; sides(a0, a1, y - 0.04, y, o.fz[0] + 0.02, o.fz[1], D); }
}

const TRUCKS = {
  ...E_TRUCKS,   // elektrická auta (electric3d.js)
  // Praga L (1912–1936): dřevěná kabina, hranatý stojatý chladič, loukoťová kola.
  praga_l: { L: 5.7, bed: { a: [2.5, 5.65], w: 0.98, y: 0.98, h: 0.42, side: 0x6f7a52, boxH: 2.45 }, make(mail) {
    const t = road(5.7), P = paint(mail ? 0xd9a62b : 0x5f6b48), D = M.frame; t.frame(0.15, 5.6, 0.62, 0.78, 0.4);
    t.axle({ a: 0.95, r: 0.42, w: 0.13, z: 0.82, rim: 'spoke', c: mail ? 0xa8231c : 0x7d2c22, n: 10 }); t.axle({ a: 4.35, r: 0.46, w: 0.14, z: 0.88, dual: true, rim: 'spoke', c: mail ? 0xa8231c : 0x7d2c22, n: 10 });
    oldFront(t, { m: P, fm: D, hood: [{ a: 0.42, w: 0.36, y0: 0.72, y1: 1.42, r: 0.16 }, { a: 1.45, w: 0.46, y0: 0.72, y1: 1.5, r: 0.18 }], louvres: 7, lv: [0.65, 1.3, 0.9, 1.22], lw: 0.42, ax: 0.95, r: 0.42, fz: [0.62, 0.9], g0: 25, g1: 155, step: [1.4, 2.4, 0.5] });
    t.box(0.33, 0.44, 0.66, 1.5, -0.39, 0.39, M.chrome); t.box(0.315, 0.34, 0.74, 1.36, -0.32, 0.32, M.dark); t.h.cylY(0.05, 1.5, 1.6, t.X(0.38), 0, M.chrome, 10); t.lamps(0.42, 1.12, 0.62, 0.13); t.box(0.08, 0.15, 0.55, 0.68, -0.7, 0.7, D);
    t.cab({ a: [1.45, 2.42], y: [0.62, 1.42, 2.16], w: 0.82, m: P, roof: paint(0x4a4638, 0.9), low: P, rake: 0.02, tuck: 0.0, rf: 0.03, rb: 0.03, dome: 0.08, win: [[1.62, 2.12]], front: [[-0.9, -0.03], [0.03, 0.9]], frame: M.wood, door: [1.56, 2.2], r: 0.03 });
    t.tail(5.68, 0.72, 0.6); return t.done(); } },
  // Tatra 43 (1929–1936): malý valník, svažitá kapota bez chladiče (vzduchem chlazený dvouválec).
  tatra_43: { L: 4.9, bed: { a: [2.28, 4.86], w: 0.9, y: 0.86, h: 0.4, side: 0x5d6e57, boxH: 2.0 }, make(mail) {
    const t = road(4.9), P = paint(mail ? 0xd9a62b : 0x3f5a4a), D = M.frame; t.frame(0.2, 4.8, 0.5, 0.64, 0.36);
    t.axle({ a: 0.72, r: 0.37, w: 0.15, z: 0.74, rim: 'disc', c: 0xb9a878, n: 6 }); t.axle({ a: 4.0, r: 0.38, w: 0.17, z: 0.86, rim: 'disc', c: 0xb9a878, n: 6 });
    oldFront(t, { m: P, fm: D, hood: [{ a: 0.2, w: 0.33, y0: 0.55, y1: 0.98, r: 0.2 }, { a: 0.42, w: 0.42, y0: 0.52, y1: 1.13, r: 0.22 }, { a: 1.35, w: 0.58, y0: 0.52, y1: 1.3, r: 0.18 }], louvres: 6, lv: [0.75, 1.2, 0.74, 1.04], lw: 0.5, ax: 0.72, r: 0.37, fz: [0.52, 0.8], g0: 12, g1: 158, step: [1.2, 2.2, 0.42] });
    t.lamps(0.34, 0.92, 0.55, 0.13); t.bumper(0.02, 0.08, 0.46, 0.56, 0.72, M.chrome, 0.3, 0.3);
    t.cab({ a: [1.33, 2.24], y: [0.5, 1.28, 1.88], w: 0.76, m: P, roof: paint(mail ? 0x3a3428 : 0x2c3832), rake: 0.1, tuck: 0.03, rf: 0.07, dome: 0.12, win: [[1.55, 2.06, 0.06]], front: [[-0.88, 0.88]], door: [1.45, 2.14] });
    t.tail(4.88, 0.6, 0.6); return t.done(); } },
  // Tatra 27 (1930–1946) podle fotky T 27: svislý chladič daleko před nápravou, mezi kapotou a kabinou rozšiřující se díl s nádrží, hranatá kabina se dvěma svislými skly.
  tatra_27: { L: 6.5, bed: { a: [2.98, 6.46], w: 1.05, y: 1.02, h: 0.48, side: 0x4f5a45, boxH: 2.6 }, make(mail) {
    const t = road(6.5), P = paint(mail ? 0xd9a62b : 0x4c5b3e), D = mail ? M.frame : paint(0x2f3a29); t.frame(0.2, 6.4, 0.62, 0.8, 0.42);
    t.axle({ a: 1.52, r: 0.46, w: 0.2, z: 0.88, rim: 'disc', c: 0x8f8a72 }); t.axle({ a: 5.1, r: 0.46, w: 0.2, z: 1.0, dual: true, rim: 'disc', c: 0x8f8a72 });
    oldFront(t, { m: P, fm: D, hood: [{ a: 0.4, w: 0.44, y0: 0.66, y1: 1.5, r: 0.08 }, { a: 1.3, w: 0.52, y0: 0.66, y1: 1.56, r: 0.1 }], louvres: 11, lv: [0.6, 1.15, 0.95, 1.32], lw: 0.485, ax: 1.52, r: 0.46, fz: [0.62, 1.02], g0: 4, g1: 172, step: [2.0, 2.95, 0.52] });
    t.loft([{ a: 1.31, w: 0.53, y0: 0.66, y1: 1.58, r: 0.12 }, { a: 1.6, w: 0.7, y0: 0.66, y1: 1.66, r: 0.16 }, { a: 1.9, w: 0.86, y0: 0.66, y1: 1.7, r: 0.14 }], P);
    t.box(0.3, 0.42, 0.64, 1.56, -0.46, 0.46, P); t.box(0.285, 0.31, 0.72, 1.4, -0.37, 0.37, M.dark); for (let i = 0; i < 5; i++) t.box(0.275, 0.3, 0.72, 1.4, -0.36 + i * 0.18 - 0.012, -0.36 + i * 0.18 + 0.012, P); t.h.cylY(0.05, 1.56, 1.64, t.X(0.36), 0, M.chrome, 10); t.lamps(0.92, 1.2, 0.68, 0.14); t.box(0.16, 0.24, 0.52, 0.66, -0.98, 0.98, D);
    t.cab({ a: [1.86, 2.9], y: [0.62, 1.58, 2.28], w: 0.92, m: P, roof: P, rake: 0.0, tuck: 0.02, rf: 0.04, rb: 0.04, dome: 0.1, win: [[2.12, 2.66]], front: [[-0.84, -0.03], [0.03, 0.84]], door: [2.0, 2.78], r: 0.03 });
    t.mirror(1.95, 1.95, 0.9); t.tail(6.48, 0.75, 0.75); return t.done(); } },
  // Tatra 111 (1942–1962): dlouhá oblá kapota s velkou maskou, dvě hnané nápravy vzadu.
  tatra_111: { L: 8.55, bed: { a: [3.35, 8.5], w: 1.22, y: 1.28, h: 0.55, side: 0x55683f, boxH: 3.0 }, make(mail) {
    const t = road(8.55), P = paint(mail ? 0xd9a62b : 0x4f6b3a), W = { r: 0.53, w: 0.27, rim: 'star', c: mail ? 0x8d2a20 : 0x4f6b3a, n: 5 }; t.frame(0.3, 8.4, 0.74, 0.95, 0.4);
    t.axle({ a: 1.28, z: 1.17, ...W }); [5.45, 6.67].forEach(a => t.axle({ a, z: 1.22, dual: true, ...W }));
    t.loft([{ a: 0.28, w: 0.4, y0: 0.72, y1: 1.5, r: 0.3 }, { a: 0.42, w: 0.52, y0: 0.7, y1: 1.66, r: 0.32 }, { a: 0.8, w: 0.6, y0: 0.7, y1: 1.76, r: 0.32 }, { a: 2.05, w: 0.74, y0: 0.7, y1: 1.86, r: 0.3 }], P);
    for (let i = 0; i < 7; i++) t.box(0.255 + i * 0.006, 0.4, 0.86 + i * 0.09, 0.9 + i * 0.09, -0.34 + (i > 4 ? (i - 4) * 0.05 : 0), 0.34 - (i > 4 ? (i - 4) * 0.05 : 0), i % 2 ? P : M.dark);
    for (let i = 0; i < 9; i++) t.sides(0.95 + i * 0.1, 0.98 + i * 0.1, 1.12, 1.42, 0.58 + i * 0.011, 0.645 + i * 0.011, M.dark);
    t.fender({ a: 1.28, y: 0.53, r: 0.64, g0: 2, g1: 168, z0: 0.62, z1: 1.23, m: P, crown: 0.16, n: 11 }); t.sides(1.85, 3.1, 0.52, 0.58, 0.7, 1.2, M.frame);
    t.lamps(0.62, 1.06, 0.86, 0.14, { pod: P }); t.bumper(0.04, 0.16, 0.6, 0.8, 1.16, P, 0.45, 0.36);
    t.cab({ a: [2.02, 3.22], y: [0.72, 1.78, 2.42], w: 1.08, m: P, rake: 0.08, tuck: 0.07, rf: 0.16, bow: 0.1, dome: 0.17, win: [[2.24, 2.98, 0.05]], door: [2.16, 3.06], front: [[-0.86, -0.04], [0.04, 0.86]] });
    t.h.cylZ(0.38, -1.02, -0.5, t.X(3.9), 0.85, M.frame, 18); t.sides(3.45, 4.5, 0.55, 1.0, 0.55, 1.05, M.frame); t.mirror(2.12, 2.1, 1.06); t.tail(8.53, 0.95, 0.95); return t.done(); } },
  // Tatra 138 (1959–1971) podle fotky sklápěče z muzea v Kopřivnici: oblá kapota, oválná mřížka se svislými lamelami, světlé blatníky a střecha, světlomety v blatnících.
  tatra_138: { L: 8.56, bed: { a: [3.25, 8.5], w: 1.22, y: 1.3, h: 0.55, side: 0x2f8d92, boxH: 3.05 }, make(mail) { return round138(8.56, 5.63, mail ? 0xd9a62b : 0x2a9096, false, mail ? 0xd9a62b : 0xe6d3c4); } },
  // Tatra 148 (1972–1982): nástupce 138 s hranatější přídí; sklápěč s ocelovou korbou.
  tatra_148: { L: 7.295, bed: { a: [3.2, 7.25], w: 1.2, y: 1.28, h: 0.8, side: 0xc9862c, steel: true, boxH: 3.05 }, make(mail) { return round138(7.295, 5.03, mail ? 0xd9a62b : 0xd08a2a, true); } },
  // Tatra 815 (od 1983): hranatá trambusová kabina nad přední nápravou, sklápěč.
  tatra_815: { L: 7.4, bed: { a: [2.45, 7.35], w: 1.22, y: 1.32, h: 0.95, side: 0xc8541e, steel: true, boxH: 3.2 }, make(mail) {
    const t = road(7.4), P = paint(mail ? 0xd9a62b : 0xd9601f), W = { r: 0.55, w: 0.29, rim: 'star', c: 0xc9ccd0, n: 5 }; t.frame(0.4, 7.2, 0.78, 1.0, 0.42);
    t.axle({ a: 1.4, z: 1.22, ...W }); [4.95, 6.27].forEach(a => t.axle({ a, z: 1.23, dual: true, ...W }));
    const H = t.cab({ a: [0.12, 2.12], y: [0.98, 1.92, 2.86], w: 1.24, m: P, rake: 0.16, tuck: 0.08, rf: 0.1, rb: 0.06, bow: 0.05, dome: 0.12, win: [[0.42, 1.28, 0.08]], door: [0.36, 1.36], front: [[-0.88, 0.88]], top: 0.12 });
    t.decal(H, 'F', -0.8, 0.8, 1.42, 1.76, M.dark, { nu: 5 }); t.decal(H, 'F', -0.72, 0.72, 1.56, 1.6, M.chrome, { nu: 5, r: 0, k: 2 }); t.box(0.0, 0.26, 0.62, 0.98, -1.2, 1.2, M.frame); both(s => t.box(-0.01, 0.03, 0.72, 0.88, s * 0.72, s * 1.08, M.lamp)); both(s => t.box(-0.01, 0.03, 0.74, 0.86, s * 1.1, s * 1.18, M.orange));
    t.fender({ a: 1.4, y: 0.55, r: 0.62, g0: 8, g1: 172, z0: 0.84, z1: 1.24, m: M.frame, crown: 0.02 }); t.sides(2.5, 4.1, 0.6, 1.0, 0.62, 1.12, M.frame); t.h.cylY(0.09, 1.0, 2.9, t.X(2.28), 0.95, M.frame, 10); t.mirror(0.42, 2.35, 1.2); t.tail(7.38, 0.98, 1.0); return t.done(); } },
  // Tatra Phoenix (od 2011): vysoká zaoblená trambusová kabina s velkým sklem a nárazníkem, sklápěč. Rozměry jsou odhad.
  tatra_phoenix: { L: 7.8, bed: { a: [2.85, 7.75], w: 1.24, y: 1.36, h: 1.0, side: 0xb02a1e, steel: true, boxH: 3.3 }, make(mail) {
    const t = road(7.8), P = paint(mail ? 0xd9a62b : 0xc22a1e), W = { r: 0.55, w: 0.3, rim: 'disc', c: 0xc6c9cc, n: 10 }; t.frame(0.4, 7.6, 0.8, 1.02, 0.42);
    t.axle({ a: 1.45, z: 1.22, ...W }); [5.3, 6.65].forEach(a => t.axle({ a, z: 1.23, dual: true, ...W }));
    const H = t.cab({ a: [0.1, 2.45], y: [1.0, 2.0, 3.2], w: 1.26, m: P, rake: 0.3, tuck: 0.08, rf: 0.28, rb: 0.08, bow: 0.14, dome: 0.16, win: [[0.55, 1.5, 0.08]], door: [0.45, 1.55], front: [[-0.96, 0.96]], top: 0.1 });
    t.decal(H, 'F', -0.72, 0.72, 1.3, 1.82, M.dark, { nu: 5 }); [1.42, 1.56, 1.7].forEach(y => t.decal(H, 'F', -0.66, 0.66, y, y + 0.035, M.chrome, { nu: 5, r: 0, k: 2 })); t.box(0.0, 0.32, 0.6, 1.02, -1.22, 1.22, M.dark); both(s => t.box(-0.01, 0.03, 0.72, 0.9, s * 0.66, s * 1.12, M.lamp));
    t.fender({ a: 1.45, y: 0.55, r: 0.62, g0: 8, g1: 172, z0: 0.84, z1: 1.24, m: M.frame, crown: 0.02 }); t.sides(2.9, 4.5, 0.6, 1.02, 0.62, 1.14, M.frame); t.mirror(0.4, 2.55, 1.24); t.tail(7.78, 0.98, 1.0); return t.done(); } },
};
function round138(L, ax, c, hard, c2 = c) {
  const t = road(L), P = paint(c), F = c2 === c ? P : paint(c2), W = { r: 0.53, w: 0.28, rim: 'star', c: 0xc4c2b8, n: 5 }; t.frame(0.3, L - 0.15, 0.76, 0.98, 0.42);
  t.axle({ a: 1.3, z: 1.18, ...W }); [ax - 0.05, ax + 1.27].forEach(a => t.axle({ a, z: 1.22, dual: true, ...W }));
  t.loft(hard ? [{ a: 0.2, w: 0.78, y0: 0.74, y1: 1.58, r: 0.1 }, { a: 0.34, w: 0.82, y0: 0.72, y1: 1.7, r: 0.12 }, { a: 2.0, w: 0.86, y0: 0.72, y1: 1.86, r: 0.14 }] : [{ a: 0.2, w: 0.72, y0: 0.74, y1: 1.5, r: 0.3 }, { a: 0.38, w: 0.77, y0: 0.72, y1: 1.66, r: 0.32 }, { a: 0.85, w: 0.84, y0: 0.72, y1: 1.76, r: 0.3 }, { a: 2.0, w: 0.98, y0: 0.72, y1: 1.84, r: 0.26 }], P);
  if (hard) { t.box(0.17, 0.3, 0.92, 1.38, -0.66, 0.66, M.dark); for (let i = 0; i < 4; i++) t.box(0.155, 0.3, 0.97 + i * 0.11, 1.0 + i * 0.11, -0.66, 0.66, M.chrome); }
  else {   // oválná mřížka: dole rovná, nahoře oblouk, svislé lamely
    for (let i = 0; i < 9; i++) { const y = 0.96 + i * 0.05, z = 0.56 * Math.sqrt(1 - ((i + 0.4) / 9.2) ** 2); t.box(0.175, 0.32, y, y + 0.051, -z, z, M.dark); }
    for (let i = -4; i < 5; i++) t.box(0.16, 0.3, 0.96, 0.96 + 0.46 * Math.sqrt(1 - (i * 0.115 / 0.58) ** 2), i * 0.115 - 0.02, i * 0.115 + 0.02, P);
    t.box(0.24, 0.34, 1.47, 1.53, -0.14, 0.14, M.chrome); both(s => { t.box(0.34, 0.6, 1.23, 1.32, Math.min(s * 0.84, s * 1.12), Math.max(s * 0.84, s * 1.12), P); t.box(0.325, 0.36, 1.245, 1.305, Math.min(s * 0.9, s * 1.06), Math.max(s * 0.9, s * 1.06), M.orange); });
  }
  t.fender({ a: 1.3, y: 0.53, r: 0.62, g0: 0, g1: 168, z0: 0.6, z1: 1.25, m: F, crown: hard ? 0.09 : 0.14, n: 11 }); t.sides(0.3, 0.86, 0.74, hard ? 1.12 : 1.23, 0.7, 1.23, F); t.lamps(0.29, 1.0, 0.98, 0.14, { len: 0 }); t.box(0.1, 0.28, 0.55, 0.78, -1.2, 1.2, hard ? M.frame : P);
  t.sides(1.9, 3.0, 0.52, 0.58, 0.72, 1.2, M.frame);
  t.cab({ a: [1.95, 3.12], y: [0.74, 1.76, 2.5], w: 1.12, m: P, roof: F, rake: 0.14, tuck: 0.09, rf: 0.2, bow: 0.1, dome: 0.18, win: [[2.24, 2.92, 0.07]], door: [2.12, 3.0], front: hard ? [[-0.86, 0.86]] : [[-0.86, -0.015], [0.015, 0.86]] });
  t.sides(3.4, 4.6, 0.56, 1.02, 0.6, 1.1, M.frame); t.mirror(2.05, 2.15, 1.08); t.tail(L - 0.02, 0.96, 0.98); return t.done();
}

export const TRUCK_LEN = Object.fromEntries(Object.entries(TRUCKS).map(([id, d]) => [id, d.L]));
const bases = new Map();
// Model auta s nákladem: podvozek s kabinou se staví jednou, nástavba podle zboží a naplnění (0, 1/3, 2/3, 1) zvlášť.
export function buildTruck(id, cargo, full, look) {
  const d = TRUCKS[id], mail = cargo === 'mail', key = id + mail; if (!bases.has(key)) bases.set(key, d.make(mail));
  const b = bases.get(key), g = b.group.clone(); g.add(cargoBody(d.L, d.bed, cargo, full, look).group); return spin(g, b);
}
