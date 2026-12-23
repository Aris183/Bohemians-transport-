// 3D elektrická auta a elektrobusy podle src/eras.js (modely s electric, klíč = id). Zapojují je trucks3d.js a buses3d.js; stavebnice je v road.js.
// Zdroje rozměrů a co je odhad: NAVRH-fotky-modelu.md, část Elektrická vozidla. Tvary, okna, dveře a barvy jsou odhad bez porovnání s fotkou.
import { both, mat } from './common.js';
import { road, paint, busBody, M } from './road.js';

const TINT = mat(0x1f2a32, 0.4, 0.1);   // tmavší sklo: na šikmém čele by se obyčejné odlesky skoro ztratilo
const panes = (a0, a1, n, g) => Array.from({ length: n }, (_, i) => { const w = (a1 - a0 + g) / n; return [a0 + i * w, a0 + (i + 1) * w - g]; });
// Čelní sklo; slant = o kolik níž sahá na straně dveří (typický znak karoserie Solaris). Skládá se ze svislých pruhů, ať má šikmou spodní hranu.
function windscreen(t, H, z, y0, y1, slant) {
  if (!slant) { t.window(H, 'F', -z, z, y0, y1, { nu: 12, edge: 0.05, r: 0.12 }); return; }
  const n = 12; for (let i = 0; i < n; i++) { const a = -z + 2 * z * i / n, low = y0 - slant * (i / (n - 1)) ** 1.5; t.decal(H, 'F', a, a + 2 * z / n, low - 0.05, y1 + 0.05, M.rubber, { r: 0 }); t.decal(H, 'F', a, a + 2 * z / n, low, y1, M.glass, { r: 0, k: 2 }); }
}
// Nízkopodlažní elektrobus: bez výfuku a mřížky chladiče, na střeše schránky s bateriemi a klimatizací.
// o = { low, up, roof = barvy, y, ax, win, doors, bat: [[a0, a1, výška], …], slant, stripe = [od, do, barva] šikmý pruh vzadu, rail = lišty pro nabíjení přes střechu }
function ebus(L, o) {
  const t = road(L), P = c => paint(c, 0.42), W = { r: 0.49, w: 0.27, rim: 'disc', c: o.rim || 0xc6c9cc, n: 10 }, w = o.w || 1.275, [y0, , y2, y3] = o.y, R = P(o.roof), A = P(o.accent);
  t.axle({ a: o.ax[0], z: w + 0.015, ...W }); t.axle({ a: o.ax[1], z: w + 0.015, dual: true, ...W });
  const H = busBody(t, { w, y: o.y, low: P(o.low), up: P(o.up), roof: R, rake: o.rake, back: 0.06, rf: o.rf, rb: 0.16, bow: o.bow, chin: 0.06, tuck: 0.05, win: panes(o.win[0], o.win[1], o.win[2], 0.05), doors: o.doors, doorGlass: true, doorM: A, ax: o.ax, r: 0.49, arch: 0.09, edge: 0, sill: 0.03, head: 0.08 });
  windscreen(t, H, 1.1, o.glass[0], o.glass[1], o.slant); t.decal(H, 'F', -0.95, 0.95, o.sign, o.sign + 0.24, M.dark, { nu: 6, r: 0.03, k: 2 }); t.decal(H, 'F', -0.72, 0.72, o.sign + 0.05, o.sign + 0.19, M.orange, { nu: 5, r: 0.01, k: 3 });
  t.window(H, 'L', 0.55, o.win[0] - 0.1, o.y[1] - 0.12, y2 - 0.1, { edge: 0.03 });   // okno řidiče
  both(s => { t.decal(H, 'F', s * 0.88 - 0.17, s * 0.88 + 0.17, 0.62, 0.8, M.lamp, { nu: 3, r: 0.08, k: 2 }); t.decal(H, 'B', s * 1.02 - 0.09, s * 1.02 + 0.09, 0.8, 1.35, M.red, { r: 0.03 }); });
  t.decal(H, 'F', -0.5, 0.5, y0 + 0.06, y0 + 0.2, M.dark, { nu: 4, r: 0.03 }); t.window(H, 'B', -0.95, 0.95, 1.65, y2 - 0.2, { nu: 2, edge: 0.04 });
  if (o.stripe) { const [a0, a1] = o.stripe; t.decal(H, 'S', a0, a1, y0 + 0.02, o.y[1] - 0.03, A, { r: 0, lean: [0.45, 0.45] }); }
  t.decal(H, 'S', L - 0.95, L - 0.3, y0 + 0.25, y0 + 0.6, M.dark, { r: 0.03 });   // dvířka zásuvky a větrání vzadu
  o.bat.forEach(([a0, a1, h]) => { const y = y3 - 0.05; t.hull([{ y: y - 0.12, a: [a0, a1], w: 0.98, rf: 0.12, rb: 0.12 }, { y: y + h - 0.08, a: [a0 + 0.06, a1 - 0.06], w: 0.94, rf: 0.12, rb: 0.12 }, { y: y + h, a: [a0 + 0.16, a1 - 0.16], w: 0.84, rf: 0.12, rb: 0.12 }], R); t.sides(a0 + 0.25, a1 - 0.25, y + 0.04, y + h - 0.12, 0.93, 0.985, M.hub); });
  if (o.rail) both(s => { t.box(o.rail, o.rail + 1.6, y3 + 0.16, y3 + 0.22, s * 0.38, s * 0.46, M.chrome); [0.1, 1.45].forEach(q => t.box(o.rail + q, o.rail + q + 0.05, y3 - 0.05, y3 + 0.18, s * 0.38, s * 0.46, M.frame)); });
  t.mirror(0.2, 2.15, 1.12); return t.done();
}

export const E_BUSES = {
  // SOR EBN 10,5 (2010): kratší hranatý autobus s rovnými boky a vysokým čelním sklem.
  sor_ebn: { L: 10.37, make: () => ebus(10.37, { low: 0xf0f2f1, up: 0x2f353b, roof: 0xf0f2f1, accent: 0x3f9a4a, w: 1.25, y: [0.34, 1.12, 2.5, 2.8], ax: [2.6, 7.5], win: [1.8, 10.05, 6], doors: [[0.5, 1.6, 2], [4.4, 5.65, 2], [8.35, 9.45, 2]], rake: 0.12, rf: 0.16, bow: 0.08, glass: [1.0, 2.2], sign: 2.26, stripe: [6.0, 6.55], bat: [[3.6, 5.4, 0.2]] }) },
  // Škoda Perun 26BB (2013): karoserie Solaris Urbino 12, sklo na straně dveří sahá níž; na střeše schránky a lišty pro rychlé nabíjení (verze HP).
  skoda_perun: { L: 12, make: () => ebus(12, { low: 0x2f9e58, up: 0x2c333a, roof: 0xf1f3f2, accent: 0x2f9e58, y: [0.32, 1.08, 2.56, 2.9], ax: [2.7, 8.6], win: [1.9, 11.6, 7], doors: [[0.5, 1.75, 2], [5.25, 6.5, 2], [9.35, 10.6, 2]], rake: 0.3, rf: [0.34, 0.45], bow: 0.18, glass: [1.2, 2.32], slant: 0.36, sign: 2.38, rail: 2.1, bat: [[4.4, 7.4, 0.32], [8.1, 10.9, 0.32]] }) },
  // Škoda E’City 12, 36BB (2021): karoserie Temsa, tmavý pás oken a souvislý kryt baterií; červená a světle šedá pro Prahu.
  skoda_ecity: { L: 12.1, make: () => ebus(12.1, { low: 0xc22a24, up: 0x2a3036, roof: 0xd9dde0, accent: 0xc22a24, y: [0.32, 1.06, 2.6, 2.94], ax: [2.75, 8.55], win: [1.95, 11.7, 6], doors: [[0.55, 1.85, 2], [5.2, 6.5, 2], [9.35, 10.65, 2]], rake: 0.2, rf: [0.26, 0.36], bow: 0.14, glass: [0.95, 2.36], sign: 2.42, rim: 0x7c8186, bat: [[1.3, 9.9, 0.36]] }) },
};

export const E_TRUCKS = {
  // Tesla Semi (2022): tahač se špičatou přídí, sklem přes celé čelo a dvěma hnacími nápravami vzadu. Náklad veze krátký jednonápravový návěs, aby se vešel na silnici i do zastávky (návěs je herní odhad).
  tesla_semi: { L: 12.1, bed: { a: [4.05, 12.05], w: 1.24, y: 1.3, h: 0.7, side: 0x59636b, steel: true, boxH: 3.6 }, make(mail) {
    const t = road(12.1), P = paint(mail ? 0xd9a62b : 0xe9ecee, 0.34), D = M.dark, W = { r: 0.5, w: 0.28, rim: 'full', c: 0x3b4046, seg: 14 };
    t.frame(1.2, 6.6, 0.62, 0.84, 0.42); t.frame(8.6, 11.95, 0.72, 1.06, 0.45);
    t.axle({ a: 1.38, z: 1.23, ...W }); [4.75, 6.05, 10.4].forEach(a => t.axle({ a, z: 1.23, dual: true, ...W }));
    const a1 = 3.75, H = t.hull([{ y: 0.34, a: [0.28, a1], w: 1.12, m: D }, { y: 0.52, a: [0.08, a1], w: 1.2 }, { y: 0.9, a: [0, a1], w: 1.24 }, { y: 1.3, a: [0.1, a1], w: 1.25 }, { y: 1.7, a: [0.42, a1], w: 1.25 }, { y: 2.3, a: [0.98, a1], w: 1.22 }, { y: 2.85, a: [1.5, a1], w: 1.18 }, { y: 3.3, a: [1.98, a1], w: 1.13, rf: [0.8, 0.8] }, { y: 3.6, a: [2.42, a1 - 0.02], w: 1.04, rf: [0.6, 0.7], bow: 0.22 }, { y: 3.74, a: [2.85, a1 - 0.08], w: 0.88, rf: [0.4, 0.5], bow: 0.12 }].map(r => ({ rf: [0.5, 0.85], rb: 0.08, bow: 0.26, ...r })), P);
    t.decal(H, 'F', -1.02, 1.02, 1.72, 2.92, M.rubber, { nu: 16, r: 0.1 }); t.decal(H, 'F', -0.98, 0.98, 1.77, 2.87, TINT, { nu: 16, r: 0.09, k: 2 });
    t.window(H, 'S', 1.95, 2.95, 1.75, 2.62, { edge: 0.05, r: 0.08, lean: [0.55, -0.1], m: TINT });
    [2.0, 3.12].forEach(a => t.decal(H, 'S', a - 0.01, a + 0.01, 0.6, 1.66, M.rubber, { r: 0 })); t.decal(H, 'F', -1.0, 1.0, 1.16, 1.21, M.lamp, { nu: 14, r: 0 }); both(s => t.decal(H, 'F', s * 0.82 - 0.2, s * 0.82 + 0.2, 1.05, 1.17, M.lamp, { nu: 4, r: 0.03, k: 2 }));
    t.decal(H, 'F', -0.75, 0.75, 0.42, 0.62, D, { nu: 10, r: 0.03 }); t.arch(H, 1.38, 0.5, 0.57, 0.36);
    t.sides(2.35, 4.1, 0.42, 1.1, 1.02, 1.2, P); t.box(2.2, 4.1, 0.45, 1.0, -1.0, 1.0, M.frame);   // baterie mezi nápravami pod kabinou a kryt boku
    t.h.cylY(0.5, 0.86, 1.1, t.X(5.4), 0, M.frame, 18); [4.75, 6.05].forEach(a => t.fender({ a, y: 0.5, r: 0.56, g0: 30, g1: 150, z0: 0.62, z1: 1.23, m: M.frame, crown: 0.01, n: 5 }));
    t.sides(7.5, 7.62, 0.3, 1.1, 0.75, 0.87, M.frame); t.sides(8.2, 9.05, 0.45, 0.5, 1.1, 1.18, M.frame);   // opěrné nohy a boční zábrana návěsu
    t.mirror(1.75, 1.95, 1.2, P); t.tail(12.08, 0.9, 0.95); return t.done(); } },
};
