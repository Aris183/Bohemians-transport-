// Tvary nádražních budov (kde stojí a jak vypadají: src/nadrazi.js). Souřadnice jako v shapes.js: a = dopředu ke kolejím, l = podél nástupiště. Vše stojí uvnitř svých polí.
import { BASE, FINE } from './buf.js';
import { LAY } from './tex.js';
import { M, groundY } from './land.js';
import { make, clock } from './shapes.js';
import { sites } from '../../src/nadrazi.js';

const TRIM = '#f3ead2', IRON = '#4b5a52', WOOD = '#7a5230', GREY = '#8b8d8b', cache = new Map(), once = (k, fn) => { let m = cache.get(k); if (!m) cache.set(k, m = make(fn)); return m; };
const fac = LAY.fac;
// Zastřešené nástupiště před budovou: sloupky a šikmá střecha
function canopy(s, a, l0, l1, c, post = IRON, o = {}) {
  const y = o.y || 3.4, d = o.d || 1.9, lay = o.lay ?? LAY.sheet; s.face([[a, y + 0.35, l0], [a, y + 0.35, l1], [a + d, y, l1], [a + d, y, l0]], [0.2, 1, 0], c, lay); s.fine(() => s.face([[a, y + 0.3, l0], [a, y + 0.3, l1], [a + d, y - 0.05, l1], [a + d, y - 0.05, l0]], [-0.2, -1, 0], o.under || '#8a6a48', LAY.wood)); s.fine(() => s.rect('f', l0, l1, y - 0.22, y + 0.02, a + d - 0.04, o.edge || c));
  s.fine(() => { const n = Math.max(1, Math.round((l1 - l0) / 3.6)); for (let i = 0; i <= n; i++) { const l = l0 + 0.2 + (l1 - l0 - 0.4) * i / n; s.b.beam(a + d - 0.25, 0, l, a + d - 0.25, y, l, 0.16, post); if (o.brace !== false) for (const q of [-0.6, 0.6]) if (l + q > l0 && l + q < l1) s.b.beam(a + d - 0.25, y - 0.7, l, a + d - 0.25, y - 0.05, l + q, 0.09, post); } });
}
// Název stanice na průčelí (bez písmen, jen tabule) a lavičky
const sign = (s, l, y, a, mod, w = 3.4) => s.fine(() => { s.rect('f', l - w / 2, l + w / 2, y, y + 0.62, a, mod ? '#2f4f8f' : '#f6f1e2'); s.rect('f', l - w * 0.34, l + w * 0.34, y + 0.2, y + 0.42, a + 0.03, mod ? '#f4f4f0' : '#3a3a3e'); });
const bench = (s, a, l) => s.fine(() => { s.box(a, a + 0.45, l - 0.9, l + 0.9, 0.38, 0.48, '#8a5f3a', { bottom: true }); s.box(a, a + 0.06, l - 0.9, l + 0.9, 0.6, 0.95, '#8a5f3a'); for (const q of [-0.7, 0.7]) s.box(a + 0.05, a + 0.4, l + q - 0.05, l + q + 0.05, 0, 0.4, '#4b5a52'); });
const chimney = (s, a, l, y, h) => { s.fine(() => { s.box(a - 0.35, a + 0.35, l - 0.45, l + 0.45, y, y + h, '#9a5a44', { lay: LAY.brick }); s.box(a - 0.43, a + 0.43, l - 0.53, l + 0.53, y + h - 0.25, y + h, '#b9aa8c'); }); };
const belt = (s, a0, a1, l0, l1, y, c, h = 0.22) => s.box(a0 - 0.1, a1 + 0.1, l0 - 0.1, l1 + 0.1, y, y + h, c);
const corners = (s, a1, l0, l1, H, c) => s.fine(() => { for (const l of [l0 + 0.25, l1 - 0.25]) s.rect('f', l - 0.25, l + 0.25, 0.6, H, a1, c); });
// Stará budova: omítnutá žlutě nebo z režných cihel; po opravě nová fasáda a střecha
const look = (old, mod) => { const w = old ? (mod ? '#b9664b' : '#a8573f') : mod ? '#f2dfa6' : '#f0d077', lay = old ? LAY.brick : LAY.plaster; return { w, lay, base: mod ? '#b9b4a6' : '#9d9686', roof: mod ? '#a0492f' : '#8a4634', trim: mod ? '#fbf7ea' : TRIM }; };
const wallsOf = (s, q, a0, a1, l0, l1, H, n) => { const b = Math.max(1, Math.round((l1 - l0) / 2.6)), e = Math.max(1, Math.round((a1 - a0) / 3)), w = [fac, b, n, q.w]; s.fine(() => s.walls(a0 - 0.06, a1 + 0.06, l0 - 0.06, l1 + 0.06, 0, 0.6, q.base, { lay: LAY.stone, t: 0 })); s.walls(a0, a1, l0, l1, 0, H, q.w, { f: w, b: w, s: [fac, e, n, q.w], lay: q.lay, t: 0 }); };
const doors = (s, list, a, c) => s.fine(() => { for (const l of list) { s.rect('f', l - 0.85, l + 0.85, 0, 2.75, a, TRIM); s.rect('f', l - 0.65, l + 0.65, 0, 2.55, a + 0.03, c); s.rect('f', l - 0.5, l + 0.5, 1.2, 2.35, a + 0.06, '#5d7280'); } });

// Rakouská zastávka: přízemí, sedlová střecha, dřevěná veranda
function halt(s, old, mod) {
  const q = look(old, mod); wallsOf(s, q, -3.2, 2.8, -5, 5, 3.9, 1); s.gable(-3.2, 2.8, -5, 5, 3.9, 2.5, 'l', mod ? q.roof : '#9c4a35', q.w, { wt: 0, wl: q.lay }); doors(s, [0], 2.8, mod ? '#2f6fa8' : '#5e3d26'); canopy(s, 2.8, -3.4, 3.4, mod ? '#a9c4cc' : '#8a5f3f', mod ? '#8f979b' : WOOD, { y: 2.95, lay: mod ? LAY.plain : LAY.wood });
  chimney(s, -1.6, 2.6, 4.6, 2.3); for (const l of [-4.1, 4.1]) bench(s, 2.9, l); sign(s, 0, 3.5, 2.8, mod, 2.6); for (const k of [-1, 1]) s.fine(() => s.disc(k < 0 ? 'q' : 'r', -0.2, 5, 0.45, k * 5, '#5d7280'));
}
// Rakouská stanice: patrová budova se štítem uprostřed; big = navíc dvě přízemní křídla
function imperial(s, old, mod, big) {
  const q = look(old, mod), H = 7.6, L = 10.8, dr = mod ? '#2f6fa8' : '#5e3d26'; wallsOf(s, q, -4.4, 3, -L, L, H, 2); s.gable(-4.4, 3, -L, L, H, 2.9, 'l', q.roof, q.w, { wt: 0, wl: q.lay });
  wallsOf(s, q, -5, 3.6, -3.9, 3.9, H + 1, 2); s.gable(-5, 3.6, -3.9, 3.9, H + 1, 2.6, 'a', q.roof, q.w, { wt: 0, wl: q.lay, ov: 0.3 }); s.fine(() => { belt(s, -4.4, 3, -L, L, 4, q.trim); belt(s, -5, 3.6, -3.9, 3.9, 4.1, q.trim); s.box(3.6, 3.72, -4, 4, H + 0.8, H + 1.1, q.trim); s.box(-5.12, -5, -4, 4, H + 0.8, H + 1.1, q.trim); }); corners(s, 3.6, -3.9, 3.9, H + 0.8, q.trim);
  doors(s, [-2.4, 0, 2.4], 3.6, dr); for (const l of [-7.4, 7.4]) doors(s, [l], 3, dr); s.fine(() => { s.disc('f', 0, H + 1.9, 0.72, 3.6, '#f7f3e4', 12); s.rect('f', -0.05, 0.05, H + 1.9, H + 2.45, 3.66, '#2c2a28'); s.rect('f', 0, 0.4, H + 1.86, H + 1.95, 3.66, '#2c2a28'); });
  canopy(s, 3.6, -3.9, 3.9, mod ? '#a9c4cc' : '#6f7a72', mod ? '#8f979b' : IRON, { lay: mod ? LAY.plain : LAY.sheet, d: 1.8 }); for (const k of [-1, 1]) canopy(s, 3, k < 0 ? -L : 3.95, k < 0 ? -3.95 : L, mod ? '#a9c4cc' : '#6f7a72', mod ? '#8f979b' : IRON, { lay: mod ? LAY.plain : LAY.sheet, d: 2.4 });
  sign(s, 0, 4.35, 3.72, mod); for (const l of [-8.4, -5, 5, 8.4]) { chimney(s, -1.8, l, H + 1.6, 2.2); } for (const l of [-9.6, -5.4, 5.4, 9.6]) bench(s, 3.1, l);
  if (big) for (const k of [-1, 1]) { const l0 = k < 0 ? -21.5 : L, l1 = k < 0 ? -L : 21.5; wallsOf(s, q, -3.8, 2.4, l0, l1, 4.2, 1); s.gable(-3.8, 2.4, l0, l1, 4.2, 2.2, 'l', q.roof, q.w, { wt: 0, wl: q.lay }); doors(s, [(l0 + l1) / 2], 2.4, dr); chimney(s, -1.4, (l0 + l1) / 2 + 2.5, 5.2, 1.9); for (const d of [-3, 3]) bench(s, 2.5, (l0 + l1) / 2 + d); }
}
// První republika: vysoká hala s plochou střechou, nižší křídla, dlouhá rovná stříška
function republic(s, mod, w) {
  const c = mod ? '#f4efe0' : '#e9dfc6', d = mod ? '#2f6fa8' : '#4b5a63', L = w > 2 ? 21.5 : w > 1 ? 11.4 : 5.3, h = w > 1 ? 4.3 : 3.5;
  const wing = (l0, l1, H, n) => { const b = Math.round((l1 - l0) / 2.5); s.walls(-4.4, 2.6, l0, l1, 0, 0.5, '#8f8a7e', { lay: LAY.concrete, t: 0 }); s.walls(-4.4, 2.6, l0, l1, 0.5, H, c, { f: [fac, b, n, c], b: [fac, b, n, c], s: [fac, 2, n, c], top: GREY, t: 0 }); s.fine(() => belt(s, -4.4, 2.6, l0, l1, H - 0.05, '#cfc7b2', 0.3)); };
  if (w === 1) wing(-L, L, 3.9, 1); else { wing(-L, -4.6, w > 2 ? 7 : 6.9, 2); wing(4.6, L, h, 1); s.walls(-5, 3.4, -4.6, 4.6, 0, 9, c, { top: GREY, t: 0 }); s.fine(() => belt(s, -5, 3.4, -4.6, 4.6, 8.95, '#cfc7b2', 0.35));
    for (const k of [-3.1, -1.05, 1.05, 3.1]) { s.rect('f', k - 0.75, k + 0.75, 3.9, 8.1, 3.4, '#5d7280'); s.rect('b', k - 0.75, k + 0.75, 1.2, 8.1, -5, '#5d7280'); s.fine(() => { for (const y of [5.3, 6.7]) s.rect('f', k - 0.75, k + 0.75, y, y + 0.09, 3.43, '#e8e4d8'); s.rect('f', k - 0.04, k + 0.04, 3.9, 8.1, 3.43, '#e8e4d8'); }); } clock(s, 1, 3.4, 4.6, 4.62, 6.6, 0.01); s.fine(() => { s.disc('r', 1.2, 7.4, 0.85, 4.6, '#f7f3e4', 12); s.rect('r', 1.15, 1.25, 7.4, 8, 4.66, '#2c2a28'); s.rect('r', 1.2, 1.65, 7.35, 7.45, 4.66, '#2c2a28'); }); }
  const a = w > 1 ? 3.4 : 2.6, M0 = w > 1 ? 4.6 : L; doors(s, w > 1 ? [-2.4, 0, 2.4] : [0], a, d); s.box(a - (w > 1 ? 0.8 : 0), 5.7, -L + 0.2, L - 0.2, 3.1, 3.38, mod ? '#dfe5e6' : '#d9d2be', { bottom: true }); s.fine(() => { const n = Math.round(L / 2.2); for (let i = 0; i <= n; i++) s.b.beam(5.3, 0, -L + 0.6 + (2 * L - 1.2) * i / n, 5.3, 3.1, -L + 0.6 + (2 * L - 1.2) * i / n, 0.2, d); });
  sign(s, 0, 3.42, 5.55, mod, Math.min(4, M0)); for (const l of w > 1 ? [-8, 7, 9.6] : [-3, 3]) bench(s, 2.7, l);
}
// Socialistická: sklo a beton, obložené patro, přesahující deska střechy
function concrete(s, mod, w) {
  const c = mod ? '#eef0ec' : '#cfcbbf', d = mod ? '#2f6fa8' : '#5f8a9b', L = w > 2 ? 21.5 : 11, pan = LAY.pan, n = Math.round(L * 2 / 2.9); s.walls(-4.6, 2.8, -L, L, 0, 3.3, '#a8a59a', { f: [LAY.shop, n, 1], b: [LAY.shop, n, 1], s: [pan, 2, 1], t: 0 });
  s.walls(-4.8, 3.2, -L, w > 2 ? 9 : 4.2, 3.3, 6.5, c, { f: [pan, Math.round((L + (w > 2 ? 9 : 4.2)) / 2.9), 1, c], b: [pan, Math.round((L + 4) / 2.9), 1, c], s: [pan, 2, 1, c], top: '#77797a', t: 0 }); s.box(-5, 5.7, -L - 0.2, L + 0.2, 3.3, 3.62, mod ? '#dfe5e6' : '#b9b6ac', { bottom: true }); s.rect('f', -L, w > 2 ? 9 : 4.2, 3.7, 4.3, 3.2, d); s.rect('f', -L, w > 2 ? 9 : 4.2, 6.1, 6.5, 3.2, d);
  s.fine(() => { const k = Math.round(L / 2.4); for (let i = 0; i <= k; i++) s.b.beam(5.3, 0, -L + 0.5 + (2 * L - 1) * i / k, 5.3, 3.3, -L + 0.5 + (2 * L - 1) * i / k, 0.22, '#d8d5cb'); s.box(-3.4, -0.6, -3, 0.5, 6.5, 7.7, '#a5a299'); s.b.beam(1, 3.6, L - 2, 1, 7.6, L - 2, 0.2, '#8f979b'); s.box(0.3, 1.7, L - 2.15, L - 1.85, 6.4, 7.6, '#f4f2ea'); s.disc('r', 1, 7, 0.5, L - 1.85, '#fdfcf6', 12); s.rect('r', 0.96, 1.04, 7, 7.38, L - 1.79, '#2c2a28'); s.rect('r', 1, 1.3, 6.97, 7.04, L - 1.79, '#2c2a28'); });
  doors(s, [-1.2, 1.2], 2.8, '#4f5a5c'); sign(s, 0, 4.6, 3.24, mod, 4.4); for (const l of [-8, -5, 6, 9]) bench(s, 2.9, l);
}
// Malá zastávka: plechová čekárna, po roce 1991 prosklená
function shelter(s, mod) {
  const c = mod ? '#dfe5e6' : '#7f9a86', r = mod ? '#5f6a70' : '#6f8576'; if (mod) { s.box(1.2, 1.3, -3, 3, 0.35, 2.4, '#a9c4cc'); for (const l of [-3, 2.94]) s.box(1.2, 3.2, l, l + 0.06, 0.35, 2.4, '#a9c4cc'); } else { s.walls(1.2, 1.4, -3, 3, 0, 2.5, c, { lay: LAY.sheet, t: 0 }); for (const l of [-3, 2.85]) s.walls(1.2, 3.5, l, l + 0.15, 0, 2.5, c, { lay: LAY.sheet, t: 0 }); s.walls(3.35, 3.5, -3, -1.1, 0, 2.5, c, { lay: LAY.sheet, t: 0 }); }
  s.face([[1, 2.45, -3.3], [1, 2.45, 3.3], [3.9, 2.8, 3.3], [3.9, 2.8, -3.3]], [0, 1, 0], r, LAY.sheet); s.face([[1, 2.4, -3.3], [1, 2.4, 3.3], [3.9, 2.75, 3.3], [3.9, 2.75, -3.3]], [0, -1, 0], r, LAY.sheet); s.rect('f', -3.3, 3.3, 2.62, 2.85, 3.86, mod ? '#2f6fa8' : '#d8d5cb'); s.fine(() => { for (const l of [-2.9, 2.9]) s.b.beam(3.4, 0, l, 3.4, 2.7, l, 0.1, mod ? '#5f6a70' : '#5b6b60'); }); bench(s, 1.5, 0.6);
  s.fine(() => { for (const l of [-4.4, 4.4]) s.b.beam(3, 0, l, 3, 2.6, l, 0.1, '#8f979b'); s.b.beam(3, 2.3, -4.4, 3, 2.3, 4.4, 0.04, '#8f979b'); }); s.box(2.9, 3.05, 3.5, 5.3, 1.9, 2.5, mod ? '#2f4f8f' : '#f6f1e2');
}
// Skladiště: dřevěná bouda na rampě, velká střecha přes okraj
function store(s) {
  s.box(-4, 4.6, -5, 5, 0, 1.05, '#9d9686', { lay: LAY.stone, topLay: LAY.concrete }); s.walls(-3.6, 2.4, -4.6, 4.6, 1.05, 4.4, '#7a573c', { lay: LAY.wood, t: 0 }); s.gable(-3.6, 2.4, -4.6, 4.6, 4.4, 1.9, 'l', '#6b5a4a', '#7a573c', { wt: 0, wl: LAY.wood, ov: 1.5, og: 0.5 });
  for (const l of [-2.2, 2.2]) { s.fine(() => { s.rect('f', l - 1.1, l + 1.1, 1.05, 3.6, 2.4, '#4f3724'); s.b.beam(2.48, 1.2, l - 1, 2.48, 3.5, l + 1, 0.12, '#8a6a48'); s.rect('f', l - 1.3, l + 1.3, 3.6, 3.72, 2.5, '#3a3a3e'); }); }
  s.fine(() => { for (const [a, l, c] of [[3.2, -3.8, '#8a6a48'], [3.4, 0, '#a07a4c'], [3, 0.9, '#6f5a3c']]) s.box(a - 0.4, a + 0.4, l - 0.4, l + 0.4, 1.05, 1.8, c, { lay: LAY.wood }); });
}
// Vodárna: kamenný spodek, dřevěný nebo zděný nádržový vršek, vedle vodní jeřáb
function tower(s, old) {
  const w = old ? '#a8573f' : '#f0d077', lay = old ? LAY.brick : LAY.plaster; s.lathe(-1, 0, [[3.1, 0], [3, 0.8]], 8, '#9d9686', { lay: LAY.stone }); s.lathe(-1, 0, [[2.8, 0.8], [2.6, 6.4]], 8, w, { lay }); s.lathe(-1, 0, [[2.6, 6.4], [3.4, 7]], 8, '#7a5230', { lay: LAY.wood }); s.lathe(-1, 0, [[3.4, 7], [3.4, 9.4]], 8, '#7a573c', { lay: LAY.wood }); s.lathe(-1, 0, [[3.8, 9.3], [0.02, 11.6]], 8, '#5b5e62', { lay: LAY.roof });
  s.rect('f', -0.6, 0.6, 0.1, 2.4, 1.72, '#5e3d26'); s.fine(() => { for (const y of [3.4, 5]) s.win('f', 0, y, 0.7, 1, 1.56); s.lathe(4.2, 3.4, [[0.28, 0], [0.2, 3.4]], 6, '#3f5a4a', { lay: 0 }); s.b.beam(4.2, 3.4, 3.4, 5.8, 3.5, 3.4, 0.24, '#3f5a4a'); s.b.beam(5.75, 3.5, 3.4, 5.75, 2.5, 3.4, 0.2, '#2c2f31'); s.box(3.9, 4.5, 3.1, 3.7, 0, 0.3, '#9d9686'); });
}
export const nadModel = o => once(o.w > 1 || o.style !== 'soc' ? o.key : 'bouda' + (o.mod ? 'm' : ''), s => o.style === 'rak' ? o.w === 1 ? halt(s, o.old, o.mod) : imperial(s, o.old, o.mod, o.w > 2) : o.style === 'rep' ? republic(s, o.mod, o.w) : o.w === 1 ? shelter(s, o.mod) : concrete(s, o.mod, o.w));
// Budovy, jejichž první pole leží v bloku
export function stationHouses(b, x0, y0, x1, y1) {
  for (const o of sites) {
    if (o.x0 < x0 || o.y0 < y0 || o.x0 >= x1 || o.y0 >= y1) continue; const g = groundY(o.x0 + 0.5, o.y0 + 0.5), ang = o.yx ? (o.side > 0 ? Math.PI : 0) : o.side > 0 ? -Math.PI / 2 : Math.PI / 2, c = Math.cos(ang), n = Math.sin(ang);
    b.sec = BASE; for (const [x, y] of o.tiles) b.box(x * M + 0.02, (x + 1) * M - 0.02, g - 0.02, g + 0.07, y * M + 0.02, (y + 1) * M - 0.02, o.mod ? '#a9a59c' : '#b3a78e', { noSide: true, topLay: o.mod ? LAY.concrete : LAY.gravel });
    b.model(nadModel(o), o.x * M, g, o.y * M, ang, null); for (const p of o.parts) b.model(p.kind === 'sklad' ? once('sklad', store) : once('vez' + o.old, s => tower(s, o.old)), p.x * M, g, p.y * M, ang, null);
    b.sec = FINE; for (const k of [-1, 1]) { const a = 4.9, l = k * (o.w * 6 - 0.45), X = o.x * M + a * c - l * n, Z = o.y * M + a * n + l * c; b.beam(X, g, Z, X, g + 3.8, Z, 0.12, '#4b5a52'); b.box(X - 0.22, X + 0.22, g + 3.8, g + 4.2, Z - 0.22, Z + 0.22, '#f4ecd0', { bottom: true }); } b.sec = BASE;   // lampy na krajích
  }
}
