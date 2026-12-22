// Kreslení větrníku, solárního pole a bateriového úložiště. Jen čte stav; kreslicí pomůcky dostane z renderer.js (A).
import { RENEW } from './config.js';
import { renewAt, windNow } from './renew.js';

let turn = 0, last = 0;   // natočení vrtulí: roste podle síly větru, aby se při změně větru neškublo
function spin(now) { if (now !== last) { const dt = Math.min(0.2, Math.max(0, now - last)); last = now; const w = windNow(); turn += dt * (w > 0.03 ? 0.5 + 3.2 * w : 0); } return turn; }

// Větrník: betonový základ, kuželový ocelový sloup, gondola a tři listy.
export function drawWind(A, ox, oy, now) {
  const { P, ctx, ellipse, circle } = A, [x, y] = P(ox + 0.5, oy + 0.5), H = 50, R = 23;
  ellipse(x + 8, y + 1.5, 13, 3, 'rgba(0,0,0,.16)'); ellipse(x, y, 6.4, 3.2, '#a9a598'); ellipse(x, y - 1, 5.4, 2.7, '#c3bfb1');
  const g = ctx.createLinearGradient(x - 2.6, 0, x + 2.6, 0); g.addColorStop(0, '#f6f7f5'); g.addColorStop(0.45, '#dfe3e3'); g.addColorStop(1, '#a3adb2');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 2.5, y - 1); ctx.quadraticCurveTo(x, y + 0.6, x + 2.5, y - 1); ctx.lineTo(x + 1.15, y - H); ctx.lineTo(x - 1.15, y - H); ctx.fill();
  A.line([x - 0.5, y - 1.2], [x - 0.5, y - 5], '#5d686e', 1.3);                                      // dvířka
  const hy = y - H - 1.4, hx = x - 2.6;   // hlava vrtule míří dopředu doleva
  ctx.fillStyle = '#b9c2c6'; ctx.beginPath(); ctx.moveTo(hx, hy - 1.7); ctx.lineTo(x + 5, hy - 3.6); ctx.lineTo(x + 5, hy - 0.4); ctx.lineTo(hx, hy + 1.7); ctx.fill();
  ctx.fillStyle = '#eef0ee'; ctx.beginPath(); ctx.moveTo(hx, hy - 1.7); ctx.lineTo(x + 5, hy - 3.6); ctx.lineTo(x + 5, hy - 2.4); ctx.lineTo(hx, hy - 0.2); ctx.fill();
  const a0 = spin(now) + ox * 1.3 + oy * 0.7;
  for (let i = 0; i < 3; i++) {
    const a = a0 + i * 2.0944, c = Math.cos(a), s = Math.sin(a), at = (r, w) => [hx + (c * r - s * w) * 0.86, hy + (s * r + c * w) + (c * r - s * w) * 0.28];   // rovina vrtule je natočená šikmo k divákovi
    ctx.beginPath(); [[1, -0.7], [5, -1.5], [R * 0.6, -0.9], [R, -0.15], [R, 0.25], [5, 0.7], [1, 0.7]].forEach(q => ctx.lineTo(...at(...q))); ctx.closePath(); ctx.fillStyle = '#f7f8f6'; ctx.fill(); ctx.strokeStyle = 'rgba(70,84,92,.5)'; ctx.lineWidth = 0.3; ctx.stroke();
    A.line(at(R * 0.8, 0), at(R * 0.9, 0), '#d5452f', 1);                                          // červený pruh kvůli letadlům
  }
  circle(hx, hy, 1.6, '#dfe4e5'); circle(hx - 0.4, hy - 0.4, 0.7, '#ffffff');
}

// Solární pole 3×3: řady nakloněných panelů na stojanech, plot a domek měniče.
export function drawSolar(A, ox, oy) {
  const { P, ctx, poly, line, box, wallL } = A, up = (x, y, z) => { const p = P(ox + x, oy + y); return [p[0], p[1] - z]; };
  poly([[0.06, 0.06], [2.94, 0.06], [2.94, 2.94], [0.06, 2.94]].map(q => up(...q, 0)), 'rgba(150,170,95,.45)');   // sečená tráva
  const fence = (x1, y1, x2, y2) => { for (let i = 0; i <= 12; i++) { const x = x1 + (x2 - x1) * i / 12, y = y1 + (y2 - y1) * i / 12; line(up(x, y, 0), up(x, y, 4), '#7b838a', 0.4); } [1.4, 2.7, 4].forEach(z => line(up(x1, y1, z), up(x2, y2, z), 'rgba(140,150,158,.75)', 0.3)); };
  fence(0.06, 0.06, 2.94, 0.06); fence(0.06, 0.06, 0.06, 2.94);
  for (let r = 0; r < 6; r++) {
    const y0 = 0.26 + r * 0.43, y1 = y0 + 0.27, a = 0.22, b = r === 5 ? 2.2 : 2.78, lo = 1.3, hi = 5.2;
    poly([up(a + 0.05, y0, 0), up(b + 0.05, y0, 0), up(b + 0.05, y1 + 0.03, 0), up(a + 0.05, y1 + 0.03, 0)], 'rgba(20,30,20,.3)');
    for (let x = a + 0.1; x < b; x += 0.4) { line(up(x, y0 + 0.02, 0), up(x, y0 + 0.02, hi), '#8d959b', 0.6); line(up(x, y1, 0), up(x, y1, lo), '#8d959b', 0.6); }
    poly([up(b, y0, hi), up(b, y1, lo), up(b, y1, lo - 0.5), up(b, y0, hi - 0.5)], '#9aa3a9');
    const p = [up(a, y0, hi), up(b, y0, hi), up(b, y1, lo), up(a, y1, lo)], g = ctx.createLinearGradient(...p[0], ...p[2]); g.addColorStop(0, '#2c4a86'); g.addColorStop(0.5, '#1d3566'); g.addColorStop(1, '#355a9c'); poly(p, g);
    for (let x = a; x <= b + 0.001; x += (b - a) / 12) line(up(x, y0, hi), up(x, y1, lo), 'rgba(205,220,238,.6)', 0.3);
    [0, 0.5, 1].forEach(t => line(up(a, y0 + (y1 - y0) * t, hi + (lo - hi) * t), up(b, y0 + (y1 - y0) * t, hi + (lo - hi) * t), 'rgba(205,220,238,.7)', 0.35));
    poly([up(a + 0.5, y0, hi), up(a + 0.72, y0, hi), up(a + 0.6, y1, lo), up(a + 0.38, y1, lo)], 'rgba(255,255,255,.13)');   // odlesk
  }
  const bx = ox + 2.38, by = oy + 2.42; box(bx, by, 0.4, 0.34, 0, 7, '#dfe2dc', '#8d9499'); wallL(bx, by, 0.4, 0.34, 0.12, 0.48, 0.4, 5, '#6d8f6a'); wallL(bx, by, 0.4, 0.34, 0.58, 0.9, 3.4, 5.4, '#7d868c');
  fence(2.94, 0.06, 2.94, 2.94); fence(0.06, 2.94, 2.94, 2.94);
}

// Úložiště: dva kontejnery s bateriemi na betonu. Pruh ukazuje, kolik je v nich proudu; lampa zelená = nabíjí se, žlutá = dává proud, šedá = čeká.
export function drawStore(A, ox, oy) {
  const { box, wallL, wallR, P, line, circle } = A, r = renewAt({ x: ox, y: oy }) || {}, k = (r.charge || 0) / RENEW.store.mwh, W = 0.74, D = 0.27;
  box(ox + 0.05, oy + 0.05, 0.9, 0.9, 0, 0.8, '#a39f92', '#bdb9ab');
  [0.13, 0.57].forEach((dy, n) => {
    const x = ox + 0.13, y = oy + dy; box(x, y, W, D, 0.8, 9.6, '#eef1ee', '#f8faf7');
    for (let i = 0; i < 16; i++) wallL(x, y, W, D, i / 16, i / 16 + 0.022, 1.2, 10, 'rgba(90,104,110,.35)');
    wallL(x, y, W, D, 0, 1, 1.2, 2.6, '#3f9a52'); wallR(x, y, W, D, 0, 1, 1.2, 2.6, '#2f7a40');
    wallR(x, y, W, D, 0.14, 0.86, 3.2, 9.4, '#a9b3b5'); for (let i = 0; i < 5; i++) wallR(x, y, W, D, 0.2, 0.8, 3.8 + i * 1.1, 4.3 + i * 1.1, '#69757a');   // chlazení
    if (n) { wallL(x, y, W, D, 0.14, 0.86, 4.6, 7.8, '#2a3338'); for (let i = 0; i < 6; i++) wallL(x, y, W, D, 0.17 + i * 0.113, 0.26 + i * 0.113, 5.1, 7.3, k > (i + 0.15) / 6 ? k < 0.2 ? '#ff6a4a' : '#5fe07a' : '#46525a'); }
    [0.2, 0.5, 0.8].forEach(u => { const p = P(x + W * u, y + D / 2); A.ellipse(p[0], p[1] - 10.6, 2, 1, '#8e989b'); A.ellipse(p[0], p[1] - 10.8, 1.3, 0.65, '#59646a'); });
  });
  const m = P(ox + 0.92, oy + 0.92); line([m[0], m[1] - 0.8], [m[0], m[1] - 13], '#6a737a', 0.9); circle(m[0], m[1] - 13.6, 1.4, r.out < -0.01 ? '#4be36a' : r.out > 0.01 ? '#ffd23c' : '#c2c9cc');
}
