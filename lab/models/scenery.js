// Domy a stromy pro Test 3D. Pole má 12 × 12 m, střed je v počátku; X a Z jsou osy mapy (vidět jsou stěny otočené k +X a +Z), Y nahoru. Rozměry v metrech.
// Domy jsou podle obecného vzhledu české vesnice a města (ne podle konkrétních fotografií).
import * as THREE from '../vendor/three.min.js';

const rng = seed => { let s = (seed * 7919 + 17) % 2147483647; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const std = (color, roughness = 0.85, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02, ...o });

// ---- povrchy kreslené kódem (textury) ----
const tex = (w, h, fn, mx, my) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h, rng(w + h * 3)); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.repeat.set(1 / mx, 1 / my); return t; };   // mx, my = kolik metrů pokryje jeden obrázek
const v = (n, r) => { const k = Math.round(n * (0.82 + r() * 0.3)); return Math.min(255, k); };
const TILES = tex(256, 256, (g, w, h, r) => { g.fillStyle = '#777'; g.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const x = i * 32 + (j % 2) * 16, y = j * 32, c = v(225, r); for (const ox of [0, -256]) { g.fillStyle = `rgb(${c},${c},${c})`; g.beginPath(); g.moveTo(x + ox + 1, y); g.lineTo(x + ox + 31, y); g.lineTo(x + ox + 31, y + 20); g.quadraticCurveTo(x + ox + 16, y + 40, x + ox + 1, y + 20); g.fill(); } } }, 2, 2);
const PLASTER = tex(128, 128, (g, w, h, r) => { g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const c = v(235, r); g.fillStyle = `rgba(${c},${c},${c},.35)`; g.fillRect(r() * w, r() * h, 3 + r() * 6, 2 + r() * 3); } }, 4, 4);
const LOGS = tex(64, 256, (g, w, h, r) => { for (let j = 0; j < 8; j++) { const y = j * 32, c = v(200, r); const gr = g.createLinearGradient(0, y, 0, y + 26); gr.addColorStop(0, `rgb(${c},${c * 0.94},${c * 0.86})`); gr.addColorStop(1, `rgb(${c * 0.6},${c * 0.55},${c * 0.5})`); g.fillStyle = gr; g.fillRect(0, y, w, 26); g.fillStyle = '#fffaf0'; g.fillRect(0, y + 26, w, 6); } }, 2, 2.4);
const THATCH = tex(128, 128, (g, w, h, r) => { g.fillStyle = '#b8b8b8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { const c = v(205, r); g.strokeStyle = `rgba(${c},${c},${c},.6)`; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 4 - 2, y + 14); g.stroke(); } for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(60,50,30,.35)'; g.fillRect(0, y, w, 3); } }, 3, 3);
const BRICK = tex(128, 128, (g, w, h, r) => { g.fillStyle = '#c9c0b4'; g.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const c = v(215, r); g.fillStyle = `rgb(${c},${c},${c})`; g.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); } }, 1.2, 1.2);
const COBBLE = tex(128, 128, (g, w, h, r) => { g.fillStyle = '#8a8578'; g.fillRect(0, 0, w, h); for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const c = v(195, r); g.fillStyle = `rgb(${c},${c * 0.98},${c * 0.93})`; g.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); } }, 2, 2);

const cache = {}, m = (name, make) => cache[name] || (cache[name] = make());
const plaster = c => m('p' + c, () => std(c, 0.95, { map: PLASTER })), tiles = c => m('t' + c, () => std(c, 0.85, { map: TILES, side: THREE.DoubleSide }));
const M = { glass: std(0x2f4350, 0.15, { metalness: 0.35 }), frame: std(0xf4f0e4, 0.7), door: std(0x5d3a20), sill: std(0xcfc6b2), stone: std(0xa79f8e, 0.95), brick: std(0xa8553d, 0.95, { map: BRICK }), logs: std(0xa06f45, 0.95, { map: LOGS }), thatch: std(0xc9a75c, 1, { map: THATCH, side: THREE.DoubleSide }),
  shingle: std(0x6f5a48, 0.95, { map: TILES, side: THREE.DoubleSide }), plank: std(0x7b5234, 0.95), pave: std(0xc4bba8, 0.95, { map: COBBLE }), grass: std(0x6fa352, 1), iron: std(0x2c2f33, 0.6), zinc: std(0x8d989c, 0.5, { metalness: 0.5 }), copper: std(0x5d9480, 0.6), gold: std(0xe0b646, 0.35, { metalness: 0.7 }), bush: std(0x4b8a3a, 1), bush2: std(0x6aa84a, 1), red: std(0xd0465a, 0.9), leaf: std(0xffffff, 1), dark: std(0x14181b, 0.9), roofing: std(0x5b564e, 1) };

// Stavební pomůcky: všechny povrchy mají texturu v metrech, takže se nikde neroztahuje.
function kit() {
  const g = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
  const uvBox = (w, h, d) => { const b = new THREE.BoxGeometry(w, h, d), n = b.attributes.normal, p = b.attributes.position, u = b.attributes.uv; for (let i = 0; i < u.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); u.setXY(i, nx > 0.5 ? p.getZ(i) : p.getX(i), ny > 0.5 ? p.getZ(i) : p.getY(i)); } return b; };
  const box = (x0, x1, y0, y1, z0, z1, mat, sh) => add(uvBox(x1 - x0, y1 - y0, z1 - z0), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, sh);
  const quad = (a, b, c, d, w, h, mat) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, w, 0, w, h, 0, 0, w, h, 0, h], 2)); q.computeVertexNormals(); return add(q, mat); };
  // sedlová střecha nad půdorysem x0..x1, z0..z1 od výšky y, hřeben o h výš; ax = hřeben podél X; o = přesah
  const gable = (x0, x1, z0, z1, y, h, ax, roof, wall, o = 0.45) => {
    const w = ax ? z1 - z0 : x1 - x0, k = h / (w / 2), f = (a, b, yy) => ax ? [a, yy, b] : [b, yy, a], a0 = (ax ? x0 : z0), a1 = (ax ? x1 : z1), b0 = (ax ? z0 : x0), b1 = (ax ? z1 : x1), mid = (b0 + b1) / 2, len = Math.hypot(w / 2 + o, h + o * k), L = a1 - a0 + 2 * o;
    for (const t of [0, 0.14]) { quad(f(a0 - o, b0 - o, y - o * k + t), f(a1 + o, b0 - o, y - o * k + t), f(a1 + o, mid, y + h + t), f(a0 - o, mid, y + h + t), L, len, t ? roof : M.plank); quad(f(a1 + o, b1 + o, y - o * k + t), f(a0 - o, b1 + o, y - o * k + t), f(a0 - o, mid, y + h + t), f(a1 + o, mid, y + h + t), L, len, t ? roof : M.plank); }
    const rid = add(new THREE.CylinderGeometry(0.13, 0.13, L, 10), roof); ax ? (rid.rotation.z = Math.PI / 2) : (rid.rotation.x = Math.PI / 2); rid.position.set(...f((a0 + a1) / 2, mid, y + h + 0.12));
    for (const a of [a0, a1]) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const e = new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: false }); const o2 = add(e, wall); if (ax) { o2.rotation.y = Math.PI / 2; o2.position.set(a === a0 ? a : a - 0.2, y, mid); } else o2.position.set(mid, y, a === a0 ? a : a - 0.2);
      for (const sd of [-1, 1]) { const bl = Math.hypot(w / 2 + o, h + o * k), bb = add(new THREE.BoxGeometry(bl, 0.22, 0.06), M.plank), an = Math.atan2(h, w / 2), out = a === a0 ? a - o : a + o; ax ? (bb.rotation.set(sd * an, Math.PI / 2, 0, 'YXZ'), bb.rotation.set(0, 0, 0), bb.geometry.rotateZ(-sd * an), bb.geometry.rotateY(-Math.PI / 2), bb.position.set(out, y + (h - o * k) / 2, mid + sd * (w / 2 + o) / 2)) : (bb.geometry.rotateZ(-sd * an), bb.position.set(mid + sd * (w / 2 + o) / 2, y + (h - o * k) / 2, out)); } }
  };
  // prvek na viditelné stěně: s = 'z' (stěna z = p) nebo 'x' (stěna x = p); u = střed podél stěny
  const on = (s, p, u, w, y0, y1, d, mat) => s === 'z' ? box(u - w / 2, u + w / 2, y0, y1, p - 0.02, p + d, mat) : box(p - 0.02, p + d, y0, y1, u - w / 2, u + w / 2, mat);
  const win = (s, p, u, w, y0, y1, o = {}) => { on(s, p, u, w + 0.24, y0 - 0.12, y1 + 0.14, 0.05, o.trim || M.frame); on(s, p, u, w, y0, y1, 0.07, M.glass); on(s, p, u, 0.07, y0, y1, 0.1, M.frame); on(s, p, u, w, y0 + (y1 - y0) * 0.64, y0 + (y1 - y0) * 0.64 + 0.07, 0.1, M.frame); on(s, p, u, w + 0.36, y0 - 0.2, y0 - 0.1, 0.18, M.sill);
    if (o.shut) for (const q of [-1, 1]) on(s, p, u + q * (w / 2 + 0.12 + w * 0.24), w * 0.44, y0 - 0.02, y1 + 0.04, 0.09, o.shut);
    if (o.box) { on(s, p, u, w, y0 - 0.12, y0 + 0.08, 0.32, M.plank); for (let i = 0; i < 6; i++) { const q = u - w / 2 + (i + 0.5) * w / 6, f = add(new THREE.IcosahedronGeometry(0.13, 0), i % 2 ? M.red : M.bush2); s === 'z' ? f.position.set(q, y0 + 0.15, p + 0.2) : f.position.set(p + 0.2, y0 + 0.15, q); } } };
  const door = (s, p, u, w, y1, y0 = 0.1) => { on(s, p, u, w + 0.3, y0, y1 + 0.15, 0.06, M.sill); on(s, p, u, w, y0, y1, 0.09, M.door); on(s, p, u, w * 0.62, y1 - 0.65, y1 - 0.2, 0.11, M.glass); on(s, p, u, w + 0.5, 0, y0 + 0.05, 0.55, M.stone); };
  const chimney = (x, z, y0, y1, w = 0.6) => { box(x - w / 2, x + w / 2, y0, y1, z - w / 2, z + w / 2, M.brick); box(x - w / 2 - 0.09, x + w / 2 + 0.09, y1, y1 + 0.16, z - w / 2 - 0.09, z + w / 2 + 0.09, M.stone); box(x - w / 4, x + w / 4, y1 + 0.16, y1 + 0.2, z - w / 4, z + w / 4, M.dark); };
  const bush = (x, z, r = 0.6, a = M.bush) => { for (let i = 0; i < 5; i++) add(new THREE.IcosahedronGeometry(r * (0.55 + (i * 7 % 5) * 0.08), 1), i % 2 ? a : M.bush2, x + Math.cos(i * 2.4) * r * 0.5, r * (0.5 + (i % 3) * 0.2), z + Math.sin(i * 2.4) * r * 0.5); };
  const fence = (x0, x1, z0, z1, gapX) => { const rail = (a, b, c, d) => box(Math.min(a, c), Math.max(a, c) + 0.04, 0.3, 0.38, Math.min(b, d), Math.max(b, d) + 0.04, M.plank), n = 26; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; if (!(gapX && x > gapX[0] && x < gapX[1])) box(x - 0.07, x + 0.07, 0, 0.85, z1 - 0.03, z1 + 0.03, M.frame, false); box(x1 - 0.03, x1 + 0.03, 0, 0.85, z - 0.07, z + 0.07, M.frame, false); } rail(x1, z0, x1, z1); if (gapX) { rail(x0, z1, gapX[0], z1); rail(gapX[1], z1, x1, z1); } else rail(x0, z1, x1, z1); };
  const gutter = (s, p, a, b, y) => { const c = add(new THREE.CylinderGeometry(0.07, 0.07, b - a, 8), M.zinc); if (s === 'z') { c.rotation.z = Math.PI / 2; c.position.set((a + b) / 2, y, p); } else { c.rotation.x = Math.PI / 2; c.position.set(p, y, (a + b) / 2); } };
  const pipe = (x, z, y) => add(new THREE.CylinderGeometry(0.06, 0.06, y, 8), M.zinc, x, y / 2, z);
  const ground = mat => box(-5.7, 5.7, 0, 0.06, -5.7, 5.7, mat, false);
  return { g, add, box, gable, on, win, door, chimney, bush, fence, gutter, pipe, ground, quad };
}

const WALLS = [0xf0e4c4, 0xf1dfa2, 0xe3cfa8, 0xf0cdb4, 0xd3dcc4, 0xe9e6dc], ROOFS = [0xc0573c, 0xad4631, 0x96543a, 0xb4623f], SHUTS = [0x3f6b4a, 0x3d5f86, 0x8a3b30, 0x5a4632], BLOCKS = [0xdcc48c, 0xc9b295, 0xe3c4a4, 0xbdb6a6];
const at = u => (u - 0.5) * 12;   // poloha v poli (0 až 1) → metry

export function buildHouse(type, variant) {
  const k = kit(), { box, gable, on, win, door, chimney, bush, fence, gutter, pipe, ground, add } = k, r = rng(type * 31 + variant * 101 + 5), wall = plaster(WALLS[variant % 6]), roof = tiles(ROOFS[Math.floor(r() * 4)]), shut = m('s' + variant % 4, () => std(SHUTS[variant % 4], 0.8)), ax = variant % 2 === 0;
  if (type === 1) {   // roubená chalupa: kamenná podezdívka, trámy s bílou spárou, dřevěný štít, došky nebo šindel
    const x0 = at(0.24), x1 = at(0.76), z0 = at(0.28), z1 = at(0.72), H = 2.7; ground(M.grass);
    box(x0 - 0.08, x1 + 0.08, 0, 0.45, z0 - 0.08, z1 + 0.08, M.stone); box(x0, x1, 0.45, H + 0.3, z0, z1, M.logs); gable(x0, x1, z0, z1, H + 0.3, 3, ax, variant % 3 ? M.shingle : M.thatch, M.plank, 0.6);
    chimney(ax ? 0.9 : 0.3, ax ? 0.3 : -0.8, 4.4, 6.7, 0.6); door('z', z1, x0 + 1.3, 1, 2.35, 0.4);
    win('z', z1, x0 + 3.4, 0.85, 1.15, 2.2, { shut, box: 1 }); win('z', z1, x0 + 5.3, 0.85, 1.15, 2.2, { shut, box: 1 }); win('x', x1, z0 + 1.4, 0.85, 1.15, 2.2, { shut }); win('x', x1, z0 + 3.7, 0.85, 1.15, 2.2, { shut });
    if (ax) win('x', x1, 0, 0.6, 3.6, 4.4); else win('z', z1, 0, 0.6, 3.6, 4.4);
    for (let i = 0; i < 24; i++) { const c = add(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 8), i % 3 ? M.plank : M.door, at(0.86) - 0.4 + (i % 6) * 0.23, 0.12 + Math.floor(i / 6) * 0.2, at(0.86)); c.rotation.x = Math.PI / 2; }   // dříví
    bush(at(0.14), at(0.86), 0.6); fence(at(0.05), at(0.95), at(0.05), at(0.95), [x0 + 0.6, x0 + 2]);
  } else if (type === 2) {   // rodinný domek: omítka, taška, veranda, okenice, zahrádka
    const x0 = at(0.2), x1 = at(0.8), z0 = at(0.22), z1 = at(0.76), H = 3.8; ground(M.grass); box(x0 + 0.7, x0 + 2, 0.05, 0.09, z1, 5.6, M.pave, false);
    box(x0 - 0.05, x1 + 0.05, 0, 0.6, z0 - 0.05, z1 + 0.05, M.stone); box(x0, x1, 0.6, H, z0, z1, wall); gable(x0, x1, z0, z1, H, 3.4, ax, roof, wall); chimney(-1.2, -0.6, H + 1.4, H + 4.1); gutter(ax ? 'z' : 'x', (ax ? z1 : x1) + 0.5, (ax ? x0 : z0) - 0.4, (ax ? x1 : z1) + 0.4, H - 0.42); pipe(x1 + 0.08, z1 + 0.08, H);
    door('z', z1, x0 + 1.35, 1.05, 2.8, 0.55); box(x0 + 0.4, x0 + 2.3, 2.95, 3.07, z1, z1 + 1.2, roof); for (const x of [x0 + 0.5, x0 + 2.2]) box(x - 0.06, x + 0.06, 0, 2.95, z1 + 1.02, z1 + 1.14, M.frame);
    win('z', z1, x0 + 3.7, 1, 1.35, 2.75, { shut, box: 1 }); win('z', z1, x0 + 5.9, 1, 1.35, 2.75, { shut, box: 1 }); win('x', x1, z0 + 1.7, 1, 1.35, 2.75, { shut }); win('x', x1, z0 + 4.7, 1, 1.35, 2.75, { shut });
    if (ax) win('x', x1, (z0 + z1) / 2, 0.9, 4.4, 5.6, { shut }); else win('z', z1, 0, 0.9, 4.4, 5.6, { shut });
    bush(at(0.12), at(0.9), 0.65); bush(at(0.9), at(0.88), 0.5, M.red); bush(at(0.91), at(0.2), 0.7); fence(at(0.04), at(0.96), at(0.04), at(0.96), [x0 + 0.6, x0 + 2.1]);
  } else if (type === 3) {   // patrový městský dům: římsy, obchod s výlohou a markýzou
    const x0 = at(0.16), x1 = at(0.84), z0 = at(0.16), z1 = at(0.84), H = 7.6, shop = variant % 3 !== 0; ground(M.pave);
    box(x0 - 0.06, x1 + 0.06, 0, 0.7, z0 - 0.06, z1 + 0.06, M.stone); box(x0, x1, 0.7, H, z0, z1, wall); box(x0 - 0.12, x1 + 0.12, 3.75, 3.95, z0 - 0.12, z1 + 0.12, M.frame); box(x0 - 0.22, x1 + 0.22, H - 0.3, H, z0 - 0.22, z1 + 0.22, M.frame);
    gable(x0, x1, z0, z1, H, 3.9, ax, roof, wall, 0.4); chimney(-1.6, -0.8, H + 1.6, H + 4.7, 0.75); chimney(1.7, 0.6, H + 1.6, H + 4.3); pipe(x1 + 0.14, z1 + 0.14, H - 0.3);
    for (const [px, pz] of [[x0, z1], [x1, z1], [x1, z0]]) for (let i = 0; i < 7; i++) { const l = i % 2 ? 0.55 : 0.35; box(px === x0 ? px - 0.05 : px - l, px === x0 ? px + l : px + 0.05, 0.75 + i * 0.42, 1.1 + i * 0.42, pz === z1 ? pz - l : pz - 0.05, pz === z1 ? pz + 0.05 : pz + l, M.frame); }   // nárožní kameny
    for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4; win('z', z1, x0 + (x1 - x0) * u, 0.95, 4.6, 6.5); win('x', x1, z0 + (z1 - z0) * u, 0.95, 4.6, 6.5); if (i) win('x', x1, z0 + (z1 - z0) * u, 0.95, 1.4, 3); }
    if (ax) win('x', x1, 0, 0.9, H + 0.9, H + 2.1); else win('z', z1, 0, 0.9, H + 0.9, H + 2.1);
    if (shop) { on('z', z1, x0 + 2.3, 3.4, 0.6, 3.1, 0.08, shut); on('z', z1, x0 + 2.3, 3, 0.95, 2.8, 0.12, M.glass); on('z', z1, x0 + 2.3, 0.08, 0.95, 2.8, 0.15, shut); on('z', z1, x0 + 2.3, 3.5, 3.15, 3.6, 0.14, shut); for (let i = 0; i < 8; i++) { const a = x0 + 0.5 + i * 0.45, y = 3.12; k.quad([a, y - 0.75, z1 + 1.25], [a + 0.45, y - 0.75, z1 + 1.25], [a + 0.45, y, z1 + 0.1], [a, y, z1 + 0.1], 1, 1, m('aw' + i % 2 + variant % 2, () => std(i % 2 ? 0xf6f0de : variant % 2 ? 0x2f7a58 : 0xb93a2c, 0.9, { side: THREE.DoubleSide }))); } }
    else for (const u of [0.18, 0.4]) win('z', z1, x0 + (x1 - x0) * u, 0.95, 1.4, 3);
    door('z', z1, x0 + (x1 - x0) * 0.72, 1.2, 2.9); bush(at(0.93), at(0.93), 0.4);
  } else if (type === 4) {   // činžovní dům: čtyři podlaží, pásy, balkony, plochá střecha s komíny
    const x0 = at(0.1), x1 = at(0.9), z0 = at(0.1), z1 = at(0.9), H = 13.6, c = plaster(BLOCKS[variant % 4]); ground(M.pave);
    box(x0 - 0.08, x1 + 0.08, 0, 3.3, z0 - 0.08, z1 + 0.08, m('sok', () => std(0xa3988a, 0.95, { map: PLASTER }))); for (let y = 0.5; y < 3.2; y += 0.55) box(x0 - 0.1, x1 + 0.1, y, y + 0.05, z0 - 0.1, z1 + 0.1, M.stone, false); box(x0, x1, 3.3, H, z0, z1, c);
    for (const y of [3.3, 6.75, 10.2]) box(x0 - 0.14, x1 + 0.14, y, y + 0.18, z0 - 0.14, z1 + 0.14, M.frame); box(x0 - 0.45, x1 + 0.45, H, H + 0.35, z0 - 0.45, z1 + 0.45, M.frame); for (let i = 0; i < 16; i++) { const u = x0 + (i + 0.5) * (x1 - x0) / 16; box(u - 0.1, u + 0.1, H - 0.35, H, z1, z1 + 0.35, M.frame); box(x1, x1 + 0.35, H - 0.35, H, u - 0.1, u + 0.1, M.frame); }
    box(x0 - 0.1, x1 + 0.1, H + 0.35, H + 0.9, z0 - 0.1, z1 + 0.1, c); box(x0 + 0.2, x1 - 0.2, H + 0.9, H + 0.93, z0 + 0.2, z1 - 0.2, M.roofing); chimney(-2.6, -2.4, H + 0.9, H + 2.9, 1); chimney(2.4, -1.5, H + 0.9, H + 2.6, 0.8); chimney(-1.6, 2.2, H + 0.9, H + 2.4, 0.7); box(0.2, 1.8, H + 0.9, H + 1.5, 0.8, 2, M.zinc);
    for (let f = 0; f < 3; f++) for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4, y = 4.2 + f * 3.45, px = x0 + (x1 - x0) * u, pz = z0 + (z1 - z0) * u, bal = f < 2 && (i === 1 || i === 2) && variant % 2 === 0; win('z', z1, px, 1.05, y, y + 1.9); win('x', x1, pz, 1.05, y, y + 1.9); on('z', z1, px, 1.5, y + 2.1, y + 2.28, 0.22, M.frame); on('x', x1, pz, 1.5, y + 2.1, y + 2.28, 0.22, M.frame);
      if (bal && i === 1) { const a = x0 + (x1 - x0) * 0.27, b = x0 + (x1 - x0) * 0.73; box(a, b, y - 0.55, y - 0.38, z1, z1 + 1.1, M.stone); for (let q = 0; q <= 18; q++) box(a + (b - a) * q / 18 - 0.02, a + (b - a) * q / 18 + 0.02, y - 0.38, y + 0.55, z1 + 1.04, z1 + 1.08, M.iron, false); box(a, b, y + 0.52, y + 0.6, z1 + 1.02, z1 + 1.1, M.iron); } }
    on('z', z1, x0 + 2.4, 3.8, 0.55, 2.85, 0.13, shut); on('z', z1, x0 + 2.4, 3.4, 0.8, 2.6, 0.16, M.glass); door('z', z1, x0 + 6.6, 1.5, 2.9); for (let i = 0; i < 4; i++) win('x', x1 + 0.1, z0 + (z1 - z0) * (i + 0.5) / 4, 1.05, 1.1, 2.6); pipe(x1 + 0.2, z1 + 0.2, H);
  } else {   // vesnický kostel: loď s vysokými okny, věž s cibulí, hodiny, hřbitov
    const wc = plaster(0xf3ead2), x0 = at(0.1), x1 = at(0.66), z0 = at(0.3), z1 = at(0.7), H = 6.4, a = at(0.64), b = at(0.9), c = at(0.37), d = at(0.63), T = 13.2; ground(M.grass); box(-3.4, -1.6, 0.05, 0.09, z1, 5.7, M.pave, false);
    box(x0 - 0.1, b + 0.1, 0, 0.6, z0 - 0.1, z1 + 0.1, M.stone); box(x0, x1, 0.6, H, z0, z1, wc); box(x0 - 0.18, x1, H - 0.3, H, z0 - 0.18, z1 + 0.18, M.frame); gable(x0, x1, z0, z1, H, 4.2, true, roof, wc, 0.4);
    const arch = (s, p, u, w, y0, y1, d, mat) => { on(s, p, u, w, y0, y1, d, mat); const q = add(new THREE.CylinderGeometry(w / 2, w / 2, d, 20), mat); s === 'z' ? (q.rotation.x = Math.PI / 2, q.position.set(u, y1, p + d / 2)) : (q.rotation.z = Math.PI / 2, q.position.set(p + d / 2, y1, u)); };
    for (const u of [-0.7, 0.9]) { arch('z', z1, u, 1.15, 2.2, 4.6, 0.05, M.frame); arch('z', z1, u, 0.85, 2.35, 4.6, 0.09, M.glass); on('z', z1, u, 0.06, 2.35, 4.95, 0.12, M.frame); } for (const u of [-4.5, 0.1]) box(u - 0.3, u + 0.3, 0, 5, z1, z1 + 0.5, wc);
    arch('z', z1, -2.5, 1.9, 0, 2.4, 0.18, M.stone); arch('z', z1, -2.5, 1.4, 0.1, 2.4, 0.22, M.door); box(-3.7, -1.3, 0, 0.18, z1, z1 + 0.9, M.stone);
    box(a, b, 0.6, T, c, d, wc); for (const y of [4.6, 9, T]) box(a - 0.18, b + 0.18, y, y + 0.28, c - 0.18, d + 0.18, M.frame); const mx = (a + b) / 2, mz = (c + d) / 2;
    for (const [s, p, u] of [['z', d, mx], ['x', b, mz]]) { arch(s, p, u, 1.1, 9.9, 11.6, 0.05, M.frame); arch(s, p, u, 0.8, 10, 11.6, 0.08, M.dark); for (let i = 0; i < 5; i++) on(s, p, u, 0.8, 10.1 + i * 0.32, 10.2 + i * 0.32, 0.12, M.plank); arch(s, p, u, 0.6, 5.6, 6.6, 0.07, M.glass);
      const ck = add(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 28), M.frame), h1 = s === 'z'; h1 ? (ck.rotation.x = Math.PI / 2, ck.position.set(u, 8, p + 0.05)) : (ck.rotation.z = Math.PI / 2, ck.position.set(p + 0.05, 8, u)); on(s, p, u, 0.06, 8, 8.5, 0.13, M.dark); h1 ? box(u, u + 0.36, 7.97, 8.03, p, p + 0.13, M.dark) : box(p, p + 0.13, 7.97, 8.03, u, u + 0.36, M.dark); }
    const on2 = [[2.0, 0], [1.75, 0.35], [1.2, 0.9], [1.05, 1.3], [1.35, 1.9], [1.42, 2.4], [1.15, 3], [0.6, 3.6], [0.32, 4], [0.34, 4.5], [0.16, 5], [0.07, 5.7], [0, 5.8]]; const cu = add(new THREE.LatheGeometry(on2.map(p => new THREE.Vector2(p[0], p[1])), 28), M.copper, mx, T + 0.28, mz); cu.material.side = THREE.DoubleSide;   // barokní cibule
    add(new THREE.SphereGeometry(0.16, 12, 8), M.gold, mx, T + 6.1, mz); box(mx - 0.04, mx + 0.04, T + 6.1, T + 7.2, mz - 0.04, mz + 0.04, M.gold); box(mx - 0.3, mx + 0.3, T + 6.75, T + 6.83, mz - 0.04, mz + 0.04, M.gold);
    for (let i = 0; i < 5; i++) { const x = 0.2 + i * 1.05, z = 4.3 + (i % 2) * 0.7; box(x - 0.25, x + 0.25, 0, 0.75, z - 0.07, z + 0.07, M.stone); box(x - 0.3, x + 0.3, 0.04, 0.1, z, z + 0.9, M.bush); } bush(at(0.08), at(0.86), 0.7);
  }
  return { group: k.g, update() {}, half: 14, up: type === 5 ? 23 : type === 4 ? 20 : 15.5, down: 5.6 };
}

// ---- stromy: koruna z mnoha malých trsů listí nebo jehličí různých odstínů (jedno volání kreslení na strom) ----
const UP = new THREE.Vector3(0, 1, 0);
function crown(g, geo, list) {
  const im = new THREE.InstancedMesh(geo, M.leaf, list.length), o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ'); o.scale.set(p.sx, p.sy, p.sz); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(p.c).multiplyScalar(p.l)); });
  im.castShadow = im.receiveShadow = true; g.add(im);
}
const LEAF = new THREE.IcosahedronGeometry(1, 0), NEEDLE = (() => { const b = new THREE.ConeGeometry(0.5, 1, 5, 1); b.rotateX(Math.PI / 2); b.translate(0, 0, 0.5); return b; })();
function trunk(g, x, z, h, r0, r1, col, lean = 0) { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 8), m('tr' + col, () => std(col, 1))); o.position.set(x + lean * h / 2, h / 2, z); o.rotation.z = -Math.atan(lean); o.castShadow = true; g.add(o); return o; }
function spruce(g, x, z, h, r) {   // smrk: patra větví mírně skloněných dolů
  trunk(g, x, z, h * 0.95, 0.2, 0.04, 0x5a3e28); const list = [], T = 17;
  for (let t = 0; t < T; t++) { const f = t / (T - 1), y = h * (0.1 + 0.86 * f), R = h * 0.23 * (1 - f) ** 0.85 + 0.18, n = Math.max(6, Math.round(26 * (1 - f) + 6)); for (let i = 0; i < n; i++) { const a = (i + r() * 0.7) / n * 6.283 + t, l = R * (0.78 + r() * 0.4); list.push({ x, y, z, ry: a, rx: 0.3 + r() * 0.22 + 0.12 * (1 - f), sx: l * 0.36, sy: 0.34 * (1 - f * 0.5), sz: l, c: r() < 0.5 ? '#2f6b3b' : '#3d7c45', l: 0.72 + 0.5 * f * 0.8 + r() * 0.28 }); } }
  list.push({ x, y: h * 0.93, z, rx: -Math.PI / 2, sx: 0.22, sy: 0.22, sz: h * 0.1, c: '#4c8f52', l: 1.1 }); crown(g, NEEDLE, list);
}
function leafy(g, x, z, h, r, o) {   // listnáč: trsy na povrchu několika koulí
  trunk(g, x, z, h * 0.55, o.t, o.t * 0.5, o.bark, (r() - 0.5) * 0.08); const list = [], K = o.k || 6, blobs = [[0, h * 0.64, 0, h * o.w]];
  for (let i = 0; i < K; i++) { const a = i / K * 6.283 + r(), d = h * o.w * (0.5 + r() * 0.3); blobs.push([Math.cos(a) * d, h * (0.5 + r() * 0.3), Math.sin(a) * d, h * o.w * (0.5 + r() * 0.22)]); }
  for (const [bx, by, bz, R] of blobs) { const n = Math.round(120 * (o.d || 1)); for (let i = 0; i < n; i++) { const u = 1 - 2 * (i + 0.5) / n, ph = i * 2.39996 + r(), s = Math.sqrt(1 - u * u), q = R * (0.82 + r() * 0.24), yy = by + u * q * o.v, sz = R * (0.1 + r() * 0.11) * (o.s || 1); list.push({ x: x + bx + Math.cos(ph) * s * q, y: yy, z: z + bz + Math.sin(ph) * s * q, rx: r() * 3, ry: r() * 3, sx: sz, sy: sz * 0.75, sz, c: o.c[Math.floor(r() * o.c.length)], l: 0.62 + 0.55 * Math.min(1, Math.max(0, (yy / h - 0.35) / 0.6)) + r() * 0.2 }); } }
  crown(g, LEAF, list);
}
const birch = (g, x, z, h, r) => { leafy(g, x, z, h, r, { t: 0.13, bark: 0xece8dc, w: 0.17, v: 1.55, k: 5, d: 0.85, s: 0.85, c: ['#86b84e', '#9ac75c', '#77aa45'] }); for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.2), M.dark); b.position.set(x, 0.4 + i * 0.6, z); b.rotation.y = i; g.add(b); } };
const oak = (g, x, z, h, r) => leafy(g, x, z, h * 0.92, r, { t: 0.3, bark: 0x5d4630, w: 0.27, v: 0.85, k: 7, c: ['#4d8a35', '#5c9b40', '#437a30', '#6aa948'] });
const linden = (g, x, z, h, r) => leafy(g, x, z, h, r, { t: 0.24, bark: 0x6a5138, w: 0.22, v: 1.25, k: 6, c: ['#5e9e3e', '#6eae4a', '#528f38'] });
function pine(g, x, z, h, r) { trunk(g, x, z, h * 0.72, 0.2, 0.1, 0xa9673c, 0.03); const list = []; for (let c = 0; c < 7; c++) { const a = c * 2.4, d = c ? h * 0.12 * (0.6 + r() * 0.7) : 0, y = h * (0.66 + (c % 4) * 0.08), R = h * 0.12; const N = 70; for (let i = 0; i < N; i++) { const p = i * 2.4, w = 1 - 2 * (i + 0.5) / N, s = Math.sqrt(1 - w * w) * (0.8 + r() * 0.3), sz = R * (0.15 + r() * 0.14); list.push({ x: x + Math.cos(a) * d + Math.cos(p) * s * R, y: y + w * R * 0.5, z: z + Math.sin(a) * d + Math.sin(p) * s * R, rx: r() * 3, ry: r() * 3, sx: sz, sy: sz * 0.6, sz, c: r() < 0.5 ? '#3f7550' : '#4c855a', l: 0.75 + r() * 0.35 }); } } crown(g, LEAF, list); }

// Skupina n stromů na jednom poli lesa.
export function buildForest(n, variant) {
  const g = new THREE.Group(), r = rng(variant * 53 + n * 7 + 3), spots = [[1.6, -3], [-3.4, 1.8], [3.3, 2.6], [-2.6, -3.4], [-0.2, 0.2]], kinds = variant % 3 === 0 ? [spruce, spruce, pine, spruce] : variant % 3 === 1 ? [oak, birch, linden, oak] : [spruce, linden, spruce, birch];
  for (let i = 0; i < n; i++) { const s = spots[(i + variant) % 5], kind = kinds[(i + variant) % 4], h = (kind === spruce ? 11.5 : kind === pine ? 11 : 9.5) * (0.78 + r() * 0.34); kind(g, s[0] + (r() - 0.5) * 1.4, s[1] + (r() - 0.5) * 1.4, h, r); }
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25 + r() * 0.25, 0), i % 2 ? M.bush : M.bush2); b.position.set((r() - 0.5) * 10, 0.12, (r() - 0.5) * 10); b.castShadow = true; g.add(b); }   // podrost
  return { group: g, update() {}, half: 13, up: 16.5, down: 6.5 };
}
