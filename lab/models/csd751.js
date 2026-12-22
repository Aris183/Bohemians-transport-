// ČSD 751 (T 478.1) „Zamračená“ / „Bardotka“ v původním nátěru: červená skříň, žlutý pruh, šedá střecha a spodek.
// Předlohy z cs.wikipedia.org (v projektu nejsou): čelo podle fotografie stroje T 478.1148 („Zamračená CZ Class T478.jpg“), bok podle fotografií strojů řady 751 („ČD Class 751, žst. Náchod.png“ a „Lokomotiva 751.149 po novém laku v Teplicích.jpg“, jiné nátěry).
// Ze stránky: délka 16 500 mm, uspořádání Bo´Bo´. Odhad podle fotografií: výšky, klínové čelo, okna, žebrování; rozvor, kola a střecha jen přibližně.
import { THREE, mat, both, zb, helpers, rrect, plate, rivets, bake } from './common.js';

export function buildCsd751(number = 'T478 1148') {
  const L = 16.5, g = new THREE.Group(), h = helpers(g), { add, box, cylX, cylY, cylZ, pipe, side, cross, group } = h, rv = [], DS = { side: THREE.DoubleSide };
  const M = { red: mat(0xa3172b, 0.3, 0.12, DS), yellow: mat(0xe9ab0e, 0.38, 0.08, DS), grey: mat(0x747c82, 0.45, 0.2, DS), roof: mat(0x7c848a, 0.5, 0.2, DS), frame: mat(0x4a4f54, 0.65, 0.3), dark: mat(0x111214, 0.9, 0.1, DS), rubber: mat(0x17181a, 0.8, 0.05, DS), steel: mat(0xa4a9af, 0.35, 0.8), white: mat(0xe8e8e4, 0.5, 0.1), black: mat(0x1d1f22, 0.6, 0.3), wheel: mat(0x4a4d53, 0.6, 0.4),
    glass: mat(0x7f97a2, 0.1, 0.35, DS), lamp: mat(0xfff0c8, 0.2, 0.1), lens: mat(0xcfd3d2, 0.25, 0.3), tapR: mat(0xc9281f, 0.5, 0.1) };
  const R = 0.5, W = 1.55, EY = 3.8, AX = [5.5, 3.1, -3.1, -5.5], KY = 2.95;   // poloměr kol, půlšířka, hrana střechy, nápravy, odkud se bok sklání dovnitř
  // tvar čela: [výška, x uprostřed (hrana klínu), x v rohu]
  const ROW = [[1.02, 7.6, 7.42], [1.84, 7.65, 7.42], [2.17, 7.72, 7.46], [3.03, 7.96, 7.6], [3.17, 7.86, 7.5], [EY, 7.56, 7.24]];
  const wide = y => W - Math.max(0, y - KY) * 0.09, F = (y, z) => { let i = 0; while (i < ROW.length - 2 && y > ROW[i + 1][0]) i++; const [y0, c0, k0] = ROW[i], [y1, c1, k1] = ROW[i + 1], t = (y - y0) / (y1 - y0), c = c0 + (c1 - c0) * t, k = k0 + (k1 - k0) * t; return c + (k - c) * Math.min(1, Math.abs(z) / wide(y)); };
  const poly = (pts, m, uv) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv || pts.flatMap(() => [0, 0]), 2)); const ix = []; for (let i = 1; i < pts.length - 1; i++) ix.push(0, i, i + 1); q.setIndex(ix); q.computeVertexNormals(); return add(q, m); };
  const face = (d, pts, m, o = 0) => poly(pts.map(([y, z]) => [d * (F(y, z) + o), y, z]), m);   // plocha na čele d podle [výška, z]
  const lean = (o, s, z0) => { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, s * (z0 + p.getZ(i) - Math.max(0, p.getY(i) - KY) * 0.09)); o.geometry.computeVertexNormals(); return o; };

  // ---- boky: šedý spodek, žlutý pruh, červená, okna, dveře, žebrování ----
  const end = (y0, y1) => { const a = [[F(y0, W), y0], ...ROW.filter(r => r[0] > y0 && r[0] < y1).map(r => [r[2], r[0]]), [F(y1, W), y1]]; return [...a, ...a.map(([x, y]) => [-x, y]).reverse()]; };
  const WIN = [2.1, 0.45, -2.0, -3.75], CAB = [[6.5, 7.02], [5.55, 6.2], [-6.2, -5.55], [-7.02, -6.5]];
  both(s => {
    side(end(1.02, 1.84), ...zb(s, W - 0.04, W), M.grey); side(end(1.84, 2.17), ...zb(s, W - 0.04, W), M.yellow); side(end(2.17, KY), ...zb(s, W - 0.04, W), M.red);
    lean(side(end(KY, EY), 0, 0.04, M.red, [...WIN.map(x => rrect(x - 0.21, x + 0.21, 3.02, 3.56, 0.05)), ...CAB.map(([a, b]) => rrect(a, b, 3.02, 3.62, 0.06))]), s, W - 0.04);
    for (const [a, b, y1] of [...WIN.map(x => [x - 0.21, x + 0.21, 3.56]), ...CAB.map(q => [...q, 3.62])]) { lean(box(a - 0.03, b + 0.03, 3.0, y1 + 0.02, -0.005, 0.005, M.glass), s, W - 0.055).position.z = 0; for (const [c, e, y, v] of [[a - 0.03, b + 0.03, 2.99, 3.02], [a - 0.03, b + 0.03, y1, y1 + 0.03], [a - 0.03, a, 3.0, y1 + 0.02], [b, b + 0.03, 3.0, y1 + 0.02]]) box(c, e, y, v, ...zb(s, wide(y) - 0.01, wide(y) + 0.008), M.rubber); }
    for (let i = 0; i < 9; i++) { const y = 1.93 + i * 0.115; box(-5.2, 5.2, y, y + 0.05, ...zb(s, W, W + 0.018), y < 2.15 ? M.yellow : M.red); } box(-7.3, 7.3, 1.12, 1.84, ...zb(s, W, W + 0.025), M.grey);   // vodorovné žebrování, vystouplý spodní pás
    box(-4.95, -4.4, 2.0, 3.5, ...zb(s, W - 0.1, W + 0.022), M.dark); for (let i = 0; i < 14; i++) box(-4.93, -4.42, 2.03 + i * 0.105, 2.08 + i * 0.105, ...zb(s, W - 0.05, W + 0.035), M.red);   // postranní žaluzie
    for (const x of [-5.2, -2.9, 0, 2.9, 5.2]) box(x - 0.008, x + 0.008, 1.05, KY, ...zb(s, W, W + 0.028), M.rubber);
    for (const d of [1, -1]) { const a = d * 5.45, b = d * 6.3; for (const x of [a, b]) box(x - 0.01, x + 0.01, 1.3, 3.72, ...zb(s, W - 0.05, W + 0.003), M.rubber); box(Math.min(a, b), Math.max(a, b), 1.29, 1.31, ...zb(s, W, W + 0.004), M.rubber); cylZ(0.03, ...zb(s, W, W + 0.05), d * 5.6, 2.45, M.steel, 10);
      for (const x of [d * 5.36, d * 6.39]) pipe([[x, 1.12, s * W], [x, 1.18, s * (W + 0.07)], [x, 2.98, s * (W + 0.07)], [x, 3.04, s * W]], 0.018, M.white); for (const y of [0.38, 0.72]) box(d * 5.875 - 0.3, d * 5.875 + 0.3, y, y + 0.03, ...zb(s, 1.3, 1.56), M.frame); for (const x of [d * 5.875 - 0.31, d * 5.875 + 0.29]) box(x, x + 0.025, 0.38, 1.03, ...zb(s, 1.5, 1.54), M.frame); }
    const p = plate(number, 0.95, 0.2, '#a3172b', '#d8dadb', '#d8dadb'); p.position.set(-0.8, 2.62, s * (W + 0.024)); if (s < 0) p.rotation.y = Math.PI; g.add(p);
    box(-7.3, 7.3, 0.98, 1.05, ...zb(s, W - 0.1, W + 0.02), M.frame);
    // žaluzie chladičů v ohybu střechy
    for (const [a, b] of [[-2.1, -0.4], [-0.3, 1.4], [1.5, 3.2]]) { const o = box(a, b, -0.17, 0.17, -0.012, 0.012, M.dark); o.position.y = 3.95; o.position.z = s * 1.37; o.rotation.x = -s * 0.72; for (let i = 0; i < 6; i++) { const q = box(a + 0.02, b - 0.02, -0.02, 0.02, -0.012, 0.012, M.roof); q.position.y = 3.82 + i * 0.05; q.position.z = s * (1.482 - i * 0.043); q.rotation.x = s * 0.2; } }
  });
  // ---- střecha ----
  const top = (e = 0) => [[-1.49 - e, EY - 0.05], [1.49 + e, EY - 0.05], [1.49 + e, EY + 0.02], [1.38 + e, 3.99 + e, 1.02, 4.12 + e], [0.55, 4.23 + e, 0, 4.24 + e], [-0.55, 4.23 + e, -1.02, 4.12 + e], [-1.38 - e, 3.99 + e, -1.49 - e, EY + 0.02]];
  cross(top(), -5.35, 5.35, M.roof);
  for (const d of [1, -1]) {   // střecha budky: nad okny vystupuje dopředu jako zamračené obočí
    const o = cross([[-1.54, EY - 0.07], [-0.8, EY + 0.07, 0, EY + 0.09], [0.8, EY + 0.07, 1.54, EY - 0.07], [1.55, EY + 0.12], [1.42, 4.05, 1.02, 4.15], [0.55, 4.26, 0, 4.27], [-0.55, 4.26, -1.02, 4.15], [-1.42, 4.05, -1.55, EY + 0.12]], 5.3, 7.86, M.roof, undefined, undefined, 8), p = o.geometry.attributes.position; o.rotation.y = 0; o.position.x = 0;
    const v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.set(p.getX(i), p.getY(i), p.getZ(i)); let x = 5.3 + v.z, z = -v.x; if (x > 7) x -= Math.abs(z) * 0.2 + Math.max(0, v.y - 3.95) * 0.75; p.setXYZ(i, d * x, v.y, z); } o.material = M.roof; o.geometry.computeVertexNormals();
    cross([[-0.3, 4.0], [0.3, 4.0], [0.24, 4.5], [-0.24, 4.5]], d * 6.9, d * 7.66, M.roof); cylX(0.225, d * 7.64, d * 7.69, 4.27, 0, M.rubber, 30); cylX(0.2, d * 7.68, d * 7.7, 4.27, 0, M.lens, 30); cylX(0.07, d * 7.69, d * 7.705, 4.24, 0, M.lamp, 14);
  }
  cylY(0.13, 4.2, 4.42, 0.95, 0.28, M.black, 18); cylY(0.13, 4.2, 4.42, 0.55, 0.28, M.black, 18); box(-0.6, 1.4, 4.2, 4.27, -0.55, 0.0, M.roof); for (const x of [2.0, 2.95, 3.9]) { cylY(0.4, 4.18, 4.29, x, 0, M.roof, 28); cylY(0.34, 4.29, 4.3, x, 0, M.dark, 24); for (let i = 0; i < 4; i++) { const o = box(-0.36, 0.36, 0, 0.015, -0.01, 0.01, M.roof); o.position.set(x, 4.3, 0); o.rotation.y = i * Math.PI / 4; } }   // výfuk, poklopy, tři ventilátory
  for (const x of [-1.6, -2.7, -3.8]) box(x - 0.42, x + 0.42, 4.18, 4.28, -0.5, 0.5, M.roof); both(s => cylX(0.03, 6.3, 6.75, 4.28, s * 0.62, M.steel, 10, undefined, 0.07));

  // ---- čela ----
  const plough = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const q = c.getContext('2d'); q.beginPath(); q.moveTo(0, 0); q.lineTo(256, 0); q.lineTo(256, 92); q.lineTo(222, 142); q.lineTo(0, 160); q.closePath(); q.clip(); q.fillStyle = '#ececea'; q.fillRect(0, 0, 256, 160); q.fillStyle = '#c0222c'; for (let i = -1; i < 8; i++) { q.beginPath(); q.moveTo(i * 58 - 30, 0); q.lineTo(i * 58 - 1, 0); q.lineTo(i * 58 - 91, 160); q.lineTo(i * 58 - 120, 160); q.closePath(); q.fill(); } q.fillStyle = '#0b0b0c'; for (let i = 0; i < 3; i++) { const x = 20 + i * 42; q.beginPath(); q.roundRect(x, 48, 17, 82, 8); q.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, roughness: 0.45, side: THREE.DoubleSide }); })();
  for (const d of [1, -1]) {
    for (const [i, m] of [[0, M.grey], [1, M.yellow], [2, M.red], [3, M.red], [4, M.red]]) both(s => { const a = ROW[i][0], b = ROW[i + 1][0]; face(d, [[a, 0], [a, s * wide(a)], [b, s * wide(b)], [b, 0]], m); });
    both(s => { const y0 = 3.21, y1 = 3.75, a = [[y0, s * 0.05], [y0, s * (wide(y0) - 0.07)], [y1, s * (wide(y1) - 0.1)], [y1, s * 0.05]]; face(d, a, M.rubber, 0.006); face(d, [[y0 + 0.035, s * 0.09], [y0 + 0.035, s * (wide(y0) - 0.115)], [y1 - 0.035, s * (wide(y1) - 0.14)], [y1 - 0.035, s * 0.09]], M.glass, 0.012);
      const P = (y, z, o) => [d * (F(y, z) + o), y, s * z]; pipe([P(3.12, 0.28, 0), P(3.2, 0.3, 0.09), P(3.2, 0.8, 0.09), P(3.18, 1.2, 0.09), P(3.1, 1.22, 0)], 0.017, M.white); pipe([P(3.19, 0.82, 0.03), P(3.3, 0.6, 0.03), P(3.5, 0.14, 0.03)], 0.012, M.rubber);   // madla a stěrače
      cylX(0.135, d * (F(1.62, 0.93) - 0.06), d * (F(1.62, 0.93) + 0.03), 1.62, s * 0.93, M.steel, 24); cylX(0.115, d * (F(1.62, 0.93) + 0.03), d * (F(1.62, 0.93) + 0.04), 1.62, s * 0.93, M.lens, 22);
      // nárazník se zaobleným obdélníkovým talířem, bílé okraje
      const z = s * 0.875, X = 7.55; box(d * X, d * (X + 0.12), 0.84, 1.3, z - 0.24, z + 0.24, M.black); cylX(0.13, d * (X + 0.1), d * 7.98, 1.06, z, M.black, 20); cylX(0.09, d * 7.95, d * 8.2, 1.06, z, M.steel, 18);
      for (const [o, m] of [[0, M.white], [0.045, M.black]]) cross([[z - 0.28, 0.86 + o], [z + 0.28, 0.86 + o], [z + 0.31, 1.06], [z + 0.28, 1.27 - o], [z - 0.28, 1.27 - o], [z - 0.31, 1.06]], d * 8.17, d * (8.235 + o * 0.33), m);
      // pluh se šikmými pruhy
      poly([[d * 7.62, 1.02, 0], [d * 7.46, 1.02, s * 1.53], [d * 7.4, 0.17, s * 1.53], [d * 7.56, 0.17, 0]], plough, [0, 1, 1, 1, 1, 0, 0, 0]).userData.keep = true;
      box(d * 7.52 - 0.13, d * 7.52 + 0.13, 0.42, 0.45, ...zb(s, 1.22, 1.55), M.frame); box(d * 7.52 - 0.02, d * 7.52 + 0.02, 0.44, 1.0, ...zb(s, 1.32, 1.38), M.frame);
      for (const [q, m] of [[0.55, M.tapR], [0.75, M.yellow]]) { if (m === M.yellow && s < 0) continue; cylZ(0.05, s * q - 0.07, s * q + 0.07, d * 7.72, 1.17, m, 12); pipe([[d * 7.72, 1.15, s * q], [d * 7.86, 0.95, s * q], [d * 7.84, 0.65, s * (q - 0.03)], [d * 7.72, 0.5, s * (q - 0.05)]], 0.032, M.rubber); } });
    pipe([[d * (F(1.42, -1.2)), 1.42, -1.2], [d * (F(1.8, -1.2) + 0.07), 1.5, -1.23], [d * (F(1.8, -1.2) + 0.07), 1.8, -1.22], [d * 7.82, 1.8, -0.45], [d * 7.86, 1.8, 0], [d * 7.82, 1.8, 0.45], [d * (F(1.8, 1.2) + 0.07), 1.8, 1.22], [d * F(1.8, 1.22), 1.8, 1.25]], 0.018, M.white); box(d * 7.8, d * 7.92, 1.78, 1.81, -0.43, 0.43, M.white);
    const p = plate(number, 0.9, 0.23, '#c62a22', '#e9e9e6', '#e9e9e6'); p.position.set(d * 7.738, 1.6, 0); p.rotation.y = d * Math.PI / 2; g.add(p); box(d * 7.6, d * 7.73, 1.48, 1.72, -0.45, 0.45, M.grey);
    { const y0 = 2.6, st = []; for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.08 : 0.21; st.push([y0 + Math.sin(a) * r, Math.cos(a) * r]); } for (let i = 0; i < 10; i++) { const [a, b] = [st[i], st[i + 1]]; pipe([[d * (F(...a) + 0.004), ...a], [d * (F((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) + 0.004), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [d * (F(...b) + 0.004), ...b]], 0.009, M.yellow, undefined, 4); } }
    box(d * 7.6, d * 7.72, 0.9, 1.24, -0.12, 0.12, M.black); add(new THREE.TorusGeometry(0.08, 0.03, 6, 14, Math.PI * 1.5), M.steel, d * 7.86, 1.05, 0).rotation.y = d > 0 ? 0 : Math.PI; for (const z of [-0.05, 0.05]) box(d * 7.84, d * 7.88, 0.55, 1.0, z - 0.012, z + 0.012, M.black); pipe([[d * 7.66, 0.95, -0.3], [d * 7.8, 0.8, -0.28], [d * 7.82, 0.4, -0.2], [d * 7.72, 0.28, -0.4], [d * 7.72, 0.32, -0.75]], 0.05, M.rubber);
    box(d * 7.1, d * 5.5, 1.9, 2.75, -1.3, 1.3, M.frame); cross([[-1.45, 1.05], [1.45, 1.05], [1.4, 3.75], [-1.4, 3.75]], d * 5.4, d * 5.42, M.frame);
  }

  // ---- rám, nádrže a podvozky ----
  box(-7.4, 7.4, 0.9, 1.1, -1.3, 1.3, M.frame); box(-2.7, 0.75, 0.3, 0.92, -1.35, 1.35, M.frame); both(s => { for (const x of [-2.4, -1.75, -1.1, -0.45, 0.2]) box(x - 0.02, x + 0.02, 0.32, 0.92, ...zb(s, 1.35, 1.38), M.black); box(-2.72, 0.77, 0.6, 0.63, ...zb(s, 1.35, 1.4), M.black); });
  cylZ(0.3, -1.25, 1.25, 1.35, 0.62, M.frame, 26); both(s => cylZ(0.26, ...zb(s, 1.25, 1.31), 1.35, 0.62, M.frame, 22));
  for (const c of [-4.3, 4.3]) { box(c - 1.7, c + 1.7, 0.5, 0.75, -0.55, 0.55, M.dark); box(c - 0.3, c + 0.3, 0.6, 0.95, -1.25, 1.25, M.dark);
    both(s => { side([[c - 1.85, 0.5], [c - 1.8, 0.84], [c - 0.75, 0.88], [c - 0.55, 0.66], [c + 0.55, 0.66], [c + 0.75, 0.88], [c + 1.8, 0.84], [c + 1.85, 0.5], [c + 1.5, 0.36], [c + 0.9, 0.36], [c + 0.6, 0.3], [c - 0.6, 0.3], [c - 0.9, 0.36], [c - 1.5, 0.36]], ...zb(s, 1.06, 1.16), M.frame);
      for (const x of [c - 1.2, c + 1.2]) { box(x - 0.18, x + 0.18, 0.32, 0.72, ...zb(s, 1.14, 1.27), M.frame); cylZ(0.12, ...zb(s, 1.26, 1.31), x, R, M.black, 18); for (const e of [-0.3, 0.3]) cylY(0.075, 0.62, 0.95, x + e, s * 1.2, M.black, 12); }
      for (const e of [-0.32, 0.32]) cylY(0.1, 0.5, 0.95, c + e, s * 1.22, M.black, 14); box(c - 0.5, c + 0.5, 0.42, 0.52, ...zb(s, 1.14, 1.3), M.frame); cylX(0.07, c - 1.75, c - 1.45, 0.75, s * 1.22, M.black, 12); }); }
  const wheels = AX.map(x => { const w = group(x, R); cylZ(0.09, -0.78, 0.78, 0, 0, M.steel, 10, w); both(s => { cylZ(R, ...zb(s, 0.69, 0.82), 0, 0, M.wheel, 36, w); cylZ(R + 0.03, ...zb(s, 0.66, 0.695), 0, 0, M.steel, 36, w); cylZ(R - 0.07, ...zb(s, 0.82, 0.83), 0, 0, M.dark, 30, w); cylZ(R - 0.16, ...zb(s, 0.83, 0.85), 0, 0, M.wheel, 24, w); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; cylZ(0.05, ...zb(s, 0.85, 0.86), Math.cos(a) * 0.23, Math.sin(a) * 0.23, M.dark, 10, w); } }); return w; });
  both(s => { for (let x = -7.2; x < 7.3; x += 0.2) rv.push([x, 1.16, s * (W + 0.025)]); }); rivets(g, rv, M.grey, 0.012); bake(g);
  const update = a => wheels.forEach(w => { w.rotation.z = a; }); update(0.6);
  return { group: g, update, radius: R, length: L };
}
