// ČSD 310.0 (kkStB 97) – malá třínápravová tendrová parní lokomotiva. Model kreslený kódem podle výkresu s rozměry a podle fotografie stroje 310.076
// (cs.wikipedia.org / Wikimedia Commons, jen jako předloha; fotografie v projektu nejsou).
// Rozměry v metrech. Osa X = podél (dopředu +), Y = nahoru od hlavy kolejnice, Z = napříč. Výkres měří délku od zadního nárazníku, proto X(s) = s − 3,96.
import * as THREE from '../vendor/three.min.js';

const L = 7.927, X = s => s - L / 2, AX = [2.909, 4.059, 5.609].map(X), R = 0.465, CYL = X(6.479), BOILER_Y = 1.75;
const mat = (color, roughness = 0.6, metalness = 0.2) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const M = { black: mat(0x222427, 0.5, 0.35), soot: mat(0x17181a, 0.75, 0.2), edge: mat(0x303338, 0.5, 0.4), red: mat(0xa8322a, 0.55, 0.1), white: mat(0xe9e6dc, 0.5, 0.1), steel: mat(0x9a9fa6, 0.35, 0.8),
  brass: mat(0xb8904a, 0.35, 0.8), glass: new THREE.MeshStandardMaterial({ color: 0x9db7c4, roughness: 0.15, metalness: 0.3, side: THREE.DoubleSide }), lamp: mat(0xfff2c4, 0.2, 0.1), inner: mat(0x0c0c0d, 0.95, 0) };

function helpers(root) {
  const add = (geo, m, x, y, z, parent = root) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
  const box = (x0, x1, y0, y1, z0, z1, m, parent) => add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, parent);
  const cylX = (r, x0, x1, y, z, m, seg = 40, parent) => { const o = add(new THREE.CylinderGeometry(r, r, x1 - x0, seg), m, (x0 + x1) / 2, y, z, parent); o.rotation.z = Math.PI / 2; return o; };
  const cylZ = (r, z0, z1, x, y, m, seg = 32, parent) => { const o = add(new THREE.CylinderGeometry(r, r, z1 - z0, seg), m, x, y, (z0 + z1) / 2, parent); o.rotation.x = Math.PI / 2; return o; };
  const lathe = (pts, x, y, z, m, seg = 48) => add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), m, x, y, z);   // pts = [poloměr, výška]
  const pipe = (pts, r, m, parent) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.15), pts.length * 10, r, 8), m, 0, 0, 0, parent);
  return { add, box, cylX, cylZ, lathe, pipe };
}

export function buildCsd310(number = '310 076') {
  const g = new THREE.Group(), { add, box, cylX, cylZ, lathe, pipe } = helpers(g), both = fn => [-1, 1].forEach(fn);
  const zb = (s, a, b) => s > 0 ? [a, b] : [-b, -a];   // rozsah napříč na straně s

  // ---- rám, čelníky, nárazníky ----
  both(s => box(X(0.62), X(7.2), 0.55, 1.05, ...zb(s, 0.5, 0.54), M.soot));                        // vnitřní rámové postranice
  box(X(0.6), X(7.22), 1.1, 1.18, -1.22, 1.22, M.edge);                                             // ochoz
  for (const [a, b, d] of [[7.13, 7.23, 1], [0.6, 0.7, -1]]) {
    box(X(a), X(b), 0.72, 1.18, -1.28, 1.28, M.black);                                               // čelník
    const face = d > 0 ? X(b) : X(a);
    both(s => {
      const z = s * 0.875, tip = d > 0 ? X(L) : X(0);
      const q = (r, from, to, m) => cylX(r, Math.min(from, to), Math.max(from, to), 1.04, z, m, 24);
      q(0.14, face, face + d * 0.22, M.black); q(0.085, face + d * 0.2, tip - d * 0.04, M.steel); q(0.2, tip - d * 0.04, tip, M.edge);   // koš, tyč a talíř nárazníku
      box(X(d > 0 ? 7.0 : 0.62), X(d > 0 ? 7.06 : 0.68), 0.2, 0.74, z - 0.04, z + 0.04, M.soot);     // smetadlo
      pipe([[face, 0.86, s * 0.42], [face + d * 0.12, 0.8, s * 0.42], [face + d * 0.13, 0.5, s * 0.42], [face + d * 0.08, 0.36, s * 0.42]], 0.028, M.soot);   // hadice brzdy
      const lx = face - d * 0.06; box(lx - 0.09, lx + 0.09, 1.2, 1.46, s * 0.86 - 0.1, s * 0.86 + 0.1, M.black); cylX(0.095, Math.min(lx, lx + d * 0.14), Math.max(lx, lx + d * 0.14), 1.33, s * 0.86, M.edge, 24); cylX(0.075, Math.min(lx + d * 0.13, lx + d * 0.15), Math.max(lx + d * 0.13, lx + d * 0.15), 1.33, s * 0.86, M.lamp, 24);   // svítilny
    });
    const hook = add(new THREE.TorusGeometry(0.075, 0.026, 10, 20, Math.PI * 1.5), M.steel, face + d * 0.2, 1.02, 0); hook.rotation.y = d > 0 ? 0 : Math.PI; cylX(0.035, Math.min(face, face + d * 0.16), Math.max(face, face + d * 0.16), 1.04, 0, M.steel, 12);   // tažný hák
    for (let i = 0; i < 4; i++) { const link = add(new THREE.TorusGeometry(0.05, 0.014, 8, 16), M.steel, face + d * 0.2, 0.92 - i * 0.085, 0); link.rotation.y = i % 2 ? Math.PI / 2 : 0; }   // řetěz spřáhla
  }

  // ---- kotel, dýmnice, komín, dómy ----
  cylX(0.62, X(2.5), X(5.8), BOILER_Y, 0, M.black, 56);
  cylX(0.66, X(5.78), X(7.0), BOILER_Y, 0, M.soot, 56);                                              // dýmnice
  cylX(0.675, X(5.78), X(5.84), BOILER_Y, 0, M.edge, 56); cylX(0.675, X(6.95), X(7.01), BOILER_Y, 0, M.edge, 56);
  box(X(5.9), X(6.95), 1.0, 1.4, -0.52, 0.52, M.soot);                                               // sedlo dýmnice
  const door = lathe([[0, 0.14], [0.2, 0.125], [0.4, 0.075], [0.52, 0.02], [0.54, 0]], X(7.01), BOILER_Y, 0, M.black); door.rotation.z = -Math.PI / 2;   // vypouklá dvířka
  cylX(0.05, X(7.14), X(7.24), BOILER_Y, 0, M.steel, 16); [0.6, -0.7].forEach(a => { const h = box(X(7.2), X(7.22), BOILER_Y - 0.16, BOILER_Y + 0.16, -0.015, 0.015, M.steel); h.rotation.x = a; });   // kříž uzávěru
  both(s => box(X(7.02), X(7.1), BOILER_Y + s * 0.26 - 0.03, BOILER_Y + s * 0.26 + 0.03, 0.05, 0.6, M.edge));   // závěsy dvířek
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; cylX(0.018, X(7.005), X(7.03), BOILER_Y + Math.sin(a) * 0.6, Math.cos(a) * 0.6, M.steel, 8); }
  const chX = X(6.6);   // baňatý komín (Kobel): štíhlý dřík a široká nálevka lapače jisker
  lathe([[0.36, 0], [0.33, 0.05], [0.25, 0.13], [0.215, 0.22], [0.2, 0.3], [0.2, 1.08], [0.27, 1.12], [0.3, 1.14], [0.36, 1.2], [0.56, 1.78], [0.6, 1.8], [0.6, 1.86], [0.56, 1.87], [0.52, 1.83], [0.3, 1.5], [0, 1.45]], chX, 2.36, 0, M.soot);
  for (const y of [2.68, 3.42]) add(new THREE.TorusGeometry(0.208, 0.014, 8, 40), M.edge, chX, y, 0).rotation.x = Math.PI / 2;
  const doX = X(5.75);   // vysoký parní dóm hned za komínem
  lathe([[0.5, -0.12], [0.47, 0], [0.42, 0.05], [0.405, 0.1], [0.4, 0.88], [0.37, 1.0], [0.29, 1.1], [0.15, 1.15], [0.13, 1.16], [0.13, 1.2], [0.05, 1.22], [0.045, 1.28], [0, 1.29]], doX, 2.33, 0, M.black);
  for (const y of [2.45, 3.2]) add(new THREE.TorusGeometry(0.405, 0.014, 8, 48), M.edge, doX, y, 0).rotation.x = Math.PI / 2;
  const saX = X(4.31); lathe([[0.38, -0.1], [0.33, 0], [0.31, 0.06], [0.31, 0.38], [0.28, 0.47], [0.18, 0.55], [0.08, 0.58], [0.07, 0.62], [0, 0.63]], saX, 2.34, 0, M.black);   // písečník
  both(s => pipe([[saX, 2.62, s * 0.3], [saX + 0.05, 2.5, s * 0.52], [saX + 0.06, 2.34, s * 0.62]], 0.022, M.edge));
  // pojistné ventily a píšťala před budkou
  for (const z of [-0.12, 0.12]) lathe([[0.05, 0], [0.05, 0.2], [0.065, 0.22], [0.065, 0.26], [0.02, 0.28], [0, 0.34]], X(3.35), 2.36, z, M.brass, 20);
  lathe([[0.02, 0], [0.02, 0.18], [0.045, 0.19], [0.045, 0.34], [0, 0.36]], X(2.95), 2.36, 0.25, M.brass, 18);

  // ---- vodní nádrže po stranách kotle: zaoblená horní hrana, nýty ----
  const TX0 = 2.55, TX1 = 5.62, ZO = 1.27, YT = 2.33, YB = 1.24;
  both(s => {
    const sh = new THREE.Shape(), r = 0.13; sh.moveTo(0.5, YB); sh.lineTo(ZO, YB); sh.lineTo(ZO, YT - r); sh.quadraticCurveTo(ZO, YT, ZO - r, YT); sh.lineTo(0.3, YT); sh.lineTo(0.5, YB);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: TX1 - TX0, bevelEnabled: false, curveSegments: 10 }), t = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x222427, roughness: 0.5, metalness: 0.35, side: THREE.DoubleSide }));
    t.rotation.y = Math.PI / 2; if (s < 0) t.scale.x = -1; t.position.set(X(TX0), 0, 0); t.scale.x *= -1;   // tvar (z, y) protažený podél X
    t.castShadow = t.receiveShadow = true; g.add(t);
    box(X(TX0), X(TX1), YB - 0.05, YB, ...zb(s, 0.5, ZO + 0.02), M.edge);
    cylZ(0.012, ...zb(s, ZO, ZO + 0.05), X(2.8), YT + 0.02, M.steel, 8);
    pipe([[X(2.75), YT + 0.09, s * 1.16], [X(4.2), YT + 0.09, s * 1.16], [X(5.55), YT + 0.09, s * 1.16]], 0.016, M.steel); [2.8, 3.7, 4.6, 5.5].forEach(q => { const p = add(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 8), M.steel, X(q), YT + 0.04, s * 1.16); });   // madlo
    lathe([[0.17, 0], [0.17, 0.05], [0.19, 0.06], [0.19, 0.09], [0, 0.1]], X(5.2), YT, s * 0.93, M.edge, 24);   // nalévací otvor
  });
  const rivets = [], rv = (x, y, z) => rivets.push([x, y, z]);
  both(s => { for (let q = TX0 + 0.05; q < TX1; q += 0.09) { rv(X(q), YB + 0.05, s * ZO); rv(X(q), YT - 0.15, s * ZO); } for (let y = YB + 0.05; y < YT - 0.12; y += 0.09) [TX0 + 0.05, 3.55, 4.6, TX1 - 0.05].forEach(q => rv(X(q), y, s * ZO)); });

  // ---- budka strojvedoucího: uzavřená, kulatá okna, velký otvor se zaobleným nadpražím ----
  const C0 = 0.5, C1 = 2.6, CT = 3.42, CZ = 1.27;
  both(s => {
    const sh = new THREE.Shape(); sh.moveTo(X(C0), YB - 0.06); sh.lineTo(X(C1), YB - 0.06); sh.lineTo(X(C1), CT); sh.lineTo(X(C0), CT); sh.closePath();
    const h = new THREE.Path(), a = X(0.86), b = X(1.62), r = 0.2; h.moveTo(a, 2.15); h.lineTo(a, 3.2 - r); h.quadraticCurveTo(a, 3.2, a + r, 3.2); h.lineTo(b - r, 3.2); h.quadraticCurveTo(b, 3.2, b, 3.2 - r); h.lineTo(b, 2.15); h.closePath(); sh.holes.push(h);
    const w = add(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false, curveSegments: 12 }), M.black, 0, 0, s * CZ - (s > 0 ? 0.03 : 0));
    box(X(0.86), X(1.62), 2.1, 2.16, ...zb(s, CZ - 0.05, CZ + 0.03), M.edge);
    for (let q = C0 + 0.06; q < C1; q += 0.09) { rv(X(q), CT - 0.05, s * CZ); rv(X(q), YB, s * CZ); } for (let y = YB; y < CT; y += 0.09) { rv(X(C1 - 0.05), y, s * CZ); rv(X(C0 + 0.05), y, s * CZ); if (y > 2.4) rv(X(1.75), y, s * CZ); }
    for (const q of [0.74, 1.72]) pipe([[X(q), 1.55, s * CZ], [X(q), 1.6, s * (CZ + 0.07)], [X(q), 2.45, s * (CZ + 0.07)], [X(q), 2.5, s * CZ]], 0.018, M.white);   // bílá madla
    for (const y of [0.42, 0.8]) box(X(0.95), X(1.45), y, y + 0.035, ...zb(s, 0.95, 1.27), M.edge); both(d => box(X(1.2 + d * 0.25) - 0.02, X(1.2 + d * 0.25) + 0.02, 0.42, YB, ...zb(s, 1.18, 1.21), M.edge));   // stupačky
  });
  const wall = (x, up) => {   // čelní a zadní stěna se dvěma kulatými okny
    const sh = new THREE.Shape(); sh.moveTo(-CZ, up); sh.lineTo(CZ, up); sh.lineTo(CZ, CT); sh.quadraticCurveTo(0, CT + 0.2, -CZ, CT); sh.closePath();
    both(s => { const h = new THREE.Path(); h.absarc(s * 0.78, 2.92, 0.25, 0, Math.PI * 2); sh.holes.push(h); });
    const o = add(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false, curveSegments: 24 }), M.black, x - 0.015, 0, 0); o.rotation.y = Math.PI / 2;
    both(s => { const ring = add(new THREE.TorusGeometry(0.26, 0.028, 10, 40), M.edge, x + 0.015, 2.92, s * 0.78); ring.rotation.y = Math.PI / 2; const gl = add(new THREE.CircleGeometry(0.25, 32), M.glass, x, 2.92, s * 0.78); gl.rotation.y = Math.PI / 2; });
  };
  wall(X(C1), 1.2); wall(X(C0), 1.14);
  { const sh = new THREE.Shape(); sh.moveTo(-CZ - 0.05, CT - 0.02); sh.quadraticCurveTo(0, CT + 0.2, CZ + 0.05, CT - 0.02); sh.lineTo(CZ + 0.05, CT + 0.03); sh.quadraticCurveTo(0, CT + 0.25, -CZ - 0.05, CT + 0.03); sh.closePath();
    const o = add(new THREE.ExtrudeGeometry(sh, { depth: C1 - C0 + 0.16, bevelEnabled: false, curveSegments: 24 }), M.black, X(C0) - 0.08, 0, 0); o.rotation.y = Math.PI / 2;
    box(X(1.35), X(1.75), CT + 0.12, CT + 0.23, -0.2, 0.2, M.edge); }                                 // střecha a větrák
  box(X(C0), X(C1), 1.18, 1.22, -CZ, CZ, M.soot); box(X(2.2), X(C1), 1.22, 2.5, -0.62, 0.62, M.soot);   // podlaha a zadní stěna kotle
  cylX(0.2, X(2.17), X(2.2), 1.75, 0, M.edge, 24); [[-0.25, 2.3], [0.05, 2.35], [0.3, 2.28]].forEach(([z, y]) => cylX(0.07, X(2.15), X(2.2), y, z, M.brass, 20));   // topeniště a manometry
  both(s => box(X(2.1), X(3.1), YT - 0.02, 2.5, ...zb(s, 0.66, 1.2), M.black));                       // uhláky před budkou
  // ---- vzduchové čerpadlo (levá strana, vedle dýmnice): žebrované válce ----
  { const px = X(6.28), pz = -1.0, st = (r, y0, y1, m, seg = 28) => add(new THREE.CylinderGeometry(r, r, y1 - y0, seg), m, px, (y0 + y1) / 2, pz);
    st(0.17, 1.2, 1.28, M.edge); st(0.15, 1.28, 1.62, M.black); st(0.2, 1.62, 1.66, M.edge); st(0.09, 1.66, 1.78, M.steel); st(0.2, 1.78, 1.82, M.edge); st(0.15, 1.82, 2.2, M.black); st(0.19, 2.2, 2.25, M.edge); st(0.08, 2.25, 2.33, M.steel); st(0.17, 2.33, 2.38, M.edge); st(0.15, 2.38, 2.72, M.black); st(0.18, 2.72, 2.76, M.edge); st(0.06, 2.76, 2.9, M.edge);
    for (let i = 0; i < 7; i++) { st(0.21, 1.32 + i * 0.042, 1.335 + i * 0.042, M.edge); st(0.21, 1.87 + i * 0.045, 1.887 + i * 0.045, M.edge); }
    box(px - 0.12, px + 0.12, 1.5, 2.5, -0.86, -0.62, M.soot);
    pipe([[px, 2.88, pz], [px - 0.1, 3.0, pz + 0.1], [px - 0.45, 2.85, -0.55], [doX + 0.2, 2.8, -0.36]], 0.024, M.edge); pipe([[px + 0.15, 1.4, pz], [px + 0.32, 1.3, pz + 0.05], [px + 0.4, 1.0, pz + 0.2], [px + 0.4, 0.8, -0.6]], 0.026, M.edge); }
  cylX(0.17, X(0.75), X(2.3), 0.72, -0.72, M.black, 24); cylX(0.17, X(0.75), X(2.3), 0.72, 0.72, M.black, 24);   // vzduchojemy pod budkou
  both(s => { pipe([[X(3.4), 1.2, s * 1.16], [X(3.2), 1.08, s * 1.2], [X(2.4), 1.05, s * 1.2], [X(1.7), 0.92, s * 1.18]], 0.026, M.steel); pipe([[X(5.4), YT, s * 0.8], [X(5.9), 2.2, s * 0.78], [X(6.1), 1.6, s * 0.82], [X(6.2), 1.15, s * 0.95]], 0.035, M.edge); });
  // popelník a brzdové špalíky
  box(X(3.1), X(4.0), 0.42, 0.95, -0.45, 0.45, M.soot);
  AX.forEach(x => both(s => { box(x - R - 0.09, x - R - 0.02, 0.32, 0.62, s * 0.76 - 0.05, s * 0.76 + 0.05, M.soot); box(x - R - 0.07, x - R - 0.04, 0.6, 1.1, s * 0.76 - 0.015, s * 0.76 + 0.015, M.soot); }));

  // ---- kola: bílé obruče, červené hvězdice, protizávaží ----
  const wheels = AX.map((x, ai) => { const w = new THREE.Group(); w.position.set(x, R, 0); g.add(w); cylZ(0.075, -0.75, 0.75, 0, 0, M.steel, 16, w);
    both(s => { const z = s * 0.75, off = s > 0 ? 0 : Math.PI / 2, q = new THREE.Group(); q.rotation.z = off; w.add(q);   // pravá a levá klika jsou pootočené o 90°
      const tire = add(new THREE.TorusGeometry(R - 0.045, 0.045, 14, 56), M.white, 0, 0, z, q); tire.scale.z = 1.5;
      add(new THREE.TorusGeometry(R + 0.005, 0.02, 8, 56), M.steel, 0, 0, z - s * 0.07, q);            // okolek
      add(new THREE.TorusGeometry(R - 0.1, 0.03, 8, 48), M.red, 0, 0, z, q);
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, sp = add(new THREE.CylinderGeometry(0.022, 0.034, R - 0.14, 8), M.red, Math.cos(a) * (R / 2 - 0.01), Math.sin(a) * (R / 2 - 0.01), z, q); sp.rotation.z = a - Math.PI / 2; }
      cylZ(0.1, z - 0.07, z + 0.07, 0, 0, M.red, 24, q); cylZ(0.05, z - 0.09, z + 0.09, 0, 0, M.steel, 16, q);
      const cw = new THREE.Shape(), span = ai === 1 ? 0.95 : 0.6; cw.absarc(0, 0, R - 0.09, Math.PI - span, Math.PI + span, false); cw.closePath(); add(new THREE.ExtrudeGeometry(cw, { depth: 0.06, bevelEnabled: false, curveSegments: 16 }), M.red, 0, 0, z - 0.03, q);
      cylZ(0.085, z - 0.04, z + 0.075, 0.22, 0, M.red, 20, q); cylZ(0.04, Math.min(z, z + s * 0.3), Math.max(z, z + s * 0.3), 0.22, 0, M.steel, 16, q);   // čep kliky
    }); return w; });

  // ---- válce, křižák, ojnice a spojnice (pohybují se s koly) ----
  const CR = 0.22, ZC = 1.0, ROD = X(4.059), rods = [];
  both(s => {
    cylX(0.3, CYL - 0.36, CYL + 0.4, 0.52, s * ZC, M.black, 36); cylX(0.335, CYL - 0.4, CYL - 0.34, 0.52, s * ZC, M.edge, 36); cylX(0.335, CYL + 0.38, CYL + 0.44, 0.52, s * ZC, M.edge, 36); cylX(0.2, CYL + 0.44, CYL + 0.48, 0.52, s * ZC, M.black, 28);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cylX(0.018, CYL + 0.44, CYL + 0.465, 0.52 + Math.sin(a) * 0.29, s * ZC + Math.cos(a) * 0.29, M.steel, 8); }
    box(CYL - 0.38, CYL + 0.42, 0.78, 1.1, ...zb(s, 0.7, 1.22), M.black);                               // šoupátková komora
    box(CYL - 0.3, CYL + 0.3, 0.4, 1.1, ...zb(s, 0.5, 0.75), M.soot);
    both(d => box(X(5.05), CYL - 0.4, 0.52 + d * 0.13 - 0.02, 0.52 + d * 0.13 + 0.02, s * ZC - 0.035, s * ZC + 0.035, M.steel));   // vodítka křižáku
    box(X(5.05), X(5.1), 0.36, 1.1, s * ZC - 0.05, s * ZC + 0.05, M.soot);
    const cross = new THREE.Group(); g.add(cross); add(new THREE.BoxGeometry(0.2, 0.2, 0.09), M.white, 0, 0.52, s * ZC, cross); const pr = add(new THREE.CylinderGeometry(0.028, 0.028, 0.9, 12), M.steel, 0.5, 0.52, s * ZC, cross); pr.rotation.z = Math.PI / 2;
    const mk = (len, z, big) => { const o = new THREE.Group(); g.add(o); add(new THREE.BoxGeometry(len, 0.075, 0.035), M.white, len / 2, 0, z, o); [0, len].forEach(x => cylZ(big, z - 0.035, z + 0.035, x, 0, M.white, 20, o)); return o; };
    const zr = s * (ZC + 0.03), zk = s * 0.9, len = 5.62 - 4.059, main = mk(len, zr, 0.085), side = new THREE.Group(); g.add(side);
    box(AX[0], AX[2], -0.04, 0.04, zk - 0.02, zk + 0.02, M.white, side); AX.forEach(x => cylZ(0.08, zk - 0.04, zk + 0.04, x, 0, M.white, 20, side));   // spojnice všech tří kol
    // rozvod: kulisa zavěšená mezi prvním a druhým kolem, táhlo k šoupátku a výstředníková tyč
    const kul = new THREE.Group(); kul.position.set(X(4.95), 1.06, s * 1.1); g.add(kul); add(new THREE.BoxGeometry(0.07, 0.5, 0.05), M.white, 0, -0.25, 0, kul); cylZ(0.05, -0.05, 0.05, 0, 0, M.white, 16, kul); cylZ(0.04, -0.04, 0.04, 0, -0.5, M.white, 16, kul); cylZ(0.04, -0.04, 0.04, 0, -0.12, M.red, 16, kul);
    const vr = new THREE.Group(); g.add(vr); box(X(4.95), CYL - 0.36, 0.92, 0.95, s * 1.1 - 0.015, s * 1.1 + 0.015, M.white, vr); const ec = mk(1, s * 1.13, 0.045);
    box(X(4.85), X(5.05), 1.02, 1.12, ...zb(s, 0.55, 1.16), M.soot);
    rods.push(a0 => {
      const a = a0 + (s > 0 ? 0 : Math.PI / 2), cx = ROD + Math.cos(a) * CR, cy = R + Math.sin(a) * CR, hx = cx + Math.sqrt(len * len - (0.52 - cy) ** 2);
      cross.position.x = hx; main.position.set(cx, cy, 0); main.rotation.z = Math.atan2(0.52 - cy, hx - cx); side.position.set(Math.cos(a) * CR, cy, 0);
      const k = Math.sin(a) * 0.22; kul.rotation.z = k; vr.position.x = Math.sin(k) * 0.12;
      const ex = ROD + Math.cos(a + Math.PI / 2) * 0.1, ey = R + Math.sin(a + Math.PI / 2) * 0.1, tx = X(4.95) + Math.sin(k) * 0.5, ty = 1.06 - Math.cos(k) * 0.5, l = Math.hypot(tx - ex, ty - ey); ec.position.set(ex, ey, 0); ec.rotation.z = Math.atan2(ty - ey, tx - ex); ec.scale.x = l;
    });
  });

  // ---- číselné tabulky ----
  const plate = (w, h) => { const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); const q = c.getContext('2d'); q.fillStyle = '#b3261c'; q.fillRect(0, 0, c.width, c.height); q.strokeStyle = '#e8c34a'; q.lineWidth = 7; q.strokeRect(5, 5, c.width - 10, c.height - 10);
    q.fillStyle = '#f0cf5a'; q.font = 'bold ' + Math.round(c.height * 0.6) + 'px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(number, c.width / 2, c.height * 0.54, c.width * 0.86); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); };
  both(s => { const p = plate(0.52, 0.2); p.position.set(X(2.15), 1.86, s * (CZ + 0.012)); if (s < 0) p.rotation.y = Math.PI; g.add(p); });
  { const p = plate(0.52, 0.2); p.position.set(X(7.08), 2.52, 0); p.rotation.y = Math.PI / 2; g.add(p); box(X(6.9), X(7.07), 2.38, 2.44, -0.03, 0.03, M.edge); box(X(7.05), X(7.075), 2.41, 2.63, -0.27, 0.27, M.edge); const b = plate(0.52, 0.2); b.position.set(X(C0) - 0.02, 1.9, 0); b.rotation.y = -Math.PI / 2; g.add(b); }

  // nýty jedním voláním (instance), aby je stíhal i telefon
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0125, 6, 4), M.edge, rivets.length), m4 = new THREE.Matrix4(); rivets.forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(...p))); g.add(im);

  const update = angle => { wheels.forEach(w => { w.rotation.z = angle; }); rods.forEach(f => f(angle)); }; update(0.6);
  return { group: g, update, radius: R, chimney: new THREE.Vector3(chX, 4.25, 0), length: L };   // update(úhel kol v radiánech); dopředu = úhel klesá
}
