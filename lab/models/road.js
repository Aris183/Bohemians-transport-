// Společná stavebnice silničních vozidel (nákladní auta, autobusy, poštovní auta): kola, blatníky, kapota, kabina, skříň autobusu, valník a náklad.
// Tvary jednotlivých typů jsou v trucks3d.js a buses3d.js; tady nic konkrétního není. Metry; X dopředu, Y nahoru od vozovky, Z doprava.
// Polohy podél vozu se zadávají jako vzdálenost „a“ od předního konce (jako na výkresu), stavebnice si je přepočte.
import { THREE, mat, both, helpers, bake, rrect } from './common.js';

// Materiály jsou společné pro všechna vozidla (méně práce pro telefon); barvy laku se vyrábějí jednou pro každý odstín.
const paints = new Map();
export const paint = (c, rough = 0.5, metal = 0.12) => { const k = c + '|' + rough; if (!paints.has(k)) { const m = mat(c, rough, metal); m.color.multiplyScalar(0.74); paints.set(k, m); }; return paints.get(k); };
export const M = { tire: mat(0x232426, 0.92, 0), frame: mat(0x26282b, 0.75, 0.2), hub: mat(0x55585c, 0.5, 0.5), chrome: mat(0xc3c7cb, 0.3, 0.7), glass: mat(0x33454f, 0.18, 0.45), rubber: mat(0x1b1c1e, 0.85, 0), lamp: mat(0xfff3cf, 0.2, 0.1), red: mat(0xa8231c, 0.45, 0.1), orange: mat(0xe08a1e, 0.45, 0.1), plate: mat(0xe9e6dc, 0.6, 0), sign: mat(0xf0c948, 0.6, 0), dark: mat(0x15171a, 0.9, 0),
  wood: mat(0x8a6540, 0.85, 0), wood2: mat(0x74522f, 0.9, 0), floor: mat(0x5b4630, 0.9, 0), log: mat(0x7a5232, 0.95, 0), cut: mat(0xd9b27c, 0.9, 0), canvas: mat(0x7f7a62, 0.95, 0) };

// Plášť napnutý přes uzavřené obrysy (prstence bodů se stejným počtem). mats = materiál každého pásu; konce se zavřou. Hrany ostřejší než ~47° zůstanou ostré.
function skin(rings, mats, root) {
  const n = rings[0].length, by = new Map(), push = (m, a, b, c) => { if (!by.has(m)) by.set(m, []); by.get(m).push([a, b, c]); }, mid = r => r.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n, s[2] + p[2] / n], [0, 0, 0]);
  rings.slice(1).forEach((r, i) => { const q = rings[i], m = mats[i] || mats[mats.length - 1]; for (let j = 0; j < n; j++) { const k = (j + 1) % n; push(m, q[j], q[k], r[k]); push(m, q[j], r[k], r[j]); } });
  const e = rings.length - 1, c0 = mid(rings[0]), c1 = mid(rings[e]); for (let j = 0; j < n; j++) { const k = (j + 1) % n; push(mats[0], c0, rings[0][k], rings[0][j]); push(mats[mats.length - 1], c1, rings[e][j], rings[e][k]); }
  const all = [...by.values()].flat(), vol = all.reduce((s, [a, b, c]) => s + a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]), 0), at = new Map(), key = p => p.map(v => Math.round(v * 2000)).join();
  all.forEach(t => { if (vol < 0) t.reverse(); const [a, b, c] = t, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); t.n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; t.l = Math.hypot(...t.n); if (t.l > 1e-7) t.forEach(p => { const k = key(p); if (!at.has(k)) at.set(k, []); at.get(k).push(t); }); });
  for (const [m, tris] of by) {
    const pos = [], nor = [];
    for (const t of tris) if (t.l > 1e-7) for (const p of t) { const s = [0, 0, 0]; for (const o of at.get(key(p))) if ((o.n[0] * t.n[0] + o.n[1] * t.n[1] + o.n[2] * t.n[2]) / o.l / t.l > 0.68) o.n.forEach((v, i) => { s[i] += v; }); const l = Math.hypot(...s) || 1; pos.push(...p); nor.push(s[0] / l, s[1] / l, s[2] / l); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); root.add(new THREE.Mesh(g, m));
  }
}
// Vodorovný obrys skříně (pohled shora): b, f = zadní a přední konec, w = půlka šířky, wf = půlka šířky vpředu, rb, rf = poloměry rohů (rf může být [podél, napříč]), bow = vyklenutí čela.
function outline(r) {
  const { y, b, f, w, wf = w, rb = 0.06, rf = 0.1, bow = 0 } = r, [fx, fz] = Array.isArray(rf) ? rf : [rf, rf], half = [[b, 0]], NB = 3, NF = 6;
  for (let i = 0; i <= NB; i++) { const t = i / NB * Math.PI / 2; half.push([b + rb - rb * Math.cos(t), w - rb + rb * Math.sin(t)]); }
  for (let i = 0; i <= NF; i++) { const t = i / NF * Math.PI / 2, z = wf - fz + fz * Math.cos(t); half.push([f - fx + fx * Math.sin(t) - bow * (z / wf) ** 2, z]); }
  half.push([f - bow * ((wf - fz) / wf / 2) ** 2, (wf - fz) / 2], [f, 0]);
  return [...half.map(([x, z]) => [x, y, z]), ...half.slice(1, -1).reverse().map(([x, z]) => [x, y, -z])];
}

export function road(L) {
  const g = new THREE.Group(), h = helpers(g), X = a => L / 2 - a, axles = [], { box, cylX, cylZ, cylY, group } = h, t = { g, h, X, L };
  const abox = (a0, a1, y0, y1, z0, z1, m, p) => box(X(a1), X(a0), y0, y1, z0, z1, m, p); t.box = abox;
  t.sides = (a0, a1, y0, y1, z0, z1, m) => both(s => abox(a0, a1, y0, y1, s * z0, s * z1, m));   // totéž na obou bocích, z od osy vozu

  // Skříň postavená z vodorovných obrysů zdola nahoru. rows = [{ y, a: [vpředu, vzadu], w, … , m = materiál pásu nad tímto obrysem }]
  t.hull = (rows, m) => { const rs = rows.map(r => outline({ ...r, f: X(r.a[0]), b: X(r.a[1]) })); skin(rs, rows.map(r => r.m || m), h.into(g)); return { ys: rows.map(r => r.y), rs }; };
  // Bod na plášti: na boku podle (x, y), na čele a zádi podle (z, y).
  const onHull = (H, dir, u, y) => {
    let i = 0; while (i < H.ys.length - 2 && y > H.ys[i + 1]) i++; const k = Math.max(0, Math.min(1, (y - H.ys[i]) / (H.ys[i + 1] - H.ys[i]))), n = H.rs[0].length, P = j => { const p = H.rs[i][j % n], q = H.rs[i + 1][j % n]; return [p[0] + (q[0] - p[0]) * k, p[2] + (q[2] - p[2]) * k]; }, side = dir === 'R' || dir === 'L'; let best = null;
    for (let j = 0; j < n; j++) { const p = P(j), q = P(j + 1), [p0, q0, p1, q1] = side ? [p[0], q[0], p[1], q[1]] : [p[1], q[1], p[0], q[0]]; if ((u - p0) * (u - q0) > 1e-9 || Math.abs(q0 - p0) < 1e-6) continue; const v = p1 + (q1 - p1) * (u - p0) / (q0 - p0); if (best === null || (dir === 'R' || dir === 'F' ? v > best : v < best)) best = v; }
    return best === null ? 0 : best;
  };
  // Nálepka na plášti (okno, dveře, pruh, maska): dir = R, L, S (oba boky), F (čelo), B (záď). u = vzdálenost a od čela na bocích, z na čele. r = zaoblení rohů, nu = dělení podél (na oblém čele víc), lean = o kolik je horní hrana posunutá [začátek, konec], k = vrstva, drop = funkce (0–1 napříč) o kolik metrů níž sahá spodní okraj.
  t.decal = (H, dir, u0, u1, y0, y1, m, { r = 0.06, nu = 1, k = 1, lean = [0, 0], drop } = {}) => {
    if (dir === 'S') { t.decal(H, 'R', u0, u1, y0, y1, m, { r, nu, k, lean, drop }); t.decal(H, 'L', u0, u1, y0, y1, m, { r, nu, k, lean, drop }); return; }
    const side = dir === 'R' || dir === 'L', w = u1 - u0, hh = y1 - y0, ru = r ? [0, r / w] : [0], us = [...ru, ...Array.from({ length: nu - 1 }, (_, i) => (i + 1) / nu).filter(v => v > r / w && v < 1 - r / w), ...(r ? [1 - r / w] : []), 1], kinks = H.ys.filter(y => y > y0 + r + 0.005 && y < y1 - r - 0.005).map(y => (y - y0) / hh), vs = r ? [0, r / hh, ...kinks, 1 - r / hh, 1] : [0, ...kinks, 1], pos = [], idx = [], off = 0.011 * k * (dir === 'R' || dir === 'F' ? 1 : -1);
    vs.forEach((v, j) => us.forEach((u, i) => { let uu = u, vv = v; if (r && (i === 0 || i === us.length - 1) && (j === 0 || j === vs.length - 1)) { uu += (i ? -1 : 1) * 0.29 * r / w; vv += (j ? -1 : 1) * 0.29 * r / hh; } const y = y0 + hh * vv - (drop ? drop(uu) * (1 - vv) : 0), q = u0 + w * uu + lean[0] * vv * (1 - uu) + lean[1] * vv * uu, s = side ? X(q) : q, o = onHull(H, dir, s, y) + off; pos.push(...(side ? [s, y, o] : [o, y, s])); }));
    const n = us.length, up = dir === 'R' || dir === 'F';
    for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(...(up ? [a, d, b, a, c, d] : [a, b, d, a, d, c])); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); ge.computeVertexNormals(); g.add(new THREE.Mesh(ge, m));
  };
  // Podběh kola: tmavý půlkruh na boku.
  t.arch = (H, a, y, r, y0) => ['R', 'L'].forEach(dir => { const s = dir === 'R' ? 1 : -1, x = X(a), pt = [[x, y]]; for (let i = 0; i <= 12; i++) { const q = i / 12 * Math.PI; pt.push([x + Math.cos(q) * r, y + Math.sin(q) * r]); } pt.push([x - r, y0], [x + r, y0]); const pos = pt.flatMap(([u, v]) => [u, v, onHull(H, dir, u, Math.min(v, H.ys[H.ys.length - 1])) + s * 0.012]), idx = []; for (let i = 1; i < pt.length; i++) { const k = i === pt.length - 1 ? 1 : i + 1; idx.push(0, ...(s > 0 ? [i, k] : [k, i])); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); ge.computeVertexNormals(); g.add(new THREE.Mesh(ge, M.dark)); });
  // Okno s rámečkem.
  t.window = (H, dir, u0, u1, y0, y1, o = {}) => { const e = o.edge ?? 0.05; if (e) t.decal(H, dir, u0 - e, u1 + e, y0 - e, y1 + e, o.frame || M.rubber, { ...o, r: (o.r ?? 0.06) + e * 0.6, k: 1 }); t.decal(H, dir, u0, u1, y0, y1, o.m || M.glass, { ...o, k: 2 }); };

  // Kapota a podobné tvary: řezy napříč od předku dozadu. secs = [{ a, w, y0, y1, r = zaoblení horních hran }]
  t.loft = (secs, m) => skin(secs.map(({ a, w, y0, y1, r = 0.1, top = 0 }) => { const p = [[-w, y0]]; for (let i = 0; i <= 5; i++) { const q = i / 5 * Math.PI / 2; p.push([-w + r - r * Math.cos(q), y1 - r + r * Math.sin(q)]); } p.push([0, y1 + top]); for (let i = 5; i >= 0; i--) { const q = i / 5 * Math.PI / 2; p.push([w - r + r * Math.cos(q), y1 - r + r * Math.sin(q)]); } p.push([w, y0]); return p.map(([z, y]) => [X(a), y, z]); }), [m], h.into(g));
  // Blatník kolem kola: oblouk od úhlu g0 do g1 (stupně, 0 = vpřed, 90 = nahoru), z0 a z1 od osy vozu, crown = vyklenutí napříč, flat = zploštění nahoře.
  t.fender = ({ a, y, r, g0 = 15, g1 = 165, z0, z1, m, crown = 0.06, th = 0.05, n = 9 }) => both(s => { const rings = []; for (let i = 0; i <= n; i++) { const q = (g0 + (g1 - g0) * i / n) * Math.PI / 180, c = Math.cos(q), e = Math.sin(q), P = (z, d) => [X(a) + c * (r + d), y + e * (r + d), s * z]; const zm = (z0 + z1) / 2, zq = (z1 - z0) * 0.32; rings.push([P(z0, 0), P(z0, th), P(zm - zq, th + crown * 0.8), P(zm, th + crown), P(zm + zq, th + crown * 0.75), P(z1, th * 0.4), P(z1, -th * 0.4)]); } skin(rings, [m], h.into(g)); });

  // Náprava s koly. rim: 'spoke' = dřevěná loukoťová, 'disc' = plechový disk s otvory, 'star' = litá hvězdice, 'full' = plný disk. z = vnější okraj pneumatiky od osy vozu, dual = dvojmontáž, seg = počet hran kola (vozy s mnoha koly méně).
  t.axle = ({ a, r, w = 0.2, z, dual = false, rim = 'disc', c = 0x8a8d90, n = 8, seg = 20 }) => {
    const o = group(X(a), r, 0), P = paint(c, 0.55), rr = r * 0.62; o.name = 'kolo'; o.userData.full = rim === 'full' ? z + 0.012 : 0; cylZ(0.07, -z + w, z - w, 0, 0, M.frame, 8, o);
    both(s => { const e = s * z, i = s * (z - w * 0.9); if (dual) cylZ(r, s * (z - w * 2.1), s * (z - w * 1.15), 0, 0, M.tire, Math.round(seg * 0.8), o);
      cylZ(r * 0.94, e, i, 0, 0, M.tire, seg, o); cylZ(r, s * (z - w * 0.12), s * (z - w * 0.8), 0, 0, M.tire, seg, o);
      if (rim === 'spoke') { cylZ(rr, s * (z - 0.03), s * (z + 0.004), 0, 0, M.dark, 20, o); const tr = h.add(new THREE.TorusGeometry(rr, 0.035, 4, 20), P, 0, 0, s * (z + 0.004), o); tr.scale.z = 0.6; for (let k = 0; k < n; k++) { const q = k / n * Math.PI * 2, b = h.add(new THREE.BoxGeometry(rr, 0.055, 0.035), P, Math.cos(q) * rr / 2, Math.sin(q) * rr / 2, s * (z + 0.012), o); b.rotation.z = q; } cylZ(rr * 0.27, e, s * (z + 0.05), 0, 0, P, 10, o); }
      else if (rim === 'star') { cylZ(rr, s * (z - 0.03), s * (z + 0.004), 0, 0, M.dark, 18, o); for (let k = 0; k < n; k++) { const q = k / n * Math.PI * 2, b = h.add(new THREE.BoxGeometry(rr, 0.12, 0.05), P, Math.cos(q) * rr / 2, Math.sin(q) * rr / 2, s * (z + 0.01), o); b.rotation.z = q; } cylZ(rr * 0.42, e, s * (z + 0.06), 0, 0, P, 12, o); }
      else { cylZ(rr, s * (z - 0.03), s * (z + 0.006), 0, 0, P, seg, o); if (rim === 'disc') for (let k = 0; k < n; k++) { const q = k / n * Math.PI * 2; cylZ(rr * 0.13, e, s * (z + 0.012), Math.cos(q) * rr * 0.7, Math.sin(q) * rr * 0.7, M.dark, 6, o); } cylZ(rr * 0.33, e, s * (z + 0.045), 0, 0, P, 10, o); } });
    axles.push(o); t.radius ??= r; t.spokes ??= n; };

  t.frame = (a0, a1, y0 = 0.62, y1 = 0.8, z = 0.42) => t.sides(a0, a1, y0, y1, z - 0.05, z + 0.05, M.frame);
  t.lamps = (a, y, z, r = 0.12, { pod = M.frame, m = M.lamp, len = 0.14 } = {}) => both(s => { if (len) cylX(r * 0.7, X(a + len), X(a + 0.01), y, s * z, pod, 14, undefined, r * 1.08); cylX(r, X(a + 0.012), X(a), y, s * z, m, 14); });
  // Nárazník a dvě konzoly, které ho drží na přídi (to = kam dozadu sahají, zb = jak daleko od osy), ať nevisí ve vzduchu.
  t.bumper = (a0, a1, y0, y1, z, m, to, zb = 0.4) => { abox(a0, a1, y0, y1, -z, z, m); t.sides(a1 - 0.01, to, y0 + 0.02, y1 - 0.04, zb - 0.04, zb + 0.04, M.frame); };
  t.tail = (a, y, z) => both(s => abox(a - 0.02, a + 0.015, y, y + 0.14, s * (z - 0.1), s * (z + 0.1), M.red));
  t.mirror = (a, y, z, m = M.frame) => both(s => { abox(a - 0.02, a + 0.02, y - 0.02, y + 0.02, s * z, s * (z + 0.22), M.frame); abox(a - 0.02, a + 0.03, y - 0.16, y + 0.16, s * (z + 0.13), s * (z + 0.3), m); });

  // Kabina nákladního auta: rovná spodní část, okna, klenutá střecha. a = [čelo dole, záda], y = [spodek, pás oken, okap], rake = sklon čelního skla, win = boční okna [[a0, a1], …].
  t.cab = ({ a, y, w, m, roof = m, low = m, rake = 0.12, tuck = 0.05, rf = 0.12, rb = 0.08, bow = 0, dome = 0.12, win, front = [[-0.9, -0.04], [0.04, 0.9]], frame = M.rubber, edge = 0.035, top = 0.1, sill = 0.06, door, back = true, r = 0.06 }) => {
    const [y0, y1, y2] = y, H = t.hull([{ y: y0, a, w: w - 0.02, rf, rb, bow, m: low }, { y: y1, a, w, rf, rb, bow, m }, { y: y2, a: [a[0] + rake, a[1]], w: w - tuck, rf, rb, bow, m: roof }, { y: y2 + dome * 0.6, a: [a[0] + rake + 0.1, a[1] - 0.06], w: w - tuck - 0.09, rf: rf + 0.05, rb, bow, m: roof }, { y: y2 + dome, a: [a[0] + rake + 0.32, a[1] - 0.25], w: w - tuck - 0.35, rf, rb, bow, m: roof }], m);
    front.forEach(([z0, z1]) => t.window(H, 'F', z0 * w, z1 * w, y1 + sill, y2 - top, { frame, edge, nu: 5, r }));
    win.forEach(([a0, a1, l0 = 0]) => t.window(H, 'S', a0, a1, y1 + sill, y2 - top, { frame, edge, lean: [l0, 0], r })); if (back) t.window(H, 'B', -w * 0.55, w * 0.55, y1 + sill + 0.05, y2 - top - 0.05, { frame, edge });
    if (door) { door.forEach(d => t.decal(H, 'S', d - 0.012, d + 0.012, y0 + 0.06, y1 + 0.02, M.rubber, { r: 0 })); t.decal(H, 'S', door[1] - 0.26, door[1] - 0.1, y1 - 0.16, y1 - 0.12, M.chrome, { r: 0 }); }
    return H; };
  // Hotový vůz: pevné díly se spojí, kola zůstanou zvlášť.
  t.done = (extra = {}) => { bake(g); return { group: g, radius: t.radius, spokes: t.spokes, length: L, half: L / 2 + 1.5, down: L * 0.31 + 2.6, ...extra }; };   // half, down = okraje obrázku (vejde se i stín na svahu)
  return t;
}
export const spin = (g, extra) => { const w = []; g.traverse(o => { if (o.name === 'kolo') w.push(o); }); return { ...extra, group: g, update: a => w.forEach(o => { o.rotation.z = a; }) }; };

// ---- Nástavby a náklad ----
// b = { a: [vpředu, vzadu] od čela, w = půlka šířky, y = výška podlahy, h = výška bočnic, side = barva prken nebo laku, steel = plechové bočnice }
const PILED = ['planks', 'bricks', 'steel', 'goods', 'food'];
// Sud: vypouklý plášť, dvě obruče a dna. at = [x, y, z] spodku; s barvou dna (end) sud leží podél vozu a at je jeho střed.
function barrel(h, r, L, m, [x, y, z], end) {
  const n = 7, x0 = x - L / 2, put = (p, mm) => end ? h.latheX(p, x0, y, z, mm, n) : h.lathe(p, x, y, z, mm, n), lid = (q, mm, s) => { const o = end ? h.add(new THREE.CircleGeometry(r * 0.84, n), mm, x0 + q, y, z) : h.add(new THREE.CircleGeometry(r * 0.84, n), mm, x, y + q, z); if (end) o.rotation.y = s * Math.PI / 2; else o.rotation.x = -s * Math.PI / 2; };
  put([[r * 0.83, 0], [r, L * 0.32], [r, L * 0.68], [r * 0.83, L]], m); [0.2, 0.74].forEach(q => put([[r * 0.95 + 0.012, L * q], [r * 0.955 + 0.012, L * (q + 0.07)]], M.frame));
  lid(L - 0.03, end || m, 1); if (end) lid(0.03, end, -1);
}
export function cargoBody(L, b, cargo, full, look) {
  const t = road(L), { h, X } = t, { w, y } = b, [a0, a1] = b.a, len = a1 - a0, xb = X(a1), xf = X(a0), S = paint(b.side ?? 0x8a6540, b.steel ? 0.55 : 0.85, 0.05), F = b.steel ? M.frame : M.floor, C = paint(look.color, 0.92, 0), C2 = paint(look.top, 0.92, 0);
  t.sides(a0, a1, y - 0.2, y - 0.06, 0.36, 0.48, M.frame); const cross = Math.max(3, Math.round(len / 0.9)); for (let i = 0; i <= cross; i++) { const a = a0 + 0.08 + (len - 0.16) * i / cross; t.box(a - 0.05, a + 0.05, y - 0.12, y - 0.02, -w + 0.05, w - 0.05, M.frame); }
  if (cargo === 'mail') {   // poštovní skříň: oblé hrany, dvoukřídlá vrata vzadu, trubka a pruh
    const Y = paint(0xe0ae2c, 0.5), R = paint(0xcfc7ae, 0.7), top = b.boxH || 2.5, H = t.hull([{ y: y - 0.05, a: [a0, a1], w, rf: 0.1, rb: 0.08 }, { y: top - 0.18, a: [a0, a1], w, rf: 0.1, rb: 0.08 }, { y: top - 0.05, a: [a0 + 0.05, a1 - 0.05], w: w - 0.1, rf: 0.1, rb: 0.08, m: R }, { y: top, a: [a0 + 0.25, a1 - 0.2], w: w - 0.4, rf: 0.1, rb: 0.08, m: R }], Y);
    t.decal(H, 'S', a0 + 0.12, a1 - 0.1, y + 0.28, y + 0.4, M.red, { r: 0 }); const c = (a0 + a1) / 2, m = (y + 0.4 + top - 0.18) / 2; t.decal(H, 'S', c - 0.42, c + 0.42, m - 0.2, m + 0.24, M.plate, { r: 0.05 }); both(s => t.decal(H, 'S', c + s * 0.21 - 0.21, c + s * 0.21 + 0.21, m + 0.0, m + 0.03, M.red, { r: 0, k: 2, lean: s > 0 ? [0, 0] : [0, 0] }));
    t.decal(H, 'B', -w + 0.12, w - 0.12, y + 0.08, top - 0.28, M.rubber, { r: 0.05 }); both(s => { t.decal(H, 'B', s > 0 ? 0.015 : -w + 0.15, s > 0 ? w - 0.15 : -0.015, y + 0.1, top - 0.3, Y, { r: 0.03, k: 2 }); t.box(a1 - 0.005, a1 + 0.05, y + 0.75, y + 0.8, s * 0.06, s * 0.22, M.chrome); });
    return t.done();
  }
  if (cargo === 'water') {   // cisterna: ležatý oválný sud v pásech, dóm s víkem, lávka
    const R = Math.min(w - 0.08, 0.98), cy = y + R * 0.86 + 0.06, T = paint(0x5d8099, 0.42, 0.35); t.box(a0, a1, y - 0.06, y, -w + 0.1, w - 0.1, M.frame);
    const oval = (x0, x1, k, m) => { const o = h.cylX(R * k, x0, x1, 0, 0, m, 28); o.position.y = cy; o.scale.x = 0.86; return o; }; oval(xb + 0.16, xf - 0.16, 1, T); oval(xb + 0.05, xb + 0.17, 0.9, T); oval(xf - 0.17, xf - 0.05, 0.9, T); [0.18, 0.5, 0.82].forEach(q => { oval(xb + len * q - 0.035, xb + len * q + 0.035, 1.02, M.frame); t.box(a1 - len * q - 0.08, a1 - len * q + 0.08, y - 0.02, y + 0.35, -w * 0.72, w * 0.72, M.frame); });
    const top = cy + R * 0.86; h.cylY(0.3, top - 0.1, top + 0.14, X((a0 + a1) / 2), 0, T, 16); h.cylY(0.34, top + 0.14, top + 0.18, X((a0 + a1) / 2), 0, M.frame, 16); t.sides(a1 - 0.35, a1 - 0.1, y + 0.02, y + 0.22, 0.2, 0.42, M.red); return t.done();
  }
  t.box(a0, a1, y - 0.03, y + 0.04, -w, w, M.floor);
  if (cargo === 'wood' || cargo === 'fuel') {   // plošina: klanice a klády, nebo kontejnery s palivem
    const head = y + 1.15; t.box(a0, a0 + 0.07, y, head, -w + 0.05, w - 0.05, S);
    if (cargo === 'fuel') { const n = Math.max(1, Math.round((len - 0.2) / 2.2)), c = (len - 0.2) / n, sh = mat(0xd5dade, 0.45, 0.35); for (let i = 0; i < Math.ceil(full * n - 0.01); i++) { const p = a0 + 0.14 + i * c; t.box(p + 0.08, p + c - 0.08, y + 0.05, y + 1.35, -w + 0.2, w - 0.2, sh); t.box(p + 0.065, p + c - 0.065, y + 0.5, y + 0.8, -w + 0.185, w - 0.185, M.sign); } return t.done(); }
    const posts = Math.max(2, Math.round(len / 1.7)); for (let i = 0; i <= posts; i++) { const a = a0 + 0.2 + (len - 0.35) * i / posts; t.sides(a - 0.045, a + 0.045, y - 0.05, y + 1.2, w - 0.08, w, M.frame); }
    const rr = 0.19, per = Math.floor((2 * w - 0.2) / (rr * 2)), rows = Math.ceil(full * 3 - 0.01); let i = 0; for (let r = 0; r < rows; r++) for (let c = 0; c < per - (r % 2); c++, i++) { const q = rr - (i * 7 % 3) * 0.018, d = ((i * 5) % 4) * 0.07, z = (c - (per - 1 - (r % 2)) / 2) * rr * 2, yy = y + 0.05 + rr + r * rr * 1.75; h.cylX(q, xb + 0.02 - d * 0.6, xf - 0.12 - d, yy, z, M.log, 9); both(e => { const x = e > 0 ? xf - 0.12 - d : xb + 0.02 - d * 0.6; h.cylX(q * 0.9, x - 0.012, x + 0.012, yy, z, M.cut, 9); }); }
    return t.done();
  }
  // valník: bočnice z prken nebo plechu, sloupky, čelo
  const hh = b.h || 0.5, T = 0.045, n = b.steel ? 1 : Math.max(2, Math.round(hh / 0.17)); for (let i = 0; i < n; i++) { const q0 = y + 0.04 + hh * i / n + 0.008, q1 = y + 0.04 + hh * (i + 1) / n - 0.008; t.sides(a0, a1, q0, q1, w - T, w, S); t.box(a0, a0 + T, q0, q1, -w + T, w - T, S); t.box(a1 - T, a1, q0, q1, -w + T, w - T, S); }
  const posts = Math.max(2, Math.round(len / 1.6)); for (let i = 0; i <= posts; i++) { const a = a0 + 0.04 + (len - 0.08) * i / posts; t.sides(a - 0.035, a + 0.035, y - 0.08, y + 0.05 + hh, w - 0.01, w + 0.025, b.steel ? S : M.frame); } if (b.steel) for (let i = 1; i < 3; i++) t.sides(a0, a1, y + hh * i / 3, y + hh * i / 3 + 0.05, w, w + 0.02, S);
  t.box(a0 - 0.01, a0 + 0.05, y, y + hh + 0.3, -w + 0.12, w - 0.12, b.steel ? S : M.wood2);
  if (full > 0) {
    const p0 = a0 + 0.12, p1 = a1 - 0.1, W = w - 0.1, y0 = y + 0.05;
    if (cargo === 'planks') { const rows = Math.ceil(full * 3 - 0.01), nz = 3, ww = (2 * W - 0.1) / nz; for (let r = 0; r < rows; r++) { const q = y0 + r * 0.31; for (let c = 0; c < nz; c++) { const z = -W + c * (ww + 0.05), o = ((r + c) % 3) * 0.06; for (let k = 0; k < 2; k++) t.box(p0 + o, p1 - 0.12 + o, q + k * 0.13, q + k * 0.13 + 0.12, z + k * 0.012, z + ww - k * 0.012, (r + c + k) % 2 ? C : C2); } [0.2, 0.8].forEach(f => t.box(p0 + (p1 - p0) * f - 0.04, p0 + (p1 - p0) * f + 0.04, q + 0.25, q + 0.31, -W, W, M.wood2)); } }
    else if (cargo === 'steel') { const rows = Math.ceil(full * 3 - 0.01); for (let r = 0; r < rows; r++) for (let c = 0; c < 4 - (r % 2); c++) { const z = (c - (3 - (r % 2)) / 2) * 0.5, q = y0 + r * 0.27; t.box(p0, p1, q, q + 0.04, z - 0.14, z + 0.14, C); t.box(p0, p1, q + 0.2, q + 0.24, z - 0.14, z + 0.14, C2); t.box(p0 + 0.005, p1 - 0.005, q + 0.04, q + 0.2, z - 0.025, z + 0.025, C); } }   // válcované nosníky I
    else if (PILED.includes(cargo)) { const nx = Math.max(2, Math.round((p1 - p0) / (cargo === 'bricks' ? 1.05 : 0.85))), sx = (p1 - p0) / nx, tall = cargo === 'bricks' ? 0.5 : 0.52, tot = nx * 4, cnt = Math.ceil(full * tot - 0.01); for (let i = 0; i < cnt; i++) { const lay = Math.floor(i / (nx * 2)), c = i % (nx * 2), px = p1 - (Math.floor(c / 2) + 1) * sx, s = c % 2 ? 1 : -1, q = y0 + lay * (tall + 0.06), m = (i * 7 + lay) % 3 ? C : C2; t.box(px + 0.04, px + sx - 0.04, q + 0.06, q + 0.06 + tall - (cargo === 'bricks' ? 0 : (i * 3 % 4) * 0.03), s * 0.03, s * W, m); if (cargo === 'bricks') t.box(px + 0.02, px + sx - 0.02, q, q + 0.06, s * 0.03, s * W, M.wood2); else { t.box(px + 0.03, px + sx - 0.03, q + 0.26, q + 0.3, s * 0.02, s * (W + 0.008), M.wood2); } } }
    else if (cargo === 'beer') {   // pivo: stojící dřevěné sudy s obručemi ve třech řadách
      const nx = Math.min(7, Math.max(2, Math.floor((p1 - p0) / 0.74))), sx = (p1 - p0) / nx, r = Math.min(sx, 2 * W / 3) / 2 - 0.015, cnt = Math.ceil(full * nx * 3 - 0.01); for (let i = 0; i < cnt; i++) barrel(h, r, 0.86, i % 4 === 1 ? C2 : C, [X(p1 - (Math.floor(i / 3) + 0.5) * sx), y0, (i % 3 - 1) * 2 * W / 3]);
    } else if (cargo === 'wine') {   // víno: ležaté sudy s vínovými dny v kolébkách, víc sudů = druhá vrstva uprostřed
      const nx = Math.max(1, Math.floor((p1 - p0) / 1.25)), sx = (p1 - p0) / nx, r = W / 2 - 0.02, OAK = paint(0x9a6a3c, 0.85), cnt = Math.ceil(full * nx * 3 - 0.01); for (let i = 0; i < cnt; i++) { const up = i >= nx * 2, c = up ? i - nx * 2 : i >> 1; barrel(h, r, Math.min(1.12, sx - 0.06), OAK, [X(p1 - (c + 0.5) * sx), y0 + r + 0.04 + (up ? r * 1.72 : 0), up ? 0 : (i % 2 ? 1 : -1) * W / 2], C); }
      [0.25, 0.75].forEach(q => t.box(p0 + (p1 - p0) * q - 0.06, p0 + (p1 - p0) * q + 0.06, y0, y0 + 0.14, -W, W, M.floor));
    } else if (cargo === 'hops') {   // chmel: dlouhé jutové žoky napříč se zeleným pruhem
      const nx = Math.min(8, Math.max(3, Math.floor((p1 - p0) / 0.62))), sx = (p1 - p0) / nx, r = Math.min(0.36, sx / 2), JUTE = [paint(0xcdb98c, 0.95), paint(0xbfa877, 0.95)], cnt = Math.ceil(full * (nx * 2 - 1) - 0.01); for (let i = 0; i < cnt; i++) { const row = i < nx ? 0 : 1, c = i - row * nx, px = X(p1 - (c + 0.5 + (row === 1 ? 0.5 : 0)) * sx), py = y0 + r * 0.92 + row * r * 1.6, w1 = W - 0.03 - (i * 5 % 3) * 0.03;
        const sack = (prof, m) => { const o = h.add(new THREE.LatheGeometry(prof.map(([q, z]) => new THREE.Vector2(q, z)), 7), m, px, py, 0); o.rotation.x = Math.PI / 2; }; sack([[0.02, -w1], [r * 0.86, -w1 + 0.12], [r, 0], [r * 0.86, w1 - 0.12], [0.02, w1]], JUTE[(row + c) % 2]); sack([[r + 0.012, -0.24], [r + 0.012, 0.24]], C); }
    }
    else {   // sypký náklad: nerovná hromada
      const y1 = y0 + (hh - 0.12) * Math.min(1, full * 1.2), peak = 0.12 + full * 0.42, geo = new THREE.PlaneGeometry(p1 - p0 + 0.1, 2 * W + 0.1, 18, 8), p = geo.attributes.position, hx = (p1 - p0) / 2 + 0.05, hz = W + 0.05; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
      for (let i = 0; i < p.count; i++) { const u = p.getX(i) / hx, v = p.getY(i) / hz, e = Math.max(0, 1 - v * v) * Math.max(0, 1 - u ** 4); p.setZ(i, e * peak * (1 + 0.18 * Math.sin(u * 7 + 1)) + (rnd() - 0.5) * (cargo === 'grain' ? 0.02 : 0.14) * Math.min(1, e * 3)); }
      const nx = geo.toNonIndexed(); if (cargo === 'grain') { geo.computeVertexNormals(); nx.setAttribute('normal', geo.toNonIndexed().attributes.normal); } else nx.computeVertexNormals(); const o = h.add(nx, (cargo === 'grain' ? C2 : C), X((p0 + p1) / 2), y1, 0); o.rotation.x = -Math.PI / 2;
    }
  }
  return t.done();
}

// Společný autobus: skříň z pásů, okna, dveře, kola v podbězích. Rozměry od čela v metrech.
// o = { L, w, y: [spodek, pás oken, okap, vrchol], low, mid (pás), up, roof, rake, rf, bow, rb, win: [[a0, a1], …] levý bok, doors: [[a0, a1], …] pravý bok, driver: [a0, a1] dvířka řidiče vlevo, ax, r, … }
export function busBody(t, o) {
  const { L } = t, w = o.w, [y0, y1, y2, y3] = o.y, f0 = o.front || 0, rk = o.rake ?? 0.15, bk = o.back ?? 0.08, base = { rf: o.rf ?? 0.25, rb: o.rb ?? 0.18, bow: o.bow ?? 0.05 }, sk = o.belt ? [{ y: y1 - o.belt, a: [f0, L], w, ...base, m: o.mid }] : [], tk = o.tuck ?? 0.06, dm = y3 - y2;
  const H = t.hull([{ y: y0, a: [f0 + (o.chin ?? 0.05), L - 0.04], w: w - 0.03, ...base, m: o.low }, { y: y0 + 0.18, a: [f0, L], w, ...base, m: o.low }, ...sk, { y: y1, a: [f0, L], w, ...base, m: o.up }, { y: y2, a: [f0 + rk, L - bk], w: w - tk, ...base, m: o.roof }, { y: y2 + dm * 0.55, a: [f0 + rk + dm * 0.35, L - bk - dm * 0.3], w: w - tk - dm * 0.35, ...base, m: o.roof }, { y: y2 + dm * 0.87, a: [f0 + rk + dm * 1.1, L - bk - dm * 0.9], w: w - tk - dm * 1.15, ...base, m: o.roof }, { y: y3, a: [f0 + rk + dm * 2.6, L - bk - dm * 2.2], w: w * 0.45, ...base, m: o.roof }], o.up);
  const wy0 = y1 + (o.sill ?? 0.05), wy1 = y2 - (o.head ?? 0.1), wo = { frame: o.frame || M.rubber, edge: o.edge ?? 0.035, r: o.wr ?? 0.07 };
  // Vpravo se okna rozdělí do mezer mezi dveřmi, aby byla zhruba stejně široká jako vlevo.
  const wl = o.win[o.win.length - 1], ww = wl[1] - wl[0], gp = o.win.length > 2 ? wl[0] - o.win[o.win.length - 2][1] : 0.12, right = []; let from = o.win[o.driver ? 1 : 0][0]; [...(o.doors || []), [wl[1] + 0.1]].forEach(d => { const e = Math.min(d[0] - 0.1, wl[1]), n = Math.round((e - from + gp) / (ww + gp)); if (e - from > 0.35) for (let i = 0, k = Math.max(1, n), v = (e - from + gp) / k; i < k; i++) right.push([from + i * v, from + (i + 1) * v - gp]); from = d[1] + 0.1; });
  o.win.forEach(([a0, a1]) => t.window(H, 'L', a0, a1, wy0, wy1, wo)); right.forEach(([a0, a1]) => t.window(H, 'R', a0, a1, wy0, wy1, wo));
  if (o.vent) { const v = wy1 - (wy1 - wy0) * 0.27; [[o.win, 'L'], [right, 'R']].forEach(([l, d]) => l.forEach(([a0, a1]) => t.decal(H, d, a0, a1, v, v + 0.03, M.chrome, { r: 0, k: 3 }))); }   // vyklápěcí horní díl okna
  (o.doors || []).forEach(([a0, a1, leaves = 2]) => { const dy = y0 + (o.step ?? 0.08), dt = wy1 + 0.02; if (o.doorM) t.decal(H, 'R', a0, a1, dy, dt, o.doorM, { r: 0.05, k: 1 }); const lw = (a1 - a0) / leaves; for (let i = 0; i < leaves; i++) { t.decal(H, 'R', a0 + i * lw + 0.035, a0 + (i + 1) * lw - 0.035, o.doorGlass ? dy + 0.12 : y1 - 0.05, dt - 0.05, M.glass, { r: 0.05, k: 2 }); if (!o.doorGlass) t.decal(H, 'R', a0 + i * lw + 0.07, a0 + (i + 1) * lw - 0.07, dy + 0.12, y1 - 0.15, M.glass, { r: 0.05, k: 2 }); } for (let i = 0; i <= leaves; i++) t.decal(H, 'R', a0 + i * lw - 0.014, a0 + i * lw + 0.014, dy, dt, M.rubber, { r: 0, k: 3 }); });
  if (o.driver) { const [a0, a1] = o.driver, dy = y0 + 0.12, dt = wy1; [[a0, a0 + 0.02, dy, dt], [a1 - 0.02, a1, dy, dt], [a0, a1, dy, dy + 0.02]].forEach(q => t.decal(H, 'L', ...q, M.rubber, { r: 0, k: 1 })); t.decal(H, 'L', a1 - 0.18, a1 - 0.07, y1 - 0.22, y1 - 0.18, M.chrome, { r: 0, k: 2 }); }   // dvířka řidiče vlevo
  o.ax.forEach(a => t.arch(H, a, o.r, o.r + (o.arch ?? 0.1), y0 + 0.005));
  return H;
}
