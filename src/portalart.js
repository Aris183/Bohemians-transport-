// Portály tunelů v běžné hře (2D izometrie). Jen kreslí.
// Místní souřadnice vjezdu: s = do kopce (0 = hrana mezi vjezdovým polem a prvním polem pod kopcem), t = napříč (0 až 1, větší = blíž k divákovi), z = výška v pixelech nad kolejí.
// Vzor je OpenTTD: kamenný oblouk zasazený přímo do svahu. Terén stoupá nejvýš o 8 px na pole a tunel je vyšší, proto se nad obloukem zvedá oblý travnatý hrbol,
// který do svahu plynule přechází (relief); svah po stranách vjezdu pokračuje a sklání se až k cestě. Skutečná výška terénu (state.hgt) se nemění.
// Sklon terénu na obrazovce nikdy nezakryje, co leží za ním, takže odvrácený výjezd je vidět zezadu: hrbol, horní hrana oblouku a před ní kousek cesty s vozidly.
import { N, NY, TW, TH, HSTEP } from './config.js';
import { state } from './state.js';
import { inTunnel, rawCorners, tileCorners } from './world.js';
import { meadowLayers } from './groundart.js';
import { look, snowOn } from './seasons.js';

const HW = TW / 2, HH = TH / 2;
const inM = (x, y) => x >= 0 && y >= 0 && x < N && y < NY;
export const PORTAL = {   // hw = půlka šířky otvoru (v polích), spring = výška rovné stěny, crown = vrchol klenby, top = vršek trávy nad obloukem (px; 1 px = 0,61 m)
  rail: { hw: 0.23, spring: 6.4, crown: 11.8, top: 14.4, cap: '#c9c2b0' },
  road: { hw: 0.31, spring: 4.4, crown: 8.6, top: 11.2, cap: '#cbcac2' },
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
// Pole pod kopcem hned za vjezdem (nestojí na něm stromy)
export const behindMouth = (x, y) => { const v = state.tunnel[y][x]; if (!v || !inTunnel(x, y)) return false; const dx = v % 2, dy = 1 - dx; return [1, -1].some(k => { const a = x + dx * k, b = y + dy * k; return inM(a, b) && state.tunnel[b][a] === v && !inTunnel(a, b); }); };
// Místní bod → bod mapy v pixelech
export const at = (m, s, t, z) => {
  const e = (m.ax ? m.x : m.y) + (m.front ? 0 : 1) + m.k * s, X = m.ax ? e : m.x + t, Y = m.ax ? m.y + t : e;
  return [(X - Y) * HW, (X + Y) * HH - m.base * HSTEP - z];
};
const arch = (o, g = 0) => { const p = [[0.5 - o.hw - g, 0]], n = 10; for (let i = 0; i <= n; i++) { const a = Math.PI * i / n; p.push([0.5 - (o.hw + g) * Math.cos(a), o.spring + (o.crown - o.spring + g * 22) * Math.sin(a)]); } p.push([0.5 + o.hw + g, 0]); return p; };
const RING = 0.06, rim = o => arch(o, RING);   // vnější obrys kamenného oblouku
const ss = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
// Tvar země kolem portálu (sdílí ho i 3D model): o.hw a o.top jako v PORTAL, h = výšky rohů [hrana t0, t1, zadní t0, t1]. s ≥ 0 = pole pod kopcem s hrbolem, s < 0 = svahy podél cesty ve vjezdovém poli.
export function relief(o, h, s, t) {
  const u = Math.abs(t - 0.5), T0 = h[0] + (h[1] - h[0]) * t, D = Math.max(0, o.top * (1 - (2 * u) ** 2.6) - T0);
  if (s >= 0) return T0 + (h[2] + (h[3] - h[2]) * t - T0) * s + D * (1 - ss(s / 0.7));
  return ss((u - o.hw - 0.04) / 0.1) * (T0 * (1 + s) + D * Math.max(0, 1 + s / 0.3) ** 2);
}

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
// Tvar země z relief() bod po bodu (paprsek od diváka): [krytí, stínování] jako dva obrázky. Stínuje se stejně jako okolní terén; kde se od terénu neliší, je průhledná.
const shapes = new Map();
function shape(m, o, R, x0, y0, W, H, bank, s0, s1, t0, t1) {
  const K = new ImageData(W, H), D = new ImageData(W, H);
  const h = m.h, Z = (s, t) => relief(o, h, bank ? Math.min(s, -1e-6) : s, t), lit = (gs, gt) => m.ax ? 0.2 * gs - 0.13 * gt : 0.2 * gt - 0.13 * gs, e0 = (m.ax ? m.x : m.y) + (m.front ? 0 : 1), across = m.ax ? m.y : m.x, step = 0.035, hill = m.k * (h[2] + h[3] - h[0] - h[1]) / 2 / HSTEP, wall = m.k * h[1] / HSTEP;
  const T = (s, t) => { const a = h[0] + (h[1] - h[0]) * t; return bank ? 0 : a + (h[2] + (h[3] - h[2]) * t - a) * s; };
  const body = (s, t) => { for (let z = 0; z <= o.crown + 0.5; z += 1.5) { const q = z / 2 / HH; if (s + q > -0.05 && s + q < 0.75 && Math.abs(t + q - 0.5) < o.hw + 0.04) return true; } return false; };   // za tímto bodem může být vozidlo, které už vjelo za odvrácený portál: svah ho musí zakrýt
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const px = (x0 + (i + 0.5) / R) / HW, py = (y0 + (j + 0.5) / R + m.base * HSTEP) / HH; let first = true;
    const gs = ((m.ax ? py + px : py - px) / 2 - e0) * m.k, gt = (m.ax ? py - px : py + px) / 2 - across, road = gs < 0.06 && gs > -1.05 && Math.abs(gt - 0.5) < (m.rail ? 0.34 : 0.44);   // pod bodem leží cesta nakreslená v podkladu: země před ní ji musí zakrýt
    // bod (a, c) na ose vjezdu a napříč leží na paprsku: X − Y = px, X + Y = py + z / HH; jde se od diváka dozadu
    for (let z = Math.max(16, ...h) + 1; z > -0.5; z -= step * HH) {
      const X = (py + z / HH + px) / 2, Y = (py + z / HH - px) / 2, s = ((m.ax ? X : Y) - e0) * m.k, t = (m.ax ? Y : X) - across; if (s < s0 || s >= s1 || t < t0 || t > t1) { if (first) continue; break; }
      const q = Z(s, t); if (q < z - 0.02) { first = false; continue; }
      let k, al; if (first && q - z > step * HH * 1.5) { if (t > t1 - 0.06 && t1 === 1) { if (s0 < 0 ? h[1] <= 0 : h[1] + h[3] <= 0) break; k = lit(s0 < 0 ? wall : hill, 0); al = +road; } else if (s0 >= 0 && s < 0.06) { if (m.front) { k = lit(-1.5, 0); al = 1; } else break; } else if (bank && s > -0.06) { k = lit(hill, 0); al = +road; } else break; }   // bok: pokračuje tu sousední terén
      else { const d = 0.02, s2 = Math.min(s1 - 1e-6, s + d), s3 = Math.max(s0, s - d); k = lit((Z(s2, t) - Z(s3, t)) / (s2 - s3) / HSTEP * m.k, (Z(s, t + d) - Z(s, t - d)) / (2 * d) / HSTEP); al = bank && h[0] + h[1] > 0 ? ss(q / 0.25) : ss((q - T(s, t)) / 1.8); if (!bank && !m.front && (road || body(gs, gt))) al = 1; }
      const n = (j * W + i) * 4; K.data[n + 3] = 255 * al; const l = k > 0, c = look.level === 3 ? l ? [255, 255, 255] : [62, 84, 128] : l ? [255, 246, 170] : [12, 38, 16]; D.data[n] = c[0]; D.data[n + 1] = c[1]; D.data[n + 2] = c[2]; D.data[n + 3] = 255 * (l ? Math.min(0.24, k * 1.15) : Math.min(0.34, -k * 1.5)); break;
    }
  }
  return [K, D].map(d => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(d, 0, 0); return c; });
}
// Tráva podle tvaru země, s texturou v plném rozlišení.
function ground(g, m, o, S, lod, s0, s1, t0, t1) {
  const bank = s0 < 0; if (bank) s1 = 0.04;   // svah podél cesty (s malým přesahem, aby u portálu nebyla vidět spára)
  const R = lod ? 1 : 2, b = partBox(m, bank ? 'far' : 'all'), x0 = Math.floor(b[0]), y0 = Math.floor(b[1]), W = Math.ceil((b[2] - x0) * R), H = Math.ceil((b[3] - y0) * R), id = [m.rail, m.ax, m.front, m.h.join('.'), s0, t0, t1, R, look.level === 3].join();
  let sh = shapes.get(id); if (!sh) { if (shapes.size > 200) shapes.clear(); shapes.set(id, sh = shape(m, o, R, x0, y0, W, H, bank, s0, s1, t0, t1)); }   // tvar je pro stejný svah všude stejný, počítá se jen jednou
  const cv = document.createElement('canvas'), e = cv.getContext('2d'); cv.width = g.canvas.width; cv.height = g.canvas.height; e.setTransform(g.getTransform());
  const all = c => { e.fillStyle = c; e.fillRect(x0 - 2, y0 - 2, W / R + 4, H / R + 4); };
  e.drawImage(sh[0], x0, y0, W / R, H / R); e.globalCompositeOperation = 'source-atop'; meadowLayers(e, S, lod, (c, a) => { e.globalAlpha = a; all(c); }); e.globalAlpha = 1; if (s1 > 0.5 && state.map[m.iy][m.ix] === 1 && look.level < 3) all('rgba(42,72,28,.4)');
  e.drawImage(sh[1], x0, y0, W / R, H / R); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cv, 0, 0); g.restore();
}
const mound = (g, m, o, S, lod) => ground(g, m, o, S, lod, 0, 0.9, 0, 1);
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
const DEPTH = 0.09, BACK = 0.15;   // o kolik oblouk vystupuje před svah (v polích)
const blocks = (g, m, A, sA, B, sB) => { g.strokeStyle = 'rgba(50,44,34,.55)'; g.lineWidth = 0.35; g.beginPath(); for (let i = 1; i < A.length - 1; i++) { const a = at(m, sA, ...A[i]), b = at(m, sB, ...B[i]); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke(); };
function hoop(g, m, o, lod, from, to) { const DP = m.front ? DEPTH : BACK; if (!m.front) while (to > 5 && rim(o)[to][1] < Math.min(4, m.h[1])) to--;   // bližší patu oblouku zakrývá svah
    // vnější hřbet oblouku (jeho tloušťka), vidět shora i zezadu
  const R = rim(o); for (let i = from; i < to; i++) { const a = R[i], b = R[i + 1], up = 1 - Math.abs((a[0] + b[0]) / 2 - 0.5) * 1.1; poly(g, [at(m, -DP, ...a), at(m, -DP, ...b), at(m, 0.01, ...b), at(m, 0.01, ...a)], snowOn(tone(o.cap, 0.62 + 0.55 * up), m.front ? Math.max(0, 1.6 * up - 0.7) : 0.15)); }
  if (!lod) { blocks(g, m, R, -DP, R, 0.01); if (!m.front) { g.beginPath(); R.slice(from, to + 1).forEach((q, i) => { const a = at(m, -DP, ...q); i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1]); }); g.strokeStyle = 'rgba(40,34,26,.5)'; g.lineWidth = 0.5; g.stroke(); } }
}
function face(g, m, o, lod) {   // čelo oblouku z klenáků a tmavý otvor
  const f = m.ax ? 0.8 : 0.96, R = rim(o), I = arch(o); g.save(); g.translate(...at(m, -DEPTH, 0, 0).map((v, i) => v - at(m, 0, 0, 0)[i]));
  poly(g, R.map(q => at(m, 0, ...q)), tone(o.cap, f)); if (!lod) { blocks(g, m, R, 0, I, 0); for (const i of [0, 1]) { const [p, q] = i ? [R[R.length - 1], I[I.length - 1]] : [R[0], I[0]]; g.beginPath(); for (let z = 1.8; z < o.spring; z += 1.8) { const a = at(m, 0, p[0], z), b = at(m, 0, q[0], z); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke(); } }
  inside(g, m, o, lod); g.restore();
}
function paint(g, m, S, lod, part) {   // part: 'all' = hrbol a oblouk, 'earth' = jen hrbol (oblouk nakreslí 3D model), 'far' a 'near' = svah podél cesty na vzdálenější a bližší straně
  const o = m.rail ? PORTAL.rail : PORTAL.road; g.lineJoin = 'round';
  if (part === 'far') return ground(g, m, o, S, lod, -1, 0, -0.03, 0.5);
  if (part === 'near') return ground(g, m, o, S, lod, -1, 0, 0.5, 1);
  const n = arch(o).length - 1;
  if (m.front) { mound(g, m, o, S, lod); if (part === 'all') { hoop(g, m, o, lod, 1, n - 1); face(g, m, o, lod); } } else { if (part === 'all') hoop(g, m, o, lod, 1, n); mound(g, m, o, S, lod); }
}
// Svah podél cesty ve vjezdovém poli: side 0 = vzdálenější (před vozidly), side 1 = bližší (až po vozidlech, zakryje jim spodek kol).
export function drawCut(ctx, m, S, lod, side) { sprite(ctx, m, S, lod, 0, side ? 'near' : 'far'); }

// Hotové portály v malých plátnech (kreslí se každý snímek ve správném pořadí s vozidly, ale jen jako obrázek).
const cache = new Map();
export const clearPortals = () => { cache.clear(); held = 0; };
const partBox = (m, part) => { const c = at(m, part === 'far' || part === 'near' ? -0.5 : 0.5, 0.5, 0), up = Math.max(16, ...m.h); return [c[0] - 19, c[1] - up - 10, c[0] + 19, c[1] + 11]; };
export const portalBox = m => { const a = partBox(m, 'far'), b = partBox(m, 'all'); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; };
export function drawMouth(ctx, m, S, lod, gauge, model) {   // model = funkce, která nakreslí čelo ve 3D (vrací false, když to nejde)
  if (model && !lod) { sprite(ctx, m, S, lod, gauge, 'earth'); if (model(ctx, m)) return; }
  sprite(ctx, m, S, lod, gauge, 'all');
}
let held = 0;   // kolik bodů obrázky drží (hlídá paměť telefonu)
function sprite(ctx, m, S, lod, gauge, part) {
  m.gauge = gauge; S = Math.min(12, Math.max(1, S));
  const id = [look.key, m.x, m.y, m.v, m.k, m.base, m.h.join('.'), +!!lod, part, S, gauge, state.map[m.iy][m.ix]].join(); let c = cache.get(id); const b = partBox(m, part), x0 = Math.floor(b[0]), y0 = Math.floor(b[1]);
  if (!c) {
    c = document.createElement('canvas'); c.width = Math.ceil((b[2] - x0) * S); c.height = Math.ceil((b[3] - y0) * S); const g = c.getContext('2d'); g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); paint(g, m, S, lod, part);
    held += c.width * c.height; for (const [k, v] of cache) { if (held < 14e6) break; held -= v.width * v.height; cache.delete(k); } cache.set(id, c);
  }
  ctx.drawImage(c, x0, y0, c.width / S, c.height / S);
}
// Horní hrana oblouku na obrazovce (pro prosvítání a pro kontrolu tools/smoke-tunnel.js)
export const crownLine = m => rim(m.rail ? PORTAL.rail : PORTAL.road).slice(3, -3).map(([t, z]) => at(m, -(m.front ? DEPTH : BACK) / 2, t, z));
// Odvrácený portál zakrytý lesem nebo stavbou: jeho koruna jemně prosvítá, aby hráč věděl, kde tunel končí.
export function ghostMouth(ctx, m) {
  const p = crownLine(m); ctx.save(); ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(40,34,24,.2)'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.strokeStyle = 'rgba(255,246,214,.4)'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore();
}
