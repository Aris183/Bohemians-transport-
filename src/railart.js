// Koleje kreslené kódem: štěrkové lože s měkkým okrajem, dřevěné pražce a ocelové kolejnice.
// Všechna viditelná pole se kreslí po vrstvách (nejdřív všechna lože, pak pražce, pak kolejnice), takže sousední pole nepřekryje cizí kolejnice a trať je souvislá.
// Tvar koleje v poli (rovná, oblouk, zlom 45°, výhybka, křížení) závisí jen na tom, kam vedou její ramena; spočítá se jednou a pamatuje si ho SHAPES.
import { look, snowVeil, snowOn } from './seasons.js';
import { TW, TH, HSTEP } from './config.js';
import { tileCorners, isRamp, onRamp, rawCorners, landAt } from './world.js';
import { texture } from './groundart.js';

const HW = TW / 2, HH = TH / 2, R2 = Math.SQRT1_2;
const TIE = 0.125, TIE_W = 0.026, BED = 0.11, EDGE = 0.075, ROAD = 0.36, BANK = 0.3;   // rozteč pražců, půlka šířky pražce, lože za kolejnicí, měkký okraj lože, půlka šířky silnice (v polích)
const tieLen = g => g * 1.62 + 0.004;                                  // půlka délky pražce podle rozchodu

// Spojnice dvou ramen: rovná, nebo oblouk, který se obou dotýká ve vzdálenosti t od středu. Vrací [bod, směr] v místě s (0 až len).
function track(a, b, t) {
  const La = a.L, Lb = b.L, th = Math.atan2(-a.x * b.y + a.y * b.x, -a.x * b.x - a.y * b.y), bend = Math.abs(th) > 0.01;   // o kolik se směr stočí
  if (!bend) return { len: La + Lb, mid: s => [a.x * (La - s), a.y * (La - s)], at: s => [a.x * (La - s), a.y * (La - s), -a.x, -a.y] };
  const R = t / Math.tan(Math.abs(th) / 2), arc = R * Math.abs(th), sg = Math.sign(th), a0 = Math.atan2(-a.y, -a.x);
  const mid = s => { const q = s <= La - t ? La - s : s >= La - t + arc ? La - t + arc - t - s : t * (1 - 2 * (s - La + t) / arc), o = q > 0 ? a : b; return [o.x * Math.abs(q), o.y * Math.abs(q)]; };   // bod na lomené ose: podle něj se na náspu bere výška
  return { len: La - t + arc + Lb - t, bend: [La - t, arc], mid, at: s => {
    if (s <= La - t) return [a.x * (La - s), a.y * (La - s), -a.x, -a.y];
    if (s >= La - t + arc) { const d = s - (La - t + arc) + t; return [b.x * d, b.y * d, b.x, b.y]; }
    const w = a0 + sg * (s - La + t) / R; return [a.x * t + sg * R * (Math.sin(w) - Math.sin(a0)), a.y * t - sg * R * (Math.cos(w) - Math.cos(a0)), Math.cos(w), Math.sin(w)];
  } };
}
const half = a => ({ len: a.L, half: true, mid: s => [a.x * s, a.y * s], at: s => [a.x * s, a.y * s, a.x, a.y] });
const SHAPES = new Map();
// dirs = ramena z pole ([dx, dy], i šikmá), cross = přejezd (uprostřed je silnice), gauge = kolejnice od osy.
function shapeOf(dirs, cross, gauge, curve) {   // curve = kus velkého oblouku (curves.js) místo ramen
  const key = (curve ? curve.key : dirs.join('|') + (cross ? 'x' : '')) + '|' + gauge; let q = SHAPES.get(key); if (q) return q;
  if (SHAPES.size > 400) SHAPES.clear();
  const legs = dirs.map(([dx, dy]) => dx && dy ? { x: dx * R2, y: dy * R2, L: R2, diag: true } : { x: dx, y: dy, L: 0.5 }), used = new Set(), T = [], late = [];
  if (curve) { T.push({ len: curve.len, bend: true, at: curve.at, mid: curve.mid }); legs.length = 0; }
  for (let i = 0; i < legs.length; i++) for (let j = i + 1; j < legs.length; j++) {
    const a = legs[i], b = legs[j], d = a.x * b.x + a.y * b.y, add = (l, t) => { l.push(track(a, b, t)); used.add(i).add(j); };
    if (d < -0.99) add(T, 0); else if (cross) continue;
    else if (d < -0.5) add(late, 0.5);                                           // odbočka nebo zlom o 45°
    else if (Math.abs(d) < 0.1 && legs.length < 4) add(late, legs.length === 2 ? 0.5 : 0.3);   // zatáčka 90°; u výhybky těsnější oblouk (vlak jede přes střed pole)
  }
  T.push(...late); legs.forEach((l, i) => { if (!used.has(i)) T.push(half(l)); });
  const bed = [], edge = [], sides = [], ties = [], rails = [], planks = [], mids = [], w = gauge + BED, off = (tr, s, o) => { const [x, y, dx, dy] = tr.at(s); return [x - dy * o, y + dx * o, ...tr.mid(s)]; };
  T.forEach((tr, n) => {
    const parts = !cross ? [[0, tr.len]] : tr.half ? [[ROAD, tr.len]] : [[0, 0.5 - ROAD], [0.5 + ROAD, tr.len]];
    const cuts = (s0, s1) => { const k = tr.bend && s1 - s0 > 0.2 ? 12 : 2, l = []; for (let i = 0; i <= k; i++) l.push(s0 + (s1 - s0) * i / k); return l; };
    const strip = (s0, s1, o0, o1) => { const c = cuts(s0, s1); return [...c.map(s => off(tr, s, o0)), ...c.reverse().map(s => off(tr, s, o1))]; };
    parts.forEach(([s0, s1]) => { bed.push(strip(s0, s1, w, -w)); edge.push(strip(s0, s1, w + EDGE, -w - EDGE)); });
    for (const o of [w, -w]) { const c = cuts(0, tr.len), n = Math.max(4, c.length - 1); sides.push(Array.from({ length: n + 1 }, (_, i) => { const s = tr.len * i / n, [x, y, dx, dy] = tr.at(s), k = Math.sign(o); return [...off(tr, s, o), -dy * k, dx * k]; })); }   // hrany lože pro svahy náspu, poslední dvě čísla = směr ven
    const k = Math.round(tr.len / TIE), l = tieLen(gauge), own = [];
    for (let i = 0; i < k; i++) {
      const s = (i + 0.5) / k * tr.len; if (!parts.some(p => s > p[0] && s < p[1])) continue;
      const [x, y, dx, dy] = tr.at(s), M = tr.mid(s); if (n && mids.some(m => Math.hypot(m[0] - x, m[1] - y) < TIE * 0.62)) continue;   // u výhybky se pražce obou směrů nekříží
      own.push([x, y]); ties.push([[-TIE_W, l], [TIE_W, l], [TIE_W, -l], [-TIE_W, -l]].map(([u, v]) => [x + dx * u - dy * v, y + dy * u + dx * v, ...M]));
    }
    mids.push(...own);
    if (cross) { const m = tr.half ? 0 : tr.len / 2, a = Math.max(0, m - ROAD), b = Math.min(tr.len, m + ROAD); [[-gauge - 0.075, -gauge - 0.012], [-gauge + 0.014, -0.004], [0.004, gauge - 0.014], [gauge + 0.012, gauge + 0.075]].forEach(([u, v]) => planks.push(strip(a, b, v, u))); }
    [-gauge, gauge].forEach(o => rails.push(cuts(0, tr.len).map(s => off(tr, s, o))));
  });
  SHAPES.set(key, q = { bed, edge, sides, ties, rails, planks }); return q;
}

// Nakreslí koleje na všech polích. part = 'bed' jen lože (do mezipaměti podkladu při velkém přiblížení), 'top' jen to nad ním (každý snímek ostře; lože na betonu nádraží taky), jinak vše. tiles = [{ x, y, dirs, cross, bare }] (bare = lože na betonu nádraží, bez měkkého okraje), S = měřítko textury, k = kolik bodů obrazovky má pixel mapy.
export function drawTracks(g, tiles, gauge, S, k, lod, part) {
  const keep = part === 'top'; if (part === 'bed') tiles = tiles.filter(t => !t.bare);
  if (!tiles.length) return;
  // Při velkém přiblížení se koleje kreslí každý snímek: dokud jsou na obrazovce stejná pole, použijí se hotové tvary z minula.
  const key = keep && gauge + '|' + tiles.map(t => [t.x, t.y, t.dirs, +t.cross, +t.bare, t.curve ? t.curve.key : '', tileCorners(t.x, t.y)].join()).join(';');
  const p = keep && key === last.key ? last.p : buildTracks(tiles, gauge, lod, part); if (keep) last = { key, p };
  const { edge, bed, ties, sh, rails, planks, plank, beds, banks } = p;
  if (!keep) banks.forEach(([q, c]) => { g.fillStyle = c; g.strokeStyle = c; g.lineWidth = 0.4; g.beginPath(); q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); g.stroke(); });   // svahy náspu pod kolejí
  if (!lod && !keep) { g.fillStyle = texture('scatter', S); g.fill(edge); if (look.level) { g.fillStyle = snowVeil(0.6); g.fill(edge); } }
  if (beds) { g.fillStyle = lod ? '#7b7468' : texture('ballast', S); g.fill(bed); if (look.level) { g.fillStyle = snowVeil(0.3); g.fill(bed); } }
  if (part === 'bed') return;
  if (!lod) { g.fillStyle = 'rgba(34,28,20,.42)'; g.fill(sh); }
  g.fillStyle = '#66503c'; g.fill(ties[0]); g.fillStyle = '#7d6a56'; g.fill(ties[1]);
  if (plank) { g.fillStyle = '#7a5f45'; g.fill(planks); }
  steel(g, rails, k, lod);
}
let last = {};
function buildTracks(tiles, gauge, lod, part) {
  const edge = new Path2D(), bed = new Path2D(), ties = [new Path2D(), new Path2D()], sh = new Path2D(), rails = new Path2D(), planks = new Path2D(); let plank = false, beds = false; const banks = [];
  tiles.forEach(t => {
    const q = shapeOf(t.dirs, t.cross, gauge, t.curve), c = tileCorners(t.x, t.y), X = (t.x - t.y) * HW, Y = (t.x + t.y + 1) * HH, flat = c[0] === c[1] && c[1] === c[2] && c[2] === c[3], ramp = isRamp(t.x, t.y);
    if (ramp && part !== 'top') bankOf(banks, t, q.sides, c);
    const put = (p, pts, dy, close) => pts.forEach(([a, b, ma, mb], i) => {
      let z = c[0]; if (ramp) z = onRamp(c, ma + 0.5, mb + 0.5); else if (!flat) { const u = Math.max(0, Math.min(1, a + 0.5)), v = Math.max(0, Math.min(1, b + 0.5)); z = c[0] * (1 - u) * (1 - v) + c[1] * u * (1 - v) + c[2] * u * v + c[3] * (1 - u) * v; }
      const px = X + (a - b) * HW, py = Y + (a + b) * HH - z * HSTEP + dy; if (i) p.lineTo(px, py); else p.moveTo(px, py); if (close && i === pts.length - 1) p.closePath();
    });
    if (!lod && !t.bare && part !== 'top') q.edge.forEach(l => put(edge, l, 0, true));
    if (t.bare || part !== 'top') { beds = true; q.bed.forEach(l => put(bed, l, 0, true)); }
    if (part === 'bed') return;
    q.ties.forEach((l, i) => { if (lod && i % 2) return; put(ties[(i * 7 + t.x * 3 + t.y * 5) % 3 ? 0 : 1], l, 0, true); if (!lod) put(sh, l, 0.42, true); });
    q.rails.forEach(l => put(rails, l, 0));
    if (q.planks.length) { plank = true; q.planks.forEach(l => put(planks, l, 0, true)); }
  });
  return { edge, bed, ties, sh, rails, planks, plank, beds, banks };
}
// Svahy náspu na poli t: od hrany lože dolů k terénu. Barva podle toho, kam svah míří (vlevo dolů je světlý, vpravo dolů tmavší); odvrácené svahy zakryje lože.
function bankOf(out, t, sides, c) {
  const at = (x, y, z) => [(x - y) * HW, (x + y) * HH - z * HSTEP];
  for (const l of sides) {
    const P = l.map(([a, b, ma, mb, nx, ny]) => { const x = t.x + 0.5 + a, y = t.y + 0.5 + b, z = onRamp(c, ma + 0.5, mb + 0.5), h = z - landAt(x, y), o = Math.min(BANK, Math.max(0, h) * 0.33); return { a: at(x, y, z), b: at(x + nx * o, y + ny * o, Math.min(z, landAt(x + nx * o, y + ny * o))), h }; });
    for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], n = l[i]; if (p.h < 0.02 && q.h < 0.02) continue; out.push([[p.a, q.a, q.b, p.b], snowOn(n[4] + n[5] < 0 ? '#7c9a45' : n[4] > n[5] ? '#587636' : '#86a44c', 0.8)]); }
  }
}
// Kolejnice: tmavý rezavý bok a lesklé temeno. k = body obrazovky na pixel mapy (zdálky musí být čára silnější, aby nezmizela).
function steel(g, p, k, lod) {
  const w = Math.max(0.42, 0.75 / k), pass = (dy, c, lw) => { g.translate(0, dy); g.strokeStyle = c; g.lineWidth = lw; g.stroke(p); g.translate(0, -dy); };
  g.lineCap = 'square'; g.lineJoin = 'round';   // hranaté konce se u sousedních polí překryjí, takže na hranici není mezera
  if (!lod) pass(-0.05, '#4a392e', w + 0.42);
  pass(-0.5, '#c9ced4', w); if (!lod && k > 2) pass(-0.6, '#f2f5f7', w * 0.42);
  g.lineCap = 'butt'; g.lineJoin = 'miter';
}
// Kus rovné koleje mimo podklad (most, vjezd do depa): at(t, o, z) = bod na obrazovce ve vzdálenosti t (0 až 1) podél, o napříč (v polích), z nad plochou; len = délka v polích.
export function drawStrip(g, at, len, gauge, S, k, bed) {
  const n = Math.max(1, Math.round(len / TIE)), l = tieLen(gauge), dt = TIE_W / len, T = [0, 0.25, 0.5, 0.75, 1], quad = (p, t0, t1, o0, o1, z) => { [[t0, o0], [t1, o0], [t1, o1], [t0, o1]].forEach(([t, o], i) => { const q = at(t, o, z); if (i) p.lineTo(q[0], q[1]); else p.moveTo(q[0], q[1]); }); p.closePath(); };
  if (bed) { const b = new Path2D(); T.slice(1).forEach((t, i) => quad(b, T[i], t, gauge + BED, -gauge - BED, 0)); g.fillStyle = texture('ballast', S); g.fill(b); }
  const sh = new Path2D(), ties = new Path2D(), rails = new Path2D();
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; quad(sh, t - dt, t + dt, l, -l, -0.3); quad(ties, t - dt, t + dt, l, -l, 0.1); }
  [-gauge, gauge].forEach(o => T.forEach((t, i) => { const q = at(t, o, 0.1); if (i) rails.lineTo(q[0], q[1]); else rails.moveTo(q[0], q[1]); }));
  g.fillStyle = 'rgba(34,28,20,.42)'; g.fill(sh); g.fillStyle = '#66503c'; g.fill(ties); steel(g, rails, k, false);
}
