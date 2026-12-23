// Portály tunelů v běžné hře (2D izometrie). Jen kreslí.
// Místní souřadnice vjezdu: s = do kopce (0 = hrana mezi vjezdovým polem a prvním polem pod kopcem), t = napříč (0 až 1, větší = blíž k divákovi), z = výška v pixelech nad kolejí.
// Terén u vjezdu stoupá nejvýš o 1 hladinu (8 px = 4,9 m) na pole, tunel pro vlak je ale vysoký 7 m. Portál by proto na hraně pole vždy čněl ze svahu:
// první pole pod kopcem se dosype zemním náspem, který jde od koruny zdi přesně na rohy terénu na druhé straně pole. Zeď, násep i svah na sebe tak navazují bez mezer.
// Sklon terénu na obrazovce nikdy nezakryje, co leží za ním (8 px výšky = 8 px hloubky pole), takže odvrácený výjezd je vidět zezadu: násep, koruna zdi a za ní vozidla.
import { N, TW, TH, HSTEP } from './config.js';
import { state } from './state.js';
import { inTunnel, rawCorners, tileCorners } from './world.js';
import { texture, meadow } from './groundart.js';

const HW = TW / 2, HH = TH / 2;
const inM = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
export const PORTAL = {   // hw = půlka šířky otvoru (v polích), spring = výška rovné stěny, crown = vrchol klenby, top = koruna zdi (px; 1 px = 0,61 m), a = kde začínají šikmá ramena zdi
  rail: { hw: 0.23, spring: 6.4, crown: 11.8, top: 14, a: 0.17, wall: '#a79f8d', cap: '#c9c2b0' },
  road: { hw: 0.31, spring: 4.4, crown: 8.6, top: 10.8, a: 0.1, wall: '#a6a59d', cap: '#cbcac2' },
};

// Vjezd na poli (x, y), jinak null. front = otvor je k divákovi (kopec je na straně −x nebo −y).
export function mouthAt(x, y) {
  const v = inM(x, y) && state.tunnel[y][x]; if (!v || inTunnel(x, y)) return null;
  const ax = v % 2 === 1, dx = ax ? 1 : 0, dy = 1 - dx, hill = (a, b) => inM(a, b) && state.tunnel[b][a] === v && inTunnel(a, b);
  const k = hill(x - dx, y - dy) ? -1 : hill(x + dx, y + dy) ? 1 : 0; if (!k) return null;
  const ix = x + dx * k, iy = y + dy * k, c = rawCorners(ix, iy), front = k < 0;
  const h = ax ? front ? [c[1], c[2], c[0], c[3]] : [c[0], c[3], c[1], c[2]] : front ? [c[3], c[2], c[0], c[1]] : [c[0], c[1], c[3], c[2]];   // výšky rohů pole pod kopcem: hrana vjezdu (t 0, 1), protější hrana (t 0, 1)
  const base = tileCorners(x, y)[0];   // vjezdové pole je zářez ve svahu
  return { x, y, ix, iy, ax, k, front, rail: v > 2, base, h: h.map(q => (q - base) * HSTEP), v };
}
const near = (m, d) => { const n = mouthAt(m.x + (m.ax ? 0 : d), m.y + (m.ax ? d : 0)); return !!n && n.ax === m.ax && n.front === m.front && n.base === m.base; };   // souběžný tunel hned vedle: zeď pokračuje bez přerušení
// Pole pod kopcem hned za vjezdem (nestojí na něm stromy)
export const behindMouth = (x, y) => { const v = state.tunnel[y][x]; if (!v || !inTunnel(x, y)) return false; const dx = v % 2, dy = 1 - dx; return [1, -1].some(k => { const a = x + dx * k, b = y + dy * k; return inM(a, b) && state.tunnel[b][a] === v && !inTunnel(a, b); }); };
// Místní bod → bod mapy v pixelech
export const at = (m, s, t, z) => {
  const e = (m.ax ? m.x : m.y) + (m.front ? 0 : 1) + m.k * s, X = m.ax ? e : m.x + t, Y = m.ax ? m.y + t : e;
  return [(X - Y) * HW, (X + Y) * HH - m.base * HSTEP - z];
};
const arch = (o, g = 0) => { const p = [[0.5 - o.hw - g, 0]], n = 10; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; p.push([0.5 - (o.hw + g) * Math.cos(a), o.spring + (o.crown - o.spring + g * 22) * Math.sin(a)]); } p.push([0.5 + o.hw + g, 0]); return p; };
const profile = (m, o, up = 0) => [[0, m.jl ? o.top + up : m.h[0] + 1 + up], [m.jl ? 0 : o.a, o.top + up], [m.jr ? 1 : 1 - o.a, o.top + up], [1, m.jr ? o.top + up : m.h[1] + 1 + up]];

// ---- vozidlo ve vjezdu ----
// Ke kterému vjezdu patří vozidlo na (fx, fy) (střed pole = celé číslo) s délkou 2 × half polí: vrací vjezd, jehož rovinou vozidlo právě prochází, nebo null.
export function mouthOf(fx, fy, half) {
  const x = Math.round(fx), y = Math.round(fy), v = state.tunnel[y][x]; if (!v) return null;
  const dx = v % 2, dy = 1 - dx, list = inTunnel(x, y) ? [mouthAt(x + dx, y + dy), mouthAt(x - dx, y - dy)] : [mouthAt(x, y)]; let best = null, bd = half;
  list.forEach(m => { if (!m || m.v !== v) return; const e = (m.ax ? m.x : m.y) + 0.5 * m.k, d = Math.abs((m.ax ? fx : fy) - e); if (d < bd) { bd = d; best = m; } });
  return best;
}
// Výška koleje (px) v poli pod kopcem hned za vjezdem; jinak null (platí terén).
export function floorZ(fx, fy) {
  const x = Math.floor(fx), y = Math.floor(fy); if (!inM(x, y) || !state.tunnel[y][x] || !inTunnel(x, y)) return null;
  const dx = state.tunnel[y][x] % 2, dy = 1 - dx, u = dx ? fx - x : fy - y, a = mouthAt(x - dx, y - dy), b = mouthAt(x + dx, y + dy), m = a && b ? u < 0.5 ? a : b : a || b;
  return m ? m.base * HSTEP : null;
}
function hull(p) { p = p.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = l => { const h = []; for (const q of l) { while (h.length > 1 && c(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }; return [...half(p), ...half(p.reverse())]; }
// Ořízne kreslení vozidla na to, co je před portálem (a u vjezdu k divákovi i na vnitřek otvoru). Část za odvráceným portálem pak zakryje násep.
export function clipMouth(ctx, m) {
  const o = m.rail ? PORTAL.rail : PORTAL.road, L = 3, add = p => { p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); };
  ctx.beginPath(); add(hull([at(m, 0, -L, 0), at(m, 0, 1 + L, 0), at(m, -L, -L, 0), at(m, -L, 1 + L, 0), ...(m.front ? [] : [at(m, -L, -L, 60), at(m, -L, 1 + L, 60)])]));   // země před portálem
  if (m.front) { const p = arch(o); add(hull([...p.map(([t, z]) => at(m, 0, t, z)), ...p.map(([t, z]) => at(m, -L, t, z))])); }   // otvor protažený ven
  ctx.clip();
}

// ---- kresba ----
const poly = (g, p, c) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } };
const tone = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = v => Math.min(255, v * f) | 0; return 'rgb(' + c(n >> 16) + ',' + c((n >> 8) & 255) + ',' + c(n & 255) + ')'; };
// Tráva na plošce náspu: stejný odstín, stébla a stínování podle sklonu jako okolní terén.
function turf(g, m, S, pts, lod, foot, soft) {
  const q = pts.map(([s, t, z]) => at(m, s, t, z)); poly(g, q, meadow() || '#6a9a48'); if (!lod) { g.fillStyle = texture('grass', S > 4 ? 4 : S); g.fill(); }
  if (state.map[m.iy][m.ix] === 1) { g.fillStyle = 'rgba(42,72,28,.5)'; g.fill(); }
  const [a, b, c] = [pts[0], pts[1], pts[2]], u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0]; if (!nz) return;
  const gs = -nx / nz / HSTEP * m.k, gt = -ny / nz / HSTEP, lit = (s, q) => m.ax ? 0.2 * s - 0.13 * q : 0.2 * q - 0.13 * s, slope = m.k * (m.h[2] + m.h[3] - m.h[0] - m.h[1]) / 2 / HSTEP, k = 0.75 * lit(gs, gt) + 0.25 * lit(slope, 0);   // zčásti podle okolního svahu, aby násep nesvítil jako cizí klín
  g.fillStyle = k > 0 ? 'rgba(255,246,170,' + Math.min(0.26, k * 1.15) + ')' : 'rgba(12,38,16,' + Math.min(0.36, -k * 1.5) + ')'; g.fill();
  // pata náspu se rozplyne do okolní trávy (foot = hrana, soft = do jaké části plošky)
  const A = q[foot], B = q[foot + 1], O = q[foot === 2 ? 0 : foot - 1], ux = B[0] - A[0], uy = B[1] - A[1], l = Math.hypot(ux, uy), d = ((O[0] - A[0]) * -uy + (O[1] - A[1]) * ux) / l * soft; if (!(l > 0.5) || Math.abs(d) < 0.3) return;
  const e = g.createLinearGradient(A[0], A[1], A[0] - uy / l * d, A[1] + ux / l * d); e.addColorStop(0, 'rgba(0,0,0,1)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = g.strokeStyle = e; g.lineWidth = 0.5; g.fill(); g.stroke(); g.globalCompositeOperation = 'source-over';
}
function grass(g, m, S, lod, pts, rise) {   // kus trávy se stínováním svahu, který po ose stoupá o rise px na pole
  poly(g, pts.map(q => at(m, ...q)), meadow() || '#6a9a48'); if (!lod) { g.fillStyle = texture('grass', S > 4 ? 4 : S); g.fill(); }
  const s = m.k * rise / HSTEP, k = m.ax ? 0.2 * s : -0.13 * s; g.fillStyle = k > 0 ? 'rgba(255,246,170,' + Math.min(0.34, k * 1.15) + ')' : 'rgba(12,38,16,' + Math.min(0.42, -k * 1.5) + ')'; g.fill();
}
function mound(g, m, o, S, lod) {
  const other = mouthAt(m.ix + (m.ix - m.x), m.iy + (m.iy - m.y)), far = other ? (other.rail ? PORTAL.rail : PORTAL.road).top + (other.base - m.base) * HSTEP : null;   // tunel s jediným polem pod kopcem: násep jde od portálu k portálu
  const p = profile(m, o), e = 0.015; if (m.jl) p[1] = [-e, p[1][1]]; if (m.jr) p[2] = [1 + e, p[2][1]];
  const z = t => far ?? m.h[2] + (m.h[3] - m.h[2]) * t, a = p[1], b = p[2];
  if (!m.front && m.h[0] + m.h[1] > 0) grass(g, m, S, lod, [[0, 0, -1.4], [0, 0, m.h[0]], [0, 1, m.h[1]], [0, 1, -1.4]], (m.h[2] + m.h[3] - m.h[0] - m.h[1]) / 2);   // za odvráceným vjezdem začíná svah výš než kolej: jeho tráva zakryje konec zářezu
  if (!m.jl) turf(g, m, S, [[0, a[0], a[1]], [0, 0, m.h[0]], [1, 0, m.h[2]], [1, a[0], z(a[0])]], lod, 1, 0.3);
  turf(g, m, S, [[0, a[0], a[1]], [0, b[0], b[1]], [1, b[0], z(b[0])], [1, a[0], z(a[0])]], lod, 2, far == null ? 0.35 : 0);
  if (!m.jr) turf(g, m, S, [[0, b[0], b[1]], [0, 1, m.h[1]], [1, 1, m.h[3]], [1, b[0], z(b[0])]], lod, 1, m.front ? 0.3 : 0);
}
function inside(g, m, o, lod) {   // tmavý otvor: podlaha s kolejí nebo silnicí a boční zeď, které mizí ve tmě
  g.save(); poly(g, arch(o).map(([t, z]) => at(m, 0, t, z)), '#0d0b0a'); g.clip();
  if (!lod) {
    const a = at(m, 0, 0.5, 0), b = at(m, 0.62, 0.5, 0), fade = (c0, c1) => { const q = g.createLinearGradient(a[0], a[1], b[0], b[1]); q.addColorStop(0, c0); q.addColorStop(1, c1); return q; }, l = 0.5 - o.hw, r = 0.5 + o.hw;
    poly(g, [at(m, 0, l, 0), at(m, 0, r, 0), at(m, 1.2, r, 0), at(m, 1.2, l, 0)], m.rail ? fade('#5c564c', '#0d0b0a') : fade('#66635a', '#0d0b0a'));
    poly(g, [at(m, 0, l, 0), at(m, 1.2, l, 0), at(m, 1.2, l, o.crown), at(m, 0, l, o.crown)], fade('#3f3a32', '#0d0b0a'));
    const li = (t, c, w) => { const p = at(m, -0.02, t, 0.3), q = at(m, 0.8, t, 0.3); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.strokeStyle = fade(c, 'rgba(13,11,10,0)'); g.lineWidth = w; g.stroke(); };
    if (m.rail) { li(0.5 - m.gauge, '#c9ced4', 0.7); li(0.5 + m.gauge, '#c9ced4', 0.7); } else li(0.5, '#d8d2a4', 0.7);
  }
  const s = at(m, 0, 0.5, o.crown), e = at(m, 0, 0.5, o.crown * 0.35), q = g.createLinearGradient(s[0], s[1], e[0], e[1]); q.addColorStop(0, 'rgba(5,4,4,.85)'); q.addColorStop(1, 'rgba(5,4,4,0)'); g.fillStyle = q; g.fill(); g.restore();   // stín pod klenbou
}
const TH_W = 0.08;   // tloušťka koruny zdi (v polích)
function wall(g, m, o, lod) {   // čelní zeď s otvorem
  const f = m.ax ? 0.74 : 0.92, col = tone(o.wall, f), P = profile(m, o, 1.6), face = [[0, -0.3], ...P, [1, -0.3]].map(([t, z]) => at(m, 0, t, z));
  poly(g, face, col);
  if (!lod) {   // řádky kvádrů, u silnice jen pracovní spáry betonu
    g.save(); poly(g, face); g.clip(); g.strokeStyle = 'rgba(50,44,34,.34)'; g.lineWidth = 0.32; g.beginPath(); const dz = m.rail ? 2 : 4.2, du = m.rail ? 0.16 : 0.3;
    for (let r = 0, z = 0; z < o.top + 2; z += dz, r++) { const a = at(m, 0, 0, z), b = at(m, 0, 1, z); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); for (let t = m.rail && r % 2 ? du / 2 : 0; t < 1; t += du) { const c = at(m, 0, t, z), d = at(m, 0, t, z + dz); g.moveTo(c[0], c[1]); g.lineTo(d[0], d[1]); } }
    g.stroke(); g.fillStyle = 'rgba(40,52,24,.22)'; poly(g, [at(m, 0, 0, 0), at(m, 0, 1, 0), at(m, 0, 1, 1.4), at(m, 0, 0, 1.4)], 'rgba(40,52,24,.25)'); g.restore();   // vlhký pruh u země
  }
  const ring = arch(o, 0.055), inner = arch(o); poly(g, ring.map(([t, z]) => at(m, 0, t, z)), tone(o.cap, f));   // věnec z klenáků
  if (!lod) { g.strokeStyle = 'rgba(50,44,34,.5)'; g.lineWidth = 0.35; g.beginPath(); for (let i = 1; i < ring.length - 1; i++) { const a = at(m, 0, ...ring[i]), b = at(m, 0, ...inner[i]); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke(); }
  inside(g, m, o, lod);
}
function coping(g, m, o, lod) {   // koruna zdi: světlé krycí desky, vidět i zezadu
  const P = profile(m, o, 1.6), s0 = m.front ? -0.02 : -TH_W, s1 = m.front ? TH_W : 0.01;
  for (let i = 0; i < 3; i++) { const [a, b] = [P[i], P[i + 1]]; if (a[0] === b[0]) continue;
    const s = Math.max(s0, s1) === s1 && m.front ? s0 : s1;   // hrana koruny blíž k divákovi
    poly(g, [at(m, s, a[0], a[1]), at(m, s, b[0], b[1]), at(m, s, b[0], b[1] - 1.7), at(m, s, a[0], a[1] - 1.7)], tone(o.cap, m.ax ? 0.78 : 0.92));
    poly(g, [at(m, s0, a[0], a[1]), at(m, s0, b[0], b[1]), at(m, s1, b[0], b[1]), at(m, s1, a[0], a[1])], tone(o.cap, i === 1 ? 1.12 : i ? 0.95 : 1.05)); }
  if (lod) return;
  g.strokeStyle = 'rgba(60,54,44,.45)'; g.lineWidth = 0.3; g.beginPath(); for (let t = P[1][0] + 0.12; t < P[2][0]; t += 0.13) { const a = at(m, s0, t, o.top + 1.6), b = at(m, s1, t, o.top + 1.6); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke();
}
function paint(g, m, S, lod, only) {
  const o = m.rail ? PORTAL.rail : PORTAL.road, cv = document.createElement('canvas'), e = cv.getContext('2d'); g.lineJoin = 'round';
  cv.width = g.canvas.width; cv.height = g.canvas.height; e.setTransform(g.getTransform()); mound(e, m, o, S, lod);   // násep zvlášť, protože se mu změkčuje pata
  const earth = () => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cv, 0, 0); g.restore(); };
  if (only) { earth(); return; }   // čelo nakreslí 3D model
  if (m.front) { earth(); wall(g, m, o, lod); coping(g, m, o, lod); } else { coping(g, m, o, lod); earth(); }
}

// Boky zářezu ve vjezdovém poli, když okolní svah stoupá: vzdálenější bok je opěrná zeď (před vozidly), přes bližší převisá tráva sousedního svahu (kreslí se až po vozidlech).
function cutSide(g, m, S, lod, near) {
  const o = m.rail ? PORTAL.rail : PORTAL.road, t = near ? 1 : 0, h = m.h[t], a = at(m, -1, t, 0), b = at(m, 0, t, h), c = at(m, 0, t, 0), tri = [a, b, c];
  if (near) {
    grass(g, m, S, lod, [[-1, 1, 0], [0, 1, h], [0, 1, 0]], h);
  } else {
    poly(g, tri, tone(o.wall, m.ax ? 0.92 : 0.74));
    if (!lod) { g.save(); g.clip(); g.strokeStyle = 'rgba(50,44,34,.34)'; g.lineWidth = 0.32; g.beginPath(); for (let z = 2; z < h; z += 2) { const p = at(m, -1, t, z), q = at(m, 0, t, z); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); } for (let s = -0.94; s < 0; s += 0.16) { const p = at(m, s, t, 0), q = at(m, s, t, h); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); } g.stroke(); g.restore(); }
  }
  g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.strokeStyle = tone(o.cap, near ? 0.95 : 1.08); g.lineWidth = 0.9; g.lineCap = 'round'; g.stroke();   // krycí desky podél zářezu
}
export function drawCut(ctx, m, S, lod, side) { if (m.h[side ? 1 : 0] > 0 && !near(m, side ? 1 : -1)) cutSide(ctx, m, S, lod, side); }

// Hotové portály v malých plátnech (kreslí se každý snímek ve správném pořadí s vozidly, ale jen jako obrázek).
const cache = new Map();
export const clearPortals = () => cache.clear();
export const portalBox = m => { const c = at(m, 0.5, 0.5, 0), up = Math.max(16, ...m.h); return [c[0] - 26, c[1] - up - 12, c[0] + 26, c[1] + 18]; };
export function drawMouth(ctx, m, S, lod, gauge, model) {   // model = funkce, která nakreslí čelo ve 3D (vrací false, když to nejde)
  if (model && !lod) { m.jl = near(m, -1); m.jr = near(m, 1); sprite(ctx, m, S, lod, gauge, true); if (model(ctx, m)) return; }
  sprite(ctx, m, S, lod, gauge, false);
}
function sprite(ctx, m, S, lod, gauge, only) {
  m.jl = near(m, -1); m.jr = near(m, 1); m.gauge = gauge; S = Math.min(12, Math.max(1, S));
  const id = [m.x, m.y, m.v, m.k, m.base, m.h.join('.'), +m.jl, +m.jr, +!!lod, +only, S, gauge, state.map[m.iy][m.ix]].join(); let c = cache.get(id); const b = portalBox(m), x0 = Math.floor(b[0]), y0 = Math.floor(b[1]);
  if (!c) {
    c = document.createElement('canvas'); c.width = Math.ceil((b[2] - x0) * S); c.height = Math.ceil((b[3] - y0) * S); const g = c.getContext('2d'); g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); paint(g, m, S, lod, only);
    if (cache.size > 40) cache.delete(cache.keys().next().value); cache.set(id, c);
  }
  ctx.drawImage(c, x0, y0, c.width / S, c.height / S);
}
// Odvrácený portál zakrytý lesem nebo stavbou: jeho koruna jemně prosvítá, aby hráč věděl, kde tunel končí.
export function ghostMouth(ctx, m) {
  const p = profile(m, m.rail ? PORTAL.rail : PORTAL.road, 1.6).slice(1).map(([t, z]) => at(m, 0, t, z)); ctx.save(); ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(40,34,24,.2)'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.strokeStyle = 'rgba(255,246,214,.4)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
}
