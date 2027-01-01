// Nádražní budova vedle nástupišť: kde stojí a jak vypadá. Jen ozdoba – nic nestojí, neukládá se a nic neblokuje; když na její pole něco postavíš, zmizí nebo se posune jinam.
// Místo se hledá samo na volné rovné trávě podél kolejí, podoba je podle roku, kdy nádraží vzniklo (st.built, u starších her začátek hry). Tvary: lab/world3d/nadrazi3d.js.
import { N, NY, T } from './config.js';
import { state } from './state.js';
import { yearOf } from './eras.js';

const now = () => yearOf(state.day, state.startYear), h2 = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
export const styleOf = y => y < 1926 ? 'rak' : y < 1949 ? 'rep' : 'soc';   // první funkcionalistické nádraží (Poděbrady) 1926 až 1931; do té doby se stavělo postaru
export const MODERN = 1991, SHED_END = 1970, TOWER_END = 1975;   // od kdy jsou staré budovy opravené; do kdy stojí skladiště a vodárna
// Volné rovné pole ve výšce L, na kterém nic nestojí
function free(x, y, L) {
  if (x < 1 || y < 1 || x >= N - 1 || y >= NY - 1 || state.map[y][x] !== T.GRASS || state.bld[y][x] || state.road[y][x] || state.rail[y][x] || state.dg[y][x] || state.bridge[y][x] || state.tunnel[y][x] || state.pline[y][x] || state.hole[y][x]) return false;
  const a = state.hgt[y], b = state.hgt[y + 1]; return a[x] === L && a[x + 1] === L && b[x] === L && b[x + 1] === L;
}
// Kolik polí podél kolejí budova zabere, od nejlepší velikosti k nejmenší
const sizes = st => { const n = st.len || 1, t = st.tracks || 1; return n < 3 ? [1] : n >= 6 || t > 2 && n > 3 ? [4, 2, 1] : [2, 1]; };
function place(st) {
  const n = st.len || 1, t = st.tracks || 1, yx = st.axis === 'y', L = (state.fnd[st.y][st.x] || 0) - 1; if (L < 0) return null;
  const at = (k, r) => yx ? [st.x + r, st.y + k] : [st.x + k, st.y + r], ok = (k, r) => free(...at(k, r), L) && !taken.has(at(k, r)[1] * N + at(k, r)[0]);
  const rows = t % 2 ? [t, -1] : [-1, t];   // krajní kolej má nástupiště ven jen u lichého počtu
  for (const w of sizes(st)) for (const r of rows) {
    const mid = (n - w) / 2, list = Array.from({ length: n - w + 1 }, (_, i) => i).sort((p, q) => Math.abs(p - mid) - Math.abs(q - mid));
    for (const k of list) { let fit = true; for (let i = 0; i < w && fit; i++) fit = ok(k + i, r); if (!fit) continue;
      const c = at(k + w / 2, r), o = { st, w, side: r < 0 ? -1 : 1, yx, x: yx ? c[0] + 0.5 : c[0], y: yx ? c[1] : c[1] + 0.5, tiles: [], parts: [], big: n >= 3 };
      for (let i = 0; i < w; i++) o.tiles.push(at(k + i, r)); const y = now();
      for (const [kind, q] of o.big ? [['sklad', k + w], ['vez', k - 1]] : []) if (y < (kind === 'sklad' ? SHED_END : TOWER_END) && ok(q, r)) { const e = at(q, r); o.tiles.push(e); o.parts.push({ kind, x: e[0] + 0.5, y: e[1] + 0.5 }); }
      return o; }
  }
  return null;
}
let taken = new Map(); export let sites = [];
// Volá se jednou za průchod světem a před růstem města; jen pár polí kolem každého nádraží.
export function syncNad() {
  taken = new Map(); sites = []; const y = now();
  for (const st of state.stations) {
    if (!st.rail) continue; const o = place(st); if (!o) continue; const b = st.built || state.startYear || 1918, [x0, y0] = o.tiles[0];
    o.style = styleOf(b); o.old = o.style === 'rak' && h2(st.x, st.y) < 0.25; o.mod = y >= MODERN && b < MODERN || b >= MODERN; o.key = o.style + o.w + (o.old ? 'c' : '') + (o.mod ? 'm' : ''); o.sig = [...o.key].reduce((s, c) => s * 31 + c.charCodeAt(0) | 0, o.parts.length + (o.side > 0 ? 9 : 0)); o.x0 = x0; o.y0 = y0;
    sites.push(o); for (const [a, c] of o.tiles) taken.set(c * N + a, o);
  }
}
export const nadAt = (x, y) => taken.size ? taken.get(y * N + x) || null : null;
