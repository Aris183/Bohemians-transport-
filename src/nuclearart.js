// Kresba jaderných elektráren (6×6 polí = 72×72 m) pro factoryart.js: Dukovany (8 chladicích věží, dva dvojbloky) a Temelín (4 větší věže, dva bloky s kupolí), i jako staveniště.
// Skutečný areál má přes kilometr, proto je vše zmenšené a natěsnané; zachovaný je počet věží a bloků a hlavní znaky. Pomůcky K (block, cyl…) kreslí v metrech, viz factoryart.js.
import { IMPORT } from './config.js';
import { progress } from './nuclear.js';

const STAGES = 12;   // kolik různých podob má staveniště
const stageOf = m => m && m.id ? (m.run ? STAGES : Math.floor(progress(m) * STAGES)) : STAGES;
const D_TOWERS = [8.4, 22.4].flatMap(y => [8.4, 22.6, 36.8, 51].map(x => [x, y])), T_TOWERS = [[11, 11], [31.6, 11], [11, 31.6], [31.6, 31.6]];

export function nuclearArt(K) {
  const { proj, seg, block, cyl, dome, beam, area, yard, track, fence, lamp, rect, wins, gate, plinth, cornice, floor, heap, crate, smoke, EL, KZ } = K, draw = () => K.mode() === 'draw';
  const wide = { sur: null, sill: null, nx: 4, ny: 2, frame: '#c9d0d2', glass: '#4d6675' };
  // Chladicí věž: h = výška, r = poloměr u paty, k = jaká část pláště už stojí (0 = jen základ).
  const tower = (x, y, r, h, k) => {
    const R = q => r * 0.6 * Math.sqrt(1 + ((q - 0.78) / 0.58) ** 2), z = h * 0.075;
    cyl(x, y, 0, 0.45, r * 1.06, r * 1.06, '#8f8c84', { top: '#6b6963' }); if (k <= 0) return;
    if (draw()) { const [cx, by] = proj(x, y, 0.45), p = R(0) * EL, t = z * KZ; const g = K.g(); g.fillStyle = '#2f3132'; g.beginPath(); g.ellipse(cx, by, p, p / 2, 0, 0, Math.PI); g.lineTo(cx - p, by - t); g.lineTo(cx + p, by - t); g.fill();
      for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18; [0.08, -0.08].forEach(d => seg([cx + Math.cos(a) * p, by + Math.sin(a) * p / 2], [cx + Math.cos(a + d) * p * 0.98, by - t + Math.sin(a) * p / 2], '#b9b6ac', 0.32)); } }
    const H = (h - z) * k; cyl(x, y, z, H, R(0), R(k), '#cbc8be', { rows: h / 11, joints: 20, prof: q => R(q * k) * EL, top: '#dedbd1', hole: true });
    if (draw()) { const g = K.g(), [cx, cy] = proj(x, y, z + H), p = R(k) * EL; g.beginPath(); g.ellipse(cx, cy, p * 0.93, p * 0.455, 0, 0, 6.3); g.fillStyle = '#5b5c58'; g.fill(); g.beginPath(); g.ellipse(cx, cy + p * 0.09, p * 0.86, p * 0.36, 0, 0, 6.3); g.fillStyle = '#3c3e3d'; g.fill();
      if (k < 1) for (let i = 0; i <= 14; i++) { const a = Math.PI * 2 * i / 14, b = [cx + Math.cos(a) * p, cy + Math.sin(a) * p / 2]; seg(b, [b[0], b[1] - 1.6], '#d8a83a', 0.4); } }   // bednění na horním okraji
  };
  // Věžový jeřáb: dřík, výložník otočený do směru (dx, dy), protizávaží.
  const crane = (x, y, h, dx, dy, L = 13) => {
    const c = '#e0a92a'; [-0.35, 0.35].forEach(o => beam([x + o, y, 0], [x + o, y, h], c, 0.24)); if (draw()) for (let z = 0; z < h - 1; z += 1.6) seg(proj(x - 0.35, y, z), proj(x + 0.35, y, z + 1.6), '#b98a1e', 0.22);
    const a = [x + dx * L, y + dy * L, h], b = [x - dx * L * 0.36, y - dy * L * 0.36, h]; beam(b, a, c, 0.34); beam([x, y, h], [x, y, h + 3], c, 0.24);
    if (draw()) { seg(proj(x, y, h + 3), proj(x + dx * L * 0.75, y + dy * L * 0.75, h), '#6b6350', 0.16); seg(proj(x, y, h + 3), proj(...b), '#6b6350', 0.16); const p = [x + dx * L * 0.7, y + dy * L * 0.7]; seg(proj(...p, h), proj(...p, h * 0.45), '#3c3a34', 0.16); }
    block(b[0] - 0.6, b[1] - 0.6, 1.2, 1.2, h - 1.3, 1.3, '#8b8a84', '#a3a29b');
  };
  const chimney = (x, y, h, k) => { if (k > 0) cyl(x, y, 0, h * k, 1.15, 0.85, '#d6d2c7', { top: '#77736a', hole: true, bands: k < 1 ? [] : [[h - 3, h - 0.1, '#c4412f'], [h - 9, h - 6, '#c4412f'], [h - 15, h - 12, '#c4412f']] }); };
  // Hala, která se staví: nejdřív základ, pak ocelová kostra, pak stěny. k = 0 až 1.
  const hall = (x, y, w, d, h, k, m, top, o) => {
    if (k <= 0) { area(x, y, w, d, 'concrete', 0.85); return; } if (k >= 1) { block(x, y, w, d, 0, h, m, top, o); return; }
    const c = '#8c4a35'; block(x, y, w, d, 0, h * k * 0.6, m, 'concrete'); const z = h * k * 0.6, n = Math.max(2, Math.round(w / 5)), e = Math.max(2, Math.round(d / 5));
    for (let i = 0; i <= n; i++) beam([x + w * i / n, y + d, z], [x + w * i / n, y + d, h * k], c, 0.26); for (let i = 0; i <= e; i++) beam([x + w, y + d * i / e, z], [x + w, y + d * i / e, h * k], c, 0.26);
    beam([x, y + d, h * k], [x + w, y + d, h * k], c, 0.3); beam([x + w, y, h * k], [x + w, y + d, h * k], c, 0.3); beam([x, y, h * k], [x, y + d, h * k], c, 0.26); beam([x, y, h * k], [x + w, y, h * k], c, 0.26);
  };
  const strip = (b, h, n, c) => (L, H) => { plinth(L, 0.8); rect(0, H - 1.1, L, 1.1, c); wins(Math.max(2, Math.round(L / n)), L, b, n * 0.78, h, wide); };
  const substation = (x, y) => { [0, 9].forEach(o => { beam([x + o, y, 0], [x + o, y, 6], '#6d767d', 0.24); beam([x + o, y + 5.4, 0], [x + o, y + 5.4, 6], '#6d767d', 0.24); beam([x + o, y - 0.2, 5.8], [x + o, y + 5.6, 5.8], '#6d767d', 0.26); });
    if (draw()) [1.1, 2.7, 4.3].forEach(o => seg(proj(x, y + o, 5), proj(x + 9, y + o, 5), 'rgba(35,38,42,.75)', 0.14)); [1.8, 5.4].forEach(o => { block(x + o, y + 1.5, 2.4, 2, 0.3, 2.4, '#7c9184', '#93a89a', { l: L => { for (let a = 0.2; a < L; a += 0.4) rect(a, 0.2, 0.2, 1.9, 'rgba(20,30,26,.5)'); } }); }); };
  const sign = (a, b) => { const g = K.g(); g.beginPath(); g.arc(a, b, 1, 0, 6.3); g.fillStyle = '#f2c824'; g.fill(); g.fillStyle = '#201c10'; for (let i = 0; i < 3; i++) { const q = 1.57 + i * 2.094; g.beginPath(); g.moveTo(a, b); g.arc(a, b, 0.78, q - 0.5, q + 0.5); g.closePath(); g.fill(); } g.beginPath(); g.arc(a, b, 0.16, 0, 6.3); g.fill(); };
  const office = (x, y, w, d, h, k) => hall(x, y, w, d, h, k, 'white', 'tar', { l: (L, H) => { plinth(L, 0.8); for (let b = 1.4; b < H - 1.5; b += 2.9) wins(Math.round(L / 2.6), L, b, 1.7, 1.5, { ...wide, nx: 2, ny: 1 }); }, r: (L, H) => { plinth(L, 0.8); for (let b = 1.4; b < H - 1.5; b += 2.9) wins(Math.max(2, Math.round(L / 2.6)), L, b, 1.7, 1.5, { ...wide, nx: 2, ny: 1 }); } });
  const fuelHall = (x, y, k) => hall(x, y, 12, 6, 5.4, k, '#c9c8c1', 'sheet', { l: (L, H) => { rect(0, H - 1.6, L, 0.6, '#e8b820'); gate(1, 0, 3, 3.4, '#4b5660', { sur: null }); sign(8.6, 2.2); }, r: (L, H) => rect(0, H - 1.6, L, 0.6, '#d2a514') });
  const mess = () => { heap(66, 48.5, 3, 3, 1.8, ['#7d6f58', '#93846a', '#a99a7f'], 0.4, 5); crate(44, 66, 2.4, 2, 0, 1.6); crate(47.4, 66.4, 2.4, 2, 0, 1.2); block(50.5, 65.6, 6, 2.4, 0, 2.4, '#4f7ea6', '#6d97b8'); };   // výkopek, bedny, stavební buňka
  const fr = (s, a, b) => Math.max(0, Math.min(1, (s - a) / (b - a)));   // jak daleko je část, která se staví mezi stupni a a b

  // ---- Dukovany: dvojblok = dlouhá reaktorovna se dvěma věžemi barbotáže, mezi nimi ventilační komín, před ní společná strojovna ----
  const twin = (x, s) => {
    const c = '#b7c4c9', r = fr(s, 1, 9), t = fr(s, 3, 10); chimney(x + 15.5, 31.6, 34, fr(s, 6, 11));
    [0, 26].forEach(o => hall(x + o, 33.4, 5, 8.6, 14.5, r, 'concrete', 'tar', { l: (L, H) => rect(0, H - 1.2, L, 1.2, c), r: (L, H) => rect(0, H - 1.2, L, 1.2, c) }));
    hall(x + 5, 33.4, 21, 8.6, 11.5, r, 'concrete', 'tar', { l: (L, H) => { rect(0, H - 1, L, 1, c); wins(6, L, 5.6, 2.2, 1.6, wide); } });
    if (r >= 1) block(x + 7, 34.6, 17, 6, 11.5, 3.6, 'sheet', '#c3c9ca', { l: (L, H) => { rect(0, 0, L, H, 'rgba(225,232,232,.55)'); rect(0, H - 0.8, L, 0.8, '#5c86a0'); }, r: (L, H) => rect(0, H - 0.8, L, 0.8, '#4d7088') });
    hall(x, 42, 31, 3, 7.5, t, 'white', 'tar');
    hall(x, 45, 31, 8.4, 9.4, t, 'white', '#a9b0b1', { l: strip(2.2, 3.6, 3, '#5c86a0'), r: strip(2.2, 3.6, 3, '#4d7088'), t: (L, D) => { for (let a = 2; a < L - 1; a += 4) rect(a, D * 0.3, 2.4, D * 0.4, '#7c9caa'); } });
  };
  // ---- Temelín: blok = čtvercová budova, z ní válec kontejnmentu s plochou kupolí, vedle strojovna ----
  const vver = (x, y, side, s) => {
    const r = fr(s, 1, 7), q = fr(s, 5, 10), t = fr(s, 3, 10); if (side) chimney(x - 1.6, y + 3, 27, fr(s, 7, 11)); else chimney(x + 3, y - 1.6, 27, fr(s, 7, 11));
    hall(x, y, 18, 18, 7.6, r, 'concrete', '#a5a39a', { l: (L, H) => { plinth(L); rect(0, H - 0.8, L, 0.8, '#d9d6cc'); wins(6, L, 3, 1.5, 1.5, { ...wide, nx: 2, ny: 1 }); }, r: (L, H) => { plinth(L); rect(0, H - 0.8, L, 0.8, '#c4c1b7'); wins(6, L, 3, 1.5, 1.5, { ...wide, nx: 2, ny: 1 }); } });
    if (q > 0) { const h = 8.6 * q; cyl(x + 9, y + 9, 7.6, h, 7.4, 7.4, '#dcd9cf', { rows: 1.7, joints: 14, top: q < 1 ? '#6c6a63' : '#c9c6bc' }); if (q >= 1) { cyl(x + 9, y + 9, 16.2, 0.8, 7.7, 7.7, '#c6c3b8', { top: '#b9b6ab' }); dome(x + 9, y + 9, 17, 7.3, 8, '#dad7cd'); } }
    const T = side ? [x, y + 19.4, 18, 10.6] : [x + 19.4, y, 10.6, 18]; hall(...T, 9, t, 'white', '#a9b0b1', { l: strip(2.4, 3.2, 3, '#c8783c'), r: strip(2.4, 3.2, 3, '#a9642f'), t: (L, D) => { for (let a = 1.6; a < L - 1; a += 4) rect(a, D * 0.3, 2.4, D * 0.4, '#7c9caa'); } });
  };

  const site = {
    dukovany: s => {
      D_TOWERS.forEach(([x, y], i) => tower(x, y, 6.6, 25, fr(s, 1 + (i % 4) * 0.9 + (i > 3 ? 1.5 : 0), 5 + (i % 4) * 1.2 + (i > 3 ? 1.5 : 0))));
      if (s < STAGES) crane(61.5, 24, 24, -0.55, 0.83); twin(3, s); twin(37, s - 1 < 0 ? 0 : s < STAGES ? s - 1 : s);
      if (s < STAGES) { crane(20, 55.4, 21, 0.3, -0.95, 15); crane(54, 55.4, 18, -0.6, -0.8, 14); mess(); }
      if (s > 9) substation(4, 58.4); office(20, 57.6, 16, 6, 8.6, fr(s, 6, 11)); fuelHall(41, 57.6, fr(s, 5, 10));
    },
    temelin: s => {
      tower(11, 11, 9.6, 31, fr(s, 1, 4)); tower(31.6, 11, 9.6, 31, fr(s, 2, 6)); tower(11, 31.6, 9.6, 31, fr(s, 3, 7)); if (s < STAGES) crane(43.6, 24, 29, 0.5, -0.86); vver(47, 4, true, s);
      tower(31.6, 31.6, 9.6, 31, fr(s, 4, 9)); vver(5, 47, false, Math.max(0, s < STAGES ? s - 1.5 : s));
      if (s < STAGES) { crane(68.5, 38, 24, -0.7, -0.7); crane(38, 67.6, 25, -0.9, -0.42, 16); mess(); }
      if (s > 9) substation(47, 38.6); office(40, 47.4, 7, 15, 8.6, fr(s, 6, 11)); fuelHall(52, 57.6, fr(s, 5, 10));
    },
  };
  return {
    up: 66, right: 20, key: m => (m && m.id === 'temelin' ? 'temelin' : 'dukovany') + '|' + stageOf(m),
    ground(v) { const [id, s] = v.split('|'), done = +s >= STAGES; yard(6, done ? 'gravel' : 'dirt');
      if (done) { if (id === 'dukovany') { area(1.4, 1.4, 57, 28.4, 'grass', 0.75); area(2, 54.4, 68, 2.4, 'concrete', 0.9); } else { area(1.4, 1.4, 41, 41, 'grass', 0.75); area(43, 2, 3, 66, 'concrete', 0.9); area(2, 43, 68, 3, 'concrete', 0.9); } }
      if (+s > 3) track(3, 68.4, 66, 'x'); },
    body(v) { const [id, s] = v.split('|'); site[id](+s); if (+s >= STAGES) { fence(1.4, 70.4, 69, 'x', { mesh: 1, h: 2 }); fence(70.4, 1.4, 69, 'y', { mesh: 1, h: 2 }); [8, 34, 64].forEach(x => lamp(x, 66.6)); } },
    // kontejnery s palivem na rampě u koleje
    stock: m => { const n = m.fuel > 0 ? Math.max(1, Math.round(m.fuel / IMPORT.storeMax * 6)) : 0, x = m.id === 'temelin' ? 52 : 41; return n ? [['F' + (m.id === 'temelin' ? 't' : 'd') + n, [x - 1, 64, 22, 3.4, 2.2], () => { for (let i = 0; i < n; i++) block(x + i * 2.9, 64.8, 2.3, 1.7, 0, 1.6, '#cdd2d6', '#eceff1', { l: L => rect(0, 0.5, L, 0.5, '#e8b820'), r: L => rect(0, 0.5, L, 0.5, '#d2a514') }); }]] : []; },
    // pára jen z věží běžících bloků, podle okamžitého výkonu
    anim(ctx, m, now) {
      if (!m.run || !(m.heat > 0)) return; const T = m.id === 'temelin'; const n = m.run * 2;
      (T ? T_TOWERS : D_TOWERS).slice(0, n).forEach(([x, y]) => smoke(ctx, x, y, T ? 31 : 25, now, { col: '240,241,240', a: 0.85 * m.heat, r: T ? 6.4 : 4.2, rise: T ? 34 : 24, n: T ? 8 : 6, speed: 0.1 }));
    },
  };
}
