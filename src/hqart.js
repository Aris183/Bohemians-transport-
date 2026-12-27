// Znaky firmy (12 kreslených log) a kresba sídla pro factoryart.js. Sídlo má 5 stupňů a 3 slohy podle roku, kdy vyrostlo: do 1947, 1948–1989, od 1990.
// Rozměry budovy jsou v metrech (pozemek 24 × 24 m), pomůcky K jsou stejné jako u podniků, takže sníh, stíny a Test 3D fungují samy.
import { state } from './state.js';
import { HQ, FIRM_COLORS } from './hq.js';
import { RIVAL_COLORS } from './rivals.js';

// ---------- znaky ----------
const T2 = Math.PI * 2, path = (g, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); }, line = (g, w, ...pts) => { g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); };
// Každý znak kreslí do čtverce −1 až 1 (y dolů) barvou, která je už nastavená (fillStyle i strokeStyle).
export const LOGOS = [
  ['Kolo', g => { g.lineWidth = 0.26; g.beginPath(); g.arc(0, 0, 0.8, 0, T2); g.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, c = Math.cos(a) * 0.8, s = Math.sin(a) * 0.8; line(g, 0.14, [-c, -s], [c, s]); } g.beginPath(); g.arc(0, 0, 0.24, 0, T2); g.fill(); }],
  ['Šíp', g => { path(g, [[-0.95, -0.3], [0.1, -0.3], [0.1, -0.8], [0.98, 0], [0.1, 0.8], [0.1, 0.3], [-0.95, 0.3], [-0.6, 0]]); }],
  ['Křídlo', g => { [[-0.62, 0.98], [-0.2, 0.7], [0.2, 0.36]].forEach(([y, r], i) => path(g, [[-0.95 + i * 0.12, y], [-0.95 + i * 0.12 + r * 1.95, y - 0.12], [-0.95 + i * 0.12 + r * 1.55, y + 0.16], [-0.6, y + 0.3]])); path(g, [[-0.95, -0.62], [-0.6, -0.62], [-0.32, 0.86], [-0.62, 0.7]]); }],
  ['Lipový list', g => { g.beginPath(); g.moveTo(0, -0.95); g.bezierCurveTo(0.3, -0.62, 0.95, -0.5, 0.86, 0.02); g.bezierCurveTo(0.8, 0.5, 0.3, 0.58, 0, 0.4); g.bezierCurveTo(-0.3, 0.58, -0.8, 0.5, -0.86, 0.02); g.bezierCurveTo(-0.95, -0.5, -0.3, -0.62, 0, -0.95); g.fill(); line(g, 0.15, [0, 0.3], [0.06, 0.98]); }],
  ['Hvězda', g => path(g, Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.4 : 0.98; return [Math.cos(a) * r, Math.sin(a) * r + 0.06]; }))],
  ['Koruna', g => { path(g, [[-0.9, 0.4], [-0.95, -0.5], [-0.45, 0], [0, -0.78], [0.45, 0], [0.95, -0.5], [0.9, 0.4]]); g.fillRect(-0.9, 0.52, 1.8, 0.26); }],
  ['Věž', g => { path(g, [[-0.5, 0.92], [-0.5, -0.3], [-0.66, -0.3], [-0.66, -0.85], [-0.36, -0.85], [-0.36, -0.6], [-0.15, -0.6], [-0.15, -0.85], [0.15, -0.85], [0.15, -0.6], [0.36, -0.6], [0.36, -0.85], [0.66, -0.85], [0.66, -0.3], [0.5, -0.3], [0.5, 0.92], [0.2, 0.92], [0.2, 0.35], [-0.2, 0.35], [-0.2, 0.92]]); }],
  ['Blesk', g => path(g, [[0.25, -0.98], [-0.62, 0.14], [-0.06, 0.14], [-0.28, 0.98], [0.62, -0.2], [0.06, -0.2]])],
  ['Hory', g => { path(g, [[-0.98, 0.7], [-0.3, -0.62], [0.08, 0.1], [-0.2, 0.7]]); path(g, [[-0.04, 0.7], [0.46, -0.24], [0.98, 0.7]]); }],
  ['Podkova', g => { g.lineWidth = 0.34; g.beginPath(); g.arc(0, -0.12, 0.62, Math.PI * 0.86, Math.PI * 2.14); g.stroke(); line(g, 0.34, [-0.56, 0.14], [-0.42, 0.88]); line(g, 0.34, [0.56, 0.14], [0.42, 0.88]); }],
  ['Kotva', g => { g.lineWidth = 0.17; g.beginPath(); g.arc(0, -0.72, 0.18, 0, T2); g.stroke(); line(g, 0.2, [0, -0.54], [0, 0.82]); line(g, 0.18, [-0.42, -0.28], [0.42, -0.28]); g.lineWidth = 0.2; g.beginPath(); g.arc(0, 0.12, 0.72, 0.15, Math.PI - 0.15); g.stroke(); path(g, [[0.5, 0.26], [0.98, 0.3], [0.8, -0.14]]); path(g, [[-0.5, 0.26], [-0.98, 0.3], [-0.8, -0.14]]); }],
  ['Koleje', g => { [-0.62, -0.12, 0.38, 0.84].forEach((y, i) => { const w = 0.5 + i * 0.16; g.fillRect(-w, y - 0.08, w * 2, 0.16); }); line(g, 0.18, [-0.26, -0.92], [-0.62, 0.98]); line(g, 0.18, [0.26, -0.92], [0.62, 0.98]); }],
];
const light = hex => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 > 140; };
export const inkOn = hex => (light(hex) ? '#26302a' : '#ffffff');   // barva znaku na podkladu barvy firmy
// Znak o poloměru r se středem (x, y); up = osa y míří nahoru (stěny budov ve factoryart.js). ink = barva znaku.
export function drawLogo(g, id, x, y, r, ink, up) { g.save(); g.translate(x, y); g.scale(r, up ? -r : r); g.fillStyle = g.strokeStyle = ink; g.lineJoin = g.lineCap = 'round'; (LOGOS[id] || LOGOS[0])[1](g); g.restore(); }
// Čtvercový znak firmy na plátno (panel, noviny).
export function paintEmblem(cv, id, color, size, dpr = 2) {
  cv.width = cv.height = size * dpr; const g = cv.getContext('2d'); g.scale(size * dpr, size * dpr); g.fillStyle = color; g.beginPath(); if (g.roundRect) g.roundRect(0.02, 0.02, 0.96, 0.96, 0.16); else g.rect(0.02, 0.02, 0.96, 0.96); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 0.03; g.stroke(); drawLogo(g, id, 0.5, 0.5, 0.36, inkOn(color)); return cv;
}
// Znak složený z obdélníčků [u0, u1, v0, v1] (0–1, v nahoru) pro 3D modely, kde se kreslí jen plošky.
const bits = new Map();
export function logoBits(id) {
  if (bits.has(id)) return bits.get(id); const n = 16, cv = document.createElement('canvas'), out = []; cv.width = cv.height = n * 4; const g = cv.getContext('2d', { willReadFrequently: true }); drawLogo(g, id, n * 2, n * 2, n * 2, '#000');
  const d = g.getImageData(0, 0, n * 4, n * 4).data, on = (x, y) => { let s = 0; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) s += d[((y * 4 + j) * n * 4 + x * 4 + i) * 4 + 3]; return s > 16 * 110; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (on(x, y)) { let e = x; while (e < n && on(e, y)) e++; out.push([x / n, e / n, 1 - (y + 1) / n, 1 - y / n]); x = e; }
  bits.set(id, out); return out;
}

// ---------- podoba sídla ----------
const eraOf = y => HQ.eras.filter(q => y >= q).length;
// Všechno, co mění vzhled, je v jednom čísle: stupeň + 10 × sloh + 100 × logo + 10000 × barva (klíč hotových obrázků i 3D modelů).
export function hqKey(m) { const f = state.firm || {}, q = m && m.lv ? m : f.hq || {}, own = q.color != null ? q : f; return (q.lv || 1) + eraOf(q.y0 || state.startYear + Math.floor(state.day / 360)) * 10 + (own.logo || 0) * 100 + (own.color || 0) * 10000; }
export const hqLook = key => ({ lv: key % 10, era: Math.floor(key / 10) % 10, logo: Math.floor(key / 100) % 100, color: key >= 1e6 ? RIVAL_COLORS[Math.floor(key / 10000) - 100] || RIVAL_COLORS[0] : (FIRM_COLORS[Math.floor(key / 10000)] || FIRM_COLORS[0])[1] });   // barvy soupeřů mají čísla od 100
export const HQ_TOP = [6.5, 13, 19, 26, 45];   // výška budovy v metrech (klepnutí ve 3D, stožár s vlajkou)
const POLE = [[19.4, 19.4, 0, 9.5], [20.4, 20, 0, 12], [21.4, 21.2, 0, 14], [21.4, 21.6, 0, 16], [21.6, 21.6, 0, 18]];   // stožár před budovou: x, y, pata, výška

export function hqArt(K) {
  const { proj, block, gable, hip, beam, area, ruts, fence, bush, lamp, rect, win, wins, gate, plinth, cornice, floor } = K, SUR = '#e8dfc8';
  const blue = '#6d9db6', sky = '#8fbdd2';
  // cedule v barvě firmy se znakem na stěně: a, b = levý dolní roh, w × h
  const sign = (o, a, b, w, h) => { rect(a - 0.12, b - 0.12, w + 0.24, h + 0.24, 'rgba(30,28,26,.55)'); rect(a, b, w, h, o.color); drawLogo(K.g(), o.logo, a + w / 2, b + h / 2, h * 0.4, inkOn(o.color), true); };
  const strip = (o, L, b, h) => { rect(0, b, L, h, o.color); rect(0, b, L, 0.14, 'rgba(0,0,0,.25)'); };
  // řada pásových oken (funkcionalismus a novější): sklo přes celou šířku dělené sloupky
  const band = (L, b, h, o = {}) => { const a = o.in ?? 0.7, w = L - 2 * a, n = Math.max(2, Math.round(w / (o.step || 1.6))); rect(a, b, w, h, o.glass || '#4a6472'); rect(a, b + h * 0.52, w, h * 0.48, 'rgba(190,220,235,.28)'); for (let i = 0; i <= n; i++) rect(a + w * i / n - 0.07, b, 0.14, h, o.bar || '#e9e6da'); rect(a, b - 0.16, w, 0.2, 'rgba(0,0,0,.22)'); };
  // celoskleněná stěna: svislé příčky, tmavší pruhy stropů a odlesk
  const glass = (L, b, h, fl, c = blue) => { rect(0, b, L, h, c); for (let i = 0; i * 1.5 < L; i++) if (i % 4 === 1 || i % 7 === 3) rect(i * 1.5, b, 1.5, h, 'rgba(225,242,250,.2)'); for (let z = b; z < b + h; z += fl) rect(0, z, L, 0.55, 'rgba(40,62,78,.55)'); for (let a = 0; a <= L; a += 1.5) rect(a - 0.05, b, 0.1, h, 'rgba(232,240,243,.75)'); };
  const doors = (a, w, h, c) => { rect(a - 0.2, 0, w + 0.4, h + 0.2, '#d9dcd6'); rect(a, 0, w, h, c || '#34505e'); rect(a + w / 2 - 0.06, 0, 0.12, h, '#d9dcd6'); };
  const roofBox = (x, y, w, d, z) => block(x, y, w, d, z, 2, '#b9b6ac', 'tar');

  const body = [
    o => {   // 1. malá kancelář
      const e = o.era, wall = ['plaster', 'white', 'white'][e], w = { sur: e ? null : SUR, nx: 2, ny: e ? 1 : 2, frame: e ? '#ffffff' : '#f2ecdc', glass: e > 1 ? blue : undefined }, H = 3.6;
      block(4, 5, 12, 8, 0, H, wall, e ? (e > 1 ? 'sheet' : 'tar') : null, { l: L => { plinth(L, 0.6); if (e > 1) doors(5, 2, 2.4); else gate(5, 0, 1.7, 2.4, e ? '#4f6a5a' : '#6a4a30', { sur: e ? null : SUR }); wins(1, L, 1.1, 2, 1.5, { ...w, to: 4.6 }); wins(1, L, 1.1, 2.6, 1.5, { ...w, from: 7.4 }); if (e) strip(o, L, H - 0.55, 0.55); sign(o, 7.6, 2.75, 2.4, e ? 0.01 : 0.7); }, r: L => { plinth(L, 0.6); wins(2, L, 1.1, 1.5, 1.5, w); if (e) strip(o, L, H - 0.55, 0.55); } });
      if (!e) { gable(4, 5, 12, 8, H, 3.6, 'x', 'tiles', wall, { ov: 0.7, e: 0.6, gable: D => { win(D / 2 - 0.6, 0.7, 1.2, 1.3, { ...w, sill: null }); } }); block(12.6, 7, 0.9, 0.9, H + 2, 2.6, 'brick', '#3a302c'); }
      else block(3.6, 4.6, 12.8, 8.8, H, 0.35, '#d5d1c4', e > 1 ? 'sheet' : 'tar');
      block(5, 14.6, 3, 1.1, 0, 0.1, 'concrete'); block(12.4, 13.05, 2.6, 0.18, 1.0, 0.01, '#8a8a80'); fence(1.2, 22.8, 16, 'x', { h: 1.1, c: e ? '#cfcabb' : '#8a6a48' }); bush(2.6, 17.6, 1); bush(19, 4.6, 1.3); bush(3, 20.6, 0.9);
    },
    o => {   // 2. patrový kancelářský dům
      const e = o.era, wall = ['brickY', 'plaster', 'white'][e], H = 7.6, w = { sur: e ? null : SUR, nx: 2, ny: e ? 1 : 3, frame: '#f2ecdc', arch: e ? 0 : 0.45, glass: e > 1 ? blue : undefined };
      const f = (n, door) => L => { plinth(L, 0.9); for (const b of [1.6, 5]) { if (e === 2) band(L, b, 1.7, { glass: blue, step: 1.3 }); else wins(n, L, b, e ? 1.9 : 1.3, 1.9, { ...w, skip: door && b < 2 ? [2] : [] }); } if (door) { const a = L / 2 - 1.2; if (e) doors(a, 2.4, 2.9); else gate(a, 0, 2.4, 3.1, '#5b4630', { sur: SUR, arch: 0.8 }); rect(a - 0.5, 3.5, 3.4, 0.25, '#8a8579'); } rect(0, 4.1, L, 0.22, SUR); cornice(L, H - 0.5, e ? '#d5d1c4' : SUR, 0.45); };
      block(3, 3.6, 16, 11, 0, H, wall, e ? 'tar' : null, { l: L => { f(5, 1)(L); sign(o, 1.2, 3.95, 4.4, 1); }, r: L => { f(3)(L); if (e) strip(o, L, 3.95, 0.5); } });
      if (!e) { hip(3, 3.6, 16, 11, H, 5, 'slate', 0.7); block(6.4, 7, 1, 1, H + 2.2, 3.2, 'brick', '#3a302c'); block(14.4, 7.4, 1, 1, H + 2.2, 3, 'brick', '#3a302c'); }
      else { block(2.8, 3.4, 16.4, 11.4, H, 0.7, '#d5d1c4', 'tar'); roofBox(6, 6, 5, 4, H + 0.7); }
      block(9.4, 14.6, 3.2, 1.2, 0, 0.45, 'stone', '#b9b2a2'); lamp(4, 18.4, 4.4); lamp(17.4, 18.4, 4.4); bush(2.4, 20.6, 1.1); bush(5.6, 21, 0.9); bush(21, 5, 1.2);
    },
    o => {   // 3. správní budova, čtyři podlaží
      const e = o.era, H = 14.6, fl = 3.4, wall = ['brick', 'plaster', 'white'][e], fr = e ? '#d5d1c4' : '#d3bf9c';
      const f = (n, door) => L => { plinth(L, 1.1); for (let i = 0; i < 4; i++) { const b = 1.7 + i * fl; if (e) band(L, b, 1.9, { glass: e > 1 ? blue : '#4a6472', step: e > 1 ? 1.4 : 1.8, bar: e > 1 ? '#f4f6f4' : '#ece7d8' }); else wins(n, L, b, 1.4, 2.1, { sur: '#d3bf9c', nx: 2, ny: 3, arch: i === 3 ? 0.6 : 0, skip: door && !i ? [2] : [] }); if (i && !e) rect(0, b - 0.75, L, 0.2, fr); } if (door) { const a = L / 2 - 1.5; rect(a - 1, 0, 5, 4.2, e ? '#cfcabb' : '#d3bf9c'); doors(a, 3, 3.2, e ? 0 : '#5b4630'); rect(a - 1.2, 3.9, 5.4, 0.35, '#8a8579'); } cornice(L, H - 0.55, fr, 0.5); };
      block(3, 3, 17, 13, 0, H, wall, 'tar', { l: L => { f(5, 1)(L); sign(o, L / 2 - 3.2, H - 2.05, 6.4, 1.5); }, r: L => { f(4)(L); strip(o, L, H - 1.5, 0.7); } });
      if (e) { block(2.8, 2.8, 17.4, 13.4, H, 0.6, fr, 'tar'); roofBox(6, 6, 6, 5, H + 0.6); if (e < 2) block(14, 8, 3, 3, H + 0.6, 3, wall, 'tar'); }
      else { hip(3, 3, 17, 13, H, 3.6, 'tilesD', 0.7, 8); [7, 15.6].forEach(x => block(x, 7.4, 1, 1, H + 1.4, 3, 'brick', '#3a302c')); }
      block(8.6, 16, 6, 1.6, 0, 0.5, 'stone', '#b9b2a2'); lamp(4, 19.4); lamp(17.6, 19.4); [2.2, 5].forEach(x => bush(x, 21.6, 1)); bush(22, 4, 1.2); bush(22, 7.4, 1);
    },
    o => {   // 4. ústředí: sedmipodlažní blok a nízké křídlo se vstupem
      const e = o.era, H = 23.6, fl = 3.2, wall = ['brickY', 'concrete', 'white'][e];
      const f = n => L => { plinth(L, 1.2, '#7b766b'); for (let i = 0; i < 7; i++) { const b = 1.6 + i * fl; if (e === 2) { if (!i) glass(L, 0.2, H - 0.8, fl, sky); } else if (e) { band(L, b, 1.8, { step: 1.5, glass: '#4f7282' }); rect(0.7, b - 0.95, L - 1.4, 0.7, i % 2 ? '#a9c0bd' : '#b9cbc7'); } else { wins(n, L, b, 1.6, 2, { sur: null, nx: 3, ny: 2, frame: '#f2ecdc' }); rect(0, b - 0.7, L, 0.18, '#d9c9a2'); } } cornice(L, H - 0.6, e ? '#dcd9ce' : '#d9c9a2', 0.6); };
      block(3, 2.6, 15, 11, 0, H, wall, 'tar', { l: L => { f(5)(L); if (e < 2) rect(L * 0.44, 1.2, 0.9, H - 2, e ? '#e9e6da' : '#8f4a35'); sign(o, L / 2 - 2.6, H - 3.6, 5.2, 2.8); }, r: L => { f(4)(L); strip(o, L, H - 1.7, 0.9); } });
      block(2.8, 2.4, 15.4, 11.4, H, 0.6, '#cfcbbe', 'tar'); roofBox(6, 5, 7, 4.6, H + 0.6);
      block(3, 13.6, 18, 5, 0, 4.4, e ? '#dcd9ce' : wall, 'tar', { l: L => { if (e === 2) glass(L, 0.2, 3.4, 3.4, sky); else { plinth(L, 0.8); band(L, 1.2, 2.2, { glass: '#4f7282' }); } doors(7, 4, 3); rect(6.2, 3.3, 5.6, 0.3, '#8a8579'); strip(o, L, 3.7, 0.7); }, r: L => { band(L, 1.2, 2.2, { glass: '#4f7282' }); strip(o, L, 3.7, 0.7); } });
      lamp(4, 21.6); lamp(16.6, 21.6); bush(2, 22, 0.9); bush(22, 4, 1.2); bush(22, 8, 1); bush(22.2, 11.6, 1.1);
    },
    o => {   // 5. výšková budova na podnoži
      const e = o.era, H = 41, fl = 3.3, n = 11, P = 5.2;
      block(2, 2, 20, 17.4, 0, P, ['brick', 'concrete', 'white'][e], 'tar', { l: L => { if (e === 2) glass(L, 0.2, P - 1.2, P, sky); else { plinth(L, 0.9); band(L, 1.3, 2.7, { step: 2, glass: '#4f7282' }); } doors(8, 4.4, 3.4); rect(7, 3.7, 6.4, 0.35, '#7b766b'); strip(o, L, P - 0.9, 0.9); }, r: L => { band(L, 1.3, 2.7, { step: 2, glass: '#4f7282' }); strip(o, L, P - 0.9, 0.9); } });
      const f = L => {
        if (e === 2) glass(L, 0, H - P - 0.6, fl);
        else if (e) for (let i = 0; i < n; i++) { const b = 0.7 + i * fl; rect(0.5, b - 0.6, L - 1, 0.9, '#7fa3ad'); band(L, b + 0.3, 1.9, { in: 0.5, step: 1.2, glass: '#4f7282', bar: '#f0eee6' }); }
        else { for (let i = 0; i < n; i++) band(L, 1 + i * fl, 1.9, { in: 0.4, step: 1.05, bar: '#f2ecdc' }); for (let a = 0; a <= L + 0.01; a += L / 3) rect(Math.min(L - 0.7, Math.max(0, a - 0.35)), 0, 0.7, H - P, '#c4bfb2'); for (let i = 0; i <= n; i++) rect(0, i * fl, L, 0.45, '#c4bfb2'); }   // železobetonový skelet s cihelnou výplní jako zlínský mrakodrap
        cornice(L, H - P - 0.6, '#d5d1c4', 0.6); };
      block(5, 4, 13, 12, P, H - P, ['brick', 'white', 'white'][e], 'tar', { l: L => { f(L); sign(o, L / 2 - 2.9, H - P - 5.2, 5.8, 4.4); }, r: L => { f(L); sign(o, L / 2 - 2.9, H - P - 5.2, 5.8, 4.4); } });
      block(4.8, 3.8, 13.4, 12.4, H, 0.6, '#cfcbbe', 'tar'); roofBox(8, 7, 6, 5, H + 0.6); beam([11, 9, H + 2.6], [11, 9, H + 7.6], '#8b9094', 0.22);
      lamp(3.4, 22); lamp(11, 22); bush(6.6, 22.2, 0.9); bush(15, 22.2, 0.9); bush(22.8, 6, 0.8); bush(22.8, 11, 0.8);
    },
  ];
  return {
    up: 74, right: 14, key: hqKey,
    ground(key) { const { lv, era } = hqLook(key); if (lv < 3) { area(0.8, 0.8, 22.4, 22.4, 'grass', 0.55); area(4.6, 14, 4 + lv * 2, 9, era ? 'concrete' : 'gravel', 0.9); } else { area(0.6, 0.6, 22.8, 22.8, era ? 'concrete' : 'cobble', 0.95); area(1, 20.4, 7, 2.4, 'grass', 0.8); } ruts([[8 + lv, 24], [8 + lv, 19]], 0.8); },
    body(key) { const o = hqLook(key), [x, y, z, h] = POLE[o.lv - 1]; body[o.lv - 1](o); beam([x, y, z], [x, y, z + h], '#e4e4de', 0.2); block(x - 0.4, y - 0.4, 0.8, 0.8, 0, 0.4, 'concrete'); },
    // vlajka v barvě firmy se znakem, mírně vlaje (na žerdi před budovou)
    anim(ctx, m, now, key) {
      const o = hqLook(key), [x, y, z, h] = POLE[o.lv - 1], p = proj(x, y, z + h - 0.3), w = 6.5 + o.lv, d = w * 0.62, n = 6, at = (i, v) => { const t = i / n; return [p[0] + t * w, p[1] + v * d + Math.sin(now * 3.2 - t * 5) * t * 1.1 + t * 0.8]; };
      ctx.fillStyle = o.color; ctx.beginPath(); for (let i = 0; i <= n; i++) ctx.lineTo(...at(i, 0)); for (let i = n; i >= 0; i--) ctx.lineTo(...at(i, 1)); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(20,20,20,.45)'; ctx.lineWidth = 0.3; ctx.stroke();
      drawLogo(ctx, o.logo, ...at(3, 0.5), d * 0.38, inkOn(o.color));
    },
  };
}
