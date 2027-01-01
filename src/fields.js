// Políčka a pastviny kolem farem. Jen vzhled: rozvržení se počítá z polohy farmy a mapy, nic se neukládá a na pravidla hry to nemá vliv.
// Hráč na poli normálně staví; zastavěná dlaždice prostě zmizí (fieldAt() pro ni vrátí 0).
// Kreslí se do mezipaměti podkladu: paintFields() volá groundart.js, dobytek (herd) renderer.js spolu se stromy.
// Na čem to závisí: rozvržení a zastavěnost jsou v chunkSig(), vzhled plodiny podle měsíce v cropStage() (mění se postupně).
import { wallAt } from './zones.js';
import { N, NY, TW, TH, T, B, SIZE, HSTEP } from './config.js';
import { state } from './state.js';
import { hash, makeRng } from './generation.js';
import { rawCorners } from './world.js';
import { look, snowVeil } from './seasons.js';

const HW = TW / 2, HH = TH / 2, R = 4, inM = (x, y) => x >= 0 && y >= 0 && x < N && y < NY;   // R = jak daleko od farmy pole sahají

// ---------- rozvržení ----------
// Čtyři pruhy kolem farmy se rozdělí na lány přes několik dlaždic. kind: druh pole, ax: směr řádků (0 = podél x, 1 = podél y), v: obměna.
let fields = [], grid = new Uint16Array(0), sigOf = null, farmsOf = null, farmsN = -1;
function split(r, rnd, out) {
  const [x, y, w, h] = r, long = Math.max(w, h);
  if (w * h <= 12 || (w * h <= 16 && rnd() < 0.6)) { out.push(r); return; }
  const c = long > 5 ? 3 + Math.floor(rnd() * (long - 5)) : 2;
  if (w >= h) { split([x, y, c, h], rnd, out); split([x + c, y, w - c, h], rnd, out); } else { split([x, y, w, c], rnd, out); split([x, y + c, w, h - c], rnd, out); }
}
function layout() {
  const farms = state.inds.farm || [];
  if (sigOf === state.map && farmsOf === farms && farmsN === farms.length) return;
  sigOf = state.map; farmsOf = farms; farmsN = farms.length; fields = [null]; grid = new Uint16Array(N * NY); const s = SIZE[B.FARM];
  farms.forEach(f => {
    const rnd = makeRng(f.x * 7919 + f.y * 104729 + 5), list = [], near = r => Math.abs(r[0] + r[2] / 2 - s / 2) + Math.abs(r[1] + r[3] / 2 - s / 2);
    [[-R, -R, R + s - 1, R], [s, -R, R, R + s - 1], [1, s, R + s - 1, R], [-R, 1, R, R + s - 1]].forEach(r => split(r, rnd, list));
    // velikost bez vody a okraje mapy (podle staveb a lesa ne: rozvržení se nesmí během hry měnit)
    const size = r => { let n = 0; for (let j = 0; j < r[3]; j++) for (let i = 0; i < r[2]; i++) { const x = f.x + r[0] + i, y = f.y + r[1] + j; if (inM(x, y) && state.map[y][x] !== T.WATER) n++; } return n; };
    const free = list.map(r => ({ r, n: size(r), q: rnd() })).filter(o => o.n > 1), take = kind => ({ kind, v: Math.floor(rnd() * 4) });
    // pastviny dostanou větší lány blízko statku, ale ne sousední: krávy a (většinou) ovce
    const past = free.filter(o => o.n >= 6).sort((a, b) => near(a.r) - a.q - near(b.r) + b.q), cow = past[0], far = cow && past.slice(1).sort((a, b) => dist(b.r, cow.r) - dist(a.r, cow.r))[0];
    if (cow) cow.f = take('cow'); if (far && free.length > 4) far.f = take('sheep');
    const crops = ['wheat', 'beet', 'hay', 'barley', 'potato', 'wheat', 'plough', 'hay', 'wheat', 'beet', 'barley', 'potato']; let k = 0;
    free.sort((a, b) => a.q - b.q).forEach(o => {
      if (!o.f) o.f = take(crops[k++ % crops.length]);
      const id = fields.length; fields.push({ kind: o.f.kind, v: o.f.v, ax: o.r[2] >= o.r[3] ? 0 : 1, id });
      for (let j = 0; j < o.r[3]; j++) for (let i = 0; i < o.r[2]; i++) {
        const a = o.r[0] + i, b = o.r[1] + j, x = f.x + a, y = f.y + b, corner = (a === -R || a === s + R - 1) && (b === -R || b === s + R - 1);
        if (inM(x, y) && !grid[y * N + x] && !(corner && rnd() < 0.6)) grid[y * N + x] = id;   // rohy celého kraje se někdy vynechají, ať není čtvercový
      }
    });
  });
}
const dist = (a, b) => Math.hypot(a[0] + a[2] / 2 - b[0] - b[2] / 2, a[1] + a[3] / 2 - b[1] - b[3] / 2);
let young = new Set(), youngOf = null, youngN = -1;
// Volá se na začátku snímku: přepočítá rozvržení jen pro jinou mapu nebo jiný počet farem.
export function syncFields() {
  layout();
  if (youngOf !== state.regrow || youngN !== state.regrow.length) { youngOf = state.regrow; youngN = youngOf.length; young = new Set(youngOf.map(r => r.y * N + r.x)); }
}
const wet = (x, y) => inM(x, y) && state.map[y][x] === T.WATER;
function free(x, y) {   // volná tráva, rovná nebo mírný svah, ne na břehu
  if (state.map[y][x] !== T.GRASS || wallAt(x, y) || state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.bridge[y][x] || state.tunnel[y][x] || young.has(y * N + x)) return false;
  const c = rawCorners(x, y); return Math.max(...c) - Math.min(...c) <= 1 && !wet(x - 1, y) && !wet(x + 1, y) && !wet(x, y - 1) && !wet(x, y + 1);
}
// Pro krajinu 3D světa (countryside.js): číslo pole bez ohledu na zastavění, popis pole a zda je dlaždice volná.
export const fieldRaw = (x, y) => grid[y * N + x], fieldInfo = id => fields[id], freeField = free;
const same = (x, y, id) => inM(x, y) && grid[y * N + x] === id && free(x, y);
// Číslo pole na dlaždici, 0 = žádné. Osamocená dlaždice (zbytek po stavbě) už pole není.
export function fieldAt(x, y) {
  const id = grid[y * N + x]; if (!id || !free(x, y)) return 0;
  return same(x - 1, y, id) || same(x + 1, y, id) || same(x, y - 1, id) || same(x, y + 1, id) ? id : 0;
}
const isPasture = f => f.kind === 'cow' || f.kind === 'sheep';
export const isCrop = (x, y) => { const id = fieldAt(x, y); return !!id && !isPasture(fields[id]); };   // na oranici ani v obilí nerostou luční květiny

// ---------- rok na poli ----------
// Vzhled podle měsíce (leden = první znak): o oranice, s vzešlé řádky, g zelené, y zlaté, p posečené s panáky, t strniště, l řádky listů, m posekaná louka s kopkami.
export const YEAR = { wheat: 'ssgggyyptoos', barley: 'ooosggyyptoo', beet: 'ooossllllooo', potato: 'oooosllllooo', hay: 'gggggmggmggg', plough: 'oooooooooooo' };
const stage = f => isPasture(f) ? 'g' : YEAR[f.kind][Math.floor(state.day % 360 / 30)];
export const cropStage = id => stage(fields[id]).charCodeAt(0);

// ---------- textury (2 × 2 dlaždice, opakují se; souřadnice v dlaždicích) ----------
const P = 2, sets = new Map();
function rows(g, r, n, cols, w, jit) {   // n řádků na dlaždici podél x
  for (let i = 0; i < n * P; i++) { const y = (i + 0.5) / n; for (let x = 0; x < P; x += 0.1) { g.fillStyle = cols[r() * cols.length | 0]; g.fillRect(x, y - w / 2 + (r() - 0.5) * jit, 0.12, w); } }
}
function flecks(g, r, n, cols, a, b) { for (let i = 0; i < n; i++) { g.fillStyle = cols[r() * cols.length | 0]; g.fillRect(r() * P, r() * P, a * (0.5 + r()), b); } }
function wheels(g, c) { for (let y = 0.5; y < P; y++) { g.fillStyle = c; g.fillRect(0, y - 0.075, P, 0.035); g.fillRect(0, y + 0.075, P, 0.035); } }   // koleje po voze
const TEX = {
  o(g, r) { fillAll(g, '#80634a'); for (let i = 0; i < 8 * P; i++) { g.fillStyle = 'rgba(52,34,22,.42)'; g.fillRect(0, i / 8, P, 0.05); g.fillStyle = 'rgba(178,142,106,.34)'; g.fillRect(0, i / 8 + 0.06, P, 0.03); } flecks(g, r, 420, ['#6b513b', '#94765a', '#5c4431', '#a08264'], 0.04, 0.02); },
  s(g, r) { fillAll(g, '#86694c'); flecks(g, r, 300, ['#735840', '#987a5b'], 0.05, 0.02); rows(g, r, 8, ['#6f9a45', '#7fab50', '#648d3e'], 0.05, 0.012); },
  g(g, r) { fillAll(g, '#7ba346'); for (let i = 0; i < 10 * P; i++) { g.fillStyle = i % 2 ? 'rgba(46,84,24,.2)' : 'rgba(188,212,110,.16)'; g.fillRect(0, i / 10, P, 0.05); } flecks(g, r, 900, ['#6b953b', '#8bb353', '#97bd5e', '#5f8834'], 0.07, 0.018); wheels(g, 'rgba(58,74,26,.5)'); },
  y(g, r) { fillAll(g, '#d3ab4a'); for (let i = 0; i < 10 * P; i++) { g.fillStyle = i % 2 ? 'rgba(130,88,24,.2)' : 'rgba(250,226,140,.2)'; g.fillRect(0, i / 10, P, 0.05); } flecks(g, r, 1000, ['#e3c065', '#c1973a', '#efd382', '#b38832'], 0.07, 0.018); wheels(g, 'rgba(112,78,28,.45)'); },
  t(g, r) { fillAll(g, '#c2a56a'); rows(g, r, 9, ['#dcc58b', '#d2b97c', '#e6d29c'], 0.045, 0.012); flecks(g, r, 260, ['#a58a56', '#8d7450', '#e8d7a4'], 0.05, 0.02); },
  l(g, r) { fillAll(g, '#75593f'); flecks(g, r, 200, ['#624a34', '#8a6c4e'], 0.05, 0.02); tufts(g, r, 9, ['#3f7a2f', '#55923c', '#6aa84a', '#4a8636'], 0.04); },
  q(g, r) { fillAll(g, '#6c523a'); for (let i = 0; i < 7 * P; i++) { g.fillStyle = 'rgba(40,26,16,.4)'; g.fillRect(0, i / 7, P, 0.04); } tufts(g, r, 7, ['#4c7236', '#5d8541', '#3f632d'], 0.056); for (let i = 0; i < 80; i++) dot(g, r() * P, (Math.floor(r() * 7 * P) + 0.5) / 7 + (r() - 0.5) * 0.06, 0.013, '#efe9f2'); },
  h(g, r) { fillAll(g, '#85ae4c'); flecks(g, r, 900, ['#78a142', '#96bd5b', '#a6c868', '#6f983c'], 0.05, 0.022); for (let i = 0; i < 90; i++) dot(g, r() * P, r() * P, 0.014, ['#f1e27a', '#f6f3e6', '#d9b5d8'][i % 3]); },
  m(g, r) { fillAll(g, '#a3b862'); for (let i = 0; i < 4 * P; i++) { g.fillStyle = i % 2 ? '#aebf6c' : '#99b05a'; g.fillRect(0, i / 4, P, 0.25); g.fillStyle = 'rgba(214,204,134,.6)'; g.fillRect(0, i / 4 + 0.1, P, 0.05); } flecks(g, r, 420, ['#c9c784', '#8fa851', '#d6d093'], 0.05, 0.018); },
};
function fillAll(g, c) { g.fillStyle = c; g.fillRect(0, 0, P, P); }
function dot(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }
function tufts(g, r, n, cols, s) { for (let i = 0; i < n * P; i++) for (let x = 0; x < P; x += 1 / (n + 1)) { const X = x + r() * 0.03, Y = (i + 0.5) / n + (r() - 0.5) * 0.02; dot(g, X + 0.012, Y + 0.02, s, 'rgba(24,18,8,.35)'); dot(g, X, Y, s * (0.8 + r() * 0.4), cols[r() * cols.length | 0]); dot(g, X - 0.014, Y - 0.014, s * 0.4, 'rgba(210,236,150,.35)'); } }
function set(S) { let s = sets.get(S); if (!s) { if (sets.size > 2) sets.delete(sets.keys().next().value); sets.set(S, s = {}); } return s; }
function texture(g, name, S, ax) {
  const s = set(S), k = name + ax; if (s[k]) return s[k];
  const w = Math.round(P * Math.max(12, Math.min(110, 20 * S))); let cv = s['c' + name];
  if (!cv) { cv = s['c' + name] = document.createElement('canvas'); cv.width = cv.height = w; const t = cv.getContext('2d'); t.setTransform(w / P, 0, 0, w / P, 0, 0); TEX[name](t, makeRng(name.charCodeAt(0) * 31)); }
  const p = g.createPattern(cv, 'repeat'), m = ax ? new DOMMatrix([0, P / w, P / w, 0, 0, 0]) : new DOMMatrix().scale(P / w); p.setTransform(m); return (s[k] = p);
}

// ---------- kreslení do podkladu ----------
const HIGH = { g: 0.9, y: 1.4, l: 0.6 };   // o kolik pixelů mapy porost převyšuje zem
const clip = (pts, f) => { const o = []; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], a = f(p), b = f(q); if (a >= 0) o.push(p); if (a * b < 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return o; };
export const at = (x, y, c, u, v) => {   // bod dlaždice (0–1) na povrchu terénu, stejné dva trojúhelníky jako textura
  const z = c[0] + c[2] === c[1] + c[3] ? c[0] + u * (c[1] - c[0]) + v * (c[3] - c[0]) : v <= u ? c[0] + u * (c[1] - c[0]) + v * (c[2] - c[1]) : c[0] + v * (c[3] - c[0]) + u * (c[2] - c[3]);
  return [(x + u - y - v) * HW, (x + u + y + v) * HH - z * HSTEP];
};
const quad = (g, a, b, h, col) => { g.beginPath(); g.moveTo(a[0], a[1] - h); g.lineTo(b[0], b[1] - h); g.lineTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.closePath(); g.fillStyle = col; g.fill(); };
// Stébla na kraji lánu: světlé a tmavé čárky, které okraj trochu roztřepí
function stalks(g, a, b, h, st) {
  g.lineWidth = 0.22; for (const [k, c] of (st === 'y' ? ['#e6c878', '#7a5820'] : ['#93b85a', '#3a571e']).entries()) { g.strokeStyle = c; g.beginPath(); for (let i = k * 0.5; i < 26; i++) { const t = i / 26, q = hash(a[0] + i, a[1] + k), X = a[0] + (b[0] - a[0]) * t, Y = a[1] + (b[1] - a[1]) * t; g.moveTo(X, Y - (k ? 0 : h * 0.35)); g.lineTo(X + (q - 0.5) * 0.4, Y - h * (k ? 0.75 : 0.9) - q * (k ? 0 : 0.6)); } g.stroke(); }
}
export function paintFields(g, S, each, lod) {
  const list = []; each((x, y) => { const id = fieldAt(x, y); if (id) list.push([x, y, id]); }); if (!list.length) return;
  g.save();
  for (const [x, y, id] of list) {
    const f = fields[id], st = stage(f), past = isPasture(f), c = rawCorners(x, y), e = [same(x - 1, y, id), same(x + 1, y, id), same(x, y - 1, id), same(x, y + 1, id)], m = 0.07, o = 0.012;
    const u0 = e[0] ? -o : m, u1 = e[1] ? 1 + o : 1 - m, v0 = e[2] ? -o : m, v1 = e[3] ? 1 + o : 1 - m, box = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    if (!past) {
      const h = lod ? 0 : f.kind === 'hay' ? 0 : HIGH[st] || 0, tex = texture(g, f.kind === 'hay' && st === 'g' ? 'h' : st === 'p' ? 't' : st === 'l' && f.kind === 'potato' ? 'q' : st, S, f.ax);
      const flat = c[0] + c[2] === c[1] + c[3], X = (x - y) * HW, Y = (x + y) * HH - c[0] * HSTEP - h, part = (pts, ux, vx, ox, oy) => {   // rovina: svislé posuny podél u a v
        if (pts.length < 3) return; g.save(); g.transform(HW, HH - ux * HSTEP, -HW, HH - vx * HSTEP, X + ox, Y + oy); g.translate(-x, -y); g.beginPath(); pts.forEach(p => g.lineTo(x + p[0], y + p[1])); g.closePath(); g.fillStyle = tex; g.fill(); g.restore(); };
      if (flat) part(box, c[1] - c[0], c[3] - c[0], 0, 0);
      else { part(clip(box, p => p[0] - p[1] + o), c[1] - c[0], c[2] - c[1], 0, 0); part(clip(box, p => p[1] - p[0]), c[2] - c[3], c[3] - c[0], 0, 0); }
      const k = 0.1 * (c[1] + c[2] - c[0] - c[3]) - 0.065 * (c[2] + c[3] - c[0] - c[1]), Q = (u, v) => { const p = at(x, y, c, u, v); return [p[0], p[1] - h]; };
      if (k) { g.beginPath(); box.forEach(p => g.lineTo(...Q(...p))); g.closePath(); g.fillStyle = k > 0 ? 'rgba(255,246,190,' + Math.min(0.24, k * 0.75).toFixed(3) + ')' : 'rgba(20,24,16,' + Math.min(0.32, -k).toFixed(3) + ')'; g.fill(); }   // osvětlení svahu jako u louky
      if (look.level) { g.beginPath(); box.forEach(p => g.lineTo(...Q(...p))); g.closePath(); g.fillStyle = snowVeil(0.8); g.fill(); }   // sníh; brázdy pod ním prosvítají
      const P2 = (u, v) => at(x, y, c, Math.max(0, Math.min(1, u)), Math.max(0, Math.min(1, v)));
      if (h) { const [cl, cr] = st === 'y' ? ['#a87d30', '#8a6526'] : ['#55792d', '#456425']; if (!e[3]) quad(g, P2(u0, v1), P2(u1, v1), h, cl); if (!e[1]) quad(g, P2(u1, v1), P2(u1, v0), h, cr); if (!lod && st !== 'l') { if (!e[3]) stalks(g, P2(u0, v1), P2(u1, v1), h, st); if (!e[1]) stalks(g, P2(u1, v1), P2(u1, v0), h, st); } }   // okraj porostu
      if (!lod && (st === 'p' || st === 'm')) for (let i = 0; i < 4; i++) { const a = 0.27 + 0.46 * (i & 1), b = 0.27 + 0.46 * (i >> 1); if (st === 'm' && (i + x + y) & 1) continue; const p = P2(a + (hash(x + i, y) - 0.5) * 0.12, b + (hash(x, y + i) - 0.5) * 0.12); stook(g, p[0], p[1], st === 'm'); }
    } else if (look.level < 3) {
      g.beginPath(); box.forEach(p => g.lineTo(...at(x, y, c, Math.max(0, Math.min(1, p[0])), Math.max(0, Math.min(1, p[1]))))); g.closePath(); g.fillStyle = 'rgba(166,196,92,.26)'; g.fill();   // spasená tráva
      if (!lod) for (let i = 0; i < 2; i++) { const p = at(x, y, c, 0.25 + hash(x * 5 + i, y) * 0.5, 0.25 + hash(x, y * 5 + i) * 0.5); g.fillStyle = 'rgba(130,104,66,.2)'; g.beginPath(); g.ellipse(p[0], p[1], 3 + i, 1.5, 0, 0, 6.2832); g.fill(); }   // vyšlapaná místa
    }
    if (past) fence(g, x, y, c, e, lod, f, id);
  }
  g.restore();
}
// Panák ze snopů (nebo kopka sena) asi 1,8 m vysoký
function stook(g, x, y, hay) {
  const r = hay ? 1.9 : 1.35, h = hay ? 2.6 : 3; g.fillStyle = 'rgba(30,34,12,.26)'; g.beginPath(); g.ellipse(x + 1.3, y + 0.1, r * 1.25, r * 0.5, 0, 0, 6.2832); g.fill();
  const body = (k, c) => { g.beginPath(); g.moveTo(x - r * k, y); g.quadraticCurveTo(x - r * (hay ? 0.95 : 0.3) * k, y - h * 0.75, x, y - h); g.quadraticCurveTo(x + r * (hay ? 0.95 : 0.3), y - h * 0.75, x + r, y); g.quadraticCurveTo(x, y + r * 0.55, x - r * k, y); g.fillStyle = c; g.fill(); };
  body(1, hay ? '#c3b764' : '#dcb95c'); g.beginPath(); g.moveTo(x + r * 0.15, y + r * 0.27); g.lineTo(x, y - h); g.quadraticCurveTo(x + r * (hay ? 0.95 : 0.3), y - h * 0.75, x + r, y); g.closePath(); g.fillStyle = hay ? '#96914a' : '#b18a3a'; g.fill();
}
// Dřevěná ohrada kolem pastviny: kůly po 3 m a dvě břevna, u statku vrata
function fence(g, x, y, c, e, lod, f, id) {
  const m = 0.07, H = 2.1, side = (a, b, on) => {
    if (on) return; const p = t => at(x, y, c, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t), n = 4;
    g.lineCap = 'butt'; g.strokeStyle = lod ? 'rgba(112,84,56,.75)' : '#8a6a48'; g.lineWidth = lod ? 0.6 : 0.36;
    for (const z of lod ? [1.2] : [H * 0.45, H * 0.88]) { g.beginPath(); for (let i = 0; i <= 2; i++) { const q = p(i / 2); if (i) g.lineTo(q[0], q[1] - z); else g.moveTo(q[0], q[1] - z); } g.stroke(); }
    if (lod) return; g.strokeStyle = '#5f4630'; g.lineWidth = 0.55; g.beginPath(); for (let i = 0; i <= n; i++) { const q = p(i / n); g.moveTo(q[0], q[1] + 0.15); g.lineTo(q[0], q[1] - H); } g.stroke();
  };
  const u0 = e[0] ? 0 : m, u1 = e[1] ? 1 : 1 - m, v0 = e[2] ? 0 : m, v1 = e[3] ? 1 : 1 - m;
  side([u0, v0], [u1, v0], e[2]); side([u0, v0], [u0, v1], e[0]); side([u0, v1], [u1, v1], e[3]); side([u1, v0], [u1, v1], e[1]);
}

// ---------- dobytek ----------
// Stojící obrázky v jednom plátně pro dané zvětšení: 0–3 krávy (červenostrakaté a hnědé), 4–5 ovce; druhá řada je otočená na druhou stranu.
const CW = 8, CH = 7, OX = 4, OY = 5.4, KINDS = 6; let atlas = null, atlasS = 0;
function animal(g, i, dir) {   // kresba v metrech: a podél těla, h výška; tělo je vytažené do hloubky (boční pohled posunutý několikrát za sebou)
  const cow = i < 4, k = cow ? 1.25 : 1.1, D = cow ? 0.62 : 0.5, eat = i === 1 || i === 3 || i === 5, col = ['#a5532f', '#94472a', '#8a5a36', '#b0603a'][i] || '#e9e4d6', side = dir > 0 ? 1 : 0;
  const pl = (d, fn) => { g.save(); g.transform(16 / 12 * k * dir, 8 / 12 * k, 0, -1.667 * k, -d * 16 / 12 * k * dir, d * 8 / 12 * k); fn(); g.restore(); }, ell = (a, h, ra, rh, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(a, h, ra, rh, r, 0, 6.2832); g.fill(); }, box = (a, h, w, t, c) => { g.fillStyle = c; g.fillRect(a, h, w, t); };
  g.fillStyle = 'rgba(16,30,12,.3)'; g.beginPath(); g.ellipse(0.9, 0.2, cow ? 2 : 1.2, cow ? 0.85 : 0.55, dir * 0.4, 0, 6.2832); g.fill();
  const dark = side ? 0.82 : 1, sh = (c, f) => { const n = parseInt(c.slice(1), 16); return 'rgb(' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.min(255, Math.round(v * f))).join(',') + ')'; };
  if (cow) {
    pl(-D / 2, () => { box(-0.85, 0, 0.2, 0.75, sh(col, 0.5)); box(0.6, 0, 0.2, 0.75, sh(col, 0.5)); });
    for (let d = -D / 2; d <= D / 2 + 0.01; d += D / 5) pl(d, () => { ell(0, 1.02, 1.12, 0.42, sh(col, d > D / 2 - 0.1 ? dark : 1.18)); });
    pl(D / 2, () => {
      if (i !== 2) { ell(-0.45, 1.05, 0.34, 0.3, sh('#efe7d8', dark)); ell(0.5, 0.88, 0.3, 0.22, sh('#efe7d8', dark)); } ell(-0.55, 0.64, 0.2, 0.13, '#d9a593');
      box(-0.95, 0, 0.2, 0.8, sh(i === 2 ? col : '#e4dac8', dark)); box(0.7, 0, 0.2, 0.8, sh(i === 2 ? col : '#e4dac8', dark)); box(-1.16, 0.45, 0.08, 0.75, sh(col, 0.65));
    });
    pl(0, () => { if (eat) { ell(1.2, 0.8, 0.42, 0.2, sh(col, 1), -0.9); ell(1.45, 0.34, 0.2, 0.28, sh(i === 2 ? col : '#eee6d8', 1), 0.3); } else { ell(1.15, 1.3, 0.4, 0.2, sh(col, 1.05), 0.7); ell(1.52, 1.52, 0.3, 0.19, sh(i === 2 ? col : '#eee6d8', 1), -0.3); box(1.3, 1.66, 0.07, 0.2, '#e8dfc4'); box(1.7, 1.46, 0.12, 0.1, '#5b3a30'); } });
  } else {
    pl(0, () => { [-0.45, -0.25, 0.25, 0.42].forEach(a => box(a, 0, 0.1, 0.45, '#3d352e')); });
    for (let d = -D / 2; d <= D / 2 + 0.01; d += D / 4) pl(d, () => ell(0, 0.68, 0.68, 0.36, sh(col, d > D / 2 - 0.1 ? dark * 0.92 : 1.04)));
    pl(D / 4, () => { if (eat) ell(0.78, 0.34, 0.15, 0.24, '#4a4038', 0.3); else ell(0.8, 0.88, 0.22, 0.16, '#4a4038', -0.3); });
  }
}
function sprites(S) {
  if (atlas && atlasS === S) return atlas; atlas = atlas || document.createElement('canvas'); atlasS = S; atlas.width = Math.ceil(CW * S) * KINDS; atlas.height = Math.ceil(CH * S) * 2; const g = atlas.getContext('2d');
  for (let j = 0; j < 2; j++) for (let i = 0; i < KINDS; i++) { g.setTransform(S, 0, 0, S, i * Math.ceil(CW * S) + OX * S, j * Math.ceil(CH * S) + OY * S); animal(g, i, j ? -1 : 1); }
  return atlas;
}
// Zvířata na dlaždici pastviny (stojí uvnitř, dál od plotu). Kreslí se v pořadí polí spolu se stromy a domy.
export function herd(g, x, y, S, lod) {
  if (look.level > 1) return;   // na sněhu je dobytek ve stáji
  const id = fieldAt(x, y); if (!id) return; const f = fields[id]; if (!isPasture(f)) return;
  const cow = f.kind === 'cow', h = hash(x * 13 + 5, y * 17 + 3), n = cow ? (h < 0.25 ? 0 : h < 0.75 ? 1 : 2) : h < 0.2 ? 0 : 1 + Math.floor(h * 3), c = rawCorners(x, y), l = [];
  for (let i = 0; i < n; i++) l.push([0.28 + 0.44 * hash(x * 3 + i * 5, y * 7 + i), 0.28 + 0.44 * hash(x * 9 + i, y * 2 + i * 11), hash(x + i * 3, y * 5 + i)]);
  l.sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(([u, v, r]) => {
    const p = at(x, y, c, u, v); if (lod) { g.fillStyle = cow ? '#8f4f30' : '#efeadd'; g.fillRect(p[0] - 1.2, p[1] - 2, cow ? 2.6 : 1.7, cow ? 1.7 : 1.3); return; }
    const cv = sprites(S), w = Math.ceil(CW * S), t = Math.ceil(CH * S), i = cow ? Math.floor(r * 3.99) : 4 + (r > 0.5 ? 1 : 0), j = (r * 10 | 0) & 1;
    g.drawImage(cv, i * w, j * t, w, t, p[0] - OX, p[1] - OY, w / S, t / S);
  });
}
