// ČSD 720 (T 435.0) – čtyřnápravová motorová lokomotiva s kapotou a budkou na konci rámu, tmavomodrý nátěr prvních sérií.
// Předloha: typový výkres s rozměry „Schnittzeichnung-BR107.png“ (novější série, stejná skříň) a fotografie stroje T 435.003, obojí z cs.wikipedia.org (v projektu nejsou).
// Z výkresu: délka 12 560 mm, výška 3 905 mm, nápravy 2 400 + 3 900 + 2 400 mm, kola 1 000 mm, členění dveří, oken a mřížek. Odhad z fotografie: šířky, podvozky starší série, odstíny barev.
import { THREE, mat, both, zb, helpers, rrect, plate, rivets, bake } from './common.js';

export function buildCsd720(number = 'T435 003') {
  const L = 12.56, g = new THREE.Group(), h = helpers(g), { add, box, cylX, cylY, cylZ, pipe, side, cross, group } = h, rv = [];
  const M = { blue: mat(0x172140, 0.35, 0.25), door: mat(0x131b35, 0.4, 0.25), light: mat(0xb0b4bf, 0.45, 0.2), frame: mat(0x1b1c1f, 0.6, 0.3), rib: mat(0x3a3c41, 0.5, 0.4), grey: mat(0x858b96, 0.6, 0.2), dark: mat(0x0e0f12, 0.9, 0.1), steel: mat(0x9a9fa6, 0.35, 0.8), wheel: mat(0x4a4d53, 0.6, 0.4),
    glass: mat(0x8fa9b8, 0.12, 0.3), lamp: mat(0xfff0c0, 0.2, 0.1), red: mat(0xc0281e, 0.5, 0.1), yellow: mat(0xe3b81f, 0.55, 0.1) };
  const R = 0.5, AX = [-4.35, -1.95, 1.95, 4.35], FT = 1.47, FB = 1.03, FE = 5.66, HZ = 1.04, CZ = 1.5, H0 = -2.81, H1 = 5.07, C0 = -4.98, TOP = 3.86, RL = 3.42;   // kola, rám, šířka kapoty a budky, začátek a konec kapoty, zadní stěna budky, střecha, hrana světlého pruhu

  // ---- rám, čelníky, nárazníky, schůdky, pluh ----
  box(-FE, FE, FT - 0.06, FT, -1.55, 1.55, M.frame); box(-5.0, 5.0, 0.75, FT - 0.05, -0.75, 0.75, M.dark);
  both(s => { box(-5.13, 5.11, FB, FT - 0.05, ...zb(s, 1.46, 1.5), M.frame); for (const y of [1.12, 1.22, 1.33]) for (const [a, b] of [[-5.0, -3.5], [-3.3, -1.7], [-1.5, 0.1], [0.3, 1.9], [2.1, 3.4], [3.6, 5.0]]) box(a, b, y, y + 0.025, ...zb(s, 1.5, 1.52), M.rib); });
  for (const d of [1, -1]) {
    const f = d * FE; box(f - d * 0.08, f, 0.98, FT + 0.02, -1.55, 1.55, M.frame);
    both(s => { const z = s * 0.875, c = (r, a, b, m) => cylX(r, f + d * a, f + d * b, 1.045, z, m, 20); c(0.14, 0, 0.3, M.frame); c(0.085, 0.3, 0.56, M.steel); c(0.215, 0.56, 0.62, M.frame);
      const a = f - d * 0.52; box(Math.min(a, f), Math.max(a, f), 0.18, 0.21, ...zb(s, 1.2, 1.5), M.grey); for (const y of [0.55, 0.92]) box(Math.min(a, f), Math.max(a, f), y, y + 0.03, ...zb(s, 1.22, 1.5), M.grey); for (const x of [a, f - d * 0.03]) box(x, x + d * 0.03, 0.18, 1.0, ...zb(s, 1.2, 1.5), M.grey); box(Math.min(a, f), Math.max(a, f), 0.2, 1.0, ...zb(s, 1.18, 1.21), M.grey);   // schůdky v rozích
      pipe([[f - d * 0.03, FT, s * 1.5], [f - d * 0.03, 2.4, s * 1.5], [f - d * 0.03, 2.47, s * 1.42], [f - d * 0.03, 2.47, s * 0.3], [f - d * 0.03, 2.47, 0]], 0.02, M.steel); cylY(0.018, FT, 2.47, f - d * 0.03, s * 0.5, M.steel, 8);
      pipe([[f - d * 0.3, FT, s * 1.5], [f - d * 0.3, 2.05, s * 1.5], [f - d * 0.36, 2.12, s * 1.5], [f - d * 0.6, 2.12, s * 1.5], [f - d * 0.66, 2.05, s * 1.5], [f - d * 0.66, FT, s * 1.5]], 0.018, M.steel);
      pipe([[f, 0.95, s * 0.4], [f + d * 0.2, 0.85, s * 0.4], [f + d * 0.2, 0.5, s * 0.36], [f + d * 0.08, 0.4, s * 0.3]], 0.03, M.dark); });
    add(new THREE.TorusGeometry(0.08, 0.028, 6, 14, Math.PI * 1.5), M.steel, f + d * 0.24, 1.02, 0).rotation.y = d > 0 ? 0 : Math.PI; cylX(0.04, f, f + d * 0.18, 1.045, 0, M.steel, 10);
    [M.red, M.yellow, M.red, M.yellow, M.red].forEach((m, i) => box(f - d * 0.02, f + d * 0.02, 0.7 - i * 0.115, 0.78 - i * 0.115, -1.42, 1.42, m));   // výstražný pluh
    const p = plate(number, 0.62, 0.22, '#a5202a', '#f4efe2', '#f4efe2'); p.position.set(f + d * 0.012, 1.26, 0); p.rotation.y = d * Math.PI / 2; g.add(p);
  }

  // ---- kapota: průřez se zaoblenou střechou, světlý vršek a pruhy ----
  const sect = (w, y0, y1, r) => [[-w, y0], [w, y0], [w, y1 - r], [w, y1 - r * 0.15, w - r, y1], [0, y1 + 0.05, -w + r, y1], [-w, y1 - r * 0.15, -w, y1 - r]];
  cross([[-HZ, FT], [HZ, FT], [HZ, RL], [-HZ, RL]], H0, H1, M.blue); cross(sect(HZ + 0.005, RL, TOP, 0.32), H0 - 0.05, H1 + 0.004, M.light); 
  box(1.38, 1.41, RL, TOP + 0.03, -HZ + 0.2, HZ - 0.2, M.rib);
  both(s => { const b = (a, c, y0, y1, m, o = 0.008) => box(a, c, y0, y1, ...zb(s, HZ, HZ + o), m);
    b(H0, H1, 2.12, 2.25, M.light, 0.03); b(3.3, H1, 1.9, 1.99, M.light, 0.02); b(1.45, H1, 3.44, 3.53, M.blue, 0.014); b(1.36, 1.39, FT, RL, M.rib, 0.012);
    for (let i = 0; i < 8; i++) { const a = H0 + 0.08 + i * 0.51; b(a, a + 0.47, 1.53, 3.36, M.door, 0.014); for (let j = 0; j < 5; j++) b(a + 0.08, a + 0.39, 2.86 + j * 0.085, 2.89 + j * 0.085, M.rib, 0.03); b(a + 0.1, a + 0.37, 2.33, 2.76, M.blue, 0.018); b(a + 0.1, a + 0.37, 1.62, 2.05, M.blue, 0.02); }   // osm dveří motoru s žaluziemi
    for (const a of [2.42, 3.25]) { b(a, a + 0.8, 2.3, 3.34, M.dark, 0.012); for (let j = 0; j < 13; j++) { const o = box(a + 0.03, a + 0.77, -0.028, 0.028, -0.01, 0.01, M.door); o.position.y = 2.36 + j * 0.077; o.position.z = s * (HZ + 0.025); o.rotation.x = s * 0.6; } b(a - 0.02, a, 2.28, 3.36, M.blue, 0.035); b(a + 0.8, a + 0.82, 2.28, 3.36, M.blue, 0.035); }   // žaluzie chladiče
    b(4.25, 4.95, 1.53, 1.85, M.door, 0.014); b(2.42, 3.98, 1.55, 2.0, M.door, 0.014);
    pipe([[H0 + 0.05, 2.36, s * (HZ + 0.07)], [1, 2.36, s * (HZ + 0.07)], [4.95, 2.36, s * (HZ + 0.07)]], 0.014, M.steel);
    for (let x = H0 + 0.1; x < H1; x += 0.12) rv.push([x, RL + 0.02, s * (HZ + 0.006)]);
    const p = plate(number, 0.78, 0.2, '#c3c6cd', '#15171c', '#15171c'); p.position.set(3.85, 3.5, s * (HZ + 0.02)); if (s < 0) p.rotation.y = Math.PI; g.add(p); });
  // čelo kapoty: světlý klín zužující se dolů, dvířka, hvězda, reflektor
  { const k = [[-HZ + 0.02, RL], [-0.78, 2.95, -0.42, 2.4], [-0.33, 2.1, -0.33, 1.52], [0.33, 1.52], [0.33, 2.1, 0.42, 2.4], [0.78, 2.95, HZ - 0.02, RL]]; cross(k, H1, H1 + 0.02, M.light); box(H1 + 0.02, H1 + 0.03, 1.56, 2.95, -0.27, 0.27, M.light); box(H1 + 0.03, H1 + 0.035, 2.94, 2.96, -0.27, 0.27, M.rib); both(s => { box(H1 + 0.03, H1 + 0.035, 1.56, 2.96, s * 0.27 - 0.006, s * 0.27 + 0.006, M.rib); box(H1, H1 + 0.02, 2.12, 2.25, ...zb(s, 0.36, HZ + 0.03), M.light); box(H1, H1 + 0.018, 1.9, 1.99, ...zb(s, 0.34, HZ + 0.02), M.light);
      box(H1, H1 + 0.02, 3.52, 3.66, ...zb(s, 0.16, HZ - 0.03), M.blue); cylX(0.115, H1, H1 + 0.1, 1.7, s * 0.8, M.steel, 20); cylX(0.095, H1 + 0.1, H1 + 0.115, 1.7, s * 0.8, M.lamp, 20); }); 
    cylX(0.19, H1 - 0.1, H1 + 0.12, 3.62, 0, M.light, 26); cylX(0.15, H1 + 0.115, H1 + 0.13, 3.62, 0, M.lamp, 24);
    const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.045 : 0.115; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } st.closePath(); add(new THREE.ExtrudeGeometry(st, { depth: 0.012, bevelEnabled: false }), M.red, H1 + 0.02, 3.18, 0).rotation.y = Math.PI / 2; }
  // střecha: výfuk, větrák chladiče, houkačka, poklopy
  pipe([[-2.4, TOP + 0.03, 0.25], [-2.3, TOP + 0.12, 0.25], [0.7, TOP + 0.12, 0.25], [0.85, TOP + 0.03, 0.25]], 0.035, M.grey); cylY(0.14, TOP, TOP + 0.13, 0.4, -0.3, M.dark, 18); cylY(0.62, TOP, TOP + 0.075, 3.2, 0, M.grey, 30); cylY(0.54, TOP + 0.075, TOP + 0.085, 3.2, 0, M.dark, 28); for (let i = 0; i < 6; i++) { const o = box(-0.55, 0.55, 0, 0.02, -0.012, 0.012, M.grey); o.position.set(3.2, TOP + 0.085, 0); o.rotation.y = i * Math.PI / 6; }
  for (const x of [-1.6, -0.6]) box(x - 0.35, x + 0.35, TOP, TOP + 0.06, -0.5, 0.05, M.light); cylX(0.03, -3.4, -2.95, TOP + 0.16, 0.5, M.steel, 10, undefined, 0.075); cylY(0.02, TOP, TOP + 0.16, -3.2, 0.5, M.steel, 6);

  // ---- budka: širší než kapota, okna ze všech stran, vpředu zkosená střecha ----
  const win = (a, b) => rrect(a, b, 2.42, 3.2, 0.05);
  both(s => { side([[C0, FT], [H0, FT], [H0, RL], [C0, RL]], ...zb(s, CZ - 0.04, CZ), M.blue, [win(-4.6, -3.2)]); box(-4.62, -3.18, 2.4, 3.22, ...zb(s, CZ - 0.07, CZ - 0.04), M.glass); box(-3.93, -3.88, 2.42, 3.2, ...zb(s, CZ - 0.04, CZ), M.light); box(-4.66, -3.14, 2.36, 2.41, ...zb(s, CZ, CZ + 0.05), M.steel); for (const x of [-4.62, -3.19]) box(x - 0.015, x + 0.015, 2.4, 3.22, ...zb(s, CZ, CZ + 0.01), M.light);
    box(C0 - 0.02, H0 + 0.02, 2.12, 2.25, ...zb(s, CZ, CZ + 0.012), M.light); pipe([[-4.86, 1.6, s * CZ], [-4.86, 1.65, s * (CZ + 0.07)], [-4.86, 2.75, s * (CZ + 0.07)], [-4.86, 2.8, s * CZ]], 0.016, M.steel);
    const p = plate(number, 0.6, 0.18, '#a5202a', '#f4efe2', '#f4efe2'); p.position.set(-3.95, 1.78, s * (CZ + 0.012)); if (s < 0) p.rotation.y = Math.PI; g.add(p); });
  for (const [x, d] of [[H0 - 0.02, 1], [C0 + 0.02, -1]]) { const holes = d > 0 ? [rrect(1.12, 1.4, 2.42, 3.2, 0.05), rrect(-1.4, -1.12, 2.42, 3.2, 0.05)] : [rrect(0.5, 1.3, 2.42, 3.2, 0.06), rrect(-1.3, -0.5, 2.42, 3.2, 0.06)];
    cross([[-CZ, FT], [CZ, FT], [CZ, RL], [-CZ, RL]], x - 0.02, x + 0.02, M.blue, holes); both(s => { box(x - 0.012, x + 0.004, 2.4, 3.22, ...zb(s, d > 0 ? 1.1 : 0.48, d > 0 ? 1.42 : 1.32), M.glass); box(x + d * 0.02, x + d * 0.032, 2.12, 2.25, ...zb(s, d > 0 ? HZ : 0.34, CZ), M.light); }); }
  { const k = [[-0.34, FT + 0.05], [0.34, FT + 0.05], [0.34, RL], [-0.34, RL]]; cross(k, C0 - 0.02, C0, M.light); box(C0 - 0.03, C0 - 0.02, 1.56, 3.3, -0.3, 0.3, M.light); box(C0 - 0.034, C0 - 0.03, 2.5, 3.15, -0.18, 0.18, M.glass); both(s => { cylX(0.115, C0 - 0.1, C0, 1.7, s * 0.95, M.steel, 20); cylX(0.095, C0 - 0.115, C0 - 0.1, 1.7, s * 0.95, M.lamp, 20); }); cylX(0.19, C0 - 0.12, C0 + 0.1, 3.62, 0, M.light, 26); cylX(0.15, C0 - 0.13, C0 - 0.115, 3.62, 0, M.lamp, 24); }
  { const o = cross(sect(CZ + 0.03, RL, TOP + 0.02, 0.42), C0 - 0.06, H0 + 0.02, M.light, undefined, undefined, 8), p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = p.getZ(i), k = Math.max(0, y - RL - 0.05); if (k > 0 && t < 1) p.setZ(i, t + k * 0.35); } o.geometry.computeVertexNormals(); }
  box(C0 + 0.04, H0 - 0.04, 1.48, 2.1, -CZ + 0.08, CZ - 0.08, M.dark); box(-3.5, H0 - 0.05, 2.1, 2.5, -0.9, 0.9, M.grey);   // pult strojvedoucího

  // ---- podvozky, nádrž a baterie mezi nimi ----
  both(s => { box(-1.0, 0.98, 0.3, 0.92, ...zb(s, 0.45, 1.35), M.grey); for (const x of [-0.36, 0.3]) box(x - 0.01, x + 0.01, 0.32, 0.9, ...zb(s, 1.35, 1.36), M.dark); box(-1.35, 0.6, 0.93, 1.03, ...zb(s, 1.3, 1.52), M.grey); pipe([[-1.4, 0.95, s * 1.3], [-1.3, 0.4, s * 1.3], [-1.1, 0.25, s * 1.3], [1.1, 0.25, s * 1.3], [1.35, 0.5, s * 1.3]], 0.025, M.dark); });
  for (const c of [-3.15, 3.15]) { box(c - 1.75, c + 1.75, 0.55, 0.75, -0.55, 0.55, M.dark); box(c - 0.25, c + 0.25, 0.7, 1.03, -1.2, 1.2, M.dark);
    both(s => { const z = zb(s, 1.03, 1.12); side([[c - 1.85, 0.52], [c - 1.78, 0.86], [c - 1.0, 0.9], [c - 0.7, 0.62], [c + 0.7, 0.62], [c + 1.0, 0.9], [c + 1.78, 0.86], [c + 1.85, 0.52], [c + 1.55, 0.5], [c + 1.5, 0.3], [c + 0.9, 0.3], [c + 0.85, 0.42], [c + 0.5, 0.34], [c - 0.5, 0.34], [c - 0.85, 0.42], [c - 0.9, 0.3], [c - 1.5, 0.3], [c - 1.55, 0.5]], ...z, M.grey);
      for (const x of [c - 1.2, c + 1.2]) { box(x - 0.16, x + 0.16, 0.34, 0.68, ...zb(s, 1.1, 1.22), M.grey); cylZ(0.11, ...zb(s, 1.2, 1.26), x, R, M.rib, 18); for (const e of [-0.34, 0.34]) { cylY(0.075, 0.68, 0.98, x + e * 0.0 + (x < c ? 0.42 : -0.42) * (e > 0 ? 1 : 0), s * 1.07, M.dark, 12); } }
      for (let i = 0; i < 5; i++) box(c - 0.5 + i * 0.06, c + 0.5 - i * 0.06, 0.42 + i * 0.04, 0.45 + i * 0.04, ...zb(s, 1.12, 1.2), M.rib); cylY(0.09, 0.62, 1.03, c, s * 1.12, M.rib, 14); for (const d of [-1, 1]) box(c + d * 1.72 - 0.03, c + d * 1.72 + 0.03, 0.15, 0.6, s * 0.76 - 0.06, s * 0.76 + 0.06, M.dark); }); }
  const wheels = AX.map(x => { const w = group(x, R); cylZ(0.085, -0.78, 0.78, 0, 0, M.steel, 10, w); both(s => { cylZ(R, ...zb(s, 0.69, 0.82), 0, 0, M.wheel, 36, w); cylZ(R + 0.03, ...zb(s, 0.66, 0.695), 0, 0, M.steel, 36, w); cylZ(R - 0.07, ...zb(s, 0.82, 0.83), 0, 0, M.dark, 30, w); cylZ(R - 0.16, ...zb(s, 0.83, 0.85), 0, 0, M.wheel, 24, w); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; cylZ(0.05, ...zb(s, 0.85, 0.86), Math.cos(a) * 0.23, Math.sin(a) * 0.23, M.dark, 10, w); } }); return w; });
  rivets(g, rv, M.light, 0.012); bake(g);
  const update = a => wheels.forEach(w => { w.rotation.z = a; }); update(0.6);
  return { group: g, update, radius: R, length: L };
}
