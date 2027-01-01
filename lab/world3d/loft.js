// Oblé tělo z průřezů pro zvířata a lidi: málo stěn, ale normály plynulé, takže nevypadá hranatě. Každá stěna má vlastní barvu (skvrny, rukávy, boty).
import { rgb } from './buf.js';
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(q => q / l); };
// pts = [[x, y, z, poloměr v rovině XY, poloměr do stran (Z)], …]; n = stěn dokola; col = barva nebo (řada, stěna) => barva; o.cap = 0 bez čel, 1 jen první, 2 jen poslední
export function loft(b, pts, n, col, o = {}) {
  const pick = typeof col === 'function' ? col : () => col, R = pts.map((p, i) => {
    const q = pts[Math.max(0, i - 1)], s = pts[Math.min(pts.length - 1, i + 1)], t = unit([s[0] - q[0], s[1] - q[1], s[2] - q[2]]), k = Math.hypot(t[0], t[1]), U = k > 0.05 ? [-t[1] / k, t[0] / k, 0] : [0, 1, 0], W = [t[1] * U[2] - t[2] * U[1], t[2] * U[0] - t[0] * U[2], t[0] * U[1] - t[1] * U[0]], L = Math.hypot(s[0] - q[0], s[1] - q[1], s[2] - q[2]) || 1, ru = p[3], rw = p[4] ?? p[3], ka = -(s[3] - q[3]) / L;
    return Array.from({ length: n }, (_, j) => { const a = (j + 0.5) / n * Math.PI * 2, c = Math.cos(a), e = Math.sin(a), d = unit([0, 1, 2].map(f => U[f] * c * rw + W[f] * e * ru)); return [p[0] + U[0] * c * ru + W[0] * e * rw, p[1] + U[1] * c * ru + W[1] * e * rw, p[2] + U[2] * c * ru + W[2] * e * rw, ...unit(d.map((v, f) => v + t[f] * ka))]; });
  });
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < n; j++) { const c = rgb(pick(i, j)), P = [R[i][j], R[i][(j + 1) % n], R[i + 1][(j + 1) % n], R[i + 1][j]], v = P.map(p => b.v(...p, ...c, 0, 0, 0)), u = [0, 1, 2].map(f => P[2][f] - P[0][f]), w = [0, 1, 2].map(f => P[3][f] - P[1][f]), g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], out = P[0][3] * g[0] + P[0][4] * g[1] + P[0][5] * g[2] + P[2][3] * g[0] + P[2][4] * g[1] + P[2][5] * g[2]; if (out > 0) { b.tri(v[0], v[1], v[2]); b.tri(v[0], v[2], v[3]); } else { b.tri(v[0], v[2], v[1]); b.tri(v[0], v[3], v[2]); } }
  for (const [i, s, k] of [[0, -1, 0], [R.length - 1, 1, R.length - 2]]) { if (o.cap === 0 || o.cap === 1 && s > 0 || o.cap === 2 && s < 0) continue; const q = pts[i], r = pts[i ? i - 1 : 1]; b.poly(R[i].map(p => p.slice(0, 3)), [q[0] - r[0], q[1] - r[1], q[2] - r[2]], pick(k, 0)); }
}
