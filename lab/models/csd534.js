// ČSD 534.0 – pětispřežní nákladní parní lokomotiva s vlečným tendrem 818.0, poválečné provedení 534.03. Předloha: fotografie stroje 534.0301 (cs.wikipedia.org, soubor „ČSD 534.0.jpg“; v projektu není).
// Ze stránky: kola 1 310 / 880 mm, zdvih 632 mm, osa kotle 3 100 mm nad kolejí, tři dómy, uspořádání 1´E. Odhad podle fotografie: délka, rozvor, rozměry budky, plechů a tendru.
import { THREE, steamMats, mat, both, zb, helpers, spokeWheel, heusinger, plate, rivets, bake, split } from './common.js';

export const PARTS_534 = [[3.35, 4.2, -0.2], [-5.95, -4.7, -7.4]];   // stroj a tendr: střed, přední a zadní opěrný bod na koleji (m od středu celé lokomotivy, dopředu +)

export function buildCsd534(number = '534 0301') {
  const L = 18.9, X = s => L / 2 - s, g = new THREE.Group(), gt = new THREE.Group(), h = helpers(g), { add, box, cylX, cylY, cylZ, lathe, latheX, pipe, bar, side, cross, group, into } = h, rv = [], rt = [];
  const M = { ...steamMats(), red: mat(0xc23620, 0.5, 0.1), line: mat(0xc8402c, 0.6, 0), tire: mat(0x54575c, 0.45, 0.6), gear: mat(0x6d7074, 0.4, 0.7) };
  const R = 0.655, BY = 3.1, AX = [4.65, 6.05, 7.45, 8.85, 10.25].map(X), RB = 2.0;   // hnací kola, osa kotle, spřažené nápravy, výška ochozu
  const line = (pts, z, close = false) => { const p = close ? [...pts, pts[0]] : pts; for (let i = 1; i < p.length; i++) bar([p[i - 1][0], p[i - 1][1], z], [p[i][0], p[i][1], z], 0.022, 0.008, M.line); };   // červená linka na boku

  // ---- rám, plošina, čelník, nárazníky ----
  both(s => { box(X(12.1), X(0.62), 0.75, 1.45, ...zb(s, 0.48, 0.56), M.soot); });
  box(X(0.72), X(0.6), 0.85, 1.32, -1.45, 1.45, M.black); box(X(1.95), X(0.6), 1.3, 1.36, -1.45, 1.45, M.edge); box(X(12.2), X(12.05), 0.8, 1.5, -1.3, 1.3, M.black);
  const buffer = (x, d) => both(s => { const z = s * 0.875, c = (r, a, b, m) => cylX(r, x + d * a, x + d * b, 1.06, z, m, 20); c(0.15, 0, 0.3, M.black); c(0.085, 0.3, 0.54, M.steel); c(0.225, 0.54, 0.6, M.edge); });
  for (const [x, d] of [[X(18.3), -1], [X(0.6), 1]]) { into(d > 0 ? g : gt); buffer(x, d); add(new THREE.TorusGeometry(0.08, 0.028, 6, 14, Math.PI * 1.5), M.steel, x + d * 0.24, 1.03, 0).rotation.y = d > 0 ? 0 : Math.PI; cylX(0.04, x, x + d * 0.18, 1.05, 0, M.steel, 10); both(s => pipe([[x, 0.98, s * 0.4], [x + d * 0.16, 0.9, s * 0.4], [x + d * 0.17, 0.55, s * 0.36], [x + d * 0.05, 0.45, s * 0.3]], 0.03, M.soot)); }
  both(s => { const z = s * 0.98;   // světlomety, madla a smetadla vpředu
    cylX(0.13, X(1.02), X(0.72), 1.62, z, M.black, 22); cylX(0.15, X(0.74), X(0.7), 1.62, z, M.edge, 22); cylX(0.12, X(0.71), X(0.685), 1.62, z, M.lamp, 22); box(X(0.95), X(0.8), 1.36, 1.5, z - 0.06, z + 0.06, M.black);
    pipe([[X(0.68), 1.34, s * 1.38], [X(0.68), 2.1, s * 1.38], [X(0.74), 2.2, s * 1.38], [X(0.95), 2.2, s * 1.38], [X(1.02), 2.1, s * 1.38], [X(1.02), 1.34, s * 1.38]], 0.018, M.edge);
    box(X(1.35), X(1.29), 0.16, 1.3, z - 0.22, z - 0.17, M.soot); box(X(0.95), X(0.6), 0.52, 0.55, s * 1.2 - 0.15, s * 1.2 + 0.15, M.edge); box(X(0.7), X(0.66), 0.52, 0.86, s * 1.2 - 0.14, s * 1.2 - 0.1, M.edge); });
  // šikmý plech mezi plošinou a dýmnicí se stupátky
  { const o = box(-0.75, 0.75, -0.02, 0.02, -1.0, 1.0, M.black); o.position.set(X(1.55), 1.82, 0); o.rotation.z = -Math.atan2(0.95, 1.15); for (const [a, z] of [[0.18, -0.6], [0.18, 0.6], [-0.3, -0.6], [-0.3, 0.6]]) { const q = box(-0.13, 0.13, 0.021, 0.026, -0.2, 0.2, M.inner); q.position.set(X(1.55) - a * 0.77 * -1, 1.82 - a * 0.64 + 0.022, z); q.rotation.z = o.rotation.z; } }
  box(X(4.2), X(1.95), 1.35, 2.35, -0.62, 0.62, M.soot);   // sedlo dýmnice

  // ---- kotel ----
  cylX(0.95, X(4.3), X(1.75), BY, 0, M.soot, 48); cylX(0.88, X(9.6), X(4.28), BY, 0, M.black, 48); cylX(0.93, X(10.75), X(8.9), BY - 0.03, 0, M.black, 48); cross([[-0.92, BY], [0.92, BY], [0.86, 1.5], [-0.86, 1.5]], X(10.7), X(8.95), M.black);
  for (const s of [5.3, 6.7, 8.1]) cylX(0.892, X(s + 0.02), X(s - 0.02), BY, 0, M.line, 48); for (const s of [1.8, 4.25]) cylX(0.965, X(s + 0.04), X(s - 0.04), BY, 0, M.edge, 48);
  latheX([[0, 0.2], [0.25, 0.185], [0.5, 0.13], [0.7, 0.05], [0.76, 0.015], [0.78, 0]], X(1.76), BY, 0, M.black, 48); cylX(0.9, X(1.77), X(1.735), BY, 0, M.edge, 48); add(new THREE.TorusGeometry(0.79, 0.022, 6, 48), M.black, X(1.73), BY, 0).rotation.y = Math.PI / 2;
  add(new THREE.TorusGeometry(0.14, 0.02, 6, 24), M.steel, X(1.48), BY, 0).rotation.y = Math.PI / 2; [0, 1.05, 2.1].forEach(a => { box(X(1.49), X(1.47), BY - 0.13, BY + 0.13, -0.012, 0.012, M.steel).rotation.x = a; }); cylX(0.035, X(1.6), X(1.44), BY, 0, M.steel, 12);
  for (const y of [-0.38, 0.38]) box(X(1.76), X(1.68), BY + y - 0.03, BY + y + 0.03, -0.86, -0.35, M.edge);   // závěsy dvířek
  for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832; rv.push([X(1.73), BY + Math.sin(a) * 0.86, Math.cos(a) * 0.86]); } for (const s of [1.86, 4.18]) for (let i = 0; i < 22; i++) { const a = -0.4 + i / 21 * 3.94; rv.push([X(s), BY + Math.sin(a) * 0.95, Math.cos(a) * 0.95]); }
  lathe([[0.52, -0.12], [0.42, 0.02], [0.33, 0.12], [0.31, 0.32], [0.36, 0.38], [0.44, 0.41], [0.44, 0.47], [0.38, 0.48], [0.3, 0.44], [0.26, 0.2], [0, 0.2]], X(2.55), 4.0, 0, M.soot);   // nízký široký komín
  const dome = (s, r, top) => lathe([[r + 0.13, -0.22], [r + 0.03, -0.06], [r, 0.02], [r, top - 0.13], [r - 0.04, top - 0.05], [r - 0.13, top], [0, top + 0.02]], X(s), 3.93, 0, M.black);
  dome(4.75, 0.5, 0.56); dome(6.3, 0.47, 0.56); dome(7.75, 0.47, 0.56);
  cylX(0.12, X(3.35), X(2.95), 4.16, 0.52, M.black, 20); cylX(0.16, X(3.2), X(3.1), 4.16, 0.52, M.edge, 20); pipe([[X(3.1), 4.28, 0.52], [X(3.1), 4.42, 0.52], [X(3.02), 4.46, 0.5]], 0.03, M.edge);   // turbodynamo u komína
  for (const z of [-0.13, 0.13]) lathe([[0.06, 0], [0.06, 0.2], [0.08, 0.22], [0.08, 0.28], [0.02, 0.32], [0, 0.36]], X(9.1), 3.96, z, M.brass, 14); lathe([[0.03, 0], [0.03, 0.16], [0.05, 0.18], [0.05, 0.32], [0, 0.34]], X(9.55), 3.98, 0.3, M.brass, 14);
  both(s => {   // písková potrubí, přívod vody, zábradlí a armatury na kotli
    for (let i = 0; i < 5; i++) { const q = 6.05 + i * 0.13, e = 5.2 + i * 0.75; pipe([[X(q), 4.25, s * 0.42], [X(q), 4.05, s * 0.62], [X(q + (e - q) * 0.35), 3.45, s * 0.93], [X(q + (e - q) * 0.7), 2.8, s * 0.95], [X(e), 2.1, s * 0.98]], 0.018, M.edge); }
    pipe([[X(5.05), 4.2, s * 0.4], [X(5.35), 3.8, s * 0.72], [X(5.5), 3.1, s * 0.95], [X(5.6), 2.05, s * 1.0]], 0.035, M.edge);
    for (const y of [3.28, 2.98]) pipe([[X(4.25), y, s * 1.02], [X(7), y, s * 1.02], [X(10.5), y, s * 1.02]], 0.016, M.edge); for (const q of [4.6, 6.2, 7.8, 9.4]) cylZ(0.012, ...zb(s, 0.86, 1.03), X(q), 3.28, M.steel, 6), cylZ(0.012, ...zb(s, 0.86, 1.03), X(q), 2.98, M.steel, 6);
    for (const q of [9.2, 9.65, 10.1]) cylZ(0.05, ...zb(s, 0.6, 0.78), X(q), 3.68, M.edge, 10);
    // ochoz, kryt válce, usměrňovací plechy s červenou linkou
    box(X(10.6), X(3.2), RB, RB + 0.05, ...zb(s, 0.6, 1.47), M.edge); box(X(10.6), X(3.7), RB - 0.16, RB + 0.05, ...zb(s, 1.44, 1.47), M.black); line([[X(10.5), RB + 0.03], [X(4.3), RB + 0.03]], s * 1.473);
    const e = [[X(4.3), RB], [X(4.3), 3.55], [X(4.1), 3.88], [X(1.98), 3.88], [X(1.62), 3.5], [X(1.62), 1.38], [X(1.95), 1.38], [X(2.35), 1.55], [X(2.75), RB]];
    side(e, ...zb(s, 1.43, 1.46), M.black); const inset = e.map(([x, y]) => [x + (x < X(2.9) ? 0.04 : x > X(2) ? -0.04 : 0), y + (y > 3.4 ? -0.04 : 0.04)]); line(inset, s * 1.465, true);
    for (const q of [2.3, 3.6]) pipe([[X(q), 3.4, s * 1.43], [X(q), 3.35, s * 0.9]], 0.018, M.edge);
    box(X(3.72), X(2.92), 0.38, 1.98, ...zb(s, 1.44, 1.47), M.black); line([[X(3.68), 0.42], [X(3.68), 1.28], [X(2.96), 1.28], [X(2.96), 0.42]], s * 1.475, true);
    // válec, šoupátková komora, přední vedení pístu
    cylX(0.37, X(3.82), X(2.85), 0.74, s * 1.1, M.black, 28); cylX(0.4, X(2.88), X(2.8), 0.74, s * 1.1, M.edge, 28); cylX(0.26, X(2.8), X(2.72), 0.74, s * 1.1, M.black, 22); cylX(0.075, X(2.72), X(2.2), 0.74, s * 1.1, M.black, 14); cylX(0.4, X(3.88), X(3.8), 0.74, s * 1.1, M.edge, 28);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; rv.push([X(2.795), 0.74 + Math.sin(a) * 0.35, s * 1.1 + Math.cos(a) * 0.35]); }
    cylX(0.21, X(3.95), X(2.72), 1.42, s * 1.1, M.black, 24); cylX(0.235, X(2.76), X(2.68), 1.42, s * 1.1, M.edge, 24); cylX(0.13, X(2.68), X(2.58), 1.42, s * 1.1, M.edge, 18); box(X(3.8), X(2.9), 0.5, 1.6, ...zb(s, 0.55, 0.95), M.soot);
    pipe([[X(3.0), 2.4, s * 0.8], [X(3.15), 2.0, s * 1.05], [X(3.3), 1.6, s * 1.1]], 0.1, M.soot, undefined, 8);
    // vodítka křižáku, nosič kulisy, vzduchojemy
    for (const y of [0.89, 0.6]) box(X(5.2), X(3.85), y - 0.02, y + 0.02, s * 1.1 - 0.05, s * 1.1 + 0.05, M.steel); box(X(5.28), X(5.18), 0.93, RB, ...zb(s, 0.56, 1.16), M.soot); box(X(5.75), X(5.62), 1.35, RB, ...zb(s, 0.9, 1.24), M.soot);
    cylX(0.17, X(10.1), X(7.7), 1.68, s * 1.16, M.black, 20); bar([X(5.4), 1.82, s * 1.27], [X(10.6), 1.9, s * 1.27], 0.035, 0.02, M.steel); box(X(8.35), X(6.6), RB + 0.05, RB + 0.27, ...zb(s, 1.02, 1.3), M.black); cylX(0.09, X(8.7), X(6.4), RB + 0.18, s * 1.3, M.edge, 12);
    pipe([[X(11.9), 0.95, s * 1.3], [X(11.2), 0.92, s * 1.3], [X(10.95), 1.1, s * 1.28], [X(10.8), 1.9, s * 1.2]], 0.045, M.edge); cylX(0.12, X(11.6), X(11.1), 1.05, s * 1.28, M.edge, 14);   // injektor pod budkou
  });
  box(X(10.7), X(8.2), 0.62, 1.5, -0.5, 0.5, M.soot);   // popelník
  { const px = X(3.6), pz = -1.15, st = (r, a, b, m) => cylY(r, a, b, px, pz, m, 20); st(0.17, 2.05, 2.5, M.black); st(0.2, 2.5, 2.56, M.edge); st(0.08, 2.56, 2.7, M.steel); st(0.2, 2.7, 2.76, M.edge); st(0.16, 2.76, 3.2, M.black); st(0.19, 3.2, 3.25, M.edge); for (let i = 0; i < 6; i++) st(0.2, 2.1 + i * 0.065, 2.125 + i * 0.065, M.edge); }   // vzduchový kompresor za levým plechem

  // ---- budka ----
  const C0 = 10.55, C1 = 12.1, CZ = 1.5;
  both(s => { const w = [[X(C1), 1.62], [X(C0), 1.62], [X(C0), 3.0], [X(C0 + 0.18), 3.82], [X(C1), 3.82]];
    side(w, ...zb(s, CZ - 0.035, CZ), M.black, [[[X(C1 - 0.12), 2.98], [X(11.35), 2.98], [X(11.35), 3.62], [X(C1 - 0.12), 3.62]], [[X(11.27), 2.98], [X(C0 + 0.13), 2.98], [X(C0 + 0.27), 3.62], [X(11.27), 3.62]]]);
    add(new THREE.PlaneGeometry(1.4, 0.66), M.glass, X(11.35), 3.3, s * (CZ - 0.03)); box(X(C1), X(C0), 2.9, 2.95, ...zb(s, CZ, CZ + 0.05), M.edge); line([[X(C1 - 0.06), 1.72], [X(C0 + 0.07), 1.72], [X(C0 + 0.07), 2.82], [X(C1 - 0.06), 2.82]], s * (CZ + 0.006), true); line([[X(C1 - 0.05), 3.72], [X(C0 + 0.22), 3.72]], s * (CZ + 0.006));
    for (let q = C0 + 0.06; q < C1; q += 0.1) rv.push([X(q), 1.66, s * CZ], [X(q), 3.78, s * CZ]);
    const p = plate(number, 0.5, 0.17); p.position.set(X(11.3), 2.5, s * (CZ + 0.012)); if (s < 0) p.rotation.y = Math.PI; g.add(p);
    for (const q of [12.02, 12.55]) pipe([[X(q), 1.5, s * 1.47], [X(q), 1.55, s * 1.54], [X(q), 2.75, s * 1.54], [X(q), 2.8, s * 1.47]], 0.018, M.steel); for (const y of [0.5, 0.9, 1.3]) box(X(12.05), X(11.6), y, y + 0.035, ...zb(s, 1.2, 1.5), M.edge); for (const q of [11.62, 12.03]) box(X(q) - 0.015, X(q) + 0.015, 0.5, 1.65, ...zb(s, 1.42, 1.45), M.edge); });
  const wall = (x, y0) => { cross([[-CZ, y0], [CZ, y0], [CZ, 3.82], [0, 4.55, -CZ, 3.82]], x - 0.02, x + 0.02, M.black, [[[0.93, 3.1], [1.36, 3.1], [1.36, 3.72], [0.93, 3.72]], [[-1.36, 3.1], [-0.93, 3.1], [-0.93, 3.72], [-1.36, 3.72]]]); both(s => { add(new THREE.PlaneGeometry(0.44, 0.62), M.glass, x, 3.41, s * 1.145).rotation.y = Math.PI / 2; }); };
  wall(X(C0 + 0.2), 1.62); box(X(C1), X(C0), 1.6, 1.66, -CZ, CZ, M.soot); box(X(11.0), X(10.7), 1.66, 3.75, -0.85, 0.85, M.soot); [[-0.3, 3.5], [0, 3.6], [0.3, 3.5]].forEach(([z, y]) => cylX(0.09, X(11.04), X(11.0), y, z, M.brass, 14));
  cross([[-CZ - 0.07, 3.78], [0, 4.53, CZ + 0.07, 3.78], [CZ + 0.07, 3.84], [0, 4.6, -CZ - 0.07, 3.84]], X(C1 + 0.35), X(C0 + 0.05), M.black);
  box(X(11.35), X(10.75), 4.1, 4.42, -0.5, 0.5, M.black); box(X(11.45), X(10.65), 4.42, 4.46, -0.58, 0.58, M.edge); both(s => { box(X(12.0), X(11.5), 4.05, 4.24, ...zb(s, 0.45, 0.85), M.edge); });   // větrák a klapky ve střeše

  // ---- tendr 818.0: tři nápravy, nižší nádrž na vodu, užší uhelný prostor ----
  into(gt); const T0 = 12.6, T1 = 18.2, TX = [13.85, 15.5, 17.15].map(X), tank = [[-1.5, 1.28], [1.5, 1.28], [1.5, 2.55], [1.5, 2.72, 1.33, 2.72], [-1.33, 2.72], [-1.5, 2.72, -1.5, 2.55]];
  cross(tank, X(T1), X(T0), M.black); cross([[-1.12, 2.7], [1.12, 2.7], [1.12, 3.5], [1.0, 3.62], [-1.0, 3.62], [-1.12, 3.5]], X(12.72), X(12.66), M.black);
  both(s => { side([[X(12.66), 2.7], [X(12.66), 3.62], [X(16.3), 3.62], [X(16.75), 2.7]], ...zb(s, 1.09, 1.13), M.black); box(X(16.3), X(12.66), 3.6, 3.65, ...zb(s, 1.07, 1.16), M.edge); for (const q of [13.6, 14.7, 15.8]) box(X(q) - 0.02, X(q) + 0.02, 2.7, 3.6, ...zb(s, 1.12, 1.17), M.edge);
    box(X(T1 + 0.05), X(12.4), 1.2, 1.3, ...zb(s, 0.7, 1.45), M.edge); for (let q = T0 + 0.08; q < T1; q += 0.11) rt.push([X(q), 1.36, s * 1.5], [X(q), 2.5, s * 1.5]); for (const q of [14.0, 15.4, 16.8]) for (let y = 1.45; y < 2.5; y += 0.11) rt.push([X(q), y, s * 1.5]);
    box(X(T1), X(12.7), 0.55, 1.22, ...zb(s, 0.93, 0.98), M.soot); TX.forEach(x => { box(x - 0.13, x + 0.13, 0.32, 0.68, ...zb(s, 0.95, 1.16), M.black); for (let i = 0; i < 5; i++) box(x - 0.55 + i * 0.09, x + 0.55 - i * 0.09, 1.08 - i * 0.045, 1.115 - i * 0.045, ...zb(s, 1.0, 1.1), M.edge); box(x - 0.03, x + 0.03, 0.66, 1.1, ...zb(s, 0.98, 1.12), M.edge); });
    lathe([[0.24, 0], [0.24, 0.12], [0.27, 0.13], [0.27, 0.17], [0, 0.18]], X(17.55), 2.7, s * 0.75, M.edge, 20); for (const y of [0.5, 0.9]) box(X(12.95), X(12.6), y, y + 0.035, ...zb(s, 1.2, 1.5), M.edge); box(X(12.63), X(12.6), 0.5, 1.25, ...zb(s, 1.42, 1.45), M.edge);
    cylX(0.12, X(T1 + 0.02), X(T1 + 0.2), 1.75, s * 1.05, M.black, 18); cylX(0.1, X(T1 + 0.2), X(T1 + 0.22), 1.75, s * 1.05, M.lamp, 18); box(X(T1 + 0.05), X(T1 + 0.02), 1.3, 2.85, s * 0.3 - 0.02, s * 0.3 + 0.02, M.edge); });
  for (let i = 0; i < 5; i++) box(X(T1 + 0.06), X(T1 + 0.03), 1.45 + i * 0.3, 1.48 + i * 0.3, -0.3, 0.3, M.edge); box(X(18.3), X(18.15), 0.85, 1.3, -1.4, 1.4, M.black); box(X(16.75), X(12.66), 2.7, 2.95, -1.1, 1.1, M.coal);
  { const o = add(new THREE.PlaneGeometry(3.9, 2.16, 18, 11), M.coal, X(14.55), 3.1, 0), p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), n = Math.sin(x * 12.9 + y * 78.2) * 43758.5; p.setZ(i, 0.42 - x * -0.02 - Math.abs(y) * 0.2 - Math.max(0, -x - 1.2) * 0.75 + (n - Math.floor(n)) * 0.13); } o.geometry.computeVertexNormals(); o.rotation.x = -Math.PI / 2; }
  { const p = plate(number, 0.5, 0.17); p.position.set(X(T1 + 0.03), 2.35, 0.7); p.rotation.y = -Math.PI / 2; gt.add(p); into(g); const f = plate(number, 0.62, 0.23); f.position.set(X(1.5), BY + 0.48, 0); f.rotation.y = Math.PI / 2; g.add(f); box(X(1.72), X(1.51), BY + 0.42, BY + 0.54, -0.2, 0.2, M.edge); }

  // ---- kola a rozvod ----
  const roll = [], rollT = [], axle = (x, r, o, list = roll) => { const w = group(x, r); cylZ(0.085, -0.72, 0.72, 0, 0, M.steel, 10, w); both(s => { const q = new THREE.Group(); q.rotation.z = s > 0 ? 0 : Math.PI / 2; w.add(q); spokeWheel(h, q, s * 0.76, s, { r, tire: M.tire, body: M.red, steel: M.steel, ...o }); }); list.push(a => { w.rotation.z = a * R / r; }); };
  AX.forEach((x, i) => axle(x, R, { n: 13, pin: 0.316, pinZ: i === 2 ? 1.24 : 1.0, weight: i === 2 ? 0.95 : 0.55 })); axle(X(2.1), 0.44, { n: 9 }); into(gt); TX.forEach(x => axle(x, 0.5, { n: 9, body: M.soot }, rollT)); into(g);
  const rods = [1, -1].map(s => { const f = heusinger(h, { s, axles: AX, drive: 2, r: R, crank: 0.316, len: 2.85, cylY: 0.74, valveX: X(4.35), valveY: 1.42, link: [X(5.69), 1.5, 0.5], zSide: 0.95, zMain: 1.1, M, barMat: M.red, gearMat: M.gear, eccR: 0.15 }); return a => f(s > 0 ? a : a + Math.PI / 2); });
  rivets(g, rv, M.edge, 0.016); rivets(gt, rt, M.edge, 0.016); bake(g); bake(gt);
  const [[c0], [c1]] = PARTS_534, [stroj, tendr] = split([[g, c0], [gt, c1]]), update = a => { roll.forEach(f => f(a)); rods.forEach(f => f(a)); }, turn = a => rollT.forEach(f => f(a)); update(0.6); turn(0.6);
  return { group: stroj, at: c0, update, radius: R, chimney: new THREE.Vector3(X(2.55) - c0, 4.5, 0), length: 12.6, tender: { group: tendr, at: c1, update: turn, radius: R, length: 6.6 } };
}
