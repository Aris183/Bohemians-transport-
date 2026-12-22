// Dopravní stavby pro Test 3D: depa, nádraží, zastávky, měnírna a hraniční rozvodna. Rozměry odpovídají 2D kresbě (renderer.js, powerart.js), 1 pole = 12 m.
// Popisy v metrech používají stejné pomůcky jako podniky (src/factoryart.js): x a y po zemi od zadního rohu pole, z nahoru; stavebnice z nich složí tělesa.
// Natáčené stavby jsou popsané jen jednou: depo s vraty k +y, nádraží a zastávka podél x. turn = natočení hotového modelu.
import { THREE } from './common.js';
import { make } from './industry.js';
import { plane, fillShape, rect, wallL, wallR, block, gable, lean, hip, win, wins, gate, cornice, plinth, piers, cyl, cone, beam, lamp, vent, fence } from '../../src/factoryart.js';

export const KIND = { load: '#3b6fb5', unload: '#d98a2b', pax: '#3f9a52', rail: '#7a5a9a' };   // barva podle druhu zastávky (stejná jako ve 2D)
const Z = px => px / 1.633;   // výška ve 2D pixelech → metry modelu (kvůli drátům, které se kreslí podle 2D)
const mul = (h, f) => '#' + h.slice(1).match(/../g).map(v => Math.max(0, Math.min(255, Math.round(parseInt(v, 16) * f))).toString(16).padStart(2, '0')).join('');

// Hotový model: natočení, velikost obrázku a dosah stínu. ground: false = bez stínu na zemi (přední části se kreslí až přes vozidla).
function done(m, turn, up, o = {}) { const g = new THREE.Group(); m.group.rotation.y = turn; g.add(m.group); return Object.assign(m, { group: g, free: m.group.userData.free, half: 11, down: 7.5, up: 6 + up, reach: 13 }, o); }
// Čtyři stěny, každá s vlastním malováním: f = přední (+y), b = zadní, s = obě boční.
function walls(x, y, w, d, z, h, m, o) {
  const pts = L => [[0, 0], [L, 0], [L, h], [0, h]], face = (L, fn) => () => { fillShape(pts(L), m, 1, z < 1); if (fn) fn(L, h); };
  wallL(x, y + d, z, face(w, o.f)); plane([x + w, y, z], [-1, 0, 0], [0, 0, 1], face(w, o.b)); wallR(x + w, y + d, z, face(d, o.s)); plane([x, y, z], [0, 1, 0], [0, 0, 1], face(d, o.s));
}
const ribs = (c, s = 0.6) => (w, d) => { for (let a = s; a < w; a += s) { rect(a, 0, 0.08, d, 'rgba(0,0,0,.25)'); rect(a + 0.08, 0, 0.08, d, 'rgba(255,255,255,.2)'); } };   // stojaté drážky plechové střechy
const bench = (x, y, z, L = 2.6) => { block(x, y, L, 0.5, z + 0.42, 0.1, '#96683f', '#a87848'); block(x, y - 0.06, L, 0.08, z + 0.6, 0.42, '#8a5f38'); for (const a of [0.2, L - 0.32]) block(x + a, y + 0.05, 0.12, 0.4, z, 0.42, '#3a3d41'); };
const lampPost = (x, y, z, h = 3.6) => { beam([x, y, z], [x, y, z + h], '#33403a', 0.14); block(x - 0.18, y - 0.18, 0.36, 0.36, z, 0.35, '#33403a'); block(x - 0.2, y - 0.2, 0.4, 0.4, z + h, 0.45, '#f6e7b0'); cone(x, y, z + h + 0.45, 0.3, 0.36, '#33403a'); };
const crate = (x, y, z, s) => block(x, y, s, s, z, s * 0.85, '#b08a56', '#c39c66', { l: L => slats(L, s * 0.85), r: L => slats(L, s * 0.85) }), slats = (L, h) => { for (let b = 0.28; b < h; b += 0.28) rect(0, b, L, 0.04, 'rgba(50,30,12,.55)'); rect(0, 0, 0.12, h, 'rgba(70,45,20,.6)'); rect(L - 0.12, 0, 0.12, h, 'rgba(70,45,20,.6)'); };
const barrel = (x, y, z, c = '#7a5230') => cyl(x, y, z, 0.95, 0.34, 0.34, c, { rows: 0.3, top: mul(c, 1.2) });
// Cedule: barevná deska se symbolem (šipka nahoru = nakládka, dolů = vykládka, bílý pruh = lidé a nádraží), aby se druh poznal i z dálky.
function board(k, x, y, w, z, h, kind) {
  const c = KIND[kind] || KIND.load, sg = (L, H) => { rect(0.1, 0.1, L - 0.2, H - 0.2, 'rgba(255,255,255,.95)'); rect(0.22, 0.22, L - 0.44, H - 0.44, c);
    if (kind === 'load' || kind === 'unload') { const q = kind === 'load' ? 1 : -1, m = L / 2, n = H / 2; rect(m - 0.14, n - 0.55, 0.28, 1.1, '#fff'); for (let i = 0; i < 6; i++) rect(m - 0.62 + i * 0.1, n + q * (0.02 + i * 0.12) - 0.06, 1.24 - i * 0.2, 0.13, '#fff'); }
    else rect(0.5, H / 2 - 0.22, L - 1, 0.44, '#fff'); };
  [x + 0.35, x + w - 0.35].forEach(a => beam([a, y, 0.7], [a, y, z + h], '#4a4e52', 0.14)); block(x, y - 0.09, w, 0.18, z, h, 'plaster', null, { l: sg }); block(x - 0.06, y - 0.14, w + 0.12, 0.28, z + h, 0.12, mul(c, 0.7));
}

// ---------- depa ----------
// Vlaková remíza: cihlová hala, klenutý vjezd s kolejí, na hřebeni větrací nástavba, komín. (2D: 0,85 × 0,75 pole, zdi 10 px, komín do 20 px)
export function railDepot(turn) {
  return done(make(6, 6, 0, k => {
    const x = 0.9, y = 1.5, w = 10.2, d = 9, h = 5;
    walls(x, y, w, d, 0, h, 'brick', {
      f: L => { plinth(L, 0.7); piers(3, L, h, 0.5, '#94503b'); gate(3, 0, 4.2, 4.3, '', { open: 1, arch: 1.9, sur: '#cdb48f' }); [0.95, 7.95].forEach(a => win(a, 1.4, 1.3, 2.3, { arch: 0.5, nx: 2, ny: 3 })); cornice(L, h - 0.4, '#cdb48f'); },
      b: L => { plinth(L, 0.7); piers(3, L, h, 0.5, '#94503b'); wins(3, L, 1.4, 1.5, 2.5, { arch: 0.6, nx: 2, ny: 3 }); cornice(L, h - 0.4, '#cdb48f'); },
      s: L => { plinth(L, 0.7); piers(3, L, h, 0.5, '#94503b'); wins(3, L, 1.3, 1.6, 2.6, { arch: 0.6, nx: 3, ny: 3 }); cornice(L, h - 0.4, '#cdb48f'); } });
    gable(x, y, w, d, h, 2.7, 'y', 'slate', 'brick', { ov: 0.5, e: 0.45, verge: '#4a3b36', gable: (D, H) => win(D / 2 - 0.55, 0.5, 1.1, 1.1, { arch: 0.5, nx: 2, ny: 2 }) });
    block(4.9, 3.2, 2.2, 5.6, 6.6, 1.5, 'planksV', null, { l: (L, H) => rect(0.3, 0.7, L - 0.6, 0.5, '#2a2522'), r: (L, H) => { for (let a = 0.3; a < L - 0.5; a += 0.7) rect(a, 0.65, 0.42, 0.55, '#2a2522'); } }); gable(4.9, 3.2, 2.2, 5.6, 8.1, 0.7, 'y', 'slate', 'planksV', { ov: 0.35, e: 0.35 });   // odvod kouře z lokomotiv
    block(8.7, 2.3, 1.2, 1.2, 5.6, 5.6, 'brickD', '#4a4540'); block(8.55, 2.15, 1.5, 1.5, 11.2, 0.35, '#8d7a68', '#2a2624');   // komín
    for (const a of [3.72, 8.1]) block(a, y + d, 0.16, 1.4, 0.15, 3.7, 'redwood', null); lampPost(11.4, 11.3, 0, 3.4);                                                    // otevřená křídla vrat
    block(0.35, 9.2, 0.5, 1.6, 0, 0.8, '#5b4630', '#2b2b30'); barrel(0.6, 8.5, 0, '#5f656a');
  }), turn, 13);
}
// Garáž: omítaná hala s plochou střechou za atikou, dvoje dřevěná vrata, žlutý pruh, světlíky, stojan na benzín. (2D: 0,8 × 0,7 pole, zdi 11 + 2 px)
export function roadDepot(turn) {
  return done(make(6, 6, 0, () => {
    const x = 1.2, y = 1.8, w = 9.6, d = 8.4, h = 6.6, stripe = L => { rect(0, 5.35, L, 0.62, '#dba92e'); rect(0, 5.28, L, 0.07, 'rgba(0,0,0,.35)'); };
    walls(x, y, w, d, 0, h, 'plaster', {
      f: L => { plinth(L, 0.6); stripe(L); [0.65, 5.15].forEach(a => { gate(a, 0, 3.8, 4.3, '#4b665a', { sur: '#b8a98c' }); for (const b of [0.35, 1.25, 2.2, 3.1]) win(a + b - 0.05, 2.75, 0.55, 0.95, { sur: null, sill: null, nx: 1, ny: 2, frame: '#dfe5dc' }); }); cornice(L, h - 0.35, '#c4b697'); },
      b: L => { plinth(L, 0.6); stripe(L); wins(3, L, 1.8, 1.7, 1.9, { nx: 3, ny: 2 }); cornice(L, h - 0.35, '#c4b697'); },
      s: L => { plinth(L, 0.6); stripe(L); wins(3, L, 1.8, 1.7, 1.9, { nx: 3, ny: 2 }); cornice(L, h - 0.35, '#c4b697'); } });
    block(x + 0.25, y + 0.25, w - 0.5, d - 0.5, h - 0.7, 0.12, 'tar', 'tar'); [[0, 0, w, 0.25], [0, d - 0.25, w, 0.25], [0, 0, 0.25, d], [w - 0.25, 0, 0.25, d]].forEach(([a, b, p, q]) => block(x + a - 0.1, y + b - 0.1, p + 0.2, q + 0.2, h, 0.22, '#8d8574', '#a39b88'));   // atika
    [3.2, 6.8].forEach(a => { block(a, 3.6, 1.9, 4.4, h - 0.6, 0.5, '#6d747b', null); gable(a, 3.6, 1.9, 4.4, h - 0.1, 0.75, 'y', '#8fb2c4', '#6d747b', { ov: 0.08, e: 0.08, verge: '#5a6168', roof: (L, s) => { for (let i = 0.7; i < L; i += 0.75) rect(i, 0, 0.09, s, '#5f676f'); } }); }); vent(9.7, 3, h - 0.5, 0.35);
    block(11.15, 10.4, 0.55, 0.45, 0, 1.9, '#b5382c', '#c94a3c'); cyl(11.42, 10.62, 1.9, 0.5, 0.24, 0.24, '#efe7d0', { top: '#fff8e4' }); barrel(0.6, 9.6, 0, '#3f5f74'); barrel(0.62, 8.8, 0, '#8a3a2c');
  }), turn, 9.5);
}

// ---------- nádraží ----------
const PLAT = 0.98;   // výška nástupiště
const deck = (y, d, h, edge, top = 'concrete') => { block(0, y, 12, d, 0, h, 'concrete', top); if (edge !== null) block(0, edge, 12, 0.28, h, 0.05, '#efe8d0', '#f6f0dc'); };
// Jednoduché nádraží, jedno pole. part: zadní nástupiště = 'house' (výpravní domek), 'bench', 'lamp' nebo ''; přední = 'front' nebo 'sign' (poslední pole).
export function railStop(part, turn, kind) {
  const front = part === 'front' || part === 'sign', c = KIND[kind] || KIND.rail;
  return done(make(6, 6, 0, k => {
    if (front) { deck(9.12, 2.88, PLAT, 9.2); if (part === 'sign') board(k, 8.3, 10.9, 3.4, 3.7, 1.9, kind); return; }
    deck(0, 2.88, PLAT, 2.52);
    if (part === 'bench') { bench(4.7, 0.75, PLAT); lampPost(9.6, 0.7, PLAT); } else if (part === 'lamp') lampPost(6, 0.7, PLAT);
    if (part !== 'house') return;
    const x = 2.2, w = 7.6, d = 1.9, z = PLAT, h = 3.5;
    walls(x, 0.05, w, d, z, h, 'plaster', {
      f: L => { plinth(L, 0.5); gate(L / 2 - 0.6, 0, 1.2, 2.3, '#5a3d26', { arch: 0.4, sur: '#a4553c' }); [0.75, 2.05, L - 1.65, L - 2.95].forEach(a => win(a - 0.05, 0.95, 0.85, 1.45, { arch: 0.3, sur: '#a4553c', nx: 2, ny: 2 })); cornice(L, h - 0.3, '#a4553c'); },
      b: L => { plinth(L, 0.5); wins(4, L, 1.0, 0.85, 1.4, { arch: 0.3, sur: '#a4553c' }); cornice(L, h - 0.3, '#a4553c'); },
      s: L => { plinth(L, 0.5); win(L / 2 - 0.45, 1, 0.9, 1.4, { arch: 0.3, sur: '#a4553c' }); cornice(L, h - 0.3, '#a4553c'); } });
    gable(x, 0.05, w, d, z + h, 1.25, 'x', 'tiles', 'planksV', { ov: 0.4, e: 0.45 }); block(7.6, 0.75, 0.6, 0.6, z + h + 0.6, 1.4, 'brickD', '#2a2624');
    lean(x - 0.3, d + 0.05, w + 0.6, 0.75, z + 2.65, 0.25, 'y', c, null, 0.1); for (const a of [x + 0.1, x + 2.5, x + 5.1, x + w - 0.1]) beam([a, d + 0.05, z + 1.9], [a, d + 0.8, z + 2.62], '#4d3a2c', 0.12);   // stříška v barvě nádraží
    block(x + w / 2 - 1.5, d + 0.04, 3, 0.1, z + 2.98, 0.42, '#f3eedd'); beam([x + 1, d + 0.5, z + 1.95], [x + 1, d + 0.5, z + 2.6], '#222', 0.05); 
  }), turn, front ? 7 : 8, front ? { ground: false } : {});
}
// Velké nádraží, jedno pole jedné koleje. 'rear' = zadní polovina ostrovního nástupiště, 'foot' = zadní sloupy haly, 'own' = přední polovina ostrova se sloupy, 'edge' = vnější nástupiště.
export function widePart(part, turn) {
  const front = part === 'own' || part === 'edge';
  return done(make(6, 6, 0, () => {
    if (part === 'foot') { column(0.25, 0.35, 0, FOOT); return; }
    if (part === 'rear') { deck(0, 1.2, 0.72, 0.95); bench(4.6, 0.3, 0.72); return; }
    deck(10.8, 1.2, 0.72, 10.82); if (part === 'edge') { column(0.25, 11.6, 0.72, FOOT); return; }
    for (const a of [3.2, 9.2]) lampPost(a, 11.9, 0.72, 4.1);
  }), turn, 9, front ? { ground: false } : {});
}
const FOOT = 5.6, column = (x, y, z, h) => { block(x - 0.3, y - 0.3, 0.6, 0.6, z, 0.5, '#8d897c', '#a39f92'); beam([x, y, z + 0.4], [x, y, h], '#4e6470', 0.3); };
// Prosklená hala přes dvě koleje (nebo přes jednu poslední): ocelové oblouky a vazničky; glass = jen sklo, kreslí se průhledně zvlášť.
export function shed(two, glass, turn) {
  const W = two ? 24 : 12, rise = two ? 4 : 2.4, at = q => [0.35 + (W - 0.7) * q, FOOT + rise * Math.sin(Math.PI * q) ** 0.8], n = two ? 14 : 9, m = make(6, W / 2, 0, k => {
    for (let i = 0; i < n; i++) {
      const [a, z] = at(i / n), [b, t] = at((i + 1) / n); if (glass) { k.sheet([[0, a, z], [12, a, z], [12, b, t], [0, b, t]], '#bcd6e2'); continue; }
      for (const x of [0.25]) { beam([x, a, z], [x, b, t], '#4e6470', 0.26); if (two) { const s = q => [at(q)[0], at(q)[1] - 0.75 * Math.sin(Math.PI * q) ** 0.5]; const [c, u] = s(i / n), [e, v] = s((i + 1) / n); beam([x, c, u], [x, e, v], '#5d7683', 0.14); beam([x, a, z], [x, e, v], '#5d7683', 0.1); } }
      if (!(i % 2)) beam([0, a, z + 0.05], [12, a, z + 0.05], '#6b8592', i === 0 ? 0.24 : 0.12);
    }
    if (glass) return; beam([0, at(1)[0], FOOT + 0.05], [12, at(1)[0], FOOT + 0.05], '#6b8592', 0.24); if (two) for (const x of [0.25]) column(x, W - 0.4, 0, FOOT);
    const [y, z] = at(0.5); gable(0, y - 0.5, 12, 1, z + 0.1, 0.3, 'x', '#7c8f99', null, { ov: 0.1, e: 0, verge: '#4e6470' });   // větrací hřeben
  });
  return done(m, turn, 14, { half: two ? 14 : 11, down: two ? 11 : 7.5, up: two ? 20 : 17, reach: 16, ground: false });
}

// ---------- silniční zastávky ----------
// Zařízení na nástupišti: u osobní zastávky přístřešek s lavicí, u nakládky a vykládky zboží pod stříškou. y0 = zadní hrana, d = hloubka střechy, z = výška nástupiště.
function shelter(kind, x, w, d, z) {
  const c = KIND[kind] || KIND.load, top = z + (kind === 'pax' ? 3.1 : 4), posts = [x + 0.25, x + w - 0.25];
  posts.forEach(a => { beam([a, 0.22, z], [a, 0.22, top + 0.25], '#54504a', 0.2); beam([a, d - 0.45, z], [a, d - 0.45, top], '#54504a', 0.16); });
  if (kind === 'pax') {
    block(x, 0.05, w, 0.12, z, 2.7, 'planksV', null, { l: L => { for (let a = 0.45; a < L - 0.8; a += 1.35) win(a, 1.15, 1.05, 1.1, { sur: null, sill: null, nx: 2, ny: 1 }); } }); bench(x + 0.7, 0.35, z, w - 1.4);
  } else { crate(x + 0.5, 0.35, z, 1); crate(x + 1.55, 0.3, z, 0.8); crate(x + 0.75, 0.42, z + 0.85, 0.7); if (kind === 'load') { barrel(x + 3, 0.6, z); barrel(x + 3.75, 0.55, z); barrel(x + 3.4, 0.95, z, '#6a4a2c'); } else { crate(x + 3, 0.35, z, 0.9); crate(x + 4, 0.4, z, 0.75); block(x + 5, 0.3, 0.9, 0.7, z, 0.5, '#c9b88e', '#d9caa2'); } }
  lean(x - 0.1, 0.05, w + 0.2, d - 0.1, top, 0.45, 'y', c, c, 0.12); block(x - 0.2, d - 0.05, w + 0.4, 0.1, top - 0.32, 0.3, mul(c, 0.75));
}
// Průjezdná zastávka na silnici: zadní nástupiště s přístřeškem, přední s cedulí.
export function roadStop(front, turn, kind) {
  return done(make(6, 6, 0, k => {
    if (front) { deck(10.56, 1.44, 0.72, 10.6); board(k, 8.4, 11.3, 3.4, 3.9, 2, kind); return; }
    deck(0, 1.44, 0.72, 1.14); shelter(kind, 3, 6.2, 1.95, 0.72); if (kind === 'pax') lampPost(1.4, 0.6, 0.72, 3.2);
  }), turn, front ? 8 : 7, front ? { ground: false } : {});
}
// Zastávka s dvorem: nástupiště na zadním okraji (na druhém zadním okraji stejné, jen natočené), cedule zvlášť v předním rohu.
export function yardSide(turn, kind) { return done(make(6, 6, 0, () => { block(0.24, 0.24, 11.52, 1.68, 0, 0.9, 'concrete', 'concrete'); block(0.24, 1.64, 11.52, 0.28, 0.9, 0.05, '#efe8d0', '#f6f0dc'); shelter(kind, 2.8, 6.4, 2.7, 0.9); }), turn, 7); }
export function yardSign(kind) { return done(make(6, 6, 0, k => board(k, 8.2, 10.9, 3.4, 4.6, 2, kind)), 0, 8, { ground: false }); }

// ---------- proud ----------
const insul = (x, y, z, h) => { cyl(x, y, z, h, 0.17, 0.13, '#8a4a2a', { top: '#d7dce1' }); for (let i = 1; i < 4; i++) cyl(x, y, z + h * i / 4 - 0.05, 0.1, 0.27, 0.27, '#a05a34', {}); };
function transformer(x, y, w, d, z, h, c, long) {   // nádoba s chladicími žebry, olejová nádobka nahoře
  block(x - 0.35, y - 0.35, w + 0.7, d + 0.7, 0.4, z - 0.4, '#77736a', '#8b877c'); block(x, y, w, d, z, h, c, mul(c, 1.15));
  for (let a = 0.25; a < d - 0.2; a += 0.42) { block(x + w, y + a, 0.32, 0.14, z + 0.35, h - 0.8, mul(c, 0.82)); block(x - 0.32, y + a, 0.32, 0.14, z + 0.35, h - 0.8, mul(c, 0.82)); }
  for (let a = 0.25; a < w - 0.2; a += 0.42) { block(x + a, y + d, 0.14, 0.32, z + 0.35, h - 0.8, mul(c, 0.86)); block(x + a, y - 0.32, 0.14, 0.32, z + 0.35, h - 0.8, mul(c, 0.86)); }
  if (long) { beam([x + 0.5, y + 0.4, z + h + 0.75], [x + 0.5, y + d - 0.4, z + h + 0.75], mul(c, 1.1), 0.9); for (const a of [0.9, d - 0.9]) beam([x + 0.5, y + a, z + h], [x + 0.5, y + a, z + h + 0.5], '#5a625c', 0.16); }
}
// Měnírna: cihlový domek, na střeše konzola napříč k vedení, vedle transformátor. on = svítí se uvnitř, arm = směr konzoly.
export function substation(on, arm) {
  return done(make(6, 6, 0, () => {
    block(0.6, 0.6, 10.8, 10.8, 0, 0.45, 'concrete', 'concrete'); const x = 1.2, y = 1.2, w = 6.72, d = 5.76, h = 6.7, glass = on ? '#c9a94e' : '#3f4d57', sur = '#d8cbb0';
    walls(x, y, w, d, 0.45, h, 'brick', {
      f: L => { plinth(L, 0.9); piers(1, L, h, 0.45, '#94503b'); [0.85, L - 2.15].forEach(a => win(a, 1.9, 1.3, 3, { arch: 0.5, sur, glass, nx: 2, ny: 4 })); gate(L / 2 - 0.7, 0, 1.4, 3.4, '#46606b', { sur }); cornice(L, h - 0.75, sur, 0.7); },
      b: L => { plinth(L, 0.9); piers(1, L, h, 0.45, '#94503b'); wins(3, L, 1.9, 1.2, 3, { arch: 0.5, sur, glass, nx: 2, ny: 4 }); cornice(L, h - 0.75, sur, 0.7); },
      s: L => { plinth(L, 0.9); piers(1, L, h, 0.45, '#94503b'); rect(1.2, 2.6, L - 2.4, 2.3, '#33383d'); for (let b = 2.75; b < 4.8; b += 0.36) rect(1.35, b, L - 2.7, 0.2, '#7d858d'); cornice(L, h - 0.75, sur, 0.7); } });
    block(x - 0.4, y - 0.4, w + 0.8, d + 0.8, 0.45 + h, 0.6, '#5a5f66', 'tar'); vent(2.4, 2.4, 7.7, 0.35);
    const T = Z(18.5), at = o => [4.56 + arm[0] * o * 12, 4.08 + arm[1] * o * 12]; [-0.19, 0.19].forEach(o => beam([...at(o), 7.7], [...at(o), T - 0.55], '#4a525b', 0.24)); beam([...at(-0.21), T - 0.65], [...at(0.21), T - 0.65], '#4a525b', 0.26); [-0.15, 0, 0.15].forEach(o => insul(...at(o), T - 0.55, 0.75));
    transformer(8.64, 6, 2.04, 4.08, 1, 3.1, '#7c9184', true); for (let i = 0; i < 3; i++) { const a = 6.72 + i * 1.32; insul(10.1, a, 4.1, 1.7); beam([10.1, a, 5.8], [7.95, 4.6, 6.7], '#25282c', 0.07); }
    beam([7.92, 6.96, 7.6], [7.92, 6.96, Z(14)], '#3a3f45', 0.18); beam([11.3, 11.1, 0], [11.3, 11.1, 3.1], '#6a7079', 0.16); plane([10.55, 11.22, 2.5], [1, 0, 0], [0, 0, 1], () => { fillShape([[0, 0], [1.5, 0], [0.75, 1.35]], '#f5cf2e', 1, false); rect(0.68, 0.3, 0.14, 0.6, '#22262b'); });
  }), 0, 12);
}
// Hraniční rozvodna: štěrkový dvůr s plotem, příhradový portál napříč k hranici, transformátor, hraniční sloupek. dir = směr k hranici.
export function borderYard([dx, dy]) {
  return done(make(6, 6, 0, k => {
    block(0.6, 0.6, 10.8, 10.8, 0, 0.45, 'concrete', 'gravel'); const X = 6 + dx * 1.92, Y = 6 + dy * 1.92, at = (o, z) => [X + (dx ? 0 : o * 12), Y + (dx ? o * 12 : 0), z], H = Z(22.6), P0 = Z(18), c = '#6b747e';
    for (const o of [-0.36, 0.36]) { block(at(o)[0] - 0.75, at(o)[1] - 0.75, 1.5, 1.5, 0.4, 0.35, '#b9b6aa', '#c3c0b4'); const w = z => 0.62 - 0.4 * z / H, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = (i, z) => [at(o)[0] + C[i % 4][0] * w(z), at(o)[1] + C[i % 4][1] * w(z), z]; for (let i = 0; i < 4; i++) { beam(p(i, 0.6), p(i, H), '#4a525b', 0.17); for (let j = 0; j < 7; j++) { const a = 0.6 + (H - 0.6) * j / 7, b = 0.6 + (H - 0.6) * (j + 1) / 7; beam(p(i, a), p(i + 1, b), c, 0.09); beam(p(i + 1, a), p(i, b), c, 0.09); } } }
    const u = Z(21.4), v = Z(19.6); for (const e of [-0.22, 0.22]) { const q = (o, z) => { const a = at(o, z); return dx ? [a[0] + e, a[1], z] : [a[0], a[1] + e, z]; }; beam(q(-0.36, u), q(0.36, u), '#98a2ac', 0.17); beam(q(-0.36, v), q(0.36, v), '#4a525b', 0.17); for (let i = 0; i < 9; i++) { const a = -0.36 + 0.08 * i, b = a + 0.08; beam(q(a, i % 2 ? v : u), q(b, i % 2 ? u : v), c, 0.1); } }
    [-0.24, 0, 0.24].forEach(o => { const a = at(o); beam(at(o, v), at(o, P0 + 0.9), '#4a525b', 0.08); insul(a[0], a[1], P0, 0.95); });
    const tx = 6 - 1.68 - dx * 2.4, ty = 6 - 1.68 - dy * 2.4; transformer(tx, ty, 3.36, 3.36, 0.95, 3.2, '#6f8794', false); [-1, 0, 1].forEach(i => { const a = tx + 1.68 + (dx ? 0 : i * 1.08), b = ty + 1.68 + (dx ? i * 1.08 : 0); insul(a, b, 4.15, 2.2); beam([a, b, 6.35], at(i * 0.24, P0), '#25282c', 0.07); });
    const F = { mesh: 1, h: 2.4 }; fence(0.9, 0.9, 10.2, 'x', F); fence(0.9, 0.9, 10.2, 'y', F); fence(0.9, 11.1, 10.2, 'x', F); fence(11.1, 0.9, 10.2, 'y', F);
    const m = [6 + dx * 5.7 + (dx ? 0 : 4.9), 6 + dy * 5.7 + (dx ? 4.9 : 0)]; for (let i = 0; i < 5; i++) cyl(...m, i * 1.02, 1.02, 0.2, 0.2, i % 2 ? '#f4f2ea' : '#cf3a2a', {}); 
  }), 0, 16);
}

// ---------- letiště ----------
// Hangár: obloukový hřbet z plechových pásů, vpředu vrata s odsunutými křídly.
function hangar(x, y, w, d, h, rise, wall, roof) {
  const n = 14, z = f => h + rise * Math.sin(f * Math.PI), pts = [[0, 0], [w, 0]]; for (let i = 0; i <= n; i++) pts.push([w * (1 - i / n), z(1 - i / n)]);
  const top = h + rise * 0.35, front = () => { fillShape(pts, wall, 1); rect(w * 0.1, 0, w * 0.8, top, '#23272c'); for (const a of [0.1, 0.23, 0.64, 0.77]) { rect(w * a, 0, w * 0.125, top - 0.1, '#7d868f'); rect(w * a, 0, 0.12, top, 'rgba(0,0,0,.4)'); rect(w * a + 0.35, top * 0.6, w * 0.125 - 0.7, top * 0.2, '#a8c4d4'); } rect(w * 0.08, top, w * 0.84, 0.28, '#5b636b'); };
  const back = () => { fillShape(pts, wall, 1); wins(4, w, h * 0.45, 1.8, 1.4, { sur: null, nx: 3 }); }, side = L => () => { fillShape([[0, 0], [L, 0], [L, h], [0, h]], wall, 1); wins(4, L, h * 0.45, 1.7, h * 0.33, { sur: null, nx: 3 }); };
  wallL(x, y + d, 0, front); plane([x + w, y, 0], [-1, 0, 0], [0, 0, 1], back); wallR(x + w, y + d, 0, side(d)); plane([x, y, 0], [0, 1, 0], [0, 0, 1], side(d));
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, l = Math.hypot(w / n, z(b) - z(a)), L = d + 0.8; plane([x + w * a, y - 0.4, z(a) + 0.06], [0, 1, 0], [w / n / l, 0, (z(b) - z(a)) / l], () => { fillShape([[0, 0], [L, 0], [L, l + 0.03], [0, l + 0.03]], roof, 1, false); for (let q = 0.6; q < L; q += 0.6) { rect(q, 0, 0.08, l + 0.1, 'rgba(0,0,0,.2)'); rect(q + 0.08, 0, 0.08, l + 0.1, 'rgba(255,255,255,.16)'); } }); }
}
const glassRow = (n, L, b, h, from = 0.4) => { const s = (L - 2 * from) / n; rect(from - 0.1, b - 0.1, L - 2 * from + 0.2, h + 0.2, '#3f4a52'); for (let i = 0; i < n; i++) { rect(from + i * s + 0.07, b, s - 0.14, h, ['#5b8aa6', '#6796b0', '#5486a2', '#7fa9bf'][i * 7 % 4]); rect(from + i * s + 0.07, b + h * 0.55, s - 0.14, h * 0.45, 'rgba(225,240,248,.22)'); } };
// Malé letiště: dřevěný domek s vyhlídkou a hangár (počátek 4 × 1 pole). Velké: terminál, věž, hangár (8 × 1 pole). Větrný rukáv, vlajky a maják zůstávají ve 2D.
export function airport(big) {
  return big ? done(make(48, 6, 0, () => {
    const W = 59.4, D = 8.64, x = 3.6, y = 2.16, h = 6.6, bands = (n, full) => L => { plinth(L, 0.3, '#8f8b80'); glassRow(n, L, 0.55, 1.75); rect(0, 2.72, L, 0.42, '#c23a2e'); glassRow(n, L, 3.65, 2); rect(0, h - 0.35, L, 0.35, '#bdb8aa'); if (full) for (const a of [12, 30, 47]) { rect(a - 1.6, 0, 3.2, 2.3, '#2f3840'); rect(a - 1.45, 0, 1.4, 2.15, '#8fb6c8'); rect(a + 0.05, 0, 1.4, 2.15, '#8fb6c8'); } };
    walls(x, y, W, D, 0, h, 'white', { f: bands(33, true), b: bands(33), s: bands(4) }); block(x - 0.2, y - 0.2, W + 0.4, D + 0.4, h, 0.35, '#c9c5b8', 'tar');
    walls(25.2, 1.44, 16.2, 9.84, 0, 9.4, 'white', { f: L => { glassRow(6, L, 0.4, 5.9, 0.8); rect(0, 7, L, 0.12, 'rgba(0,0,0,.3)'); }, b: L => glassRow(6, L, 4, 4, 0.8), s: L => glassRow(3, L, 7, 1.6, 0.8) }); block(24.9, 1.14, 16.8, 10.44, 9.4, 0.4, '#d5d1c5', 'tar');
    plane([25.2, 11.36, 7], [1, 0, 0], [0, 0, 1], c => { fillShape([[3, 0.2], [13.2, 0.2], [13.2, 2.1], [3, 2.1]], '#ece8dd', 1, false); c.save(); c.scale(1, -1); c.fillStyle = '#b8342a'; c.font = 'bold 1.7px sans-serif'; c.textAlign = 'center'; c.fillText('LETIŠTĚ', 8.1, -0.55, 9.6); c.restore(); });
    block(24.4, 11.28, 17.8, 1.5, 2.95, 0.22, '#c23a2e', '#d5d1c5'); for (const a of [25.2, 33.3, 41.3]) beam([a, 12.5, 0], [a, 12.5, 3], '#e4e0d4', 0.18);
    [8.4, 16.2, 49.2, 56.4].forEach(a => { block(a, 4.3, 3.1, 3.1, h + 0.3, 1.1, '#b6babd', '#8f959b'); vent(a + 4, 5.6, h + 0.3, 0.4); });
    const tx = 67.44, ty = 3.36, T = 5.28; walls(tx - 1.44, ty - 1.2, 8.64, 8.16, 0, 3, 'plaster', { f: L => { glassRow(4, L, 0.8, 1.4); }, b: null, s: L => glassRow(3, L, 0.8, 1.4) }); block(tx - 1.6, ty - 1.36, 8.96, 8.48, 3, 0.3, '#a9a596', 'tar');
    const sh = L => { for (const b of [2.4, 5.4, 8.4]) win(L / 2 - 0.8, b, 1.6, 1.4, { sur: null, nx: 2, ny: 1 }); rect(0.5, 0, 0.12, 12.8, 'rgba(0,0,0,.12)'); rect(L - 0.62, 0, 0.12, 12.8, 'rgba(0,0,0,.12)'); }; walls(tx, ty, T, T, 3, 12.8, 'white', { f: sh, b: sh, s: sh });
    block(tx - 1.2, ty - 1.2, T + 2.4, T + 2.4, 15.8, 0.7, '#8d939a'); const cab = L => { glassRow(4, L, 0.25, 2.5, 0.2); }; walls(tx - 0.84, ty - 0.84, 6.96, 6.96, 16.5, 3, '#e4e0d4', { f: cab, b: cab, s: cab }); block(tx - 1.44, ty - 1.44, 8.16, 8.16, 19.5, 0.8, '#c23a2e', '#c8402f');
    for (const [a, b, c, e] of [[-1.1, -1.1, 6.38, -1.1], [-1.1, 6.38, 6.38, 6.38], [-1.1, -1.1, -1.1, 6.38], [6.38, -1.1, 6.38, 6.38]]) beam([tx + a, ty + b, 17.4], [tx + c, ty + e, 17.4], '#c7ccd0', 0.08);   // zábradlí ochozu
    beam([tx + 2.64, ty + 2.64, 20.3], [tx + 2.64, ty + 2.64, Z(40)], '#d8d8d4', 0.12); beam([tx + 4.4, ty + 1.2, 20.3], [tx + 4.4, ty + 1.2, 23], '#9aa0a6', 0.08);
    hangar(79.44, 0.72, 15.6, 11.04, 5.4, 4.2, '#b9bec3', '#7c868f');
    block(16.7, 13.5, 3.7, 1.8, 0.55, 1.5, '#e0b13a', '#efc75c'); block(20.4, 13.5, 1.2, 1.8, 0.5, 1.3, '#d8dde2', '#5b8aa6'); [17.4, 20.9].forEach(a => [13.7, 15.1].forEach(b => beam([a, b - 0.15, 0.4], [a, b + 0.15, 0.4], '#1d1d1f', 0.95)));   // cisterna a vozíky se zavazadly
    [49.2, 51.3].forEach((a, i) => { block(a, 13.8, 1.7, 1.2, 0.35, 0.2, '#4b5157'); [0.1, 0.65, 1.15].forEach((b, j) => block(a + b, 14, 0.42, 0.8, 0.55, 0.5 + (i + j) % 2 * 0.25, ['#8a5a3a', '#3a6a9a', '#6d3f3a'][(i + j) % 3])); });
  }), 0, 0, { half: 44, up: 42, down: 23, reach: 60 }) : done(make(24, 6, 0, () => {
    const x = 4.2, y = 2.4, w = 16.2, d = 7.2, h = 4.5, o = { sur: '#8a5a3c', frame: '#f0ead8', nx: 2, ny: 2 };
    walls(x, y, w, d, 0, h, 'plaster', { f: L => { plinth(L, 0.5); for (let i = 0; i < 6; i++) if (i !== 2) win(1.1 + i * 2.55, 1.4, 1.4, 1.8, o); gate(6.1, 0, 1.6, 2.9, '#6a4a30', { sur: '#8a5a3c' }); }, b: L => { plinth(L, 0.5); wins(6, L, 1.4, 1.4, 1.8, o); }, s: L => { plinth(L, 0.5); wins(2, L, 1.4, 1.5, 1.8, o); } });
    gable(x, y, w, d, h, 2.8, 'x', 'tiles', 'planksV', { ov: 0.6, e: 0.6 }); const g = L => glassRow(4, L, 1.7, 1.75, 0.15); walls(10.3, 4.1, 4.1, 3.8, 5.6, 3.7, 'planksG', { f: g, b: g, s: g }); hip(10.3, 4.1, 4.1, 3.8, 9.3, 1.3, 'tiles', 0.45); beam([12.3, 6, 10.5], [12.3, 6, 13], '#6d7277', 0.09);
    lean(9, y + d + 0.1, 5, 1.5, 3.1, 0.35, 'y', 'tiles', null, 0.1); for (const a of [9.2, 13.8]) beam([a, 11, 0], [a, 11, 3.05], '#5d452e', 0.18); bench(15, 10.2, 0, 3);
    hangar(35.04, 0.96, 12, 10.8, 3.9, 3.3, 'planksG', '#8f5a42'); [[23.6, 7.4, '#c23a2e'], [24.7, 7.1, '#c23a2e'], [25.6, 8, '#6d7278']].forEach(([a, b, c]) => barrel(a, b, 0, c)); fence(21.5, 1.2, 12, 'x', { h: 1.1, c: '#a5937a' });
  }), 0, 0, { half: 25, up: 26, down: 13, reach: 32 });
}
