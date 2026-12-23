// 3D portál tunelu (silniční = beton, železniční = kámen). Metry, 1 pole = 12 m. Tvar odpovídá 2D kresbě (src/portalart.js).
// buildPortal(o) vrací THREE.Group: počátek je ve středu hrany mezi vjezdovým polem a prvním polem pod kopcem, ve výšce vozovky (temene kolejnice);
//   osa X = do kopce, Y = nahoru, Z = napříč (−6 až 6). Otvor tedy míří k −X. Pro jiný směr stačí skupinu otočit kolem osy Y.
// o.rail      železniční (jinak silniční)
// o.h         výšky terénu v rozích pole pod kopcem: [hrana Z−, hrana Z+, zadní Z−, zadní Z+] (m); násep na ně přesně navazuje
// o.joinL/R   na straně Z− / Z+ pokračuje zeď souběžného tunelu (bez šikmého ramene)
// o.earth     true = zelený násep nad portálem, 'mask' = násep jen zakrývá, co je za ním (trávu kreslí 2D hra), false = bez náspu
// o.inside    jak dlouhý kus ostění je za otvorem (m, výchozí 6; v samostatném 3D světě klidně celá délka tunelu)
import { THREE, helpers, bake, mat } from './common.js';

export const PORTAL_M = {
  rail: { hw: 2.76, spring: 3.9, crown: 7.2, top: 8.6, a: 3.96 },   // hw = půlka šířky otvoru, a = kde od osy začínají šikmá ramena
  road: { hw: 3.72, spring: 2.7, crown: 5.3, top: 6.6, a: 4.8 },
};
const rnd = i => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
function stoneTexture(rail) {   // řádkové zdivo z kvádrů / bedněný beton se svislými stopami vody; obrázek pokrývá 12 × 9 m
  const c = document.createElement('canvas'), W = c.width = 768, H = c.height = 576, g = c.getContext('2d'), k = W / 12; g.fillStyle = rail ? '#8f8674' : '#a3a29a'; g.fillRect(0, 0, W, H);
  if (rail) for (let r = 0, y = 0; y < 9; y += 0.6, r++) for (let i = 0, x = r % 2 ? -0.6 : 0; x < 12; i++) { const w = 1 + rnd(r * 31 + i) * 0.5, v = 118 + rnd(r * 17 + i * 5) * 46; g.fillStyle = `rgb(${v + 14 | 0},${v + 6 | 0},${v - 10 | 0})`; g.fillRect(x * k + 1.5, H - (y + 0.6) * k + 1.5, w * k - 3, 0.6 * k - 3); g.fillStyle = 'rgba(255,248,226,.16)'; g.fillRect(x * k + 1.5, H - (y + 0.6) * k + 1.5, w * k - 3, 4); x += w; }
  else { g.fillStyle = 'rgba(40,40,36,.3)'; for (let y = 2.4; y < 9; y += 2.4) g.fillRect(0, H - y * k, W, 2); for (let x = 3; x < 12; x += 3) g.fillRect(x * k, 0, 2, H); g.fillStyle = 'rgba(60,58,50,.5)'; for (let y = 1.2; y < 9; y += 2.4) for (let x = 0.75; x < 12; x += 1.5) { g.beginPath(); g.arc(x * k, H - y * k, 2.6, 0, 7); g.fill(); } }
  for (let i = 0; i < 26; i++) { const x = rnd(i + 300) * W, l = (0.2 + rnd(i + 400) * 0.6) * H, q = g.createLinearGradient(0, 0, 0, l); q.addColorStop(0, 'rgba(38,36,28,.22)'); q.addColorStop(1, 'rgba(38,36,28,0)'); g.fillStyle = q; g.fillRect(x, 0, 5 + rnd(i) * 18, l); }
  const q = g.createLinearGradient(0, H, 0, H - 1.6 * k); q.addColorStop(0, 'rgba(48,62,28,.45)'); q.addColorStop(1, 'rgba(48,62,28,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const archPts = (d, g = 0, n = 16) => { const p = [[-d.hw - g, 0]]; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; p.push([-(d.hw + g) * Math.cos(a), d.spring + (d.crown - d.spring + g) * Math.sin(a)]); } p.push([d.hw + g, 0]); return p; };   // [z, y]
// Plocha z trojúhelníků s barvami ve vrcholech (ostění, které mizí ve tmě, a násep)
function sheet(tris, cols, material) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3)); if (cols) g.setAttribute('color', new THREE.Float32BufferAttribute(cols.flat(), 3)); g.computeVertexNormals();
  const o = new THREE.Mesh(g, material); o.userData.keep = true; return o;
}
export function buildPortal(o = {}) {
  const rail = !!o.rail, d = rail ? PORTAL_M.rail : PORTAL_M.road, h = o.h || [0, 0, 4.9, 4.9], mask = o.earth === 'mask', L = o.inside || (mask ? 3 : 6), foot = mask ? 0 : -0.8, G = new THREE.Group(), root = new THREE.Group(), { cross, box, add } = helpers(root), D = 0.9; G.add(root);
  const tex = stoneTexture(rail), wallM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 }), cap = mat(rail ? 0xc6bda6 : 0xc9c8c0, 0.85, 0), ringM = mat(rail ? 0xb3a88f : 0xb7b6ae, 0.85, 0);
  const prof = [[-6, o.joinL ? d.top : h[0] + 0.6], [o.joinL ? -6 : -d.a, d.top], [o.joinR ? 6 : d.a, d.top], [6, o.joinR ? d.top : h[1] + 0.6]].filter((p, i, a) => !i || p[0] !== a[i - 1][0]);
  // čelní zeď s otvorem; textura podle polohy (z, y)
  const w = cross([[-6, foot], ...prof, [6, foot]], 0, D, wallM, [archPts(d).map(([z, y]) => [z, y || -0.02])]), uv = w.geometry.attributes.uv, ps = w.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + 6) / 12, ps.getY(i) / 9); w.userData.keep = true; w.castShadow = w.receiveShadow = true;
  // věnec: kameny vystupují ze zdi, uprostřed závěrný klenák
  const n = rail ? 15 : 13, pt = (a, r) => [-(d.hw + r) * Math.cos(a), d.spring + (d.crown - d.spring + r) * Math.sin(a)], W = 0.62;
  for (let i = 0; i < n; i++) { const a = Math.PI * i / n + 0.012, b = Math.PI * (i + 1) / n - 0.012, key = i === n >> 1; cross([pt(a, 0), pt(a, key ? W + 0.35 : W), pt(b, key ? W + 0.35 : W), pt(b, 0)], key ? -0.3 : -0.16, 0.1, key ? cap : ringM); }
  for (const s of [-1, 1]) for (let y = 0; y < d.spring - 0.05; y += 0.65) box(-0.16, 0.1, y + 0.02, Math.min(d.spring, y + 0.65) - 0.02, s * d.hw, s * (d.hw + W), ringM);
  // krycí desky koruny a šikmých ramen, pod nimi římsa
  for (let i = 0; i + 1 < prof.length; i++) { const [z0, y0] = prof[i], [z1, y1] = prof[i + 1], l = Math.hypot(z1 - z0, y1 - y0), m = Math.max(1, Math.round(l / 1.5)); for (let j = 0; j < m; j++) { const t = (j + 0.5) / m, q = add(new THREE.BoxGeometry(D + 0.5, 0.36, l / m - 0.04), cap, D / 2 - 0.05, y0 + (y1 - y0) * t + 0.16, z0 + (z1 - z0) * t); q.rotation.x = -Math.atan2(y1 - y0, z1 - z0); } }
  if (rail) { box(-0.12, 0.05, d.top - 0.62, d.top - 0.34, -d.a, d.a, ringM); }   // římsa
  bake(root);
  // ostění a podlaha, které mizí ve tmě
  const A = archPts(d), dark = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), tr = [], co = [], F = Math.min(6, L), col = (x, c) => { const f = Math.max(0.05, 1 - x / (mask ? 3.6 : F)) ** 1.6; return c.map(v => v * f); };
  const strip = (p, q, c, x0 = 0.02) => { for (const [a, b] of [[x0, F / 3], [F / 3, F * 2 / 3], [F * 2 / 3, F], ...(L > F ? [[F, L]] : [])]) { const v = [[a, p[1], p[0]], [a, q[1], q[0]], [b, q[1], q[0]], [b, p[1], p[0]]]; for (const i of [0, 1, 2, 0, 2, 3]) { tr.push(v[i]); co.push(col(v[i][0], c)); } } };
  for (let i = 0; i + 1 < A.length; i++) strip(A[i], A[i + 1], rail ? [0.07, 0.06, 0.05] : [0.08, 0.08, 0.075]);
  strip([-d.hw, 0.01], [d.hw, 0.01], rail ? [0.1, 0.09, 0.075] : [0.13, 0.125, 0.11]);
  if (rail) for (const s of [-1, 1]) strip([s * 0.7175 - 0.05, 0.14], [s * 0.7175 + 0.05, 0.14], [0.55, 0.58, 0.62], -0.1); else strip([-0.08, 0.03], [0.08, 0.03], [0.7, 0.67, 0.45], -0.1);
  G.add(sheet(tr, co, dark));
  if (o.earth) {   // násep od koruny zdi k rohům terénu na druhé straně pole
    const e = 0.03, zl = o.joinL ? -6 : -d.a, zr = o.joinR ? 6 : d.a, far = z => h[2] + (h[3] - h[2]) * (z + 6) / 12, y = d.top - 0.05, P = (x, yy, z) => [x, yy - e, z], q = (a, b, c, f) => [a, b, c, a, c, f], T = [...q(P(D, y, zl), P(D, y, zr), P(12, far(zr), zr), P(12, far(zl), zl))];
    if (!o.joinL) T.push(...q(P(0, h[0], -6), P(D, y, zl), P(12, far(zl), zl), P(12, h[2], -6))); if (!o.joinR) T.push(...q(P(D, y, zr), P(0, h[1], 6), P(12, h[3], 6), P(12, far(zr), zr)));
    if (mask) { const S = (a, b) => T.push(...q(a, b, [b[0], -12, b[2]], [a[0], -12, a[2]])); S(P(0, o.joinL ? y : h[0], -6), P(12, h[2], -6)); S(P(0, o.joinR ? y : h[1], 6), P(12, h[3], 6)); S(P(12, h[2], -6), P(12, h[3], 6)); S([0, 0, -6], [0, 0, 6]); }   // co je pod terénem, model nekreslí
    const s = sheet(T, null, mask ? new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: 0x6f9a48, roughness: 1, side: THREE.DoubleSide })); if (mask) s.renderOrder = -1; else s.receiveShadow = s.castShadow = true; G.add(s);
  }
  G.userData.free = () => { tex.dispose(); G.traverse(c => c.geometry && c.geometry.dispose()); };
  return G;
}
// Totéž zabalené pro Test 3D (car3d.js still): turn = otočení, half/up/down = velikost obrázku v metrech.
export function portalModel(o, turn) { const g = new THREE.Group(), p = buildPortal({ ...o, earth: 'mask' }); p.rotation.y = turn; g.add(p); g.userData.free = p.userData.free; let tris = 0; p.traverse(c => { if (c.geometry) tris += (c.geometry.index || c.geometry.attributes.position).count / 3; }); return { group: g, tris: Math.round(tris), half: 12, up: 16, down: 8, reach: 13, ground: false, update() {} }; }
