// Kreslení dovozu: hraniční nádraží (3×3 na okraji mapy). Jen čte stav; kreslicí pomůcky dostane z renderer.js (A).
import { borderOut } from './import.js';

const WALL = '#d9cfb4', ROOF = '#8b8d90', CONC = '#a8a59b';
// Přepravní kontejner na palivo: světlý ocelový kvádr se žlutým pruhem.
function cask(A, x, y, z, w, d) {
  const { box, wallL, wallR } = A;
  box(x, y, w, d, z, 2.6, '#cdd2d6', '#eceff1'); wallL(x, y, w, d, 0, 1, z + 0.9, z + 1.6, '#e8b820'); wallR(x, y, w, d, 0, 1, z + 0.9, z + 1.6, '#e8b820');
}
const windows = (A, r, n, m, z0, z1) => { const { wallL, wallR } = A;
  for (let i = 0; i < n; i++) wallL(...r, (i + 0.2) / n, (i + 0.8) / n, z0, z1, '#5d7f90'); for (let i = 0; i < m; i++) wallR(...r, (i + 0.2) / m, (i + 0.8) / m, z0, z1, '#4c6a79'); };
// Budova v kvádrech: místní osa u vede ven z mapy (3 = hranice), v napříč; kolej tak míří za hranici na každé straně mapy.
export function drawBorder(A, ox, oy, m) {
  const { box, line, P, ctx } = A, [dx, dy] = borderOut({ x: ox, y: oy }), fwd = dx + dy > 0;
  const at = (u, v, w, d) => { const a = fwd ? u : 3 - u - w; return dx ? [ox + a, oy + v, w, d] : [ox + v, oy + a, d, w]; }, pt = (u, v, z) => { const [x, y] = at(u, v, 0, 0), p = P(x, y); return [p[0], p[1] - z]; };
  const items = [], add = (r, fn) => items.push([r[0] + r[2] / 2 + r[1] + r[3] / 2, () => fn(r)]);
  box(...at(0.08, 0.08, 2.9, 2.84), 0, 0.4, '#8f8a7c', '#a39d8c');
  [1.29, 1.82].forEach(v => {   // dvě koleje, které pokračují za hranici; první je v ose prostřední řady polí, aby na ni navázala hráčova kolej
    box(...at(0.08, v, 2.92, 0.42), 0.4, 0.3, '#6f6a60', '#857f73');
    for (let i = 0; i < 17; i++) line(pt(0.15 + i * 0.17, v + 0.05, 0.9), pt(0.15 + i * 0.17, v + 0.37, 0.9), '#5a4636', 0.9);
    [0.12, 0.3].forEach(o => { line(pt(0.08, v + o, 1.2), pt(3, v + o, 1.2), '#4c5258', 0.9); line(pt(0.08, v + o, 1.6), pt(3, v + o, 1.6), '#c3c9ce', 0.4); });
  });
  add(at(0.35, 0.3, 1.75, 0.68), r => {   // výpravní a celní budova
    box(...r, 0.4, 9, WALL, ROOF); const long = dx !== 0; windows(A, r, long ? 6 : 2, long ? 2 : 6, 1.9, 4.2); windows(A, r, long ? 6 : 2, long ? 2 : 6, 5.8, 7.9);
    const [x, y, w, d] = r; box(x - 0.03, y - 0.03, w + 0.06, d + 0.06, 9.4, 0.8, '#b8ad90', ROOF);
  });
  add(at(0.35, 0.98, 1.75, 0.18), r => { box(...r, 0.4, 0.7, CONC, '#c2beb0'); box(...r, 5, 0.4, '#6d7378', '#9aa1a6'); });                 // nástupiště a stříška
  const n = Math.min(6, Math.ceil((m ? m.fuel : 0) / 4));
  add(at(0.3, 2.32, 1.9, 0.56), r => { box(...r, 0.4, 1.3, CONC, '#c2beb0'); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) if (i * 2 + j < n) { const [x, y, w, d] = at(0.4 + i * 0.6, 2.36 + j * 0.26, 0.48, 0.19); cask(A, x, y, 1.7, w, d); } });   // rampa s kontejnery
  const pole = (u, v) => add(at(u, v, 0.01, 0.01), () => { const b = pt(u, v, 0.4); for (let i = 0; i < 5; i++) line([b[0], b[1] - i * 1.7], [b[0], b[1] - (i + 1) * 1.7], i % 2 ? '#f4f2ea' : '#cf3a2a', 1.6); });
  pole(2.85, 1.12); pole(2.85, 2.38);   // hraniční sloupky
  add(at(2.72, 1.17, 0.01, 1.16), () => { const a = pt(2.72, 1.18, 5), b = pt(2.72, 2.32, 5); line(pt(2.72, 1.18, 0.4), a, '#5a6068', 1.1); line(pt(2.72, 2.32, 0.4), b, '#5a6068', 1.1); for (let i = 0; i < 8; i++) { const k = t => [a[0] + (b[0] - a[0]) * t / 8, a[1] + (b[1] - a[1]) * t / 8]; line(k(i), k(i + 1), i % 2 ? '#f4f2ea' : '#cf3a2a', 1.2); } });   // závora přes koleje
  add(at(2.4, 0.6, 0.01, 0.01), () => {   // stožár s vlajkou
    const b = pt(2.4, 0.6, 0.4), t = [b[0], b[1] - 21]; line(b, t, '#8a9097', 0.9);
    const quad = (pts, col) => { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(t[0] + q[0], t[1] + q[1]) : ctx.moveTo(t[0] + q[0], t[1] + q[1])); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
    quad([[0, 0], [9, 0.6], [9, 3.6], [0, 3]], '#f4f4f0'); quad([[0, 3], [9, 3.6], [9, 6.6], [0, 6]], '#d0202c'); quad([[0, 0], [4.4, 3.3], [0, 6]], '#1f4b8f');
  });
  items.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());
}
