// Vnitřek tunelu v pohledu z kabiny. Jen kreslí. Pro každý bod obrazu se spočítá, kam na stěnu, strop nebo podlahu tunelu dopadne pohled
// (tunel je rovná chodba s klenbou), takže sedí perspektiva i při rozhlížení. Kde je vidět ven, zůstane obraz průhledný.
import { state } from './state.js';
import { inMap, inTunnel, tunnelAxis, tileCorners } from './world.js';

const HALF = 0.43, SPRING = 0.3, RISE = 0.27;   // půlka šířky, výška rovné stěny a výška klenby (v polích)
const RIM = 0.06;                                // šířka věnce kolem otvoru
export const CREST = 0.7;                        // výška koruny portálu nad kolejí; až sem sahá násep (cabview.js hAt)
const LAMP_STEP = 1.5;                           // po kolika polích je lampa na stropě
const SEE = 12;                                  // odkud (v polích) je portál před vlakem vidět

// Tunel, ve kterém kabina je, nebo na který rovně míří: vzdálenost ke vjezdu (záporná = už uvnitř) a k výjezdu, výška podlahy a poloha napříč.
export function tunnelAhead(cx, cy, gx, gy, lev) {
  const dx = Math.abs(gx) > Math.abs(gy) ? Math.sign(gx) : 0, dy = dx ? 0 : Math.sign(gy), x0 = Math.floor(cx), y0 = Math.floor(cy);
  const ax = dx ? 'x' : 'y', hole = (x, y) => inMap(x, y) && inTunnel(x, y) && tunnelAxis(x, y) === ax;
  let i = 0; if (hole(x0, y0)) while (hole(x0 + dx * (i - 1), y0 + dy * (i - 1))) i--;
  else { for (i = 1; i <= SEE; i++) { const x = x0 + dx * i, y = y0 + dy * i; if (!inMap(x, y)) return null; if (hole(x, y)) break; } if (i > SEE) return null; }
  let e = i; while (hole(x0 + dx * (e + 1), y0 + dy * (e + 1))) e++;
  const edge = q => dx ? x0 + dx * q + (dx > 0 ? 0 : 1) : y0 + dy * q + (dy > 0 ? 0 : 1), along = dx ? cx : cy, s = dx || dy;   // hrana, kterou se do pole q vjíždí
  const level = q => { const x = x0 + dx * q, y = y0 + dy * q; return inMap(x, y) ? Math.min(...tileCorners(x, y)) * lev : 0; };
  const mx = x0 + dx * i, my = y0 + dy * i, dIn = (edge(i) - along) * s, dOut = (edge(e + 1) - along) * s, l0 = level(i - 1), l1 = level(e + 1);
  const base = dIn >= 0 ? l0 : l0 + (l1 - l0) * (-dIn / (dOut - dIn));
  return { mx, my, dIn, dOut, end: l1, base, side: dx ? (cy - my - 0.5) * dx : -(cx - mx - 0.5) * dy, pos: along * s, dx, dy, rail: state.tunnel[my][mx] > 2, inside: dIn < 0 };
}

const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >> 13)) * 1274126177 | 0; return ((h ^ (h >> 16)) >>> 0) / 4294967296; };
const inProfile = (l, z, g) => z > -0.02 && Math.abs(l) < HALF + g && (z < SPRING || (l / (HALF + g)) ** 2 + ((z - SPRING) / (RISE + g)) ** 2 < 1);

// Vykreslí tunel t do buf (LW × LH). ang = o kolik je pohled natočený od osy tunelu, z0 = výška očí nad podlahou, hidden(c) = řádek, od kterého dolů je portál zakrytý bližším terénem.
// Výška čelní zdi na místě l napříč: uprostřed koruna, k okrajům pole šikmá ramena k terénu.
const faceTop = l => { const a = Math.abs(l); return a < 0.37 ? CREST : a > 0.5 ? -1 : CREST - (a - 0.37) * 2.6; };
export function castTunnel(buf, LW, LH, HZl, FL, t, ang, z0, hidden) {
  const cosA = Math.cos(ang), sinA = Math.sin(ang), l0 = t.side, half = LW / 2, out = !t.inside;
  for (let c = 0; c < LW; c++) {
    const o = (c + 0.5 - half) / FL, da = cosA - sinA * o, dl = sinA + cosA * o;
    if (out && da < 0.05) continue;
    const tIn = out ? t.dIn / da : 0, lIn = l0 + dl * tIn; if (out && Math.abs(lIn) > 0.5) continue;
    const tWall = Math.abs(dl) < 1e-5 ? 1e6 : ((dl > 0 ? HALF : -HALF) - l0) / dl, lim = out ? Math.min(LH, hidden(c)) : LH;
    for (let y = 0; y < lim; y++) {
      const dz = (HZl - y - 0.5) / FL, i = y * LW + c;
      if (out) {   // portál: kamenný oblouk kolem otvoru
        const zIn = z0 + dz * tIn; if (!inProfile(lIn, zIn, 0)) { if (inProfile(lIn, zIn, RIM)) buf[i] = portal(lIn, zIn); else if (zIn > -0.03 && zIn < faceTop(lIn)) buf[i] = face(lIn, zIn, tIn, t.rail); continue; }
      }
      let tt = tWall, part = 1;   // 0 podlaha, 1 stěna, 2 klenba
      if (dz < 0) { const f = -z0 / dz; if (f < tt) { tt = f; part = 0; } }
      if (part === 1 && z0 + dz * tt > SPRING) {
        const A = (dl / HALF) ** 2 + (dz / RISE) ** 2, B = 2 * (l0 * dl / HALF ** 2 + (z0 - SPRING) * dz / RISE ** 2), C = (l0 / HALF) ** 2 + ((z0 - SPRING) / RISE) ** 2 - 1, D = B * B - 4 * A * C;
        if (D >= 0 && A > 0) { tt = (-B + Math.sqrt(D)) / (2 * A); part = 2; }
      }
      const a = tt * da; if (a > t.dOut) continue;   // výjezd: je vidět ven
      buf[i] = shadeAt(part, a, l0 + dl * tt, z0 + dz * tt, tt, t);
    }
  }
}
function portal(l, z) {   // klenáky po obvodu, boky z kvádrů
  const k = z > SPRING ? Math.floor(Math.atan2(z - SPRING, l) * 7) : Math.floor(z / 0.1) + 40, v = 0.88 + 0.2 * hash(k, l > 0 ? 3 : 5);
  return rgb(150 * v, 143 * v, 128 * v);
}
export function face(l, z, d, rail) {   // zdivo čela: kvádry (železnice) nebo beton (silnice), nahoře světlé krycí desky
  if (z > faceTop(l) - 0.05) return rgb(196, 188, 168);
  let v = rail ? 0.86 + 0.24 * hash(Math.floor(l * 8 + (Math.floor(z / 0.055) & 1) * 0.5), Math.floor(z / 0.055)) : 0.98; if (d < 7 && (rail ? z / 0.055 % 1 < 0.12 : z / 0.2 % 1 < 0.05)) v *= 0.76; if (z < 0.08) v *= 0.86;
  return rail ? rgb(138 * v, 130 * v, 114 * v) : rgb(150 * v, 149 * v, 142 * v);
}
const rgb = (r, g, b) => (255 << 24) | ((b > 255 ? 255 : b < 0 ? 0 : b) << 16) | ((g > 255 ? 255 : g < 0 ? 0 : g) << 8) | (r > 255 ? 255 : r < 0 ? 0 : r | 0);

function shadeAt(part, a, l, z, dist, t) {
  const A = t.pos + a, near = dist < 9, al = Math.abs(l), px = dist * 0.0025;   // A = pevné místo v tunelu, px = zhruba polovina bodu obrazu (tenké čáry na dálku neblikají)
  const nl = Math.abs(((A / LAMP_STEP) % 1 + 1) % 1 - 0.5) * LAMP_STEP;           // vzdálenost k nejbližší lampě podél tunelu
  let r, g, b, metal = 0;
  if (part === 0) {
    r = 62; g = 60; b = 56; if (near) { const n = 0.85 + 0.3 * hash(Math.floor(A * 26), Math.floor(l * 26)); r *= n; g *= n; b *= n; }
    if (t.rail) {
      if (al < 0.19 && ((A * 9) % 1 + 1) % 1 < 0.42 && dist < 16) { r = 58; g = 42; b = 30; }
      if (Math.abs(al - 0.098) < Math.max(0.013, px)) { r = 190; g = 196; b = 206; metal = 0.25; }
      if (al > 0.3) { r = 112; g = 110; b = 104; if (al < 0.315 + px) { r = 176; g = 158; b = 70; } }   // služební chodník se žlutou hranou
    } else {
      r = 74; g = 74; b = 76; if (al < Math.max(0.012, px) && ((A * 3) % 1 + 1) % 1 < 0.5) { r = g = 220; b = 200; }
      if (al > 0.36) { r = 120; g = 118; b = 112; }
    }
  } else {
    r = 122; g = 114; b = 102;
    if (dist < 14) {   // kamenné obložení: řady kvádrů a spáry
      const h = part === 1 ? z : SPRING + Math.atan2(z - SPRING, HALF - al + 0.02) * 0.3, row = Math.floor(h / 0.06), u = A * 4 + (row & 1) * 0.5, n = 0.88 + 0.2 * hash(Math.floor(u), row), f = Math.max(0, 1 - dist / 14);
      const m = 1 + (n - 1) * f; r *= m; g *= m; b *= m;
      if (dist < 6 && (h / 0.06 % 1 < 0.1 || (u % 1 + 1) % 1 < 0.05)) { r *= 0.72; g *= 0.72; b *= 0.72; }
    }
    if (Math.abs(((A % 3) + 3) % 3 - 1.5) < 0.07) { r *= 0.8; g *= 0.8; b *= 0.8; }     // nosná žebra po 3 polích
    if (part === 1) {   // trubky a kabely podél stěn, po půl poli objímky
      const clamp = Math.abs(((A * 2) % 1 + 1) % 1 - 0.5) < 0.04;
      const pipe = (z1, z2, cr, cg, cb) => { if (z < z1 - px || z > z2 + px) return; const q = (z - z1) / (z2 - z1), s = 0.55 + 0.75 * Math.sin(Math.PI * Math.max(0.05, Math.min(0.95, q * 0.8 + 0.15))); if (clamp) { r = 60; g = 60; b = 64; } else { r = cr * s; g = cg * s; b = cb * s; } metal = 0.08; };
      if (l > 0) { pipe(0.235, 0.28, 120, 138, 128); pipe(0.185, 0.21, 158, 84, 56); }
      else { pipe(0.25, 0.262, 40, 40, 44); pipe(0.228, 0.24, 46, 44, 60); pipe(0.206, 0.218, 40, 40, 44); pipe(0.1, 0.135, 150, 150, 156); }
    } else if (al < 0.045 + px && nl < Math.max(0.1, dist * 0.012)) return rgb(255, 244, 205);   // svítidlo
    else if (Math.abs(al - 0.1) < 0.008 + px) { r = 44; g = 44; b = 48; }                       // kabel ke svítidlům
  }
  // světlo: lampy na stropě, reflektor vlaku, denní světlo od obou konců
  const dzl = SPRING + RISE - z, lamp = 0.95 * Math.exp(-(nl * nl * 2.6 + dzl * dzl * 1.6)), head = 0.32 * Math.exp(-dist * 0.22);
  const e1 = a - t.dIn, e2 = t.dOut - a, day = 0.75 * (Math.exp(-Math.max(0, e1) * 1.5) + Math.exp(-Math.max(0, e2) * 1.3)), k = Math.exp(-dist * 0.035);
  const L = (0.07 + metal + head + lamp * 0.8) * k + day;
  return rgb(r * (L + 0.1 * lamp), g * L, b * (L - 0.16 * lamp * k));
}
// Čelo tunelu jako plošky [obrys (napříč, výška), barva] pro portály, do kterých kabina právě nemíří.
export function faceParts(rail) {
  const top = d => [[-0.5, faceTop(0.5) - d], [-0.37, CREST - d], [0.37, CREST - d], [0.5, faceTop(0.5) - d]], arch = g => { const p = [[-HALF - g, 0]]; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; p.push([-(HALF + g) * Math.cos(a), SPRING + (RISE + g) * Math.sin(a)]); } return [...p, [HALF + g, 0]]; };
  return [[[[-0.5, 0], ...top(0), [0.5, 0]], [196, 188, 168]], [[[-0.5, 0], ...top(0.05), [0.5, 0]], rail ? [128, 120, 105] : [146, 145, 138]], [arch(RIM), [152, 145, 128]], [arch(0), [24, 21, 19]]];
}
