// ČSD 423.0 „Velký bejček“ – tendrová parní lokomotiva 1´D 1´ pro místní dráhy, provedení se společným krytem dómů a litinovým komínem.
// Předloha: výkres s rozměry „ČSD Class 423.0.png“ a boční fotografie stroje 423.094, obojí z cs.wikipedia.org (v projektu nejsou). Z výkresu: délka 11 920 mm, všechny nápravy, osa kotle 2 620 mm, výška 4 440 mm, poloha komína. Z fotografie: souvislé vodojemy až dozadu, úzký uhlák nad nimi, vyvýšená plošina nad válci, tvar budky, válců a krytu dómů, barvy.
import { THREE, steamMats, mat, both, zb, helpers, rrect, spokeWheel, heusinger, plate, rivets, bake } from './common.js';

export function buildCsd423(number = '423 094') {
  const L = 11.92, X = s => L / 2 - s, g = new THREE.Group(), h = helpers(g), { add, box, cylX, cylY, cylZ, lathe, latheX, pipe, side, cross, group } = h, rv = [];
  const M = { ...steamMats(), red: mat(0xb8301f, 0.5, 0.1), tire: mat(0x55585d, 0.45, 0.6), gear: mat(0x9a968c, 0.4, 0.6), line: mat(0x8e3226, 0.6, 0) };
  const R = 0.575, BY = 2.62, BR = 0.72, AX = [8.11, 6.61, 5.26, 3.91].map(X).reverse(), W = 1.45, FY = 1.28, P = 1.74;   // nápravy zepředu dozadu, osa a poloměr kotle, šířka vodojemů, výška spodní plošiny

  // ---- rám, ochoz, čelníky ----
  both(s => { box(X(11.25), X(0.62), 0.6, 1.5, ...zb(s, 0.48, 0.55), M.soot); box(X(11.3), X(8.9), FY - 0.22, FY + 0.1, ...zb(s, W - 0.3, W - 0.26), M.soot);
    box(X(1.2), X(0.58), FY - 0.03, FY + 0.02, ...zb(s, 0.5, W), M.edge); box(X(2.85), X(1.05), P - 0.05, P, ...zb(s, 0.5, W), M.edge); box(X(2.85), X(1.05), P - 0.14, P, ...zb(s, W - 0.03, W), M.black); side([[X(1.2), FY], [X(1.2), P], [X(1.02), P], [X(0.85), FY]], ...zb(s, W - 0.35, W - 0.31), M.black); });   // spodní plošina u čelníku, vyvýšená nad válci
  for (const [a, b, d] of [[0.7, 0.58, 1], [11.34, 11.22, -1]]) {
    const f = X(d > 0 ? b : a); box(X(a), X(b), 0.8, FY + 0.02, -W, W, M.black);
    both(s => { const z = s * 0.875, c = (r, p, q, m) => cylX(r, f + d * p, f + d * q, 1.06, z, m, 20); c(0.15, 0, 0.26, M.black); c(0.085, 0.26, 0.52, M.steel); c(0.215, 0.52, 0.58, M.edge);
      box(f - d * 0.2, f - d * 0.13, 0.16, 0.8, s * 0.86, s * 0.94, M.soot); pipe([[f, 0.95, s * 0.4], [f + d * 0.14, 0.88, s * 0.4], [f + d * 0.15, 0.55, s * 0.38], [f + d * 0.04, 0.42, s * 0.34]], 0.028, M.soot);
      const lx = d > 0 ? f - 0.1 : X(11.52), FY = d > 0 ? 1.28 : 1.62; box(lx - 0.05, lx + 0.05, FY, FY + 0.16, z - 0.05, z + 0.05, M.black); cylX(0.12, lx - 0.12, lx + 0.12, FY + 0.26, z, M.black, 20); cylX(0.135, lx + d * 0.1, lx + d * 0.14, FY + 0.26, z, M.edge, 20); cylX(0.11, lx + d * 0.135, lx + d * 0.15, FY + 0.26, z, M.lamp, 20);
      for (const y of [0.45, 0.82]) box(f - d * 0.45, f - d * 0.12, y, y + 0.03, ...zb(s, 1.18, W), M.edge); box(f - d * 0.45, f - d * 0.42, 0.45, FY, ...zb(s, W - 0.04, W), M.edge);
      pipe([[f - d * 0.06, FY, s * 1.36], [f - d * 0.06, FY + 0.75, s * 1.36], [f - d * 0.14, FY + 0.85, s * 1.36], [f - d * 0.4, FY + 0.85, s * 1.36]], 0.016, M.edge); });
    add(new THREE.TorusGeometry(0.075, 0.026, 6, 14, Math.PI * 1.5), M.steel, f + d * 0.22, 1.03, 0).rotation.y = d > 0 ? 0 : Math.PI; cylX(0.038, f, f + d * 0.16, 1.05, 0, M.steel, 10);
  }

  // ---- kotel, dýmnice, komín, společný kryt dómů ----
  cylX(BR, X(7.3), X(1.8), BY, 0, M.black, 44); cylX(BR + 0.04, X(1.84), X(0.56), BY, 0, M.soot, 44); cylX(BR + 0.055, X(1.86), X(1.78), BY, 0, M.edge, 44); cylX(BR + 0.055, X(0.62), X(0.54), BY, 0, M.edge, 44);
  latheX([[0, 0.2], [0.22, 0.185], [0.45, 0.13], [0.6, 0.06], [0.66, 0.015], [0.68, 0]], X(0.55), BY, 0, M.black, 40); add(new THREE.TorusGeometry(0.13, 0.018, 6, 22), M.red, X(0.28), BY, 0).rotation.y = Math.PI / 2; cylX(0.032, X(0.4), X(0.25), BY, 0, M.red, 12); [0.3, 1.87].forEach(a => { box(X(0.29), X(0.275), BY - 0.12, BY + 0.12, -0.011, 0.011, M.red).rotation.x = a; });
  for (const y of [-0.3, 0.3]) box(X(0.55), X(0.46), BY + y - 0.025, BY + y + 0.025, -0.74, -0.3, M.edge);
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; rv.push([X(0.535), BY + Math.sin(a) * 0.72, Math.cos(a) * 0.72]); } for (const s of [0.66, 1.74]) for (let i = 0; i < 18; i++) { const a = -0.3 + i / 17 * 3.74; rv.push([X(s), BY + Math.sin(a) * (BR + 0.04), Math.cos(a) * (BR + 0.04)]); }
  box(X(5.6), X(2.7), 1.2, 2.0, -0.4, 0.4, M.soot); box(X(2.3), X(0.75), FY, 2.2, -0.52, 0.52, M.soot);
  lathe([[0.42, -0.1], [0.34, 0.03], [0.27, 0.12], [0.235, 0.25], [0.255, 0.9], [0.27, 0.96], [0.38, 1.05], [0.4, 1.09], [0.37, 1.11], [0.22, 1.1], [0.2, 0.7], [0, 0.7]], X(1.37), 3.33, 0, M.soot);   // litinový komín s korunkou (vršek 4,44 m)
  { const o = add(new THREE.ExtrudeGeometry((() => { const q = new THREE.Shape(), a = rrect(X(6.4), X(2.6), -0.5, 0.5, 0.3); a.forEach((p, i) => i ? (p.length === 4 ? q.quadraticCurveTo(...p) : q.lineTo(...p)) : q.moveTo(...p)); return q; })(), { depth: 0.86, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelOffset: -0.12, bevelSegments: 3, curveSegments: 6 }), M.black, 0, 3.12, 0); o.rotation.x = -Math.PI / 2;   // podélný kryt parního dómu a písečníků se zaoblenými rohy
    both(s => { for (const q of [3.3, 5.1, 5.9]) box(X(q) - 0.008, X(q) + 0.008, 3.2, 3.95, ...zb(s, 0.495, 0.507), M.edge); cylZ(0.09, ...zb(s, 0.49, 0.56), X(5.0), 3.62, M.edge, 16); }); for (const q of [4.0, 4.9, 6.0]) lathe([[0.13, 0], [0.13, 0.05], [0.04, 0.09], [0, 0.09]], X(q), 4.09, 0, M.edge, 16); }
  for (const z of [-0.12, 0.12]) lathe([[0.055, 0], [0.055, 0.22], [0.075, 0.24], [0.075, 0.3], [0.02, 0.33], [0, 0.37]], X(6.75), 3.3, z, M.gear, 14); cylX(0.07, X(7.3), X(6.95), 3.36, 0.3, M.edge, 12); lathe([[0.025, 0], [0.025, 0.14], [0.045, 0.16], [0.045, 0.3], [0, 0.32]], X(7.1), 3.4, 0.3, M.gear, 14);
  cylX(0.1, X(2.35), X(2.0), 3.42, -0.42, M.black, 18); cylX(0.14, X(2.23), X(2.13), 3.42, -0.42, M.edge, 18);   // turbodynamo

  // ---- vodojemy (vpředu vyšší spodek nad rozvodem), nýty ----
  both(s => {
    const T0 = 2.8, T1 = 11.4, TT = 2.62, TB = 1.42, out = [[X(T0), P + 0.03], [X(T0), TT], [X(T1), TT], [X(T1), TB + 0.12], [X(T1), TB, X(T1 - 0.12), TB], [X(5.25), TB], [X(5.05), TB, X(5.05), TB + 0.18], [X(5.05), P + 0.03, X(4.9), P + 0.03]];
    side(out, ...zb(s, 0.6, W), M.black); const ln = (a, b, y0, y1) => box(X(a), X(b), y0, y1, ...zb(s, W, W + 0.006), M.line);
    ln(T1 - 0.05, 9.75, TT - 0.075, TT - 0.055); ln(8.95, T0 + 0.05, TT - 0.075, TT - 0.055); ln(T1 - 0.05, 9.75, TB + 0.05, TB + 0.07); ln(8.95, 5.25, TB + 0.05, TB + 0.07); ln(4.95, T0 + 0.05, P + 0.07, P + 0.09); for (const q of [T1 - 0.05, 9.75, 8.95]) ln(q, q - 0.02, TB + 0.05, TT - 0.055); ln(T0 + 0.07, T0 + 0.05, P + 0.07, TT - 0.055);   // červená linka
    pipe([[X(0.75), 3.0, s * 0.8], [X(1.3), 2.95, s * 0.84], [X(3), 2.98, s * 0.76], [X(7.5), 2.98, s * 0.76]], 0.018, M.edge); for (const q of [2.6, 4.2, 5.8]) cylZ(0.012, ...zb(s, 0.62, 0.77), X(q), 2.98, M.edge, 6); box(X(1.75), X(1.25), P, P + 0.55, ...zb(s, 1.1, 1.35), M.edge); box(X(2.75), X(2.45), P, P + 0.3, ...zb(s, 1.0, 1.3), M.gear); cylY(0.045, P + 0.3, P + 0.42, X(2.6), s * 1.15, M.red, 10);
    lathe([[0.2, 0], [0.2, 0.07], [0.22, 0.08], [0.22, 0.12], [0, 0.13]], X(3.4), TT, s * 1.08, M.edge, 20);
    for (let q = T0 + 0.05; q < T1; q += 0.095) rv.push([X(q), TT - 0.03, s * W]); for (const q of [3.7, 4.75, 5.9, 7.1]) for (let y = q < 5 ? P + 0.12 : TB + 0.12; y < TT - 0.1; y += 0.095) rv.push([X(q), y, s * W]);
    // válec se šoupátkovou komorou a parovodem
    cylX(0.33, X(2.66), X(1.84), 0.6, s * 1.08, M.black, 28); cylX(0.36, X(1.88), X(1.8), 0.6, s * 1.08, M.edge, 28); cylX(0.36, X(2.7), X(2.62), 0.6, s * 1.08, M.edge, 28); cylX(0.2, X(1.8), X(1.73), 0.6, s * 1.08, M.black, 20); cylX(0.06, X(1.73), X(1.25), 0.6, s * 1.08, M.black, 12);
    side(rrect(X(2.72), X(1.86), 0.22, 1.32, 0.14), ...zb(s, 0.7, W - 0.02), M.black); box(X(2.75), X(1.83), 1.3, P - 0.05, ...zb(s, 0.7, W - 0.03), M.black); for (const q of [2.0, 2.58]) for (const y of [0.4, 0.8, 1.2]) rv.push([X(q), y, s * (W - 0.02)]);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; rv.push([X(1.795), 0.6 + Math.sin(a) * 0.31, s * 1.08 + Math.cos(a) * 0.31]); }
    cylX(0.18, X(2.75), X(1.72), 1.1, s * 1.08, M.black, 22); cylX(0.2, X(1.76), X(1.69), 1.1, s * 1.08, M.edge, 22); cylX(0.1, X(1.69), X(1.6), 1.1, s * 1.08, M.edge, 16); box(X(2.6), X(1.9), 0.4, FY, ...zb(s, 0.55, 0.95), M.soot);
    pipe([[X(1.35), 2.95, s * 0.66], [X(1.75), 2.6, s * 0.86], [X(2.0), 2.2, s * 0.98], [X(2.1), P - 0.05, s * 1.02]], 0.11, M.black, undefined, 10);
    for (const y of [0.74, 0.46]) box(X(3.85), X(2.7), y - 0.018, y + 0.018, s * 1.08 - 0.045, s * 1.08 + 0.045, M.steel); box(X(3.88), X(3.8), 0.77, P, ...zb(s, 0.55, 1.13), M.soot); box(X(4.68), X(4.55), 1.0, 1.8, ...zb(s, 0.85, 1.22), M.soot);
    cylX(0.16, X(8.95), X(7.3), 1.02, s * 1.22, M.black, 20); pipe([[X(9.3), 0.7, s * 1.25], [X(8.9), 0.68, s * 1.25], [X(8.6), 0.8, s * 1.2]], 0.04, M.edge);
    for (let i = 0; i < 5; i++) { const q = 6.15 + i * 0.05, e = 5.4 + i * 0.35; pipe([[X(q), 3.45, s * 0.5], [X(q), 3.2, s * 0.58], [X(e), 2.65, s * 0.76]], 0.014, M.edge); } cylX(0.07, X(6.35), X(6.05), 3.42, s * 0.55, M.edge, 10);
  });
  { const px = X(1.2), pz = -1.1, st = (r, a, b, m) => cylY(r, a, b, px, pz, m, 20); st(0.15, FY, FY + 0.4, M.black); st(0.18, FY + 0.4, FY + 0.45, M.edge); st(0.07, FY + 0.45, FY + 0.58, M.steel); st(0.18, FY + 0.58, FY + 0.63, M.edge); st(0.145, FY + 0.63, FY + 1.02, M.black); st(0.17, FY + 1.02, FY + 1.07, M.edge); for (let i = 0; i < 6; i++) st(0.18, FY + 0.05 + i * 0.055, FY + 0.073 + i * 0.055, M.edge); pipe([[px, FY + 1.05, pz], [px, FY + 1.25, pz + 0.05], [px - 0.3, FY + 1.5, -0.8]], 0.025, M.edge); }   // vzduchový kompresor u dýmnice
  box(X(7.4), X(5.6), 0.55, 1.4, -0.45, 0.45, M.soot);

  // ---- budka a uhlák ----
  const C0 = 7.5, C1 = 10.0, E1 = 11.3, CT = 3.36, TT = 2.62, CI = W - 0.02, UI = 1.32;   // boky budky se nahoře mírně sbíhají
  both(s => { const lean = o => { o.position.set(0, TT, s * CI); o.rotation.x = -s * 0.13; return o; }, sh = (pts, holes, m, a = -0.035, b = 0) => lean(side(pts.map(p => p.length === 4 ? [p[0], p[1] - TT, p[2], p[3] - TT] : [p[0], p[1] - TT]), ...(s > 0 ? [a, b] : [-b, -a]), m, (holes || []).map(h => h.map(p => p.length === 4 ? [p[0], p[1] - TT, p[2], p[3] - TT] : [p[0], p[1] - TT]))));
    sh([[X(C0), TT], [X(C0), CT + 0.03], [X(C1), CT + 0.03], [X(C1), TT]], [[[X(9.6), TT + 0.02], [X(9.6), 3.1], [X(9.6), 3.24, X(9.46), 3.24], [X(8.64), 3.24], [X(8.5), 3.24, X(8.5), 3.1], [X(8.5), TT + 0.02]], rrect(X(8.28), X(7.75), 2.72, 3.22, 0.08)], M.black);
    sh(rrect(X(8.28), X(7.75), 2.72, 3.22, 0.08), null, M.glass, -0.025, -0.015); box(X(9.62), X(8.45), TT, TT + 0.05, ...zb(s, W - 0.08, W + 0.03), M.edge);
    side([[X(9.62), 1.44], [X(9.62), 2.6], [X(9.05), 2.6], [X(9.05), 1.44]], ...zb(s, W, W + 0.012), M.black); for (const q of [9.04, 9.63]) { pipe([[X(q), 1.1, s * W], [X(q), 1.15, s * (W + 0.07)], [X(q), 2.6, s * (W + 0.07)], [X(q), 2.65, s * W]], 0.018, M.edge); box(X(q) - 0.015, X(q) + 0.015, 0.45, 1.45, ...zb(s, W - 0.05, W), M.edge); }
    for (const y of [0.45, 0.78, 1.1]) box(X(9.63), X(9.04), y, y + 0.035, ...zb(s, 1.2, W), M.edge);
    box(X(E1), X(C1 - 0.02), TT, 3.66, ...zb(s, UI - 0.03, UI), M.black); for (const y of [2.95, 3.3, 3.64]) box(X(E1), X(C1), y, y + 0.03, ...zb(s, UI, UI + 0.025), M.edge); pipe([[X(E1 + 0.05), TT, s * 1.4], [X(E1 + 0.05), TT + 0.14, s * 1.4], [X(C1 + 0.1), TT + 0.14, s * 1.4], [X(C1 + 0.1), TT, s * 1.4]], 0.014, M.edge);
    for (let q = C0 + 0.05; q < C1; q += 0.095) rv.push([X(q), TT + 0.03, s * (W + 0.0)]);
    const p = plate(number, 0.56, 0.2, '#b3261c', '#f4efe2', '#f4efe2'); p.position.set(X(8.35), 2.1, s * (W + 0.012)); if (s < 0) p.rotation.y = Math.PI; g.add(p); });
  const wall = x => { cross([[-CI, TT], [CI, TT], [CI - 0.1, CT], [0, CT + 0.72, -CI + 0.1, CT]], x - 0.02, x + 0.02, M.black, [rrect(0.8, 1.26, 2.78, 3.28, 0.08), rrect(-1.26, -0.8, 2.78, 3.28, 0.08)]); both(s => { add(new THREE.PlaneGeometry(0.46, 0.5), M.glass, x, 3.03, s * 1.03).rotation.y = Math.PI / 2; }); };
  wall(X(C0 + 0.02)); wall(X(C1 - 0.02)); box(X(C1), X(C0), 1.48, 1.54, -W + 0.05, W - 0.05, M.soot); box(X(7.95), X(C0), 1.54, 3.2, -0.72, 0.72, M.soot); [[-0.28, 3.0], [0, 3.08], [0.28, 3.0]].forEach(([z, y]) => cylX(0.085, X(8.0), X(7.95), y, z, M.brass, 14));
  cross([[-CI - 0.04, CT - 0.05], [0, CT + 0.72, CI + 0.04, CT - 0.05], [CI + 0.04, CT + 0.01], [0, CT + 0.8, -CI - 0.04, CT + 0.01]], X(C1 + 0.12), X(C0 - 0.18), M.black);
  cross([[-0.78, CT + 0.1], [0.78, CT + 0.1], [0.72, CT + 0.4], [0, CT + 0.62, -0.72, CT + 0.4]], X(C1 - 0.05), X(C0 - 0.05), M.black); both(s => { for (let i = 0; i < 4; i++) box(X(9.65 - i * 0.55), X(9.4 - i * 0.55), CT + 0.3, CT + 0.38, ...zb(s, 0.72, 0.84), M.edge); });   // větrací nástavec střechy s klapkami
  box(X(11.4), X(11.36), 1.45, TT, -W + 0.01, W - 0.01, M.black); box(X(E1), X(E1 - 0.04), TT, 3.66, -UI, UI, M.black); box(X(E1), X(C1), TT, 3.2, -UI + 0.03, UI - 0.03, M.soot); for (let z = -1.38; z < 1.4; z += 0.095) rv.push([X(11.4), 1.55, z], [X(11.4), 2.56, z]);
  { const o = add(new THREE.PlaneGeometry(1.25, 2.6, 9, 14), M.coal, X((C1 + E1) / 2), 3.36, 0), p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), n = Math.sin(x * 12.9 + y * 78.2) * 43758.5; p.setZ(i, 0.36 - Math.abs(y) * 0.14 - Math.abs(x) * 0.12 + (n - Math.floor(n)) * 0.13); } o.geometry.computeVertexNormals(); o.rotation.x = -Math.PI / 2; }
  for (const z of [-0.2, 0.2]) box(X(11.45), X(11.43), 1.3, 2.75, z - 0.015, z + 0.015, M.edge); for (let i = 0; i < 4; i++) box(X(11.45), X(11.43), 1.55 + i * 0.32, 1.58 + i * 0.32, -0.2, 0.2, M.edge);
  { const p = plate(number, 0.54, 0.18); p.position.set(X(11.412), 2.25, 0.75); p.rotation.y = -Math.PI / 2; g.add(p); const f = plate(number, 0.58, 0.2); f.position.set(X(0.34), BY + 0.42, 0); f.rotation.y = Math.PI / 2; g.add(f); box(X(0.55), X(0.35), BY + 0.36, BY + 0.48, -0.16, 0.16, M.edge); }

  // ---- kola a rozvod ----
  const roll = [], axle = (x, r, o) => { const w = group(x, r); cylZ(0.08, -0.72, 0.72, 0, 0, M.steel, 10, w); both(s => { const q = new THREE.Group(); q.rotation.z = s > 0 ? 0 : Math.PI / 2; w.add(q); spokeWheel(h, q, s * 0.76, s, { r, tire: M.tire, body: M.red, steel: M.steel, ...o }); }); roll.push(a => { w.rotation.z = a * R / r; }); };
  AX.forEach((x, i) => axle(x, R, { n: 11, pin: 0.285, pinZ: i === 2 ? 1.2 : 0.98, weight: i === 2 ? 1.1 : 0.7 })); axle(X(1.56), 0.44, { n: 9 }); axle(X(10.36), 0.44, { n: 9 });
  const rods = [1, -1].map(s => { const f = heusinger(h, { s, axles: AX, drive: 2, r: R, crank: 0.285, len: 3.36, cylY: 0.6, valveX: X(3.1), valveY: 1.1, link: [X(4.62), 1.12, 0.4], zSide: 0.94, zMain: 1.08, M, barMat: M.red, gearMat: M.gear, sideMat: M.gear, eccR: 0.12 }); return a => f(s > 0 ? a : a + Math.PI / 2); });
  rivets(g, rv, M.edge, 0.013); bake(g);
  const update = a => { roll.forEach(f => f(a)); rods.forEach(f => f(a)); }; update(0.6);
  return { group: g, update, radius: R, chimney: new THREE.Vector3(X(1.37), 4.44, 0), length: L };
}
