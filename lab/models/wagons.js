// Vagóny pro Test 3D: čtyřnápravové vozy dlouhé 14 m (stejná délka jako ve hře). Zatím podle obecného vzhledu vozů, ne podle konkrétní fotografie.
// Osy jako u lokomotivy: X podél (dopředu +), Y nahoru od hlavy kolejnice, Z napříč. Rozměry v metrech.
import * as THREE from '../vendor/three.min.js';

const mat = (color, roughness = 0.8, metalness = 0.1) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const M = { iron: mat(0x2a2b2e, 0.7, 0.3), steel: mat(0x9a9fa6, 0.35, 0.8), wheel: mat(0x3a3b40, 0.5, 0.5), wood: mat(0x7d4a30), dark: mat(0x5a3522), floor: mat(0x4a3626), log: mat(0x7a5232, 0.95, 0), cut: mat(0xd9b27c, 0.9, 0),
  tank: mat(0x5d7f97, 0.45, 0.4), roof: mat(0x6b6e70, 0.8), glass: mat(0x24343c, 0.2, 0.4), cream: mat(0xe6dcb8, 0.6) };
const L = 13.4;   // délka skříně bez nárazníků

export function buildWagon(cargo, full, look) {
  const g = new THREE.Group();
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const box = (x0, x1, y0, y1, z0, z1, m) => add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const cylX = (r, x0, x1, y, z, m, seg = 24) => { const o = add(new THREE.CylinderGeometry(r, r, x1 - x0, seg), m, (x0 + x1) / 2, y, z); o.rotation.z = Math.PI / 2; return o; };
  const cylZ = (r, z0, z1, x, y, m, seg = 24) => { const o = add(new THREE.CylinderGeometry(r, r, z1 - z0, seg), m, x, y, (z0 + z1) / 2); o.rotation.x = Math.PI / 2; return o; };
  const both = fn => [-1, 1].forEach(fn), h = L / 2;

  // ---- podvozek: rám, nárazníky, dva dvounápravové podvozky, brzdová skříň ----
  both(s => { box(-h, h, 0.86, 1.12, s * 1.2 - 0.06, s * 1.2 + 0.06, M.iron); box(-h + 3.6, h - 3.6, 0.6, 0.68, s * 1.05 - 0.04, s * 1.05 + 0.04, M.iron); });
  box(-h, h, 1.0, 1.12, -1.2, 1.2, M.iron);
  both(e => { box(Math.min(e * h, e * (h + 0.08)), Math.max(e * h, e * (h + 0.08)), 0.8, 1.18, -1.35, 1.35, M.iron);
    both(s => { cylX(0.09, Math.min(e * h, e * (h + 0.28)), Math.max(e * h, e * (h + 0.28)), 1.0, s * 0.87, M.iron, 12); cylX(0.2, Math.min(e * (h + 0.25), e * (h + 0.31)), Math.max(e * (h + 0.25), e * (h + 0.31)), 1.0, s * 0.87, M.steel, 20); });
    const bx = e * (h - 2.5);
    both(s => { box(bx - 1.35, bx + 1.35, 0.42, 0.62, s * 1.02 - 0.05, s * 1.02 + 0.05, M.iron); both(w => box(bx + w * 0.9 - 0.13, bx + w * 0.9 + 0.13, 0.32, 0.72, s * 1.02 - 0.1, s * 1.02 + 0.1, M.iron)); box(bx - 0.3, bx + 0.3, 0.45, 0.86, s * 1.02 - 0.08, s * 1.02 + 0.08, M.iron); });
    both(w => { cylZ(0.06, -0.8, 0.8, bx + w * 0.9, 0.46, M.steel, 10); both(s => { cylZ(0.46, s * 0.75 - 0.06, s * 0.75 + 0.06, bx + w * 0.9, 0.46, M.steel, 28); cylZ(0.38, s * 0.76 - 0.07, s * 0.76 + 0.07, bx + w * 0.9, 0.46, M.wheel, 24); }); });
  });

  const fold = (n, fn) => { for (let i = 0; i <= n; i++) fn(-h + i * L / n); };
  if (cargo === 'pax' || cargo === 'mail') {   // osobní / poštovní vůz: skříň s okny a oblá střecha
    const mail = cargo === 'mail', low = mail ? mat(0xb8862a) : mat(0x2f5a3c), up = mail ? mat(0xd9ab3c) : mat(0x47744f), a = h - (mail ? 0 : 0.9);
    box(-a, a, 1.12, 2.1, -1.42, 1.42, low); box(-a, a, 2.1, 3.25, -1.4, 1.4, up); both(s => box(-a, a, 2.06, 2.13, s * 1.43 - 0.02, s * 1.43 + 0.02, M.cream));
    const arc = new THREE.Shape(); arc.moveTo(-1.5, 0); for (let i = 0; i <= 16; i++) { const v = -1.5 + i * 3 / 16; arc.lineTo(v, 0.62 * (1 - (v / 1.5) ** 2) + 0.06); } arc.lineTo(1.5, 0); arc.closePath();   // oblá střecha
    const rg = new THREE.ExtrudeGeometry(arc, { depth: L + 0.2, bevelEnabled: false }); rg.rotateY(Math.PI / 2); add(rg, M.roof, -h - 0.1, 3.22, 0);
    if (mail) { both(s => { [-3.6, 3.6].forEach(x => { box(x - 0.9, x + 0.9, 1.15, 3.1, s * 1.44 - 0.02, s * 1.44 + 0.02, low); box(x - 0.6, x + 0.6, 2.3, 2.8, s * 1.46 - 0.02, s * 1.46 + 0.02, M.glass); }); [-0.9, 0.9].forEach(x => box(x - 0.45, x + 0.45, 2.3, 2.9, s * 1.42 - 0.02, s * 1.42 + 0.02, M.glass)); }); }
    else {
      for (let i = 0; i < 9; i++) both(s => { const x = -a + 0.75 + i * (2 * a - 1.5) / 8; box(x - 0.44, x + 0.44, 2.2, 2.98, s * 1.41 - 0.02, s * 1.41 + 0.02, M.cream); box(x - 0.38, x + 0.38, 2.26, 2.92, s * 1.43 - 0.02, s * 1.43 + 0.02, M.glass); });
      both(e => { box(Math.min(e * a, e * h), Math.max(e * a, e * h), 1.1, 1.2, -1.4, 1.4, M.floor); both(s => { box(e * h - 0.05, e * h + 0.05, 1.2, 3.2, s * 1.3 - 0.04, s * 1.3 + 0.04, M.iron); box(Math.min(e * a, e * h), Math.max(e * a, e * h), 2.05, 2.11, s * 1.32 - 0.02, s * 1.32 + 0.02, M.steel); box(e * (h - 0.45) - 0.3, e * (h - 0.45) + 0.3, 0.5, 0.56, s * 1.35 - 0.15, s * 1.35 + 0.15, M.iron); });
        box(e * a - 0.02, e * a + 0.02, 1.2, 3.0, -0.4, 0.4, M.dark); });   // otevřené plošiny na koncích
    }
    [-4, 0, 4].forEach(x => cylX(0.1, x - 0.2, x + 0.2, 3.92, 0, M.iron, 12));
  } else if (cargo === 'fuel') {   // plošinový vůz na jaderné palivo: až čtyři světlé kontejnery se žlutým pruhem (vzhled zjednodušený, ne podle konkrétního vozu)
    box(-h, h, 1.12, 1.3, -1.38, 1.38, M.floor); both(s => box(-h, h, 0.98, 1.34, s * 1.4 - 0.04, s * 1.4 + 0.04, M.iron));
    const shell = mat(0xd5dade, 0.45, 0.35), band = mat(0xe8b820, 0.6, 0.05), w = (L - 0.6) / 4, n = Math.floor(full * 4 + 0.01);   // hra posílá naložení po třetinách, proto dolů: 1, 2 nebo 4 kontejnery
    for (let i = 0; i < 4; i++) { const a = -h + 0.3 + i * w, b = a + w;
      [a + 0.6, b - 0.6].forEach(x => box(x - 0.12, x + 0.12, 1.3, 1.5, -1.1, 1.1, M.iron)); if (i >= n) continue;
      box(a + 0.15, b - 0.15, 1.5, 3.05, -1.05, 1.05, shell); box(a + 0.13, b - 0.13, 2.05, 2.45, -1.07, 1.07, band); [a + 0.6, b - 0.6].forEach(x => { both(s => box(x - 0.06, x + 0.06, 1.3, 3.1, s * 1.09 - 0.03, s * 1.09 + 0.03, M.iron)); box(x - 0.06, x + 0.06, 3.05, 3.11, -1.1, 1.1, M.iron); }); }
  } else if (cargo === 'water') {   // cisterna
    box(-h, h, 1.12, 1.2, -1.3, 1.3, M.floor); cylX(1.12, -h + 0.7, h - 0.7, 2.42, 0, M.tank, 40);
    both(e => { const o = add(new THREE.SphereGeometry(1.12, 28, 14), M.tank, e * (h - 0.7), 2.42, 0); o.scale.x = 0.28; });
    [-4.2, -1.4, 1.4, 4.2].forEach(x => { cylX(1.14, x - 0.05, x + 0.05, 2.42, 0, M.iron, 40); box(x - 0.15, x + 0.15, 1.12, 1.6, -0.9, 0.9, M.iron); });
    add(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 24), M.tank, 0, 3.7, 0); add(new THREE.CylinderGeometry(0.45, 0.45, 0.07, 24), M.iron, 0, 3.97, 0);
  } else if (cargo === 'wood') {   // plošinový vůz s klanicemi a kládami
    box(-h, h, 1.12, 1.26, -1.38, 1.38, M.floor); fold(6, x => { if (Math.abs(x) < h) both(s => box(x - 0.05, x + 0.05, 1.1, 2.7, s * 1.36 - 0.05, s * 1.36 + 0.05, M.iron)); }); both(e => both(s => box(e * (h - 0.3) - 0.05, e * (h - 0.3) + 0.05, 1.1, 2.7, s * 1.36 - 0.05, s * 1.36 + 0.05, M.iron)));
    const rows = Math.ceil(full * 3); let i = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < 5 - r; c++, i++) { const rr = 0.24 + (i * 7 % 3) * 0.015, dx = ((i * 5) % 4 - 1.5) * 0.12, z = (c - (4 - r) / 2) * 0.51, y = 1.27 + 0.25 + r * 0.44; cylX(rr, -h + 0.45 + dx, h - 0.45 + dx, y, z, M.log, 14); both(e => cylX(rr * 0.9, e * (h - 0.45) + dx - 0.02, e * (h - 0.45) + dx + 0.02, y, z, M.cut, 14)); }
  } else {   // otevřený vysokostěnný vůz: prkenné stěny, železné výztuhy, dveře uprostřed, náklad uvnitř
    box(-h, h, 1.12, 1.22, -1.4, 1.4, M.floor);
    for (let i = 0; i < 6; i++) { const y = 1.22 + i * 0.23, m = i % 2 ? M.wood : mat(0x86523a); both(s => box(-h, h, y + 0.008, y + 0.222, s * 1.38 - 0.04, s * 1.38 + 0.04, m)); both(e => box(e * h - 0.04, e * h + 0.04, y + 0.008, y + 0.222, -1.38, 1.38, m)); }
    fold(8, x => both(s => box(x - 0.05, x + 0.05, 1.12, 2.64, s * 1.45 - 0.04, s * 1.45 + 0.04, M.iron))); both(s => { box(-h, h, 2.6, 2.67, s * 1.38 - 0.06, s * 1.38 + 0.06, M.iron); box(-0.75, 0.75, 1.75, 1.82, s * 1.46 - 0.03, s * 1.46 + 0.03, M.iron); });
    both(e => box(e * h - 0.06, e * h + 0.06, 2.6, 2.67, -1.4, 1.4, M.iron));
    if (full > 0) {
      const top = mat(new THREE.Color(look.color).getHex(), 0.95, 0), y1 = 1.25 + 1.2 * full; box(-h + 0.05, h - 0.05, 1.22, y1, -1.33, 1.33, top);
      if (['planks', 'bricks', 'steel', 'goods', 'food', 'beer', 'wine', 'hops'].includes(cargo)) {   // kusový náklad: srovnané hranoly
        const n = ['planks', 'bricks', 'steel'].includes(cargo) ? 5 : 9, alt = mat(new THREE.Color(look.top).getHex(), 0.9, 0); for (let i = 0; i < n; i++) both(s => { const w = (L - 0.6) / n, x = -h + 0.3 + w * i; box(x + 0.06, x + w - 0.06, y1, y1 + 0.35 + ((i + (s > 0 ? 1 : 0)) % 2) * 0.12, s > 0 ? 0.05 : -1.25, s > 0 ? 1.25 : -0.05, i % 2 ? top : alt); });
      } else {   // sypký náklad: nerovná hromada
        const geo = new THREE.PlaneGeometry(L - 0.12, 2.64, 44, 12), p = geo.attributes.position; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        for (let i = 0; i < p.count; i++) { const u = p.getX(i) / h, v = p.getY(i) / 1.32, edge = Math.max(0, 1 - v * v) * Math.max(0, 1 - u ** 8); p.setZ(i, edge * (0.42 + 0.12 * Math.sin(u * 14)) + (rnd() - 0.5) * 0.13 * edge); }
        geo.computeVertexNormals(); const nx = geo.toNonIndexed(); nx.computeVertexNormals(); const o = add(nx, top, 0, y1 + 0.005, 0); o.rotation.x = -Math.PI / 2;
      }
    }
  }
  return { group: g, update() {}, radius: 0.46, length: 14 };
}
