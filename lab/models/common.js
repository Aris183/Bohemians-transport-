// Společné stavební díly 3D modelů (materiály, tělesa, kola s paprsky, parní rozvod, tabulky, nýty). Samotné tvary vozidel jsou v souborech jednotlivých modelů.
// Metry; osa X = podél vozidla (dopředu +), Y = nahoru od hlavy kolejnice nebo vozovky, Z = napříč (+Z = pravá strana ve směru jízdy).
import * as THREE from '../vendor/three.min.js';
export { THREE };

export const mat = (color, roughness = 0.6, metalness = 0.2, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
export const both = fn => [-1, 1].forEach(fn);
export const zb = (s, a, b) => s > 0 ? [a, b] : [-b, -a];   // rozsah napříč na straně s, měřeno od osy vozidla
const DS = { side: THREE.DoubleSide };
export const steamMats = () => ({
  black: mat(0x222427, 0.5, 0.35, DS), soot: mat(0x17181a, 0.75, 0.2), edge: mat(0x303338, 0.5, 0.4), red: mat(0xa8322a, 0.55, 0.1), white: mat(0xe9e6dc, 0.5, 0.1), steel: mat(0x9a9fa6, 0.35, 0.8),
  brass: mat(0xb8904a, 0.35, 0.8), copper: mat(0xb0653a, 0.35, 0.8), glass: mat(0x9db7c4, 0.15, 0.3, DS), lamp: mat(0xfff2c4, 0.2, 0.1), inner: mat(0x0c0c0d, 0.95, 0), coal: mat(0x0e0e10, 0.9, 0.1, { flatShading: true }),
});

export function helpers(first) {
  let root = first; const into = o => { root = o; return o; };   // into(skupina) = další tělesa se staví do ní (tendr zvlášť od stroje)
  const add = (geo, m, x = 0, y = 0, z = 0, parent = root) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (x0, x1, y0, y1, z0, z1, m, parent) => add(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, parent);
  const cylX = (r, x0, x1, y, z, m, seg = 32, parent, r1 = r) => { const o = add(new THREE.CylinderGeometry(r, r1, Math.abs(x1 - x0), seg), m, (x0 + x1) / 2, y, z, parent); o.rotation.z = Math.PI / 2; return o; };   // r = poloměr vzadu (menší x), r1 vpředu
  const cylY = (r, y0, y1, x, z, m, seg = 24, parent, r1 = r) => add(new THREE.CylinderGeometry(r1, r, y1 - y0, seg), m, x, (y0 + y1) / 2, z, parent);   // r dole, r1 nahoře
  const cylZ = (r, z0, z1, x, y, m, seg = 24, parent) => { const o = add(new THREE.CylinderGeometry(r, r, Math.abs(z1 - z0), seg), m, x, y, (z0 + z1) / 2, parent); o.rotation.x = Math.PI / 2; return o; };
  const lathe = (pts, x, y, z, m, seg = 40, parent) => add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), m, x, y, z, parent);   // pts = [poloměr, výška]
  const latheX = (pts, x, y, z, m, seg = 40, parent) => { const o = lathe(pts, x, y, z, m, seg, parent); o.rotation.z = -Math.PI / 2; return o; };   // rotační těleso s osou podél vozidla
  const pipe = (pts, r, m, parent, seg = 6) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.15), pts.length * 5, r, seg), m, 0, 0, 0, parent);
  const bar = (a, b, w, d, m, parent) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = add(new THREE.BoxGeometry(l, w, d), m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2], parent); o.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); return o; };   // tyč v rovině X–Y
  // deska podle obrysu: side = obrys (x, y) v rovině boku tlustý d od z; cross = příčný obrys (z, y) protažený od x0 do x1
  const shape = (pts, holes = []) => { const sh = new THREE.Shape(); pts.forEach((p, i) => { if (i === 0) sh.moveTo(p[0], p[1]); else if (p.length === 4) sh.quadraticCurveTo(p[0], p[1], p[2], p[3]); else sh.lineTo(p[0], p[1]); }); sh.closePath();
    for (const h of holes) { const q = new THREE.Path(); if (typeof h === 'function') h(q); else { h.forEach((p, i) => { if (i === 0) q.moveTo(p[0], p[1]); else if (p.length === 4) q.quadraticCurveTo(p[0], p[1], p[2], p[3]); else q.lineTo(p[0], p[1]); }); q.closePath(); } sh.holes.push(q); } return sh; };
  const side = (pts, z0, z1, m, holes, parent, seg = 10) => add(new THREE.ExtrudeGeometry(shape(pts, holes), { depth: Math.abs(z1 - z0), bevelEnabled: false, curveSegments: seg }), m, 0, 0, Math.min(z0, z1), parent);
  const cross = (pts, x0, x1, m, holes, parent, seg = 12) => { const sh = shape(pts.map(p => p.length === 4 ? [-p[0], p[1], -p[2], p[3]] : [-p[0], p[1]]), (holes || []).map(h => typeof h === 'function' ? h : h.map(p => p.length === 4 ? [-p[0], p[1], -p[2], p[3]] : [-p[0], p[1]])));
    const o = add(new THREE.ExtrudeGeometry(sh, { depth: Math.abs(x1 - x0), bevelEnabled: false, curveSegments: seg }), m, Math.min(x0, x1), 0, 0, parent); o.rotation.y = Math.PI / 2; return o; };
  const group = (x = 0, y = 0, z = 0, parent = root) => { const o = new THREE.Group(); o.position.set(x, y, z); o.userData.moving = true; parent.add(o); return o; };   // pohyblivá skupina (kolo, tyč…)
  return { into, add, box, cylX, cylY, cylZ, lathe, latheX, pipe, bar, side, cross, group };
}
export const rrect = (x0, x1, y0, y1, r) => [[x0 + r, y0], [x1 - r, y0], [x1, y0, x1, y0 + r], [x1, y1 - r], [x1, y1, x1 - r, y1], [x0 + r, y1], [x0, y1, x0, y1 - r], [x0, y0 + r], [x0, y0, x0 + r, y0]];   // obdélník se zaoblenými rohy
export const ring = (x, y, r) => q => q.absarc(x, y, r, 0, Math.PI * 2);   // kulatý otvor

// Kolo parní lokomotivy: obruč, okolek, paprsky, náboj, protizávaží a čep kliky. q = natočená skupina strany (klika míří na +X).
export function spokeWheel(h, parent, z, s, o) {
  const { r, n = 12, tire, body, steel, pin = 0, pinZ = 0, weight = 0, rim = 0.055, wAng = Math.PI, boss = 0.12 } = o, { add, cylZ } = h;
  const t = add(new THREE.TorusGeometry(r - rim / 2, rim / 2, 6, 36), tire, 0, 0, z, parent); t.scale.z = 2.2;
  add(new THREE.TorusGeometry(r + 0.004, 0.02, 4, 36), steel, 0, 0, z - s * 0.065, parent);
  add(new THREE.TorusGeometry(r - rim - 0.02, 0.028, 5, 30), body, 0, 0, z, parent);
  const l = r - rim - 0.02 - boss * 0.6; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, d = boss * 0.6 + l / 2, sp = add(new THREE.CylinderGeometry(0.02, 0.032, l, 5, 1, true), body, Math.cos(a) * d, Math.sin(a) * d, z, parent); sp.rotation.z = a - Math.PI / 2; }
  cylZ(boss, z - 0.07, z + 0.07, 0, 0, body, 20, parent); cylZ(boss * 0.6, z - 0.09, z + 0.09, 0, 0, steel, 16, parent);
  if (weight) { const w = new THREE.Shape(), R = r - rim - 0.015, a0 = wAng - weight, a1 = wAng + weight; w.absarc(0, 0, R, a0, a1, false); w.closePath(); add(new THREE.ExtrudeGeometry(w, { depth: 0.07, bevelEnabled: false, curveSegments: 14 }), body, 0, 0, z - 0.035, parent); }
  if (pin) { cylZ(0.1, z - 0.04, z + 0.075, pin, 0, body, 18, parent); cylZ(0.045, z, s * pinZ, pin, 0, steel, 14, parent); }
}

// Ojnice, spojnice, křižák a Heusingerův rozvod jedné strany. Vrací funkci (úhel kol) → poloha všech tyčí. a = { s, axles, drive = hnací náprava, r, crank, len = délka ojnice, cylY, valveX a valveY = konec šoupátkové tyče, link = [x, y, rameno] kulisy, zSide, zMain }
export function heusinger(h, a) {
  const { box, cylZ, bar, cylX, add, group } = h, { s, axles, drive, r, crank, valveX, cylY, zSide, zMain, len, link, valveY, M, barMat = M.white, gearMat = barMat, sideMat = barMat, eccR = 0.13 } = a, z1 = s * zSide, z2 = s * zMain, z3 = s * (zMain + 0.09), dx = axles[drive];
  const sd = group(), wS = 0.035; bar([axles[0], 0, z1], [axles[axles.length - 1], 0, z1], 0.085, wS, sideMat, sd); axles.forEach((x, i) => { cylZ(i === drive ? 0.11 : 0.088, z1 - 0.035, z1 + 0.035, x, 0, sideMat, 18, sd); cylZ(0.035, z1 - 0.045, z1 + 0.045, x, 0, M.steel, 10, sd); });
  const rod = (l, z, w, big, small, m = barMat) => { const o = group(); box(0, l, -w / 2, w / 2, z - 0.02, z + 0.02, m, o); cylZ(big, z - 0.04, z + 0.04, 0, 0, m, 18, o); cylZ(small, z - 0.035, z + 0.035, l, 0, m, 16, o); return o; };
  const main = rod(len, z2, 0.1, 0.12, 0.085);
  const cr = group(); box(-0.17, 0.17, cylY - 0.14, cylY + 0.14, z2 - s * 0.09, z2 - s * 0.035, barMat, cr); box(-0.2, 0.2, cylY + 0.1, cylY + 0.16, z2 - 0.09, z2 + 0.05, M.steel, cr); cylX(0.036, 0.1, 1.25, cylY, z2, M.steel, 12, cr); box(-0.03, 0.03, cylY - 0.36, cylY - 0.1, z2 + s * 0.05, z2 + s * 0.075, barMat, cr); cylZ(0.05, z2 - 0.05, z2 + 0.06, 0, cylY, M.steel, 14, cr);
  const ec = group(); { const e = [Math.cos(Math.PI / 2) * eccR, Math.sin(Math.PI / 2) * eccR]; bar([crank, 0, z3 - s * 0.02], [e[0], e[1], z3 - s * 0.02], 0.08, 0.035, gearMat, ec); cylZ(0.055, z3 - 0.04, z3 + 0.04, e[0], e[1], gearMat, 14, ec); cylZ(0.07, z2, z3 + 0.01, crank, 0, gearMat, 14, ec); }
  const [lx, ly, arm] = link, er = rod(1, z3, 0.05, 0.05, 0.045, gearMat), li = group(lx, ly, 0); box(-0.035, 0.035, -arm, 0.2, z3 - 0.03, z3 + 0.03, gearMat, li); cylZ(0.06, z3 - 0.06, z3 + 0.06, 0, 0, M.steel, 16, li); cylZ(0.05, z3 - 0.05, z3 + 0.05, 0, -arm, gearMat, 14, li);
  const vx0 = valveX, rr = rod(1, z3 - s * 0.06, 0.045, 0.04, 0.045, gearMat), lv = rod(1, z3 - s * 0.02, 0.05, 0.045, 0.04, gearMat), un = rod(1, z3 - s * 0.04, 0.035, 0.035, 0.035, gearMat), vs = group(); cylX(0.025, 0, 0.35, valveY, z3 - s * 0.06, M.steel, 10, vs);
  const place = (o, x0, y0, x1, y1) => { o.position.x = x0; o.position.y = y0; o.rotation.z = Math.atan2(y1 - y0, x1 - x0); };
  const stretch = (o, x0, y0, x1, y1) => { place(o, x0, y0, x1, y1); o.scale.x = Math.hypot(x1 - x0, y1 - y0); };
  return t => { const c = Math.cos(t), q = Math.sin(t), cx = dx + c * crank, cy = r + q * crank, hx = cx + Math.sqrt(len * len - (cylY - cy) ** 2); sd.position.set(c * crank, cy, 0); place(main, cx, cy, hx, cylY); cr.position.x = hx;
    ec.position.set(dx, r, 0); ec.rotation.z = t; const ex = dx - q * eccR, ey = r + c * eccR, k = Math.asin(Math.max(-0.6, Math.min(0.6, (ex - dx) / arm))); li.rotation.z = k; const bx = lx + Math.sin(k) * arm, by = ly - Math.cos(k) * arm; stretch(er, ex, ey, bx, by);
    const vx = vx0 - Math.sin(k) * 0.12 + (hx - (dx + len)) * 0.1, px = lx - Math.sin(k) * 0.12, py = ly + 0.12; stretch(rr, px, py, vx, valveY - 0.06); vs.position.x = vx; const ux = vx + (hx - (dx + len)) * 0.55 + 0.02, uy = cylY - 0.3; stretch(lv, vx, valveY, ux, uy); stretch(un, hx, cylY - 0.33, ux, uy); };
}

export function plate(text, w, h, bg = '#b3261c', fg = '#f0cf5a', edge = '#e8c34a', font = 'bold') {   // číselná tabulka (kreslená do plátna)
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.max(16, Math.round(256 * h / w)); const q = c.getContext('2d'); q.fillStyle = bg; q.fillRect(0, 0, c.width, c.height); if (edge) { q.strokeStyle = edge; q.lineWidth = 6; q.strokeRect(5, 5, c.width - 10, c.height - 10); }
  q.fillStyle = fg; q.font = font + ' ' + Math.round(c.height * 0.66) + 'px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, c.width / 2, c.height * 0.54, c.width * 0.88);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); o.userData.keep = true; return o;
}
export function rivets(root, pts, m, r = 0.0125) {   // nýty a šrouby jedním voláním (instance)
  const im = new THREE.InstancedMesh(new THREE.OctahedronGeometry(r, 0), m, pts.length), m4 = new THREE.Matrix4(); pts.forEach((p, i) => im.setMatrixAt(i, m4.makeTranslation(...p))); im.userData.keep = true; root.add(im); return im;
}

// Spojí všechna nepohyblivá tělesa se stejným materiálem do jednoho (desítky místo stovek volání grafiky – kvůli telefonu). Pohyblivé skupiny (userData.moving) zůstávají samostatné a spojí se uvnitř sebe.
export function bake(root) {
  const inv = new THREE.Matrix4(), m4 = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), lists = new Map(), old = [], sub = [];
  root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
  (function walk(o) { for (const c of o.children) { if (c.userData.moving) { sub.push(c); continue; } if (c.userData.keep) { c.receiveShadow = true; continue; } if (c.isMesh) { if (!lists.has(c.material)) lists.set(c.material, []); lists.get(c.material).push(c); old.push(c); } walk(c); } })(root);
  for (const [material, meshes] of lists) {
    const pos = [], nor = [], idx = [];
    for (const o of meshes) { m4.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m4); const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, base = pos.length / 3, flip = m4.determinant() < 0;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m4); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); }
      const q = g.index ? g.index.array : null, cnt = q ? q.length : p.count; for (let i = 0; i < cnt; i += 3) { const a = q ? q[i] : i, b = q ? q[i + 1] : i + 1, c = q ? q[i + 2] : i + 2; idx.push(base + a, base + (flip ? c : b), base + (flip ? b : c)); } g.dispose(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const o = new THREE.Mesh(g, material); o.castShadow = o.receiveShadow = true; o.userData.baked = true; root.add(o);
  }
  old.forEach(o => o.removeFromParent()); sub.forEach(bake); return root;
}

// Lokomotiva s tendrem = dva samostatné vozy. defs = [[skupina, střed], …] v souřadnicích celé lokomotivy; každá skupina dostane počátek do svého středu, aby se dala natočit na koleji zvlášť.
export function split(defs) { return defs.map(([g, at]) => { const o = new THREE.Group(); g.position.x = -at; o.add(g); return o; }); }
// Totéž pro umístění na mapě (view3d v src/renderer.js): vzdálenosti v polích, 1 pole = 12 m.
export const onRail = parts => parts.map(([c, f, r]) => ({ c: c / 12, f: f / 12, r: r / 12 }));
